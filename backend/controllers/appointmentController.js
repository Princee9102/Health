const { v4: uuidv4 } = require('uuid');
const googleSheetsService = require('../services/googleSheetsService');
const { getDemoUsers } = require('./authController');

const APPOINTMENTS_SHEET = 'Appointments';
const DOCTORS_SHEET = 'Doctors';

// In-memory appointment storage for demo mode (shared across controllers)
const demoAppointments = [];

// Export for other controllers to access
exports.getDemoAppointments = () => demoAppointments;

// Get all appointments for a user
exports.getUserAppointments = async (req, res) => {
  try {
    const userId = req.user.userId;

    let appointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, {
      PatientID: userId,
    });

    // Also check demo appointments
    const demoUserAppointments = demoAppointments.filter(apt => apt.PatientID === userId);
    appointments = [...appointments, ...demoUserAppointments];

    // Sort by date (most recent first)
    appointments.sort((a, b) => new Date(b.Date) - new Date(a.Date));

    res.json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: error.message,
    });
  }
};

// Get available time slots for a doctor on a specific date
exports.getAvailableSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.query;

    // Define all possible time slots
    const allSlots = [
      '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
      '12:00', '14:00', '14:30', '15:00', '15:30', '16:00',
      '16:30', '17:00',
    ];

    // Get existing appointments for this doctor on this date
    let existingAppointments = await googleSheetsService.getSheetData(APPOINTMENTS_SHEET);
    existingAppointments = [...existingAppointments, ...demoAppointments];

    const bookedSlots = existingAppointments
      .filter(
        (apt) =>
          apt.DoctorID === doctorId &&
          apt.Date === date &&
          apt.Status !== 'Cancelled'
      )
      .map((apt) => apt.TimeSlot);

    // Filter out booked slots
    const availableSlots = allSlots.filter((slot) => !bookedSlots.includes(slot));

    res.json({
      success: true,
      data: {
        date,
        doctorId,
        availableSlots,
        bookedSlots,
      },
    });
  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available slots',
      error: error.message,
    });
  }
};

// Create new appointment
exports.createAppointment = async (req, res) => {
  try {
    const { doctorId, date, timeSlot, notes } = req.body;
    const userId = req.user.userId;

    // Get doctor details
    const doctors = await googleSheetsService.findRows(DOCTORS_SHEET, {
      DoctorID: doctorId,
    });

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    const doctor = doctors[0];

    // Check if slot is still available
    let existingAppointments = await googleSheetsService.getSheetData(APPOINTMENTS_SHEET);
    existingAppointments = [...existingAppointments, ...demoAppointments];

    const isSlotTaken = existingAppointments.some(
      (apt) =>
        apt.DoctorID === doctorId &&
        apt.Date === date &&
        apt.TimeSlot === timeSlot &&
        apt.Status !== 'Cancelled'
    );

    if (isSlotTaken) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is no longer available',
      });
    }

    // Get user details
    let users = await googleSheetsService.findRows('Users', {
      UserID: userId,
    });

    // Check demo users
    if (users.length === 0) {
      const demoUsers = getDemoUsers();
      const demoUser = demoUsers.find(u => u.UserID === userId);
      if (demoUser) {
        users = [demoUser];
      }
    }

    const user = users[0] || { Name: 'Demo User', Email: req.user.email, Phone: '' };

    // Create appointment object
    const newAppointment = {
      AppointmentID: uuidv4(),
      PatientID: userId,
      PatientName: user.Name,
      Email: user.Email,
      Phone: user.Phone,
      DoctorID: doctorId,
      DoctorName: doctor.Name,
      Department: doctor.Department,
      Date: date,
      TimeSlot: timeSlot,
      Status: 'Scheduled',
      Notes: notes || '',
      CreatedAt: new Date().toISOString(),
      UpdatedAt: new Date().toISOString(),
    };

    // Save to Google Sheets or demo storage
    try {
      await googleSheetsService.appendRow(APPOINTMENTS_SHEET, newAppointment);
    } catch (err) {
      demoAppointments.push(newAppointment);
    }

    // Emit socket event for real-time update
    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentCreated', {
        appointment: newAppointment,
        message: `New appointment booked with Dr. ${doctor.Name}`,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      data: newAppointment,
    });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to book appointment',
      error: error.message,
    });
  }
};

// Update appointment (reschedule)
exports.updateAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { date, timeSlot, notes } = req.body;
    const userId = req.user.userId;

    // Find the appointment
    let appointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, {
      AppointmentID: appointmentId,
    });

    // Check demo appointments
    if (appointments.length === 0) {
      const demoApt = demoAppointments.find(apt => apt.AppointmentID === appointmentId);
      if (demoApt) {
        appointments = [demoApt];
      }
    }

    if (appointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const appointment = appointments[0];

    // Verify ownership
    if (appointment.PatientID !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to modify this appointment',
      });
    }

    // Check if new slot is available (if changing date/time)
    if (date || timeSlot) {
      const newDate = date || appointment.Date;
      const newTimeSlot = timeSlot || appointment.TimeSlot;

      let existingAppointments = await googleSheetsService.getSheetData(APPOINTMENTS_SHEET);
      existingAppointments = [...existingAppointments, ...demoAppointments];

      const isSlotTaken = existingAppointments.some(
        (apt) =>
          apt.AppointmentID !== appointmentId &&
          apt.DoctorID === appointment.DoctorID &&
          apt.Date === newDate &&
          apt.TimeSlot === newTimeSlot &&
          apt.Status !== 'Cancelled'
      );

      if (isSlotTaken) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is not available',
        });
      }
    }

    // Prepare update data
    const updateData = {
      Date: date || appointment.Date,
      TimeSlot: timeSlot || appointment.TimeSlot,
      Notes: notes !== undefined ? notes : appointment.Notes,
      Status: 'Rescheduled',
      UpdatedAt: new Date().toISOString(),
    };

    // Update in Google Sheets or demo storage
    try {
      await googleSheetsService.updateRow(
        APPOINTMENTS_SHEET,
        'AppointmentID',
        appointmentId,
        updateData
      );
    } catch (err) {
      // Update demo appointment
      const demoIndex = demoAppointments.findIndex(apt => apt.AppointmentID === appointmentId);
      if (demoIndex !== -1) {
        demoAppointments[demoIndex] = { ...demoAppointments[demoIndex], ...updateData };
      }
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentUpdated', {
        appointmentId,
        updates: updateData,
        message: 'Appointment has been rescheduled',
      });
    }

    res.json({
      success: true,
      message: 'Appointment updated successfully',
      data: { ...appointment, ...updateData },
    });
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment',
      error: error.message,
    });
  }
};

// Cancel appointment
exports.cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { reason } = req.body;
    const userId = req.user.userId;

    // Find the appointment
    let appointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, {
      AppointmentID: appointmentId,
    });

    // Check demo appointments
    if (appointments.length === 0) {
      const demoApt = demoAppointments.find(apt => apt.AppointmentID === appointmentId);
      if (demoApt) {
        appointments = [demoApt];
      }
    }

    if (appointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const appointment = appointments[0];

    // Verify ownership
    if (appointment.PatientID !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this appointment',
      });
    }

    // Check if already cancelled
    if (appointment.Status === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already cancelled',
      });
    }

    // Update status to cancelled
    const updateData = {
      Status: 'Cancelled',
      Notes: reason ? `${appointment.Notes} | Cancellation reason: ${reason}` : appointment.Notes,
      UpdatedAt: new Date().toISOString(),
    };

    try {
      await googleSheetsService.updateRow(
        APPOINTMENTS_SHEET,
        'AppointmentID',
        appointmentId,
        updateData
      );
    } catch (err) {
      // Update demo appointment
      const demoIndex = demoAppointments.findIndex(apt => apt.AppointmentID === appointmentId);
      if (demoIndex !== -1) {
        demoAppointments[demoIndex] = { ...demoAppointments[demoIndex], ...updateData };
      }
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentCancelled', {
        appointmentId,
        message: 'Appointment has been cancelled',
      });
    }

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
    });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel appointment',
      error: error.message,
    });
  }
};

// Get all appointments (admin only)
exports.getAllAppointments = async (req, res) => {
  try {
    let appointments = await googleSheetsService.getSheetData(APPOINTMENTS_SHEET);
    appointments = [...appointments, ...demoAppointments];

    // Sort by date
    appointments.sort((a, b) => new Date(b.Date) - new Date(a.Date));

    res.json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    console.error('Get all appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: error.message,
    });
  }
};

const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

// Map SQL row to standard format expected by frontend React client
const formatAppointment = (row) => ({
  AppointmentID: row.id,
  PatientID: row.patient_id,
  PatientName: row.patient_name || 'Patient',
  Email: row.email || '',
  Phone: row.phone || '',
  DoctorID: row.doctor_id,
  DoctorName: row.doctor_name || 'Doctor',
  Department: row.department || '',
  Date: typeof row.date === 'string' ? row.date : row.date.toISOString().split('T')[0],
  TimeSlot: row.time_slot,
  Status: row.status,
  Notes: row.notes || '',
  Prescription: row.prescription || '',
  DoctorNotes: row.doctor_notes || '',
  CreatedAt: row.created_at,
  UpdatedAt: row.updated_at,
});

// Get all appointments for a user (patient)
exports.getUserAppointments = async (req, res) => {
  try {
    const userId = req.user.userId;

    const queryText = `
      SELECT 
        a.id, 
        a.patient_id, 
        u.name as patient_name,
        u.email as email,
        u.phone as phone,
        a.doctor_id, 
        d.name as doctor_name,
        d.department as department,
        a.date, 
        a.time_slot, 
        a.status, 
        a.notes, 
        a.prescription,
        a.doctor_notes,
        a.created_at, 
        a.updated_at
      FROM appointments a
      JOIN users u ON a.patient_id = u.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.patient_id = $1
      ORDER BY a.date DESC, a.time_slot DESC
    `;

    const appointmentsRes = await db.query(queryText, [userId]);
    const formatted = appointmentsRes.rows.map(formatAppointment);

    res.json({
      success: true,
      data: formatted,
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

// Get available slots for a doctor on a specific date
exports.getAvailableSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.query;

    if (!doctorId || !date) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID and Date are required parameters',
      });
    }

    // Define all possible time slots
    const allSlots = [
      '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
      '12:00', '14:00', '14:30', '15:00', '15:30', '16:00',
      '16:30', '17:00',
    ];

    // Query booked slots on PostgreSQL
    const bookedSlotsRes = await db.query(
      `SELECT time_slot FROM appointments 
       WHERE doctor_id = $1 AND date = $2 AND status != 'Cancelled'`,
      [doctorId, date]
    );

    const bookedSlots = bookedSlotsRes.rows.map((row) => row.time_slot);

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

    // Check if doctor exists in doctors table
    const doctorRes = await db.query('SELECT * FROM doctors WHERE id = $1', [doctorId]);
    if (doctorRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }
    const doctor = doctorRes.rows[0];

    // Check if slot is taken
    const slotCheck = await db.query(
      `SELECT id FROM appointments 
       WHERE doctor_id = $1 AND date = $2 AND time_slot = $3 AND status != 'Cancelled'`,
      [doctorId, date, timeSlot]
    );

    if (slotCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is no longer available',
      });
    }

    const appointmentId = uuidv4();

    // Insert appointment
    await db.query(
      `INSERT INTO appointments (id, patient_id, doctor_id, date, time_slot, status, notes) 
       VALUES ($1, $2, $3, $4, $5, 'Scheduled', $6)`,
      [appointmentId, userId, doctorId, date, timeSlot, notes || '']
    );

    // Fetch user details for socket payload
    const userRes = await db.query('SELECT name, email, phone FROM users WHERE id = $1', [userId]);
    const user = userRes.rows[0] || { name: 'Patient', email: req.user.email, phone: '' };

    const newAppointment = {
      AppointmentID: appointmentId,
      PatientID: userId,
      PatientName: user.name,
      Email: user.email,
      Phone: user.phone,
      DoctorID: doctorId,
      DoctorName: doctor.name,
      Department: doctor.department,
      Date: date,
      TimeSlot: timeSlot,
      Status: 'Scheduled',
      Notes: notes || '',
      CreatedAt: new Date().toISOString(),
      UpdatedAt: new Date().toISOString(),
    };

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('appointmentCreated', {
        appointment: newAppointment,
        message: `New appointment booked with Dr. ${doctor.name}`,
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
    const aptRes = await db.query('SELECT * FROM appointments WHERE id = $1', [appointmentId]);
    if (aptRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }
    const appointment = aptRes.rows[0];

    // Verify ownership
    if (appointment.patient_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to modify this appointment',
      });
    }

    const newDate = date || appointment.date;
    const newTimeSlot = timeSlot || appointment.time_slot;

    // Check if new slot is taken
    if (date || timeSlot) {
      const slotCheck = await db.query(
        `SELECT id FROM appointments 
         WHERE id != $1 AND doctor_id = $2 AND date = $3 AND time_slot = $4 AND status != 'Cancelled'`,
        [appointmentId, appointment.doctor_id, newDate, newTimeSlot]
      );

      if (slotCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is not available',
        });
      }
    }

    const mergedNotes = notes !== undefined ? notes : appointment.notes;

    // Update appointment
    await db.query(
      `UPDATE appointments 
       SET date = $1, time_slot = $2, notes = $3, status = 'Rescheduled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [newDate, newTimeSlot, mergedNotes, appointmentId]
    );

    const updateData = {
      Date: newDate,
      TimeSlot: newTimeSlot,
      Notes: mergedNotes,
      Status: 'Rescheduled',
      UpdatedAt: new Date().toISOString(),
    };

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
    const aptRes = await db.query('SELECT * FROM appointments WHERE id = $1', [appointmentId]);
    if (aptRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }
    const appointment = aptRes.rows[0];

    // Verify ownership
    if (appointment.patient_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this appointment',
      });
    }

    if (appointment.status === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already cancelled',
      });
    }

    const mergedNotes = reason ? `${appointment.notes} | Cancellation reason: ${reason}` : appointment.notes;

    // Cancel appointment
    await db.query(
      `UPDATE appointments 
       SET status = 'Cancelled', notes = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [mergedNotes, appointmentId]
    );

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
    const queryText = `
      SELECT 
        a.id, 
        a.patient_id, 
        u.name as patient_name,
        u.email as email,
        u.phone as phone,
        a.doctor_id, 
        d.name as doctor_name,
        d.department as department,
        a.date, 
        a.time_slot, 
        a.status, 
        a.notes, 
        a.prescription,
        a.doctor_notes,
        a.created_at, 
        a.updated_at
      FROM appointments a
      JOIN users u ON a.patient_id = u.id
      JOIN doctors d ON a.doctor_id = d.id
      ORDER BY a.date DESC, a.time_slot DESC
    `;

    const appointmentsRes = await db.query(queryText);
    const formatted = appointmentsRes.rows.map(formatAppointment);

    res.json({
      success: true,
      data: formatted,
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

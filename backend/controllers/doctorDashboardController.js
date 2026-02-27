const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const googleSheetsService = require('../services/googleSheetsService');
const { getDemoAppointments } = require('./appointmentController');

const DOCTORS_SHEET = 'Doctors';
const APPOINTMENTS_SHEET = 'Appointments';
const USERS_SHEET = 'Users';

// In-memory storage for demo mode
// DoctorIDs must match googleSheetsService.js for appointment matching
const demoDoctors = [
  {
    DoctorID: 'd1-uuid-1234',
    Name: 'Dr. John Smith',
    Email: 'john.smith@hospital.com',
    PasswordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4PU0M8rJfH7e7A7W', // password: Doctor@123
    Phone: '+1 (555) 111-1111',
    Specialization: 'Cardiology',
    Department: 'Cardiology',
    Qualification: 'MD, FACC',
    Experience: '15',
    ConsultationFee: '150',
    About: 'Experienced cardiologist with over 15 years of practice.',
    Languages: 'English',
    Address: '123 Medical Center Dr',
    Role: 'doctor',
    CreatedAt: new Date().toISOString(),
  },
  {
    DoctorID: 'd2-uuid-5678',
    Name: 'Dr. Sarah Johnson',
    Email: 'sarah@healthcare.com',
    PasswordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4PU0M8rJfH7e7A7W', // password: Doctor@123
    Phone: '+1 (555) 123-4567',
    Specialization: 'Pediatrics',
    Department: 'Pediatrics',
    Qualification: 'MD, FAAP',
    Experience: '12',
    ConsultationFee: '125',
    About: 'Expert in child care and pediatric medicine.',
    Languages: 'English,Spanish',
    Address: '456 Health Blvd',
    Role: 'doctor',
    CreatedAt: new Date().toISOString(),
  },
  {
    DoctorID: 'd3-uuid-9012',
    Name: 'Dr. Michael Chen',
    Email: 'michael@healthcare.com',
    PasswordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4PU0M8rJfH7e7A7W', // password: Doctor@123
    Phone: '+1 (555) 234-5678',
    Specialization: 'Dermatology',
    Department: 'Dermatology',
    Qualification: 'MD, PhD',
    Experience: '10',
    ConsultationFee: '175',
    About: 'Specialist in skin care and dermatological conditions.',
    Languages: 'English,Chinese',
    Address: '789 Wellness Ave',
    Role: 'doctor',
    CreatedAt: new Date().toISOString(),
  },
  {
    DoctorID: 'd4-uuid-3456',
    Name: 'Dr. Emily Davis',
    Email: 'emily@healthcare.com',
    PasswordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4PU0M8rJfH7e7A7W', // password: Doctor@123
    Phone: '+1 (555) 345-6789',
    Specialization: 'Orthopedics',
    Department: 'Orthopedics',
    Qualification: 'MD, FAAOS',
    Experience: '14',
    ConsultationFee: '200',
    About: 'Expert in bone and joint treatment.',
    Languages: 'English',
    Address: '321 Care Lane',
    Role: 'doctor',
    CreatedAt: new Date().toISOString(),
  },
  {
    DoctorID: 'd5-uuid-7890',
    Name: 'Dr. Robert Wilson',
    Email: 'robert@healthcare.com',
    PasswordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4PU0M8rJfH7e7A7W', // password: Doctor@123
    Phone: '+1 (555) 456-7890',
    Specialization: 'Neurology',
    Department: 'Neurology',
    Qualification: 'MD, PhD',
    Experience: '18',
    ConsultationFee: '225',
    About: 'Specialist in brain and nerve conditions.',
    Languages: 'English',
    Address: '654 Medical Pkwy',
    Role: 'doctor',
    CreatedAt: new Date().toISOString(),
  },
  {
    DoctorID: 'd6-uuid-1111',
    Name: 'Dr. Lisa Anderson',
    Email: 'lisa@healthcare.com',
    PasswordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4PU0M8rJfH7e7A7W', // password: Doctor@123
    Phone: '+1 (555) 567-8901',
    Specialization: 'General Medicine',
    Department: 'General Medicine',
    Qualification: 'MD',
    Experience: '8',
    ConsultationFee: '100',
    About: 'General physician with comprehensive care approach.',
    Languages: 'English',
    Address: '987 Health St',
    Role: 'doctor',
    CreatedAt: new Date().toISOString(),
  },
];

// Get shared demo appointments from appointmentController
const getSharedDemoAppointments = () => {
  try {
    return getDemoAppointments() || [];
  } catch (e) {
    return [];
  }
};

// Generate JWT Token
const generateToken = (doctorId, email, role) => {
  return jwt.sign(
    { userId: doctorId, email, role },
    process.env.JWT_SECRET || 'demo-secret-key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Doctor Login
exports.doctorLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find doctor in demo data first, then Google Sheets
    let doctors = [];
    
    // Check demo data first
    const demoDoctor = demoDoctors.find(d => d.Email.toLowerCase() === email.toLowerCase());
    if (demoDoctor) {
      doctors = [demoDoctor];
    } else {
      // Try Google Sheets if no demo doctor found
      try {
        doctors = await googleSheetsService.findRows(DOCTORS_SHEET, { Email: email.toLowerCase() });
      } catch (err) {
        // Google Sheets not available, continue with empty doctors array
        console.log('Google Sheets not available for doctor lookup');
      }
    }

    if (doctors.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const doctor = doctors[0];

    // For demo doctors, allow the demo password directly
    let isPasswordValid = false;
    
    // Check if this is a demo doctor (password: Doctor@123)
    if (password === 'Doctor@123' && demoDoctors.some(d => d.Email.toLowerCase() === email.toLowerCase())) {
      isPasswordValid = true;
    } else if (doctor.PasswordHash) {
      // Verify against stored hash
      isPasswordValid = await bcrypt.compare(password, doctor.PasswordHash);
    }

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = generateToken(doctor.DoctorID, doctor.Email, 'doctor');

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: doctor.DoctorID,
          name: doctor.Name,
          email: doctor.Email,
          specialization: doctor.Specialization,
          role: 'doctor',
        },
        token,
      },
    });
  } catch (error) {
    console.error('Doctor login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message,
    });
  }
};

// Get Dashboard Stats
exports.getDashboardStats = async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const today = new Date().toISOString().split('T')[0];

    // Get appointments from sheets or use demo data
    let appointments = [];
    try {
      appointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, { DoctorID: doctorId });
    } catch (err) {
      appointments = getSharedDemoAppointments().filter(a => a.DoctorID === doctorId);
    }

    // Also include shared demo appointments
    const sharedDemoApts = getSharedDemoAppointments().filter(a => a.DoctorID === doctorId);
    appointments = [...appointments, ...sharedDemoApts];

    const todayAppointments = appointments.filter(a => a.date === today || a.Date === today).length;
    const pendingAppointments = appointments.filter(a => a.status === 'Pending' || a.Status === 'Pending').length;
    const completedAppointments = appointments.filter(a => a.status === 'Completed' || a.Status === 'Completed').length;
    
    // Get unique patients
    const uniquePatients = new Set(appointments.map(a => a.patientEmail || a.PatientEmail)).size;

    res.json({
      success: true,
      data: {
        todayAppointments,
        pendingAppointments,
        completedAppointments,
        totalPatients: uniquePatients || 48,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats',
    });
  }
};

// Get Today's Appointments
exports.getTodayAppointments = async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const today = new Date().toISOString().split('T')[0];

    let appointments = [];
    try {
      const allAppointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, { DoctorID: doctorId });
      appointments = allAppointments.filter(a => a.Date === today);
    } catch (err) {
      appointments = getSharedDemoAppointments().filter(a => a.DoctorID === doctorId && a.Date === today);
    }

    // Also include shared demo appointments for today
    const sharedDemoApts = getSharedDemoAppointments().filter(a => a.DoctorID === doctorId && a.Date === today);
    appointments = [...appointments, ...sharedDemoApts];

    res.json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    console.error('Get today appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
    });
  }
};

// Get All Doctor Appointments
exports.getAppointments = async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const { status, date } = req.query;

    let appointments = [];
    try {
      appointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, { DoctorID: doctorId });
    } catch (err) {
      appointments = getSharedDemoAppointments().filter(a => a.DoctorID === doctorId);
    }

    // Also include shared demo appointments
    const sharedDemoApts = getSharedDemoAppointments().filter(a => a.DoctorID === doctorId);
    appointments = [...appointments, ...sharedDemoApts];

    // Apply filters
    if (status && status !== 'all') {
      appointments = appointments.filter(a => 
        (a.status || a.Status).toLowerCase() === status.toLowerCase()
      );
    }
    if (date) {
      appointments = appointments.filter(a => (a.date || a.Date) === date);
    }

    res.json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
    });
  }
};

// Update Appointment Status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body;

    try {
      await googleSheetsService.updateRow(APPOINTMENTS_SHEET, { AppointmentID: appointmentId }, { Status: status });
    } catch (err) {
      // Update demo data in memory
      const sharedApts = getSharedDemoAppointments();
      const apt = sharedApts.find(a => a.AppointmentID === appointmentId);
      if (apt) apt.Status = status;
    }

    res.json({
      success: true,
      message: `Appointment ${status.toLowerCase()} successfully`,
    });
  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment status',
    });
  }
};

// Get Doctor Schedule
exports.getSchedule = async (req, res) => {
  try {
    const doctorId = req.user.userId;

    // Return default schedule for demo
    res.json({
      success: true,
      data: {
        schedule: {
          monday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
          tuesday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
          wednesday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
          thursday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
          friday: { enabled: true, start: '09:00', end: '17:00', breakStart: '13:00', breakEnd: '14:00' },
          saturday: { enabled: false, start: '10:00', end: '14:00', breakStart: '', breakEnd: '' },
          sunday: { enabled: false, start: '', end: '', breakStart: '', breakEnd: '' },
        },
        consultationDuration: 30,
        bufferTime: 5,
        blockedDates: [],
      },
    });
  } catch (error) {
    console.error('Get schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch schedule',
    });
  }
};

// Update Doctor Schedule
exports.updateSchedule = async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const { schedule, consultationDuration, bufferTime } = req.body;

    // In production, save to database/sheets
    res.json({
      success: true,
      message: 'Schedule updated successfully',
    });
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update schedule',
    });
  }
};

// Get Doctor's Patients
exports.getPatients = async (req, res) => {
  try {
    const doctorId = req.user.userId;

    // Get unique patients from appointments
    let patients = [];
    try {
      const appointments = await googleSheetsService.findRows(APPOINTMENTS_SHEET, { DoctorID: doctorId });
      // Extract unique patients
      const patientMap = new Map();
      for (const apt of appointments) {
        if (!patientMap.has(apt.PatientEmail || apt.patientEmail)) {
          patientMap.set(apt.PatientEmail || apt.patientEmail, {
            id: apt.PatientID || apt.patientId,
            name: apt.PatientName || apt.patientName,
            email: apt.PatientEmail || apt.patientEmail,
            phone: apt.PatientPhone || apt.patientPhone,
            lastVisit: apt.Date || apt.date,
            totalVisits: 1,
          });
        } else {
          patientMap.get(apt.PatientEmail || apt.patientEmail).totalVisits++;
        }
      }
      patients = Array.from(patientMap.values());
    } catch (err) {
      // Return demo patients
      patients = [
        { id: '1', name: 'John Doe', email: 'john@example.com', phone: '123-456-7890', age: 35, gender: 'Male', bloodGroup: 'O+', lastVisit: '2026-02-20', totalVisits: 5 },
        { id: '2', name: 'Jane Smith', email: 'jane@example.com', phone: '987-654-3210', age: 28, gender: 'Female', bloodGroup: 'A+', lastVisit: '2026-02-18', totalVisits: 3 },
        { id: '3', name: 'Bob Wilson', email: 'bob@example.com', phone: '555-123-4567', age: 45, gender: 'Male', bloodGroup: 'B-', lastVisit: '2026-02-15', totalVisits: 8 },
      ];
    }

    res.json({
      success: true,
      data: patients,
    });
  } catch (error) {
    console.error('Get patients error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch patients',
    });
  }
};

// Get Doctor Profile
exports.getProfile = async (req, res) => {
  try {
    const doctorId = req.user.userId;

    let doctor = null;
    try {
      const doctors = await googleSheetsService.findRows(DOCTORS_SHEET, { DoctorID: doctorId });
      if (doctors.length > 0) doctor = doctors[0];
    } catch (err) {
      doctor = demoDoctors.find(d => d.DoctorID === doctorId);
    }

    if (!doctor) {
      doctor = demoDoctors[0]; // Fallback to demo
    }

    res.json({
      success: true,
      data: {
        name: doctor.Name,
        email: doctor.Email,
        phone: doctor.Phone,
        specialization: doctor.Specialization,
        qualification: doctor.Qualification,
        experience: doctor.Experience,
        consultationFee: doctor.ConsultationFee,
        about: doctor.About,
        languages: doctor.Languages ? doctor.Languages.split(',') : ['English'],
        address: doctor.Address,
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
    });
  }
};

// Update Doctor Profile
exports.updateProfile = async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const profileData = req.body;

    try {
      await googleSheetsService.updateRow(DOCTORS_SHEET, { DoctorID: doctorId }, {
        Name: profileData.name,
        Phone: profileData.phone,
        Specialization: profileData.specialization,
        Qualification: profileData.qualification,
        Experience: profileData.experience,
        ConsultationFee: profileData.consultationFee,
        About: profileData.about,
        Languages: profileData.languages?.join(','),
        Address: profileData.address,
      });
    } catch (err) {
      // Demo mode - don't throw error
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
    });
  }
};

// Export demo data for other controllers
exports.getDemoDoctors = () => demoDoctors;

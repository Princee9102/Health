const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

// Map SQL row to standard format expected by frontend React client
const formatAppointment = (row) => ({
  id: row.id,
  patientId: row.patient_id || '',
  doctorId: row.doctor_id || '',
  patientName: row.patient_name || 'Patient',
  time: row.time_slot,
  timeSlot: row.time_slot,
  status: row.status ? row.status.charAt(0).toUpperCase() + row.status.slice(1) : 'Scheduled',
  type: 'Consultation',
  notes: row.notes || '',
  prescription: row.prescription || '',
  doctorNotes: row.doctor_notes || '',
  Date: typeof row.date === 'string' ? row.date : row.date.toISOString().split('T')[0],
  date: typeof row.date === 'string' ? row.date : row.date.toISOString().split('T')[0],
  email: row.email || '',
  patientEmail: row.email || '',
  phone: row.phone || '',
  patientPhone: row.phone || '',
});

// Generate JWT Token
const generateToken = (doctorId, email, role) => {
  return jwt.sign(
    { userId: doctorId, email, role },
    process.env.JWT_SECRET || 'healthcare_booking_system_secret_key_2026_very_secure_jwt',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Doctor Login
exports.doctorLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check if doctor is in doctors table (approved/active)
    const activeDocRes = await db.query('SELECT * FROM doctors WHERE email = $1', [email.toLowerCase()]);
    if (activeDocRes.rows.length > 0) {
      const doctor = activeDocRes.rows[0];
      const isPasswordValid = await bcrypt.compare(password, doctor.password_hash);
      
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      const token = generateToken(doctor.id, doctor.email, 'doctor');

      return res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: doctor.id,
            name: doctor.name,
            email: doctor.email,
            specialization: doctor.specialization,
            role: 'doctor',
          },
          token,
        },
      });
    }

    // 2. Check if doctor is in pending_doctors table (awaiting approval)
    const pendingDocRes = await db.query('SELECT * FROM pending_doctors WHERE email = $1', [email.toLowerCase()]);
    if (pendingDocRes.rows.length > 0) {
      const doctor = pendingDocRes.rows[0];
      const isPasswordValid = await bcrypt.compare(password, doctor.password_hash);
      
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      return res.status(403).json({
        success: false,
        message: 'Your account is pending approval. Please wait for admin verification.',
      });
    }

    // 3. Not found in either
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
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

// Doctor Registration
exports.doctorRegister = async (req, res) => {
  try {
    const { name, email, password, phone, specialization, experience, hospital, degreeFile, degreeUrl } = req.body;

    // Check if email already registered
    const docRes = await db.query('SELECT * FROM doctors WHERE email = $1', [email.toLowerCase()]);
    if (docRes.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'A doctor with this email already exists' });
    }

    const pendingRes = await db.query('SELECT * FROM pending_doctors WHERE email = $1', [email.toLowerCase()]);
    if (pendingRes.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Your application is already pending review' });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);
    const docId = uuidv4();

    await db.query(
      `INSERT INTO pending_doctors (id, name, email, password_hash, phone, specialization, experience, hospital, 
        degree_file_name, degree_file_type, degree_file_size, degree_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        docId,
        name,
        email.toLowerCase(),
        passwordHash,
        phone || null,
        specialization || null,
        experience ? parseInt(experience) : 0,
        hospital || null,
        degreeFile?.fileName || null,
        degreeFile?.fileType || null,
        degreeFile?.fileSize || null,
        degreeUrl || null
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully. Waiting for admin approval.',
    });
  } catch (error) {
    console.error('Doctor registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Doctor registration failed',
      error: error.message,
    });
  }
};

// Get Dashboard Stats
exports.getDashboardStats = async (req, res) => {
  try {
    const doctorId = req.user.userId;

    // Run parallel queries to get stats
    const todayRes = await db.query(
      "SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND date = CURRENT_DATE AND status != 'Cancelled'",
      [doctorId]
    );
    const pendingRes = await db.query(
      "SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND status = 'Scheduled'",
      [doctorId]
    );
    const completedRes = await db.query(
      "SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND status = 'Completed'",
      [doctorId]
    );
    const patientsRes = await db.query(
      "SELECT COUNT(DISTINCT patient_id) FROM appointments WHERE doctor_id = $1",
      [doctorId]
    );
    const earningsRes = await db.query(
      "SELECT SUM(COALESCE(d.consultation_fee, 0)) as earnings FROM appointments a JOIN doctors d ON a.doctor_id = d.id WHERE a.doctor_id = $1 AND a.status = 'Completed'",
      [doctorId]
    );

    res.json({
      success: true,
      data: {
        todayAppointments: parseInt(todayRes.rows[0].count),
        pendingAppointments: parseInt(pendingRes.rows[0].count),
        completedAppointments: parseInt(completedRes.rows[0].count),
        totalPatients: parseInt(patientsRes.rows[0].count),
        totalEarnings: parseFloat(earningsRes.rows[0].earnings || 0),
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

    const queryText = `
      SELECT a.*, u.name as patient_name, u.email as email, u.phone as phone
      FROM appointments a
      JOIN users u ON a.patient_id = u.id
      WHERE a.doctor_id = $1 AND a.date = CURRENT_DATE
      ORDER BY a.time_slot ASC
    `;

    const appointmentsRes = await db.query(queryText, [doctorId]);
    const formatted = appointmentsRes.rows.map(formatAppointment);

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('Get today appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
    });
  }
};

// Get All Doctor Appointments with filters
exports.getAppointments = async (req, res) => {
  try {
    const doctorId = req.user.userId;
    const { status, date } = req.query;

    let queryText = `
      SELECT a.*, u.name as patient_name, u.email as email, u.phone as phone
      FROM appointments a
      JOIN users u ON a.patient_id = u.id
      WHERE a.doctor_id = $1
    `;

    const params = [doctorId];
    let paramIndex = 2;

    if (status && status !== 'all') {
      // Lowercase matching status
      queryText += ` AND LOWER(a.status) = $${paramIndex}`;
      params.push(status.toLowerCase());
      paramIndex++;
    }

    if (date) {
      queryText += ` AND a.date = $${paramIndex}`;
      params.push(date);
      paramIndex++;
    }

    queryText += ' ORDER BY a.date DESC, a.time_slot DESC';

    const appointmentsRes = await db.query(queryText, params);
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
    });
  }
};

// Update Appointment Status
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    await db.query(
      'UPDATE appointments SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [status, appointmentId]
    );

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

    const scheduleRes = await db.query('SELECT * FROM schedules WHERE doctor_id = $1', [doctorId]);
    
    if (scheduleRes.rows.length === 0) {
      // Return default template schedule if not exists
      return res.json({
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
    }

    const scheduleRow = scheduleRes.rows[0];
    res.json({
      success: true,
      data: {
        schedule: JSON.parse(scheduleRow.schedule_json),
        consultationDuration: scheduleRow.consultation_duration,
        bufferTime: scheduleRow.buffer_time,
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

    const scheduleJson = JSON.stringify(schedule);

    await db.query(
      `INSERT INTO schedules (doctor_id, schedule_json, consultation_duration, buffer_time)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (doctor_id) 
       DO UPDATE SET schedule_json = EXCLUDED.schedule_json, 
                     consultation_duration = EXCLUDED.consultation_duration, 
                     buffer_time = EXCLUDED.buffer_time`,
      [doctorId, scheduleJson, consultationDuration || 30, bufferTime || 5]
    );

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

// Get Doctor's Patients list
exports.getPatients = async (req, res) => {
  try {
    const doctorId = req.user.userId;

    const queryText = `
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.phone, 
        MAX(a.date) as last_visit, 
        COUNT(a.id) as total_visits
      FROM appointments a
      JOIN users u ON a.patient_id = u.id
      WHERE a.doctor_id = $1
      GROUP BY u.id, u.name, u.email, u.phone
      ORDER BY last_visit DESC
    `;

    const patientsRes = await db.query(queryText, [doctorId]);
    
    const patients = patientsRes.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone || 'N/A',
      lastVisit: typeof row.last_visit === 'string' ? row.last_visit : row.last_visit.toISOString().split('T')[0],
      totalVisits: parseInt(row.total_visits),
      // Mocks for UI enrichment
      age: 32 + (row.name.charCodeAt(0) % 15), 
      gender: row.name.charCodeAt(0) % 2 === 0 ? 'Male' : 'Female',
      bloodGroup: ['O+', 'A+', 'B+', 'AB+'][row.name.charCodeAt(0) % 4]
    }));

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

    const doctorRes = await db.query('SELECT * FROM doctors WHERE id = $1', [doctorId]);
    
    if (doctorRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found',
      });
    }

    const doctor = doctorRes.rows[0];

    res.json({
      success: true,
      data: {
        name: doctor.name,
        email: doctor.email,
        phone: doctor.phone || '',
        specialization: doctor.specialization || '',
        qualification: doctor.qualification || '',
        experience: doctor.experience || 0,
        consultationFee: doctor.consultation_fee ? parseFloat(doctor.consultation_fee) : 0,
        about: doctor.about || '',
        languages: doctor.languages ? doctor.languages.split(',') : ['English'],
        address: doctor.address || '',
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

    const languagesStr = profileData.languages ? profileData.languages.join(',') : 'English';

    await db.query(
      `UPDATE doctors 
       SET name = $1, phone = $2, specialization = $3, qualification = $4, 
           experience = $5, consultation_fee = $6, about = $7, languages = $8, address = $9
       WHERE id = $10`,
      [
        profileData.name,
        profileData.phone || null,
        profileData.specialization || null,
        profileData.qualification || null,
        profileData.experience ? parseInt(profileData.experience) : 0,
        profileData.consultationFee ? parseFloat(profileData.consultationFee) : 0.00,
        profileData.about || null,
        languagesStr,
        profileData.address || null,
        doctorId
      ]
    );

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

// Update Appointment Notes & Prescription
exports.updateAppointmentNotes = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { prescription, doctorNotes } = req.body;

    await db.query(
      `UPDATE appointments 
       SET prescription = $1, doctor_notes = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [prescription || null, doctorNotes || null, appointmentId]
    );

    res.json({
      success: true,
      message: 'Prescription and notes updated successfully',
    });
  } catch (error) {
    console.error('Update appointment notes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment notes',
    });
  }
};

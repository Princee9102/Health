const express = require('express');
const router = express.Router();
const doctorDashboardController = require('../controllers/doctorDashboardController');
const { authenticate, authorizeDoctor } = require('../middleware/auth');

// Doctor Authentication (public routes)
router.post('/auth/doctor/login', doctorDashboardController.doctorLogin);
router.post('/auth/doctor/register', doctorDashboardController.doctorRegister);

// Dashboard (protected routes)
router.get('/doctor/dashboard/stats', authenticate, authorizeDoctor, doctorDashboardController.getDashboardStats);
router.get('/doctor/appointments/today', authenticate, authorizeDoctor, doctorDashboardController.getTodayAppointments);

// Appointments (protected routes)
router.get('/doctor/appointments', authenticate, authorizeDoctor, doctorDashboardController.getAppointments);
router.put('/doctor/appointments/:appointmentId/status', authenticate, authorizeDoctor, doctorDashboardController.updateAppointmentStatus);
router.put('/doctor/appointments/:appointmentId/notes', authenticate, authorizeDoctor, doctorDashboardController.updateAppointmentNotes);

// Schedule (protected routes)
router.get('/doctor/schedule', authenticate, authorizeDoctor, doctorDashboardController.getSchedule);
router.put('/doctor/schedule', authenticate, authorizeDoctor, doctorDashboardController.updateSchedule);

// Patients (protected routes)
router.get('/doctor/patients', authenticate, authorizeDoctor, doctorDashboardController.getPatients);

// Profile (protected routes)
router.get('/doctor/profile', authenticate, authorizeDoctor, doctorDashboardController.getProfile);
router.put('/doctor/profile', authenticate, authorizeDoctor, doctorDashboardController.updateProfile);

module.exports = router;

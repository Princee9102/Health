const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { bookingLimiter } = require('../middleware/rateLimiter');

// All routes require authentication
router.use(authenticate);

// Get user's appointments
router.get('/my-appointments', appointmentController.getUserAppointments);

// Get available time slots
router.get('/available-slots', appointmentController.getAvailableSlots);

// Create new appointment
router.post(
  '/',
  bookingLimiter,
  validate('createAppointment'),
  appointmentController.createAppointment
);

// Update appointment
router.put(
  '/:appointmentId',
  validate('updateAppointment'),
  appointmentController.updateAppointment
);

// Cancel appointment
router.delete(
  '/:appointmentId',
  appointmentController.cancelAppointment
);

// Admin route - get all appointments
router.get('/all', isAdmin, appointmentController.getAllAppointments);

module.exports = router;

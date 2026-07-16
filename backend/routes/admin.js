const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Pending applications (admin only)
router.get('/pending', authenticate, isAdmin, adminController.getPendingDoctors);
router.get('/stats', authenticate, isAdmin, adminController.getStats);

// Action triggers (admin only)
router.post('/approve/:doctorId', authenticate, isAdmin, adminController.approveDoctor);
router.post('/reject/:doctorId', authenticate, isAdmin, adminController.rejectDoctor);

module.exports = router;

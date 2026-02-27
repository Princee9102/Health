const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');

// Public routes (no authentication required)
router.get('/', doctorController.getAllDoctors);
router.get('/departments', doctorController.getDepartments);
router.get('/department/:department', doctorController.getDoctorsByDepartment);
router.get('/:doctorId', doctorController.getDoctorById);

module.exports = router;

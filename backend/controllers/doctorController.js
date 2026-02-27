const googleSheetsService = require('../services/googleSheetsService');

const DOCTORS_SHEET = 'Doctors';

// Get all doctors
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await googleSheetsService.getSheetData(DOCTORS_SHEET);

    // Filter active doctors only
    const activeDoctors = doctors.filter((doc) => doc.Status === 'Active');

    res.json({
      success: true,
      data: activeDoctors,
    });
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
      error: error.message,
    });
  }
};

// Get doctors by department
exports.getDoctorsByDepartment = async (req, res) => {
  try {
    const { department } = req.params;

    const allDoctors = await googleSheetsService.getSheetData(DOCTORS_SHEET);
    
    const doctors = allDoctors.filter(
      (doc) => doc.Department === department && doc.Status === 'Active'
    );

    res.json({
      success: true,
      data: doctors,
    });
  } catch (error) {
    console.error('Get doctors by department error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
      error: error.message,
    });
  }
};

// Get single doctor details
exports.getDoctorById = async (req, res) => {
  try {
    const { doctorId } = req.params;

    const doctors = await googleSheetsService.findRows(DOCTORS_SHEET, {
      DoctorID: doctorId,
    });

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    res.json({
      success: true,
      data: doctors[0],
    });
  } catch (error) {
    console.error('Get doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor details',
      error: error.message,
    });
  }
};

// Get all departments
exports.getDepartments = async (req, res) => {
  try {
    const doctors = await googleSheetsService.getSheetData(DOCTORS_SHEET);

    // Extract unique departments
    const departments = [...new Set(doctors.map((doc) => doc.Department))].filter(Boolean);

    res.json({
      success: true,
      data: departments,
    });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch departments',
      error: error.message,
    });
  }
};

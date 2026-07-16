
const firestoreService = require('../services/firestoreService');

// Get all doctors
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await firestoreService.getAllDoctors();
    res.json({
      success: true,
      data: doctors,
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
    const allDoctors = await firestoreService.getAllDoctors();
    const doctors = allDoctors.filter(
      (doc) => doc.Department === department && doc.status === 'Active'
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
    const doctor = await firestoreService.getDoctorById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }
    res.json({
      success: true,
      data: doctor,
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
    const doctors = await firestoreService.getAllDoctors();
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

// Delete a doctor by ID
exports.deleteDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    console.log('🗑️ Deleting doctor:', doctorId);
    
    if (!doctorId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID is required',
      });
    }

    await firestoreService.deleteDoctor(doctorId);
    console.log('✅ Doctor deleted successfully:', doctorId);
    
    res.json({
      success: true,
      message: 'Doctor deleted successfully',
    });
  } catch (error) {
    console.error('❌ Delete doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete doctor',
      error: error.message,
    });
  }
};

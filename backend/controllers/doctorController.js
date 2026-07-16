const db = require('../config/db');

// Map SQL row to standard format expected by frontend React client
const formatDoctor = (row) => ({
  DoctorID: row.id,
  id: row.id,
  Name: row.name,
  Email: row.email,
  Phone: row.phone || '',
  Specialization: row.specialization || '',
  Department: row.department || row.specialization || 'General Medicine',
  Qualification: row.qualification || '',
  Experience: row.experience || 0,
  ConsultationFee: row.consultation_fee ? parseFloat(row.consultation_fee) : 0,
  About: row.about || '',
  Languages: row.languages ? row.languages.split(',') : ['English'],
  Address: row.address || '',
  Status: row.status || 'Active',
  status: row.status || 'Active',
  approvedAt: row.approved_at,
  approvedBy: row.approved_by,
  createdAt: row.created_at,
});

// Get all doctors
exports.getAllDoctors = async (req, res) => {
  try {
    const doctorsRes = await db.query("SELECT * FROM doctors WHERE status = 'Active' ORDER BY name ASC");
    const formatted = doctorsRes.rows.map(formatDoctor);

    res.json({
      success: true,
      data: formatted,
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
    const doctorsRes = await db.query(
      "SELECT * FROM doctors WHERE department = $1 AND status = 'Active' ORDER BY name ASC",
      [department]
    );
    const formatted = doctorsRes.rows.map(formatDoctor);

    res.json({
      success: true,
      data: formatted,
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
    const doctorRes = await db.query('SELECT * FROM doctors WHERE id = $1', [doctorId]);
    
    if (doctorRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    res.json({
      success: true,
      data: formatDoctor(doctorRes.rows[0]),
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
    const departmentsRes = await db.query(
      "SELECT DISTINCT department FROM doctors WHERE status = 'Active' AND department IS NOT NULL AND department != ''"
    );
    const departments = departmentsRes.rows.map((row) => row.department);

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

// Delete a doctor by ID (Admin Dashboard)
exports.deleteDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    console.log('🗑️ Deleting doctor from PostgreSQL:', doctorId);
    
    if (!doctorId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID is required',
      });
    }

    const checkDoctor = await db.query('SELECT name FROM doctors WHERE id = $1', [doctorId]);
    if (checkDoctor.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found in database',
      });
    }

    await db.query('DELETE FROM doctors WHERE id = $1', [doctorId]);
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

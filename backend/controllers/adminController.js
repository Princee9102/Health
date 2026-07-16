const db = require('../config/db');

// List all pending doctor applications
exports.getPendingDoctors = async (req, res) => {
  try {
    const pendingRes = await db.query('SELECT * FROM pending_doctors ORDER BY created_at DESC');
    
    const formatted = pendingRes.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone || '',
      specialization: row.specialization || '',
      experience: row.experience || 0,
      hospital: row.hospital || '',
      degreeFile: {
        fileName: row.degree_file_name,
        fileType: row.degree_file_type,
        fileSize: row.degree_file_size,
      },
      degreeUrl: row.degree_url,
      status: row.status,
      createdAt: row.created_at,
    }));

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('Get pending doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending applications',
      error: error.message,
    });
  }
};

// Approve doctor application
exports.approveDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const adminEmail = req.user?.email || 'admin@healthclinic.com';

    // 1. Fetch from pending_doctors
    const pendingRes = await db.query('SELECT * FROM pending_doctors WHERE id = $1', [doctorId]);
    if (pendingRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor application not found',
      });
    }

    const doc = pendingRes.rows[0];

    // 2. Insert into doctors table
    await db.query(
      `INSERT INTO doctors (id, name, email, password_hash, phone, specialization, department, qualification, experience, address, status, approved_at, approved_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Active', CURRENT_TIMESTAMP, $11)`,
      [
        doc.id,
        doc.name,
        doc.email,
        doc.password_hash,
        doc.phone,
        doc.specialization,
        doc.specialization || 'General Medicine', // department defaults to specialization
        'MD', // default qualification
        doc.experience,
        doc.hospital || 'City General Hospital', // default address
        adminEmail
      ]
    );

    // 3. Delete from pending_doctors
    await db.query('DELETE FROM pending_doctors WHERE id = $1', [doctorId]);

    res.json({
      success: true,
      message: `${doc.name} has been approved successfully!`,
    });
  } catch (error) {
    console.error('Approve doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve doctor application',
      error: error.message,
    });
  }
};

// Reject doctor application
exports.rejectDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { reason } = req.body;
    const adminEmail = req.user?.email || 'admin@healthclinic.com';

    // 1. Fetch from pending_doctors
    const pendingRes = await db.query('SELECT * FROM pending_doctors WHERE id = $1', [doctorId]);
    if (pendingRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor application not found',
      });
    }

    const doc = pendingRes.rows[0];

    // 2. Add to rejected audit table
    await db.query(
      `INSERT INTO rejected_doctors (id, name, email, phone, specialization, hospital, reason, rejected_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        doc.id,
        doc.name,
        doc.email,
        doc.phone,
        doc.specialization,
        doc.hospital,
        reason || 'Credentials verification failed',
        adminEmail
      ]
    );

    // 3. Delete from pending_doctors
    await db.query('DELETE FROM pending_doctors WHERE id = $1', [doctorId]);

    res.json({
      success: true,
      message: `${doc.name}'s application has been rejected.`,
    });
  } catch (error) {
    console.error('Reject doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject doctor application',
      error: error.message,
    });
  }
};

// Get admin dashboard stats
exports.getStats = async (req, res) => {
  try {
    const pendingRes = await db.query('SELECT COUNT(*) FROM pending_doctors');
    const approvedRes = await db.query('SELECT COUNT(*) FROM doctors');
    const rejectedRes = await db.query('SELECT COUNT(*) FROM rejected_doctors');
    
    // approved today (approved_at >= CURRENT_DATE)
    const approvedTodayRes = await db.query("SELECT COUNT(*) FROM doctors WHERE approved_at >= CURRENT_DATE");

    res.json({
      success: true,
      data: {
        pending: parseInt(pendingRes.rows[0].count),
        approvedToday: parseInt(approvedTodayRes.rows[0].count),
        totalApproved: parseInt(approvedRes.rows[0].count),
        totalRejected: parseInt(rejectedRes.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin statistics',
      error: error.message
    });
  }
};

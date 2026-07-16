const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

// Send Message
exports.sendMessage = async (req, res) => {
  try {
    const { message, recipientId } = req.body;
    const senderId = req.user.userId;
    const role = req.user.role; // 'doctor', 'patient' or 'admin'

    if (!message || !recipientId) {
      return res.status(400).json({
        success: false,
        message: 'Message and recipientId are required',
      });
    }

    const messageId = uuidv4();
    let patientId, doctorId, sender;

    if (role === 'doctor') {
      doctorId = senderId;
      patientId = recipientId;
      sender = 'doctor';
    } else {
      patientId = senderId;
      doctorId = recipientId;
      sender = 'patient';
    }

    await db.query(
      `INSERT INTO messages (id, patient_id, doctor_id, sender, message) 
       VALUES ($1, $2, $3, $4, $5)`,
      [messageId, patientId, doctorId, sender, message]
    );

    // Emit socket event for real-time notification
    const io = req.app.get('io');
    if (io) {
      io.emit('messageReceived', {
        id: messageId,
        patientId,
        doctorId,
        sender,
        message,
        createdAt: new Date().toISOString(),
      });
    }

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: {
        id: messageId,
        patientId,
        doctorId,
        sender,
        message,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message,
    });
  }
};

// Get Messages
exports.getMessages = async (req, res) => {
  try {
    const userId = req.user.userId;
    const role = req.user.role;

    let queryText;
    if (role === 'doctor') {
      queryText = `
        SELECT m.*, u.name as patient_name, u.email as patient_email
        FROM messages m
        JOIN users u ON m.patient_id = u.id
        WHERE m.doctor_id = $1
        ORDER BY m.created_at DESC
      `;
    } else {
      queryText = `
        SELECT m.*, d.name as doctor_name, d.specialization as doctor_specialization
        FROM messages m
        JOIN doctors d ON m.doctor_id = d.id
        WHERE m.patient_id = $1
        ORDER BY m.created_at DESC
      `;
    }

    const messagesRes = await db.query(queryText, [userId]);

    res.json({
      success: true,
      data: messagesRes.rows.map(row => ({
        id: row.id,
        patientId: row.patient_id,
        patientName: row.patient_name || '',
        patientEmail: row.patient_email || '',
        doctorId: row.doctor_id,
        doctorName: row.doctor_name || '',
        doctorSpecialization: row.doctor_specialization || '',
        sender: row.sender,
        message: row.message,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message,
    });
  }
};

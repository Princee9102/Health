const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { authenticate } = require('../middleware/auth');

// Protected messages endpoints
router.post('/messages', authenticate, messageController.sendMessage);
router.get('/messages', authenticate, messageController.getMessages);

module.exports = router;

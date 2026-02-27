const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const googleSheetsService = require('../services/googleSheetsService');

const USERS_SHEET = 'Users';

// In-memory user storage for demo mode
const demoUsers = [];

// Generate JWT Token
const generateToken = (userId, email, role) => {
  return jwt.sign(
    { userId, email, role },
    process.env.JWT_SECRET || 'demo-secret-key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Register new user
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, dateOfBirth, address } = req.body;

    // Check if user already exists
    let existingUsers = await googleSheetsService.findRows(USERS_SHEET, { Email: email.toLowerCase() });
    
    // Also check demo users
    const demoExisting = demoUsers.find(u => u.Email === email.toLowerCase());
    if (demoExisting) {
      existingUsers = [demoExisting];
    }

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user object
    const newUser = {
      UserID: uuidv4(),
      Name: name,
      Email: email.toLowerCase(),
      PasswordHash: passwordHash,
      Phone: phone || '',
      DateOfBirth: dateOfBirth || '',
      Address: address || '',
      Role: 'patient',
      CreatedAt: new Date().toISOString(),
    };

    // Save to Google Sheets or demo storage
    try {
      await googleSheetsService.appendRow(USERS_SHEET, newUser);
    } catch (err) {
      // Store in demo mode
      demoUsers.push(newUser);
    }

    // Generate token
    const token = generateToken(newUser.UserID, newUser.Email, newUser.Role);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: {
          id: newUser.UserID,
          name: newUser.Name,
          email: newUser.Email,
          role: newUser.Role,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message,
    });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user in Google Sheets
    let users = await googleSheetsService.findRows(USERS_SHEET, {
      Email: email.toLowerCase(),
    });

    // Also check demo users
    if (users.length === 0) {
      const demoUser = demoUsers.find(u => u.Email === email.toLowerCase());
      if (demoUser) {
        users = [demoUser];
      }
    }

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const user = users[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.PasswordHash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Generate token
    const token = generateToken(user.UserID, user.Email, user.Role);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.UserID,
          name: user.Name,
          email: user.Email,
          phone: user.Phone,
          role: user.Role,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message,
    });
  }
};

// Get current user profile
exports.getProfile = async (req, res) => {
  try {
    let users = await googleSheetsService.findRows(USERS_SHEET, {
      UserID: req.user.userId,
    });

    // Also check demo users
    if (users.length === 0) {
      const demoUser = demoUsers.find(u => u.UserID === req.user.userId);
      if (demoUser) {
        users = [demoUser];
      }
    }

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const user = users[0];

    res.json({
      success: true,
      data: {
        id: user.UserID,
        name: user.Name,
        email: user.Email,
        phone: user.Phone,
        dateOfBirth: user.DateOfBirth,
        address: user.Address,
        role: user.Role,
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: error.message,
    });
  }
};

// Export demo users for other controllers
exports.getDemoUsers = () => demoUsers;

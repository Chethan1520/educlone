const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// Register
router.post('/register', async (req, res) => {
  try {
    console.log('Incoming registration request:', req.body);
    const { error } = registerSchema.validate(req.body);
    if (error) {
      console.log('Validation error:', error.details[0].message);
      return res.status(400).json({ message: error.details[0].message });
    }

    const { name, email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    console.log('Normalized email:', normalizedEmail);

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    console.log('Existing user found:', existingUser);
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name,
      email: normalizedEmail,
      passwordHash,
      history: []
    });
    console.log('Creating new user:', user);

    await user.save();
    console.log('User saved successfully:', user);

    // Generate token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'change_me_dev_secret', { expiresIn: '30d' });

    const userResponse = user.toObject();
    delete userResponse.passwordHash;

    res.status(201).json({
      user: userResponse,
      token
    });
  } catch (error) {
    // Handle duplicate email error
    if (error && error.code === 11000) {
      console.log('Duplicate email error:', error);
      return res.status(400).json({ message: 'Email is already registered' });
    }
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    console.log('Login request body:', req.body);
    const { error } = loginSchema.validate(req.body);
    if (error) {
      console.log('Login validation error:', error.details[0].message);
      return res.status(400).json({ message: error.details[0].message });
    }

    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    console.log('Normalized login email:', normalizedEmail);

    // Find user
    const user = await User.findOne({ email: normalizedEmail });
    console.log('User found for login:', user);
    if (!user) {
      // More specific error message for email not found
      return res.status(400).json({ message: 'No account found with this email address', errorType: 'email_not_found' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    console.log('Password match:', isMatch);
    if (!isMatch) {
      // More specific error message for incorrect password
      return res.status(400).json({ message: 'Incorrect password', errorType: 'invalid_password' });
    }

    // Generate token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'change_me_dev_secret', { expiresIn: '30d' });

    const userResponse = user.toObject();
    delete userResponse.passwordHash;

    res.json({
      user: userResponse,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify token
router.get('/verify', authMiddleware, (req, res) => {
  res.json(req.user);
});

module.exports = router;
const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

function createTokens(user) {
  const payload = { id: user._id.toString() };
  return {
    accessToken: jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' }),
    refreshToken: jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' })
  };
}

router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], validate, asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });

  const user = await User.create({ name, email, password });
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    user: { id: user._id, name: user.name, email: user.email },
    ...createTokens(user)
  });
}));

router.post('/login', [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
], validate, asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    return res.status(401).json({ success: false, message: 'Incorrect email or password.' });
  }
  res.json({
    success: true,
    message: 'Login successful.',
    user: { id: user._id, name: user.name, email: user.email },
    ...createTokens(user)
  });
}));

router.post('/refresh', [
  body('refreshToken').notEmpty().withMessage('Refresh token is required')
], validate, asyncHandler(async (req, res) => {
  let decoded;
  try {
    decoded = jwt.verify(req.body.refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
  }
  const user = await User.findById(decoded.id);
  if (!user) return res.status(401).json({ success: false, message: 'Account no longer exists.' });
  const accessToken = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ success: true, accessToken, expiresIn: '7d' });
}));

module.exports = router;

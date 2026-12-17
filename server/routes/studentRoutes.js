const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Student = require('../models/Student');
const { protect } = require('../middleware/authMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect);

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

const studentRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('rollNumber').optional().trim().notEmpty().withMessage('Roll number cannot be empty'),
  body('email').optional().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('marks').optional().isArray().withMessage('Marks must be an array'),
  body('marks.*.subject').optional().trim().notEmpty().withMessage('Each mark needs a subject'),
  body('marks.*.score').optional().isFloat({ min: 0, max: 100 }).withMessage('Scores must be between 0 and 100'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  body('enrolledAt').optional().isISO8601().withMessage('enrolledAt must be a valid date')
];

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const search = (req.query.search || '').trim();
  const filter = search ? {
    $or: [
      { name: { $regex: search, $options: 'i' } },
      { rollNumber: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ]
  } : {};

  const sort = req.query.sort === 'marks'
    ? { averageMarks: -1 }
    : { name: 1 };

  const total = await Student.countDocuments(filter);
  let query = Student.find(filter).skip((page - 1) * limit).limit(limit);
  if (req.query.sort === 'marks') {
    const all = await Student.find(filter);
    const average = s => s.marks.length ? s.marks.reduce((a, m) => a + m.score, 0) / s.marks.length : 0;
    all.sort((a, b) => average(b) - average(a));
    const data = all.slice((page - 1) * limit, page * limit);
    return res.json({ success: true, data, total, page, limit, totalPages: Math.ceil(total / limit) });
  }
  const data = await query.sort(sort);
  res.json({ success: true, data, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.get('/:id', [param('id').isMongoId().withMessage('Invalid student ID')], validate,
  asyncHandler(async (req, res) => {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  })
);

router.post('/', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('marks').optional().isArray().withMessage('Marks must be an array'),
  body('marks.*.subject').optional().trim().notEmpty().withMessage('Each mark needs a subject'),
  body('marks.*.score').optional().isFloat({ min: 0, max: 100 }).withMessage('Scores must be between 0 and 100'),
  ...studentRules.filter(rule => false)
], validate, asyncHandler(async (req, res) => {
  const student = await Student.create(req.body);
  res.status(201).json({ success: true, id: student._id, data: student });
}));

router.put('/:id', [
  param('id').isMongoId().withMessage('Invalid student ID'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail()
], validate, asyncHandler(async (req, res) => {
  const allowed = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];
  const replacement = {};
  allowed.forEach(key => { if (req.body[key] !== undefined) replacement[key] = req.body[key]; });
  const student = await Student.findByIdAndUpdate(req.params.id, replacement, {
    new: true, runValidators: true, overwrite: false
  });
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, data: student });
}));

router.patch('/:id', [
  param('id').isMongoId().withMessage('Invalid student ID'),
  ...studentRules
], validate, asyncHandler(async (req, res) => {
  const allowed = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];
  const updates = {};
  allowed.forEach(key => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });
  if (!Object.keys(updates).length) return res.status(400).json({ success: false, message: 'Provide at least one field to update.' });
  const student = await Student.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
  res.json({ success: true, data: student });
}));

router.delete('/:id', [param('id').isMongoId().withMessage('Invalid student ID')], validate,
  asyncHandler(async (req, res) => {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    return res.status(204).send();
  })
);

module.exports = router;

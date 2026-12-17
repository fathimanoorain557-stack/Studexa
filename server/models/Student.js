const mongoose = require('mongoose');

const markSchema = new mongoose.Schema({
  subject: { type: String, required: true, trim: true },
  score: { type: Number, required: true, min: 0, max: 100 }
}, { _id: false });

const studentSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  rollNumber: { type: String, required: true, unique: true, trim: true },
  email: {
    type: String, required: true, unique: true, lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email']
  },
  marks: { type: [markSchema], default: [] },
  enrolledAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

studentSchema.index({ name: 'text', rollNumber: 'text', email: 'text' });

studentSchema.virtual('averageMarks').get(function () {
  if (!this.marks.length) return 0;
  return Math.round(this.marks.reduce((sum, item) => sum + item.score, 0) / this.marks.length);
});

studentSchema.set('toJSON', { virtuals: true });
studentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Student', studentSchema);

 // models/Experience.js
const mongoose = require('mongoose');

const experienceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['work', 'education', 'certification'],
    required: true, 
  },
  title: { type: String, required: true, trim: true },
  company: { type: String, trim: true },
  location: { type: String, trim: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date },
  current: { type: Boolean, default: false },
  description: { type: String, trim: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

// Clear endDate if current is true
experienceSchema.pre('save', function (next) {
  if (this.current) {
    this.endDate = null;
  }
  next();
});

const Experience = mongoose.model('Experience', experienceSchema);

module.exports = {
  Experience,
  ExperienceSchema: experienceSchema,
};
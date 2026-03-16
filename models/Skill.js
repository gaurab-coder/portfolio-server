// models/Skill.js
const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: { type: String, required: true, trim: true },
  proficiency: { type: Number, min: 0, max: 100, default: 80 },
  category: {
    type: String,
    enum: ['frontend', 'backend', 'tools','languages', 'other'],
    default: 'other',
  },
  icon: { type: String, trim: true }, // e.g., emoji, icon name, or URL
  order: { type: Number, default: 0 },
}, { timestamps: true });

const Skill = mongoose.model('Skill', skillSchema);

module.exports = {
  Skill,
  SkillSchema: skillSchema,
};
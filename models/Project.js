// models/Project.js
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: 120,
  },
  slug: {
    type: String,
    unique: true,
    trim: true,
    lowercase: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  thumbnail: {
    type: String, 
    default: null,
  },
  liveUrl: { type: String, trim: true },
  repoUrl: { type: String, trim: true },
  technologies: { type: [String], default: [] },
  featured: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: false },
  publishedAt: { type: Date, default: null },
}, { timestamps: true });

// Indexes
projectSchema.index({ slug: 1 }, { unique: true });
projectSchema.index({ isPublished: 1, order: 1 });
projectSchema.index({ userId: 1 });

// Pre-save: auto-generate slug & handle publishedAt
projectSchema.pre('save', function (next) {
  if (this.isModified('title') && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  if (this.isPublished && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  if (!this.isPublished && this.publishedAt) {
    this.publishedAt = null;
  }

  next();
});

const Project = mongoose.model('Project', projectSchema);

module.exports = {
  Project,
  ProjectSchema: projectSchema, // ← Important: export schema for Swagger
};
 // models/Series.js
const mongoose = require('mongoose');

/**
 * @desc Represents a multi-part blog series
 * Can be reused across multiple blog posts
 */
const SeriesSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Series title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Web Development',
        'Mobile Development',
        'Data Science',
        'Machine Learning',
        'DevOps',
        'Cloud Computing',
        'Cybersecurity',
        'Programming',
        'Tutorials',
        'Career',
        'Tools & Resources',
        'News & Updates',
        'Opinion',
        'Case Study',
        'Other',
      ],
    },
    // Single thumbnail for the series
    thumbnail: {
      public_id: { type: String },
      url: { type: String },
      altText: { type: String, default: '' },
    },
    // Total number of parts 
    totalParts: {
      type: Number,
      min: [1, 'Total parts must be at least 1'],
      default: null,
    },
    // Metadata
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [100, 'Author name cannot exceed 100 characters'],
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Indexes
SeriesSchema.index({ slug: 1 }, { unique: true });
SeriesSchema.index({ category: 1 });
SeriesSchema.index({ isPublished: 1, publishedAt: -1 });
SeriesSchema.index({ author: 1 });
SeriesSchema.index({ createdAt: -1 });

// Text search
SeriesSchema.index({
  title: 'text',
  description: 'text',
});

// Pre-save hook: generate slug if not provided
SeriesSchema.pre('validate', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});


const Series = mongoose.model('Series', SeriesSchema);

module.exports = {
  Series,
  SeriesSchema,
};
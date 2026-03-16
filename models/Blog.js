
// models/Blog.js
const mongoose = require('mongoose');

/**
 * @desc Stores rich developer blog posts with advanced content features
 * Now references a separate Series model for multi-part series
 */
const BlogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [250, 'Title cannot exceed 250 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    summary: {
      type: String,
      trim: true,
      maxlength: [500, 'Summary cannot exceed 500 characters'],
      default: '',
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      trim: true,
    },
    metaDescription: {
      type: String,
      trim: true,
      maxlength: [160, 'Meta description cannot exceed 160 characters'],
      default: '',
    },
    thumbnail: {
      public_id: { type: String },
      url: { type: String },
      altText: { type: String, default: '' },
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
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) =>
          arr.every((item) => typeof item === 'string' && item.length <= 50),
        message: 'Each tag must be a string and cannot exceed 50 characters',
      },
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [100, 'Author name cannot exceed 100 characters'],
    },
    readingTime: {
      type: Number,
      default: 5,
    },
    views: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    // Reference to Series
    series: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      default: null,
    },
    // Part number in the series (required if series is set)
    seriesPart: {
      type: Number,
      min: [1, 'Series part must be at least 1'],
      default: null,
    },
  },
  { timestamps: true }
);

// Indexes for performance
BlogSchema.index({ slug: 1 }, { unique: true });
BlogSchema.index({ category: 1 });
BlogSchema.index({ isPublished: 1, publishedAt: -1 });
BlogSchema.index({ tags: 1 });
BlogSchema.index({ author: 1 });
BlogSchema.index({ isFeatured: 1, publishedAt: -1 });
BlogSchema.index({ createdAt: -1 });
BlogSchema.index({ series: 1 });
BlogSchema.index({ views: -1 });

// Text search
BlogSchema.index({
  title: 'text',
  summary: 'text',
  content: 'text',
  tags: 'text',
});

// Pre-save: generate slug
BlogSchema.pre('save', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Pre-save: validate seriesPart against series.totalParts
BlogSchema.pre('save', async function (next) {
  if (this.series && (this.isModified('series') || this.isModified('seriesPart'))) {
    if (!this.seriesPart) {
      return next(new Error('seriesPart is required when a series is selected'));
    }
    try {
      const Series = mongoose.model('Series');
      const seriesDoc = await Series.findById(this.series).select('totalParts');
      if (seriesDoc && seriesDoc.totalParts !== null && this.seriesPart > seriesDoc.totalParts) {
        return next(
          new Error(`Part number (${this.seriesPart}) cannot exceed total parts (${seriesDoc.totalParts})`)
        );
      }
    } catch (err) {
      return next(err);
    }
  }
 
  if (!this.series) {
    this.seriesPart = null;
  }
  next();
});

const Blog = mongoose.model('Blog', BlogSchema);

module.exports = {
  Blog,
  BlogSchema,
};
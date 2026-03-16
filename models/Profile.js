// models/Profile.js

const mongoose = require('mongoose');

/**
 * User profile information
 */
const ProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    profilePicture: {
      public_id: { type: String },
      altText: { type: String, trim: true },
    },
    location: {
      type: String,
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
      default: '',
    },
    occupation: {
      type: String,
      trim: true,
      maxlength: [50, 'Occupation cannot exceed 50 characters'],
      default: '',
    },
    hobbies: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.every((item) => typeof item === 'string' && item.length <= 50),
        message: 'Each hobby must be a string and cannot exceed 50 characters',
      },
    },
    socialLinks: {
      linkedin: { type: String, trim: true, default: '' },
      instagram: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      twitter: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

const Profile = mongoose.model('Profile', ProfileSchema);

module.exports = {
  Profile,
  ProfileSchema,
};
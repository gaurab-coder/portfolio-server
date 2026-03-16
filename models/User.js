


const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Profile = require('./Profile');

/**
 * @desc Stores user authentication and role data with multi-auth support
 * @fields username, email, password, googleId, role, status, authProviders, etc.
 * @timestamps Tracks creation and updates
 */
const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: false,
    minlength: [6, 'Password must be at least 6 characters'],
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true,
  },
  role: {
    type: String,
    enum: ['superadmin', 'admin', 'user'],
    default: 'user',
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'deactivated', 'deleted'],
    default: 'active',
  },
  
  // NEW: Explicit auth provider flags
  authProviders: {
    google: {
      enabled: { type: Boolean, default: false },
      linkedAt: { type: Date, default: null },
    },
    local: {
      enabled: { type: Boolean, default: false },
      linkedAt: { type: Date, default: null },
    },
  },
  
  // NEW: Track when password was set (useful for admin transitions)
  passwordSetAt: {
    type: Date,
    default: null,
  },
  
  // NEW: Track when admin was required to set password
  passwordRequiredAt: {
    type: Date,
    default: null,
  },
  
  deletionDate: {
    type: Date,
    default: null,
  },
  otp: {
    type: String,
    default: null,
  },
  otpExpiry: {
    type: Date,
    default: null,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  isOnboarded: {
    type: Boolean,
    default: false,
  },
  verificationNotes: {
    type: String,
    default: '',
    trim: true,
  },
  statusMessage: {
    type: String,
    default: 'User is active',
    trim: true,
    maxlength: [500, 'Status message cannot exceed 500 characters'],
  },
}, { 
  timestamps: true 
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 10);
    
    // Update passwordSetAt when password is set
    if (!this.passwordSetAt) {
      this.passwordSetAt = new Date();
    }
  }
  
  if (this.isModified('status') && this.status === 'active') {
    this.statusMessage = 'User is active';
  }
  
  next();
});

// Create default profile after user creation
UserSchema.post('save', async function (doc, next) {
  try {
    const existingProfile = await Profile.findOne({ userId: doc._id });
    if (!existingProfile) {
      await Profile.create({
        userId: doc._id,
        name: '',
        bio: '',
        profilePicture: null,
      });
      console.log(`Created default profile for user: ${doc._id}`);
    }
  } catch (error) {
    console.error('Error creating default profile:', error.message);
  }
  next();
});

// Compare input password with hashed password
UserSchema.methods.comparePassword = async function (password) {
  if (!this.password) return false;
  return await bcrypt.compare(password, this.password);
};

// NEW: Check if user can use specific auth method
UserSchema.methods.canUseAuthMethod = function (method) {
  if (method === 'google') {
    return this.authProviders?.google?.enabled === true;
  }
  if (method === 'local') {
    return this.authProviders?.local?.enabled === true;
  }
  return false;
};

// NEW: Check if admin needs to set password
UserSchema.methods.requiresPasswordSetup = function () {
  return (
    (this.role === 'admin' || this.role === 'superadmin') &&
    !this.authProviders?.local?.enabled
  );
};

module.exports = mongoose.model('User', UserSchema); 
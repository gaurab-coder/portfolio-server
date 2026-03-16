const mongoose = require('mongoose');

/**
 * @desc Tracks guest users using fingerprinting
 * @fields fingerprint, visitCount
 * @timestamps Automatically tracks first and last visit
 * @middleware Increments visitCount on each save
 */
const GuestSchema = new mongoose.Schema({
  fingerprint: {
    type: String,
    required: [true, 'Fingerprint is required'],
    unique: true,
  },
  visitCount: {
    type: Number,
    default: 1,
  }
}, { 
  timestamps: true 
});

// Middleware to update visitCount and lastVisit 
GuestSchema.pre('save', function(next) {
  if (this.isModified()) { 
    this.visitCount += 1;
  }
  next();
});

module.exports = mongoose.model('Guest', GuestSchema);

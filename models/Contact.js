// models/Contact.js
const mongoose = require("mongoose");

const ContactSchema = new mongoose.Schema(
  {
   
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
      default: null,
    },




    subject: {
      type: String,
      required: true,
      trim: true,
    }, 

    message: {
      type: String,
      required: true,
      trim: true,
    },

    browserInfo: {
      type: String,
      default: null,
    },

    ipAddress: {
      type: String, 
      default: null,
    },

      read: { 
        type: Boolean, 
        default: false 
      }, 

  },
  { timestamps: true }
);

// Indexes
ContactSchema.index({ email: 1 });

ContactSchema.index({ createdAt: -1 });
ContactSchema.index({ subject: 'text', message: 'text' }); 

module.exports = mongoose.model("Contact", ContactSchema);

const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
   
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

   
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    
    title: {
      type: String,
      trim: true,
    },

    
    message: {
      type: String,
      required: true,
      trim: true,
    },

    
    type: {
      type: String,
      enum: [
        "project",       
        "blog",           
        "admin",         
        "system",        
      ],
      default: "system",
    },

   
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    entityType: {
      type: String,
      enum: [
        "Project",
        "Blog",
        "Admin",
        "None",
      ],
      default: "None",
    },

    
    action: {
      type: String,
      enum: [
        "created",
        "updated",
        "published",
        "deleted",
        "commented",   
        "logged_in",   
        "password_changed",
        "verified",
      ],
      default: "created",
    },

    
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "low",
    },

   
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    
    isAdminNotification: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Indexes
NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ adminId: 1, isRead: 1 });
NotificationSchema.index({ type: 1 });
NotificationSchema.index({ entityId: 1, entityType: 1 });
NotificationSchema.index({ isAdminNotification: 1 });
NotificationSchema.index({ createdAt: -1 });

const Notification = mongoose.model("Notification", NotificationSchema);

module.exports = {
  Notification,
  NotificationSchema,
};

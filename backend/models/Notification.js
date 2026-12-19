import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },

    // Current user field used by notification routes.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Legacy recipient field preserved for compatibility.
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    type: {
      type: String,
      enum: [
        "announcement",
        "performance",
        "leave",
        "attendance",
        "admin",
        "system",

        // Legacy values preserved.
        "Announcement",
        "Performance",
        "Leave",
        "Attendance",
        "Admin",
        "System",
      ],
      default: "system",
    },

    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// At least one recipient reference is required.
notificationSchema.pre("validate", function () {
  if (!this.user && !this.recipient) {
    this.invalidate(
      "user",
      "A notification recipient is required."
    );
  }

  // Keep both references synchronized.
  if (this.user && !this.recipient) {
    this.recipient = this.user;
  } else if (this.recipient && !this.user) {
    this.user = this.recipient;
  }
});

// User notification history.
notificationSchema.index({
  company: 1,
  user: 1,
  createdAt: -1,
});

// Unread notification lookup.
notificationSchema.index({
  company: 1,
  user: 1,
  isRead: 1,
});

// Legacy recipient lookup.
notificationSchema.index({
  company: 1,
  recipient: 1,
  createdAt: -1,
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;

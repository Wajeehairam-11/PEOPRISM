import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    // Compatibility with existing frontend fields
    title: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    // Compatibility with existing frontend fields
    details: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    createdByName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    targetAudience: {
      type: String,
      enum: ["All", "Employees", "Managers"],
      default: "All",
    },

    status: {
      type: String,
      enum: ["Published", "Draft", "Archived"],
      default: "Published",
    },

    publishedAt: {
      type: Date,
      default: Date.now,
    },

    // Compatibility with existing frontend date field
    date: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Company announcement history
announcementSchema.index({
  company: 1,
  createdAt: -1,
});

// Published announcements
announcementSchema.index({
  company: 1,
  status: 1,
  publishedAt: -1,
});

// Audience-specific announcements
announcementSchema.index({
  company: 1,
  targetAudience: 1,
  status: 1,
});

const Announcement = mongoose.model(
  "Announcement",
  announcementSchema
);

export default Announcement;

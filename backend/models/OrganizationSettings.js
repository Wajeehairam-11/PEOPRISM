import mongoose from "mongoose";

const organizationSettingsSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },

    officeStartTime: {
      type: String,
      default: "09:00",
      required: true,
      validate: {
        validator: (value) =>
          /^([01]\d|2[0-3]):([0-5]\d)$/.test(value),
        message: "Invalid office start time.",
      },
    },

    gracePeriodMinutes: {
      type: Number,
      default: 10,
      min: 0,
      max: 180,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "Grace period must be a whole number.",
      },
    },

    feedbackEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
      maxlength: 254,
      validate: {
        validator: (value) =>
          !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "Invalid feedback email address.",
      },
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// One settings document per company.
// Legacy documents without company remain preserved.
organizationSettingsSchema.index(
  { company: 1 },
  {
    unique: true,
    partialFilterExpression: {
      company: { $type: "objectId" },
    },
  }
);

const OrganizationSettings = mongoose.model(
  "OrganizationSettings",
  organizationSettingsSchema
);

export default OrganizationSettings;

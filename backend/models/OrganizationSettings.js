import mongoose from "mongoose";

const organizationSettingsSchema = new mongoose.Schema(
  {
    officeStartTime: {
      type: String,
      default: "09:00",
      required: true,
    },

    gracePeriodMinutes: {
      type: Number,
      default: 10,
      min: 0,
      required: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const OrganizationSettings = mongoose.model(
  "OrganizationSettings",
  organizationSettingsSchema
);

export default OrganizationSettings;
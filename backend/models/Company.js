import mongoose from "mongoose";

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required."],
      trim: true,
      minlength: 2,
      maxlength: 150,
    },

    companyEmail: {
      type: String,
      required: [true, "Company email is required."],
      trim: true,
      lowercase: true,
      maxlength: 254,
      unique: true,
    },

    companyPhone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 20,
    },

    companyAddress: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },

    // Used for feedback notification fallback.
    feedbackEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      maxlength: 254,
      validate: {
        validator: (value) =>
          !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "Invalid feedback email address.",
      },
    },

    companyCode: {
      type: String,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },

    // Company Owner
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Maximum Admin accounts allowed, including owner.
    maxAdmins: {
      type: Number,
      default: 5,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: "Maximum Admin count must be a whole number.",
      },
    },

    // Current Admin count, including company owner.
    adminCount: {
      type: Number,
      default: 1,
      min: 0,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: "Admin count must be a whole number.",
      },
    },

    status: {
      type: String,
      enum: ["Active", "Inactive", "Suspended"],
      default: "Active",
    },

    subscriptionPlan: {
      type: String,
      enum: ["Free", "Basic", "Professional", "Enterprise"],
      default: "Free",
    },
  },
  {
    timestamps: true,
  }
);

// Normalize company information.
companySchema.pre("save", function () {
  if (this.companyName) {
    this.companyName = this.companyName.trim();
  }

  if (this.companyEmail) {
    this.companyEmail = this.companyEmail.trim().toLowerCase();
  }

  if (this.companyPhone) {
    this.companyPhone = this.companyPhone.trim();
  }

  if (this.companyAddress) {
    this.companyAddress = this.companyAddress.trim();
  }

  if (this.feedbackEmail) {
    this.feedbackEmail = this.feedbackEmail.trim().toLowerCase();
  }

  if (this.companyCode) {
    this.companyCode = this.companyCode.trim().toUpperCase();
  }

  if (this.adminCount > this.maxAdmins) {
    throw new Error(
      "Admin count cannot exceed maximum Admin limit."
    );
  }
});

// Company indexes.
companySchema.index({ companyName: 1 });
companySchema.index({ owner: 1 });
companySchema.index({ status: 1 });

const Company = mongoose.model("Company", companySchema);

export default Company;

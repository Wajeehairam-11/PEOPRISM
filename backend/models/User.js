import mongoose from "mongoose";

const permissionsSchema = new mongoose.Schema(
  {
    manageEmployees: { type: Boolean, default: false },
    manageDepartments: { type: Boolean, default: false },
    manageAttendance: { type: Boolean, default: false },
    manageLeaves: { type: Boolean, default: false },
    managePerformance: { type: Boolean, default: false },
    manageAnnouncements: { type: Boolean, default: false },
    manageReports: { type: Boolean, default: false },
    manageSettings: { type: Boolean, default: false },
    manageAdmins: { type: Boolean, default: false },
  },
  {
    _id: false,
  }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      maxlength: 128,
      select: false,
    },

    // Password reset security fields
    resetPasswordOtpHash: {
      type: String,
      default: undefined,
      select: false,
    },

    resetPasswordOtpExpires: {
      type: Date,
      default: undefined,
      select: false,
    },

    resetPasswordOtpRequestedAt: {
      type: Date,
      default: undefined,
      select: false,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
      maxlength: 20,
    },

    role: {
      type: String,
      enum: ["Admin", "Manager", "Employee"],
      default: "Employee",
      required: true,
    },

    department: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },

notificationPreferences: {
  email: { type: Boolean, default: true },
  attendance: { type: Boolean, default: true },
  leaves: { type: Boolean, default: true },
  performance: { type: Boolean, default: false },
},

    // Company membership.
    // Null is retained for legacy users until migration.
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
      index: true,
    },

    // First registrant who owns the company.
    isCompanyOwner: {
      type: Boolean,
      default: false,
    },

    // Permissions assigned to additional Admins.
    permissions: {
      type: permissionsSchema,
      default: () => ({}),
    },

    // Allows future account suspension without deleting data.
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// --------------------------------------------------
// NORMALIZE AND VALIDATE
// --------------------------------------------------

userSchema.pre("save", function () {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }

  if (this.name) {
    this.name = this.name.trim();
  }

  if (this.department) {
    this.department = this.department.trim();
  }

  if (this.phone) {
    this.phone = this.phone.trim();
  }

  // Company Owner must always be an Admin.
  if (this.isCompanyOwner) {
    this.role = "Admin";
  }

  // Employees and Managers cannot retain Admin permissions.
  if (this.role !== "Admin") {
    this.permissions = {};
  }
});

// --------------------------------------------------
// INDEXES
// --------------------------------------------------

userSchema.index({
  company: 1,
  role: 1,
});

userSchema.index({
  company: 1,
  department: 1,
});

userSchema.index({
  company: 1,
  isCompanyOwner: 1,
});

const User = mongoose.model("User", userSchema);

export default User;

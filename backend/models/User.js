import mongoose from "mongoose";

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
  },
  {
    timestamps: true,
  }
);

// Normalize email before saving.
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
});

const User = mongoose.model("User", userSchema);

export default User;
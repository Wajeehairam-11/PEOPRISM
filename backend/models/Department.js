import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    head: {
      type: String,
      required: true,
      trim: true,
    },
    employees: {
      type: Number,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

departmentSchema.index({ name: 1, user: 1 }, { unique: true });

const Department = mongoose.model("Department", departmentSchema);

export default Department;
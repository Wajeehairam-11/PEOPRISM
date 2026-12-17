import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      default: null,
    },
    employeeName: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      default: "",
    },
    department: {
      type: String,
      default: "",
    },
    date: {
      type: String,
      required: true,
    },
    checkIn: {
      type: String,
      default: "--",
    },
    checkOut: {
      type: String,
      default: "--",
    },
    status: {
      type: String,
      enum: [
        "Present",
        "Absent",
        "Not Checked In",
        "On Leave",
        "Inactive",
        "Late",
      ],
      default: "Not Checked In",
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

// Legacy records: retain the existing uniqueness rule.
attendanceSchema.index(
  { employeeName: 1, date: 1, user: 1 },
  { unique: true }
);

// New records: one attendance record per employee per date.
attendanceSchema.index(
  { employee: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: {
      employee: { $type: "objectId" },
    },
  }
);

const Attendance = mongoose.model("Attendance", attendanceSchema);

export default Attendance;
import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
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
      enum: ["Present", "Absent", "On Leave"],
      default: "Absent",
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index(
  { employeeName: 1, date: 1 },
  { unique: true }
);

const Attendance = mongoose.model("Attendance", attendanceSchema);

export default Attendance;
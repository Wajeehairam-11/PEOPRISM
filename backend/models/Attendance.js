import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    // Company association
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },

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
      trim: true,
    },

    department: {
      type: String,
      default: "",
      trim: true,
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

// Legacy attendance uniqueness.
attendanceSchema.index(
  {
    employeeName: 1,
    date: 1,
    user: 1,
  },
  {
    unique: true,
  }
);

// One attendance record per employee per date.
attendanceSchema.index(
  {
    employee: 1,
    date: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      employee: {
        $type: "objectId",
      },
    },
  }
);

// Company-wise attendance lookup.
attendanceSchema.index({
  company: 1,
  date: -1,
});

// Company and department filtering.
attendanceSchema.index({
  company: 1,
  department: 1,
  date: -1,
});

// User attendance history.
attendanceSchema.index({
  company: 1,
  user: 1,
  date: -1,
});

const Attendance = mongoose.model(
  "Attendance",
  attendanceSchema
);

export default Attendance;

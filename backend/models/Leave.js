import mongoose from "mongoose";

const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const calculateDays = (from, to) => {
  const start = Date.parse(`${from}T00:00:00.000Z`);
  const end = Date.parse(`${to}T00:00:00.000Z`);

  return Math.floor((end - start) / 86400000) + 1;
};

const leaveSchema = new mongoose.Schema(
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

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    leaveType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },

    from: {
      type: String,
      required: true,
      validate: {
        validator: isValidDate,
        message: "Invalid leave start date.",
      },
    },

    to: {
      type: String,
      required: true,
      validate: [
        {
          validator: isValidDate,
          message: "Invalid leave end date.",
        },
        {
          validator: function (value) {
            return (
              isValidDate(value) &&
              isValidDate(this.from) &&
              value >= this.from
            );
          },
          message: "End date cannot be before start date.",
        },
      ],
    },

    days: {
      type: Number,
      required: true,
      min: 1,
      validate: [
        {
          validator: Number.isInteger,
          message: "Leave days must be a whole number.",
        },
        {
          validator: function (value) {
            return (
              isValidDate(this.from) &&
              isValidDate(this.to) &&
              value === calculateDays(this.from, this.to)
            );
          },
          message: "Leave days do not match the selected dates.",
        },
      ],
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      required: true,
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

// Employee leave history
leaveSchema.index({
  company: 1,
  user: 1,
  createdAt: -1,
});

// Department leave management
leaveSchema.index({
  company: 1,
  department: 1,
  createdAt: -1,
});

// Leave overlap lookup
leaveSchema.index({
  company: 1,
  user: 1,
  status: 1,
  from: 1,
  to: 1,
});

// Employee leave history lookup
leaveSchema.index({
  company: 1,
  employee: 1,
  from: 1,
  to: 1,
});

const Leave = mongoose.model("Leave", leaveSchema);

export default Leave;

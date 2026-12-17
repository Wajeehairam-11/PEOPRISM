import mongoose from "mongoose";

const performanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    employeeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    rating: {
      type: Number,
      required: true,
      min: 0,
      max: 5,
    },

    goals: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Goals must be a whole number.",
      },
    },

    completed: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (value) {
          return (
            Number.isInteger(value) &&
            value <= this.goals
          );
        },
        message: "Completed goals cannot exceed total goals.",
      },
    },

    feedback: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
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

performanceSchema.index({
  employee: 1,
  createdAt: -1,
});

performanceSchema.index({
  department: 1,
  createdAt: -1,
});

const Performance = mongoose.model(
  "Performance",
  performanceSchema
);

export default Performance;
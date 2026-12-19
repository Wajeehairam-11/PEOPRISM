import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      trim: true,
      default: undefined,
    },

    // New: Company association
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      default: "",
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    department: {
      type: String,
      required: true,
      trim: true,
    },

    designation: {
      type: String,
      required: true,
      trim: true,
    },

    joiningDate: {
      type: Date,
      default: Date.now,
    },

    employmentStatus: {
      type: String,
      enum: ["Active", "Inactive", "On Leave"],
      default: "Active",
    },

    salary: {
      type: Number,
      default: 0,
      min: 0,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Employee IDs must be unique when present.
employeeSchema.index(
  { employeeId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      employeeId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

// One login account can belong to only one employee.
employeeSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      user: {
        $type: "objectId",
      },
    },
  }
);

// New: Company-based lookup indexes.
employeeSchema.index({
  company: 1,
  department: 1,
});

employeeSchema.index({
  company: 1,
  employmentStatus: 1,
});

employeeSchema.index({
  company: 1,
  email: 1,
});

const Employee = mongoose.model("Employee", employeeSchema);

export default Employee;
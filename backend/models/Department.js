import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    // New: Company association
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    head: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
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
      maxlength: 1000,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // New: Company-specific department ID
    departmentId: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// Preserve original uniqueness for legacy departments.
departmentSchema.index(
  { name: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      company: { $in: [null] },
    },
  }
);

// New: Company-specific department uniqueness.
departmentSchema.index(
  { company: 1, name: 1 },
  {
    unique: true,
    partialFilterExpression: {
      company: { $type: "objectId" },
    },
  }
);

// New: Company-specific department ID uniqueness.
departmentSchema.index(
  { company: 1, departmentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      company: { $type: "objectId" },
      departmentId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

departmentSchema.index({
  company: 1,
  head: 1,
});

const Department = mongoose.model(
  "Department",
  departmentSchema
);

export default Department;
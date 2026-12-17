import express from "express";
import mongoose from "mongoose";

import Performance from "../models/Performance.js";
import Employee from "../models/Employee.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const exactMatch = (value) => ({
  $regex: `^${escapeRegex(value)}$`,
  $options: "i",
});

const getEmployeeName = (employee) =>
  `${employee.firstName} ${employee.lastName || ""}`.trim();

const getAccessibleEmployees = async (user) => {
  if (user.role === "Admin") {
    return Employee.find({});
  }

  if (user.role === "Manager") {
    if (!user.department) return [];

    return Employee.find({
      department: exactMatch(user.department),
    });
  }

  if (user.role === "Employee") {
    return Employee.find({ email: user.email });
  }

  return [];
};

const getRecordEmployee = (record, employees) => {
  if (record.employee) {
    return employees.find(
      (employee) =>
        employee._id.toString() === record.employee.toString()
    );
  }

  return employees.find(
    (employee) =>
      getEmployeeName(employee).toLowerCase() ===
        record.employeeName?.trim().toLowerCase() &&
      employee.department.toLowerCase() ===
        record.department?.trim().toLowerCase()
  );
};

const parseNumber = (value) => {
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return NaN;
  }

  return Number(value);
};

const validatePerformance = (rating, goals, completed) =>
  Number.isFinite(rating) &&
  rating >= 0 &&
  rating <= 5 &&
  Number.isInteger(goals) &&
  goals >= 0 &&
  Number.isInteger(completed) &&
  completed >= 0 &&
  completed <= goals;

const validateFeedback = (feedback) =>
  feedback === undefined ||
  (typeof feedback === "string" && feedback.trim().length <= 2000);

// GET - Fetch performance records according to role
router.get("/", async (req, res) => {
  try {
    const employees = await getAccessibleEmployees(req.user);
    const employeeIds = employees.map((employee) => employee._id);

    if (employees.length === 0) {
      return res.status(200).json([]);
    }

    const legacyConditions = employees.map((employee) => ({
      employee: null,
      employeeName: exactMatch(getEmployeeName(employee)),
      department: exactMatch(employee.department),
    }));

    const records = await Performance.find({
      $or: [
        { employee: { $in: employeeIds } },
        ...legacyConditions,
      ],
    }).sort({ createdAt: -1 });

    return res.status(200).json(records);
  } catch (error) {
    console.error("Fetch performance error:", error);

    return res.status(500).json({
      message: "Unable to fetch performance records.",
    });
  }
});

// POST - Admin and Manager can add performance records
router.post("/", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "Only Admin and Manager can add performance records.",
      });
    }

    const {
      employeeId,
      employeeName,
      rating,
      goals,
      completed,
      feedback,
    } = req.body;

    const employees = await getAccessibleEmployees(user);

    let employee = null;

    if (employeeId) {
      if (!mongoose.Types.ObjectId.isValid(employeeId)) {
        return res.status(400).json({
          message: "Invalid employee ID.",
        });
      }

      employee = employees.find(
        (item) => item._id.toString() === employeeId
      );
    }

    if (!employee && typeof employeeName === "string") {
      employee = employees.find(
        (item) =>
          getEmployeeName(item).toLowerCase() ===
          employeeName.trim().toLowerCase()
      );
    }

    if (!employee) {
      return res.status(403).json({
        message: "You cannot manage this employee's performance.",
      });
    }

    // Only active employees can receive new performance records
    if (employee.employmentStatus !== "Active") {
      return res.status(400).json({
        message: "Performance records can only be added for active employees.",
      });
    }

    const numericRating = parseNumber(rating);
    const numericGoals = parseNumber(goals);
    const numericCompleted = parseNumber(completed);

    if (
      !validatePerformance(
        numericRating,
        numericGoals,
        numericCompleted
      )
    ) {
      return res.status(400).json({
        message: "Please provide valid performance values.",
      });
    }

    if (!validateFeedback(feedback)) {
      return res.status(400).json({
        message: "Feedback must be text and cannot exceed 2000 characters.",
      });
    }

    const record = await Performance.create({
      employee: employee._id,
      employeeName: getEmployeeName(employee),
      role: employee.designation || "Employee",
      department: employee.department,
      rating: numericRating,
      goals: numericGoals,
      completed: numericCompleted,
      feedback: feedback?.trim() || "",
      user: user._id,
    });

    return res.status(201).json(record);
  } catch (error) {
    console.error("Create performance error:", error);

    return res.status(400).json({
      message: error.message || "Unable to create performance record.",
    });
  }
});

// PUT - Admin and Manager can update accessible records
router.put("/:id", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You cannot update performance records.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid performance record ID.",
      });
    }

    // Reject fields that are not allowed to be updated
    const allowedFields = ["rating", "goals", "completed", "feedback"];

    const unsupportedFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (unsupportedFields.length > 0) {
      return res.status(400).json({
        message: "Unsupported fields provided.",
      });
    }

    const existingRecord = await Performance.findById(req.params.id);

    if (!existingRecord) {
      return res.status(404).json({
        message: "Performance record not found.",
      });
    }

    const employees = await getAccessibleEmployees(user);
    const employee = getRecordEmployee(existingRecord, employees);

    if (!employee) {
      return res.status(403).json({
        message: "You cannot update this employee's performance.",
      });
    }

    const { rating, goals, completed, feedback } = req.body;
    const updateData = {};

    if (rating !== undefined) {
      updateData.rating = parseNumber(rating);
    }

    if (goals !== undefined) {
      updateData.goals = parseNumber(goals);
    }

    if (completed !== undefined) {
      updateData.completed = parseNumber(completed);
    }

    if (feedback !== undefined) {
      if (!validateFeedback(feedback)) {
        return res.status(400).json({
          message: "Feedback must be text and cannot exceed 2000 characters.",
        });
      }

      updateData.feedback = feedback.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No valid performance fields provided.",
      });
    }

    const updatedRating = updateData.rating ?? existingRecord.rating;
    const updatedGoals = updateData.goals ?? existingRecord.goals;
    const updatedCompleted =
      updateData.completed ?? existingRecord.completed;

    if (
      !validatePerformance(
        updatedRating,
        updatedGoals,
        updatedCompleted
      )
    ) {
      return res.status(400).json({
        message: "Please provide valid performance values.",
      });
    }

    const record = await Performance.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    return res.status(200).json(record);
  } catch (error) {
    console.error("Update performance error:", error);

    return res.status(500).json({
      message: "Unable to update performance record.",
    });
  }
});

// DELETE - Admin and Manager can delete accessible records
router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You cannot delete performance records.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid performance record ID.",
      });
    }

    const record = await Performance.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        message: "Performance record not found.",
      });
    }

    const employees = await getAccessibleEmployees(user);
    const employee = getRecordEmployee(record, employees);

    if (!employee) {
      return res.status(403).json({
        message: "You cannot delete this performance record.",
      });
    }

    await Performance.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Performance record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete performance error:", error);

    return res.status(500).json({
      message: "Unable to delete performance record.",
    });
  }
});

export default router;
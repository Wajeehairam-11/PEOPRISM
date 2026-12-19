import express from "express";
import mongoose from "mongoose";

import Performance from "../models/Performance.js";
import Employee from "../models/Employee.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const exactMatch = (value) => ({
  $regex: `^${escapeRegex(value)}$`,
  $options: "i",
});

const getEmployeeName = (employee) =>
  `${employee.firstName} ${employee.lastName || ""}`.trim();

const isCompanyOwner = (user) =>
  user.role === "Admin" && Boolean(user.isCompanyOwner);

const canManagePerformance = (user) =>
  isCompanyOwner(user) ||
  (user.role === "Admin" &&
    Boolean(user.permissions?.managePerformance));

const getAccessibleEmployees = async (user, companyId) => {
  const filter = {
    company: companyId,
  };

  if (user.role === "Admin") {
    if (!canManagePerformance(user)) {
      return [];
    }
  } else if (user.role === "Manager") {
    if (!user.department) return [];

    filter.department = exactMatch(user.department);
  } else if (user.role === "Employee") {
    filter.$or = [
      { user: user._id },
      { email: user.email },
    ];
  } else {
    return [];
  }

  return Employee.find(filter);
};

const getRecordEmployee = (record, employees) => {
  if (record.employee) {
    return employees.find(
      (employee) =>
        employee._id.toString() ===
        record.employee.toString()
    );
  }

  return employees.find(
    (employee) =>
      getEmployeeName(employee).toLowerCase() ===
        record.employeeName?.trim().toLowerCase() &&
      employee.department?.toLowerCase() ===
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
  (
    typeof feedback === "string" &&
    feedback.trim().length <= 2000
  );

// --------------------------------------------------
// GET - FETCH PERFORMANCE RECORDS
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!["Admin", "Manager", "Employee"].includes(user.role)) {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManagePerformance(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to view performance records.",
      });
    }

    const employees = await getAccessibleEmployees(
      user,
      companyId
    );

    const employeeIds = employees.map(
      (employee) => employee._id
    );

    if (employeeIds.length === 0) {
      return res.status(200).json([]);
    }

    const legacyConditions = employees.map((employee) => ({
      employee: null,
      employeeName: exactMatch(getEmployeeName(employee)),
      department: exactMatch(employee.department || ""),
    }));

    const records = await Performance.find({
      company: companyId,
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

// --------------------------------------------------
// POST - ADD PERFORMANCE
// --------------------------------------------------

router.post("/", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "Only Admin and Manager can add performance records.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManagePerformance(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to add performance records.",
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

    const employees = await getAccessibleEmployees(
      user,
      companyId
    );

    let employee = null;

    if (employeeId) {
      if (!mongoose.Types.ObjectId.isValid(employeeId)) {
        return res.status(400).json({
          message: "Invalid employee ID.",
        });
      }

      employee = employees.find(
        (item) =>
          item._id.toString() === employeeId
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

    if (employee.employmentStatus !== "Active") {
      return res.status(400).json({
        message:
          "Performance records can only be added for active employees.",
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
        message:
          "Feedback must be text and cannot exceed 2000 characters.",
      });
    }

    const record = await Performance.create({
      company: companyId,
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
      message:
        error.message || "Unable to create performance record.",
    });
  }
});

// --------------------------------------------------
// PUT - UPDATE PERFORMANCE
// --------------------------------------------------

router.put("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You cannot update performance records.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManagePerformance(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to update performance records.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid performance record ID.",
      });
    }

    const allowedFields = [
      "rating",
      "goals",
      "completed",
      "feedback",
    ];

    const unsupportedFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (unsupportedFields.length > 0) {
      return res.status(400).json({
        message: "Unsupported fields provided.",
      });
    }

    const existingRecord = await Performance.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!existingRecord) {
      return res.status(404).json({
        message: "Performance record not found.",
      });
    }

    const employees = await getAccessibleEmployees(
      user,
      companyId
    );

    const employee = getRecordEmployee(
      existingRecord,
      employees
    );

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
          message:
            "Feedback must be text and cannot exceed 2000 characters.",
        });
      }

      updateData.feedback = feedback.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No valid performance fields provided.",
      });
    }

    const updatedRating =
      updateData.rating ?? existingRecord.rating;

    const updatedGoals =
      updateData.goals ?? existingRecord.goals;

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

    const record = await Performance.findOneAndUpdate(
      {
        _id: req.params.id,
        company: companyId,
      },
      {
        $set: updateData,
      },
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

// --------------------------------------------------
// DELETE - DELETE PERFORMANCE
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You cannot delete performance records.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManagePerformance(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to delete performance records.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid performance record ID.",
      });
    }

    const record = await Performance.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!record) {
      return res.status(404).json({
        message: "Performance record not found.",
      });
    }

    const employees = await getAccessibleEmployees(
      user,
      companyId
    );

    const employee = getRecordEmployee(record, employees);

    if (!employee) {
      return res.status(403).json({
        message: "You cannot delete this performance record.",
      });
    }

    await record.deleteOne();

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
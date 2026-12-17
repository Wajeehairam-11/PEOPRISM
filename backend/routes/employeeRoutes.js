import express from "express";
import mongoose from "mongoose";

import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Performance from "../models/Performance.js";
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

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Generate unique sequential Employee ID.
const generateEmployeeId = async () => {
  const existingEmployees = await Employee.find({
    employeeId: /^EMP\d+$/i,
  })
    .select("employeeId")
    .lean();

  let highestNumber = 0;

  for (const employee of existingEmployees) {
    const match = employee.employeeId.match(/^EMP(\d+)$/i);

    if (match) {
      highestNumber = Math.max(
        highestNumber,
        Number(match[1])
      );
    }
  }

  const counters = mongoose.connection.collection("counters");

  await counters.updateOne(
    { _id: "employeeId" },
    {
      $max: {
        seq: highestNumber,
      },
    },
    { upsert: true }
  );

  const counter = await counters.findOneAndUpdate(
    { _id: "employeeId" },
    {
      $inc: {
        seq: 1,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
    }
  );

  const sequence = counter?.seq;

  if (!Number.isSafeInteger(sequence)) {
    throw new Error("Unable to generate Employee ID.");
  }

  return `EMP${String(sequence).padStart(3, "0")}`;
};

// Assign IDs to existing employees that do not have one.
const assignMissingEmployeeIds = async () => {
  const employees = await Employee.find({
    $or: [
      { employeeId: { $exists: false } },
      { employeeId: null },
      { employeeId: "" },
    ],
  }).select("_id employeeId");

  let assigned = 0;

  for (const employee of employees) {
    const employeeId = await generateEmployeeId();

    const result = await Employee.updateOne(
      {
        _id: employee._id,
        $or: [
          { employeeId: { $exists: false } },
          { employeeId: null },
          { employeeId: "" },
        ],
      },
      {
        $set: {
          employeeId,
        },
      }
    );

    if (result.modifiedCount === 1) {
      assigned++;
    }
  }

  return assigned;
};

// GET EMPLOYEES
router.get("/", async (req, res) => {
  try {
    const user = req.user;
    let filter = {};

    if (user.role === "Admin") {
      filter = {};
    } else if (user.role === "Manager") {
      if (!user.department) {
        return res.status(200).json([]);
      }

      filter.department = exactMatch(user.department);
    } else if (user.role === "Employee") {
      filter.email = user.email;
    } else {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    const employees = await Employee.find(filter)
      .sort({ createdAt: -1 });

    return res.status(200).json(employees);
  } catch (error) {
    console.error("Get employees error:", error);

    return res.status(500).json({
      message: "Unable to fetch employees.",
    });
  }
});

// ASSIGN MISSING EMPLOYEE IDs
router.post("/assign-missing-ids", async (req, res) => {
  try {
    if (req.user.role !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can assign Employee IDs.",
      });
    }

    const assigned = await assignMissingEmployeeIds();

    return res.status(200).json({
      message: `${assigned} missing Employee ID(s) assigned successfully.`,
      assigned,
    });
  } catch (error) {
    console.error("Assign Employee IDs error:", error);

    return res.status(500).json({
      message: error.message || "Unable to assign Employee IDs.",
    });
  }
});

// ADD EMPLOYEE
router.post("/", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "Employees cannot add other employees.",
      });
    }

    const {
      firstName,
      lastName,
      email,
      phone,
      department,
      designation,
      joiningDate,
      employmentStatus,
      salary,
    } = req.body;

    if (
      typeof firstName !== "string" ||
      typeof email !== "string" ||
      typeof department !== "string" ||
      typeof designation !== "string" ||
      !firstName.trim() ||
      !email.trim() ||
      !department.trim() ||
      !designation.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required employee details.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedDepartment = department.trim();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (
      user.role === "Manager" &&
      normalizedDepartment.toLowerCase() !==
        user.department?.trim().toLowerCase()
    ) {
      return res.status(403).json({
        message:
          "You can add employees only to your assigned department.",
      });
    }

    if (await Employee.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An employee with this email already exists.",
      });
    }

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "A user account with this email already exists.",
      });
    }

    const numericSalary = Number(salary ?? 0);

    if (!Number.isFinite(numericSalary) || numericSalary < 0) {
      return res.status(400).json({
        message: "Please provide a valid salary.",
      });
    }

    const validStatuses = ["Active", "Inactive", "On Leave"];
    const status = employmentStatus || "Active";

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid employment status.",
      });
    }

    const employeeId = await generateEmployeeId();

    const employee = await Employee.create({
      employeeId,
      firstName: firstName.trim(),
      lastName: lastName?.trim() || "",
      email: normalizedEmail,
      phone: phone?.trim() || "",
      department: normalizedDepartment,
      designation: designation.trim(),
      joiningDate,
      employmentStatus: status,
      salary: numericSalary,
      user: null,
    });

    return res.status(201).json(employee);
  } catch (error) {
    console.error("Add employee error:", error);

    return res.status(400).json({
      message: error.message || "Unable to add employee.",
    });
  }
});

// UPDATE EMPLOYEE
router.put("/:id", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You are not allowed to update employee details.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid employee ID.",
      });
    }

    const allowedFields = [
      "employeeId",
      "firstName",
      "lastName",
      "email",
      "phone",
      "department",
      "designation",
      "joiningDate",
      "employmentStatus",
      "salary",
    ];

    const safeUpdate = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        safeUpdate[field] = req.body[field];
      }
    }

    if (Object.keys(safeUpdate).length === 0) {
      return res.status(400).json({
        message: "No valid employee details provided.",
      });
    }

    const filter = { _id: req.params.id };

    if (user.role === "Manager") {
      if (!user.department) {
        return res.status(403).json({
          message: "No department assigned to this manager.",
        });
      }

      filter.department = exactMatch(user.department);
    }

    const employee = await Employee.findOne(filter);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found or access denied.",
      });
    }

    if (safeUpdate.firstName !== undefined) {
      if (
        typeof safeUpdate.firstName !== "string" ||
        !safeUpdate.firstName.trim()
      ) {
        return res.status(400).json({
          message: "First name cannot be empty.",
        });
      }

      safeUpdate.firstName = safeUpdate.firstName.trim();
    }

    if (safeUpdate.lastName !== undefined) {
      safeUpdate.lastName = safeUpdate.lastName?.trim() || "";
    }

    if (safeUpdate.email !== undefined) {
      if (
        typeof safeUpdate.email !== "string" ||
        !isValidEmail(safeUpdate.email.trim().toLowerCase())
      ) {
        return res.status(400).json({
          message: "Please provide a valid email address.",
        });
      }

      safeUpdate.email = safeUpdate.email.trim().toLowerCase();

      if (safeUpdate.email !== employee.email) {
        const duplicateEmployee = await Employee.findOne({
          email: safeUpdate.email,
          _id: { $ne: employee._id },
        });

        const duplicateUser = await User.findOne({
          email: safeUpdate.email,
          _id: { $ne: employee.user || null },
        });

        if (duplicateEmployee || duplicateUser) {
          return res.status(409).json({
            message: "This email address is already in use.",
          });
        }
      }
    }

    if (safeUpdate.department !== undefined) {
      if (
        typeof safeUpdate.department !== "string" ||
        !safeUpdate.department.trim()
      ) {
        return res.status(400).json({
          message: "Department cannot be empty.",
        });
      }

      safeUpdate.department = safeUpdate.department.trim();

      if (
        user.role === "Manager" &&
        safeUpdate.department.toLowerCase() !==
          user.department.toLowerCase()
      ) {
        return res.status(403).json({
          message: "You cannot move employees to another department.",
        });
      }
    }

    if (safeUpdate.designation !== undefined) {
      if (
        typeof safeUpdate.designation !== "string" ||
        !safeUpdate.designation.trim()
      ) {
        return res.status(400).json({
          message: "Designation cannot be empty.",
        });
      }

      safeUpdate.designation = safeUpdate.designation.trim();
    }

    if (safeUpdate.employmentStatus !== undefined) {
      if (
        !["Active", "Inactive", "On Leave"].includes(
          safeUpdate.employmentStatus
        )
      ) {
        return res.status(400).json({
          message: "Invalid employment status.",
        });
      }
    }

    if (safeUpdate.salary !== undefined) {
      safeUpdate.salary = Number(safeUpdate.salary);

      if (
        !Number.isFinite(safeUpdate.salary) ||
        safeUpdate.salary < 0
      ) {
        return res.status(400).json({
          message: "Please provide a valid salary.",
        });
      }
    }

    if (safeUpdate.employeeId !== undefined) {
      safeUpdate.employeeId = safeUpdate.employeeId?.trim() || "";
    }

    if (safeUpdate.phone !== undefined) {
      safeUpdate.phone = safeUpdate.phone?.trim() || "";
    }

    Object.assign(employee, safeUpdate);

    await employee.save();

    // Synchronize the linked Employee login account.
    if (employee.user) {
      const linkedUser = await User.findById(employee.user);

      if (linkedUser && linkedUser.role === "Employee") {
        linkedUser.name = getEmployeeName(employee);
        linkedUser.email = employee.email;
        linkedUser.department = employee.department;

        await linkedUser.save();
      }
    }

    return res.status(200).json(employee);
  } catch (error) {
    console.error("Update employee error:", error);

    return res.status(400).json({
      message: error.message || "Unable to update employee.",
    });
  }
});

// DELETE EMPLOYEE
router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You are not allowed to delete employees.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid employee ID.",
      });
    }

    const filter = { _id: req.params.id };

    if (user.role === "Manager") {
      if (!user.department) {
        return res.status(403).json({
          message: "No department assigned to this manager.",
        });
      }

      filter.department = exactMatch(user.department);
    }

    const employee = await Employee.findOne(filter);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found or access denied.",
      });
    }

    const employeeName = getEmployeeName(employee);

    // Preserve historical records instead of orphaning them.
    const [attendanceCount, leaveCount, performanceCount] =
      await Promise.all([
        Attendance.countDocuments({
          $or: [
            { employee: employee._id },
            {
              employeeName: employeeName,
              department: exactMatch(employee.department),
              employee: { $in: [null] },
            },
          ],
        }),
        Leave.countDocuments({
          $or: [
            { employee: employee._id },
            {
              name: employeeName,
              department: exactMatch(employee.department),
              employee: { $in: [null] },
            },
          ],
        }),
        Performance.countDocuments({
          employee: employee._id,
        }),
      ]);

    const historyCount =
      attendanceCount + leaveCount + performanceCount;

    if (historyCount > 0) {
      return res.status(409).json({
        message:
          "This employee has historical records. Change their employment status to Inactive instead of deleting them.",
        history: {
          attendance: attendanceCount,
          leaves: leaveCount,
          performance: performanceCount,
        },
      });
    }

    if (employee.user) {
      await User.deleteOne({
        _id: employee.user,
        role: "Employee",
      });
    }

    await employee.deleteOne();

    return res.status(200).json({
      message: "Employee deleted successfully.",
    });
  } catch (error) {
    console.error("Delete employee error:", error);

    return res.status(500).json({
      message: "Unable to delete employee.",
    });
  }
});

export default router;
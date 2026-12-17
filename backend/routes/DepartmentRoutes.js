import express from "express";
import mongoose from "mongoose";

import Department from "../models/Department.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Helper: Escape special regex characters
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Helper: Case-insensitive exact department match
const departmentMatch = (name) => ({
  $regex: `^${escapeRegex(name)}$`,
  $options: "i",
});

// GET - Fetch departments according to role
router.get("/", async (req, res) => {
  try {
    const { userRole, userDepartment } = req;

    let departments;

    if (userRole === "Admin") {
      departments = await Department.find({}).sort({
        createdAt: -1,
      });
    } else if (
      userRole === "Manager" ||
      userRole === "Employee"
    ) {
      if (!userDepartment) {
        return res.status(200).json([]);
      }

      departments = await Department.find({
        name: departmentMatch(userDepartment),
      });
    } else {
      return res.status(403).json({
        message: "You are not authorized to view departments.",
      });
    }

    return res.status(200).json(departments);
  } catch (error) {
    console.error("Fetch departments error:", error);

    return res.status(500).json({
      message: "Unable to fetch departments.",
    });
  }
});

// POST - Admin only: Add department
router.post("/", async (req, res) => {
  try {
    if (req.userRole !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can add departments.",
      });
    }

    const { name, head, employees, description } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: "Department name and description are required.",
      });
    }

    const cleanName = name.trim();

    const employeeCount =
      employees === undefined || employees === ""
        ? 0
        : Number(employees);

    if (
      !Number.isFinite(employeeCount) ||
      employeeCount < 0
    ) {
      return res.status(400).json({
        message: "Please enter a valid employee count.",
      });
    }

    const existingDepartment = await Department.findOne({
      name: departmentMatch(cleanName),
    });

    if (existingDepartment) {
      return res.status(409).json({
        message: "This department already exists.",
      });
    }

    const department = await Department.create({
      name: cleanName,
      head:
        typeof head === "string" && head.trim()
          ? head.trim()
          : "Not assigned",
      employees: employeeCount,
      description: description.trim(),
      user: req.userId,
    });

    return res.status(201).json(department);
  } catch (error) {
    console.error("Create department error:", error);

    return res.status(400).json({
      message: error.message || "Unable to create department.",
    });
  }
});

// PUT - Admin only: Update department
router.put("/:id", async (req, res) => {
  try {
    if (req.userRole !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can update departments.",
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid department ID.",
      });
    }

    const existingDepartment = await Department.findById(id);

    if (!existingDepartment) {
      return res.status(404).json({
        message: "Department not found.",
      });
    }

    const { name, head, employees, description } = req.body;

    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Department name cannot be empty.",
        });
      }

      updateData.name = name.trim();
    }

    if (head !== undefined) {
      if (typeof head !== "string") {
        return res.status(400).json({
          message: "Invalid department head.",
        });
      }

      updateData.head = head.trim() || "Not assigned";
    }

    if (employees !== undefined) {
      const employeeCount = Number(employees);

      if (
        !Number.isFinite(employeeCount) ||
        employeeCount < 0
      ) {
        return res.status(400).json({
          message: "Please enter a valid employee count.",
        });
      }

      updateData.employees = employeeCount;
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        !description.trim()
      ) {
        return res.status(400).json({
          message: "Department description cannot be empty.",
        });
      }

      updateData.description = description.trim();
    }

    // Check duplicate department name
    if (
      updateData.name &&
      updateData.name.toLowerCase() !==
        existingDepartment.name.toLowerCase()
    ) {
      const duplicate = await Department.findOne({
        _id: { $ne: id },
        name: departmentMatch(updateData.name),
      });

      if (duplicate) {
        return res.status(409).json({
          message: "Another department already uses this name.",
        });
      }
    }

    const oldName = existingDepartment.name;

    // Update department details
    Object.assign(existingDepartment, updateData);

    const department = await existingDepartment.save();

    // Keep linked employee and user records synchronized
    if (
      updateData.name &&
      oldName.toLowerCase() !== updateData.name.toLowerCase()
    ) {
      await Employee.updateMany(
        { department: departmentMatch(oldName) },
        { $set: { department: updateData.name } }
      );

      await User.updateMany(
        { department: departmentMatch(oldName) },
        { $set: { department: updateData.name } }
      );
    }

    return res.status(200).json(department);
  } catch (error) {
    console.error("Update department error:", error);

    return res.status(400).json({
      message: error.message || "Unable to update department.",
    });
  }
});

// DELETE - Admin only: Delete department
router.delete("/:id", async (req, res) => {
  try {
    if (req.userRole !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can delete departments.",
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid department ID.",
      });
    }

    const department = await Department.findById(id);

    if (!department) {
      return res.status(404).json({
        message: "Department not found.",
      });
    }

    // Prevent deletion if employees are still assigned
    const assignedEmployees = await Employee.countDocuments({
      department: departmentMatch(department.name),
    });

    // Prevent deletion if managers are still assigned
    const assignedManagers = await User.countDocuments({
      role: "Manager",
      department: departmentMatch(department.name),
    });

    if (assignedEmployees > 0 || assignedManagers > 0) {
      return res.status(409).json({
        message:
          "This department still has assigned employees or managers. Reassign them before deleting the department.",
        assignedEmployees,
        assignedManagers,
      });
    }

    await Department.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Department deleted successfully.",
    });
  } catch (error) {
    console.error("Delete department error:", error);

    return res.status(500).json({
      message: "Unable to delete department.",
    });
  }
});

export default router;
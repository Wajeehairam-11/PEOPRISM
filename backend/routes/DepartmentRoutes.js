import express from "express";
import mongoose from "mongoose";

import Department from "../models/Department.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Company from "../models/Company.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const departmentMatch = (name) => ({
  $regex: `^${escapeRegex(name)}$`,
  $options: "i",
});

const isCompanyOwner = (user) =>
  user.role === "Admin" && Boolean(user.isCompanyOwner);

const canManageDepartments = (user) =>
  isCompanyOwner(user) ||
  (user.role === "Admin" &&
    Boolean(user.permissions?.manageDepartments));

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const generateDepartmentId = async (companyId) => {
  const company = await Company.findById(companyId).select("companyCode");

  if (!company) {
    throw new Error("Company not found.");
  }

  const prefix = company.companyCode
    ? company.companyCode.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()
    : `PEO${companyId.toString().slice(-6).toUpperCase()}`;

  const counterId = `departmentId:${companyId.toString()}`;
  const counters = mongoose.connection.collection("counters");

  const result = await counters.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    {
      upsert: true,
      returnDocument: "after",
    }
  );

  const sequence = result?.seq;

  if (!Number.isSafeInteger(sequence)) {
    throw new Error("Unable to generate Department ID.");
  }

  return `${prefix}-DEPT${String(sequence).padStart(3, "0")}`;
};

// GET - Fetch departments according to role
router.get("/", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const filter = { company: companyId };

    if (user.role === "Admin") {
      // Admin can view all departments in their company.
    } else if (
      user.role === "Manager" ||
      user.role === "Employee"
    ) {
      if (!user.department) {
        return res.status(200).json([]);
      }

      filter.name = departmentMatch(user.department);
    } else {
      return res.status(403).json({
        message: "You are not authorized to view departments.",
      });
    }

    const departments = await Department.find(filter).sort({
      createdAt: -1,
    });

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
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!canManageDepartments(user)) {
      return res.status(403).json({
        message: "You do not have permission to add departments.",
      });
    }

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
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
      !Number.isInteger(employeeCount) ||
      employeeCount < 0
    ) {
      return res.status(400).json({
        message: "Please enter a valid employee count.",
      });
    }

    const existingDepartment = await Department.findOne({
      company: companyId,
      name: departmentMatch(cleanName),
    });

    if (existingDepartment) {
      return res.status(409).json({
        message: "This department already exists in your company.",
      });
    }

    const departmentId = await generateDepartmentId(companyId);

    const department = await Department.create({
      company: companyId,
      departmentId,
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

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Department name or ID already exists.",
      });
    }

    return res.status(400).json({
      message: error.message || "Unable to create department.",
    });
  }
});

// PUT - Admin only: Update department
router.put("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);
    const { id } = req.params;

    if (!canManageDepartments(user)) {
      return res.status(403).json({
        message: "You do not have permission to update departments.",
      });
    }

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid department ID.",
      });
    }

    const existingDepartment = await Department.findOne({
      _id: id,
      company: companyId,
    });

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
        !Number.isInteger(employeeCount) ||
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

    if (
      updateData.name &&
      updateData.name.toLowerCase() !==
        existingDepartment.name.toLowerCase()
    ) {
      const duplicate = await Department.findOne({
        company: companyId,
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

    Object.assign(existingDepartment, updateData);

    const department = await existingDepartment.save();

    // Synchronize only records belonging to this company.
    if (
      updateData.name &&
      oldName.toLowerCase() !== updateData.name.toLowerCase()
    ) {
      await Promise.all([
        Employee.updateMany(
          {
            company: companyId,
            department: departmentMatch(oldName),
          },
          {
            $set: { department: updateData.name },
          }
        ),

        User.updateMany(
          {
            company: companyId,
            department: departmentMatch(oldName),
          },
          {
            $set: { department: updateData.name },
          }
        ),
      ]);
    }

    return res.status(200).json(department);
  } catch (error) {
    console.error("Update department error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Department name or ID already exists.",
      });
    }

    return res.status(400).json({
      message: error.message || "Unable to update department.",
    });
  }
});

// DELETE - Admin only: Delete department
router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);
    const { id } = req.params;

    if (!canManageDepartments(user)) {
      return res.status(403).json({
        message: "You do not have permission to delete departments.",
      });
    }

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid department ID.",
      });
    }

    const department = await Department.findOne({
      _id: id,
      company: companyId,
    });

    if (!department) {
      return res.status(404).json({
        message: "Department not found.",
      });
    }

    const departmentFilter = {
      company: companyId,
      department: departmentMatch(department.name),
    };

    const [assignedEmployees, assignedManagers] =
      await Promise.all([
        Employee.countDocuments(departmentFilter),

        User.countDocuments({
          company: companyId,
          role: "Manager",
          department: departmentMatch(department.name),
        }),
      ]);

    if (assignedEmployees > 0 || assignedManagers > 0) {
      return res.status(409).json({
        message:
          "This department still has assigned employees or managers. Reassign them before deleting the department.",
        assignedEmployees,
        assignedManagers,
      });
    }

    await Department.deleteOne({
      _id: id,
      company: companyId,
    });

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
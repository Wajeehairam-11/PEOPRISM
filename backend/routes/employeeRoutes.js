import express from "express";
import mongoose from "mongoose";

import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Performance from "../models/Performance.js";
import Department from "../models/Department.js";
import Company from "../models/Company.js";

import {
  generateEmployeeId,
  generateUniqueCompanyCode,
} from "../utils/employeeIdGenerator.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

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

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const isCompanyOwner = (user) =>
  user.role === "Admin" && Boolean(user.isCompanyOwner);

const canManageEmployees = (user) =>
  isCompanyOwner(user) ||
  (
    user.role === "Admin" &&
    Boolean(user.permissions?.manageEmployees)
  );

const canAccessDepartment = (user, department) =>
  user.role !== "Manager" ||
  user.department?.trim().toLowerCase() ===
    department?.trim().toLowerCase();

// --------------------------------------------------
// ASSIGN MISSING EMPLOYEE IDS
// --------------------------------------------------

const assignMissingEmployeeIds = async (
  companyId,
  companyCode
) => {
  if (!companyCode) {
    throw new Error("Company code is missing.");
  }

  const employees = await Employee.find({
    company: companyId,
    $or: [
      { employeeId: { $exists: false } },
      { employeeId: null },
      { employeeId: "" },
    ],
  }).select("_id employeeId");

  let assigned = 0;

  for (const employee of employees) {
    const employeeId = await generateEmployeeId(
      companyId,
      companyCode
    );

    const result = await Employee.updateOne(
      {
        _id: employee._id,
        company: companyId,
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

// --------------------------------------------------
// GET EMPLOYEES
// Admin: All company employees
// Manager: Assigned department
// Employee: Company directory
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

    const filter = {
      company: companyId,
    };

    if (user.role === "Admin") {
      // Admin can view all employees in their company.
    } else if (user.role === "Manager") {
      if (!user.department) {
        return res.status(200).json([]);
      }

      filter.department = exactMatch(user.department);
    } else if (user.role === "Employee") {
      // Employees can view their company directory.
    } else {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    const employees = await Employee.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    if (user.role === "Employee") {
      const safeEmployees = employees.map((employee) => {
        const isSelf =
          employee.user?.toString() === user._id.toString() ||
          employee.email?.toLowerCase() ===
            user.email?.toLowerCase();

        if (isSelf) {
          return employee;
        }

        const {
          salary,
          email,
          phone,
          ...publicEmployeeDetails
        } = employee;

        return publicEmployeeDetails;
      });

      return res.status(200).json(safeEmployees);
    }

    return res.status(200).json(employees);
  } catch (error) {
    console.error("Get employees error:", error);

    return res.status(500).json({
      message: "Unable to fetch employees.",
    });
  }
});

// --------------------------------------------------
// ASSIGN MISSING EMPLOYEE IDS
// --------------------------------------------------

router.post("/assign-missing-ids", async (req, res) => {
  try {
    if (!canManageEmployees(req.user)) {
      return res.status(403).json({
        message: "You do not have permission to assign Employee IDs.",
      });
    }

    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const company = await Company.findById(companyId);

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    const assigned = await assignMissingEmployeeIds(
      companyId,
      company.companyCode
    );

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
// --------------------------------------------------
// MIGRATE COMPANY CODE AND EXISTING EMPLOYEE IDS
// Admin / Company Owner only
// --------------------------------------------------

router.post("/migrate-company-employee-ids", async (req, res) => {
  let session;

  try {
    if (!canManageEmployees(req.user)) {
      return res.status(403).json({
        message:
          "Only the Company Owner or an authorized Admin can migrate Employee IDs.",
      });
    }

    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const company = await Company.findById(companyId);

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    const newCompanyCode = await generateUniqueCompanyCode(
      company.companyName,
      company._id
    );

    const employees = await Employee.find({
      company: companyId,
    })
      .select("_id employeeId")
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    const usedNumbers = new Set();
    const assignments = [];
    let nextNumber = 1;

    for (const employee of employees) {
      const match = String(employee.employeeId || "")
        .match(/EMP-?(\d+)$/i);

      let number = match ? Number(match[1]) : 0;

      if (
        !Number.isSafeInteger(number) ||
        number < 1 ||
        usedNumbers.has(number)
      ) {
        while (usedNumbers.has(nextNumber)) {
          nextNumber++;
        }

        number = nextNumber++;
      }

      usedNumbers.add(number);

      const newEmployeeId =
        `${newCompanyCode}-EMP-${String(number).padStart(3, "0")}`;

      const collision = await Employee.findOne({
        employeeId: newEmployeeId,
        company: { $ne: companyId },
      })
        .select("_id")
        .lean();

      if (collision) {
        throw new Error(
          `Employee ID ${newEmployeeId} is already used by another company.`
        );
      }

      assignments.push({
        _id: employee._id,
        oldEmployeeId: employee.employeeId || "",
        newEmployeeId,
        number,
      });
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // Use temporary IDs first to avoid unique-index conflicts
      // when existing IDs are being renamed.
      for (let i = 0; i < assignments.length; i++) {
        await Employee.updateOne(
          {
            _id: assignments[i]._id,
            company: companyId,
          },
          {
            $set: {
              employeeId: `MIGRATING-${companyId}-${i}-${new mongoose.Types.ObjectId()}`,
            },
          },
          { session }
        );
      }

      await Company.updateOne(
        { _id: companyId },
        {
          $set: {
            companyCode: newCompanyCode,
          },
        },
        { session }
      );

      for (const item of assignments) {
        await Employee.updateOne(
          {
            _id: item._id,
            company: companyId,
          },
          {
            $set: {
              employeeId: item.newEmployeeId,
            },
          },
          { session }
        );
      }

      const highestNumber = assignments.reduce(
        (highest, item) => Math.max(highest, item.number),
        0
      );

      await mongoose.connection.collection("counters").updateOne(
        {
          _id: `employeeId:${companyId.toString()}`,
        },
        {
          $max: {
            seq: highestNumber,
          },
        },
        {
          upsert: true,
          session,
        }
      );
    });

    return res.status(200).json({
      message: "Company code and Employee IDs migrated successfully.",
      companyCode: newCompanyCode,
      migrated: assignments.length,
      employees: assignments.map((item) => ({
        oldEmployeeId: item.oldEmployeeId,
        newEmployeeId: item.newEmployeeId,
      })),
    });
  } catch (error) {
    console.error("Employee ID migration error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "A duplicate Employee ID or Company Code was detected. Migration was not completed.",
      });
    }

    return res.status(500).json({
      message: error.message || "Unable to migrate Employee IDs.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// --------------------------------------------------
// ADD EMPLOYEE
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
        message: "Employees cannot add other employees.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManageEmployees(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to add employees.",
      });
    }

    if (user.role === "Manager" && !user.department) {
      return res.status(403).json({
        message: "No department assigned to this manager.",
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

    if (!canAccessDepartment(user, normalizedDepartment)) {
      return res.status(403).json({
        message:
          "You can add employees only to your assigned department.",
      });
    }

    const existingDepartment = await Department.findOne({
      company: companyId,
      name: exactMatch(normalizedDepartment),
    });

    if (!existingDepartment) {
      return res.status(404).json({
        message: "Please select an existing department.",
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

    const company = await Company.findById(companyId);

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    if (!company.companyCode) {
      return res.status(400).json({
        message:
          "Company code is not configured. Please complete company ID migration first.",
      });
    }

    const employeeId = await generateEmployeeId(
      companyId,
      company.companyCode
    );

    const employee = await Employee.create({
      employeeId,
      company: companyId,
      firstName: firstName.trim(),
      lastName: lastName?.trim() || "",
      email: normalizedEmail,
      phone: phone?.trim() || "",
      department: existingDepartment.name,
      designation: designation.trim(),
      joiningDate,
      employmentStatus: status,
      salary: numericSalary,
      user: null,
    });

    return res.status(201).json(employee);
  } catch (error) {
    console.error("Add employee error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Employee ID or email already exists.",
      });
    }

    return res.status(400).json({
      message: error.message || "Unable to add employee.",
    });
  }
});
// --------------------------------------------------
// UPDATE EMPLOYEE
// --------------------------------------------------

router.put("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);
    const employeeId = req.params.id;

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({
        message: "Invalid employee ID.",
      });
    }

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You do not have permission to update employees.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManageEmployees(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to update employees.",
      });
    }

    const employee = await Employee.findOne({
      _id: employeeId,
      company: companyId,
    });

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    if (
      user.role === "Manager" &&
      !canAccessDepartment(user, employee.department)
    ) {
      return res.status(403).json({
        message:
          "You can update employees only in your assigned department.",
      });
    }

    const allowedFields = [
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

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update.",
      });
    }

    if (updates.firstName !== undefined) {
      if (
        typeof updates.firstName !== "string" ||
        !updates.firstName.trim()
      ) {
        return res.status(400).json({
          message: "First name is required.",
        });
      }

      updates.firstName = updates.firstName.trim();
    }

    if (updates.lastName !== undefined) {
      if (typeof updates.lastName !== "string") {
        return res.status(400).json({
          message: "Invalid last name.",
        });
      }

      updates.lastName = updates.lastName.trim();
    }

    if (updates.email !== undefined) {
      if (typeof updates.email !== "string") {
        return res.status(400).json({
          message: "Invalid email address.",
        });
      }

      updates.email = updates.email.trim().toLowerCase();

      if (!isValidEmail(updates.email)) {
        return res.status(400).json({
          message: "Please provide a valid email address.",
        });
      }

      const existingEmployee = await Employee.findOne({
        email: updates.email,
        _id: { $ne: employee._id },
      });

      if (existingEmployee) {
        return res.status(409).json({
          message: "This email is already used by another employee.",
        });
      }

      const existingUser = await User.findOne({
        email: updates.email,
        ...(employee.user
          ? { _id: { $ne: employee.user } }
          : {}),
      });

      if (existingUser) {
        return res.status(409).json({
          message: "This email is already linked to another account.",
        });
      }
    }

    if (updates.phone !== undefined) {
      if (typeof updates.phone !== "string") {
        return res.status(400).json({
          message: "Invalid phone number.",
        });
      }

      updates.phone = updates.phone.trim();
    }

    if (updates.department !== undefined) {
      if (
        typeof updates.department !== "string" ||
        !updates.department.trim()
      ) {
        return res.status(400).json({
          message: "Department is required.",
        });
      }

      updates.department = updates.department.trim();

      if (!canAccessDepartment(user, updates.department)) {
        return res.status(403).json({
          message:
            "You can assign employees only to your department.",
        });
      }

      const departmentExists = await Department.findOne({
        company: companyId,
        name: exactMatch(updates.department),
      });

      if (!departmentExists) {
        return res.status(404).json({
          message: "Selected department does not exist.",
        });
      }

      updates.department = departmentExists.name;
    }

    if (updates.designation !== undefined) {
      if (
        typeof updates.designation !== "string" ||
        !updates.designation.trim()
      ) {
        return res.status(400).json({
          message: "Designation is required.",
        });
      }

      updates.designation = updates.designation.trim();
    }

    if (updates.salary !== undefined) {
      const numericSalary = Number(updates.salary);

      if (
        updates.salary === "" ||
        updates.salary === null ||
        !Number.isFinite(numericSalary) ||
        numericSalary < 0
      ) {
        return res.status(400).json({
          message: "Please provide a valid salary.",
        });
      }

      updates.salary = numericSalary;
    }

    if (updates.employmentStatus !== undefined) {
      const validStatuses = ["Active", "Inactive", "On Leave"];

      if (!validStatuses.includes(updates.employmentStatus)) {
        return res.status(400).json({
          message: "Invalid employment status.",
        });
      }
    }

    if (updates.joiningDate !== undefined) {
      const date = new Date(updates.joiningDate);

      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({
          message: "Invalid joining date.",
        });
      }

      updates.joiningDate = date;
    }

    Object.assign(employee, updates);

    await employee.save();

    // Synchronize linked user account details.
    if (employee.user) {
      const userUpdates = {};

      if (updates.firstName !== undefined) {
        userUpdates.firstName = updates.firstName;
      }

      if (updates.lastName !== undefined) {
        userUpdates.lastName = updates.lastName;
      }

      if (updates.email !== undefined) {
        userUpdates.email = updates.email;
      }

      if (updates.department !== undefined) {
        userUpdates.department = updates.department;
      }

      if (Object.keys(userUpdates).length > 0) {
        await User.updateOne(
          {
            _id: employee.user,
            company: companyId,
          },
          {
            $set: userUpdates,
          }
        );
      }
    }

    return res.status(200).json({
      message: "Employee updated successfully.",
      employee,
    });
  } catch (error) {
    console.error("Update employee error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email address already exists.",
      });
    }

    return res.status(400).json({
      message: error.message || "Unable to update employee.",
    });
  }
});
// --------------------------------------------------
// DELETE EMPLOYEE
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);
    const employeeId = req.params.id;

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({
        message: "Invalid employee ID.",
      });
    }

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You do not have permission to delete employees.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManageEmployees(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to delete employees.",
      });
    }

    const employee = await Employee.findOne({
      _id: employeeId,
      company: companyId,
    });

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    if (
      user.role === "Manager" &&
      !canAccessDepartment(user, employee.department)
    ) {
      return res.status(403).json({
        message:
          "You can delete employees only from your assigned department.",
      });
    }

    // Do not delete employees with historical records.
    const [attendanceExists, leaveExists, performanceExists] =
      await Promise.all([
        Attendance.exists({
          employee: employee._id,
          company: companyId,
        }),

        Leave.exists({
          employee: employee._id,
          company: companyId,
        }),

        Performance.exists({
          employee: employee._id,
          company: companyId,
        }),
      ]);

    if (
      attendanceExists ||
      leaveExists ||
      performanceExists
    ) {
      return res.status(409).json({
        message:
          "This employee has attendance, leave, or performance history and cannot be deleted. You can mark the employee as Inactive instead.",
      });
    }

    // Preserve the login account but unlink it from the employee.
    if (employee.user) {
      await User.updateOne(
        {
          _id: employee.user,
          company: companyId,
        },
        {
          $unset: {
            employee: "",
          },
        }
      );
    }

    await employee.deleteOne();

    return res.status(200).json({
      message: "Employee deleted successfully.",
    });
  } catch (error) {
    console.error("Delete employee error:", error);

    return res.status(500).json({
      message: error.message || "Unable to delete employee.",
    });
  }
});

// --------------------------------------------------
// EXPORT ROUTER
// --------------------------------------------------

export default router;
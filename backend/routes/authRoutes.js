import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import Company from "../models/Company.js";

import {
  generateEmployeeId,
  generateUniqueCompanyCode,
} from "../utils/employeeIdGenerator.js";

import authMiddleware from "../middleware/authMiddleware.js";
import crypto from "crypto";

const router = express.Router();

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  role: user.role,
  department: user.department || "",
  company: user.company || null,
  isCompanyOwner: Boolean(user.isCompanyOwner),
  permissions: user.permissions || {},
});

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const isCompanyOwner = (user) =>
  user.role === "Admin" && Boolean(user.isCompanyOwner);

const canManageAdmins = (user) =>
  isCompanyOwner(user) ||
  (
    user.role === "Admin" &&
    Boolean(user.permissions?.manageAdmins)
  );

const defaultOwnerPermissions = {
  manageEmployees: true,
  manageDepartments: true,
  manageAttendance: true,
  manageLeaves: true,
  managePerformance: true,
  manageAnnouncements: true,
  manageReports: true,
  manageSettings: true,
  manageAdmins: true,
};

const validPermissionNames = [
  "manageEmployees",
  "manageDepartments",
  "manageAttendance",
  "manageLeaves",
  "managePerformance",
  "manageAnnouncements",
  "manageReports",
  "manageSettings",
  "manageAdmins",
];

const getPermissions = (permissions = {}) => {
  const result = {};

  for (const permission of validPermissionNames) {
    result[permission] =
      permissions[permission] === true;
  }

  return result;
};

// --------------------------------------------------
// ADMIN SETUP STATUS
// --------------------------------------------------

router.get("/admin-setup-status", async (req, res) => {
  try {
    return res.status(200).json({
      available: false,
      message:
        "Register your company to create your Company Owner account.",
    });
  } catch (error) {
    console.error("Admin setup status error:", error);

    return res.status(500).json({
      message: "Unable to check Admin setup.",
    });
  }
});

// --------------------------------------------------
// LEGACY SETUP ADMIN
// --------------------------------------------------

router.post("/setup-admin", async (req, res) => {
  return res.status(403).json({
    message:
      "Global Admin setup is disabled. Please register your company.",
  });
});

// --------------------------------------------------
// REGISTER COMPANY
// --------------------------------------------------

router.post("/register-company", async (req, res) => {
  let session;

  try {
    const {
      companyName,
      companyEmail,
      companyPhone,
      companyAddress,
      name,
      email,
      password,
    } = req.body;

    if (
      typeof companyName !== "string" ||
      typeof companyEmail !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !companyName.trim() ||
      !companyEmail.trim() ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Please provide all required registration details.",
      });
    }

    if (
      companyName.trim().length < 2 ||
      companyName.trim().length > 150
    ) {
      return res.status(400).json({
        message: "Company name must contain 2–150 characters.",
      });
    }

    if (
      !isValidEmail(companyEmail.trim()) ||
      !isValidEmail(email.trim())
    ) {
      return res.status(400).json({
        message: "Please provide valid email addresses.",
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: "Password must contain 8–128 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const normalizedCompanyEmail =
      companyEmail.trim().toLowerCase();

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    if (
      await Company.exists({
        companyEmail: normalizedCompanyEmail,
      })
    ) {
      return res.status(409).json({
        message: "A company with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let createdUser;

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const companyCode = await generateUniqueCompanyCode(
        companyName.trim()
      );

      const [company] = await Company.create(
        [
          {
            companyName: companyName.trim(),
            companyEmail: normalizedCompanyEmail,
            companyPhone: companyPhone?.trim() || "",
            companyAddress: companyAddress?.trim() || "",
            companyCode,
            maxAdmins: 5,
            adminCount: 1,
            status: "Active",
            subscriptionPlan: "Free",
          },
        ],
        { session }
      );

      const [owner] = await User.create(
        [
          {
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "Admin",
            company: company._id,
            isCompanyOwner: true,
            department: "",
            permissions: defaultOwnerPermissions,
          },
        ],
        { session }
      );

      company.owner = owner._id;

      await company.save({ session });

      createdUser = owner;
    });

    return res.status(201).json({
      message: "Company registered successfully.",
      token: generateToken(createdUser),
      user: formatUser(createdUser),
    });
  } catch (error) {
    console.error("Company registration error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "Company email or user email is already registered.",
      });
    }

    return res.status(500).json({
      message:
        error.message || "Company registration failed.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// --------------------------------------------------
// EMPLOYEE SIGNUP
// --------------------------------------------------

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (!isValidEmail(email.trim())) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        message: "Password must contain 6–128 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const employeeRecord = await Employee.findOne({
      email: normalizedEmail,
      company: { $ne: null },
    });

    if (!employeeRecord) {
      return res.status(403).json({
        message:
          "No company employee record found for this email. Please contact your company Admin.",
      });
    }

    if (employeeRecord.employmentStatus !== "Active") {
      return res.status(403).json({
        message:
          "Your employee account is not active. Please contact Admin.",
      });
    }

    if (employeeRecord.user) {
      return res.status(409).json({
        message:
          "This employee profile is already linked to an account.",
      });
    }

    const company = await Company.findOne({
      _id: employeeRecord.company,
      status: "Active",
    });

    if (!company) {
      return res.status(403).json({
        message: "Your company account is not active.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "Employee",
      department: employeeRecord.department,
      company: employeeRecord.company,
      isCompanyOwner: false,
    });

    try {
      employeeRecord.user = user._id;
      await employeeRecord.save();
    } catch (linkError) {
      await User.deleteOne({ _id: user._id });
      throw linkError;
    }

    return res.status(201).json({
      message: "Employee account created successfully.",
      token: generateToken(user),
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Signup error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      message: "Signup failed.",
    });
  }
});
router.post("/create-manager", authMiddleware, async (req, res) => {
  let session;

  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (
      user.role !== "Admin" ||
      !(
        isCompanyOwner(user) ||
        user.permissions?.manageEmployees
      )
    ) {
      return res.status(403).json({
        message:
          "You do not have permission to create Manager accounts.",
      });
    }

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const {
      name,
      email,
      password,
      department,
      designation,
      salary,
      employmentStatus,
    } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof department !== "string" ||
      typeof designation !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !department.trim() ||
      !designation.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required Manager details.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedDepartment = department.trim();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: "Password must contain 8–128 characters.",
      });
    }

    const numericSalary = Number(salary ?? 0);

    if (
      !Number.isFinite(numericSalary) ||
      numericSalary < 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid salary.",
      });
    }

    const status = employmentStatus || "Active";

    if (!["Active", "Inactive", "On Leave"].includes(status)) {
      return res.status(400).json({
        message: "Invalid employment status.",
      });
    }

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    if (await Employee.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "This email is already assigned to an employee.",
      });
    }

    const existingDepartment = await Department.findOne({
      company: companyId,
      name: {
        $regex: `^${escapeRegex(normalizedDepartment)}$`,
        $options: "i",
      },
    });

    if (!existingDepartment) {
      return res.status(404).json({
        message: "Please select an existing company department.",
      });
    }

    const company = await Company.findOne({
      _id: companyId,
      status: "Active",
    });

    if (!company) {
      return res.status(403).json({
        message: "Your company account is not active.",
      });
    }

    if (!company.companyCode) {
      return res.status(400).json({
        message:
          "Company code is missing. Please complete Employee ID migration first.",
      });
    }

    const nameParts = name.trim().split(/\s+/);
    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate company-specific Employee ID.
    const employeeId = await generateEmployeeId(
      companyId,
      company.companyCode
    );

    let createdManager;
    let createdEmployee;

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const [manager] = await User.create(
        [
          {
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "Manager",
            department: existingDepartment.name,
            company: companyId,
            isCompanyOwner: false,
          },
        ],
        { session }
      );

      const [employee] = await Employee.create(
        [
          {
            company: companyId,
            employeeId,
            firstName: nameParts[0],
            lastName: nameParts.slice(1).join(" "),
            email: normalizedEmail,
            department: existingDepartment.name,
            designation: designation.trim(),
            salary: numericSalary,
            employmentStatus: status,
            user: manager._id,
          },
        ],
        { session }
      );

      await Department.updateOne(
        {
          _id: existingDepartment._id,
          company: companyId,
        },
        {
          $inc: {
            employees: 1,
          },
        },
        { session }
      );

      createdManager = manager;
      createdEmployee = employee;
    });

    return res.status(201).json({
      message:
        "Manager account and employee record created successfully.",
      user: formatUser(createdManager),
      employee: createdEmployee,
    });
  } catch (error) {
    console.error("Manager creation error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This email or Employee ID is already registered.",
      });
    }

    return res.status(500).json({
      message:
        error.message || "Unable to create Manager account.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// --------------------------------------------------
// CREATE ADDITIONAL ADMIN
// --------------------------------------------------

router.post("/create-admin", authMiddleware, async (req, res) => {
  try {
    const creator = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!canManageAdmins(creator)) {
      return res.status(403).json({
        message: "You do not have permission to create Admin accounts.",
      });
    }

    const {
      name,
      email,
      password,
      permissions = {},
    } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email and password are required.",
      });
    }

    if (!isValidEmail(email.trim())) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: "Password must contain 8–128 characters.",
      });
    }

    if (
      !permissions ||
      typeof permissions !== "object" ||
      Array.isArray(permissions)
    ) {
      return res.status(400).json({
        message: "Invalid Admin permissions.",
      });
    }

    for (const key of Object.keys(permissions)) {
      if (
        !validPermissionNames.includes(key) ||
        typeof permissions[key] !== "boolean"
      ) {
        return res.status(400).json({
          message: `Invalid permission: ${key}`,
        });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    if (
      await Employee.exists({
        email: normalizedEmail,
      })
    ) {
      return res.status(409).json({
        message: "This email is already assigned to an employee.",
      });
    }

    const company = await Company.findById(companyId);

    if (!company || company.status !== "Active") {
      return res.status(404).json({
        message: "Active company not found.",
      });
    }

    const actualAdminCount = await User.countDocuments({
      company: companyId,
      role: "Admin",
    });

    if (actualAdminCount >= company.maxAdmins) {
      return res.status(403).json({
        message: "Your company has reached its Admin limit.",
        maxAdmins: company.maxAdmins,
        adminCount: actualAdminCount,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Reserve one Admin slot atomically.
    const reservedCompany = await Company.findOneAndUpdate(
      {
        _id: companyId,
        status: "Active",
        adminCount: { $lt: company.maxAdmins },
      },
      {
        $inc: {
          adminCount: 1,
        },
      },
      {
        new: true,
      }
    );

    if (!reservedCompany) {
      return res.status(403).json({
        message: "Your company has reached its Admin limit.",
      });
    }

    try {
      const newAdmin = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: "Admin",
        department: "",
        company: companyId,
        isCompanyOwner: false,
        permissions: getPermissions(permissions),
      });

      return res.status(201).json({
        message: "Admin account created successfully.",
        user: formatUser(newAdmin),
        adminCount: reservedCompany.adminCount,
        maxAdmins: reservedCompany.maxAdmins,
      });
    } catch (creationError) {
      await Company.updateOne(
        { _id: companyId },
        {
          $inc: {
            adminCount: -1,
          },
        }
      );

      throw creationError;
    }
  } catch (error) {
    console.error("Admin creation error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      message:
        error.message || "Unable to create Admin account.",
    });
  }
});

// --------------------------------------------------
// LOGIN
// --------------------------------------------------
// --------------------------------------------------
// LOGIN
// --------------------------------------------------

router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      !role
    ) {
      return res.status(400).json({
        message: "Email, password and account role are required.",
      });
    }

    if (!["Employee", "AdminManager"].includes(role)) {
      return res.status(400).json({
        message: "Invalid account type.",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const correctRole =
      role === "Employee"
        ? user.role === "Employee"
        : ["Admin", "Manager"].includes(user.role);

    if (!correctRole) {
      return res.status(403).json({
        message:
          "This account does not match the selected login type.",
      });
    }

    if (!user.company) {
      return res.status(403).json({
        message:
          "Your account is not linked to a company. Please contact your administrator.",
      });
    }

    const company = await Company.findOne({
      _id: user.company,
      status: "Active",
    });

    if (!company) {
      return res.status(403).json({
        message: "Your company account is not active.",
      });
    }

    // EMPLOYEE LOGIN VALIDATION
    if (user.role === "Employee") {
      const employeeRecord = await Employee.findOne({
        company: user.company,
        email: user.email,
      });

      if (!employeeRecord) {
        return res.status(403).json({
          message: "Your employee record was not found.",
        });
      }

      if (employeeRecord.employmentStatus !== "Active") {
        return res.status(403).json({
          message: "Your employee account is not active.",
        });
      }

      if (
        employeeRecord.user &&
        employeeRecord.user.toString() !== user._id.toString()
      ) {
        return res.status(403).json({
          message:
            "Your employee profile is linked to another account.",
        });
      }

      user.department = employeeRecord.department;

      if (!employeeRecord.user) {
        employeeRecord.user = user._id;
        await employeeRecord.save();
      }

      await user.save();
    }

    // MANAGER LOGIN VALIDATION
    if (user.role === "Manager") {
      const managerEmployee = await Employee.findOne({
        company: user.company,
        user: user._id,
        email: user.email,
      });

      if (!managerEmployee) {
        return res.status(403).json({
          message:
            "Your Manager employee record was not found. Contact Admin.",
        });
      }

      if (managerEmployee.employmentStatus !== "Active") {
        return res.status(403).json({
          message: "Your Manager account is not active.",
        });
      }

      if (!user.department) {
        return res.status(403).json({
          message:
            "Your account has no assigned department. Contact Admin.",
        });
      }
    }

    return res.status(200).json({
      message: "Login successful.",
      token: generateToken(user),
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed.",
    });
  }
});

// --------------------------------------------------
// UPDATE MY PROFILE
// --------------------------------------------------

router.put("/profile", authMiddleware, async (req, res) => {
  let session;

  try {
    const allowedFields = ["name", "email", "phone"];

    const submittedFields = Object.keys(req.body || {});

    const invalidFields = submittedFields.filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        message: `These fields cannot be updated: ${invalidFields.join(", ")}.`,
      });
    }

    if (submittedFields.length === 0) {
      return res.status(400).json({
        message: "Please provide profile details to update.",
      });
    }

    const { name, email, phone } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100)
    ) {
      return res.status(400).json({
        message: "Name must contain 2–100 characters.",
      });
    }

    if (
      email !== undefined &&
      (typeof email !== "string" ||
        email.trim().length > 254 ||
        !isValidEmail(email.trim()))
    ) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (
      phone !== undefined &&
      (typeof phone !== "string" ||
        phone.trim().length > 20)
    ) {
      return res.status(400).json({
        message: "Phone number must contain a maximum of 20 characters.",
      });
    }

    const normalizedName =
      name !== undefined ? name.trim() : undefined;

    const normalizedEmail =
      email !== undefined
        ? email.trim().toLowerCase()
        : undefined;

    const normalizedPhone =
      phone !== undefined ? phone.trim() : undefined;

    session = await mongoose.startSession();

    let updatedUser;

    await session.withTransaction(async () => {
      const currentUser = await User.findById(
        req.userId
      ).session(session);

      if (!currentUser) {
        throw new Error("ACCOUNT_NOT_FOUND");
      }

      const oldEmail = currentUser.email;

      if (
        normalizedEmail !== undefined &&
        normalizedEmail !== oldEmail
      ) {
        const existingUser = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: currentUser._id },
        }).session(session);

        if (existingUser) {
          throw new Error("EMAIL_ALREADY_EXISTS");
        }
      }

      const employeeQuery = {
        user: currentUser._id,
      };

      if (currentUser.company) {
        employeeQuery.company = currentUser.company;
      }

      const employeeRecord = await Employee.findOne(
        employeeQuery
      ).session(session);

      if (
        normalizedEmail !== undefined &&
        normalizedEmail !== oldEmail &&
        employeeRecord
      ) {
        const existingEmployee = await Employee.findOne({
          email: normalizedEmail,
          _id: { $ne: employeeRecord._id },
        }).session(session);

        if (existingEmployee) {
          throw new Error("EMPLOYEE_EMAIL_ALREADY_EXISTS");
        }
      }

      if (normalizedName !== undefined) {
        currentUser.name = normalizedName;
      }

      if (normalizedEmail !== undefined) {
        currentUser.email = normalizedEmail;
      }

      if (normalizedPhone !== undefined) {
        currentUser.phone = normalizedPhone;
      }

      if (employeeRecord) {
        if (normalizedName !== undefined) {
          const nameParts = normalizedName.split(/\s+/);

          employeeRecord.firstName = nameParts[0];

          employeeRecord.lastName =
            nameParts.slice(1).join(" ");
        }

        if (normalizedEmail !== undefined) {
          employeeRecord.email = normalizedEmail;
        }

        if (normalizedPhone !== undefined) {
          employeeRecord.phone = normalizedPhone;
        }

        await employeeRecord.save({ session });
      }

      await currentUser.save({ session });

      updatedUser = currentUser;
    });

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: formatUser(updatedUser),
    });

  } catch (error) {
    console.error("Profile update error:", error);

    if (
      error.message === "EMAIL_ALREADY_EXISTS" ||
      error.message === "EMPLOYEE_EMAIL_ALREADY_EXISTS" ||
      error.code === 11000
    ) {
      return res.status(409).json({
        message: "This email address is already registered.",
      });
    }

    if (error.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({
        message: "Account not found. Please login again.",
      });
    }

    return res.status(500).json({
      message: "Unable to update profile. Please try again.",
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

// --------------------------------------------------
// RESTORE SESSION
// --------------------------------------------------

router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({
      user: formatUser(user),
    });

  } catch (error) {
    console.error("Session restore error:", error);

    return res.status(500).json({
      message: "Unable to restore session.",
    });
  }
});

// --------------------------------------------------
// CHANGE PASSWORD
// --------------------------------------------------

router.post("/change-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        message: "Please enter your current and new password.",
      });
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({
        message: "New password must contain 8–128 characters.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from current password.",
      });
    }

    const user = await User.findById(req.userId).select("+password");

    if (!user) {
      return res.status(404).json({
        message: "Account not found. Please login again.",
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        message: "Current password is incorrect.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully. Please login again.",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Unable to change password. Please try again.",
    });
  }
});

// --------------------------------------------------
// FORGOT PASSWORD - SEND OTP
// --------------------------------------------------

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const genericMessage =
      "If an account exists with this email, a password reset OTP will be sent.";

    if (
      typeof email !== "string" ||
      !isValidEmail(email.trim())
    ) {
      return res.status(200).json({
        message: genericMessage,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select(
      "+resetPasswordOtpHash +resetPasswordOtpExpires +resetPasswordOtpRequestedAt"
    );

    if (!user || !user.isActive) {
      return res.status(200).json({
        message: genericMessage,
      });
    }

    // 60-second resend cooldown.
    const now = Date.now();

    if (
      user.resetPasswordOtpRequestedAt &&
      now - new Date(user.resetPasswordOtpRequestedAt).getTime() < 60000
    ) {
      return res.status(429).json({
        message: "Please wait 60 seconds before requesting another OTP.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpHash = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    user.resetPasswordOtpHash = otpHash;
    user.resetPasswordOtpExpires = new Date(now + 10 * 60 * 1000);
    user.resetPasswordOtpRequestedAt = new Date(now);

    await user.save();

    try {
      // RESEND EMAIL API
      const resendApiKey = process.env.RESEND_API_KEY;
      const resendFromEmail = process.env.RESEND_FROM_EMAIL;

      if (!resendApiKey || !resendFromEmail) {
        throw new Error(
          "Resend email configuration is missing. Set RESEND_API_KEY and RESEND_FROM_EMAIL."
        );
      }

      // Escape user name before inserting it into HTML.
      const safeName = String(user.name || "there")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

      const emailResponse = await fetch(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: resendFromEmail,
            to: [user.email],
            subject: "PEOPRISM - Password Reset OTP",

            text: `Hello ${user.name || "there"},

Your PEOPRISM password reset OTP is: ${otp}

This OTP is valid for 10 minutes.

If you did not request this password reset, please ignore this email.

PEOPRISM
People First. Progress Always.`,

            html: `
              <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:24px;color:#164e50;">
                <h2>PEOPRISM Password Reset</h2>

                <p>Hello ${safeName},</p>

                <p>Your password reset OTP is:</p>

                <h1 style="letter-spacing:8px;color:#008b8b;">
                  ${otp}
                </h1>

                <p>
                  This OTP is valid for
                  <strong>10 minutes</strong>.
                </p>

                <p>
                  If you did not request this password reset,
                  please ignore this email.
                </p>

                <hr />

                <p>
                  PEOPRISM - People First. Progress Always.
                </p>
              </div>
            `,
          }),
          signal: AbortSignal.timeout(15000),
        }
      );

      const emailResult = await emailResponse
        .json()
        .catch(() => ({}));

      if (!emailResponse.ok) {
        console.error("Resend API error:", emailResult);

        throw new Error(
          emailResult.message ||
          emailResult.error ||
          "Resend failed to send password reset email."
        );
      }

    } catch (mailError) {
      console.error("Password reset email error:", mailError);

      // Clear OTP if email delivery fails.
      user.resetPasswordOtpHash = undefined;
      user.resetPasswordOtpExpires = undefined;
      user.resetPasswordOtpRequestedAt = undefined;

      await user.save();

      return res.status(503).json({
        message: "Unable to send OTP right now. Please try again later.",
      });
    }

    return res.status(200).json({
      message: genericMessage,
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Unable to process password reset request.",
    });
  }
});

// --------------------------------------------------
// RESET PASSWORD - VERIFY OTP AND UPDATE PASSWORD
// --------------------------------------------------

router.post("/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      typeof newPassword !== "string" ||
      !email.trim() ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message: "Please enter a valid email, OTP and new password.",
      });
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({
        message: "Password must contain 8–128 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
      isActive: true,
    }).select(
      "+password +resetPasswordOtpHash +resetPasswordOtpExpires"
    );

    if (
      !user ||
      !user.resetPasswordOtpHash ||
      !user.resetPasswordOtpExpires
    ) {
      return res.status(400).json({
        message: "Invalid or expired OTP. Please request a new OTP.",
      });
    }

    if (new Date(user.resetPasswordOtpExpires).getTime() < Date.now()) {
      user.resetPasswordOtpHash = undefined;
      user.resetPasswordOtpExpires = undefined;
      user.resetPasswordOtpRequestedAt = undefined;

      await user.save();

      return res.status(400).json({
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    const submittedOtpHash = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    const storedHash = Buffer.from(user.resetPasswordOtpHash, "hex");
    const submittedHash = Buffer.from(submittedOtpHash, "hex");

    if (
      storedHash.length !== submittedHash.length ||
      !crypto.timingSafeEqual(storedHash, submittedHash)
    ) {
      return res.status(400).json({
        message: "Incorrect OTP. Please try again.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    // OTP becomes invalid after successful password reset.
    user.resetPasswordOtpHash = undefined;
    user.resetPasswordOtpExpires = undefined;
    user.resetPasswordOtpRequestedAt = undefined;

    await user.save();

    return res.status(200).json({
      message: "Password reset successfully. Please login with your new password.",
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Unable to reset password. Please try again.",
    });
  }
});

// --------------------------------------------------
// EXPORT ROUTER
// --------------------------------------------------

export default router;
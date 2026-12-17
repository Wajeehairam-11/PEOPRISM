import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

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
  role: user.role,
  department: user.department || "",
});

// CHECK FIRST ADMIN SETUP
router.get("/admin-setup-status", async (req, res) => {
  try {
    const adminExists = await User.exists({
      role: "Admin",
    });

    return res.status(200).json({
      available: !adminExists,
    });
  } catch (error) {
    console.error("Admin setup status error:", error);

    return res.status(500).json({
      message: "Unable to check Admin setup.",
    });
  }
});

// ONE-TIME FIRST ADMIN SETUP
router.post("/setup-admin", async (req, res) => {
  try {
    const { name, email, password, setupSecret } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof setupSecret !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !setupSecret
    ) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (!process.env.ADMIN_SETUP_SECRET) {
      return res.status(500).json({
        message: "Admin setup is not configured.",
      });
    }

    if (setupSecret !== process.env.ADMIN_SETUP_SECRET) {
      return res.status(403).json({
        message: "Invalid Admin setup key.",
      });
    }

    if (!isValidEmail(email.trim())) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: "Password must contain 8 to 128 characters.",
      });
    }

    const adminExists = await User.exists({
      role: "Admin",
    });

    if (adminExists) {
      return res.status(403).json({
        message: "First Admin has already been created.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "Admin",
      department: "",
    });

    return res.status(201).json({
      message: "First Admin account created successfully.",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Admin setup error:", error);

    return res.status(500).json({
      message: "Admin setup failed.",
    });
  }
});

// EMPLOYEE SIGNUP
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
        message: "Password must contain 6 to 128 characters.",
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
    });

    if (!employeeRecord) {
      return res.status(403).json({
        message:
          "No employee record found for this email. Please contact your Admin.",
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
          "This employee profile is already linked to an account. Please contact Admin.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "Employee",
      department: employeeRecord.department,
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

// ADMIN CREATES MANAGER
router.post("/create-manager", authMiddleware, async (req, res) => {
  try {
    if (req.userRole !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can create Manager accounts.",
      });
    }

    const { name, email, password, department } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof department !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !department.trim()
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

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        message: "Password must contain 8 to 128 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedDepartment = department.trim();

    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const existingEmployee = await Employee.exists({
      email: normalizedEmail,
    });

    if (existingEmployee) {
      return res.status(409).json({
        message: "This email is already assigned to an employee.",
      });
    }

    const existingDepartment = await Department.findOne({
      name: {
        $regex: `^${normalizedDepartment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });

    if (!existingDepartment) {
      return res.status(404).json({
        message: "Please select an existing department.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const manager = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "Manager",
      department: existingDepartment.name,
    });

    return res.status(201).json({
      message: "Manager account created successfully.",
      user: formatUser(manager),
    });
  } catch (error) {
    console.error("Manager creation error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      message: "Unable to create Manager account.",
    });
  }
});

// LOGIN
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

    if (!user) {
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
        message: "This account does not match the selected login type.",
      });
    }

    if (user.role === "Employee") {
      const employeeRecord = await Employee.findOne({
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
          message: "Your employee profile is linked to another account.",
        });
      }

      user.department = employeeRecord.department;
      await user.save();

      if (!employeeRecord.user) {
        employeeRecord.user = user._id;
        await employeeRecord.save();
      }
    }

    if (user.role === "Manager" && !user.department) {
      return res.status(403).json({
        message: "Your account has no assigned department. Contact Admin.",
      });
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

// RESTORE SESSION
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

export default router;
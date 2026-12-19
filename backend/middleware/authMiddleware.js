import jwt from "jsonwebtoken";

import User from "../models/User.js";
import Employee from "../models/Employee.js";
import Company from "../models/Company.js";

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required. Please login.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing.");

      return res.status(500).json({
        message: "Server authentication configuration error.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Authentication token is missing.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.userId) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    // Fetch latest user information.
    const currentUser = await User.findById(decoded.userId)
      .select("-password");

    if (!currentUser) {
      return res.status(401).json({
        message: "User account not found. Please login again.",
      });
    }

    // Check user account status.
    if (currentUser.isActive === false) {
      return res.status(403).json({
        message: "Your account has been deactivated. Contact your administrator.",
      });
    }

    const companyId = currentUser.company || null;

    // Company membership is mandatory for registered users.
    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    // Verify company exists and is active.
    const company = await Company.findById(companyId)
      .select("_id companyName companyCode status");

    if (!company) {
      return res.status(403).json({
        message: "Your company account could not be found.",
      });
    }

    if (company.status !== "Active") {
      return res.status(403).json({
        message: "Your company account is inactive or suspended.",
      });
    }

    let employee = null;

    // Verify Employee account.
    if (currentUser.role === "Employee") {
      employee = await Employee.findOne({
        user: currentUser._id,
        company: companyId,
      }).select("_id employeeId employmentStatus department email");

      if (!employee) {
        return res.status(403).json({
          message: "Your employee record is unavailable. Contact your administrator.",
        });
      }

      if (employee.employmentStatus !== "Active") {
        return res.status(403).json({
          message: "Your employee account is inactive. Contact your administrator.",
        });
      }
    }

    // Attach authenticated context.
    req.userId = currentUser._id.toString();
    req.userRole = currentUser.role;
    req.userDepartment = currentUser.department;
    req.companyId = companyId.toString();
    req.user = currentUser;
    req.company = company;
    req.employeeId = employee?._id || null;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Your session has expired. Please login again.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    return res.status(401).json({
      message: "Authentication failed. Please login again.",
    });
  }
};

export default authMiddleware;

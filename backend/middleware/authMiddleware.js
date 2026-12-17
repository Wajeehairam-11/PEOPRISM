import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Employee from "../models/Employee.js";

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required. Please login.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing in environment variables.");

      return res.status(500).json({
        message: "Server authentication configuration error.",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.userId) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const currentUser = await User.findById(decoded.userId).select(
      "-password"
    );

    if (!currentUser) {
      return res.status(401).json({
        message: "User account not found. Please login again.",
      });
    }

    // Verify Employee account status on every authenticated request
    if (currentUser.role === "Employee") {
      const employee = await Employee.findOne({
        user: currentUser._id,
      }).select("employmentStatus");

      if (!employee || employee.employmentStatus !== "Active") {
        return res.status(403).json({
          message:
            "Your employee account is inactive or unavailable. Please contact your administrator.",
        });
      }
    }

    // Always use the latest role and department from database
    req.userId = currentUser._id.toString();
    req.userRole = currentUser.role;
    req.userDepartment = currentUser.department;
    req.user = currentUser;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token. Please login again.",
    });
  }
};

export default authMiddleware;
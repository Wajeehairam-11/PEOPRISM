import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";

import connectDB from "./config/db.js";

// Existing routes
import employeeRoutes from "./routes/employeeRoutes.js";
import departmentRoutes from "./routes/DepartmentRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import leaveRoutes from "./routes/leaveRoutes.js";
import performanceRoutes from "./routes/performanceRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";

// Additional routes
import announcementRoutes from "./routes/announcementRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import payrollRoutes from "./routes/payrollRoutes.js";

const app = express();

// --------------------------------------------------
// CORS CONFIGURATION
// --------------------------------------------------

const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
]
  .filter(Boolean)
  .map((origin) => origin.replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

// --------------------------------------------------
// BODY PARSER
// --------------------------------------------------

app.use(express.json({ limit: "10mb" }));

// --------------------------------------------------
// API ROUTES
// --------------------------------------------------

// Authentication
console.log("AUTH ROUTES LOADED");
app.use("/api/auth", authRoutes);

// Employee Management
app.use("/api/employees", employeeRoutes);

// Department Management
app.use("/api/departments", departmentRoutes);

// Attendance Management
app.use("/api/attendance", attendanceRoutes);

// Leave Management
app.use("/api/leaves", leaveRoutes);

// Performance Management
app.use("/api/performance", performanceRoutes);

// Payroll Management
app.use("/api/payroll", payrollRoutes);

// Feedback
app.use("/api/feedback", feedbackRoutes);

// Organization Settings
app.use("/api/settings", settingsRoutes);

// Company Announcements
app.use("/api/announcements", announcementRoutes);

// User Notifications
app.use("/api/notifications", notificationRoutes);

// Company Management
app.use("/api/companies", companyRoutes);

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "PEOPRISM Backend is Running!",
  });
});

// --------------------------------------------------
// INVALID ROUTE HANDLER
// --------------------------------------------------

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.use((error, req, res, next) => {
  console.error("Server Error:", error.message);

  if (error.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Access denied by CORS policy.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `PEOPRISM Server running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

startServer();
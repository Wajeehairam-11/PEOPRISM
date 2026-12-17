import express from "express";

import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Leave from "../models/Leave.js";
import OrganizationSettings from "../models/OrganizationSettings.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// -------------------- HELPERS --------------------

const getToday = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
};

const getCurrentTime = () => {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());
};

const getCurrentDateTime = () => {
  return new Date();
};

const getAttendanceSettings = async () => {
  const settings = await OrganizationSettings.findOne();

  return {
    startTime: settings?.attendanceStartTime || "09:00",
    gracePeriod: Number(settings?.gracePeriod ?? 10),
  };
};

const isLate = async () => {
  const { startTime, gracePeriod } = await getAttendanceSettings();

  const now = new Date();

  const indiaTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);

  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [currentHour, currentMinute] = indiaTime.split(":").map(Number);

  const expectedMinutes = startHour * 60 + startMinute + gracePeriod;
  const currentMinutes = currentHour * 60 + currentMinute;

  return currentMinutes > expectedMinutes;
};

const hasApprovedLeave = async (employee, date) => {
  const identityConditions = [
    { employee: employee._id },
  ];

  if (employee.user) {
    identityConditions.push({
      user: employee.user,
    });
  }

  return Leave.exists({
    status: "Approved",
    from: { $lte: date },
    to: { $gte: date },
    $or: identityConditions,
  });
};

const getEmployeeForUser = async (user) => {
  return Employee.findOne({
    email: user.email,
  });
};

const canAccessAttendance = (user, attendance) => {
  if (user.role === "Admin") {
    return true;
  }

  if (user.role === "Manager") {
    return (
      String(user.department || "").toLowerCase() ===
      String(attendance.department || "").toLowerCase()
    );
  }

  if (user.role === "Employee") {
    return (
      attendance.user &&
      String(attendance.user) === String(user._id)
    );
  }

  return false;
};

// -------------------- GET ATTENDANCE --------------------

router.get("/", async (req, res) => {
  try {
    const today = getToday();

    // Employee: only own attendance
    if (req.user.role === "Employee") {
      const employee = await getEmployeeForUser(req.user);

      if (!employee) {
        return res.status(404).json({
          message: "Employee record not found.",
        });
      }

      const records = await Attendance.find({
        $or: [
          { user: req.user._id },
          { employee: employee._id },
        ],
      }).sort({ date: -1 });

      return res.status(200).json(records);
    }

    // Admin and Manager
    let query = {};

    if (req.user.role === "Manager") {
      query.department = req.user.department;
    }

    const records = await Attendance.find(query).sort({
      date: -1,
    });

    return res.status(200).json(records);
  } catch (error) {
    console.error("Get attendance error:", error);

    return res.status(500).json({
      message: "Failed to fetch attendance.",
    });
  }
});

// -------------------- CREATE / CHECK IN --------------------

router.post("/", async (req, res) => {
  try {
    const { employeeId } = req.body;

    if (!employeeId) {
      return res.status(400).json({
        message: "Employee ID is required.",
      });
    }

    const employee = await Employee.findById(employeeId);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    if (employee.employmentStatus !== "Active") {
      return res.status(400).json({
        message: "Inactive or On Leave employees cannot check in.",
      });
    }

    if (req.user.role === "Manager") {
      if (
        String(req.user.department || "").toLowerCase() !==
        String(employee.department || "").toLowerCase()
      ) {
        return res.status(403).json({
          message: "You can only manage employees in your department.",
        });
      }
    } else if (req.user.role === "Employee") {
      if (
        String(employee.email).toLowerCase() !==
        String(req.user.email).toLowerCase()
      ) {
        return res.status(403).json({
          message: "You can only check in for yourself.",
        });
      }
    } else if (req.user.role !== "Admin") {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    const today = getToday();

    const approvedLeave = await hasApprovedLeave(employee, today);

    if (approvedLeave) {
      return res.status(400).json({
        message: "Employee has approved leave for today.",
      });
    }

    let record = await Attendance.findOne({
      employee: employee._id,
      date: today,
    });

    if (record) {
      if (record.checkIn && record.checkIn !== "--") {
        return res.status(400).json({
          message: "Employee has already checked in today.",
        });
      }

      if (["On Leave", "Inactive"].includes(record.status)) {
        return res.status(400).json({
          message: "Check-in is not allowed for this attendance status.",
        });
      }

      record.checkIn = getCurrentTime();
      record.status = (await isLate()) ? "Late" : "Present";

      await record.save();

      return res.status(200).json({
        message: "Check-in successful.",
        attendance: record,
      });
    }

    const late = await isLate();

    record = await Attendance.create({
      employee: employee._id,
      user: employee.user || undefined,
      name: `${employee.firstName} ${employee.lastName}`.trim(),
      department: employee.department,
      role: employee.designation,
      date: today,
      checkIn: getCurrentTime(),
      checkOut: "--",
      status: late ? "Late" : "Present",
    });

    return res.status(201).json({
      message: "Check-in successful.",
      attendance: record,
    });
  } catch (error) {
    console.error("Check-in error:", error);

    return res.status(500).json({
      message: "Failed to check in.",
    });
  }
});

// -------------------- UPDATE / CHECK OUT --------------------

router.put("/:id", async (req, res) => {
  try {
    const record = await Attendance.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        message: "Attendance record not found.",
      });
    }

    if (!canAccessAttendance(req.user, record)) {
      return res.status(403).json({
        message: "You are not allowed to update this attendance record.",
      });
    }

    const updateData = {};

    // Employee can only check out
    if (req.user.role === "Employee") {
      const allowedFields = ["checkOut"];

      const invalidFields = Object.keys(req.body).filter(
        (field) => !allowedFields.includes(field)
      );

      if (invalidFields.length > 0) {
        return res.status(403).json({
          message: "Employees can only update their check-out time.",
        });
      }

      if (req.body.checkOut !== undefined) {
        if (["On Leave", "Inactive"].includes(record.status)) {
          return res.status(400).json({
            message: "You cannot check out with your current attendance status.",
          });
        }

        if (
          !record.checkIn ||
          record.checkIn === "--" ||
          (record.checkOut && record.checkOut !== "--")
        ) {
          return res.status(400).json({
            message: "Check in first or check-out is already completed.",
          });
        }

        record.checkOut = getCurrentTime();

        await record.save();

        return res.status(200).json({
          message: "Check-out successful.",
          attendance: record,
        });
      }

      return res.status(400).json({
        message: "Check-out time is required.",
      });
    }

    // Admin and Manager can update attendance fields
    if (!["Admin", "Manager"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    const allowedFields = [
      "checkIn",
      "checkOut",
      "status",
    ];

    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        message: "Invalid attendance fields.",
      });
    }

    if (
      req.body.status &&
      !["Present", "Absent", "Late", "On Leave", "Inactive"].includes(
        req.body.status
      )
    ) {
      return res.status(400).json({
        message: "Invalid attendance status.",
      });
    }

    Object.assign(record, req.body);

    await record.save();

    return res.status(200).json({
      message: "Attendance updated successfully.",
      attendance: record,
    });
  } catch (error) {
    console.error("Update attendance error:", error);

    return res.status(500).json({
      message: "Failed to update attendance.",
    });
  }
});

// -------------------- DELETE ATTENDANCE --------------------

router.delete("/:id", async (req, res) => {
  try {
    if (req.user.role !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can delete attendance records.",
      });
    }

    const record = await Attendance.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        message: "Attendance record not found.",
      });
    }

    await Attendance.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Attendance record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete attendance error:", error);

    return res.status(500).json({
      message: "Failed to delete attendance record.",
    });
  }
});

export default router;
import express from "express";
import mongoose from "mongoose";

import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Leave from "../models/Leave.js";
import OrganizationSettings from "../models/OrganizationSettings.js";
import Notification from "../models/Notification.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const getToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

const getCurrentTime = () =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());

const getAttendanceSettings = async (companyId) => {
  const settings = await OrganizationSettings.findOne({
    company: companyId,
  });

  return {
    startTime:
      settings?.officeStartTime ||
      settings?.attendanceStartTime ||
      "09:00",

    gracePeriod: Number(
      settings?.gracePeriodMinutes ??
      settings?.gracePeriod ??
      10
    ),
  };
};

const isLate = async (companyId) => {
  const { startTime, gracePeriod } =
    await getAttendanceSettings(companyId);

  const indiaTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());

  const [startHour, startMinute] =
    startTime.split(":").map(Number);

  const [currentHour, currentMinute] =
    indiaTime.split(":").map(Number);

  const expectedMinutes =
    startHour * 60 + startMinute + gracePeriod;

  const currentMinutes =
    currentHour * 60 + currentMinute;

  return currentMinutes > expectedMinutes;
};

const getEmployeeForUser = async (user, companyId) => {
  return Employee.findOne({
    company: companyId,
    $or: [
      { user: user._id },
      { email: user.email },
    ],
  });
};

const getEmployeeUser = async (employee, companyId) => {
  if (employee.user) {
    const linkedUser = await User.findOne({
      _id: employee.user,
      company: companyId,
    });

    if (linkedUser) {
      return linkedUser;
    }
  }

  return User.findOne({
    email: employee.email,
    company: companyId,
    role: "Employee",
  });
};

const hasApprovedLeave = async (employee, date, companyId) => {
  const identityConditions = [
    { employee: employee._id },
  ];

  if (employee.user) {
    identityConditions.push({
      user: employee.user,
    });
  }

  return Leave.exists({
    company: companyId,
    status: "Approved",
    from: { $lte: date },
    to: { $gte: date },
    $or: identityConditions,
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

const getAttendanceFilter = (companyId, user) => {
  const filter = {
    company: companyId,
  };

  if (user.role === "Manager") {
    filter.department = user.department;
  }

  return filter;
};

// --------------------------------------------------
// GET ATTENDANCE
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const user = req.user;

    if (user.role === "Employee") {
      const employee = await getEmployeeForUser(
        user,
        companyId
      );

      if (!employee) {
        return res.status(404).json({
          message: "Employee record not found.",
        });
      }

      const records = await Attendance.find({
        company: companyId,
        $or: [
          { user: user._id },
          { employee: employee._id },
        ],
      }).sort({ date: -1 });

      return res.status(200).json(records);
    }

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    const records = await Attendance.find(
      getAttendanceFilter(companyId, user)
    ).sort({ date: -1 });

    return res.status(200).json(records);
  } catch (error) {
    console.error("Get attendance error:", error);

    return res.status(500).json({
      message: "Failed to fetch attendance.",
    });
  }
});

// --------------------------------------------------
// ATTENDANCE NOTIFICATION HELPER
// --------------------------------------------------

const sendAttendanceNotifications = async ({
  companyId,
  recipients,
  title,
  message,
  createdBy,
}) => {
  try {
    const uniqueIds = [
      ...new Set(
        recipients
          .filter(Boolean)
          .map((item) => item._id.toString())
      ),
    ];

    if (!uniqueIds.length) return;

    await Notification.insertMany(
      uniqueIds.map((userId) => ({
        company: companyId,
        user: userId,
        recipient: userId,
        title,
        message,
        type: "attendance",
        createdBy,
      }))
    );
  } catch (error) {
    console.error("Attendance notification error:", error);
  }
};

// Notify Admins and department Managers.
const notifyAttendanceManagers = async ({
  companyId,
  employeeName,
  department,
  action,
  createdBy,
}) => {
  try {
    const admins = await User.find({
      company: companyId,
      role: "Admin",
      isActive: true,
      $or: [
        { isCompanyOwner: true },
        { "permissions.manageAttendance": true },
      ],
      _id: { $ne: createdBy },
    }).select("_id");

    const escapedDepartment = String(department || "").replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const managers = department
      ? await User.find({
          company: companyId,
          role: "Manager",
          department: {
            $regex: `^${escapedDepartment}$`,
            $options: "i",
          },
          isActive: true,
          _id: { $ne: createdBy },
        }).select("_id")
      : [];

    await sendAttendanceNotifications({
      companyId,
      recipients: [...admins, ...managers],
      title: "Attendance Update",
      message: `${employeeName} ${action}.`,
      createdBy,
    });
  } catch (error) {
    console.error(
      "Find attendance notification recipients error:",
      error
    );
  }
};

// --------------------------------------------------
// CREATE / CHECK IN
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

    const today = getToday();

    let employee = null;
    let attendanceUserId;
    let employeeName;
    let department;
    let designation;

    // EMPLOYEE SELF CHECK-IN
    if (user.role === "Employee") {
      employee = await getEmployeeForUser(
        user,
        companyId
      );

      if (!employee) {
        return res.status(404).json({
          message:
            "Employee record not found. Please contact your Admin.",
        });
      }

      if (employee.employmentStatus !== "Active") {
        return res.status(400).json({
          message:
            "Inactive or On Leave employees cannot check in.",
        });
      }

      if (
        await hasApprovedLeave(employee, today, companyId)
      ) {
        return res.status(400).json({
          message: "Employee has approved leave for today.",
        });
      }

      attendanceUserId = user._id;

      employeeName =
        `${employee.firstName} ${employee.lastName || ""}`.trim();

      department = employee.department || "";
      designation = employee.designation || "";
    }

    // ADMIN / MANAGER
    else if (["Admin", "Manager"].includes(user.role)) {
      const { employeeId } = req.body || {};

      // Personal check-in
      if (!employeeId) {
        attendanceUserId = user._id;
        employeeName = user.name;
        department = user.department || "";
        designation = user.role;
      }

      // Check-in for employee
      else {
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
          return res.status(400).json({
            message: "Invalid Employee ID.",
          });
        }

        employee = await Employee.findOne({
          _id: employeeId,
          company: companyId,
        });

        if (!employee) {
          return res.status(404).json({
            message: "Employee not found.",
          });
        }

        if (employee.employmentStatus !== "Active") {
          return res.status(400).json({
            message:
              "Inactive or On Leave employees cannot check in.",
          });
        }

        if (
          user.role === "Manager" &&
          String(user.department || "").toLowerCase() !==
            String(employee.department || "").toLowerCase()
        ) {
          return res.status(403).json({
            message:
              "You can only manage employees in your department.",
          });
        }

        if (
          await hasApprovedLeave(employee, today, companyId)
        ) {
          return res.status(400).json({
            message:
              "Employee has approved leave for today.",
          });
        }

        const employeeUser = await getEmployeeUser(
          employee,
          companyId
        );

        if (!employeeUser) {
          return res.status(400).json({
            message:
              "This employee does not have a linked user account.",
          });
        }

        attendanceUserId = employeeUser._id;

        employeeName =
          `${employee.firstName} ${employee.lastName || ""}`.trim();

        department = employee.department || "";
        designation = employee.designation || "";
      }
    } else {
      return res.status(403).json({
        message: "Access denied.",
      });
    }

    // FIND EXISTING RECORD
    let record;

    if (employee) {
      record = await Attendance.findOne({
        company: companyId,
        employee: employee._id,
        date: today,
      });

      // Legacy fallback
      if (!record) {
        record = await Attendance.findOne({
          company: companyId,
          employeeName,
          date: today,
          user: attendanceUserId,
        });
      }
    } else {
      record = await Attendance.findOne({
        company: companyId,
        user: attendanceUserId,
        date: today,
      });
    }

    // UPDATE EXISTING RECORD
    if (record) {
      if (record.checkIn && record.checkIn !== "--") {
        return res.status(400).json({
          message: "You have already checked in today.",
        });
      }

      if (
        ["On Leave", "Inactive"].includes(record.status)
      ) {
        return res.status(400).json({
          message:
            "Check-in is not allowed for this attendance status.",
        });
      }

      record.employee = employee ? employee._id : null;
      record.employeeName = employeeName;
      record.user = attendanceUserId;
      record.department = department;
      record.role = designation;
      record.checkIn = getCurrentTime();
      record.checkOut = record.checkOut || "--";

      record.status = (await isLate(companyId))
        ? "Late"
        : "Present";

      await record.save();

      // Notify Admins and Managers for employee check-in.
      if (employee) {
        await notifyAttendanceManagers({
          companyId,
          employeeName,
          department,
          action: `checked in at ${record.checkIn}`,
          createdBy: user._id,
        });
      }

      return res.status(200).json({
        message: "Check-in successful.",
        attendance: record,
      });
    }

    // CREATE NEW RECORD
    const late = await isLate(companyId);

    record = await Attendance.create({
      company: companyId,
      employee: employee ? employee._id : null,
      employeeName,
      user: attendanceUserId,
      department,
      role: designation,
      date: today,
      checkIn: getCurrentTime(),
      checkOut: "--",
      status: late ? "Late" : "Present",
    });

    // Notify Admins and Managers for employee check-in.
    if (employee) {
      await notifyAttendanceManagers({
        companyId,
        employeeName,
        department,
        action: `checked in at ${record.checkIn}`,
        createdBy: user._id,
      });
    }

    return res.status(201).json({
      message: "Check-in successful.",
      attendance: record,
    });
  } catch (error) {
    console.error("Check-in error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "Attendance for today already exists. Please refresh and try again.",
      });
    }

    return res.status(500).json({
      message: "Failed to check in.",
    });
  }
});

// --------------------------------------------------
// UPDATE / CHECK OUT
// --------------------------------------------------

router.put("/:id", async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const user = req.user;

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid attendance record ID.",
      });
    }

    const record = await Attendance.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!record) {
      return res.status(404).json({
        message: "Attendance record not found.",
      });
    }

    if (!canAccessAttendance(user, record)) {
      return res.status(403).json({
        message:
          "You are not allowed to update this attendance record.",
      });
    }

    // EMPLOYEE CHECK OUT
    if (user.role === "Employee") {
      const invalidFields = Object.keys(req.body).filter(
        (field) => field !== "checkOut"
      );

      if (invalidFields.length > 0) {
        return res.status(403).json({
          message:
            "Employees can only update their check-out time.",
        });
      }

      if (req.body.checkOut === undefined) {
        return res.status(400).json({
          message: "Check-out time is required.",
        });
      }

      if (
        ["On Leave", "Inactive"].includes(record.status)
      ) {
        return res.status(400).json({
          message:
            "You cannot check out with your current attendance status.",
        });
      }

      if (
        !record.checkIn ||
        record.checkIn === "--" ||
        (record.checkOut && record.checkOut !== "--")
      ) {
        return res.status(400).json({
          message:
            "Check in first or check-out is already completed.",
        });
      }

      record.checkOut = getCurrentTime();

      await record.save();

      // Notify Admins and Managers for employee checkout.
      await notifyAttendanceManagers({
        companyId,
        employeeName: record.employeeName,
        department: record.department,
        action: `checked out at ${record.checkOut}`,
        createdBy: user._id,
      });

      return res.status(200).json({
        message: "Check-out successful.",
        attendance: record,
      });
    }

    // ADMIN / MANAGER UPDATE
    if (!["Admin", "Manager"].includes(user.role)) {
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
      ![
        "Present",
        "Absent",
        "Late",
        "On Leave",
        "Inactive",
        "Not Checked In",
      ].includes(req.body.status)
    ) {
      return res.status(400).json({
        message: "Invalid attendance status.",
      });
    }

    if (user.role === "Manager") {
      if (
        String(user.department || "").toLowerCase() !==
        String(record.department || "").toLowerCase()
      ) {
        return res.status(403).json({
          message:
            "You can only manage attendance in your department.",
        });
      }
    }

    // Personal Admin / Manager checkout
    const isOwnRecord =
      String(record.user) === String(user._id);

    if (isOwnRecord && req.body.checkOut !== undefined) {
      if (
        !record.checkIn ||
        record.checkIn === "--" ||
        (record.checkOut && record.checkOut !== "--")
      ) {
        return res.status(400).json({
          message:
            "Check in first or check-out is already completed.",
        });
      }

      if (
        ["On Leave", "Inactive"].includes(record.status)
      ) {
        return res.status(400).json({
          message:
            "You cannot check out with your current attendance status.",
        });
      }

      record.checkOut = getCurrentTime();

      await record.save();

      return res.status(200).json({
        message: "Check-out successful.",
        attendance: record,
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

// --------------------------------------------------
// DELETE ATTENDANCE
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const user = req.user;

    if (user.role !== "Admin") {
      return res.status(403).json({
        message:
          "Only Admin can delete attendance records.",
      });
    }

    if (
      !user.isCompanyOwner &&
      !user.permissions?.manageAttendance
    ) {
      return res.status(403).json({
        message:
          "You do not have permission to delete attendance records.",
      });
    }

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid attendance record ID.",
      });
    }

    const record = await Attendance.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!record) {
      return res.status(404).json({
        message: "Attendance record not found.",
      });
    }

    await record.deleteOne();

    return res.status(200).json({
      message:
        "Attendance record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete attendance error:", error);

    return res.status(500).json({
      message: "Failed to delete attendance record.",
    });
  }
});

export default router;
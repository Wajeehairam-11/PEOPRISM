import express from "express";
import mongoose from "mongoose";

import Leave from "../models/Leave.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const exactMatch = (value) => ({
  $regex: `^${escapeRegex(value)}$`,
  $options: "i",
});

const isCompanyOwner = (user) =>
  user.role === "Admin" && Boolean(user.isCompanyOwner);

const canManageLeaves = (user) =>
  isCompanyOwner(user) ||
  (user.role === "Admin" &&
    Boolean(user.permissions?.manageLeaves));

const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const calculateDays = (from, to) => {
  const start = Date.parse(`${from}T00:00:00.000Z`);
  const end = Date.parse(`${to}T00:00:00.000Z`);

  return Math.floor((end - start) / 86400000) + 1;
};

const getTodayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const getEmployeeForUser = async (user, companyId) =>
  Employee.findOne({
    company: companyId,
    $or: [
      { user: user._id },
      { email: user.email },
    ],
  });

// --------------------------------------------------
// NOTIFICATION HELPER
// --------------------------------------------------

const createLeaveNotifications = async ({
  companyId,
  recipients,
  title,
  message,
  type = "leave",
  createdBy,
}) => {
  try {
    const uniqueRecipients = [
      ...new Map(
        recipients
          .filter(Boolean)
          .map((recipient) => [
            recipient._id.toString(),
            recipient,
          ])
      ).values(),
    ];

    if (!uniqueRecipients.length) return;

    await Promise.all(
      uniqueRecipients.map((recipient) =>
        Notification.create({
          company: companyId,
          user: recipient._id,
          title,
          message,
          type,
          createdBy,
        })
      )
    );
  } catch (error) {
    console.error("Leave notification error:", error);
  }
};

// --------------------------------------------------
// GET - FETCH LEAVES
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
      if (!canManageLeaves(user)) {
        return res.status(403).json({
          message: "You do not have permission to view leave requests.",
        });
      }
    } else if (user.role === "Manager") {
      if (!user.department) {
        return res.status(200).json([]);
      }

      filter.department = exactMatch(user.department);
    } else if (user.role === "Employee") {
      filter.user = user._id;
    } else {
      return res.status(403).json({
        message: "You are not authorized to view leave requests.",
      });
    }

    const leaves = await Leave.find(filter).sort({
      createdAt: -1,
    });

    return res.status(200).json(leaves);
  } catch (error) {
    console.error("Fetch leaves error:", error);

    return res.status(500).json({
      message: "Unable to fetch leave requests.",
    });
  }
});

// --------------------------------------------------
// POST - EMPLOYEE SUBMITS LEAVE REQUEST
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

    if (user.role !== "Employee") {
      return res.status(403).json({
        message: "Only employees can submit leave requests.",
      });
    }

    const employee = await getEmployeeForUser(
      user,
      companyId
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee profile not found.",
      });
    }

    if (
      employee.user &&
      employee.user.toString() !== user._id.toString()
    ) {
      return res.status(403).json({
        message: "Employee profile is linked to another account.",
      });
    }

    if (employee.employmentStatus !== "Active") {
      return res.status(400).json({
        message: "Only active employees can submit leave requests.",
      });
    }

    const { leaveType, from, to, reason } = req.body;

    if (
      typeof leaveType !== "string" ||
      !leaveType.trim() ||
      leaveType.trim().length > 60 ||
      !isValidDate(from) ||
      !isValidDate(to) ||
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "Please provide valid leave details.",
      });
    }

    if (to < from) {
      return res.status(400).json({
        message: "End date cannot be before start date.",
      });
    }

    if (from < getTodayInIndia()) {
      return res.status(400).json({
        message: "Leave cannot be requested for past dates.",
      });
    }

    const numberOfDays = calculateDays(from, to);

    if (numberOfDays <= 0) {
      return res.status(400).json({
        message: "Invalid leave duration.",
      });
    }

    const overlappingLeave = await Leave.findOne({
      company: companyId,
      user: user._id,
      status: {
        $in: ["Pending", "Approved"],
      },
      from: {
        $lte: to,
      },
      to: {
        $gte: from,
      },
    });

    if (overlappingLeave) {
      return res.status(409).json({
        message:
          "You already have a pending or approved leave request for these dates.",
      });
    }

    const leave = await Leave.create({
      company: companyId,
      employee: employee._id,
      name: `${employee.firstName} ${employee.lastName || ""}`.trim(),
      department: employee.department,
      leaveType: leaveType.trim(),
      from,
      to,
      days: numberOfDays,
      reason: reason.trim(),
      status: "Pending",
      user: user._id,
    });

    // ----------------------------------------------
    // NOTIFY ADMINS AND DEPARTMENT MANAGERS
    // ----------------------------------------------

    const adminRecipients = await User.find({
      company: companyId,
      role: "Admin",
      isActive: true,
      $or: [
        { isCompanyOwner: true },
        { "permissions.manageLeaves": true },
      ],
      _id: {
        $ne: user._id,
      },
    }).select("_id");

    let managerRecipients = [];

    if (employee.department) {
      managerRecipients = await User.find({
        company: companyId,
        role: "Manager",
        isActive: true,
        department: exactMatch(employee.department),
        _id: {
          $ne: user._id,
        },
      }).select("_id");
    }

    await createLeaveNotifications({
      companyId,
      recipients: [
        ...adminRecipients,
        ...managerRecipients,
      ],
      title: "New Leave Request",
      message: `${leave.name} submitted a ${leave.leaveType} leave request for ${leave.days} day(s).`,
      type: "leave",
      createdBy: user._id,
    });

    return res.status(201).json(leave);
  } catch (error) {
    console.error("Create leave error:", error);

    return res.status(400).json({
      message: error.message || "Unable to submit leave request.",
    });
  }
});

// --------------------------------------------------
// PUT - ADMIN / MANAGER APPROVE OR REJECT
// --------------------------------------------------

router.put("/:id", async (req, res) => {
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
        message: "You cannot update leave request status.",
      });
    }

    if (
      user.role === "Admin" &&
      !canManageLeaves(user)
    ) {
      return res.status(403).json({
        message: "You do not have permission to manage leaves.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid leave request ID.",
      });
    }

    const { status } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Approved or Rejected.",
      });
    }

    const filter = {
      _id: req.params.id,
      company: companyId,
    };

    if (user.role === "Manager") {
      if (!user.department) {
        return res.status(403).json({
          message: "No department assigned to this manager.",
        });
      }

      filter.department = exactMatch(user.department);
    }

    const updatedLeave = await Leave.findOneAndUpdate(
      {
        ...filter,
        status: "Pending",
      },
      {
        $set: {
          status,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedLeave) {
      const existingLeave = await Leave.findOne(filter);

      if (!existingLeave) {
        return res.status(404).json({
          message: "Leave request not found or access denied.",
        });
      }

      return res.status(409).json({
        message: "This leave request has already been processed.",
      });
    }

    // ----------------------------------------------
    // NOTIFY EMPLOYEE ABOUT LEAVE STATUS
    // ----------------------------------------------

    let employeeRecipient = null;

    if (updatedLeave.user) {
      employeeRecipient = await User.findOne({
        _id: updatedLeave.user,
        company: companyId,
        role: "Employee",
        isActive: true,
      }).select("_id");
    }

    if (!employeeRecipient) {
      const employee = await Employee.findOne({
        _id: updatedLeave.employee,
        company: companyId,
      });

      if (employee?.email) {
        employeeRecipient = await User.findOne({
          email: employee.email.toLowerCase(),
          company: companyId,
          role: "Employee",
          isActive: true,
        }).select("_id");
      }
    }

    if (employeeRecipient) {
      await createLeaveNotifications({
        companyId,
        recipients: [employeeRecipient],
        title:
          status === "Approved"
            ? "Leave Request Approved"
            : "Leave Request Rejected",
        message:
          status === "Approved"
            ? `Your ${updatedLeave.leaveType} leave request from ${updatedLeave.from} to ${updatedLeave.to} has been approved.`
            : `Your ${updatedLeave.leaveType} leave request from ${updatedLeave.from} to ${updatedLeave.to} has been rejected.`,
        type: "leave",
        createdBy: user._id,
      });
    }

    return res.status(200).json(updatedLeave);
  } catch (error) {
    console.error("Update leave error:", error);

    return res.status(500).json({
      message: "Unable to update leave request.",
    });
  }
});

// --------------------------------------------------
// DELETE - EMPLOYEE CANCELS OWN PENDING REQUEST
// ADMIN CAN DELETE ANY COMPANY REQUEST
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid leave request ID.",
      });
    }

    const leave = await Leave.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!leave) {
      return res.status(404).json({
        message: "Leave request not found.",
      });
    }

    if (user.role === "Employee") {
      if (
        !leave.user ||
        leave.user.toString() !== user._id.toString()
      ) {
        return res.status(403).json({
          message: "You cannot delete another employee's request.",
        });
      }

      if (leave.status !== "Pending") {
        return res.status(400).json({
          message: "Only pending leave requests can be cancelled.",
        });
      }
    } else if (user.role === "Admin") {
      if (!canManageLeaves(user)) {
        return res.status(403).json({
          message: "You do not have permission to delete leave requests.",
        });
      }
    } else {
      return res.status(403).json({
        message: "Only employees or Admin can delete leave requests.",
      });
    }

    await leave.deleteOne();

    return res.status(200).json({
      message: "Leave request deleted successfully.",
    });
  } catch (error) {
    console.error("Delete leave error:", error);

    return res.status(500).json({
      message: "Unable to delete leave request.",
    });
  }
});

export default router;
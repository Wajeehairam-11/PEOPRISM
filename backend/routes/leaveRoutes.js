import express from "express";
import mongoose from "mongoose";

import Leave from "../models/Leave.js";
import Employee from "../models/Employee.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// HELPERS

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const exactMatch = (value) => ({
  $regex: `^${escapeRegex(value)}$`,
  $options: "i",
});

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

// Current date according to Indian Standard Time
const getTodayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

// GET - Fetch leave requests according to role

router.get("/", async (req, res) => {
  try {
    const user = req.user;
    let filter = {};

    if (user.role === "Admin") {
      filter = {};
    } else if (user.role === "Manager") {
      if (!user.department) {
        return res.status(200).json([]);
      }

      filter = {
        department: exactMatch(user.department),
      };
    } else if (user.role === "Employee") {
      filter = {
        user: user._id,
      };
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

// POST - Employee submits a leave request

router.post("/", async (req, res) => {
  try {
    const user = req.user;

    if (user.role !== "Employee") {
      return res.status(403).json({
        message: "Only employees can submit leave requests.",
      });
    }

    const employee = await Employee.findOne({
      email: user.email,
    });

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

    // Validate request details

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

    // Validate date range

    if (to < from) {
      return res.status(400).json({
        message: "End date cannot be before start date.",
      });
    }

    // Prevent past-date leave requests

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

    // Prevent overlapping pending or approved requests

    const overlappingLeave = await Leave.findOne({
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

    // Create leave request

    const leave = await Leave.create({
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

    return res.status(201).json(leave);
  } catch (error) {
    console.error("Create leave error:", error);

    return res.status(400).json({
      message: error.message || "Unable to submit leave request.",
    });
  }
});

// PUT - Admin/Manager approve or reject

router.put("/:id", async (req, res) => {
  try {
    const user = req.user;

    if (!["Admin", "Manager"].includes(user.role)) {
      return res.status(403).json({
        message: "You cannot update leave request status.",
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

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({
        message: "Leave request not found.",
      });
    }

    // Manager can manage only assigned department requests

    if (user.role === "Manager") {
      if (
        !user.department ||
        !leave.department ||
        leave.department.toLowerCase() !==
          user.department.toLowerCase()
      ) {
        return res.status(403).json({
          message:
            "You can manage only your department's leave requests.",
        });
      }
    }

    // Process only Pending requests

    const updatedLeave = await Leave.findOneAndUpdate(
      {
        _id: req.params.id,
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
      return res.status(409).json({
        message:
          "This leave request has already been processed.",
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

// DELETE - Employee cancels own pending request; Admin deletes any

router.delete("/:id", async (req, res) => {
  try {
    const user = req.user;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid leave request ID.",
      });
    }

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({
        message: "Leave request not found.",
      });
    }

    if (user.role === "Employee") {
      // Employee can cancel only own request

      if (
        !leave.user ||
        leave.user.toString() !== user._id.toString()
      ) {
        return res.status(403).json({
          message: "You cannot delete another employee's request.",
        });
      }

      // Only Pending requests can be cancelled

      if (leave.status !== "Pending") {
        return res.status(400).json({
          message: "Only pending leave requests can be cancelled.",
        });
      }
    } else if (user.role !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can delete other leave requests.",
      });
    }

    await Leave.findByIdAndDelete(req.params.id);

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
import express from "express";
import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const getNotificationFilter = (req) => ({
  company: getCompanyId(req),

  $or: [
    { user: req.user._id },
    { recipient: req.user._id },
  ],
});

// --------------------------------------------------
// GET ALL NOTIFICATIONS
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const notifications = await Notification.find(
      getNotificationFilter(req)
    )
      .sort({
        createdAt: -1,
      })
      .lean();

    return res.status(200).json(notifications);
  } catch (error) {
    console.error("Fetch notifications error:", error);

    return res.status(500).json({
      message: "Unable to fetch notifications.",
    });
  }
});

// --------------------------------------------------
// GET UNREAD NOTIFICATION COUNT
// --------------------------------------------------

router.get("/unread-count", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const unreadCount = await Notification.countDocuments({
      ...getNotificationFilter(req),
      isRead: false,
    });

    return res.status(200).json({
      unreadCount,
    });
  } catch (error) {
    console.error(
      "Unread notification count error:",
      error
    );

    return res.status(500).json({
      message: "Unable to fetch unread notification count.",
    });
  }
});

// --------------------------------------------------
// MARK ALL NOTIFICATIONS AS READ
// --------------------------------------------------

router.put("/mark-all-read", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const result = await Notification.updateMany(
      {
        ...getNotificationFilter(req),
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      message: "All notifications marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error(
      "Mark all notifications read error:",
      error
    );

    return res.status(500).json({
      message: "Unable to update notifications.",
    });
  }
});

// --------------------------------------------------
// MARK SINGLE NOTIFICATION AS READ
// --------------------------------------------------

router.put("/:id/read", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid notification ID.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        ...getNotificationFilter(req),
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark notification read error:", error);

    return res.status(500).json({
      message: "Unable to update notification.",
    });
  }
});

// --------------------------------------------------
// DELETE SINGLE NOTIFICATION
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid notification ID.",
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      ...getNotificationFilter(req),
    });

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      message: "Unable to delete notification.",
    });
  }
});

// --------------------------------------------------
// DELETE ALL NOTIFICATIONS FOR CURRENT USER
// --------------------------------------------------

router.delete("/", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const result = await Notification.deleteMany(
      getNotificationFilter(req)
    );

    return res.status(200).json({
      message: "All notifications deleted successfully.",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Delete all notifications error:", error);

    return res.status(500).json({
      message: "Unable to delete notifications.",
    });
  }
});

export default router;

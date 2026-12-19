import express from "express";
import mongoose from "mongoose";

import Announcement from "../models/Announcement.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const isCompanyOwner = (user) =>
  user.role === "Admin" && Boolean(user.isCompanyOwner);

const canManageAnnouncements = (user) =>
  isCompanyOwner(user) ||
  (
    user.role === "Admin" &&
    Boolean(user.permissions?.manageAnnouncements)
  );

const validAudiences = [
  "All",
  "Employees",
  "Managers",
];

const validStatuses = [
  "Published",
  "Draft",
  "Archived",
];

const parseDate = (value) => {
  if (!value) return null;

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? null
    : parsed;
};

const getAudienceFilter = (audience, companyId, excludedUserId) => {
  const filter = {
    company: companyId,
    _id: { $ne: excludedUserId },
    isActive: true,
  };

  if (audience === "Employees") {
    filter.role = "Employee";
  } else if (audience === "Managers") {
    filter.role = "Manager";
  }

  return filter;
};

// --------------------------------------------------
// GET ANNOUNCEMENTS
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const user = req.user;

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const filter = {
      company: companyId,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } },
      ],
    };

    // Only authorized Admins can view drafts and archived records.
    if (!canManageAnnouncements(user)) {
      filter.status = "Published";

      if (user.role === "Employee") {
        filter.targetAudience = {
          $in: ["All", "Employees"],
        };
      } else if (user.role === "Manager") {
        filter.targetAudience = {
          $in: ["All", "Managers"],
        };
      }
    }

    const announcements = await Announcement.find(filter)
      .populate("createdBy", "name email")
      .sort({ publishedAt: -1, createdAt: -1 });

    return res.status(200).json(announcements);
  } catch (error) {
    console.error("Fetch announcements error:", error);

    return res.status(500).json({
      message: "Unable to fetch announcements.",
    });
  }
});

// --------------------------------------------------
// CREATE ANNOUNCEMENT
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

    if (!canManageAnnouncements(user)) {
      return res.status(403).json({
        message:
          "You do not have permission to publish announcements.",
      });
    }

    const {
      subject,
      title,
      details,
      message,
      date,
      targetAudience,
      status,
      expiresAt,
    } = req.body;

    const announcementSubject =
      typeof subject === "string"
        ? subject.trim()
        : typeof title === "string"
          ? title.trim()
          : "";

    const announcementDetails =
      typeof details === "string"
        ? details.trim()
        : typeof message === "string"
          ? message.trim()
          : "";

    if (
      !announcementSubject ||
      !announcementDetails
    ) {
      return res.status(400).json({
        message:
          "Subject and announcement details are required.",
      });
    }

    if (
      announcementSubject.length > 150 ||
      announcementDetails.length > 5000
    ) {
      return res.status(400).json({
        message:
          "Announcement exceeds the allowed character limit.",
      });
    }

    const audience = targetAudience || "All";
    const announcementStatus = status || "Published";

    if (!validAudiences.includes(audience)) {
      return res.status(400).json({
        message: "Invalid announcement target audience.",
      });
    }

    if (!validStatuses.includes(announcementStatus)) {
      return res.status(400).json({
        message: "Invalid announcement status.",
      });
    }

    const announcementDate = date
      ? parseDate(date)
      : new Date();

    if (!announcementDate) {
      return res.status(400).json({
        message: "Please provide a valid announcement date.",
      });
    }

    let expiryDate = null;

    if (expiresAt) {
      expiryDate = parseDate(expiresAt);

      if (!expiryDate) {
        return res.status(400).json({
          message: "Please provide a valid expiry date.",
        });
      }

      if (expiryDate <= announcementDate) {
        return res.status(400).json({
          message:
            "Expiry date must be later than announcement date.",
        });
      }
    }

    const announcement = await Announcement.create({
      company: companyId,

      subject: announcementSubject,
      title: announcementSubject,

      message: announcementDetails,
      details: announcementDetails,

      createdBy: user._id,
      createdByName: user.name,

      targetAudience: audience,
      status: announcementStatus,

      date: announcementDate,
      publishedAt:
        announcementStatus === "Published"
          ? new Date()
          : null,

      expiresAt: expiryDate,
    });

    // Notify only when the announcement is published.
    if (announcementStatus === "Published") {
      const companyUsers = await User.find(
        getAudienceFilter(
          audience,
          companyId,
          user._id
        )
      ).select("_id");

      if (companyUsers.length > 0) {
        const notifications = companyUsers.map(
          (companyUser) => ({
            company: companyId,
            user: companyUser._id,
            title: "New Company Announcement",
            message: announcementSubject,
            type: "announcement",
            relatedId: announcement._id,
            isRead: false,
          })
        );

        await Notification.insertMany(notifications);
      }
    }

    const populatedAnnouncement =
      await Announcement.findById(announcement._id)
        .populate("createdBy", "name email");

    return res.status(201).json({
      message:
        announcementStatus === "Draft"
          ? "Announcement saved as draft."
          : "Announcement published successfully.",
      announcement: populatedAnnouncement,
    });
  } catch (error) {
    console.error("Create announcement error:", error);

    return res.status(500).json({
      message: "Unable to publish announcement.",
    });
  }
});

// --------------------------------------------------
// UPDATE ANNOUNCEMENT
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

    if (!canManageAnnouncements(user)) {
      return res.status(403).json({
        message:
          "You do not have permission to edit announcements.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid announcement ID.",
      });
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!announcement) {
      return res.status(404).json({
        message: "Announcement not found.",
      });
    }

    const {
      subject,
      title,
      details,
      message,
      date,
      targetAudience,
      status,
      expiresAt,
    } = req.body;

    const newSubject = subject ?? title;
    const newDetails = details ?? message;

    if (newSubject !== undefined) {
      if (
        typeof newSubject !== "string" ||
        !newSubject.trim() ||
        newSubject.trim().length > 150
      ) {
        return res.status(400).json({
          message:
            "Please provide a valid announcement subject.",
        });
      }

      announcement.subject = newSubject.trim();
      announcement.title = newSubject.trim();
    }

    if (newDetails !== undefined) {
      if (
        typeof newDetails !== "string" ||
        !newDetails.trim() ||
        newDetails.trim().length > 5000
      ) {
        return res.status(400).json({
          message:
            "Please provide valid announcement details.",
        });
      }

      announcement.message = newDetails.trim();
      announcement.details = newDetails.trim();
    }

    if (date !== undefined) {
      const parsedDate = parseDate(date);

      if (!parsedDate) {
        return res.status(400).json({
          message: "Please provide a valid announcement date.",
        });
      }

      announcement.date = parsedDate;
    }

    if (targetAudience !== undefined) {
      if (!validAudiences.includes(targetAudience)) {
        return res.status(400).json({
          message: "Invalid announcement target audience.",
        });
      }

      announcement.targetAudience = targetAudience;
    }

    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid announcement status.",
        });
      }

      announcement.status = status;

      if (status === "Published" && !announcement.publishedAt) {
        announcement.publishedAt = new Date();
      }
    }

    if (expiresAt !== undefined) {
      if (expiresAt === null || expiresAt === "") {
        announcement.expiresAt = null;
      } else {
        const parsedExpiry = parseDate(expiresAt);

        if (!parsedExpiry) {
          return res.status(400).json({
            message: "Please provide a valid expiry date.",
          });
        }

        announcement.expiresAt = parsedExpiry;
      }
    }

    if (
      announcement.expiresAt &&
      announcement.expiresAt <= announcement.date
    ) {
      return res.status(400).json({
        message:
          "Expiry date must be later than announcement date.",
      });
    }

    await announcement.save();

    // Notify users if the announcement is newly published.
    if (announcement.status === "Published") {
      const companyUsers = await User.find(
        getAudienceFilter(
          announcement.targetAudience,
          companyId,
          user._id
        )
      ).select("_id");

      if (companyUsers.length > 0) {
        const existingNotifications =
          await Notification.find({
            company: companyId,
            relatedId: announcement._id,
            type: "announcement",
          }).select("user");

        const alreadyNotified = new Set(
          existingNotifications.map((item) =>
            item.user.toString()
          )
        );

        const newNotifications = companyUsers
          .filter(
            (companyUser) =>
              !alreadyNotified.has(
                companyUser._id.toString()
              )
          )
          .map((companyUser) => ({
            company: companyId,
            user: companyUser._id,
            title: "New Company Announcement",
            message: announcement.subject,
            type: "announcement",
            relatedId: announcement._id,
            isRead: false,
          }));

        if (newNotifications.length > 0) {
          await Notification.insertMany(newNotifications);
        }
      }
    }

    const updatedAnnouncement =
      await Announcement.findById(announcement._id)
        .populate("createdBy", "name email");

    return res.status(200).json({
      message: "Announcement updated successfully.",
      announcement: updatedAnnouncement,
    });
  } catch (error) {
    console.error("Update announcement error:", error);

    return res.status(500).json({
      message: "Unable to update announcement.",
    });
  }
});

// --------------------------------------------------
// DELETE ANNOUNCEMENT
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

    if (!canManageAnnouncements(user)) {
      return res.status(403).json({
        message:
          "You do not have permission to delete announcements.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid announcement ID.",
      });
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      company: companyId,
    });

    if (!announcement) {
      return res.status(404).json({
        message: "Announcement not found.",
      });
    }

    await announcement.deleteOne();

    // Delete only notifications linked to this announcement.
    await Notification.deleteMany({
      company: companyId,
      relatedId: announcement._id,
      type: "announcement",
    });

    return res.status(200).json({
      message: "Announcement deleted successfully.",
    });
  } catch (error) {
    console.error("Delete announcement error:", error);

    return res.status(500).json({
      message: "Unable to delete announcement.",
    });
  }
});

export default router;

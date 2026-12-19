import express from "express";

import OrganizationSettings from "../models/OrganizationSettings.js";
import User from "../models/User.js";
import Employee from "../models/Employee.js";
import Company from "../models/Company.js";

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

const canManageSettings = (user) =>
  isCompanyOwner(user) ||
  (user.role === "Admin" &&
    Boolean(user.permissions?.manageSettings));

const canManageFeedbackSettings = (user) =>
  isCompanyOwner(user) ||
  (user.role === "Admin" &&
    Boolean(user.permissions?.manageSettings));

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// --------------------------------------------------
// GET ATTENDANCE SETTINGS
// --------------------------------------------------

router.get("/attendance", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const settings = await OrganizationSettings.findOneAndUpdate(
      { company: companyId },
      {
        $setOnInsert: {
          company: companyId,
          officeStartTime: "09:00",
          gracePeriodMinutes: 10,
          updatedBy: req.userId,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json(settings);
  } catch (error) {
    console.error("Fetch attendance settings error:", error);

    return res.status(500).json({
      message: "Unable to fetch attendance settings.",
    });
  }
});

// --------------------------------------------------
// UPDATE ATTENDANCE SETTINGS
// --------------------------------------------------

router.put("/attendance", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (
      user.role !== "Admin" ||
      !canManageSettings(user)
    ) {
      return res.status(403).json({
        message:
          "You do not have permission to update attendance settings.",
      });
    }

    const {
      officeStartTime,
      gracePeriodMinutes,
    } = req.body;

    if (
      typeof officeStartTime !== "string" ||
      !/^([01]\d|2[0-3]):([0-5]\d)$/.test(officeStartTime)
    ) {
      return res.status(400).json({
        message: "Please provide a valid office start time.",
      });
    }

    const gracePeriod = Number(gracePeriodMinutes);

    if (
      gracePeriodMinutes === undefined ||
      gracePeriodMinutes === null ||
      gracePeriodMinutes === "" ||
      !Number.isInteger(gracePeriod) ||
      gracePeriod < 0 ||
      gracePeriod > 180
    ) {
      return res.status(400).json({
        message:
          "Grace period must be between 0 and 180 minutes.",
      });
    }

    const settings = await OrganizationSettings.findOneAndUpdate(
      { company: companyId },
      {
        $set: {
          officeStartTime,
          gracePeriodMinutes: gracePeriod,
          updatedBy: req.userId,
        },
        $setOnInsert: {
          company: companyId,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      message: "Attendance settings updated successfully.",
      settings,
    });
  } catch (error) {
    console.error("Update attendance settings error:", error);

    return res.status(500).json({
      message: "Unable to update attendance settings.",
    });
  }
});

// --------------------------------------------------
// GET FEEDBACK EMAIL SETTINGS
// --------------------------------------------------

router.get("/feedback-email", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const settings = await OrganizationSettings.findOne({
      company: companyId,
    }).select("feedbackEmail");

    const company = await Company.findById(companyId)
      .select("feedbackEmail companyEmail");

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    return res.status(200).json({
      feedbackEmail:
        settings?.feedbackEmail ||
        company.feedbackEmail ||
        "",
    });
  } catch (error) {
    console.error("Fetch feedback email settings error:", error);

    return res.status(500).json({
      message: "Unable to fetch feedback email settings.",
    });
  }
});

// --------------------------------------------------
// UPDATE FEEDBACK EMAIL SETTINGS
// --------------------------------------------------

router.put("/feedback-email", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (
      user.role !== "Admin" ||
      !canManageFeedbackSettings(user)
    ) {
      return res.status(403).json({
        message:
          "You do not have permission to update feedback settings.",
      });
    }

    const { feedbackEmail } = req.body;

    if (
      typeof feedbackEmail !== "string" ||
      (
        feedbackEmail.trim() &&
        !isValidEmail(feedbackEmail.trim())
      )
    ) {
      return res.status(400).json({
        message: "Please provide a valid feedback email address.",
      });
    }

    const normalizedEmail = feedbackEmail.trim().toLowerCase();

    const settings = await OrganizationSettings.findOneAndUpdate(
      { company: companyId },
      {
        $set: {
          feedbackEmail: normalizedEmail,
          updatedBy: req.userId,
        },
        $setOnInsert: {
          company: companyId,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      message: normalizedEmail
        ? "Feedback email updated successfully."
        : "Feedback email removed successfully.",
      feedbackEmail: settings.feedbackEmail,
    });
  } catch (error) {
    console.error("Update feedback email error:", error);

    return res.status(500).json({
      message: "Unable to update feedback email.",
    });
  }
});

// --------------------------------------------------
// GET NOTIFICATION PREFERENCES
// --------------------------------------------------

router.get("/notifications", async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .select("notificationPreferences");

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    const preferences = {
      email: user.notificationPreferences?.email ?? true,
      attendance: user.notificationPreferences?.attendance ?? true,
      leaves: user.notificationPreferences?.leaves ?? true,
      performance: user.notificationPreferences?.performance ?? false,
    };

    return res.status(200).json({
      preferences,
    });
  } catch (error) {
    console.error("Fetch notification preferences error:", error);

    return res.status(500).json({
      message: "Unable to fetch notification preferences.",
    });
  }
});

// --------------------------------------------------
// UPDATE NOTIFICATION PREFERENCES
// --------------------------------------------------

router.put("/notifications", async (req, res) => {
  try {
    const { email, attendance, leaves, performance } = req.body;

    const preferences = {
      email,
      attendance,
      leaves,
      performance,
    };

    for (const [key, value] of Object.entries(preferences)) {
      if (typeof value !== "boolean") {
        return res.status(400).json({
          message: `Invalid notification preference: ${key}.`,
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      {
        $set: {
          notificationPreferences: preferences,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("notificationPreferences");

    if (!updatedUser) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    return res.status(200).json({
      message: "Notification preferences saved successfully.",
      preferences: updatedUser.notificationPreferences,
    });
  } catch (error) {
    console.error("Update notification preferences error:", error);

    return res.status(500).json({
      message: "Unable to update notification preferences.",
    });
  }
});

// --------------------------------------------------
// UPDATE PERSONAL PROFILE
// Employee / Manager / Admin can update own details
// --------------------------------------------------

router.put("/profile", async (req, res) => {
  try {
    const user = req.user;

    const { name, phone } = req.body;

    if (
      name !== undefined &&
      (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 100
      )
    ) {
      return res.status(400).json({
        message: "Please provide a valid name.",
      });
    }

    if (
      phone !== undefined &&
      (
        typeof phone !== "string" ||
        phone.trim().length > 20
      )
    ) {
      return res.status(400).json({
        message: "Please provide a valid phone number.",
      });
    }

    const updateData = {};

    if (name !== undefined) {
      updateData.name = name.trim();
    }

    if (phone !== undefined) {
      updateData.phone = phone.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No profile details provided.",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      {
        $set: updateData,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    // Keep linked Employee profile synchronized.
    const linkedEmployee = await Employee.findOne({
      user: updatedUser._id,
      company: getCompanyId(req),
    });

    if (linkedEmployee) {
      if (name !== undefined) {
        const nameParts = updatedUser.name.trim().split(/\s+/);

        linkedEmployee.firstName = nameParts.shift() || "";
        linkedEmployee.lastName = nameParts.join(" ");
      }

      if (phone !== undefined) {
        linkedEmployee.phone = updatedUser.phone;
      }

      await linkedEmployee.save();
    }

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      message: "Unable to update profile.",
    });
  }
});

export default router;

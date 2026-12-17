import express from "express";
import OrganizationSettings from "../models/OrganizationSettings.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Get organization attendance settings
router.get("/attendance", async (req, res) => {
  try {
    let settings = await OrganizationSettings.findOne();

    if (!settings) {
      settings = await OrganizationSettings.create({
        officeStartTime: "09:00",
        gracePeriodMinutes: 10,
      });
    }

    return res.status(200).json(settings);
  } catch (error) {
    console.error("Fetch attendance settings error:", error);

    return res.status(500).json({
      message: "Unable to fetch attendance settings.",
    });
  }
});

// Update attendance settings - Admin only
router.put("/attendance", async (req, res) => {
  try {
    if (req.userRole !== "Admin") {
      return res.status(403).json({
        message: "Only Admin can update attendance settings.",
      });
    }

    const { officeStartTime, gracePeriodMinutes } = req.body;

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
        message: "Grace period must be between 0 and 180 minutes.",
      });
    }

    let settings = await OrganizationSettings.findOne();

    if (!settings) {
      settings = new OrganizationSettings();
    }

    settings.officeStartTime = officeStartTime;
    settings.gracePeriodMinutes = gracePeriod;
    settings.updatedBy = req.userId;

    await settings.save();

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

export default router;
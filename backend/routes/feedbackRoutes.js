import express from "express";

import Feedback from "../models/Feedback.js";
import User from "../models/User.js";
import Company from "../models/Company.js";
import OrganizationSettings from "../models/OrganizationSettings.js";

import authMiddleware from "../middleware/authMiddleware.js";
import sendFeedbackEmail from "../config/mailer.js";

const router = express.Router();

router.use(authMiddleware);

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

// --------------------------------------------------
// SUBMIT FEEDBACK
// --------------------------------------------------

router.post("/", async (req, res) => {
  try {
    const { subject, category, message } = req.body;

    if (
      typeof subject !== "string" ||
      typeof category !== "string" ||
      typeof message !== "string"
    ) {
      return res.status(400).json({
        message: "Please provide valid feedback details.",
      });
    }

    const cleanSubject = subject.trim();
    const cleanCategory = category.trim();
    const cleanMessage = message.trim();

    if (!cleanSubject || !cleanCategory || !cleanMessage) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
      });
    }

    if (
      cleanSubject.length > 120 ||
      cleanCategory.length > 60 ||
      cleanMessage.length > 2000
    ) {
      return res.status(400).json({
        message: "Feedback exceeds the allowed character limit.",
      });
    }

    if (cleanMessage.length < 10) {
      return res.status(400).json({
        message:
          "Feedback message must contain at least 10 characters.",
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const company = await Company.findById(companyId);

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    // Save feedback first.
    const newFeedback = await Feedback.create({
      company: companyId,
      user: user._id,
      name: user.name,
      email: user.email,
      subject: cleanSubject,
      category: cleanCategory,
      message: cleanMessage,
    });

    let emailSent = false;

    try {
      const organizationSettings =
        await OrganizationSettings.findOne({
          company: companyId,
        });

      const configuredRecipient =
        organizationSettings?.feedbackEmail?.trim() ||
        company.feedbackEmail?.trim() ||
        process.env.FEEDBACK_EMAIL?.trim();

      if (!configuredRecipient) {
        throw new Error(
          "No feedback notification recipient is configured."
        );
      }

      await sendFeedbackEmail({
        name: user.name,
        email: user.email,
        subject: cleanSubject,
        category: cleanCategory,
        message: cleanMessage,
        recipient: configuredRecipient,
        companyName: company.companyName,
      });

      emailSent = true;

      console.log(
        `Feedback notification sent for company ${companyId}.`
      );
    } catch (emailError) {
      console.error(
        "Feedback email failed:",
        emailError.message
      );
    }

    return res.status(201).json({
      message: emailSent
        ? "Feedback submitted successfully."
        : "Feedback saved successfully. Email notification could not be sent.",
      feedback: newFeedback,
      emailSent,
    });
  } catch (error) {
    console.error("Feedback submission error:", error);

    return res.status(500).json({
      message: "Unable to submit feedback. Please try again.",
    });
  }
});

export default router;
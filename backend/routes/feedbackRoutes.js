import express from "express";

import Feedback from "../models/Feedback.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";
import sendFeedbackEmail from "../config/mailer.js";

const router = express.Router();

router.use(authMiddleware);

// SUBMIT FEEDBACK
router.post("/", async (req, res) => {
  try {
    const { subject, category, message } = req.body;

    // Validate input types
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

    // Required fields
    if (!cleanSubject || !cleanCategory || !cleanMessage) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
      });
    }

    // Character limits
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
        message: "Feedback message must contain at least 10 characters.",
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    // Save feedback in MongoDB first
    const newFeedback = await Feedback.create({
      user: user._id,
      name: user.name,
      email: user.email,
      subject: cleanSubject,
      category: cleanCategory,
      message: cleanMessage,
    });

    // Send email notification separately
    let emailSent = false;

    try {
      await sendFeedbackEmail({
        name: user.name,
        email: user.email,
        subject: cleanSubject,
        category: cleanCategory,
        message: cleanMessage,
      });

      emailSent = true;

      console.log("Feedback notification email sent successfully.");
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
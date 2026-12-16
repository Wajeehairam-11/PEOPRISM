import express from "express";
import Performance from "../models/Performance.js";

const router = express.Router();

// GET all performance records
router.get("/", async (req, res) => {
  try {
    const records = await Performance.find().sort({ createdAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD performance record
router.post("/", async (req, res) => {
  try {
    const { employeeName, role, department, rating, goals, completed, feedback } = req.body;

    if (completed > goals) {
      return res.status(400).json({
        message: "Completed goals cannot exceed total goals.",
      });
    }

    const record = await Performance.create({
      employeeName,
      role,
      department,
      rating,
      goals,
      completed,
      feedback,
    });

    res.status(201).json(record);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE performance record
router.put("/:id", async (req, res) => {
  try {
    if (
      req.body.completed !== undefined &&
      req.body.goals !== undefined &&
      req.body.completed > req.body.goals
    ) {
      return res.status(400).json({
        message: "Completed goals cannot exceed total goals.",
      });
    }

    const record = await Performance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!record) {
      return res.status(404).json({ message: "Performance record not found." });
    }

    res.status(200).json(record);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE performance record
router.delete("/:id", async (req, res) => {
  try {
    const record = await Performance.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Performance record not found." });
    }

    res.status(200).json({ message: "Performance record deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
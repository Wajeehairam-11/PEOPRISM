import express from "express";
import mongoose from "mongoose";

import Company from "../models/Company.js";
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
  user.role === "Admin" &&
  Boolean(user.isCompanyOwner);

const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

// --------------------------------------------------
// GET COMPANY DETAILS
// All company members can view their company.
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!isValidObjectId(companyId)) {
      return res.status(400).json({
        message: "Invalid company information.",
      });
    }

    const company = await Company.findById(companyId)
      .select(
        "companyName companyEmail companyPhone companyAddress feedbackEmail companyCode maxAdmins status subscriptionPlan owner createdAt"
      )
      .lean();

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    const adminCount = await User.countDocuments({
      company: companyId,
      role: "Admin",
    });

    return res.status(200).json({
      company: {
        ...company,
        adminCount,
      },
    });
  } catch (error) {
    console.error("Get company error:", error);

    return res.status(500).json({
      message: "Unable to fetch company details.",
    });
  }
});

// --------------------------------------------------
// UPDATE COMPANY PROFILE
// Company Owner only.
// --------------------------------------------------

router.put("/", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!isCompanyOwner(user)) {
      return res.status(403).json({
        message:
          "Only the Company Owner can update company details.",
      });
    }

    const allowedFields = [
      "companyName",
      "companyPhone",
      "companyAddress",
    ];

    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        message: "You cannot update these company fields.",
        invalidFields,
      });
    }

    const updateData = {};

    if (req.body.companyName !== undefined) {
      if (
        typeof req.body.companyName !== "string" ||
        req.body.companyName.trim().length < 2 ||
        req.body.companyName.trim().length > 150
      ) {
        return res.status(400).json({
          message: "Company name must contain 2–150 characters.",
        });
      }

      updateData.companyName = req.body.companyName.trim();
    }

    if (req.body.companyPhone !== undefined) {
      if (
        typeof req.body.companyPhone !== "string" ||
        req.body.companyPhone.trim().length > 20
      ) {
        return res.status(400).json({
          message: "Please provide a valid company phone number.",
        });
      }

      updateData.companyPhone = req.body.companyPhone.trim();
    }

    if (req.body.companyAddress !== undefined) {
      if (
        typeof req.body.companyAddress !== "string" ||
        req.body.companyAddress.trim().length > 500
      ) {
        return res.status(400).json({
          message: "Company address cannot exceed 500 characters.",
        });
      }

      updateData.companyAddress = req.body.companyAddress.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No company details provided for update.",
      });
    }

    const company = await Company.findOneAndUpdate(
      {
        _id: companyId,
        owner: user._id,
      },
      {
        $set: updateData,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!company) {
      return res.status(404).json({
        message:
          "Company not found or ownership could not be verified.",
      });
    }

    return res.status(200).json({
      message: "Company details updated successfully.",
      company,
    });
  } catch (error) {
    console.error("Update company error:", error);

    return res.status(500).json({
      message:
        error.message || "Unable to update company details.",
    });
  }
});

// --------------------------------------------------
// GET ADMIN LIMIT
// Company Owner only.
// --------------------------------------------------

router.get("/admin-limit", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!isCompanyOwner(user)) {
      return res.status(403).json({
        message:
          "Only the Company Owner can manage Admin limits.",
      });
    }

    const company = await Company.findOne({
      _id: companyId,
      owner: user._id,
    }).select("maxAdmins");

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    const adminCount = await User.countDocuments({
      company: companyId,
      role: "Admin",
    });

    return res.status(200).json({
      maxAdmins: company.maxAdmins,
      adminCount,
      availableSlots: Math.max(
        0,
        company.maxAdmins - adminCount
      ),
    });
  } catch (error) {
    console.error("Get Admin limit error:", error);

    return res.status(500).json({
      message: "Unable to fetch Admin limit.",
    });
  }
});

// --------------------------------------------------
// UPDATE ADMIN LIMIT
// Company Owner only.
// --------------------------------------------------

router.put("/admin-limit", async (req, res) => {
  try {
    const user = req.user;
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    if (!isCompanyOwner(user)) {
      return res.status(403).json({
        message:
          "Only the Company Owner can change the Admin limit.",
      });
    }

    const maxAdmins = req.body.maxAdmins;

    if (
      maxAdmins === undefined ||
      maxAdmins === null ||
      maxAdmins === "" ||
      !Number.isInteger(Number(maxAdmins)) ||
      Number(maxAdmins) < 1 ||
      Number(maxAdmins) > 100
    ) {
      return res.status(400).json({
        message:
          "Admin limit must be a whole number between 1 and 100.",
      });
    }

    const newLimit = Number(maxAdmins);

    const company = await Company.findOne({
      _id: companyId,
      owner: user._id,
    });

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
      });
    }

    const actualAdminCount = await User.countDocuments({
      company: companyId,
      role: "Admin",
    });

    if (newLimit < actualAdminCount) {
      return res.status(400).json({
        message:
          "Admin limit cannot be lower than the current number of Admins.",
        currentAdminCount: actualAdminCount,
        requestedLimit: newLimit,
      });
    }

    company.maxAdmins = newLimit;
    company.adminCount = actualAdminCount;

    await company.save();

    return res.status(200).json({
      message: "Admin limit updated successfully.",
      maxAdmins: company.maxAdmins,
      adminCount: actualAdminCount,
      availableSlots: Math.max(
        0,
        company.maxAdmins - actualAdminCount
      ),
    });
  } catch (error) {
    console.error("Update Admin limit error:", error);

    return res.status(500).json({
      message:
        error.message || "Unable to update Admin limit.",
    });
  }
});

// --------------------------------------------------
// GET COMPANY MEMBERS SUMMARY
// --------------------------------------------------

router.get("/members-summary", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(403).json({
        message: "Your account is not linked to a company.",
      });
    }

    const [
      adminCount,
      managerCount,
      employeeCount,
    ] = await Promise.all([
      User.countDocuments({
        company: companyId,
        role: "Admin",
      }),

      User.countDocuments({
        company: companyId,
        role: "Manager",
      }),

      User.countDocuments({
        company: companyId,
        role: "Employee",
      }),
    ]);

    return res.status(200).json({
      totalMembers:
        adminCount + managerCount + employeeCount,

      adminCount,
      managerCount,
      employeeCount,
    });
  } catch (error) {
    console.error("Company members summary error:", error);

    return res.status(500).json({
      message: "Unable to fetch company members summary.",
    });
  }
});

export default router;

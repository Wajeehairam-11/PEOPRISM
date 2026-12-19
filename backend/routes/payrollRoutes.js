import express from "express";
import mongoose from "mongoose";

import Payroll from "../models/Payroll.js";
import Employee from "../models/Employee.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

const getCompanyId = (req) =>
  req.companyId || req.user?.company;

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isCompanyOwner = (user) =>
  user?.role === "Admin" &&
  Boolean(user?.isCompanyOwner);

const canManagePayroll = (user) =>
  isCompanyOwner(user) ||
  (
    user?.role === "Admin" &&
    Boolean(user?.permissions?.manageEmployees)
  );

const isManager = (user) =>
  user?.role === "Manager";

const isEmployee = (user) =>
  user?.role === "Employee";

// --------------------------------------------------
// GET EMPLOYEE RECORD
// --------------------------------------------------

const getEmployeeRecord = async (req, companyId) => {
  const conditions = [
    { user: req.user._id },
  ];

  if (req.user.email) {
    conditions.push({
      email: {
        $regex: `^${escapeRegex(
          req.user.email.trim()
        )}$`,
        $options: "i",
      },
    });
  }

  return Employee.findOne({
    company: companyId,
    $or: conditions,
  });
};

// --------------------------------------------------
// GET PAYROLL RECORDS
// ADMIN: ALL COMPANY PAYROLLS
// MANAGER: OWN DEPARTMENT PAYROLLS
// EMPLOYEE: OWN PAYROLLS
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const companyId = getCompanyId(req);

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: "Company information not found.",
      });
    }

    if (!isValidId(companyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company information.",
      });
    }

    let filter = {
      company: companyId,
    };

    // EMPLOYEE ACCESS
    if (isEmployee(req.user)) {
      const employee = await getEmployeeRecord(
        req,
        companyId
      );

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee record not found.",
        });
      }

      filter.employee = employee._id;
    }

    // MANAGER ACCESS
    else if (isManager(req.user)) {
      if (!req.user.department) {
        return res.status(403).json({
          success: false,
          message: "Manager department not assigned.",
        });
      }

      const departmentEmployees = await Employee.find({
        company: companyId,

        department: {
          $regex: `^${escapeRegex(
            req.user.department
          )}$`,
          $options: "i",
        },
      }).select("_id");

      filter.employee = {
        $in: departmentEmployees.map(
          (employee) => employee._id
        ),
      };
    }

    // ADMIN ACCESS
    else if (!canManagePayroll(req.user)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view payroll.",
      });
    }

    // QUERY FILTERS
    const { month, year, status } = req.query;

    if (month !== undefined) {
      const monthNumber = Number(month);

      if (
        !Number.isInteger(monthNumber) ||
        monthNumber < 1 ||
        monthNumber > 12
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid payroll month.",
        });
      }

      filter.month = monthNumber;
    }

    if (year !== undefined) {
      const yearNumber = Number(year);

      if (
        !Number.isInteger(yearNumber) ||
        yearNumber < 2000 ||
        yearNumber > 2100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid payroll year.",
        });
      }

      filter.year = yearNumber;
    }

    if (status !== undefined) {
      if (!["Paid", "Pending"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status.",
        });
      }

      filter.paymentStatus = status;
    }

    const payrolls = await Payroll.find(filter)
      .populate(
        "employee",
        "firstName lastName employeeId department designation email"
      )
      .sort({
        year: -1,
        month: -1,
        createdAt: -1,
      });

    return res.status(200).json(payrolls);

  } catch (error) {
    console.error("Payroll GET Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch payroll records.",
    });
  }
});

// --------------------------------------------------
// CREATE PAYROLL
// ADMIN ONLY
// --------------------------------------------------

router.post("/", async (req, res) => {
  try {
    if (!canManagePayroll(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only authorized Admin can create payroll.",
      });
    }

    const companyId = getCompanyId(req);

    if (!companyId || !isValidId(companyId)) {
      return res.status(400).json({
        success: false,
        message: "Valid company information is required.",
      });
    }

    const {
      employeeId,
      month,
      year,
      basicSalary,
      allowances = 0,
      deductions = 0,
      notes = "",
    } = req.body;

    // REQUIRED FIELD VALIDATION
    if (
      !employeeId ||
      month === undefined ||
      year === undefined ||
      basicSalary === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required payroll details.",
      });
    }

    if (!isValidId(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID.",
      });
    }

    // NUMERIC VALIDATION
    const monthNumber = Number(month);
    const yearNumber = Number(year);
    const basic = Number(basicSalary);
    const allowance = Number(allowances);
    const deduction = Number(deductions);

    const values = [
      monthNumber,
      yearNumber,
      basic,
      allowance,
      deduction,
    ];

    if (
      values.some(
        (value) => !Number.isFinite(value)
      ) ||
      !Number.isInteger(monthNumber) ||
      !Number.isInteger(yearNumber) ||
      monthNumber < 1 ||
      monthNumber > 12 ||
      yearNumber < 2000 ||
      yearNumber > 2100 ||
      basic < 0 ||
      allowance < 0 ||
      deduction < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payroll values.",
      });
    }

    // NOTES VALIDATION
    if (
      typeof notes !== "string" ||
      notes.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Notes must be a text value of maximum 500 characters.",
      });
    }

    // EMPLOYEE CHECK
    const employee = await Employee.findOne({
      _id: employeeId,
      company: companyId,
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found in your company.",
      });
    }

    // NET SALARY CALCULATION
    const netSalary =
      basic + allowance - deduction;

    if (netSalary < 0) {
      return res.status(400).json({
        success: false,
        message: "Deductions cannot exceed total salary.",
      });
    }

    // CREATE PAYROLL
    const payroll = await Payroll.create({
      company: companyId,
      employee: employee._id,

      month: monthNumber,
      year: yearNumber,

      basicSalary: basic,
      allowances: allowance,
      deductions: deduction,

      netSalary,

      notes: notes.trim(),

      paymentStatus: "Pending",
      paymentDate: null,

      generatedBy: req.user._id,
    });

    const populated = await Payroll.findById(
      payroll._id
    ).populate(
      "employee",
      "firstName lastName employeeId department designation email"
    );

    return res.status(201).json({
      success: true,
      message: "Payroll created successfully.",
      payroll: populated,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Payroll already exists for this employee and month.",
      });
    }

    console.error("Payroll POST Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create payroll.",
    });
  }
});

// --------------------------------------------------
// UPDATE PAYMENT STATUS
// ADMIN ONLY
// --------------------------------------------------

router.patch("/:id/status", async (req, res) => {
  try {
    if (!canManagePayroll(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only authorized Admin can update payment status.",
      });
    }

    const companyId = getCompanyId(req);

    if (!companyId || !isValidId(companyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company information.",
      });
    }

    const payrollId = req.params.id;

    if (!isValidId(payrollId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payroll ID.",
      });
    }

    const { paymentStatus, paymentDate } = req.body;

    if (!["Paid", "Pending"].includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    // PAYMENT DATE VALIDATION
    let finalPaymentDate = null;

    if (paymentStatus === "Paid") {
      finalPaymentDate = paymentDate
        ? new Date(paymentDate)
        : new Date();

      if (Number.isNaN(finalPaymentDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment date.",
        });
      }
    }

    const payroll = await Payroll.findOne({
      _id: payrollId,
      company: companyId,
    });

    if (!payroll) {
      return res.status(404).json({
        success: false,
        message: "Payroll record not found.",
      });
    }

    payroll.paymentStatus = paymentStatus;
    payroll.paymentDate = finalPaymentDate;

    await payroll.save();

    const populated = await Payroll.findById(
      payroll._id
    ).populate(
      "employee",
      "firstName lastName employeeId department designation email"
    );

    return res.status(200).json({
      success: true,
      message: "Payment status updated successfully.",
      payroll: populated,
    });

  } catch (error) {
    console.error("Payroll Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update payment status.",
    });
  }
});

// --------------------------------------------------
// DELETE PAYROLL
// ADMIN ONLY
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  try {
    if (!canManagePayroll(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only authorized Admin can delete payroll.",
      });
    }

    const companyId = getCompanyId(req);

    if (!companyId || !isValidId(companyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company information.",
      });
    }

    const payrollId = req.params.id;

    if (!isValidId(payrollId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payroll ID.",
      });
    }

    const payroll = await Payroll.findOneAndDelete({
      _id: payrollId,
      company: companyId,
    });

    if (!payroll) {
      return res.status(404).json({
        success: false,
        message: "Payroll record not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payroll deleted successfully.",
    });

  } catch (error) {
    console.error("Payroll DELETE Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete payroll.",
    });
  }
});

export default router;
import mongoose from "mongoose";
import Employee from "../models/Employee.js";
import Company from "../models/Company.js";

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Generate company code from ANY company name.
const createCompanyCode = (companyName) => {
  if (
    !companyName ||
    typeof companyName !== "string" ||
    !companyName.trim()
  ) {
    throw new Error("Valid company name is required.");
  }

  const words = companyName
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[\s\-_.]+/)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);

  if (!words.length) {
    throw new Error("Unable to generate company code.");
  }

  let code;

  if (words.length >= 3) {
    code = words.map((word) => word[0]).join("");
  } else if (words.length === 2) {
    code = words[0].slice(0, 2) + words[1][0];
  } else {
    code = words[0].slice(0, 3);
  }

  return code.toUpperCase().slice(0, 10);
};

// Generate a unique code for every registered company.
export const generateUniqueCompanyCode = async (
  companyName,
  excludeCompanyId = null
) => {
  const baseCode = createCompanyCode(companyName);

  let companyCode = baseCode;
  let counter = 2;

  while (true) {
    const filter = { companyCode };

    if (excludeCompanyId) {
      filter._id = { $ne: excludeCompanyId };
    }

    const exists = await Company.exists(filter);

    if (!exists) {
      return companyCode;
    }

    companyCode = `${baseCode}${counter}`;
    counter++;
  }
};

// Generate company-specific Employee IDs.
export const generateEmployeeId = async (
  companyId,
  companyCode
) => {
  if (!companyId) {
    throw new Error("Company information is missing.");
  }

  if (!companyCode || typeof companyCode !== "string") {
    throw new Error("Company code is missing.");
  }

  const prefix = companyCode
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();

  if (!prefix) {
    throw new Error("Invalid company code.");
  }

  if (mongoose.connection.readyState !== 1) {
    throw new Error("Database connection is not available.");
  }

  const companyObjectId = new mongoose.Types.ObjectId(
    companyId
  );

  const existingEmployees = await Employee.find({
    company: companyObjectId,
    employeeId: {
      $regex: `^${escapeRegex(prefix)}-EMP-\\d+$`,
      $options: "i",
    },
  })
    .select("employeeId")
    .lean();

  let highestNumber = 0;

  for (const employee of existingEmployees) {
    const match = String(employee.employeeId || "")
      .match(/-EMP-(\d+)$/i);

    if (match) {
      const number = Number(match[1]);

      if (Number.isSafeInteger(number)) {
        highestNumber = Math.max(
          highestNumber,
          number
        );
      }
    }
  }

  const counters = mongoose.connection.collection("counters");

  const counterId = `employeeId:${companyObjectId.toString()}`;

  // Synchronize counter with existing Employee IDs.
  await counters.updateOne(
    { _id: counterId },
    {
      $max: {
        seq: highestNumber,
      },
    },
    { upsert: true }
  );

  // Atomically increment the company's counter.
  const result = await counters.findOneAndUpdate(
    { _id: counterId },
    {
      $inc: {
        seq: 1,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
    }
  );

  // Supports MongoDB driver return formats.
  const counterDocument =
    result?.value ?? result;

  const sequence = counterDocument?.seq;

  if (
    !Number.isSafeInteger(sequence) ||
    sequence < 1
  ) {
    throw new Error("Unable to generate Employee ID.");
  }

  return `${prefix}-EMP-${String(sequence).padStart(3, "0")}`;
};
import "dotenv/config";
import mongoose from "mongoose";

import Company from "../models/Company.js";
import User from "../models/User.js";

const checkDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: "peoprism_db",
    });

    console.log("\nDATABASE DIAGNOSTICS");
    console.log("----------------------------");

    console.log("Database:", mongoose.connection.name);

    const collections =
      await mongoose.connection.db.listCollections().toArray();

    console.log("\nCollections:");

    collections.forEach((collection) => {
      console.log("-", collection.name);
    });

    const companyCount = await Company.countDocuments();
    const userCount = await User.countDocuments();

    const adminCount = await User.countDocuments({
      role: "Admin",
    });

    console.log("\nMODEL COUNTS");
    console.log("----------------------------");
    console.log("Companies:", companyCount);
    console.log("Users:", userCount);
    console.log("Admins:", adminCount);

    console.log("\nUSER COMPANY DETAILS");

    const users = await User.find()
      .select("name email role company isCompanyOwner")
      .lean();

    users.forEach((user) => {
      console.log({
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        isCompanyOwner: user.isCompanyOwner,
      });
    });

    console.log("\nDiagnostics completed.");
  } catch (error) {
    console.error("Diagnostic error:", error);
  } finally {
    await mongoose.disconnect();
  }
};

checkDatabase();
import dotenv from "dotenv";
import readline from "readline";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => {
    rl.question(question, resolve);
  });

const createStaffUser = async () => {
  try {
    await connectDB();

    console.log("\n===== PEOPRISM STAFF ACCOUNT SETUP =====\n");

    const name = (await ask("Enter full name: ")).trim();
    const email = (await ask("Enter email address: "))
      .trim()
      .toLowerCase();

    console.log("\nSelect account role:");
    console.log("1. Admin");
    console.log("2. Manager");

    const roleChoice = (await ask("Enter 1 or 2: ")).trim();

    const role =
      roleChoice === "1"
        ? "Admin"
        : roleChoice === "2"
        ? "Manager"
        : null;

    if (!name || !email || !role) {
      throw new Error("Invalid name, email or role.");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      existingUser.role = role;
      existingUser.name = name;
      await existingUser.save();

      console.log(`\nExisting account updated successfully.`);
      console.log(`Name: ${existingUser.name}`);
      console.log(`Email: ${existingUser.email}`);
      console.log(`Role: ${existingUser.role}`);
    } else {
      const password = await ask(
        "\nEnter a new password (minimum 6 characters): "
      );

      if (password.length < 6) {
        throw new Error("Password must contain at least 6 characters.");
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role,
      });

      console.log("\nStaff account created successfully!");
      console.log(`Name: ${user.name}`);
      console.log(`Email: ${user.email}`);
      console.log(`Role: ${user.role}`);
    }
  } catch (error) {
    console.error("\nSetup Error:", error.message);
  } finally {
    rl.close();
    process.exit();
  }
};

createStaffUser();
import mongoose from "mongoose";
import "dotenv/config";

export async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const { default: User } = await import("../models/User.js");
    await User.updateMany(
      { isEmailVerified: { $exists: false } },
      { $set: { isEmailVerified: true } }
    );

    console.log("MOongoDB conected");
  } catch (err) {
    console.error("error", err.message);
    process.exit(1);
  }
}

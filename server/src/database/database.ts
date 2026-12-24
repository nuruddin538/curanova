import mongoose from "mongoose";

import { env } from "../config/env.js";

let isConnecting = false;

/**
 * Connect to MongoDB Atlas using Mongoose.
 */
export const connectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    console.log("✅ MongoDB is already connected.");
    return;
  }

  if (isConnecting) {
    await mongoose.connection.asPromise();
    return;
  }

  try {
    isConnecting = true;

    mongoose.set("strictQuery", true);

    await mongoose.connect(env.MONGODB_URI, {
      dbName: env.DB_NAME,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 2,
      autoIndex: env.NODE_ENV !== "production",
    });

    console.log("✅ MongoDB connected successfully.");
    console.log(`📦 Database: ${env.DB_NAME}`);
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error);
    throw error;
  } finally {
    isConnecting = false;
  }
};

/**
 * Disconnect Mongoose from MongoDB.
 */
export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();

  console.log("✅ MongoDB disconnected successfully.");
};

/**
 * MongoDB connection lifecycle events.
 */
mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ MongoDB disconnected.");
});

mongoose.connection.on("error", (error) => {
  console.error("❌ MongoDB connection error:", error);
});

mongoose.connection.on("reconnected", () => {
  console.log("🔄 MongoDB reconnected successfully.");
});

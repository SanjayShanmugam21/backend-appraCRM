import mongoose from "mongoose";
import { env } from "./env.js";

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export const getDbStatus = () => ({
  status: DB_STATES[mongoose.connection.readyState] ?? "unknown",
  readyState: mongoose.connection.readyState,
  name: mongoose.connection.name || null,
});

export const connectDB = async () => {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected.");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB runtime error:", err.message);
  });

  const conn = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(
    `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
  );

  return conn;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
};

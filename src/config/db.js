import mongoose from "mongoose";
import { env } from "./env.js";

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

// Cache the connection promise across warm serverless invocations (Vercel)
let connectionPromise = null;
let listenersRegistered = false;

export const getDbStatus = () => ({
  status: DB_STATES[mongoose.connection.readyState] ?? "unknown",
  readyState: mongoose.connection.readyState,
  name: mongoose.connection.name || null,
});

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  mongoose.set("strictQuery", true);

  if (!listenersRegistered) {
    listenersRegistered = true;
    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected.");
      connectionPromise = null;
    });

    mongoose.connection.on("error", (err) => {
      console.error("MongoDB runtime error:", err.message);
      connectionPromise = null;
    });
  }

  connectionPromise = mongoose
    .connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    })
    .then((conn) => {
      console.log(
        `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
      );
      return conn.connection;
    })
    .catch((err) => {
      connectionPromise = null;
      throw err;
    });

  return connectionPromise;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    connectionPromise = null;
    console.log("MongoDB connection closed.");
  }
};

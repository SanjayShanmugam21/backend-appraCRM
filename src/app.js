import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { connectDB, getDbStatus } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import teamMemberRoutes from "./routes/teamMember.routes.js";
import leadRoutes from "./routes/lead.routes.js";
import followUpRoutes from "./routes/followUp.routes.js";
import pipelineRoutes from "./routes/pipeline.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import { notFoundHandler, errorHandler } from "./middleware/error.middleware.js";

const app = express();

// Security HTTP headers
app.use(helmet());

// CORS configuration for the React frontend
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow tools without an Origin header (Postman, curl, mobile apps)
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.trim().replace(/\/+$/, "").toLowerCase();
      if (env.CLIENT_ORIGINS.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      console.warn(
        `CORS blocked origin: ${origin} | Allowed: ${env.CLIENT_ORIGINS.join(", ")}`
      );
      const err = new Error("Not allowed by CORS");
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse JSON and URL-encoded request bodies with sensible size limits
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Root endpoint (friendly status message when opening backend URL in browser)
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Appra CRM API is running",
    data: {
      health: "/api/health",
    },
  });
});

// Ensure MongoDB is connected on serverless platforms (e.g. Vercel)
// where server.js is not executed directly.
app.use(async (req, res, next) => {
  if (req.path === "/api/health") {
    try {
      await connectDB();
    } catch (err) {
      console.error("Health check DB connection failed:", err.message);
    }
    return next();
  }

  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error("Database connection error:", err.message);
    return res.status(503).json({
      success: false,
      message: "Database connection failed. Please try again shortly.",
      errors: [],
    });
  }
});

// Health check endpoint (verifies server + MongoDB status)
app.get("/api/health", (req, res) => {
  const database = getDbStatus();
  const isHealthy = database.readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? "CRM API is running and database is connected"
      : "CRM API is running, but database is not connected",
    data: {
      environment: env.NODE_ENV,
      uptime: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
      database: {
        status: database.status,
        name: database.name,
      },
    },
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/team-members", teamMemberRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/follow-ups", followUpRoutes);
app.use("/api/pipeline", pipelineRoutes);
app.use("/api/dashboard", dashboardRoutes);

// 404 & centralized error handlers (never leaks stack traces to clients)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

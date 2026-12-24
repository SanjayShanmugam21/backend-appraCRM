import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

// Resolve backend/.env reliably regardless of where the node command is run
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, "MONGODB_URI is required")
    .refine(
      (val) => val.startsWith("mongodb://") || val.startsWith("mongodb+srv://"),
      "MONGODB_URI must start with mongodb:// or mongodb+srv://"
    ),
  CLIENT_URL: z.string().trim().min(1).default("http://localhost:5173"),
  JWT_SECRET: z
    .string()
    .trim()
    .min(16, "JWT_SECRET must be at least 16 characters long"),
  JWT_EXPIRES_IN: z.string().trim().min(1).default("1d"),
  ADMIN_NAME: z.string().trim().optional(),
  ADMIN_EMAIL: z.string().trim().email().optional(),
  ADMIN_PASSWORD: z.string().min(6).optional(),
  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((val) => val === "true"),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().trim().optional(),
  MAIL_FROM: z.string().trim().optional(),
  OTP_EXPIRY_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const ALWAYS_ALLOWED_ORIGINS = [
  "https://frontend-appra-crm-5y3d.vercel.app",
  "https://frontend-appracrm.onrender.com",
];

const normalizeOrigin = (origin) =>
  origin.trim().replace(/\/+$/, "").toLowerCase();

const parsedClientOrigins = parsed.data.CLIENT_URL.split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

export const env = {
  ...parsed.data,
  CLIENT_ORIGINS: Array.from(
    new Set([...parsedClientOrigins, ...ALWAYS_ALLOWED_ORIGINS.map(normalizeOrigin)])
  ),
};

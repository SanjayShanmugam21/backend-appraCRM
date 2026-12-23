import bcrypt from "bcrypt";
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { Admin, TeamMember } from "../models/index.js";

const SALT_ROUNDS = 12;

const INITIAL_TEAM_MEMBERS = [
  {
    name: "Meena",
    email: "meena@appratech.com",
    phone: "9876543210",
    isActive: true,
  },
  {
    name: "Rahul",
    email: "rahul@appratech.com",
    phone: "9876543211",
    isActive: true,
  },
];

const seedAdmin = async () => {
  if (!env.ADMIN_NAME || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in .env before running the seed script."
    );
  }

  const normalizedEmail = env.ADMIN_EMAIL.toLowerCase().trim();
  const existingAdmin = await Admin.findOne({ email: normalizedEmail });

  if (existingAdmin) {
    console.log(`Admin already exists: ${existingAdmin.email} (skipped)`);
    return existingAdmin;
  }

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, SALT_ROUNDS);

  const admin = await Admin.create({
    name: env.ADMIN_NAME.trim(),
    email: normalizedEmail,
    passwordHash,
  });

  console.log(`Seeded Admin: ${admin.name} <${admin.email}>`);
  return admin;
};

const seedTeamMembers = async () => {
  for (const member of INITIAL_TEAM_MEMBERS) {
    const existing = await TeamMember.findOne({
      $or: [{ email: member.email.toLowerCase() }, { name: member.name }],
    });

    if (existing) {
      console.log(`Team member already exists: ${existing.name} (skipped)`);
      continue;
    }

    const created = await TeamMember.create(member);
    console.log(`Seeded TeamMember: ${created.name} <${created.email}>`);
  }
};

const runSeed = async () => {
  try {
    await connectDB();
    await seedAdmin();
    await seedTeamMembers();
    console.log("Seed completed successfully.");
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

runSeed();

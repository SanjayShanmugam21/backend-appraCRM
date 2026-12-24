import { connectDB, disconnectDB } from "../config/db.js";
import { Lead } from "../models/index.js";

/**
 * Safe, idempotent backfill script for existing leads created before
 * `mainRequirement` was added.
 *
 * - Does NOT delete or modify any lead that already has a valid mainRequirement.
 * - Sets missing/null/empty `mainRequirement` values to "Other".
 */
const runBackfill = async () => {
  try {
    await connectDB();

    const filter = {
      $or: [
        { mainRequirement: { $exists: false } },
        { mainRequirement: null },
        { mainRequirement: "" },
      ],
    };

    const missingCount = await Lead.countDocuments(filter);

    if (missingCount === 0) {
      console.log("All leads already have mainRequirement. Nothing to update.");
      return;
    }

    const result = await Lead.updateMany(filter, {
      $set: { mainRequirement: "Other" },
    });

    console.log(
      `Backfill complete: updated ${result.modifiedCount} existing lead(s) to "Other".`
    );
  } catch (error) {
    console.error("Backfill failed:", error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

runBackfill();

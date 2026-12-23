import mongoose from "mongoose";
import { ACTIVITY_TYPES } from "../constants/crm.js";

const leadActivitySchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: [true, "Lead reference is required"],
    },
    activityType: {
      type: String,
      required: [true, "Activity type is required"],
      enum: {
        values: ACTIVITY_TYPES,
        message: "Invalid activity type: {VALUE}",
      },
    },
    description: {
      type: String,
      required: [true, "Activity description is required"],
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "createdBy admin reference is required"],
    },
  },
  {
    // Activity logs are immutable history records (createdAt only)
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// Fast timeline lookup per lead (newest first)
leadActivitySchema.index({ lead: 1, createdAt: -1 });

const LeadActivity = mongoose.model("LeadActivity", leadActivitySchema);

export default LeadActivity;

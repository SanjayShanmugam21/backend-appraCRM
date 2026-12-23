import mongoose from "mongoose";
import { FOLLOW_UP_STATUSES } from "../constants/crm.js";

const leadFollowUpSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: [true, "Lead reference is required"],
    },
    scheduledAt: {
      type: Date,
      required: [true, "Follow-up date and time is required"],
    },
    description: {
      type: String,
      required: [true, "Follow-up description is required"],
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    status: {
      type: String,
      enum: {
        values: FOLLOW_UP_STATUSES,
        message: "Invalid follow-up status: {VALUE}",
      },
      default: "SCHEDULED",
    },
    completedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "createdBy admin reference is required"],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Fast queries for a lead's follow-up history and today/overdue/upcoming views
leadFollowUpSchema.index({ lead: 1, scheduledAt: 1 });
leadFollowUpSchema.index({ status: 1, scheduledAt: 1 });

const LeadFollowUp = mongoose.model("LeadFollowUp", leadFollowUpSchema);

export default LeadFollowUp;

import mongoose from "mongoose";
import {
  EMAIL_REGEX,
  LEAD_STAGES,
  MAIN_REQUIREMENTS,
} from "../constants/crm.js";

const leadSchema = new mongoose.Schema(
  {
    contactName: {
      type: String,
      required: [true, "Contact name is required"],
      trim: true,
      maxlength: [120, "Contact name cannot exceed 120 characters"],
    },
    company: {
      type: String,
      trim: true,
      maxlength: [150, "Company name cannot exceed 150 characters"],
      default: "",
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      maxlength: [20, "Phone number cannot exceed 20 characters"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, "Please provide a valid email address"],
      default: undefined,
    },
    source: {
      type: String,
      trim: true,
      maxlength: [60, "Source cannot exceed 60 characters"],
      default: "Other",
    },
    expectedValue: {
      type: Number,
      default: 0,
      min: [0, "Expected value cannot be negative"],
    },
    stage: {
      type: String,
      enum: {
        values: LEAD_STAGES,
        message: "Invalid lead stage: {VALUE}",
      },
      default: "NEW",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TeamMember",
      required: [true, "Lead owner is required"],
    },
    mainRequirement: {
      type: String,
      trim: true,
      enum: {
        values: MAIN_REQUIREMENTS,
        message: "Invalid main requirement: {VALUE}",
      },
      // Required for every new lead while keeping existing legacy leads
      // without this field safe to read, update stage, or add notes/follow-ups.
      required: [
        function () {
          return this.isNew;
        },
        "Main requirement is required",
      ],
    },
    requirement: {
      type: String,
      trim: true,
      maxlength: [2000, "Requirement cannot exceed 2000 characters"],
      default: "",
    },
    nextFollowUp: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: [true, "createdBy admin reference is required"],
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound indexes tuned for lead listing, pipeline, owner checks, and dashboard
leadSchema.index({ isArchived: 1, stage: 1, createdAt: -1 });
leadSchema.index({ isArchived: 1, owner: 1 });
leadSchema.index({ isArchived: 1, source: 1 });
leadSchema.index({ isArchived: 1, mainRequirement: 1 });
leadSchema.index({ isArchived: 1, nextFollowUp: 1 });
leadSchema.index({ contactName: 1 });
leadSchema.index({ company: 1 });
leadSchema.index({ phone: 1 });

const Lead = mongoose.model("Lead", leadSchema);

export default Lead;

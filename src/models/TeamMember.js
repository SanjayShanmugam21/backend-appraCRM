import mongoose from "mongoose";
import { EMAIL_REGEX } from "../constants/crm.js";

const teamMemberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Team member name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, "Please provide a valid email address"],
      default: undefined,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, "Phone number cannot exceed 20 characters"],
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Supports listing active team members sorted by name (e.g., owner dropdowns)
teamMemberSchema.index({ isActive: 1, name: 1 });

// Prevent duplicate emails while allowing team members without an email
teamMemberSchema.index({ email: 1 }, { unique: true, sparse: true });

const TeamMember = mongoose.model("TeamMember", teamMemberSchema);

export default TeamMember;

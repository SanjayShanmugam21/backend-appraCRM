import mongoose from "mongoose";

const leadNoteSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: [true, "Lead reference is required"],
    },
    note: {
      type: String,
      required: [true, "Note content is required"],
      trim: true,
      minlength: [1, "Note cannot be empty"],
      maxlength: [2000, "Note cannot exceed 2000 characters"],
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

// Fast lookup for newest-first notes on a specific lead
leadNoteSchema.index({ lead: 1, createdAt: -1 });

const LeadNote = mongoose.model("LeadNote", leadNoteSchema);

export default LeadNote;

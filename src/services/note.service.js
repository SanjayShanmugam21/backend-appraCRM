import { Lead, LeadNote } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import { runInTransaction, createWithSession } from "../utils/transaction.js";
import { ensureActiveLead } from "./lead.service.js";
import { logLeadActivity } from "./activity.service.js";

export const getLeadNotes = async (leadId) => {
  const leadExists = await Lead.exists({ _id: leadId });
  if (!leadExists) {
    throw new ApiError(404, "Lead not found");
  }

  return LeadNote.find({ lead: leadId })
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .lean();
};

export const addLeadNote = async (leadId, { note }, adminId) => {
  return runInTransaction(async (session) => {
    const lead = await ensureActiveLead(leadId, session);

    const createdNote = await createWithSession(
      LeadNote,
      {
        lead: lead._id,
        note,
        createdBy: adminId,
      },
      session
    );

    // Keep description readable and bounded within LeadActivity's 500-char limit
    const preview = note.length > 80 ? `${note.slice(0, 77)}...` : note;

    await logLeadActivity({
      leadId: lead._id,
      activityType: "NOTE_ADDED",
      description: `Note added: "${preview}"`,
      adminId,
      session,
    });

    const query = LeadNote.findById(createdNote._id).populate(
      "createdBy",
      "name email"
    );
    if (session) query.session(session);
    return query.lean();
  });
};

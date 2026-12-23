import { Lead, LeadActivity } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import { createWithSession } from "../utils/transaction.js";

/**
 * Shared immutable activity logger reused across Leads, Notes, Pipeline, and Follow-ups.
 */
export const logLeadActivity = async ({
  leadId,
  activityType,
  description,
  adminId,
  session = null,
}) => {
  return createWithSession(
    LeadActivity,
    {
      lead: leadId,
      activityType,
      description,
      createdBy: adminId,
    },
    session
  );
};

export const getLeadActivities = async (leadId, { activityType } = {}) => {
  const leadExists = await Lead.exists({ _id: leadId });
  if (!leadExists) {
    throw new ApiError(404, "Lead not found");
  }

  const filter = { lead: leadId };
  if (activityType) filter.activityType = activityType;

  return LeadActivity.find(filter)
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .lean();
};

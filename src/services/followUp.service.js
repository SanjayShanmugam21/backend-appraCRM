import { Lead, LeadFollowUp } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import { runInTransaction, createWithSession } from "../utils/transaction.js";
import { getDayBounds, classifyFollowUpBucket } from "../utils/date.js";
import { ensureActiveLead } from "./lead.service.js";
import { logLeadActivity } from "./activity.service.js";

const populateFollowUpRefs = (query) =>
  query
    .populate({
      path: "lead",
      select: "contactName company phone stage owner isArchived",
      populate: { path: "owner", select: "name email" },
    })
    .populate("createdBy", "name email");

/**
 * Keeps Lead.nextFollowUp synced to the earliest SCHEDULED follow-up.
 */
const syncLeadNextFollowUp = async (leadId, session = null) => {
  const nextQuery = LeadFollowUp.findOne({
    lead: leadId,
    status: "SCHEDULED",
  })
    .sort({ scheduledAt: 1 })
    .select("scheduledAt");

  if (session) nextQuery.session(session);
  const nextScheduled = await nextQuery.lean();

  await Lead.updateOne(
    { _id: leadId },
    { nextFollowUp: nextScheduled ? nextScheduled.scheduledAt : null },
    session ? { session } : undefined
  );
};

export const listFollowUps = async ({
  bucket,
  status,
  lead,
  includeArchived,
} = {}) => {
  const bounds = getDayBounds();
  const filter = {};

  if (lead) {
    filter.lead = lead;
  } else if (includeArchived !== "true") {
    const activeLeadIds = await Lead.find({ isArchived: false }).distinct("_id");
    filter.lead = { $in: activeLeadIds };
  }

  if (bucket) {
    filter.status = "SCHEDULED";
    if (bucket === "overdue") {
      filter.scheduledAt = { $lt: bounds.startOfToday };
    } else if (bucket === "today") {
      filter.scheduledAt = {
        $gte: bounds.startOfToday,
        $lt: bounds.startOfTomorrow,
      };
    } else if (bucket === "upcoming") {
      filter.scheduledAt = { $gte: bounds.startOfTomorrow };
    }
  } else if (status) {
    filter.status = status;
  }

  const followUps = await populateFollowUpRefs(
    LeadFollowUp.find(filter).sort({ scheduledAt: 1 })
  ).lean();

  return followUps.map((item) => ({
    ...item,
    bucket: classifyFollowUpBucket(item, bounds),
  }));
};

export const createFollowUp = async (
  { lead: leadId, scheduledAt, description },
  adminId
) => {
  return runInTransaction(async (session) => {
    const lead = await ensureActiveLead(leadId, session);

    const followUp = await createWithSession(
      LeadFollowUp,
      {
        lead: lead._id,
        scheduledAt,
        description,
        status: "SCHEDULED",
        completedAt: null,
        createdBy: adminId,
      },
      session
    );

    await syncLeadNextFollowUp(lead._id, session);

    await logLeadActivity({
      leadId: lead._id,
      activityType: "FOLLOW_UP_CREATED",
      description: `Follow-up scheduled for ${scheduledAt.toISOString()}: "${description}"`,
      adminId,
      session,
    });

    const query = LeadFollowUp.findById(followUp._id);
    if (session) query.session(session);
    const populated = await populateFollowUpRefs(query).lean();

    return {
      ...populated,
      bucket: classifyFollowUpBucket(populated),
    };
  });
};

export const updateFollowUp = async (followUpId, payload, adminId) => {
  return runInTransaction(async (session) => {
    const query = LeadFollowUp.findById(followUpId);
    if (session) query.session(session);
    const followUp = await query;

    if (!followUp) {
      throw new ApiError(404, "Follow-up not found");
    }

    if (followUp.status !== "SCHEDULED") {
      throw new ApiError(
        409,
        `Cannot modify a ${followUp.status.toLowerCase()} follow-up`
      );
    }

    await ensureActiveLead(followUp.lead, session);

    if (payload.scheduledAt !== undefined) {
      followUp.scheduledAt = payload.scheduledAt;
    }
    if (payload.description !== undefined) {
      followUp.description = payload.description;
    }

    const isCancelling = payload.status === "CANCELLED";
    if (isCancelling) {
      followUp.status = "CANCELLED";
    }

    await followUp.save(session ? { session } : undefined);
    await syncLeadNextFollowUp(followUp.lead, session);

    await logLeadActivity({
      leadId: followUp.lead,
      activityType: isCancelling ? "FOLLOW_UP_CANCELLED" : "FOLLOW_UP_UPDATED",
      description: isCancelling
        ? `Follow-up cancelled: "${followUp.description}"`
        : `Follow-up updated (${followUp.scheduledAt.toISOString()}): "${followUp.description}"`,
      adminId,
      session,
    });

    const refreshedQuery = LeadFollowUp.findById(followUp._id);
    if (session) refreshedQuery.session(session);
    const populated = await populateFollowUpRefs(refreshedQuery).lean();

    return {
      ...populated,
      bucket: classifyFollowUpBucket(populated),
    };
  });
};

export const completeFollowUp = async (followUpId, adminId) => {
  return runInTransaction(async (session) => {
    const query = LeadFollowUp.findById(followUpId);
    if (session) query.session(session);
    const followUp = await query;

    if (!followUp) {
      throw new ApiError(404, "Follow-up not found");
    }

    if (followUp.status !== "SCHEDULED") {
      throw new ApiError(
        409,
        `Cannot complete a ${followUp.status.toLowerCase()} follow-up`
      );
    }

    await ensureActiveLead(followUp.lead, session);

    followUp.status = "COMPLETED";
    followUp.completedAt = new Date();
    await followUp.save(session ? { session } : undefined);

    await syncLeadNextFollowUp(followUp.lead, session);

    await logLeadActivity({
      leadId: followUp.lead,
      activityType: "FOLLOW_UP_COMPLETED",
      description: `Follow-up completed: "${followUp.description}"`,
      adminId,
      session,
    });

    const refreshedQuery = LeadFollowUp.findById(followUp._id);
    if (session) refreshedQuery.session(session);
    const populated = await populateFollowUpRefs(refreshedQuery).lean();

    return {
      ...populated,
      bucket: null,
    };
  });
};

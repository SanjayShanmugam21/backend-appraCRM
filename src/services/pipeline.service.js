import { LEAD_STAGES, OPEN_LEAD_STAGES } from "../constants/crm.js";
import { Lead } from "../models/index.js";
import { runInTransaction } from "../utils/transaction.js";
import { ensureActiveLead } from "./lead.service.js";
import { logLeadActivity } from "./activity.service.js";

export const updateLeadStage = async (leadId, { stage }, adminId) => {
  return runInTransaction(async (session) => {
    const lead = await ensureActiveLead(leadId, session);
    const previousStage = lead.stage;

    if (previousStage !== stage) {
      lead.stage = stage;
      await lead.save(session ? { session } : undefined);

      await logLeadActivity({
        leadId: lead._id,
        activityType: "STAGE_CHANGED",
        description: `Stage changed from ${previousStage} to ${stage}`,
        adminId,
        session,
      });
    }

    const query = Lead.findById(lead._id)
      .populate("owner", "name email phone isActive")
      .populate("createdBy", "name email");
    if (session) query.session(session);
    return query.lean();
  });
};

export const getPipelineBoard = async () => {
  const aggregated = await Lead.aggregate([
    { $match: { isArchived: false } },
    { $sort: { updatedAt: -1 } },
    {
      $lookup: {
        from: "teammembers",
        localField: "owner",
        foreignField: "_id",
        as: "ownerDoc",
        pipeline: [{ $project: { name: 1, email: 1, phone: 1, isActive: 1 } }],
      },
    },
    {
      $addFields: {
        owner: { $arrayElemAt: ["$ownerDoc", 0] },
      },
    },
    { $project: { ownerDoc: 0 } },
    {
      $group: {
        _id: "$stage",
        count: { $sum: 1 },
        totalExpectedValue: { $sum: { $ifNull: ["$expectedValue", 0] } },
        leads: { $push: "$$ROOT" },
      },
    },
  ]);

  const stageMap = new Map(aggregated.map((item) => [item._id, item]));

  // Always return all 6 stages in pipeline order (even if empty)
  const stages = LEAD_STAGES.map((stage) => {
    const entry = stageMap.get(stage);
    return {
      stage,
      count: entry?.count || 0,
      totalExpectedValue: entry?.totalExpectedValue || 0,
      leads: entry?.leads || [],
    };
  });

  const openSet = new Set(OPEN_LEAD_STAGES);
  const summary = stages.reduce(
    (acc, col) => {
      acc.totalLeads += col.count;
      acc.totalExpectedValue += col.totalExpectedValue;
      if (openSet.has(col.stage)) {
        acc.openPipelineValue += col.totalExpectedValue;
      }
      if (col.stage === "WON") {
        acc.wonValue += col.totalExpectedValue;
      }
      return acc;
    },
    {
      totalLeads: 0,
      totalExpectedValue: 0,
      openPipelineValue: 0,
      wonValue: 0,
    }
  );

  return { stages, summary };
};

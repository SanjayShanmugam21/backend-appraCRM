import { LEAD_STAGES, OPEN_LEAD_STAGES } from "../constants/crm.js";
import { Lead, LeadFollowUp } from "../models/index.js";
import { getDayBounds } from "../utils/date.js";

export const getDashboardStats = async () => {
  const { startOfToday, startOfTomorrow } = getDayBounds();

  const [leadAggResult, followUpAggResult] = await Promise.all([
    Lead.aggregate([
      { $match: { isArchived: false } },
      {
        $facet: {
          stageBreakdown: [
            {
              $group: {
                _id: "$stage",
                count: { $sum: 1 },
                totalExpectedValue: { $sum: { $ifNull: ["$expectedValue", 0] } },
              },
            },
          ],
          sourceBreakdown: [
            {
              $group: {
                _id: { $ifNull: ["$source", "Other"] },
                count: { $sum: 1 },
                totalExpectedValue: { $sum: { $ifNull: ["$expectedValue", 0] } },
              },
            },
            { $sort: { count: -1, _id: 1 } },
            {
              $project: {
                _id: 0,
                source: "$_id",
                count: 1,
                totalExpectedValue: 1,
              },
            },
          ],
        },
      },
    ]),
    LeadFollowUp.aggregate([
      {
        $match: {
          status: "SCHEDULED",
          scheduledAt: { $lt: startOfTomorrow },
        },
      },
      // Exclude follow-ups linked to archived leads
      {
        $lookup: {
          from: "leads",
          localField: "lead",
          foreignField: "_id",
          as: "leadDoc",
          pipeline: [{ $project: { isArchived: 1 } }],
        },
      },
      {
        $match: {
          "leadDoc.0.isArchived": false,
        },
      },
      {
        $group: {
          _id: null,
          todaysFollowUps: {
            $sum: {
              $cond: [{ $gte: ["$scheduledAt", startOfToday] }, 1, 0],
            },
          },
          overdueFollowUps: {
            $sum: {
              $cond: [{ $lt: ["$scheduledAt", startOfToday] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const facet = leadAggResult[0] || { stageBreakdown: [], sourceBreakdown: [] };
  const stageMap = new Map(
    facet.stageBreakdown.map((item) => [item._id, item])
  );

  const pipelineStageBreakdown = LEAD_STAGES.map((stage) => {
    const entry = stageMap.get(stage);
    return {
      stage,
      count: entry?.count || 0,
      totalExpectedValue: entry?.totalExpectedValue || 0,
    };
  });

  const openSet = new Set(OPEN_LEAD_STAGES);

  let totalActiveLeads = 0;
  let newLeads = 0;
  let openLeads = 0;
  let wonDeals = 0;
  let lostLeads = 0;
  let totalExpectedPipelineValue = 0;
  let totalWonDealValue = 0;

  for (const row of pipelineStageBreakdown) {
    totalActiveLeads += row.count;
    if (row.stage === "NEW") newLeads = row.count;
    if (openSet.has(row.stage)) {
      openLeads += row.count;
      totalExpectedPipelineValue += row.totalExpectedValue;
    }
    if (row.stage === "WON") {
      wonDeals = row.count;
      totalWonDealValue = row.totalExpectedValue;
    }
    if (row.stage === "LOST") {
      lostLeads = row.count;
    }
  }

  const followUpCounts = followUpAggResult[0] || {
    todaysFollowUps: 0,
    overdueFollowUps: 0,
  };

  return {
    summary: {
      totalActiveLeads,
      newLeads,
      openLeads,
      wonDeals,
      lostLeads,
      totalExpectedPipelineValue,
      totalWonDealValue,
      todaysFollowUps: followUpCounts.todaysFollowUps,
      overdueFollowUps: followUpCounts.overdueFollowUps,
    },
    leadSourceBreakdown: facet.sourceBreakdown,
    pipelineStageBreakdown,
    definitions: {
      totalExpectedPipelineValue:
        "Sum of expectedValue across non-archived OPEN leads (NEW, CONTACTED, INTERESTED, PROPOSAL_SENT). Excludes WON, LOST, and archived leads.",
      totalWonDealValue:
        "Sum of expectedValue across non-archived WON leads.",
      todaysFollowUps:
        "SCHEDULED follow-ups for non-archived leads falling between local start of today and start of tomorrow.",
      overdueFollowUps:
        "SCHEDULED follow-ups for non-archived leads scheduled before local start of today.",
    },
  };
};

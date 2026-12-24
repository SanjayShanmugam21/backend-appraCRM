import { Lead } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import {
  runInTransaction,
  createWithSession,
  escapeRegex,
} from "../utils/transaction.js";
import { ensureActiveTeamMember } from "./teamMember.service.js";
import { logLeadActivity } from "./activity.service.js";

const populateLeadRefs = (query) =>
  query
    .populate("owner", "name email phone isActive")
    .populate("createdBy", "name email");

/**
 * Reusable helper for Phases 6–8: fetches an existing non-archived lead.
 */
export const ensureActiveLead = async (leadId, session = null) => {
  const query = Lead.findById(leadId);
  if (session) query.session(session);
  const lead = await query;

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  if (lead.isArchived) {
    throw new ApiError(409, "Cannot modify an archived lead");
  }

  return lead;
};

export const createLead = async (payload, adminId) => {
  return runInTransaction(async (session) => {
    const owner = await ensureActiveTeamMember(payload.owner, session);

    const lead = await createWithSession(
      Lead,
      {
        contactName: payload.contactName,
        company: payload.company ?? "",
        phone: payload.phone,
        email: payload.email,
        source: payload.source ?? "Other",
        expectedValue: payload.expectedValue ?? 0,
        stage: "NEW",
        owner: owner._id,
        mainRequirement: payload.mainRequirement,
        requirement: payload.requirement ?? "",
        nextFollowUp: payload.nextFollowUp ?? null,
        createdBy: adminId,
        isArchived: false,
      },
      session
    );

    await logLeadActivity({
      leadId: lead._id,
      activityType: "LEAD_CREATED",
      description: `Lead "${lead.contactName}" created and assigned to ${owner.name}`,
      adminId,
      session,
    });

    const query = Lead.findById(lead._id);
    if (session) query.session(session);
    return populateLeadRefs(query).lean();
  });
};

export const listLeads = async ({
  search,
  stage,
  owner,
  source,
  mainRequirement,
  sortBy = "createdAt",
  sortOrder = "desc",
  page = 1,
  limit = 10,
}) => {
  const filter = { isArchived: false };

  if (stage) filter.stage = stage;
  if (owner) filter.owner = owner;
  if (mainRequirement) filter.mainRequirement = mainRequirement;
  if (source) {
    filter.source = new RegExp(`^${escapeRegex(source)}$`, "i");
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ contactName: regex }, { company: regex }, { phone: regex }];
  }

  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };
  const skip = (page - 1) * limit;

  const [leads, total] = await Promise.all([
    populateLeadRefs(Lead.find(filter).sort(sort).skip(skip).limit(limit)).lean(),
    Lead.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    leads,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

export const getLeadById = async (leadId) => {
  const lead = await populateLeadRefs(Lead.findById(leadId)).lean();

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  return lead;
};

export const updateLead = async (leadId, payload, adminId) => {
  return runInTransaction(async (session) => {
    const leadQuery = Lead.findById(leadId).populate("owner", "name");
    if (session) leadQuery.session(session);
    const lead = await leadQuery;

    if (!lead) {
      throw new ApiError(404, "Lead not found");
    }

    if (lead.isArchived) {
      throw new ApiError(409, "Cannot update an archived lead");
    }

    const updatedFields = [];
    let ownerChange = null;

    const scalarFields = [
      "contactName",
      "company",
      "phone",
      "source",
      "expectedValue",
      "mainRequirement",
      "requirement",
    ];

    for (const field of scalarFields) {
      if (payload[field] !== undefined && payload[field] !== lead[field]) {
        lead[field] = payload[field];
        updatedFields.push(field);
      }
    }

    if (payload.email !== undefined) {
      const nextEmail = payload.email === null ? undefined : payload.email;
      if (nextEmail !== lead.email) {
        lead.email = nextEmail;
        updatedFields.push("email");
      }
    }

    if (payload.nextFollowUp !== undefined) {
      const currentMs = lead.nextFollowUp ? lead.nextFollowUp.getTime() : null;
      const nextMs = payload.nextFollowUp
        ? payload.nextFollowUp.getTime()
        : null;
      if (currentMs !== nextMs) {
        lead.nextFollowUp = payload.nextFollowUp;
        updatedFields.push("nextFollowUp");
      }
    }

    if (payload.owner !== undefined) {
      const currentOwnerId = lead.owner?._id?.toString() || lead.owner?.toString();
      if (payload.owner !== currentOwnerId) {
        const newOwner = await ensureActiveTeamMember(payload.owner, session);
        const previousOwnerName = lead.owner?.name || "Unassigned";
        lead.owner = newOwner._id;
        ownerChange = { from: previousOwnerName, to: newOwner.name };
      }
    }

    if (updatedFields.length > 0 || ownerChange) {
      await lead.save(session ? { session } : undefined);
    }

    if (ownerChange) {
      await logLeadActivity({
        leadId: lead._id,
        activityType: "OWNER_CHANGED",
        description: `Owner changed from ${ownerChange.from} to ${ownerChange.to}`,
        adminId,
        session,
      });
    }

    if (updatedFields.length > 0) {
      await logLeadActivity({
        leadId: lead._id,
        activityType: "LEAD_UPDATED",
        description: `Updated lead details: ${updatedFields.join(", ")}`,
        adminId,
        session,
      });
    }

    const refreshedQuery = Lead.findById(lead._id);
    if (session) refreshedQuery.session(session);
    return populateLeadRefs(refreshedQuery).lean();
  });
};

export const archiveLead = async (leadId, adminId) => {
  return runInTransaction(async (session) => {
    const lead = await ensureActiveLead(leadId, session);

    lead.isArchived = true;
    await lead.save(session ? { session } : undefined);

    await logLeadActivity({
      leadId: lead._id,
      activityType: "LEAD_ARCHIVED",
      description: `Lead "${lead.contactName}" was archived`,
      adminId,
      session,
    });

    const refreshedQuery = Lead.findById(lead._id);
    if (session) refreshedQuery.session(session);
    return populateLeadRefs(refreshedQuery).lean();
  });
};

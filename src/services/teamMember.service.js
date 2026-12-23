import { TeamMember, Lead } from "../models/index.js";
import ApiError from "../utils/ApiError.js";

/**
 * Reusable helper for Phase 5+ (Leads): ensures owner exists and is active.
 */
export const ensureActiveTeamMember = async (memberId, session = null) => {
  const query = TeamMember.findById(memberId);
  if (session) query.session(session);
  const member = await query;

  if (!member) {
    throw new ApiError(404, "Assigned team member not found");
  }

  if (!member.isActive) {
    throw new ApiError(
      400,
      `Cannot assign lead to inactive team member: ${member.name}`
    );
  }

  return member;
};

const getAssignedLeadCountsMap = async (memberIds) => {
  if (!memberIds.length) return new Map();

  const rows = await Lead.aggregate([
    {
      $match: {
        owner: { $in: memberIds },
        isArchived: false,
      },
    },
    {
      $group: {
        _id: "$owner",
        count: { $sum: 1 },
      },
    },
  ]);

  return new Map(rows.map((row) => [row._id.toString(), row.count]));
};

export const listTeamMembers = async ({ activeOnly, isActive, search } = {}) => {
  const filter = {};

  if (activeOnly === "true" || isActive === "true") {
    filter.isActive = true;
  } else if (isActive === "false") {
    filter.isActive = false;
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const members = await TeamMember.find(filter).sort({ name: 1 }).lean();
  const countMap = await getAssignedLeadCountsMap(members.map((m) => m._id));

  return members.map((member) => ({
    ...member,
    assignedLeadsCount: countMap.get(member._id.toString()) || 0,
  }));
};

export const getTeamMemberById = async (memberId) => {
  const member = await TeamMember.findById(memberId).lean();

  if (!member) {
    throw new ApiError(404, "Team member not found");
  }

  const assignedLeadsCount = await Lead.countDocuments({
    owner: member._id,
    isArchived: false,
  });

  return {
    ...member,
    assignedLeadsCount,
  };
};

export const createTeamMember = async ({ name, email, phone }) => {
  const member = await TeamMember.create({
    name,
    email,
    phone: phone ?? "",
    isActive: true,
  });

  return {
    ...member.toJSON(),
    assignedLeadsCount: 0,
  };
};

export const updateTeamMember = async (memberId, payload) => {
  const member = await TeamMember.findById(memberId);

  if (!member) {
    throw new ApiError(404, "Team member not found");
  }

  if (payload.name !== undefined) member.name = payload.name;
  if (payload.phone !== undefined) member.phone = payload.phone;

  if (payload.email === null) {
    member.email = undefined;
  } else if (payload.email !== undefined) {
    member.email = payload.email;
  }

  await member.save();

  const assignedLeadsCount = await Lead.countDocuments({
    owner: member._id,
    isArchived: false,
  });

  return {
    ...member.toJSON(),
    assignedLeadsCount,
  };
};

export const updateTeamMemberStatus = async (memberId, { isActive }) => {
  const member = await TeamMember.findById(memberId);

  if (!member) {
    throw new ApiError(404, "Team member not found");
  }

  // Prevent deactivating a team member who still owns active (non-archived) leads
  if (isActive === false && member.isActive === true) {
    const activeLeadCount = await Lead.countDocuments({
      owner: member._id,
      isArchived: false,
    });

    if (activeLeadCount > 0) {
      throw new ApiError(
        409,
        `Cannot deactivate ${member.name} because ${activeLeadCount} active lead(s) are still assigned. Please reassign them first.`
      );
    }
  }

  member.isActive = isActive;
  await member.save();

  const assignedLeadsCount = await Lead.countDocuments({
    owner: member._id,
    isArchived: false,
  });

  return {
    ...member.toJSON(),
    assignedLeadsCount,
  };
};

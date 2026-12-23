import * as teamMemberService from "../services/teamMember.service.js";
import { sendSuccess } from "../utils/response.js";

export const listTeamMembers = async (req, res) => {
  const teamMembers = await teamMemberService.listTeamMembers(
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Team members fetched successfully",
    data: { teamMembers },
  });
};

export const getTeamMember = async (req, res) => {
  const teamMember = await teamMemberService.getTeamMemberById(
    req.validated.params.id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Team member fetched successfully",
    data: { teamMember },
  });
};

export const createTeamMember = async (req, res) => {
  const teamMember = await teamMemberService.createTeamMember(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Team member created successfully",
    data: { teamMember },
  });
};

export const updateTeamMember = async (req, res) => {
  const teamMember = await teamMemberService.updateTeamMember(
    req.validated.params.id,
    req.body
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Team member updated successfully",
    data: { teamMember },
  });
};

export const updateTeamMemberStatus = async (req, res) => {
  const teamMember = await teamMemberService.updateTeamMemberStatus(
    req.validated.params.id,
    req.body
  );

  const action = teamMember.isActive ? "activated" : "deactivated";
  return sendSuccess(res, {
    statusCode: 200,
    message: `Team member ${action} successfully`,
    data: { teamMember },
  });
};

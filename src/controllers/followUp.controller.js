import * as followUpService from "../services/followUp.service.js";
import { sendSuccess } from "../utils/response.js";

export const listFollowUps = async (req, res) => {
  const followUps = await followUpService.listFollowUps(req.validated.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Follow-ups fetched successfully",
    data: { followUps },
  });
};

export const createFollowUp = async (req, res) => {
  const followUp = await followUpService.createFollowUp(
    req.body,
    req.admin._id
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Follow-up scheduled successfully",
    data: { followUp },
  });
};

export const updateFollowUp = async (req, res) => {
  const followUp = await followUpService.updateFollowUp(
    req.validated.params.id,
    req.body,
    req.admin._id
  );

  const isCancelled = followUp.status === "CANCELLED";
  return sendSuccess(res, {
    statusCode: 200,
    message: isCancelled
      ? "Follow-up cancelled successfully"
      : "Follow-up updated successfully",
    data: { followUp },
  });
};

export const completeFollowUp = async (req, res) => {
  const followUp = await followUpService.completeFollowUp(
    req.validated.params.id,
    req.admin._id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Follow-up marked as completed",
    data: { followUp },
  });
};

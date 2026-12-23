import * as pipelineService from "../services/pipeline.service.js";
import { sendSuccess } from "../utils/response.js";

export const updateStage = async (req, res) => {
  const lead = await pipelineService.updateLeadStage(
    req.validated.params.id,
    req.body,
    req.admin._id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Lead stage updated successfully",
    data: { lead },
  });
};

export const getPipeline = async (_req, res) => {
  const pipeline = await pipelineService.getPipelineBoard();

  return sendSuccess(res, {
    statusCode: 200,
    message: "Pipeline fetched successfully",
    data: pipeline,
  });
};

import * as leadService from "../services/lead.service.js";
import { sendSuccess } from "../utils/response.js";

export const createLead = async (req, res) => {
  const lead = await leadService.createLead(req.body, req.admin._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: "Lead created successfully",
    data: { lead },
  });
};

export const listLeads = async (req, res) => {
  const result = await leadService.listLeads(req.validated.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Leads fetched successfully",
    data: result,
  });
};

export const getLead = async (req, res) => {
  const lead = await leadService.getLeadById(req.validated.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Lead fetched successfully",
    data: { lead },
  });
};

export const updateLead = async (req, res) => {
  const lead = await leadService.updateLead(
    req.validated.params.id,
    req.body,
    req.admin._id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Lead updated successfully",
    data: { lead },
  });
};

export const archiveLead = async (req, res) => {
  const lead = await leadService.archiveLead(
    req.validated.params.id,
    req.admin._id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Lead archived successfully",
    data: { lead },
  });
};

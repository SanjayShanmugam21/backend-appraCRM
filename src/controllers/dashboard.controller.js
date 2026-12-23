import * as dashboardService from "../services/dashboard.service.js";
import { sendSuccess } from "../utils/response.js";

export const getDashboard = async (_req, res) => {
  const dashboard = await dashboardService.getDashboardStats();

  return sendSuccess(res, {
    statusCode: 200,
    message: "Dashboard statistics fetched successfully",
    data: dashboard,
  });
};

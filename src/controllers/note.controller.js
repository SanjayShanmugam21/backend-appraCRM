import * as noteService from "../services/note.service.js";
import * as activityService from "../services/activity.service.js";
import { sendSuccess } from "../utils/response.js";

export const getNotes = async (req, res) => {
  const notes = await noteService.getLeadNotes(req.validated.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: "Lead notes fetched successfully",
    data: { notes },
  });
};

export const addNote = async (req, res) => {
  const note = await noteService.addLeadNote(
    req.validated.params.id,
    req.body,
    req.admin._id
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: "Note added successfully",
    data: { note },
  });
};

export const getActivities = async (req, res) => {
  const activities = await activityService.getLeadActivities(
    req.validated.params.id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Lead activities fetched successfully",
    data: { activities },
  });
};

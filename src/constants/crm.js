export const LEAD_STAGES = Object.freeze([
  "NEW",
  "CONTACTED",
  "INTERESTED",
  "PROPOSAL_SENT",
  "WON",
  "LOST",
]);

export const MAIN_REQUIREMENTS = Object.freeze([
  "Website Development",
  "Mobile App Development",
  "E-commerce Website",
  "Digital Marketing",
  "UI/UX Design",
  "Software Development",
  "Other",
]);

export const OPEN_LEAD_STAGES = Object.freeze([
  "NEW",
  "CONTACTED",
  "INTERESTED",
  "PROPOSAL_SENT",
]);

export const FOLLOW_UP_STATUSES = Object.freeze([
  "SCHEDULED",
  "COMPLETED",
  "CANCELLED",
]);

export const ACTIVITY_TYPES = Object.freeze([
  "LEAD_CREATED",
  "LEAD_UPDATED",
  "OWNER_CHANGED",
  "STAGE_CHANGED",
  "LEAD_ARCHIVED",
  "NOTE_ADDED",
  "FOLLOW_UP_CREATED",
  "FOLLOW_UP_UPDATED",
  "FOLLOW_UP_COMPLETED",
  "FOLLOW_UP_CANCELLED",
]);

// Basic, practical email regex shared across models
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

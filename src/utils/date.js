/**
 * Returns non-overlapping day boundaries for follow-up buckets
 * (shared between Phase 7 Follow-ups and Phase 9 Dashboard).
 *
 * - overdue:  status === "SCHEDULED" && scheduledAt < startOfToday
 * - today:    status === "SCHEDULED" && startOfToday <= scheduledAt < startOfTomorrow
 * - upcoming: status === "SCHEDULED" && scheduledAt >= startOfTomorrow
 */
export const getDayBounds = (now = new Date()) => {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  return { startOfToday, startOfTomorrow };
};

export const classifyFollowUpBucket = (followUp, bounds = getDayBounds()) => {
  if (followUp.status !== "SCHEDULED") return null;
  const ts = new Date(followUp.scheduledAt).getTime();

  if (ts < bounds.startOfToday.getTime()) return "overdue";
  if (ts < bounds.startOfTomorrow.getTime()) return "today";
  return "upcoming";
};

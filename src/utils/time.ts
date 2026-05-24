import type { InterviewSession } from "../types/index.js";

export function getElapsedSeconds(session: InterviewSession): number {
  const start = new Date(session.startTime).getTime();
  const end = session.endTime ? new Date(session.endTime).getTime() : Date.now();
  return Math.floor((end - start) / 1000);
}

export function getTimeRemainingSeconds(session: InterviewSession): number {
  const remaining = session.maxDurationSeconds - getElapsedSeconds(session);
  return Math.max(0, remaining);
}

export function isInterviewExpired(session: InterviewSession): boolean {
  return getTimeRemainingSeconds(session) <= 0;
}

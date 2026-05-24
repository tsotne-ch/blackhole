import type { InterviewSession } from "../types/index.js";

/** Strip HR-only evaluation data before sending to candidates. */
export function sanitizeSessionForCandidate(
  session: InterviewSession,
): Omit<
  InterviewSession,
  | "evaluation"
  | "score"
  | "strengths"
  | "weaknesses"
  | "recommendation"
  | "resumeText"
> & { evaluation: null; score: null; strengths: null; weaknesses: null; recommendation: null } {
  const { evaluation, score, strengths, weaknesses, recommendation, resumeText, ...rest } =
    session;
  void evaluation;
  void score;
  void strengths;
  void weaknesses;
  void recommendation;
  void resumeText;

  return {
    ...rest,
    resumeSummary: session.resumeSummary
      ? { ...session.resumeSummary, rawExcerpt: "" }
      : null,
    evaluation: null,
    score: null,
    strengths: null,
    weaknesses: null,
    recommendation: null,
  };
}

export const CANDIDATE_GOODBYE_MESSAGE =
  "That concludes your interview for today. Thank you for your time and thoughtful responses. Our HR team will review your session and contact you regarding your application status. Goodbye.";

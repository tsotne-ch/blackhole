import type { InterviewSession, QuestionCategory } from "../types/index.js";

export function getCandidateFirstName(
  session: Pick<InterviewSession, "candidateFirstName" | "candidateName">,
): string {
  const fromField = session.candidateFirstName?.trim();
  if (fromField) return fromField;
  const first = session.candidateName.trim().split(/\s+/)[0];
  return first || "there";
}

/** Ensure intro/motivation/wrap-up questions use the candidate's first name when missing. */
export function ensureFirstNameInQuestion(
  session: Pick<InterviewSession, "candidateFirstName" | "candidateName">,
  category: QuestionCategory,
  text: string,
  fallbackWhenEmpty: string,
): string {
  const first = getCandidateFirstName(session);
  if (new RegExp(`\\b${escapeRegExp(first)}\\b`, "i").test(text)) return text;

  const trimmed = text.trim();
  if (!trimmed) return fallbackWhenEmpty;

  if (category === "intro") {
    const rest = trimmed.replace(/^to start[,\s—-]*/i, "").replace(/^tell me/i, "tell me");
    return `Hi ${first}, to start — ${rest.charAt(0).toLowerCase()}${rest.slice(1)}`;
  }
  if (category === "motivation") {
    return `${first}, ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
  }
  if (category === "wrap_up") {
    return `Thanks for your time today, ${first} — ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
  }

  return text;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

import type { AdaptiveLevel, InterviewSession, InternRole } from "../types/index.js";

const TECHNICAL_ROLES: InternRole[] = [
  "Frontend Intern",
  "Backend Intern",
  "Full Stack Intern",
  "Data Analyst Intern",
];

const STRUGGLE_PATTERNS = [
  /\bno clue\b/i,
  /\bno idea\b/i,
  /\bdon'?t know (anything )?(about )?(tech|technology|coding|programming|react|sql|api)/i,
  /\bnot (really )?(technical|a tech person)\b/i,
  /\bnever (coded|programmed|used react)\b/i,
  /\bi'?m lost\b/i,
  /\bno experience (with|in) (tech|coding|programming)/i,
  /\bhaven'?t (really )?done (any )?(coding|programming)/i,
];

const DONE_WITH_QUESTIONS_PATTERNS = [
  /\bno (more )?questions\b/i,
  /\bi'?m good\b/i,
  /\bthat'?s all\b/i,
  /\bnothing (else|for me)\b/i,
  /\ball set\b/i,
  /\bno thanks\b/i,
];

export function isTechnicalRole(role: InternRole): boolean {
  return TECHNICAL_ROLES.includes(role);
}

export function detectStruggle(answerText: string): boolean {
  return STRUGGLE_PATTERNS.some((p) => p.test(answerText));
}

export function wantsNoMoreQuestions(answerText: string): boolean {
  return DONE_WITH_QUESTIONS_PATTERNS.some((p) => p.test(answerText));
}

export function buildContextSummaryFromAnswers(session: InterviewSession): string {
  if (!session.answers.length) return "";

  const snippets = session.answers.map((a, i) => {
    const excerpt = a.answerText.slice(0, 280);
    return `Q${i + 1}: ${a.questionText.slice(0, 100)} → "${excerpt}"`;
  });

  return snippets.join("\n");
}

export function mergeContextSummary(
  existing: string,
  latestQuestion: string,
  latestAnswer: string,
): string {
  const line = `• ${latestQuestion.slice(0, 80)}… → "${latestAnswer.slice(0, 200)}"`;
  const merged = existing ? `${existing}\n${line}` : line;
  return merged.slice(-2000);
}

export function nextAdaptiveLevel(
  current: AdaptiveLevel,
  answerText: string,
  role: InternRole,
): AdaptiveLevel {
  if (!detectStruggle(answerText)) return current;
  if (current === "struggling") return "struggling";
  if (isTechnicalRole(role)) return "struggling";
  return "simplified";
}

export const END_CALL_HINT =
  "Whenever you're ready to finish, you can click the End Call button on your screen.";

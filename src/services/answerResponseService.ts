import type { InterviewQuestion, InterviewSession } from "../types/index.js";
import type { AdaptiveLevel } from "../types/index.js";
import { companyFaqEntries, novaCircuitProfile } from "../data/company.js";
import { generateJson } from "./openaiService.js";
import {
  buildFactualSpokenReply,
  gradeFactualAnswer,
  isGradableFactualQuestion,
} from "./factualAnswerService.js";
import type { FactualGrade } from "../types/index.js";
import {
  detectStruggle,
  isTechnicalRole,
  wantsNoMoreQuestions,
  END_CALL_HINT,
} from "../utils/sessionContext.js";
import { getCandidateFirstName } from "../utils/candidateName.js";

export type AnswerAction = "next_question" | "respond_and_stay" | "end_interview";

export interface AnswerAnalysis {
  action: AnswerAction;
  reply: string;
  adaptiveLevel?: AdaptiveLevel;
  contextSummary?: string;
  factualGrade?: FactualGrade;
}

const END_INTERVIEW_PATTERNS = [
  /\b(end|stop|finish|leave|quit)\b.*\b(interview|call|session)\b/i,
  /\b(i'?d like to|i want to|can we|let'?s)\b.*\b(end|stop|finish|wrap up|leave)\b/i,
  /\b(i'?m|i am)\s+done\b/i,
  /\bwrap\s+up\b/i,
];

const QUESTION_PATTERNS = [
  /^(what|how|why|when|where|who|can|could|would|is|are|do|does|did)\b/i,
  /\?$/,
  /\bhow long\b/i,
  /\bhow much time\b/i,
  /\bcan you (repeat|say that again|clarify)\b/i,
  /\bwhat (is|does|do)\b.*\b(novacircuit|company|role|position)\b/i,
  /\brepeat (the |that )?question\b/i,
  /\bsay that again\b/i,
];

const REPEAT_PATTERNS = [
  /\brepeat\b/i,
  /\bsay (that |it )?again\b/i,
  /\bdidn'?t (catch|hear|understand)\b/i,
  /\bcan you clarify\b/i,
  /\bwhat was the question\b/i,
];

function wantsToEndInterview(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (t.length < 3) return false;
  return END_INTERVIEW_PATTERNS.some((p) => p.test(text));
}

function looksLikeCandidateQuestion(text: string): boolean {
  const t = text.trim();
  if (t.length < 4) return false;
  if (REPEAT_PATTERNS.some((p) => p.test(t))) return true;
  if (QUESTION_PATTERNS.some((p) => p.test(t))) return true;
  return t.includes("?");
}

function matchFaqSnippet(text: string): string | null {
  const lower = text.toLowerCase();
  for (const entry of companyFaqEntries) {
    for (const pattern of entry.questionPatterns) {
      if (lower.includes(pattern.replace(/[^a-z0-9\s]/g, " ").trim())) {
        return entry.answer;
      }
    }
  }
  if (/novacircuit|company|what do you do/.test(lower)) {
    return companyFaqEntries.find((e) => e.id === "what-we-do")?.answer ?? null;
  }
  if (/remote|hybrid|wfh/.test(lower)) {
    return companyFaqEntries.find((e) => e.id === "remote")?.answer ?? null;
  }
  if (/how long|how much time|minutes/.test(lower)) {
    return "We're keeping this brief — just a few questions, then you can ask me anything before we close.";
  }
  return null;
}

function struggleReply(session: InterviewSession): AnswerAnalysis {
  const role = session.selectedRole;

  if (isTechnicalRole(role)) {
    return {
      action: "next_question",
      reply:
        "I appreciate your honesty — that's important. For this role we do need some comfort with technology; it doesn't have to be expert-level, but the basics matter. I'll ask a couple simpler things, and if it doesn't feel like the right fit, you can end the call anytime using the End Call button.",
      adaptiveLevel: "struggling",
    };
  }

  return {
    action: "next_question",
    reply:
      "That's okay — thanks for being upfront with me. I'll keep my questions a bit lighter from here.",
    adaptiveLevel: "simplified",
  };
}

function fallbackQuickReply(
  session: InterviewSession,
  question: InterviewQuestion,
  answerText: string,
): string {
  const faq = matchFaqSnippet(answerText);
  if (faq) return faq.length > 220 ? `${faq.slice(0, 220)}…` : faq;

  if (REPEAT_PATTERNS.some((p) => p.test(answerText))) {
    return `Of course. ${question.text}`;
  }

  if (/how long|how much time|minutes left/i.test(answerText)) {
    return "We're in the home stretch — a couple more items, then you can ask me anything. " + END_CALL_HINT;
  }

  if (/role|position|intern/i.test(answerText)) {
    return `You're interviewing for the ${session.selectedRole} role at ${novaCircuitProfile.name}.`;
  }

  if (question.category === "candidate_qa" && wantsNoMoreQuestions(answerText)) {
    return `Perfect — no problem at all. ${END_CALL_HINT} Otherwise, I'm happy to answer one more thing if something comes to mind.`;
  }

  return "Good question — briefly: happy to help. Take your time, and we can continue when you're ready.";
}

async function generateQuickReply(
  session: InterviewSession,
  question: InterviewQuestion,
  answerText: string,
): Promise<string> {
  const fallback = fallbackQuickReply(session, question, answerText);
  const prior = session.answers
    .map((a, i) => `${i + 1}. Q: ${a.questionText}\n   A: ${a.answerText}`)
    .join("\n");

  const firstName = getCandidateFirstName(session);
  const result = await generateJson<{ reply: string }>(
    `You are a friendly NovaCircuit interviewer in a live voice interview.
The candidate said something — respond in ONE or TWO short spoken sentences like a real person.
Their first name is ${firstName} — use it occasionally when it sounds natural, not every time.
Include a brief natural comment when appropriate.
Use what they said earlier in the interview if relevant.
Current question: "${question.text}"
Candidate just said: "${answerText}"
Prior conversation:
${prior || "none"}
Memory notes: ${session.contextSummary || "none"}
${question.category === "candidate_qa" ? `If they have no more questions, remind them gently: ${END_CALL_HINT}` : ""}

Return JSON: { "reply": "..." }`,
    { reply: fallback },
  );

  const reply = result.reply?.trim();
  return reply && reply.length > 2 ? reply : fallback;
}

async function generateAcknowledgement(
  session: InterviewSession,
  question: InterviewQuestion,
  answerText: string,
): Promise<string> {
  const prior = session.answers
    .slice(-3)
    .map((a) => `Q: ${a.questionText}\nA: ${a.answerText}`)
    .join("\n");

  const fallback = buildFallbackAck(answerText);

  const firstName = getCandidateFirstName(session);
  const result = await generateJson<{ reply: string }>(
    `You are a warm NovaCircuit interviewer. The candidate just answered your question.
Their first name is ${firstName} — you may use it once if it fits naturally.
Give a SHORT spoken reply (1-2 sentences): acknowledge what they said, add ONE brief human comment if natural (e.g. "that's a nice example", "I hear you", "makes sense").
Optionally connect to something they said earlier from memory.
Do NOT ask the next question yet.
Question was: "${question.text}"
Their answer: "${answerText}"
Earlier context: ${session.contextSummary || prior || "none"}

Return JSON: { "reply": "..." }`,
    { reply: fallback },
  );

  return result.reply?.trim() || fallback;
}

function buildFallbackAck(answerText: string): string {
  const wordCount = answerText.split(/\s+/).filter(Boolean).length;
  const comments = [
    "Thanks — that's helpful.",
    "Got it, appreciate you sharing that.",
    "Makes sense — thank you.",
    "I hear you — thanks for explaining that.",
    "That's a good point — thanks.",
    "Understood — I appreciate the detail.",
  ];
  const base = comments[Math.floor(Math.random() * comments.length)]!;
  if (wordCount < 8) return `${base} Feel free to add a bit more if you'd like.`;
  if (wordCount > 100) return `${base} That was a solid walkthrough.`;
  return base;
}

export async function analyzeAnswer(
  session: InterviewSession,
  question: InterviewQuestion,
  answerText: string,
): Promise<AnswerAnalysis> {
  const text = answerText.trim();

  if (!text) {
    return {
      action: "respond_and_stay",
      reply: "No rush — I'm listening whenever you're ready.",
    };
  }

  if (wantsToEndInterview(text)) {
    const firstName = getCandidateFirstName(session);
    return {
      action: "end_interview",
      reply: `Of course, ${firstName} — we can wrap up here. Thank you for your time today. Our HR team will review your interview and reach out about your status. Goodbye, and take care.`,
    };
  }

  if (question.category === "candidate_qa" && wantsNoMoreQuestions(text)) {
    return {
      action: "next_question",
      reply: `Sounds good — thanks for asking what you needed. ${END_CALL_HINT}`,
    };
  }

  if (REPEAT_PATTERNS.some((p) => p.test(text))) {
    return {
      action: "respond_and_stay",
      reply: `Sure, no problem. ${question.text}`,
    };
  }

  if (looksLikeCandidateQuestion(text) || question.category === "candidate_qa") {
    const reply = await generateQuickReply(session, question, text);
    return { action: "respond_and_stay", reply };
  }

  if (detectStruggle(text)) {
    return struggleReply(session);
  }

  let factualGrade: FactualGrade | undefined;
  let reply: string;

  if (isGradableFactualQuestion(question)) {
    factualGrade = await gradeFactualAnswer(session, question, text);
    const factualReply = buildFactualSpokenReply(factualGrade);
    if (factualReply) {
      reply = factualReply;
    } else {
      reply = await generateAcknowledgement(session, question, text);
    }
  } else {
    reply = await generateAcknowledgement(session, question, text);
  }

  return {
    action: "next_question",
    reply,
    factualGrade,
    adaptiveLevel: detectStruggle(text)
      ? nextLevelFromStruggle(session, text)
      : session.adaptiveLevel,
  };
}

function nextLevelFromStruggle(
  session: InterviewSession,
  text: string,
): AdaptiveLevel {
  if (detectStruggle(text) && isTechnicalRole(session.selectedRole)) {
    return "struggling";
  }
  if (detectStruggle(text)) return "simplified";
  return session.adaptiveLevel;
}

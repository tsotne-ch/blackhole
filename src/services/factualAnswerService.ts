import type {
  FactualGrade,
  InterviewQuestion,
  InterviewSession,
  QuestionCategory,
} from "../types/index.js";
import { generateJson } from "./openaiService.js";

const FACTUAL_CATEGORIES: QuestionCategory[] = ["technical", "coding"];

const FACTUAL_QUESTION_HINTS = [
  /\bwhat (hook|is the|are the|does|do)\b/i,
  /\bwhich (hook|library|framework|method|api)\b/i,
  /\bname (the|a)\b/i,
  /\btrue or false\b/i,
  /\buseState\b|\buseEffect\b|\buseReducer\b/i,
  /\bsql\b.*\b(select|join|where)\b/i,
  /\bhttp (method|verb|status)\b/i,
  /\bdifference between\b/i,
  /\bprimary key\b/i,
  /\brest\b.*\b(stand for|mean)\b/i,
];

export function isGradableFactualQuestion(question: InterviewQuestion): boolean {
  if (!FACTUAL_CATEGORIES.includes(question.category)) return false;
  const text = question.text;
  return FACTUAL_QUESTION_HINTS.some((p) => p.test(text)) || /\?/.test(text);
}

function fallbackGrade(
  question: InterviewQuestion,
  answerText: string,
): FactualGrade {
  const q = question.text.toLowerCase();
  const a = answerText.toLowerCase();

  if (/usestate|state.*hook|hook.*state/.test(q)) {
    const correct = /usestate/.test(a) && !/useeffect|usereducer|usecontext/.test(a);
    return {
      isFactual: true,
      hasDefinitiveAnswer: true,
      isCorrect: correct,
      expectedAnswer: "useState",
      briefFeedback: correct
        ? "Correct — useState is the standard hook for local component state in React."
        : "For managing local component state in React, the answer is useState.",
    };
  }

  if (/useeffect/.test(q)) {
    const correct = /useeffect/.test(a);
    return {
      isFactual: true,
      hasDefinitiveAnswer: true,
      isCorrect: correct,
      expectedAnswer: "useEffect",
      briefFeedback: correct
        ? "Right — useEffect handles side effects after render."
        : "That would be useEffect — it runs side effects after React renders.",
    };
  }

  return {
    isFactual: true,
    hasDefinitiveAnswer: false,
    isCorrect: null,
    expectedAnswer: null,
    briefFeedback: null,
  };
}

export async function gradeFactualAnswer(
  session: InterviewSession,
  question: InterviewQuestion,
  answerText: string,
): Promise<FactualGrade> {
  if (!isGradableFactualQuestion(question)) {
    return {
      isFactual: false,
      hasDefinitiveAnswer: false,
      isCorrect: null,
      expectedAnswer: null,
      briefFeedback: null,
    };
  }

  const fallback = fallbackGrade(question, answerText);

  const result = await generateJson<FactualGrade>(
    `You grade internship interview answers that have a clear right or wrong.
Role: ${session.selectedRole}
Question: "${question.text}"
Candidate answer: "${answerText}"

If this is NOT a factual question with a definitive answer (e.g. opinion, experience story), set isFactual false.
If it IS factual (e.g. "what hook for state in React?" → useState), set isFactual true, hasDefinitiveAnswer true, judge isCorrect, give expectedAnswer, and briefFeedback for the interviewer to say aloud (1-2 sentences). If wrong, gently state the correct answer.

Return JSON:
{
  "isFactual": boolean,
  "hasDefinitiveAnswer": boolean,
  "isCorrect": boolean | null,
  "expectedAnswer": "string or null",
  "briefFeedback": "string or null"
}`,
    fallback,
  );

  return {
    isFactual: result.isFactual ?? fallback.isFactual,
    hasDefinitiveAnswer: result.hasDefinitiveAnswer ?? fallback.hasDefinitiveAnswer,
    isCorrect: result.isCorrect ?? fallback.isCorrect,
    expectedAnswer: result.expectedAnswer ?? fallback.expectedAnswer,
    briefFeedback: result.briefFeedback ?? fallback.briefFeedback,
  };
}

export function buildFactualSpokenReply(grade: FactualGrade): string | null {
  if (!grade.isFactual || !grade.hasDefinitiveAnswer) return null;

  if (grade.isCorrect) {
    const praise = [
      "That's right — nice.",
      "Exactly — good catch.",
      "Correct — well done.",
    ];
    const prefix = praise[Math.floor(Math.random() * praise.length)]!;
    if (grade.expectedAnswer) {
      return `${prefix} ${grade.briefFeedback ?? `Yes, ${grade.expectedAnswer}.`}`;
    }
    return grade.briefFeedback ?? prefix;
  }

  if (grade.isCorrect === false) {
    const correction = grade.expectedAnswer
      ? `Not quite — the answer is ${grade.expectedAnswer}.`
      : "Not quite.";
    const tail = grade.briefFeedback ?? "Worth knowing for this role.";
    return `${correction} ${tail}`;
  }

  return null;
}

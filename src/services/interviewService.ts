import { v4 as uuidv4 } from "uuid";
import type {
  AnswerResponse,
  FinalEvaluation,
  InternRole,
  InterviewAnswer,
  InterviewQuestion,
  InterviewSession,
  NextQuestionResponse,
  QuestionCategory,
  ResumeSummary,
} from "../types/index.js";
import { sessionStore } from "../storage/sessionStore.js";
import { AppError, assertFound } from "../utils/errors.js";
import {
  buildResumeSummary,
  extractTextFromResume,
} from "../utils/resumeParser.js";
import {
  getElapsedSeconds,
  getTimeRemainingSeconds,
  isInterviewExpired,
} from "../utils/time.js";
import {
  buildEvaluationUserPrompt,
  buildQuestionPlan,
  buildQuestionUserPrompt,
  fallbackQuestionForSession,
} from "../prompts/interviewPrompts.js";
import { generateJson, generateQuestionText } from "./openaiService.js";
import { analyzeAnswer } from "./answerResponseService.js";
import type { UserRecord } from "../storage/userStore.js";
import { mergeContextSummary, nextAdaptiveLevel } from "../utils/sessionContext.js";
import { interviewRepository } from "../storage/interviewRepository.js";
import { ensureFirstNameInQuestion } from "../utils/candidateName.js";

const MAX_DURATION_SECONDS = 480;

export function startInterviewForUser(user: UserRecord): InterviewSession {
  const candidateFirstName = user.firstName.trim();
  const candidateName = `${candidateFirstName} ${user.lastName}`.trim();
  const candidateEmail = user.email ?? `${user.username}@blackhole.local`;
  const resumeText = user.resumeText;
  const resumeSummary = buildResumeSummary(resumeText, user.position);

  const session: InterviewSession = {
    sessionId: uuidv4(),
    userId: user.id,
    candidateName,
    candidateFirstName,
    candidateEmail,
    selectedRole: user.position,
    resumeText,
    resumeSummary,
    currentQuestionIndex: 0,
    questions: [],
    answers: [],
    transcript: [],
    startTime: new Date().toISOString(),
    endTime: null,
    maxDurationSeconds: MAX_DURATION_SECONDS,
    completed: false,
    score: null,
    strengths: null,
    weaknesses: null,
    recommendation: null,
    evaluation: null,
    adaptiveLevel: "normal",
    contextSummary: "",
  };

  const created = sessionStore.create(session);
  void interviewRepository.upsertSession(created);
  return created;
}

export function assertSessionOwner(session: InterviewSession, userId: string): void {
  if (session.userId && session.userId !== userId) {
    throw new AppError("Not authorized for this interview session", 403, "FORBIDDEN");
  }
}

export async function uploadResume(
  sessionId: string,
  file: { buffer: Buffer; mimetype: string; originalname: string },
): Promise<{ session: InterviewSession; resumeSummary: ResumeSummary }> {
  const session = assertFound(sessionStore.get(sessionId), "Interview session not found");

  if (session.completed) {
    throw new AppError("Interview is already completed", 400, "SESSION_COMPLETED");
  }

  const resumeText = await extractTextFromResume(
    file.buffer,
    file.mimetype,
    file.originalname,
  );

  if (!resumeText || resumeText.length < 20) {
    throw new AppError(
      "Could not extract enough text from the resume. Try a different file.",
      400,
      "RESUME_EMPTY",
    );
  }

  const resumeSummary = buildResumeSummary(resumeText, session.selectedRole);

  const updated = sessionStore.update(sessionId, (s) => ({
    ...s,
    resumeText,
    resumeSummary,
  }));

  return {
    session: assertFound(updated, "Failed to update session"),
    resumeSummary,
  };
}

export async function getNextQuestion(sessionId: string): Promise<NextQuestionResponse> {
  const session = assertFound(sessionStore.get(sessionId), "Interview session not found");

  if (session.completed) {
    return buildCompletedResponse(session, "Interview already completed.");
  }

  if (isInterviewExpired(session)) {
    const finished = await finishInterview(sessionId);
    return {
      sessionId,
      completed: true,
      timeRemainingSeconds: 0,
      question: null,
      message:
        "Time is up. The interview will now conclude.",
    };
  }

  const plan = buildQuestionPlan(session);
  const index = session.currentQuestionIndex;

  if (index >= plan.length) {
    return {
      sessionId,
      completed: false,
      timeRemainingSeconds: getTimeRemainingSeconds(session),
      question: null,
      message: "No more planned questions. Submit your last answer and call /finish.",
    };
  }

  const category = plan[index]!;

  if (category === "candidate_qa" || category === "wrap_up") {
    const wrapQuestion = createQuestion(
      fallbackQuestionForSession(session, category),
      category,
    );

    const withWrap = sessionStore.update(sessionId, (s) => {
      const transcript = [...s.transcript, { question: wrapQuestion }];
      return {
        ...s,
        questions: [...s.questions, wrapQuestion],
        currentQuestionIndex: s.currentQuestionIndex + 1,
        transcript,
      };
    });

    return {
      sessionId,
      completed: false,
      timeRemainingSeconds: getTimeRemainingSeconds(
        assertFound(withWrap, "Failed to update session"),
      ),
      question: wrapQuestion,
      message: category === "candidate_qa" ? "Your turn to ask questions." : "Final wrap-up.",
    };
  }

  const userPrompt = buildQuestionUserPrompt(session, category);
  const fallbackText = fallbackQuestionForSession(session, category);
  const rawText = await generateQuestionText(userPrompt, category, fallbackText);
  const text = ensureFirstNameInQuestion(session, category, rawText, fallbackText);
  const question = createQuestion(text, category);

  const updated = sessionStore.update(sessionId, (s) => ({
    ...s,
    questions: [...s.questions, question],
    currentQuestionIndex: s.currentQuestionIndex + 1,
    transcript: [...s.transcript, { question }],
  }));

  const current = assertFound(updated, "Failed to update session");

  return {
    sessionId,
    completed: false,
    timeRemainingSeconds: getTimeRemainingSeconds(current),
    question,
    questionNumber: current.currentQuestionIndex,
    totalQuestions: plan.length,
  };
}

export async function submitAnswer(input: {
  sessionId: string;
  questionId: string;
  answerText: string;
  answerDurationSeconds?: number;
}): Promise<AnswerResponse> {
  const session = assertFound(sessionStore.get(input.sessionId), "Interview session not found");

  if (session.completed) {
    throw new AppError("Interview is already completed", 400, "SESSION_COMPLETED");
  }

  if (isInterviewExpired(session)) {
    throw new AppError(
      "Interview time has expired. Call POST /api/interview/finish.",
      400,
      "TIME_EXPIRED",
    );
  }

  const question = session.questions.find((q) => q.id === input.questionId);
  if (!question) {
    throw new AppError("Question not found in this session", 404, "QUESTION_NOT_FOUND");
  }

  const answerText = input.answerText.trim();
  const analysis = await analyzeAnswer(session, question, answerText);

  const shouldSaveAnswer =
    analysis.action === "next_question" || analysis.action === "end_interview";

  if (shouldSaveAnswer && answerText) {
    const answer: InterviewAnswer = {
      questionId: question.id,
      questionText: question.text,
      answerText,
      answeredAt: new Date().toISOString(),
      answerDurationSeconds: input.answerDurationSeconds,
      factualGrade: analysis.factualGrade,
    };

    sessionStore.update(input.sessionId, (s) => {
      const transcript = s.transcript.map((entry) =>
        entry.question.id === question.id && !entry.answer
          ? { ...entry, answer }
          : entry,
      );

      const hasEntry = s.transcript.some((e) => e.question.id === question.id);
      const mergedTranscript = hasEntry
        ? transcript
        : [...s.transcript, { question, answer }];

      return {
        ...s,
        answers: [...s.answers.filter((a) => a.questionId !== question.id), answer],
        transcript: mergedTranscript,
      };
    });
  }

  let updated = assertFound(
    sessionStore.get(input.sessionId),
    "Interview session not found",
  );

  if (shouldSaveAnswer && answerText) {
    const newSummary = mergeContextSummary(
      updated.contextSummary,
      question.text,
      answerText,
    );
    const newAdaptive =
      analysis.adaptiveLevel ??
      nextAdaptiveLevel(updated.adaptiveLevel, answerText, updated.selectedRole);

    const patched = sessionStore.update(input.sessionId, (s) => ({
      ...s,
      contextSummary: newSummary,
      adaptiveLevel: newAdaptive,
    }));
    if (patched) updated = patched;
  } else if (analysis.adaptiveLevel) {
    const patched = sessionStore.update(input.sessionId, (s) => ({
      ...s,
      adaptiveLevel: analysis.adaptiveLevel!,
    }));
    if (patched) updated = patched;
  }

  void interviewRepository.upsertSession(updated);

  return {
    sessionId: input.sessionId,
    saved: shouldSaveAnswer,
    acknowledgement: analysis.reply,
    action: analysis.action,
    interviewerReply: analysis.reply,
    factualGrade: analysis.factualGrade,
    questionsAsked: updated.answers.length,
    timeRemainingSeconds: getTimeRemainingSeconds(updated),
  };
}

export async function finishInterview(sessionId: string): Promise<InterviewSession> {
  const session = assertFound(sessionStore.get(sessionId), "Interview session not found");

  if (session.completed && session.evaluation) {
    return session;
  }

  const evaluation = await generateEvaluation(session);

  const updated = sessionStore.update(sessionId, (s) => ({
    ...s,
    completed: true,
    endTime: new Date().toISOString(),
    score: evaluation.score,
    strengths: evaluation.strengths,
    weaknesses: evaluation.weaknesses,
    recommendation: evaluation.recommendation,
    evaluation,
  }));

  const finalSession = assertFound(updated, "Failed to update session");
  await interviewRepository.markCompleted(finalSession);
  return finalSession;
}

export function getSession(sessionId: string): InterviewSession {
  return assertFound(sessionStore.get(sessionId), "Interview session not found");
}

function createQuestion(text: string, category: QuestionCategory): InterviewQuestion {
  return {
    id: uuidv4(),
    text,
    category,
    askedAt: new Date().toISOString(),
  };
}

function buildCompletedResponse(
  session: InterviewSession,
  message: string,
): NextQuestionResponse {
  return {
    sessionId: session.sessionId,
    completed: true,
    timeRemainingSeconds: 0,
    question: null,
    message,
  };
}

function buildAcknowledgement(answerText: string): string {
  const wordCount = answerText.split(/\s+/).filter(Boolean).length;
  if (wordCount < 8) {
    return "Thanks — feel free to add a bit more detail if you'd like.";
  }
  if (wordCount > 120) {
    return "Great detail. We'll move to the next question.";
  }
  return "Thanks, noted.";
}

function buildFactualEvaluationNotes(session: InterviewSession): string {
  const graded = session.answers.filter((a) => a.factualGrade?.isFactual);
  if (!graded.length) return "No factual quiz-style questions graded.";

  return graded
    .map((a) => {
      const g = a.factualGrade!;
      const mark =
        g.isCorrect === true ? "correct" : g.isCorrect === false ? "incorrect" : "unclear";
      return `Q: ${a.questionText.slice(0, 80)} | A: "${a.answerText.slice(0, 60)}" | ${mark}${g.expectedAnswer ? ` (expected: ${g.expectedAnswer})` : ""}`;
    })
    .join("\n");
}

async function generateEvaluation(session: InterviewSession): Promise<FinalEvaluation> {
  const fallback = buildFallbackEvaluation(session);
  const factualSummary = buildFactualEvaluationNotes(session);

  const evaluation = await generateJson<FinalEvaluation & { scoreOutOf10?: number }>(
    buildEvaluationUserPrompt(session, factualSummary),
    fallback,
  );

  const rawScoreOutOf10 =
    evaluation.scoreOutOf10 ??
    (typeof evaluation.score === "number" ? evaluation.score / 10 : undefined) ??
    fallback.scoreOutOf10;
  const scoreOutOf10 = clampScoreOutOf10(rawScoreOutOf10);

  return {
    scoreOutOf10,
    score: Math.round(scoreOutOf10 * 10),
    strengths: evaluation.strengths?.length ? evaluation.strengths : fallback.strengths,
    weaknesses: evaluation.weaknesses?.length ? evaluation.weaknesses : fallback.weaknesses,
    recommendation: evaluation.recommendation ?? fallback.recommendation,
    salary_expectation:
      evaluation.salary_expectation ?? inferSalaryFromAnswers(session),
    summary: evaluation.summary ?? fallback.summary,
    recommended_next_step:
      evaluation.recommended_next_step ?? fallback.recommended_next_step,
    tags: evaluation.tags?.length ? evaluation.tags : fallback.tags,
    factualSummary,
  };
}

function buildFallbackEvaluation(session: InterviewSession): FinalEvaluation {
  const answerCount = session.answers.length;
  const avgLength =
    session.answers.reduce((sum, a) => sum + a.answerText.length, 0) /
    Math.max(answerCount, 1);

  const factualWrong = session.answers.filter(
    (a) => a.factualGrade?.isFactual && a.factualGrade.isCorrect === false,
  ).length;
  const factualRight = session.answers.filter(
    (a) => a.factualGrade?.isFactual && a.factualGrade.isCorrect === true,
  ).length;

  let scoreOutOf10 = 5.5;
  scoreOutOf10 += Math.min(answerCount, 6) * 0.35;
  scoreOutOf10 += avgLength > 80 ? 0.5 : 0;
  scoreOutOf10 += session.resumeSummary ? 0.4 : 0;
  scoreOutOf10 += factualRight * 0.6;
  scoreOutOf10 -= factualWrong * 1.2;
  if (session.adaptiveLevel === "struggling") scoreOutOf10 -= 1.5;

  scoreOutOf10 = clampScoreOutOf10(scoreOutOf10);
  const score = Math.round(scoreOutOf10 * 10);

  return {
    scoreOutOf10,
    score,
    strengths: [
      factualRight > 0 ? "Answered factual technical questions correctly" : "Engaged with the interview",
      "Showed willingness to participate",
    ],
    weaknesses: [
      factualWrong > 0 ? `Missed ${factualWrong} factual question(s) — see transcript` : "Some answers could be deeper",
      answerCount < 4 ? "Limited interview depth" : "Room to improve technical precision",
    ],
    recommendation: scoreOutOf10 >= 7 ? "hire" : scoreOutOf10 >= 5 ? "maybe" : "no_hire",
    salary_expectation: inferSalaryFromAnswers(session),
    summary: `${session.candidateName} completed a NovaCircuit interview for ${session.selectedRole}. Overall: ${scoreOutOf10}/10.`,
    recommended_next_step:
      scoreOutOf10 >= 7
        ? "Schedule a 45-minute team interview."
        : "Review transcript with hiring team.",
    tags: ["communication", "culture_fit", factualWrong > 0 ? "technical_gaps" : "technical_skill"],
    factualSummary: buildFactualEvaluationNotes(session),
  };
}

function clampScoreOutOf10(score: number): number {
  if (Number.isNaN(score)) return 0;
  return Math.max(0, Math.min(10, Math.round(score * 10) / 10));
}

function inferSalaryFromAnswers(session: InterviewSession): string | null {
  const salaryAnswer = session.answers.find((a) =>
    /salary|stipend|pay|compensation/i.test(a.questionText),
  );
  if (!salaryAnswer) return null;
  const text = salaryAnswer.answerText.trim();
  return text.length ? text.slice(0, 200) : null;
}

function clampScore(score: number): number {
  if (Number.isNaN(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

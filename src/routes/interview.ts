import { Router } from "express";
import {
  finishInterview,
  getNextQuestion,
  getSession,
  startInterviewForUser,
  submitAnswer,
  assertSessionOwner,
} from "../services/interviewService.js";
import {
  sessionIdBodySchema,
  sessionIdParamSchema,
  submitAnswerSchema,
} from "../validation/schemas.js";
import { requireAuth } from "../middleware/auth.js";
import { userStore } from "../storage/userStore.js";
import { assertFound } from "../utils/errors.js";
import {
  sanitizeSessionForCandidate,
  CANDIDATE_GOODBYE_MESSAGE,
} from "../utils/sanitizeSession.js";

export const interviewRouter = Router();

interviewRouter.use(requireAuth);

interviewRouter.post("/start", async (req, res, next) => {
  try {
    const user = assertFound(
      await userStore.findById(req.auth!.userId),
      "User not found",
    );
    const session = startInterviewForUser(user);
    res.status(201).json({
      sessionId: session.sessionId,
      candidateName: session.candidateName,
      candidateFirstName: session.candidateFirstName,
      selectedRole: session.selectedRole,
      startTime: session.startTime,
    });
  } catch (err) {
    next(err);
  }
});

interviewRouter.post("/next-question", async (req, res, next) => {
  try {
    const { sessionId } = sessionIdBodySchema.parse(req.body);
    const session = getSession(sessionId);
    assertSessionOwner(session, req.auth!.userId);
    const result = await getNextQuestion(sessionId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

interviewRouter.post("/answer", async (req, res, next) => {
  try {
    const body = submitAnswerSchema.parse(req.body);
    const session = getSession(body.sessionId);
    assertSessionOwner(session, req.auth!.userId);
    const result = await submitAnswer(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

interviewRouter.post("/finish", async (req, res, next) => {
  try {
    const { sessionId } = sessionIdBodySchema.parse(req.body);
    const session = getSession(sessionId);
    assertSessionOwner(session, req.auth!.userId);
    await finishInterview(sessionId);
    const updated = getSession(sessionId);

    res.json({
      sessionId: updated.sessionId,
      completed: true,
      message: CANDIDATE_GOODBYE_MESSAGE,
      answeredCount: updated.answers.length,
      transcript: sanitizeSessionForCandidate(updated).transcript,
    });
  } catch (err) {
    next(err);
  }
});

interviewRouter.get("/:sessionId", async (req, res, next) => {
  try {
    const { sessionId } = sessionIdParamSchema.parse(req.params);
    const session = getSession(sessionId);
    assertSessionOwner(session, req.auth!.userId);
    res.json(sanitizeSessionForCandidate(session));
  } catch (err) {
    next(err);
  }
});

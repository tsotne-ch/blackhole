"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchNextQuestion,
  finishInterview,
  getSession,
  submitAnswer,
} from "@/lib/api";
import { getStoredUser, getToken } from "@/lib/auth";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import { useQuestionStopwatch } from "./useQuestionStopwatch";
import type {
  AvatarState,
  InterviewQuestion,
  InterviewSession,
  TranscriptEntry,
} from "@/types/interview";

function buildWelcome(firstName: string): string {
  const name = firstName.trim() || "there";
  return `Hi ${name}, welcome to NovaCircuit.`;
}

export type CallPhase =
  | "loading"
  | "thinking"
  | "speaking"
  | "listening"
  | "submitting"
  | "done"
  | "error";

export function useInterviewCall(sessionId: string) {
  const router = useRouter();
  const {
    supported: micSupported,
    listening: micListening,
    displayText,
    start: startMic,
    stop: stopMic,
    reset: resetMic,
  } = useSpeechRecognition();
  const { speak, cancel: cancelTts, toggleMute, muted, speaking } =
    useSpeechSynthesis();

  const speech = {
    supported: micSupported,
    listening: micListening,
    displayText,
    start: startMic,
    stop: stopMic,
    reset: resetMic,
  };

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentQuestion, setCurrentQuestion] =
    useState<InterviewQuestion | null>(null);
  const [aiMessage, setAiMessage] = useState("");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(8);
  const [phase, setPhase] = useState<CallPhase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);

  const { elapsedSeconds, getElapsed } = useQuestionStopwatch(
    currentQuestion?.id ?? null,
    phase === "listening" || phase === "speaking",
  );

  const greetedRef = useRef(false);
  const busyRef = useRef(false);
  const firstQuestionRef = useRef(true);

  const avatarState: AvatarState =
    phase === "speaking" || speaking
      ? "speaking"
      : phase === "thinking" || phase === "submitting"
        ? "thinking"
        : phase === "listening" || micListening
          ? "listening"
          : "idle";

  const statusLabel =
    phase === "speaking" || speaking
      ? "Speaking…"
      : phase === "thinking"
        ? "Thinking…"
        : phase === "submitting"
          ? "Saving…"
          : phase === "listening" || micListening
            ? "Listening…"
            : phase === "error"
              ? "Connection issue"
              : "Ready";

  const refreshSession = useCallback(async () => {
    const s = await getSession(sessionId);
    setSession(s);
    return s;
  }, [sessionId]);

  const completeAndNavigate = useCallback(async () => {
    setPhase("done");
    try {
      await finishInterview(sessionId);
    } catch {
      /* may already be finished */
    }
    router.push(`/complete/${sessionId}`);
  }, [sessionId, router]);

  const speakQuestion = useCallback(
    async (
      question: InterviewQuestion,
      isFirst: boolean,
      firstName: string,
    ) => {
      setAiMessage(question.text);
      setPhase("speaking");

      if (isFirst && !greetedRef.current) {
        greetedRef.current = true;
        const welcome = buildWelcome(firstName);
        const full = `${welcome} ${question.text}`;
        setAiMessage(full);
        await speak(full);
      } else {
        await speak(question.text);
      }

      setPhase("listening");
    },
    [speak],
  );

  const resolveFirstName = useCallback((s: InterviewSession | null) => {
    if (s?.candidateFirstName?.trim()) return s.candidateFirstName.trim();
    if (s?.candidateName?.trim()) return s.candidateName.trim().split(/\s+/)[0] ?? "";
    return getStoredUser()?.firstName?.trim() ?? "";
  }, []);

  const loadNextQuestion = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setPhase("thinking");
    setError(null);

    try {
      const next = await fetchNextQuestion(sessionId);
      if (next.questionNumber) setQuestionNumber(next.questionNumber);
      if (next.totalQuestions) setTotalQuestions(next.totalQuestions);

      const s = await refreshSession();

      if (next.completed || (!next.question && next.timeRemainingSeconds <= 0)) {
        await completeAndNavigate();
        return;
      }

      if (!next.question) {
        if (s.answers.length > 0) {
          await completeAndNavigate();
        } else {
          setError(next.message ?? "No more questions available.");
          setPhase("listening");
        }
        return;
      }

      const isFirst = firstQuestionRef.current;
      firstQuestionRef.current = false;
      setCurrentQuestion(next.question);
      resetMic();
      await speakQuestion(next.question, isFirst, resolveFirstName(s));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load question");
      setPhase("listening");
    } finally {
      busyRef.current = false;
    }
  }, [sessionId, refreshSession, completeAndNavigate, speakQuestion, resetMic, resolveFirstName]);

  const loadNextQuestionRef = useRef(loadNextQuestion);
  loadNextQuestionRef.current = loadNextQuestion;

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }

    let cancelled = false;

    async function init() {
      setPhase("loading");
      setError(null);

      try {
        const s = await getSession(sessionId);
        if (cancelled) return;

        setSession(s);

        if (s.completed) {
          router.replace(`/complete/${sessionId}`);
          return;
        }

        const lastQ = s.questions[s.questions.length - 1];
        const answeredLast =
          lastQ && s.answers.some((a) => a.questionId === lastQ.id);

        if (lastQ && !answeredLast) {
          greetedRef.current = true;
          firstQuestionRef.current = false;
          setCurrentQuestion(lastQ);
          setQuestionNumber(s.currentQuestionIndex);
          setAiMessage(lastQ.text);
          setPhase("listening");
          return;
        }

        await loadNextQuestionRef.current();
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Session not found";
          setError(message);
          setPhase("error");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [sessionId, router]);

  useEffect(() => {
    if (!session || session.completed) return;

    const tick = setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - new Date(session.startTime).getTime()) / 1000,
      );
      const remaining = Math.max(0, session.maxDurationSeconds - elapsed);

      if (remaining <= 0 && phase !== "done") {
        completeAndNavigate();
      }
    }, 1000);

    return () => clearInterval(tick);
  }, [session, phase, completeAndNavigate]);

  const retryInit = useCallback(async () => {
    greetedRef.current = false;
    firstQuestionRef.current = true;
    busyRef.current = false;
    setSession(null);
    setCurrentQuestion(null);
    setPhase("loading");
    setError(null);

    try {
      const s = await getSession(sessionId);
      setSession(s);

      if (s.completed) {
        router.replace(`/complete/${sessionId}`);
        return;
      }

      await loadNextQuestionRef.current();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect");
      setPhase("error");
    }
  }, [sessionId, router]);

  const handleMicToggle = useCallback(async () => {
    if (
      phase === "speaking" ||
      phase === "thinking" ||
      phase === "submitting" ||
      phase === "error" ||
      !currentQuestion
    ) {
      return;
    }

    if (speech.listening) {
      speech.stop();
      const text = speech.displayText.trim();
      if (!text) {
        setPhase("listening");
        return;
      }

      setPhase("submitting");
      try {
        const res = await submitAnswer({
          sessionId,
          questionId: currentQuestion.id,
          answerText: text,
          answerDurationSeconds: getElapsed(),
        });

        setAiMessage(res.interviewerReply);
        setPhase("speaking");
        await speak(res.interviewerReply);

        if (res.action === "end_interview") {
          speech.reset();
          await completeAndNavigate();
          return;
        }

        if (res.action === "respond_and_stay") {
          setPhase("listening");
          speech.reset();
          return;
        }

        await refreshSession();
        speech.reset();
        setCurrentQuestion(null);
        await loadNextQuestion();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to submit answer");
        setPhase("listening");
      }
    } else {
      speech.reset();
      speech.start();
      setPhase("listening");
    }
  }, [
    phase,
    speech,
    currentQuestion,
    sessionId,
    refreshSession,
    loadNextQuestion,
    getElapsed,
    speak,
    completeAndNavigate,
  ]);

  const handleEndInterview = useCallback(async () => {
    if (ending) return;
    setEnding(true);
    cancelTts();
    speech.stop();
    await completeAndNavigate();
  }, [ending, cancelTts, speech, completeAndNavigate]);

  const transcript: TranscriptEntry[] = session?.transcript ?? [];

  return {
    session,
    currentQuestion,
    aiMessage,
    questionElapsedSeconds: elapsedSeconds,
    questionNumber,
    totalQuestions,
    phase,
    error,
    ending,
    avatarState,
    statusLabel,
    transcript,
    speech,
    tts: { muted, speaking, toggleMute },
    handleMicToggle,
    handleEndInterview,
    retryInit,
  };
}

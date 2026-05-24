import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FinalEvaluation, InterviewSession } from "../types/index.js";

export interface PersistedInterviewRow {
  id: string;
  user_id: string | null;
  candidate_name: string;
  candidate_email: string;
  selected_role: string;
  adaptive_level: string;
  context_summary: string;
  transcript: unknown;
  answers: unknown;
  questions: unknown;
  evaluation: FinalEvaluation | null;
  score_out_of_10: number | null;
  score_percent: number | null;
  recommendation: string | null;
  completed: boolean;
  started_at: string;
  ended_at: string | null;
}

export interface IInterviewRepository {
  upsertSession(session: InterviewSession): Promise<void>;
  markCompleted(session: InterviewSession): Promise<void>;
}

class SupabaseInterviewRepository implements IInterviewRepository {
  constructor(private client: SupabaseClient) {}

  async upsertSession(session: InterviewSession): Promise<void> {
    const row = sessionToRow(session);
    const { error } = await this.client.from("interview_sessions").upsert(row, {
      onConflict: "id",
    });
    if (error) {
      console.error("[interviewRepository] upsert failed:", error.message);
    }
  }

  async markCompleted(session: InterviewSession): Promise<void> {
    await this.upsertSession(session);
  }
}

class NoOpInterviewRepository implements IInterviewRepository {
  async upsertSession(session: InterviewSession): Promise<void> {
    if (session.completed && session.evaluation) {
      console.log(
        `[interview] Session ${session.sessionId} scored ${session.evaluation.scoreOutOf10}/10 (in-memory only; set Supabase env to persist)`,
      );
    }
  }

  async markCompleted(session: InterviewSession): Promise<void> {
    return this.upsertSession(session);
  }
}

function sessionToRow(session: InterviewSession): PersistedInterviewRow {
  return {
    id: session.sessionId,
    user_id: session.userId,
    candidate_name: session.candidateName,
    candidate_email: session.candidateEmail,
    selected_role: session.selectedRole,
    adaptive_level: session.adaptiveLevel,
    context_summary: session.contextSummary,
    transcript: session.transcript,
    answers: session.answers,
    questions: session.questions,
    evaluation: session.evaluation,
    score_out_of_10: session.evaluation?.scoreOutOf10 ?? null,
    score_percent: session.evaluation?.score ?? session.score,
    recommendation: session.recommendation,
    completed: session.completed,
    started_at: session.startTime,
    ended_at: session.endTime,
  };
}

function createInterviewRepository(): IInterviewRepository {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && key) {
    return new SupabaseInterviewRepository(createClient(url, key));
  }

  return new NoOpInterviewRepository();
}

export const interviewRepository = createInterviewRepository();

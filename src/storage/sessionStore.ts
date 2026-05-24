import type { InterviewSession } from "../types/index.js";

export interface ISessionStore {
  create(session: InterviewSession): InterviewSession;
  get(sessionId: string): InterviewSession | undefined;
  update(
    sessionId: string,
    updater: (session: InterviewSession) => InterviewSession,
  ): InterviewSession | undefined;
  delete(sessionId: string): boolean;
  list(): InterviewSession[];
}

export class InMemorySessionStore implements ISessionStore {
  private sessions = new Map<string, InterviewSession>();

  create(session: InterviewSession): InterviewSession {
    this.sessions.set(session.sessionId, session);
    return session;
  }

  get(sessionId: string): InterviewSession | undefined {
    return this.sessions.get(sessionId);
  }

  update(
    sessionId: string,
    updater: (session: InterviewSession) => InterviewSession,
  ): InterviewSession | undefined {
    const current = this.sessions.get(sessionId);
    if (!current) return undefined;
    const updated = updater({ ...current });
    this.sessions.set(sessionId, updated);
    return updated;
  }

  delete(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  list(): InterviewSession[] {
    return Array.from(this.sessions.values());
  }
}

export const sessionStore = new InMemorySessionStore();

import { authHeaders } from "./auth";
import type {
  AnswerResponse,
  FinishInterviewResponse,
  InterviewSession,
  NextQuestionResponse,
  StartInterviewResponse,
  InternRole,
} from "@/types/interview";
import type { AuthUser } from "./auth";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:3001";

const REQUEST_TIMEOUT_MS = 20_000;

async function request<T>(
  path: string,
  options?: RequestInit,
  auth = false,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options?.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(auth ? authHeaders() : {}),
        ...options?.headers,
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error ?? `Request failed (${res.status})`);
    }

    return res.json() as Promise<T>;
  } catch (err) {
    if (err instanceof Error) {
      if (err.name === "AbortError") {
        throw new Error(
          `Backend timed out. Is the API running at ${API_BASE}?`,
        );
      }
      if (err.message === "Failed to fetch" || err.message.includes("NetworkError")) {
        throw new Error(
          `Cannot reach backend at ${API_BASE}. Start it with: npm run dev (in the blackhole folder).`,
        );
      }
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, {
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function register(body: {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  position: InternRole;
  email?: string;
}): Promise<{ token: string; user: AuthUser }> {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function login(body: {
  username: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function startInterview(): Promise<StartInterviewResponse> {
  return request(
    "/api/interview/start",
    { method: "POST", body: JSON.stringify({}) },
    true,
  );
}

export async function fetchNextQuestion(
  sessionId: string,
): Promise<NextQuestionResponse> {
  return request(
    "/api/interview/next-question",
    {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    },
    true,
  );
}

export async function submitAnswer(body: {
  sessionId: string;
  questionId: string;
  answerText: string;
  answerDurationSeconds?: number;
}): Promise<AnswerResponse> {
  return request(
    "/api/interview/answer",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    true,
  );
}

export async function finishInterview(
  sessionId: string,
): Promise<FinishInterviewResponse> {
  return request(
    "/api/interview/finish",
    {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    },
    true,
  );
}

export async function getSession(
  sessionId: string,
): Promise<InterviewSession> {
  return request(`/api/interview/${sessionId}`, undefined, true);
}

export function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatStopwatch(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const cs = Math.floor((seconds % 1) * 10);
  if (m > 0) {
    return `${m}:${s.toString().padStart(2, "0")}`;
  }
  return `${s}.${cs}s`.replace(/\.0s$/, "s");
}

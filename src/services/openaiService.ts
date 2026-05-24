import OpenAI, { toFile } from "openai";
import {
  INTERVIEWER_SYSTEM_PROMPT,
  FALLBACK_QUESTIONS,
} from "../prompts/interviewPrompts.js";
import type { QuestionCategory } from "../types/index.js";

const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

let client: OpenAI | null = null;

function getClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export function isOpenAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function generateJson<T>(
  userPrompt: string,
  fallback: T,
): Promise<T> {
  const openai = getClient();
  if (!openai) return fallback;

  try {
    const response = await openai.chat.completions.create({
      model,
      temperature: 0.7,
      messages: [
        { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return fallback;
    return JSON.parse(content) as T;
  } catch {
    return fallback;
  }
}

export async function generateQuestionText(
  userPrompt: string,
  category: QuestionCategory,
  fallbackText?: string,
): Promise<string> {
  const defaultText = fallbackText ?? FALLBACK_QUESTIONS[category];
  const fallback = { text: defaultText, category };

  const result = await generateJson<{ text: string; category: string }>(
    userPrompt,
    fallback,
  );

  return result.text?.trim() || defaultText;
}

export async function transcribeAudio(
  buffer: Buffer,
  filename: string,
): Promise<string> {
  const openai = getClient();
  if (!openai) {
    throw new Error(
      "OpenAI API key is required for audio transcription. Set OPENAI_API_KEY in .env",
    );
  }

  const transcription = await openai.audio.transcriptions.create({
    file: await toFile(buffer, filename),
    model: "whisper-1",
  });

  return transcription.text.trim();
}

import {
  companyFaqEntries,
  novaCircuitProfile,
} from "../data/company.js";
import { generateJson, isOpenAiConfigured } from "./openaiService.js";
import { INTERVIEWER_SYSTEM_PROMPT } from "../prompts/interviewPrompts.js";

const FAQ_FALLBACK =
  "I can help with company basics, the internship process, and team information. Try asking what NovaCircuit does, our tech stack, remote policy, or intern projects.";

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function matchFaq(question: string): string | null {
  const normalized = normalize(question);

  for (const entry of companyFaqEntries) {
    for (const pattern of entry.questionPatterns) {
      if (normalized.includes(normalize(pattern))) {
        return entry.answer;
      }
    }
  }

  const keywordMap: Array<[string[], string]> = [
    [["remote", "hybrid", "wfh"], companyFaqEntries.find((e) => e.id === "remote")!.answer],
    [["stack", "tech", "technology"], companyFaqEntries.find((e) => e.id === "tech-stack")!.answer],
    [["intern", "process", "apply"], companyFaqEntries.find((e) => e.id === "internship-process")!.answer],
  ];

  for (const [keys, answer] of keywordMap) {
    if (keys.some((k) => normalized.includes(k))) return answer;
  }

  return null;
}

export async function answerCompanyFaq(question: string): Promise<{
  answer: string;
  source: "faq" | "ai" | "fallback";
}> {
  const direct = matchFaq(question);
  if (direct) {
    return { answer: direct, source: "faq" };
  }

  if (!isOpenAiConfigured()) {
    return { answer: FAQ_FALLBACK, source: "fallback" };
  }

  const profileJson = JSON.stringify(novaCircuitProfile, null, 2);
  const aiAnswer = await generateJson<{ answer: string }>(
    `Using ONLY this company profile, answer the candidate's question briefly and accurately.
If the question cannot be answered from the profile, respond with exactly: ${JSON.stringify(FAQ_FALLBACK)}

Company profile:
${profileJson}

Question: ${question}

Return JSON: { "answer": "..." }`,
    { answer: FAQ_FALLBACK },
  );

  const text = aiAnswer.answer?.trim();
  if (!text || text === FAQ_FALLBACK) {
    return { answer: FAQ_FALLBACK, source: "fallback" };
  }

  return { answer: text, source: "ai" };
}

export function getCompanyProfile() {
  return novaCircuitProfile;
}

// re-export for tests / future use
export { INTERVIEWER_SYSTEM_PROMPT };

import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import type { ResumeSummary } from "../types/index.js";

const SKILL_KEYWORDS = [
  "javascript",
  "typescript",
  "react",
  "node",
  "python",
  "sql",
  "postgresql",
  "aws",
  "docker",
  "figma",
  "ux",
  "ui",
  "marketing",
  "seo",
  "analytics",
  "excel",
  "tableau",
  "java",
  "css",
  "html",
  "git",
  "redis",
  "express",
  "next.js",
  "graphql",
];

export async function extractTextFromResume(
  buffer: Buffer,
  mimeType: string,
  filename: string,
): Promise<string> {
  const lower = filename.toLowerCase();

  if (
    mimeType === "application/pdf" ||
    lower.endsWith(".pdf")
  ) {
    const data = await pdfParse(buffer);
    return data.text.trim();
  }

  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    lower.endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (mimeType === "text/plain" || lower.endsWith(".txt")) {
    return buffer.toString("utf-8").trim();
  }

  throw new Error(
    "Unsupported file type. Please upload PDF, DOCX, or plain text.",
  );
}

export function buildResumeSummary(
  resumeText: string,
  selectedRole: string,
): ResumeSummary {
  const normalized = resumeText.toLowerCase();
  const lines = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const skills = SKILL_KEYWORDS.filter((skill) =>
    normalized.includes(skill.toLowerCase()),
  );

  const projectLines = lines.filter((line) =>
    /project|built|developed|designed|implemented|created/i.test(line),
  );

  const educationLines = lines.filter((line) =>
    /university|college|b\.?s\.?|m\.?s\.?|bachelor|master|degree|school/i.test(
      line,
    ),
  );

  const yearsMatch =
    resumeText.match(/(\d+)\+?\s*years?\s+(?:of\s+)?experience/i) ??
    resumeText.match(/experience[:\s]+(\d+)\+?\s*years?/i);

  const yearsOfExperience = yearsMatch ? Number(yearsMatch[1]) : null;

  const keywords = Array.from(
    new Set(
      resumeText
        .toLowerCase()
        .match(/[a-z][a-z0-9+#.]{2,}/g)
        ?.filter((w) => w.length > 3 && !["with", "that", "this", "from"].includes(w))
        .slice(0, 25) ?? [],
    ),
  );

  const likelyRoleFit = inferRoleFit(skills, normalized, selectedRole);

  return {
    skills: skills.length ? skills : ["communication", "teamwork", "learning agility"],
    projects: projectLines.slice(0, 5),
    education: educationLines.slice(0, 3),
    yearsOfExperience,
    keywords: keywords.slice(0, 20),
    likelyRoleFit,
    rawExcerpt: resumeText.slice(0, 1200),
  };
}

function inferRoleFit(
  skills: string[],
  normalizedResume: string,
  selectedRole: string,
): string {
  const role = selectedRole.toLowerCase();

  if (role.includes("frontend") && skills.some((s) => ["react", "typescript", "css", "html"].includes(s))) {
    return "Strong alignment with frontend intern requirements.";
  }
  if (role.includes("backend") && skills.some((s) => ["node", "sql", "postgresql", "python"].includes(s))) {
    return "Resume signals solid backend fundamentals.";
  }
  if (role.includes("full stack") && skills.length >= 4) {
    return "Balanced full-stack exposure for an intern role.";
  }
  if (role.includes("design") && /figma|ux|ui|design/.test(normalizedResume)) {
    return "Portfolio/resume shows product design interest.";
  }
  if (role.includes("data") && /sql|python|excel|tableau|analytics/.test(normalizedResume)) {
    return "Good fit for data analyst internship track.";
  }
  if (role.includes("marketing") && /marketing|seo|content|campaign/.test(normalizedResume)) {
    return "Marketing-oriented experience present.";
  }

  return `Promising general fit for ${selectedRole}; highlight relevant projects in the interview.`;
}

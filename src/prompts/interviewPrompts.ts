import type {

  InternRole,

  InterviewAnswer,

  InterviewSession,

  QuestionCategory,

  ResumeSummary,

} from "../types/index.js";

import { novaCircuitProfile } from "../data/company.js";

import { END_CALL_HINT } from "../utils/sessionContext.js";

import { isTechnicalRole } from "../utils/sessionContext.js";

import { getCandidateFirstName } from "../utils/candidateName.js";



export const INTERVIEWER_SYSTEM_PROMPT = `You are an AI interviewer for ${novaCircuitProfile.name}, a fictional ${novaCircuitProfile.industry} company.

You sound like a friendly, natural recruiter in a live conversation — not a script or a form.

Remember everything the candidate has already said and reference it naturally when relevant.

If they admit weak technical skills for a technical role, be honest but kind — simplify questions, note gaps, or explain baseline expectations.

Leave a brief human comment on their answers sometimes (e.g. "that's a solid example", "I hear you on that").

Be professional, concise, warm, and responsive.

Ask ONE question at a time.

You know the candidate's first name. Use it naturally from time to time — in greetings, transitions, encouragement, and wrap-up — but not in every sentence.

When asked for JSON, return valid JSON only with no markdown fences.`;



export function buildQuestionPlan(session: InterviewSession): QuestionCategory[] {

  const technicalRoles: InternRole[] = [

    "Frontend Intern",

    "Backend Intern",

    "Full Stack Intern",

    "Data Analyst Intern",

  ];



  const isTechnical = technicalRoles.includes(session.selectedRole);

  const simplified = session.adaptiveLevel !== "normal";



  let plan: QuestionCategory[] = [

    "intro",

    "motivation",

    "resume_project",

    isTechnical && !simplified ? "technical" : "behavioral",

    isTechnical && !simplified ? "coding" : "behavioral",

    "culture_fit",

    "salary",

    "candidate_qa",

    "wrap_up",

  ];



  if (session.adaptiveLevel === "struggling" && isTechnicalRole(session.selectedRole)) {

    plan = [

      "intro",

      "motivation",

      "behavioral",

      "culture_fit",

      "candidate_qa",

      "wrap_up",

    ];

  }



  return plan;

}



export function categoryHint(

  category: QuestionCategory,

  session: InterviewSession,

): string {

  const role = session.selectedRole;

  const hints: Record<QuestionCategory, string> = {

    intro: "Ask a warm opener like 'Tell me about yourself.'",

    motivation: `Ask why they are interested in the ${role} role at NovaCircuit.`,

    resume_project:

      "Ask them to walk through one project from their profile. Reference something they already mentioned if possible.",

    technical:

      session.adaptiveLevel === "simplified"

        ? "Ask a very basic, approachable question about tools or learning — not a trick question."

        : getTechnicalHint(role),

    coding:

      session.adaptiveLevel === "simplified"

        ? "Ask how they would learn or approach a problem — no heavy code puzzle."

        : getCodingHint(role),

    behavioral:

      "Ask one behavioral question about teamwork, ownership, or handling feedback.",

    culture_fit:

      "Ask how they would contribute to a fast-paced, high-trust startup culture.",

    salary:

      "Ask about salary or stipend expectations for this internship (be polite and brief).",

    candidate_qa: `Invite them to ask YOU questions about the company, role, or process. Mention: ${END_CALL_HINT}`,

    wrap_up: `Thank them warmly. Mention HR will follow up. Remind them: ${END_CALL_HINT}`,

  };



  if (session.resumeSummary?.projects[0] && category === "resume_project") {

    return `${hints.resume_project} Profile mentions: "${session.resumeSummary.projects[0].slice(0, 120)}".`;

  }



  if (session.contextSummary && category !== "candidate_qa" && category !== "wrap_up") {

    return `${hints[category]} IMPORTANT: Read their prior answers and adapt — reference specifics they said, do not repeat topics they already covered in depth.`;

  }



  return hints[category];

}



function getTechnicalHint(role: InternRole): string {

  const map: Partial<Record<InternRole, string>> = {

    "Frontend Intern":

      "Include at least one factual quiz-style question with a clear right answer (e.g. which React hook manages local component state).",

    "Backend Intern":

      "Ask about API design, Node.js, or database basics.",

    "Full Stack Intern":

      "Ask how they would design a simple full-stack feature end-to-end.",

    "Data Analyst Intern":

      "Ask about SQL, metrics, or interpreting data for product decisions.",

    "Product Design Intern":

      "Ask about user research or iterating on a design from feedback.",

    "Marketing Intern":

      "Ask how they would measure success of a developer-focused campaign.",

  };

  return map[role] ?? "Ask one role-relevant practical question.";

}



function getCodingHint(role: InternRole): string {

  const map: Partial<Record<InternRole, string>> = {

    "Frontend Intern":

      "Ask a light coding reasoning question (e.g., React rendering or state).",

    "Backend Intern":

      "Ask a simple API or SQL scenario — no trick puzzles.",

    "Full Stack Intern":

      "Ask them to reason through a small bug or data flow across frontend and API.",

    "Data Analyst Intern":

      "Ask them to explain an approach to a simple SQL or analytics problem in words.",

    "Product Design Intern":

      "Ask them to talk through improving a confusing UI flow — no heavy code.",

    "Marketing Intern":

      "Ask them to outline an A/B test or funnel metric they'd track.",

  };

  return map[role] ?? "Ask a short practical problem-solving question.";

}



export function buildQuestionUserPrompt(

  session: InterviewSession,

  category: QuestionCategory,

): string {
  const firstName = getCandidateFirstName(session);
  const prior = formatPriorQa(session.answers);

  const resumeBlock = session.resumeSummary

    ? `Resume summary: ${JSON.stringify(session.resumeSummary)}`

    : session.resumeText

      ? `Profile excerpt: ${session.resumeText.slice(0, 800)}`

      : "Profile on file.";



  const adaptiveNote =

    session.adaptiveLevel === "struggling"

      ? "Candidate has shown major gaps for this technical role — keep questions very simple and encouraging, or pivot to motivation/soft skills."

      : session.adaptiveLevel === "simplified"

        ? "Candidate needs simpler questions — avoid jargon and hard technical depth."

        : "Standard difficulty for an intern interview.";



  return `Generate the next interview question for NovaCircuit.



Candidate: ${session.candidateName} (call them ${firstName} in spoken questions)

Role: ${session.selectedRole}

Adaptive mode: ${session.adaptiveLevel}

${adaptiveNote}

Question category: ${category}

Guidance: ${categoryHint(category, session)}



${resumeBlock}



Memory — everything they have said so far (USE THIS):

${session.contextSummary || prior || "No prior answers yet."}



Full prior Q&A:

${prior || "None yet."}



Rules:

- Reference their earlier answers when natural ("you mentioned…", "building on what you said…")

- Do not ask something they already answered fully

- One short spoken question only
- Use their first name (${firstName}) when it sounds natural — required for intro/motivation/wrap_up; optional but welcome every few questions otherwise



Return JSON:

{

  "text": "single concise question string",

  "category": "${category}"

}`;

}



export function buildEvaluationUserPrompt(
  session: InterviewSession,
  factualSummary = "",
): string {
  const transcript = session.transcript
    .map((entry) => {
      const a = entry.answer?.answerText ?? "(no answer recorded)";
      const fg = entry.answer?.factualGrade;
      const factualNote =
        fg?.isFactual && fg.isCorrect === false
          ? ` [FACTUAL: wrong — expected ${fg.expectedAnswer ?? "see rubric"}]`
          : fg?.isFactual && fg.isCorrect === true
            ? " [FACTUAL: correct]"
            : "";
      return `Q: ${entry.question.text}\nA: ${a}${factualNote}`;
    })
    .join("\n\n");

  return `Evaluate this NovaCircuit internship interview.

Candidate: ${session.candidateName}
Role: ${session.selectedRole}
Adaptive notes: ${session.adaptiveLevel}
Context: ${session.contextSummary}
Resume summary: ${JSON.stringify(session.resumeSummary ?? {})}

Factual Q&A grading (right/wrong quiz-style answers):
${factualSummary || "None recorded."}

Transcript:
${transcript || "No transcript available."}

Score the overall interview out of 10 (decimals allowed, e.g. 7.5). Penalize clearly wrong factual answers; reward correct ones and strong behavioral answers.

Return JSON:
{
  "scoreOutOf10": 0-10,
  "score": 0-100,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "recommendation": "hire | maybe | no_hire",
  "salary_expectation": "string or null if not discussed",
  "summary": "short paragraph mentioning X/10 overall",
  "recommended_next_step": "string",
  "tags": ["communication", "technical_skill", "culture_fit", "confidence", ...]
}`;
}



function formatPriorQa(answers: InterviewAnswer[]): string {

  return answers

    .map((a, i) => `${i + 1}. Q: ${a.questionText}\n   A: ${a.answerText}`)

    .join("\n");

}



export const FALLBACK_QUESTIONS: Record<QuestionCategory, string> = {

  intro: "To start, tell me a bit about yourself and what you're studying or working on right now.",

  motivation: "What interested you in applying for this internship at NovaCircuit?",

  resume_project:

    "Pick one project from your profile and walk me through your role and what you learned.",

  technical:

    "For a React app, which hook would you use to manage local component state?",

  coding:

    "If something wasn't working in an app, how would you go about figuring out what went wrong?",

  behavioral:

    "Tell me about a time you received tough feedback. How did you respond?",

  culture_fit:

    "NovaCircuit values ownership and speed. How do you stay effective in a fast-moving team?",

  salary:

    "What salary or stipend range are you hoping for with this internship?",

  candidate_qa: `Before we wrap up — do you have any questions for me about NovaCircuit, the team, or the role? I'm happy to answer a couple. ${END_CALL_HINT}`,

  wrap_up: `Thank you for your time today — that's everything from my side. Our HR team will review this and reach out about your status. ${END_CALL_HINT}`,

};

export function fallbackQuestionForSession(
  session: InterviewSession,
  category: QuestionCategory,
): string {
  const first = getCandidateFirstName(session);
  const base = FALLBACK_QUESTIONS[category];

  switch (category) {
    case "intro":
      return `Hi ${first}, to start — tell me a bit about yourself and what you're studying or working on right now.`;
    case "motivation":
      return `${first}, what interested you in applying for this internship at NovaCircuit?`;
    case "wrap_up":
      return `Thanks for your time today, ${first} — that's everything from my side. Our HR team will review this and reach out about your status. ${END_CALL_HINT}`;
    case "candidate_qa":
      return `Before we wrap up, ${first} — do you have any questions for me about NovaCircuit, the team, or the role? I'm happy to answer a couple. ${END_CALL_HINT}`;
    default:
      return base;
  }
}


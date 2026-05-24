import type { CompanyProfile, FAQEntry } from "../types/index.js";

export const novaCircuitProfile: CompanyProfile = {
  name: "NovaCircuit",
  industry: "AI-powered developer tools",
  description:
    "A tech company building workflow automation tools for engineers and product teams.",
  mission:
    "Help teams ship faster with smart internal tools and AI assistants.",
  values: ["ownership", "clarity", "speed", "collaboration", "user focus"],
  techStack: [
    "React",
    "TypeScript",
    "Node.js",
    "PostgreSQL",
    "Redis",
    "AWS",
  ],
  culture: [
    "fast-paced",
    "friendly",
    "high trust",
    "startup environment",
    "interns work on real product features",
  ],
  remoteFriendly: true,
  internshipProcess:
    "Apply online, complete a short AI-assisted interview, then a 45-minute team chat with engineers or designers. Final decisions within one week.",
  candidateQualities: [
    "curiosity",
    "clear communication",
    "ownership mindset",
    "collaboration",
    "willingness to learn quickly",
  ],
  internProjects: [
    "shipping UI improvements to internal workflow dashboards",
    "building API integrations for automation recipes",
    "prototyping AI assistant features with the product team",
    "analytics experiments for onboarding funnels",
    "marketing experiments for developer community growth",
  ],
};

export const companyFaqEntries: FAQEntry[] = [
  {
    id: "what-we-do",
    questionPatterns: [
      "what does novacircuit do",
      "what do you do",
      "what is novacircuit",
      "about the company",
      "what does the company do",
    ],
    answer: `${novaCircuitProfile.name} builds ${novaCircuitProfile.industry.toLowerCase()} — ${novaCircuitProfile.description} Our mission is to ${novaCircuitProfile.mission.toLowerCase()}`,
  },
  {
    id: "remote",
    questionPatterns: [
      "remote",
      "work from home",
      "hybrid",
      "location",
      "office",
    ],
    answer:
      "Yes — NovaCircuit is remote-friendly. We have a distributed team with optional coworking days in major hubs. Interns collaborate async across time zones with weekly live team sessions.",
  },
  {
    id: "tech-stack",
    questionPatterns: [
      "technologies",
      "tech stack",
      "stack",
      "tools",
      "what do you use",
    ],
    answer: `We primarily use ${novaCircuitProfile.techStack.join(", ")}. Interns work in the same stack as full-time engineers on production codebases.`,
  },
  {
    id: "internship-process",
    questionPatterns: [
      "internship process",
      "hiring process",
      "interview process",
      "how to apply",
      "application process",
    ],
    answer: novaCircuitProfile.internshipProcess,
  },
  {
    id: "qualities",
    questionPatterns: [
      "qualities",
      "look for",
      "ideal candidate",
      "what do you want",
      "traits",
    ],
    answer: `We look for candidates who show ${novaCircuitProfile.candidateQualities.join(", ")}. Technical depth matters for engineering roles, but learning speed and communication are equally important.`,
  },
  {
    id: "intern-projects",
    questionPatterns: [
      "intern projects",
      "what will i work on",
      "projects",
      "intern work",
      "real work",
    ],
    answer: `Interns ship real features. Examples include: ${novaCircuitProfile.internProjects.join("; ")}.`,
  },
  {
    id: "culture",
    questionPatterns: ["culture", "team vibe", "work environment", "values"],
    answer: `Our culture is ${novaCircuitProfile.culture.join(", ")}. We value ${novaCircuitProfile.values.join(", ")}.`,
  },
  {
    id: "mission",
    questionPatterns: ["mission", "purpose", "why exist"],
    answer: novaCircuitProfile.mission,
  },
];

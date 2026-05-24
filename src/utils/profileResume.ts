import type { InternRole } from "../types/index.js";

export function buildProfileResume(input: {
  firstName: string;
  lastName: string;
  position: InternRole;
  email?: string | null;
}): string {
  const lines = [
    `${input.firstName} ${input.lastName}`,
    `Target position: ${input.position}`,
    input.email ? `Contact: ${input.email}` : null,
    "",
    "Candidate profile on file with NovaCircuit recruiting.",
    "Background and project experience are available to the interview system for this application.",
    `Applying for the ${input.position} track.`,
  ].filter((line): line is string => line !== null);

  return lines.join("\n");
}

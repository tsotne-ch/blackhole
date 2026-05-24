import { z } from "zod";

export const internRoleSchema = z.enum([
  "Frontend Intern",
  "Backend Intern",
  "Full Stack Intern",
  "Product Design Intern",
  "Data Analyst Intern",
  "Marketing Intern",
]);

export const registerSchema = z.object({
  username: z.string().min(3).max(40),
  password: z.string().min(6).max(128),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  position: internRoleSchema,
  email: z.string().email().optional(),
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const sessionIdBodySchema = z.object({
  sessionId: z.string().uuid(),
});

export const submitAnswerSchema = z.object({
  sessionId: z.string().uuid(),
  questionId: z.string().uuid(),
  answerText: z.string().min(1).max(8000),
  answerDurationSeconds: z.number().int().min(0).max(3600).optional(),
});

export const faqSchema = z.object({
  question: z.string().min(1).max(500),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid(),
});

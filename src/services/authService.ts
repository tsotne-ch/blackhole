import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { userStore } from "../storage/userStore.js";
import { AppError } from "../utils/errors.js";
import { buildProfileResume } from "../utils/profileResume.js";
import type { InternRole } from "../types/index.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "blackhole-dev-secret-change-in-production";
const JWT_EXPIRES = "7d";

export interface AuthTokenPayload {
  userId: string;
  username: string;
}

export interface PublicUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  position: InternRole;
  email: string | null;
}

function toPublicUser(user: {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  position: InternRole;
  email: string | null;
}): PublicUser {
  return {
    id: user.id,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    position: user.position,
    email: user.email,
  };
}

export async function registerUser(input: {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  position: InternRole;
  email?: string;
}): Promise<{ token: string; user: PublicUser }> {
  const username = input.username.trim().toLowerCase();
  if (username.length < 3) {
    throw new AppError("Username must be at least 3 characters", 400);
  }
  if (input.password.length < 6) {
    throw new AppError("Password must be at least 6 characters", 400);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const resumeText = buildProfileResume({
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    position: input.position,
    email: input.email?.trim(),
  });

  const user = await userStore.create({
    username,
    passwordHash,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    position: input.position,
    email: input.email?.trim() || null,
    resumeText,
  });

  const token = signToken({ userId: user.id, username: user.username });
  return { token, user: toPublicUser(user) };
}

export async function loginUser(input: {
  username: string;
  password: string;
}): Promise<{ token: string; user: PublicUser }> {
  const user = await userStore.findByUsername(input.username.trim().toLowerCase());
  if (!user) {
    throw new AppError("Invalid username or password", 401, "INVALID_CREDENTIALS");
  }

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) {
    throw new AppError("Invalid username or password", 401, "INVALID_CREDENTIALS");
  }

  const token = signToken({ userId: user.id, username: user.username });
  return { token, user: toPublicUser(user) };
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const user = await userStore.findById(userId);
  return user ? toPublicUser(user) : null;
}

export function signToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

export function verifyToken(token: string): AuthTokenPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
  } catch {
    throw new AppError("Invalid or expired session. Please sign in again.", 401, "INVALID_TOKEN");
  }
}

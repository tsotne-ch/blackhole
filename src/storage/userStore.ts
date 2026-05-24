import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { InternRole } from "../types/index.js";
import { AppError } from "../utils/errors.js";

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  position: InternRole;
  email: string | null;
  resumeText: string;
  createdAt: string;
}

export interface CreateUserInput {
  username: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  position: InternRole;
  email?: string | null;
  resumeText: string;
}

export interface IUserStore {
  create(input: CreateUserInput): Promise<UserRecord>;
  findByUsername(username: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
}

function rowToUser(row: Record<string, unknown>): UserRecord {
  return {
    id: String(row.id),
    username: String(row.username),
    passwordHash: String(row.password_hash),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    position: String(row.position) as InternRole,
    email: row.email ? String(row.email) : null,
    resumeText: String(row.resume_text ?? ""),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

class SupabaseUserStore implements IUserStore {
  constructor(private client: SupabaseClient) {}

  async create(input: CreateUserInput): Promise<UserRecord> {
    const { data, error } = await this.client
      .from("users")
      .insert({
        username: input.username.toLowerCase(),
        password_hash: input.passwordHash,
        first_name: input.firstName,
        last_name: input.lastName,
        position: input.position,
        email: input.email ?? null,
        resume_text: input.resumeText,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new AppError("Username already taken", 409, "USERNAME_TAKEN");
      }
      throw mapSupabaseError(error);
    }

    return rowToUser(data);
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const { data, error } = await this.client
      .from("users")
      .select("*")
      .eq("username", username.toLowerCase())
      .maybeSingle();

    if (error) throw mapSupabaseError(error);
    return data ? rowToUser(data) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const { data, error } = await this.client
      .from("users")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw mapSupabaseError(error);
    return data ? rowToUser(data) : null;
  }
}

class InMemoryUserStore implements IUserStore {
  private users = new Map<string, UserRecord>();

  async create(input: CreateUserInput): Promise<UserRecord> {
    const username = input.username.toLowerCase();
    if ([...this.users.values()].some((u) => u.username === username)) {
      throw new AppError("Username already taken", 409, "USERNAME_TAKEN");
    }

    const user: UserRecord = {
      id: crypto.randomUUID(),
      username,
      passwordHash: input.passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      position: input.position,
      email: input.email ?? null,
      resumeText: input.resumeText,
      createdAt: new Date().toISOString(),
    };

    this.users.set(user.id, user);
    return user;
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const key = username.toLowerCase();
    return [...this.users.values()].find((u) => u.username === key) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }
}

function mapSupabaseError(error: { message?: string; code?: string }): AppError {
  const msg = error.message ?? "Database error";
  if (
    msg.includes("schema cache") ||
    msg.includes("Could not find the table") ||
    error.code === "PGRST205"
  ) {
    return new AppError(
      "Database table 'users' is missing. Run supabase/schema.sql in your Supabase SQL Editor, then restart the backend.",
      503,
      "USERS_TABLE_MISSING",
    );
  }
  return new AppError(msg, 500);
}

function createUserStore(): IUserStore {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && key) {
    console.log("Using Supabase user store");
    return new SupabaseUserStore(createClient(url, key));
  }

  console.warn(
    "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — using in-memory user store (resets on restart)",
  );
  return new InMemoryUserStore();
}

export const userStore = createUserStore();

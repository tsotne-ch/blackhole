-- ============================================================
-- Blackhole: create users table in Supabase
-- ============================================================
-- 1. Open https://supabase.com/dashboard → your project
-- 2. SQL Editor → New query
-- 3. Paste ALL of this file → Run
-- 4. Restart the backend (npm run dev)
-- ============================================================

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  first_name text not null,
  last_name text not null,
  position text not null,
  email text,
  resume_text text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists users_username_idx on public.users (username);

-- Interview sessions (full conversation + score)
create table if not exists public.interview_sessions (
  id uuid primary key,
  user_id uuid references public.users (id) on delete set null,
  candidate_name text not null,
  candidate_email text not null default '',
  selected_role text not null,
  adaptive_level text not null default 'normal',
  context_summary text not null default '',
  transcript jsonb not null default '[]'::jsonb,
  answers jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  evaluation jsonb,
  score_out_of_10 numeric(4, 1),
  score_percent int,
  recommendation text,
  completed boolean not null default false,
  started_at timestamptz not null,
  ended_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists interview_sessions_user_id_idx on public.interview_sessions (user_id);
create index if not exists interview_sessions_completed_idx on public.interview_sessions (completed);

-- Optional: confirm in Table Editor → users + interview_sessions

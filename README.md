# Blackhole

AI voice interviewer for **NovaCircuit** internship candidates. Monorepo: **Express + TypeScript** API (root) and **Next.js 15** UI (`frontend/`).

## Features

- Sign-in with profile on file (username/password)
- Live voice interview (browser STT/TTS)
- Adaptive questions, factual grading, conversation memory
- Scores and transcripts in Supabase when configured
- Candidates see a formal goodbye; HR data stays server-side

## Quick start (local)

```bash
# API — port 3001
cd blackhole
npm install
cp .env.example .env
# Fill OPENAI_API_KEY, JWT_SECRET, optional SUPABASE_*
npm run dev

# UI — port 3000
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Open http://localhost:3000

## Deploy (GitHub + Vercel)

**→ See [DEPLOYMENT.md](./DEPLOYMENT.md)** for step-by-step: one GitHub repo, two Vercel projects (`blackhole-api` at repo root, `blackhole-web` with root directory `frontend`).

## Environment

### Backend (`.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Local port (default `3001`) |
| `OPENAI_API_KEY` | AI questions, grading, evaluation |
| `JWT_SECRET` | Auth tokens |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Users + interview persistence |
| `CORS_ORIGIN` | Comma-separated frontend origins (required in production) |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend base URL (e.g. `http://localhost:3001`) |

## API overview

| Method | Path | Auth |
|--------|------|------|
| `POST` | `/api/auth/login` | — |
| `POST` | `/api/auth/register` | — (admin/setup only) |
| `POST` | `/api/interview/start` | JWT |
| `POST` | `/api/interview/next-question` | JWT |
| `POST` | `/api/interview/answer` | JWT |
| `POST` | `/api/interview/finish` | JWT |
| `GET` | `/api/interview/:sessionId` | JWT |
| `GET` | `/health` | — |

## Project layout

```
blackhole/
  api/index.ts          # Vercel serverless entry
  src/                  # Express app + services
  frontend/             # Next.js UI
  supabase/schema.sql   # Postgres tables
  DEPLOYMENT.md         # GitHub + Vercel guide
```

## License

Private / hackathon demo.

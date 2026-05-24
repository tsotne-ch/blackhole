# Deploy Blackhole (GitHub + Vercel)

This project is a **monorepo**: Express API at the repo root, Next.js UI in `frontend/`. Use **one GitHub repository** and **two Vercel projects** (recommended).

## 1. Push to GitHub

Install [Git](https://git-scm.com/download/win) and [GitHub CLI](https://cli.github.com/) if needed, then from the repo root:

```powershell
cd C:\Users\tsotne\Documents\blackhole
git init
git add .
git commit -m "Initial commit: Blackhole AI interviewer"
gh repo create blackhole --private --source=. --remote=origin --push
```

Or create an empty repo on github.com, then:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/blackhole.git
git branch -M main
git push -u origin main
```

**Do not commit** `.env`, `.env.local`, or real API keys. Only `.env.example` / `frontend/.env.local.example` are tracked.

## 2. Supabase (production database)

1. Run `supabase/schema.sql` in your Supabase SQL Editor.
2. Copy **Project URL** and **service_role** key (Settings → API).

## 3. Vercel — API (backend)

1. [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. **Project name**: e.g. `blackhole-api`
3. **Root Directory**: `.` (repository root — not `frontend`)
4. **Framework Preset**: Other (uses root `vercel.json`)
5. **Environment variables**:

| Variable | Value |
|----------|--------|
| `OPENAI_API_KEY` | Your OpenAI key |
| `OPENAI_MODEL` | `gpt-4o-mini` |
| `JWT_SECRET` | Long random string |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role secret |
| `CORS_ORIGIN` | Your frontend URL(s), comma-separated — see below |

6. Deploy. Note the URL, e.g. `https://blackhole-api.vercel.app`.

**CORS_ORIGIN** example (after frontend is deployed):

```
https://blackhole-web.vercel.app,http://localhost:3000
```

For preview deployments you can add:

```
https://blackhole-web.vercel.app,https://blackhole-web-*.vercel.app,http://localhost:3000
```

(Vercel preview wildcard support varies; safest is to list your production URL + localhost for dev.)

7. Verify: `GET https://YOUR-API.vercel.app/health` → `{ "ok": true, ... }`

## 4. Vercel — Web (frontend)

1. **Add New Project** → same GitHub repo.
2. **Project name**: e.g. `blackhole-web`
3. **Root Directory**: `frontend`
4. **Framework**: Next.js (auto-detected)
5. **Environment variables**:

| Variable | Value |
|----------|--------|
| `NEXT_PUBLIC_API_URL` | `https://blackhole-api.vercel.app` (no trailing slash) |

6. Deploy. Open the site and sign in.

7. Go back to the **API** project → update `CORS_ORIGIN` with the real frontend URL → **Redeploy** the API.

## 5. Create intern accounts

Registration is not on the public UI. Create users via API once (Postman/curl) or Supabase:

```bash
curl -X POST https://YOUR-API.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"alex\",\"password\":\"secret123\",\"firstName\":\"Alex\",\"lastName\":\"Kim\",\"position\":\"Frontend Intern\"}"
```

## Architecture

```
GitHub: your-org/blackhole (monorepo)
├── src/          → blackhole-api.vercel.app  (Express via serverless-http)
└── frontend/     → blackhole-web.vercel.app  (Next.js)
         │
         └── NEXT_PUBLIC_API_URL → API origin
```

## Limitations on Vercel

- **In-memory sessions** are lost on serverless cold starts unless `SUPABASE_*` is set (sessions persist when Supabase is configured).
- **Interview duration / long calls**: API `maxDuration` is 60s per request in `vercel.json`; the interview spans many requests, which is fine.
- **File uploads** (resume): works if used; keep payloads small.

## Alternative: backend on Railway / Render

If the API on Vercel is unreliable, deploy only `frontend/` to Vercel and run the backend on [Railway](https://railway.app) or [Render](https://render.com) with `npm run build && npm start` and set `PORT`. Point `NEXT_PUBLIC_API_URL` at that URL.

## Local development

```powershell
# Terminal 1 — API
cd blackhole
npm install
cp .env.example .env
# Edit .env with your keys
npm run dev

# Terminal 2 — UI
cd blackhole\frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Open http://localhost:3000

# Life OS — Build Roadmap

A personal life-operating-system web app. Built incrementally, one section at a
time. **Phase 1 is done** — the rest we build together, checking in before each.

## Stack
- **Next.js (App Router) + TypeScript** — the app
- **Tailwind CSS** — styling
- **Supabase** — database + auth (single-user, password-protected)
- **Anthropic Claude API** — task classification, summaries, "top 3" answers
- **OpenAI Whisper** — voice → text
- **Telegram bot** (Vercel serverless) — capture notes/photos on the go
- **Vercel** — hosting

## Phases

### ✅ Phase 1 — Foundation (DONE)
- Tailwind set up
- The **Operator dashboard shell** with every panel, using mock data
- The **Supabase schema** (`supabase/schema.sql`)
- This roadmap + `.env.local.example`

> Right now the dashboard shows hard-coded sample data so you can see and feel
> the interface. The next phases make it real.

### Phase 2 — Database + Auth (live data) ✅ (app side done)
1. Create a free Supabase project. _(you do this in Supabase)_
2. Run `supabase/schema.sql` in the Supabase SQL editor. _(you do this in Supabase)_
3. ✅ Password-protected login (Supabase Auth) — `app/login/page.tsx`, auth gate in `app/page.tsx`.
4. ✅ Replaced the mock data in `app/page.tsx` with live queries:
   - **Finance Pulse** ← `finance` (labels `net_worth` / `month_change` / `day_change`; sparkline from `net_worth` history).
   - **Key Tasks** ← starred, active `tasks`.
   - **Daily Habits** ← `habits` (parent groups + children, per-row `completed`).
   - **CRM · Kanban** ← active `tasks` grouped by `view` (today/week/month).
   - **Brain · Life Categories** ← live active-task counts per category.
   - **Goals** ← `goals` (period `month`).
   - **Nutrition** ← today's `nutrition` rows; totals computed client-side.
   - **Journal** ← latest `journal` entry (voice capture still Phase 4).
   - _Calendar stays static — no calendar table in the schema yet._
5. ✅ Tasks, habits, goals, and meals save on add / check. Empty tables
   offer one-click "Add starter habits / goals" seeding so a fresh
   database still fills the dashboard.

### Phase 3 — AI features (Claude)
- Classify a new task into a category + priority.
- Summarize a journal transcript.
- Estimate calories/protein from a meal description or photo.
- Answer "what are the top 3 things I should do right now?" from your task rows.
  (This is the bottom **Ask** bar — currently a stub.)

### Phase 4 — Voice capture (Telegram + Whisper)
- A Vercel serverless function as a Telegram bot webhook.
- Voice note → Whisper transcribes → Claude classifies → row saved → bot confirms.
- Also handles text messages and meal photos.

### Phase 5 — Polish + deploy
- Make it a mobile-installable PWA.
- Deploy to Vercel, connect the GitHub repo for auto-deploys.

## Running it locally
```powershell
cd C:\Users\tyler\life-os-setup
npm.cmd install
npm.cmd run dev
```
Then open http://localhost:3000

## Project layout
```
life-os-setup/
├── app/
│   ├── globals.css      # Tailwind + base styles
│   ├── layout.tsx       # root layout, fonts, metadata
│   └── page.tsx         # the Operator dashboard (mock data for now)
├── supabase/
│   └── schema.sql       # database tables + row-level security
├── .env.local.example   # copy to .env.local and add your keys
├── tailwind.config.ts
└── package.json
```

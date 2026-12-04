# WhatsApp English Simulator — Project Decisions

## What this is
A WhatsApp-style English conversation simulator. An AI plays the other person; the user replies; a second AI evaluates the English at the end.

## Tech stack
- **Front-end:** Next.js 15 (App Router) + React 19 + TypeScript, Tailwind CSS + shadcn/ui (Radix), Zustand for chat state
- **Back-end:** Next.js route handlers in `app/api/` (serverless on Vercel)
- **AI:** OpenAI — `gpt-4o-mini` for persona/helper, `gpt-4o` for evaluator (override with `EVALUATOR_MODEL`). All prompts are built on the server; responses use structured outputs (`json_schema` strict)
- **Auth + DB:** Supabase (email+password; tables `sessions`, `invites`, `usage_daily`, `study_context`, RLS on all)
- **Voice:** Web Speech API in the browser (mic dictation + TTS) — `hooks/useVoice.ts`, no server cost. Live voice calls via **Gemini Live** (`@google/genai`; works on the free tier with low limits, billing optional) — `hooks/useLiveCall.ts`
- **Local dev:** `npm run dev` (Next.js dev server on http://localhost:3000)

## Auth
Supabase email+password (`signInWithPassword`). Sem Google OAuth. Contas são criadas de três formas:
1. Dashboard do Supabase (Authentication → Users → Add user)
2. Admin cria direto pela aba Admin em `/profile` (`POST /api/admin/create-user`)
3. Convidado se registra por um link de convite `/invite/[token]`

O client lê `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` diretamente (não existe mais `/api/config`). Toda chamada de API envia o JWT do Supabase como `Authorization: Bearer <token>`; o servidor valida com `supabase.auth.getUser(token)` usando a service_role key (`requireAuth` em `lib/supabase/server.ts`).

### Admin e convites
- Admin = usuário com `app_metadata.is_admin = true`. Para definir, no SQL Editor:
  ```sql
  UPDATE auth.users SET raw_app_meta_data = raw_app_meta_data || '{"is_admin": true}' WHERE email = '...';
  ```
- Admins veem a aba Admin em `/profile` (`components/profile/AdminInvites.tsx`): criar usuários e gerar/revogar links de convite.
- Rotas admin (protegidas por `requireAdmin`): `POST /api/admin/create-user`, `GET/POST /api/admin/invites`, `PATCH /api/admin/invites/[token]` (revogar), `DELETE /api/admin/invites/[token]` (excluir da lista; contas criadas não são afetadas).
- Rotas públicas de convite: `GET /api/invite/[token]` (valida), `POST /api/invite/register` (cria conta). O registro reivindica o convite de forma atômica (update condicional `used_by IS NULL AND used_at IS NULL AND revoked = false`).
- Tabela `invites` só é acessada pelo service role (RLS ligado, sem policies).

## User context
- The app is used mainly by Luiz (owner/admin). He studies conversation at Fluency and keeps his lessons in Notion.
- Level: A2/B1
- Recurring mistakes: missing verb ("there many" → "there are many"), wrong article ("the Canada", "a nice food"), has/have, word order ("want visit to"), prepositions on/at/in
- Feedback language: English with Portuguese explanations
- The student profile + recurring mistakes live in `STUDENT_PROFILE` (`lib/prompts.ts`) and feed the evaluator

## Current scenarios (10 total)
| Code | Category | Level | Title |
|------|----------|-------|-------|
| WORK_01 | work | beginner | Recruiter Outreach |
| WORK_02 | work | intermediate | Culture Fit Interview |
| WORK_03 | work | challenging | Technical Interview Debrief |
| TRVL_01 | travel | beginner | Hotel Check-in Problem |
| TRVL_02 | travel | intermediate | Airbnb Host Local Tips |
| TRVL_03 | travel | challenging | Flight Delay — Airline Support |
| DAY_01 | day | beginner | New Coworker Introduction |
| DAY_02 | day | intermediate | Weekend Plans with a Friend |
| DAY_03 | day | challenging | Sports Debate with a Friend |
| SOC_01 | social | intermediate | Catching Up with a Friend Abroad |

## Free practice (`/practice`)
Personas in `PRACTICE_PERSONAS` (`lib/personas.ts`: Jake, Emma, Priya, Liam), each with topics (`opening` = first messages). `practiceScenario()` turns persona + topic into a synthetic `Scenario` with code `FREE_<ID>` and `category: 'free'`; `findScenario(code)` resolves fixed scenarios + practice codes (used by `/api/chat`, `/api/voice/token`, progress). No goal/hidden info; the persona only sets `end` when the user says goodbye. To add a persona, add an entry to `PRACTICE_PERSONAS` (no Study doc needed).

To add new scenarios: add an object to the `SCENARIOS` array in `lib/scenarios.ts`. Also save a doc in `docs/scenarios/<CODE>.md` — the Study tab (`/study`) lists every entry in `SCENARIOS` and renders that markdown as the scenario guide at `/study/<CODE>`.

## Knowledge base
User materials go in `knowledge/`. When adding scenarios based on new material, read all files in `knowledge/` first and base vocabulary, topics, and context on that content. Do NOT change existing scenarios; add new ones.

The Study tab renders `knowledge/*.md` too, but the topic list is hardcoded: a new knowledge file only shows up after adding it to `KNOWLEDGE_TOPICS` in `app/study/page.tsx` and `KNOWLEDGE_SLUGS` in `app/study/[slug]/page.tsx`.

---

## Project layout (key files)
- `app/` — pages: `login`, `scenarios`, `practice`, `chat`, `evaluation`, `progress`, `study` (+ `[slug]`), `profile`, `invite/[token]`
- `app/api/` — `chat`, `sessions`, `admin/create-user`, `admin/invites` (+ `[token]`), `invite/[token]`, `invite/register`
- `hooks/useChat.ts` — Zustand store with the whole chat state (persisted in `sessionStorage`, survives refresh)
- `hooks/useVoice.ts` — Web Speech dictation + TTS; `hooks/useFavorites.ts` — favorite scenarios
- `lib/scenarios.ts`, `lib/prompts.ts` (persona/helper/evaluator prompts — server only), `lib/api.ts` (client fetch helpers), `lib/preferences.ts` (profile prefs), `lib/types.ts`, `lib/utils.ts`
- `lib/supabase/client.ts` (browser) / `lib/supabase/server.ts` (`requireAuth`, `requireAdmin`, `getAdminClient`)
- `contexts/auth-context.tsx` — `AuthProvider` + `useAuth`
- `lib/server/ai.ts` (OpenAI calls + JSON schemas), `lib/server/usage.ts` (daily limit) — server only
- `supabase/schema.sql` — full DB schema

---

## First-time setup

### 1. Env vars
```
cp .env.example .env
```
- `OPENAI_API_KEY` — https://platform.openai.com/api-keys
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Supabase → **Settings → API**
- `GEMINI_API_KEY` — voice calls (Gemini Live) — https://aistudio.google.com/apikey (project "EnglishApp"). Without it the 📞 shows "Voz não configurada (GEMINI_API_KEY)".
  - Billing is optional: the free tier works but has low daily limits and Google may use the data. If calls fail with quota/429 or "model not available" (Vercel logs: `Gemini token error`), enable billing in AI Studio.
- Optional: `EVALUATOR_MODEL` (default `gpt-4o`), `DAILY_REQUEST_LIMIT` (default 300 AI requests/user/day), `GEMINI_LIVE_MODEL` (default `gemini-3.8-live`), `GEMINI_LIVE_VOICE` (prebuilt voice name), `DAILY_VOICE_SECONDS` (default 1800)
- Or pull everything from Vercel: `vercel env pull .env.local`

### 2. Supabase
1. Use um dos seus projetos existentes em supabase.com
2. No **SQL Editor**, rode `supabase/schema.sql` (cria `sessions`, `invites`, `usage_daily` + função `increment_usage`, RLS, policies e índice; idempotente)
3. Crie sua conta: **Authentication → Users → Add user** (email + senha)
4. (Opcional) Torne-se admin com o `UPDATE auth.users ...` acima

### 3. Local development
```
npm install
npm run dev
# open http://localhost:3000
```

### 4. Deploy to Vercel
Set the 4 env vars in Vercel (**Settings → Environment Variables**) and redeploy, or via CLI:
```
npm install -g vercel
vercel login
vercel --prod
```
In Supabase → Auth → URL Configuration, add your Vercel URL.

---

## Mobile / PWA
- Mobile-first, dark only. Design tokens: CSS vars `--c-*` in `app/globals.css` + semantic Tailwind names in `tailwind.config.ts` (`bg-surface`, `text-fg`, `text-muted`, `text-body`/`caption`/`footnote`/`title`…, `rounded-control/card/sheet`, `z-nav/sheet/modal/call/toast`, `min-h-touch`). `wa-*` classes are legacy aliases. No hex/`text-[px]` in JSX.
- Inputs ≥ 16px (no iOS zoom); tap targets ≥ 44px; icon buttons need `aria-label`.
- App height follows `visualViewport` (`components/layout/ViewportHeight.tsx`, body is `position: fixed`); safe areas via `.pt-safe/.pb-safe` or `var(--safe-bottom)`; `.content-gutter` centers pages at 48rem on desktop.
- Modals = `components/ui/bottom-sheet.tsx` (Radix Dialog). Heavy modals are `next/dynamic`.
- PWA: `app/manifest.ts`, icons in `public/icons` (from `icon.svg`), service worker served by `app/sw.js/route.ts` (version = commit SHA; never caches `/api/*`, other origins, non-GET or RSC), `app/offline` (server component), `components/layout/PwaManager.tsx` (register, update toast, offline notice, warm `/study`), install card `components/profile/InstallApp.tsx`.

## Architecture notes
- Secrets (`OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are server-side only. Only the `NEXT_PUBLIC_*` Supabase URL/anon key reach the browser (safe by design).
- `POST /api/chat` never receives prompts — the client sends `scenarioCode` + data and the server builds the prompt (`lib/prompts.ts`) and calls OpenAI (`lib/server/ai.ts`):
  - `persona`: `{ scenarioCode, engagement, correction, messages }` → `{ messages: string[], flow: 'good'|'ok'|'bad', end: boolean, fixes: [{ wrong, right, note }] }` (last 12 messages)
  - `helper`: `{ scenarioCode, text }` (Portuguese) → `{ suggestions: [{ text, note }] }` (3 options)
  - `evaluator`: `{ scenarioCode, messages, helpCount, engagementLog, feedbackLang }` → `{ evaluation }`
  - Only `user`/`assistant` roles are accepted; content capped at 2000 chars.
- Daily limit per user in Supabase (`usage_daily` + `increment_usage`, day in America/Sao_Paulo): `DAILY_REQUEST_LIMIT` AI requests/day → 429. Fails open if the table is missing. `voice_seconds` counts live-call time (`DAILY_VOICE_SECONDS`).
- Voice calls (📞 in the chat header): `POST /api/voice/token` `{ scenarioCode, messages }` builds the voice persona prompt (`buildVoicePrompt`, includes the last 12 chat messages) and returns a single-use Gemini ephemeral token with the model + config **locked** (`lib/server/voice.ts`), plus `maxSeconds` (≤ 600 s/call, limited by today's remaining voice seconds). The browser connects straight to Gemini Live (mic 16 kHz PCM via AudioWorklet, plays 24 kHz PCM); input/output transcriptions are added to the chat as normal messages, so the evaluation covers the call. On hang-up the client reports the duration to `POST /api/voice/usage`.
- Consecutive messages with the same role are merged before sending to OpenAI (`mergeConsecutiveRoles` in `lib/utils.ts`).
- Persona replies are structured JSON: each item in `messages` becomes a WhatsApp bubble; `flow` drives engagement; `end` closes the conversation.
- Engagement starts at 70 (0–100): good +5, ok −2, bad −15. It feeds back into the persona prompt and is logged in `engagement_log`.
- Sessions are saved via `POST /api/sessions` (server, service role; whitelisted fields, size-capped: 80 messages × 2000 chars, evaluation ≤ 20 KB, `engagement_log` without timestamps). They are saved even if the evaluation fails (`evaluation` = null). Users read only their own sessions (RLS).
- Live corrections: level `off | light | teacher` (`CORRECTION_LEVELS` in `lib/preferences.ts`, default light; picker in `/practice` and `/profile`, applies to scenarios too). The persona returns `fixes` for the user's last message (light ≤ 1 clear error, teacher ≤ 3 with the rule in Portuguese); `useChat` stores them on that message (`Message.fixes`, not sent back to the AI nor saved) and `MessageBubble` shows them under the bubble.
- Profile preferences (feedback language pt/en, notification sound, correction level) live in `lib/preferences.ts` and are applied to the evaluator prompt / chat sounds.

## Notion (study context)
- Source of truth: 3 Notion data sources (API `2025-09-03`) — Vocabulary (Word, Translation, Theme, Lesson, Status), Mistakes (Wrong, Correct, Rule, Count, Last seen), Lessons (Title, Number, Teacher, Theme, Date, Key phrases). IDs default in `lib/notion/client.ts` (override `NOTION_*_DS`). The databases must be shared with the Notion integration (`NOTION_TOKEN`).
- Sync, never read Notion during a conversation: `POST /api/notion/sync` (admin, button in `/profile` → Admin) and daily Vercel Cron `GET /api/cron/notion-sync` (`CRON_SECRET`, syncs every admin). Builds a compact digest (`lib/notion/digest.ts`) stored in `study_context` (1 row per user, `hash` + `synced_at`).
- `/api/chat` loads the digest (5-min in-memory cache, `lib/server/study-context.ts`) and `selectContext` picks ~15 words (status learning/new, recent lessons) for the persona and the top 5 mistakes for the evaluator. The evaluator returns `erros_repetidos` and `erros_novos`.
- Write-back (`NOTION_WRITEBACK=1`, admins only): when a session is saved, `after()` bumps Count/Last seen of repeated mistakes and creates up to 3 new ones (`lib/notion/writeback.ts`, deduped by normalized text).
- `GET /api/study-context` returns status/counts/themes with an ETag.

## Build order (original spec)
- [x] (a) WhatsApp page + persona + scenarios
- [x] (b) Evaluation
- [x] (c) History/Progress
- [x] (d) Help button ("How do I say…?")
- [ ] (e) Deploy — run `vercel --prod` when ready (status not tracked here)

## Extra features built
- [x] Voice mode via Web Speech API (mic dictation + TTS)
- [x] Live voice calls via Gemini Live (ephemeral tokens)
- [x] Free practice `/practice` + live corrections Off/Light/Teacher
- [x] Study tab (knowledge materials + per-scenario guides)
- [x] Profile with preferences; Admin tab with user creation + invite links

## Optional features (not yet built)
- Scenario editor UI (create/edit without touching code)

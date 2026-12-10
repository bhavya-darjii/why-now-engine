# CONTEXT_MAP — whynow
- **Files parsed**: 17 | **Nodes**: 130 | **Edges**: 120
- **Rule**: Read this map first, then query `graph.json` before opening full files.

## Hub Nodes (Highest Blast Radius)
- `lib/pipeline.ts` (file, `lib/pipeline.ts:1`) — 20 connections
- `CLAUDE.md` (file, `CLAUDE.md:1`) — 18 connections
- `lib/sources.ts` (file, `lib/sources.ts:1`) — 14 connections
- `app/page.tsx` (file, `app/page.tsx:1`) — 12 connections
- `lib/llm.ts` (file, `lib/llm.ts:1`) — 12 connections
- `docs/TECH_BRIEF.md` (file, `docs/TECH_BRIEF.md:1`) — 10 connections
- `app/api/run/route.ts` (file, `app/api/run/route.ts:1`) — 6 connections

## API Routes / Entrypoints
- `POST /app/api/plan/route.ts` (`app/api/plan/route.ts:1`)
- `POST /app/api/run/route.ts` (`app/api/run/route.ts:1`)

## Environment Variables Referenced
- `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_MAX_USD`, `VERCEL`, `WHYNOW_ANTHROPIC_BASE_URL`, `WHYNOW_MAX_USD_PER_RUN`, `WHYNOW_MODEL_FAST`, `WHYNOW_MODEL_JUDGE`

## File & Symbol Index
- `AGENTS.md`
- `CLAUDE.md`
- `README.md`
- `eslint.config.mjs`
- `next-env.d.ts`
- `next.config.ts`
- `app/layout.tsx` — RootLayout:20
- `app/page.tsx` — Badge:44, fmtDate:48, Home:52, makePlan:66, run:84, updateTrigger:122, exportCsv:144, LeadCard:327
- `app/api/plan/route.ts` — POST:7
- `app/api/run/route.ts` — POST:8, emit:21
- `docs/TECH_BRIEF.md`
- `lib/ledger.ts` — writeLedger:10
- `lib/llm.ts` — client:17, BudgetExceeded:33, Meter:36, ModelRefused:52, structured:55
- `lib/pipeline.ts` — isUrl:20, guardInput:24, buildPlan:53, harvest:97, norm:134, companyKey:138, extract:146, signalsBlock:222, judge:228, check:287, roleKeywords:316, confirmHiring:324 ...
- `lib/score.ts` — decay:6, signalPoints:10, scoreLead:24, confidenceOf:36
- `lib/sources.ts` — cleanHtml:7, fetchWithTimeout:23, withRetry:34, fetchPageText:47, googleNews:62, hackerNews:91, checkLink:115, slugsFor:138, getJson:147, boardsForSlug:157, norm:158, careersBoard:189
- `lib/types.ts`

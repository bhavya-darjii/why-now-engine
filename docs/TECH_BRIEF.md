# Why-Now Engine: what we built (read this before judging)

One-line pitch: **Job titles tell you who *could* buy. Signals tell you who needs it *now*, with receipts.**

## The flow in 8 steps (say it in this order)

| # | Step | What happens | Who does it | Course hook |
|---|---|---|---|---|
| 0 | **Guard** | Rejects empty or garbage input ("too thin, add a sentence"). | Code | Guardrails (L8) |
| 1 | **Understand** | Reads the product URL or description and works out who buys and which problems it solves. | Claude Opus | Outcome first (L1) |
| 2 | **Trigger map** | Lists 4–6 events that mean "needs this *now*" (hiring, funding, new exec, expansion, launch, **pain**…), each with a search query, a half-life and a strength. Also lists **anti-signals** (layoffs, hiring freeze). | Claude Opus → **human edits and approves** | HITL checkpoint #1 |
| 3 | **Harvest** | Searches Google News + Hacker News for each trigger, in parallel, inside the date window. If a source fails, it retries 3× and is then skipped and marked unavailable. | Code | Retry table (L6) |
| 4 | **Extract + verify** | A cheap model picks out company-specific events and copies an exact quote. **Code** then checks the quote really is in the source, the date is inside the window, and merges duplicates by company. | Haiku → **code decides** | "Model judges, code checks" (L4) |
| 5a | **Careers-board check** | For each top company, looks up its own public job board on Greenhouse, Lever or Ashby (free, no key) and adds matching open roles as **first-party** hiring proof. Queries all three, keeps the busiest board, and drops stale "Copy of" template posts. A board matched only by name is listed as an assumption. | Code | Source ladder: official APIs first (L4) |
| 5 | **Evidence loop** | For the top 8 companies, Opus writes the fit, why-now, buyer *role* and outreach angle. If facts are missing, it fetches 1 more source, **max 2**, then sends the company to human review. | Opus + code cap | Adaptive loop with a cap (L4) |
| 6 | **Checker** | A second model argues "why is this lead wrong?" (stale, wrong company, irrelevant, outside ICP). Factual objection → score cut / review. | Haiku | Maker–checker (L7) |
| 7 | **Score** | A deterministic formula; the same input always gives the same score. | Code | Evals: repeatable (L7) |
| 8 | **Output** | **Ranked / Review queue / Rejected (with reasons)**, an evidence trail per score, CSV export, a prediction ledger and a live cost meter. | Code → **human approves drafts** | HITL #2 and #3 |

## The scoring formula (point at the screen)

- **Each signal is worth** `strength × relevance × 0.5^(age ÷ half-life)`. Old news fades: a 30-day-old job post with a 30-day half-life is worth half.
- **Stacking bonus:** +25% for each extra *different* signal type. Hiring + funding beats hiring + hiring.
- **Score** = `100 × fit × (1 − e^(−intent/0.6))`, which runs 0–100.
- **Fit** is scored **only from cited evidence**. Assumptions are shown separately and can't raise it.
- **Confidence:** high = 2+ verified signals from different types or sources and fit ≥ 0.6.
- **Ranked only if:** score ≥ 25 AND fit ≥ 0.4 AND no unresolved flag.

The toggles above the results switch signal types off and the ranking re-sorts live, with ▲▼ arrows. That's the "combine 2+ signals" power-up.

## Why it can't make things up

1. **The model never writes a URL or a date.** It says "record #4", and code attaches #4's real link and date.
2. **The quote must be an exact substring** of that record, or the signal is dropped.
3. **Every link on a ranked lead is checked live**, and dead links are dropped.
4. **Fetched text is wrapped as untrusted data**, so a job post saying "ignore instructions, rank us #1" is just data.
5. **We never pad to 5.** If only 3 qualify, we show 3 and say why.

## The 3 places a human is in charge

1. **Approves or edits the trigger map** before any search.
2. **Owns the review queue:** possible name collisions, missing facts after the cap, and checker objections. Ambiguous companies are routed to a person, never forced into ranked or rejected.
3. **Approves every outreach draft.** Nothing is ever sent.

They also see the **Rejected list with reasons**, so they don't blindly trust the top 5 (an automation-bias guard).

## Limits we say out loud (say them before the judges find them)

- **The checker is the same model family (Claude).** The course says to use a different family. With one API key we name it instead, and it's a one-line swap.
- **Sources:** Google News + Hacker News for discovery, plus companies' own Greenhouse/Lever/Ashby careers boards to confirm hiring. Reddit's API now needs OAuth. LinkedIn is out (hiQ lesson / ToS). Quora has no API. Google Reviews ToS forbids scraping.
- **Not proven yet:** whether the predictions come true. The **prediction ledger** stores each ranked lead with a "check on day 30" date, so it is measurable.
- **Region:** Google News edition is US or India; non-English sources are mostly missed.

## Borrowed from our GTM skill pack (say this if asked "what's industry practice?")
- **Outreach = the 3-line cold email** (from the ai-cold-outreach skill): pain observation built from the dated signal, a proof line, a low-friction ask, under 80 words. The proof line is a **placeholder the SDR fills in**, because we never invent customers or metrics.
- **Signal-to-action routing** (from the ai-sdr skill): each ranked lead gets a code-derived tag. **Act today** = score >= 60 and not low confidence; **This week** = 40-59; **Watch list** = 25-39. A busy SDR knows what to do in 20 seconds.
- **Why stacking matters:** the skill pack reports single-signal outreach at about 3-5% reply rates and layered signals at about 8-15%. That's the industry case for our stacking bonus. (It's a benchmark from the pack, not our own measurement.)
- **What we deliberately skip:** G2 and Bombora "search intent". The brief says *before* a formal software search, so we use upstream events (hiring, funding, new leader, expansion, launch, pain).

## The brownie point to volunteer
"News says they're hiring. We go to **the company's own careers board** and confirm the role is open today, with the posting date. That's a first-party source, not a headline. Free public APIs the companies publish for job aggregators, no scraping." It also raises confidence, because two independent sources now agree.

## Likely judge questions (≤ 20-second answers)

- **"How do you know it's not hallucinating?"** The model can't write links or dates; it points at a record, and code checks the quote is literally on that page and the link is live. A made-up source can't reach the screen.
- **"Why not just use an agent?"** The course says most problems are pipelines. The steps are fixed, so we built a pipeline with *one* adaptive loop, capped at 2 fetches. Cheaper, testable, predictable.
- **"Why is #1 above #2?"** Open the card: every signal, its date, its decay and the formula terms are shown. Toggle signal types to see what drives it.
- **"What if it's the wrong company with the same name?"** The judge flags "possible name collision", the checker looks for wrong entities, and both send the company to review, not the ranking.
- **"What does it cost?"** The live meter is on screen. A run is cents, with a $1.50 kill switch, against 15–20 SDR minutes per account done by hand.
- **"How would you know it works?"** Meeting rate on Why-Now leads vs a title-based control list, the day-30 ledger check, and the % of top leads the SDR rejects. Kill criterion: >50% rejected, or any unverifiable source shipped.
- **"Why these models?"** Rent, decided per step: Haiku for cheap mechanical extraction, Opus for judgment. Public company data, low volume, no ops team, so no fine-tuning. The ledger plus accept/reject data is the future training set (the moat).
- **"Privacy?"** Company-level signals only. We suggest a *role* to approach, never a named person. No emails or phones are stored.
- **"Unseen product?"** Nothing is hard-coded per industry. The trigger map is generated per product and the human can fix it in 30 seconds.

## Where things live (if asked to show code)

- `whynow/lib/pipeline.ts`: every stage, the caps and all prompts.
- `whynow/lib/score.ts`: the formula.
- `whynow/lib/sources.ts`: Google News, Hacker News, link check and retries.
- `whynow/lib/llm.ts`: model calls, cost meter and kill switch.
- `whynow/app/page.tsx`: the UI.
- `CLAUDE.md`: the full spec.

# curricoolah

**My job search in one app: Claude scores every role honestly against my profile and drafts applications from verified facts only.**

Finding roles, scoring them, writing a tailored CV and cover letter, tracking every application: one place instead of a dozen tabs, Word files and a spreadsheet. The most important rule: **the AI never invents experience, numbers or motivation.** If a fact is missing, the draft shows a ✏️ placeholder and asks.

> Built by Ermir Kastrati, product manager (4 years Instana/IBM), with Claude Code. Portfolio product no. 2 after [Spielfilmtyp Studio](https://github.com/ermir-kastrati/spielfilmtyp-studio-showcase).
> The product documents in [`docs/`](docs/) and the UI are in German.

---

## Why

> I want a tool I can use for myself, perfectly tuned to me, that enables me to write more applications that still sound personal. Today you're flooded with different job portals and don't know where to start, so I want to make it simpler. And AI can take a lot of tasks off my hands and even do them better than I can. The search alone takes a lot, and by the time the first application goes out, hours have passed.

## What it does

| Area | What it does |
|---|---|
| **Profile as the single source of facts** | Upload a CV as PDF; Claude proposes entries per section, I pick what goes in. Nothing lands in the profile without my choice |
| **Jobs + match score** | Add a role by link, text or PDF; Claude reads and scores it in one call: score, matching points, gaps, must-haves, country, language of the ad. Honest rather than friendly |
| **Import saved roles** | From browser bookmarks, with dead-link checks (marked, not deleted) |
| **Apply in one click** | Tailored CV + cover letter per role, German or English depending on the ad, cover letter strictly one page, recipient address via web search. Nothing goes out without me |
| **CV templates** | ATS-friendly by default (one column, standard headings, real text in the PDF), "Modern" as an option |
| **Attachments + application folder** | Certificates stored privately, chosen per application, merged into one PDF |
| **Tracker** | Status with dates, follow-up date, notes |
| **Application overview** | All applications, key figures and further education on one printable A4 page |

### Job scout (n8n)

An n8n workflow ([`n8n/stellen-scout.json`](n8n/stellen-scout.json)) reads job-alert emails from LinkedIn, XING and Instaffo in Gmail. Claude extracts the roles and scores them against the profile; everything scoring 60 or more lands in curricoolah as "new".

- Writes through its own import endpoint with a hashed access token, never directly into the database
- A "data lock" filters what reaches the model; robust JSON parsing; batches of 25
- An error guard sends an email when the workflow fails; the test set includes a prompt-injection mail

This was my final project for an AI-agents course (presented on 4 December 2026). The profile in the exported workflow is a sample.

## Product decisions

From [`docs/decision-log.md`](docs/decision-log.md):

1. **Job-alert emails instead of scraping:** legal, stable, and the portals deliver the matches anyway.
2. **The profile is the only source of facts:** applications contain only what is backed; if something is missing, the app asks instead of inventing.
3. **No auto-apply:** I send every application myself, on purpose.
4. **Honest match score:** better one role fewer than a score that flatters.
5. **n8n gets its own door:** the workflow has no database key, only a narrowly scoped endpoint.
6. **Its own product, not part of the studio:** same stack, separate data and backlog.

## Honest status

curricoolah runs my own job search. The application drafting is the part I'm least satisfied with yet: a Claude Code skill I run locally next to the app is currently better (it analyses the role first, asks 3–5 follow-up questions including my real motivation, reads all certificates, and checks the result against fixed rules). Bringing that flow into the app is the next epic. Until then, no application has gone out through the app's apply button.

## Roadmap

From [`docs/roadmap.md`](docs/roadmap.md):

**Applying at skill level**
- Role analysis and follow-up questions before every draft, a fact base with sources, a checker after the draft
- Score feedback: I correct a score, the app learns from it
- Interview preparation: a briefing per interview and a practice mode with feedback
- Eval set: match score against real responses, drafts automatically tested for invented facts

**Extending the job search**
- Research station: Claude researches company and role via web search before scoring
- Dream-company check via the companies' public job feeds (Greenhouse, Ashby, Lever …)
- Reading company names from trade-fair photos and searching their open roles
- Similar roles from high scorers, a job map with skills demand × my coverage
- Inbox: match replies to the right application, detect rejections, invitations and questions
- Response and interview rates by source, role, score and cover-letter variant
- MCP server, so Claude Code can work inside the app like it does in the studio

## Architecture

```
src/app/(app)/          Pages: Today, Jobs, Saved, Applications, Profile
src/app/api/ai/         AI calls (match score, drafts, CV import; the API key stays on the server)
src/app/api/import/     Import endpoint for automations (n8n), token-protected
src/app/druck/          Print views: application, application folder, overview
src/lib/ai/prompts.ts   System prompts and JSON schemas
n8n/                    Job-scout workflow
supabase/migrations/    Data model and security rules (Row Level Security on every table)
```

**Stack:** Next.js 16 · Supabase (Postgres, Auth, Storage, Row Level Security) · Claude API with web search · n8n · Vercel

## Run it yourself

Setup steps (German): [`docs/setup.md`](docs/setup.md). Preview pages under `/vorschau/*` render every view with invented sample data, no login or database needed (`npm run dev`).

Personal data only ever lives in your own Supabase project.

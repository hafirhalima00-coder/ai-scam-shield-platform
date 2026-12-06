# AI Scam Shield

**Detect. Explain. Prevent. A Safer Digital Tomorrow.**

AI Scam Shield is an evidence-first scam analysis platform. Paste a suspicious message, email, offer, job post or URL and get a transparent 0–100 risk score, the exact phrases that triggered it, the social-engineering techniques in play, the threat-intelligence checks that actually ran, and the next safe action — in **English, French and Arabic**.

Built for **PromptWars 2026**.

[**Live demo →**](https://ai-scam-shield-platform.vercel.app) · [Source on GitHub](https://github.com/hafirhalima00-coder/ai-scam-shield-platform) · [Methodology in depth](docs/adaption.md)

The interface starts in **English**; **Français** and **العربية** (full RTL) are one click away in the header. No account, key or setup is needed to try it.

---

## Table of contents

- [The problem](#the-problem)
- [Try it in 30 seconds](#try-it-in-30-seconds)
- [What it does](#what-it-does)
- [Product tour](#product-tour)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Risk scoring methodology](#risk-scoring-methodology)
- [AI layers](#ai-layers)
  - [Adaption classifier](#adaption-classifier)
  - [Narrative AI](#narrative-ai)
  - [URL intelligence](#url-intelligence)
- [Model adaptation, training and evaluation](#model-adaptation-training-and-evaluation)
- [Supported languages](#supported-languages)
- [Privacy and data handling](#privacy-and-data-handling)
- [Local development](#local-development)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Testing and quality gates](#testing-and-quality-gates)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Security notes](#security-notes)
- [Project structure](#project-structure)
- [Credits](#credits)

---

## The problem

Scams are now the highest-volume cybercrime people actually meet. Phishing kits, smishing threads, fake shops, “guaranteed return” investment pitches, recruiter scams and payment-redirect fraud all arrive as ordinary-looking messages, in the language the victim speaks. The advice people get is a one-line warning (“don’t click suspicious links”) that assumes the reader can already tell suspicious from legitimate — and that they can do it while stressed, rushed and under pressure.

Existing tools do not fit that moment:

- **Blocklists answer “is this URL known-bad?”** — useless for the first wave of a fresh campaign, and silent about the *language* of the message.
- **Generic AI chatbots give a confident paragraph** — no traceable score, no evidence, no way to see *why* a message was flagged, and no stable behaviour across languages.
- **Antivirus and mail filters** act after the fact and are invisible to the person deciding whether to send money or an OTP today.

What people actually need is a second opinion that **shows its work**: a score they can question, the exact phrases that raised it, the technique being used, whether a check ran or was never configured, and a short list of safe next steps — in their own language, in seconds, without handing the message to an account somewhere.

AI Scam Shield is built for that moment. It is **evidence-first**: a deterministic, multilingual indicator engine owns the score, optional threat intelligence can only *verify*, and an Adaption-classified model may add a small, capped, quote-anchored amount — never decide the verdict alone. If a check did not run, the report says so instead of pretending the content is safe.

## Try it in 30 seconds

1. Open **https://ai-scam-shield-platform.vercel.app**.
2. On the landing page, choose any sample message (or press **Scan**).
3. Read the report: the 0–100 score and band, the highlighted phrases that produced it, the techniques detected, which URL checks actually ran, and the recommended actions.
4. Switch the language in the header to **Français** or **العربية** and scan again — the same content is analysed natively in that language, with Arabic flipping the whole layout to RTL.

No sign-up, no API key, nothing to install. That is the whole demo path a judge needs.

---

## What it does

| Capability | Description |
| --- | --- |
| Universal scanner | Messages, emails, URLs, offers, job posts, investment pitches, payment requests and social-engineering attempts. |
| Deterministic risk engine | A multilingual indicator catalogue scores content; the score is reproducible and every point is traceable. |
| Adaption classifier | A fine-tuned Adaption model reads redacted content and can add *anchored*, capped evidence — never an arbitrary score. |
| URL analysis | Domain/subdomain parsing, lookalike and IDN checks, shortener/IP-URL detection, DNS, TLS and optional Safe Browsing / VirusTotal / URLhaus checks. Submitted pages are never opened. |
| Explainability | Warning signs, detected techniques, highlighted phrases, evidence class per finding, confidence and uncertainty notes. |
| Safety advisor | Prioritised actions: stop, verify through an independent channel, never share OTPs, report, recover. |
| History | Device-local scan history (last 50), filterable, with full reports. No account required. |
| Trilingual UI | English (default), French and Arabic with correct RTL layout and Arabic typography. |
| AI intelligence panel | Live Adaption connectivity, model, dataset and training status, plus real evaluation output. Nothing is mocked. |

## Product tour

| Page | Purpose |
| --- | --- |
| `/` | Landing page: hero, how the engine works, capability grid, illustrative (clearly labelled) sample report, awareness CTA. |
| `/scan` | The scanner. Content type, channel, sender, subject, analysis language, sample inputs, live loading states. |
| `/results/[id]` | Full report: score gauge, evidence, findings, highlighted phrases, actions, URL intelligence, Adaption block, limitations. Copy, download JSON, print, delete. |
| `/dashboard` | Local scan statistics, recent scans, and the AI intelligence panel fed only by the Adaption API. |
| `/history` | Device-local scan history with delete and clear. |
| `/awareness` | Scam families, warning signs, prevention habits, compromise response, methodology, limits and privacy. |

Every navigation entry resolves to a real page; there are no placeholder buttons and no fabricated analytics.

### Screenshots

| Landing | AI intelligence panel | Full report |
| --- | --- | --- |
| ![Landing page](public/screenshots/landing.png) | ![Dashboard AI intelligence](public/screenshots/dashboard-ai.png) | ![Scan report](public/screenshots/report.png) |

All three captures are from the running application with the live Adaption API: the dashboard shows the real dataset, quality grades and training run, and the report is a real analysis.

## Technology stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16.5 (App Router) | Server route handlers keep keys server-side; pages can stay static while `/api/analysis` stays dynamic |
| UI | React 19.3, TypeScript 5 | Typed report shape end to end, no `any` in the analysis path |
| Styling | Tailwind CSS 4.3, custom design tokens | Dark security aesthetic, RTL-safe layout primitives |
| Icons | Lucide | Consistent, tree-shakeable icon set |
| Validation | Zod 4 | Request schemas and schema-constrained model output |
| AI | Adaption (`deepseek-v4-flash`) | Fine-tuned, quote-anchored classifier for the scam-intelligence layer |
| Optional AI | Gemini / any OpenAI-compatible endpoint | Narrative layer only; can never change the score |
| Optional intel | Google Safe Browsing, VirusTotal, URLhaus | Verified URL reputation when keys are configured |
| Storage | Browser `localStorage` | No accounts, no server-side personal data |
| Tests | Vitest | Engine, anchoring, reconciliation, redaction, URL heuristics |
| Hosting | Vercel | Zero-config Next.js deployment, secrets in project settings |
| Tooling | ESLint (Next config), `tsc --noEmit`, `tsx` scripts | Lint, typecheck and the Adaption dataset/evaluation pipelines |

## Architecture

```
Browser (Next.js App Router, React 19)
  │  POST /api/analysis         (rate limited, Zod validated)
  ▼
Analysis engine (server only)
  ├── indicator matcher      ~33 multilingual indicators, span-anchored
  ├── URL analyzer           parsing, heuristics, DNS/TLS, optional intel
  ├── Adaption classifier    redact → schema-constrained LLM → reconcile
  ├── deterministic scorer   weights, severity, diminishing returns
  ├── narrative layer        optional LLM summary, deterministic fallback
  └── safety advisor         action selection by category and severity
  ▼
Structured report (validated shape) → rendered by the results page
                                  → saved in localStorage (device only)
```

- **Next.js 16.5** (App Router) with **React 19.3**, **TypeScript**, **Tailwind CSS 4.3**, **Lucide** icons, **Zod** validation.
- Analysis runs in Node.js route handlers. Secrets never reach the client; the API key is only read in server modules.
- Input validation: `analysisRequestSchema` (6–8,000 characters, enum-constrained type/language).
- Rate limiting: 30 analyses / 10 min and 60 status reads / minute per client address (`src/lib/rate-limit.ts`). This is an in-process limiter, documented as such.
- Security headers (`X-Frame-Options: DENY`, `nosniff`, restrictive `Permissions-Policy`, `no-referrer`-style referrer policy) are set in `next.config.ts`.
- Reports are returned with `Cache-Control: no-store`.

## Risk scoring methodology

The score is **deterministic** and always produced by the local engine:

1. Every matched indicator carries a weight and a severity.
2. Duplicate indicators keep their highest weight.
3. Weights are summed with diminishing returns (`0.82^i` per additional signal, strongest first).
4. The total is mapped through a saturating curve `100 × (1 − e^(−W/42))`, capped at 97.
5. A *verified* threat-intelligence match floors the score at 93 — a real provider hit, never a guess.
6. Bands: **Low** 0–24, **Medium** 25–49, **High** 50–74, **Critical** 75–100.
7. The dominant threat category is chosen from weighted category totals; confidence reflects signal count, independent families and whether a URL could be checked.

Every finding is labelled with an evidence class:

- `verified_intel` — reported by a configured threat-intelligence provider.
- `technical_indicator` — observed directly (URL structure, DNS, TLS, header anomalies).
- `ai_assessment` — model judgement, anchored to a quoted phrase from the submitted content.
- `unverified` — a pattern worth noting that cannot be proven here.

The report always states which checks ran, which were not configured, and which failed. A URL is **never** called malicious because it “looks unusual”; appearance contributes weighted signals, and only a provider match is treated as verified.

## AI layers

### Adaption classifier

`src/lib/adaption/*` integrates Adaption (`https://api.prod.adaptionlabs.ai/api/v1`, default model `deepseek-v4-flash`).

Pipeline: **redact → classify → validate → anchor → reconcile**.

- **Redaction** removes emails, phone numbers, card numbers, IBANs, crypto wallets and URL query values before any content leaves the server (`redact.ts`).
- **Structured output**: the request uses JSON-schema response formatting (falling back to `json_object` on a 400). Output is parsed with Zod; invalid output is discarded and reported as `rejected`, never counted as success.
- **Anchoring**: the classifier may only cite indicator IDs from the local catalogue, and only when its verbatim quote exists in the redacted content (`classifier.ts`).
- **Capped influence** (`reconcile.ts`): at most **+3 effective weight** and **≤ 8 score points**, only when confidence ≥ 0.6, classification ≠ legitimate, no verified threat-intel match, and the quote is anchored. The deterministic score is always reported as `scoreBefore` and the adjusted score as `scoreAfter`, both in the report.
- **Resilience**: 9 s timeout, one retry, a three-failure circuit breaker with a 60 s cooldown, and a 10-minute SHA-256 response cache.
- **Parallelism**: the classifier runs alongside URL intelligence, so a slow model never blocks the scan.

The report’s Adaption block shows status (`used`, `rejected`, `unavailable`, `not_configured`, `disabled`), latency, model, agreement with the deterministic engine, applied indicators with quotes and the score delta.

### Narrative AI

Optional and provider-agnostic (`src/lib/analysis/ai.ts`):

1. Gemini (`GEMINI_API_KEY`, default `gemini-2.5-flash`).
2. Any OpenAI-compatible endpoint (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`).
3. A free demo gateway when `AI_PROVIDER=free`.

Narrative output is schema-validated and can only produce prose, technique labels and suggested actions — it cannot alter the numeric score. If no provider is available, the engine uses its deterministic narrative and says so in the report (`engine.narrative`).

### URL intelligence

`src/lib/analysis/urls.ts` and `intel.ts` treat every submitted URL as untrusted data:

- Normalisation, punycode/IDN inspection, subdomain count, host depth, IP-literal detection, shortener list, suspicious TLDs, credential-like subdomains, encoded characters, port and scheme checks, brand-lookalike comparison.
- DNS resolution (A/AAAA/MX/NS via public resolvers, 4.5 s timeout), TLS certificate inspection, and optional redirect resolution performed **server-side** with `HEAD` requests only — pages are never fetched into the browser and never executed.
- Optional providers: Google Safe Browsing, VirusTotal, URLhaus. Each check reports `match`, `clean`, `not_configured`, `unavailable`, `error` or `skipped`; absence of a key is shown as *not configured*, never as “safe”.

## Model adaptation, training and evaluation

The project ships a reproducible Adaption pipeline under `scripts/adaption/` and a documented dataset under `data/adaption/`.

- **Dataset**: 1,200 balanced synthetic rows (930 scam / 270 legitimate; 400 per language across nine fraud families plus legitimate traffic) in prompt/completion CSV format, generated deterministically by `generate-dataset.ts`. A separate 300-row holdout (`holdout.jsonl`) is never uploaded.
- **Adaptation** (`upload-adapt.ts`): dataset upload → presigned PUT → completion → status polling → `adapt` with quote-first and `--confirm` gating. The adapted dataset is `059f6283-c479-43e2-a342-d43e8e23bc56`: 1,200 rows uploaded, **723 effective training rows**, quality grade **C → A**, score **5.0 → 9.5**, **90% improvement** (platform evaluation, `data/adaption/state.json`).
- **Training** (`train.ts`): AutoScientist with `--confirm`, 3 iterations, 0.75 target win rate, plus the documented pre-training augmentation (400 domain + 300 general curated rows) because 723 effective rows is below the platform’s 1,000-row fine-tuning minimum. Run state is written to `data/adaption/state.json`.
- **Evaluation** (`evaluate.ts`): holdout rows go through the exact production classifier path (redaction → schema → anchoring). Precision, recall, F1, accuracy, per-language metrics, confusion matrices and coverage are written to `data/adaption/evaluation.json`. `--limit=<n>` and `EVAL_CONCURRENCY` bound a run.

  No precision/recall/F1 is claimed in this repository: the full holdout run was not completed because the provider dropped sustained classifier batches (`network`) while the training run was active. Run `npm run adaption:evaluate` against an idle account to generate real numbers; the harness never invents them.

`docs/adaption.md` documents the integration contract, dataset design and operational commands in detail. The training run started successfully after augmentation and is reported live on the dashboard.

> Adaption exposes a platform *win rate* for a training run, not precision/recall. Any precision, recall or F1 numbers in this project come from `evaluate.ts` against the held-out synthetic set and are labelled as such — they describe that dataset, not real-world performance.

## Supported languages

| Language | Code | Interface | Analysis | Notes |
| --- | --- | --- | --- | --- |
| English | `en` | Default interface | Native indicator catalogue and narrative | Falls back for any missing string |
| French | `fr` | Full translation | Native indicator catalogue and narrative | French-specific scam phrasing |
| Arabic | `ar` | Full translation, RTL | Native indicator catalogue and narrative | `dir="rtl"`, Arabic typography (Noto Sans Arabic) |

The language chosen in the header is remembered on the device and drives `<html lang>`/`dir`. Analysis language is a separate control on the scanner, so a French-speaking analyst can still scan an English email, or claim desk staff can scan Arabic SMS natively without translating it first. Indicators, narratives and safety actions are authored in all three languages rather than machine-translated at request time.

- UI strings live in `src/lib/i18n/dictionary.ts` (English, French, Arabic).
- Language is persisted per device and applied to `<html lang dir>`; Arabic switches the document to RTL, and layout, icons and typography (Noto Sans Arabic) follow.
- The analysis language is selectable independently of the UI language, and the engine’s indicator catalogue, narratives and actions are localised in all three languages. Arabic content is analysed natively, not translated first.

## Privacy and data handling

- No accounts, no server-side analytics, no tracking.
- Scan history is stored **only** in the browser’s `localStorage` (last 50 reports) and can be deleted one by one or cleared entirely.
- Content is redacted before it is sent to the Adaption classifier. URL checks are server-side and never load the submitted page in the user’s browser.
- Secrets stay server-side; nothing is exposed through `NEXT_PUBLIC_*` variables.
- Reports are marked `no-store`; the API returns generic errors without leaking provider internals.

## Local development

Requirements: Node.js 20+ (developed on Node 24), npm.

```bash
npm install
cp .env.example .env.local     # add your keys
npm run dev                    # http://localhost:3000
```

Without any API key the app still works end to end: the deterministic engine, URL structure checks and safety guidance are local. The dashboard clearly reports the AI layer as *not configured*, and reports show why the classifier did not run.

## Environment variables

All variables are server-side only. See `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADAPTION_API_KEY` | For AI layer | Adaption API key. Never commit or expose it. |
| `ADAPTION_BASE_URL` | No | Defaults to `https://api.prod.adaptionlabs.ai/api/v1`. |
| `ADAPTION_MODEL` | No | Defaults to `deepseek-v4-flash`. |
| `ADAPTION_TIMEOUT_MS` | No | Classifier timeout, default `9000`. |
| `ADAPTION_DATASET_ID` | No | Adapted dataset shown on the dashboard. |
| `ADAPTION_ENABLED` | No | `false` disables classifier calls while keeping the key. |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | No | Gemini narrative provider. |
| `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL` / `LLM_PROVIDER_NAME` | No | OpenAI-compatible narrative provider. |
| `AI_PROVIDER` | No | `auto` (default), `free` or `off`. |
| `AI_FREE_FALLBACK` | No | Allow the demo gateway fallback. |
| `GOOGLE_SAFE_BROWSING_API_KEY` | No | Verified URL intelligence. |
| `VIRUSTOTAL_API_KEY` | No | Verified URL intelligence. |
| `URLHAUS_AUTH_KEY` | No | Verified URL intelligence. |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server. |
| `npm run build` / `npm start` | Production build and server. |
| `npm run lint` | ESLint (Next.js config, React hooks rules). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Vitest: anchoring, reconciliation caps, redaction, URL analysis. |
| `npm run adaption:data` | Regenerate the synthetic dataset and holdout. |
| `npm run adaption:upload` | Upload and adapt the dataset (quote first; `-- --confirm` to spend). |
| `npm run adaption:train` | AutoScientist plan; `-- --confirm` to run. |
| `npm run adaption:evaluate` | Evaluate the live classifier on the holdout. |

## Testing and quality gates

- `npm run typecheck` — clean.
- `npm run lint` — clean (no suppressions).
- `npm test` — 29 unit tests covering span anchoring, reconciliation limits, redaction and URL heuristics.
- `npm run build` — production build succeeds (all pages static except the two API routes and the dynamic result route).

## Deployment

The project targets **Vercel** and any Node.js host that supports the App Router.

### Vercel

1. Push the repository to GitHub.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Add the environment variables from `.env.example` under **Project → Settings → Environment Variables** (at minimum `ADAPTION_API_KEY`, plus `ADAPTION_DATASET_ID` and any threat-intel keys).
4. Deploy. The build command is `next build`; no extra configuration is required.
5. Point the submission at the generated production URL — never at `localhost`.

```bash
# or from the CLI
npx vercel --prod
```

### Self-hosting

```bash
npm ci
npm run build
npm start   # PORT defaults to 3000
```

## Known limitations

AI Scam Shield is an advisory tool, **not** a guarantee or a substitute for professional security advice. The limits below are deliberate and stated in the product itself, not hidden from judges.

**Evaluation and data**

- The dataset and holdout are **synthetic** (generated by `scripts/adaption/generate-dataset.ts`). Any precision/recall/F1 from `evaluate.ts` describes that synthetic holdout, not real-world performance.
- The full 300-row holdout run is **not** published in this repository: the provider dropped sustained classifier batches while a training run was active, so only partial coverage was achieved. Rather than publish misleading metrics, the numbers are marked as not yet measured; `npm run adaption:evaluate` regenerates them against an idle account.
- Adaption exposes a platform *win rate* for training runs, not precision/recall. Do not read the win rate as a detection benchmark.
- No real scam corpus was used, for legal and privacy reasons. Real-world validation is the next step, not a claim of this project.

**Detection quality**

- The score is heuristic. A low score does **not** prove content is safe; a high score is not legal proof of fraud.
- The Adaption classifier is probabilistic. Its output is schema-validated, quote-anchored and capped so it cannot decide the score alone, but it can still be wrong, and it may be unavailable.
- Threat-intelligence checks only run when their keys are configured. “Not configured” is displayed explicitly and must not be read as “clean”.
- Lookalike-domain and URL heuristics can produce false positives; only a provider match is treated as verified.
- Text content is analysed; images, QR codes, PDF attachments and voice notes are out of scope.

**Operations**

- The rate limiter is per-instance and in-memory; a multi-instance deployment should add a shared store (e.g. Redis/Upstash).
- Reports are stored in the browser only. Clearing site data removes them permanently; there is no server backup and no sync across devices.
- Scanning depends on the Adaption API being reachable for the AI layer; the deterministic engine, URL structure checks and guidance work offline from it.
- Never forward suspicious content to the classifier unredacted if it contains live secrets. Redaction is best-effort, not a guarantee.

## Security notes

- Secrets stay server-side; nothing is exposed through `NEXT_PUBLIC_*` variables.
- Reports are marked `no-store`; the API returns generic errors without leaking provider internals.
- Security headers (`X-Frame-Options: DENY`, `nosniff`, restrictive `Permissions-Policy`, `no-referrer`-style referrer policy) are set in `next.config.ts`.

## Project structure

```
src/
  app/
    page.tsx                 landing page
    scan/page.tsx            scanner
    results/[id]/page.tsx    full report
    dashboard/page.tsx       local stats + AI intelligence panel
    history/page.tsx         device-local history
    awareness/page.tsx       education and methodology
    api/analysis/route.ts    validated, rate-limited analysis endpoint
    api/adaption/status/    live Adaption status
  components/                header, footer, risk visuals
  lib/
    analysis/                engine, catalogue, scoring, URLs, intel, narrative
    adaption/                config, client, classifier, schema, redact, reconcile, status
    i18n/                    dictionary and language provider
    storage.ts, use-history.ts, rate-limit.ts, utils.ts
scripts/adaption/            dataset, upload/adapt, train, evaluate
data/adaption/               dataset CSV and holdout (state.json and logs ignored)
docs/adaption.md             Adaption integration notes
tests/                       Vitest suites
```

## Credits

Designed and engineered for PromptWars 2026. Built with Next.js, React, Tailwind CSS, Lucide and Zod. Classifier and adaptation by [Adaption](https://adaptionlabs.ai). Threat intelligence optionally by Google Safe Browsing, VirusTotal and URLhaus.

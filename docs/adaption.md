# Adaption integration

AI Scam Shield uses [Adaption](https://adaptionlabs.ai) for two things:

1. A **schema-constrained classifier** that reads redacted content during every scan.
2. A **curated, adapted dataset** and an **AutoScientist** run that produced the model used in the intelligence panel.

This document describes the contract, the safety rules that constrain the classifier, and the commands that reproduce the dataset work.

## API contract

Base URL: `https://api.prod.adaptionlabs.ai/api/v1` (override with `ADAPTION_BASE_URL`).
Auth: `Authorization: Bearer $ADAPTION_API_KEY` — server-side only.
Default model: `deepseek-v4-flash`.

| Endpoint | Used by | Purpose |
| --- | --- | --- |
| `POST /chat/completions` | `src/lib/adaption/client.ts` | Classifier and connectivity probe |
| `GET /models` | `src/lib/adaption/status.ts` | Available models on the account |
| `GET /datasets` | `status.ts` | Dataset list and status |
| `GET /datasets/{id}/status` | `status.ts`, `train.ts` | Row count, progress, adapted state |
| `GET /datasets/{id}/evaluation` | `status.ts` | Dataset quality grades and scores |
| `GET /autoscientist` | `status.ts` | Training runs |
| `POST /autoscientist` | `scripts/adaption/train.ts` | Start a training run |
| `POST /datasets` → presigned `PUT` → `POST /datasets/{id}/upload/complete` | `scripts/adaption/upload-adapt.ts` | Dataset upload |
| `POST /datasets/{id}/adapt` | `upload-adapt.ts` | Quote and run adaptation |

No endpoints or capabilities beyond these are assumed.

## Classifier pipeline

`classifyWithAdaption()` in `src/lib/adaption/classifier.ts`:

1. **Config gate** — no key → `not_configured`; `ADAPTION_ENABLED=false` → `disabled`.
2. **Circuit breaker** — while open, calls return `unavailable: circuit_open` immediately. Three consecutive failures open it for 60 s.
3. **Redaction** — `redactForModel()` masks emails, phone numbers, card numbers, IBANs, crypto wallets and URL query values. The model never sees raw personal data.
4. **Cache** — SHA-256 of the redacted text + content type + language, 10-minute TTL, bounded size.
5. **Request** — `response_format: json_schema` (`strict: true`) built from the local indicator catalogue. A `400` triggers one retry with `json_object`.
6. **Validation** — the response is parsed with `adaptionClassificationSchema`; anything malformed is `rejected: schema_mismatch`, not a success.
7. **Anchoring** — the model may only vote for indicator IDs that exist locally, at most once each, and only when its verbatim quote appears in the redacted content. Rejected votes are counted.
8. **Resilience** — 9 s timeout, one retry for transient transport errors (network, timeout, rate limit, 5xx).

### What the classifier is allowed to change

`src/lib/adaption/reconcile.ts` is deliberately narrow. An accepted classification can add at most:

- **+3 effective weight**, and
- **8 score points**,

and only when *all* of the following hold:

- confidence ≥ 0.6,
- classification is `scam` or `suspicious` (never `legitimate`),
- at least one indicator is anchored with a verbatim quote,
- no verified threat-intelligence match exists (a provider hit already floors the score at 93).

The report always shows `scoreBefore` (deterministic engine), `scoreAfter`, the applied indicators with their quotes, the rejected count, and an agreement label (`agree`, `partial`, `disagree`, `insufficient`).

## Dashboard intelligence panel

`GET /api/adaption/status` (rate limited, `no-store`) aggregates real API data with a 45 s cache:

- integration state and key presence,
- connectivity latency and state (`ok`, `degraded`, `unreachable`, `not_configured`),
- configured model and available models,
- dataset id/name/status/rows, quality grades and scores before/after,
- latest AutoScientist run (status, iterations, best win rate, checkpoint availability),
- classifier health for the current instance (calls, successes, failures, last latency, last error, circuit state).

Nothing is invented. When a call fails the panel shows the failure, not a placeholder success.

## Dataset

`scripts/adaption/generate-dataset.ts` writes two deterministic artifacts:

| File | Rows | Purpose |
| --- | --- | --- |
| `data/adaption/scam-intelligence.csv` | 1,200 | Uploaded and adapted. 930 scam / 270 legitimate, 400 per language (EN/FR/AR), nine fraud families plus legitimate traffic. `prompt`,`completion` columns. |
| `data/adaption/holdout.jsonl` | 300 | Never uploaded. Used by `evaluate.ts` for honest precision/recall/F1. |

The generation seed is fixed, so the files are reproducible. Outputs are synthetic; they contain no real people, accounts or secrets.

## Reproduction commands

```bash
# 1. Regenerate the dataset and holdout
npm run adaption:data

# 2. Upload, wait for processing, then quote adaptation (spends nothing)
npm run adaption:upload

# 3. Run adaptation (spends credits, ~25 min for 1,200 rows)
npm run adaption:upload -- --confirm

# 4. Inspect the training plan (spends nothing), then start the run
npm run adaption:train
npm run adaption:train -- --confirm

# 5. Evaluate the production classifier on the holdout
npm run adaption:evaluate
```

### Observed results (this project)

| Item | Value |
| --- | --- |
| Dataset id | `059f6283-c479-43e2-a342-d43e8e23bc56` |
| Uploaded rows | 1,200 |
| Effective training rows after adaptation | 723 |
| Quality grade | C → A |
| Quality score | 5.0 → 9.5 (+90%) |
| Quality percentile after | 57.7 |
| Training | AutoScientist id `74c7785e-a444-4f4b-b7e5-70357a2999db`, base model `google/gemma-3-4b-pt`, `instruction` method |
| Pre-training augmentation | 400 domain + 300 general curated rows (the platform requires ≥ 1,000 effective rows to fine-tune) |

Evaluation metrics are written to `data/adaption/evaluation.json` by `evaluate.ts` (use `--limit=<n>` and `EVAL_CONCURRENCY` to bound a run). Adaption only reports a platform *win rate* for training runs; any precision/recall/F1 must come from that holdout evaluation and is labelled synthetic.

> Status: the full holdout run was not completed for this submission. Once training started, the provider dropped sustained classifier batches (surfaced as `network`), so no precision/recall/F1 is published. Re-run `npm run adaption:evaluate` when the account is idle.

The AutoScientist run `74c7785e-a444-4f4b-b7e5-70357a2999db` (base model `google/gemma-3-4b-pt`, `instruction` method) was created after adding 400 domain + 300 general curated rows and was still `running` with 0/3 iterations when this document was written. The dashboard reads its live state from the API; no result is assumed.

## Security notes

- The API key is read from `process.env` in server-only modules and is never returned, logged, serialized or embedded in client bundles.
- Error messages contain only a code and an HTTP status — never headers, prompts or response bodies.
- Dataset and training state (`data/adaption/state.json`) and run logs are git-ignored; only the dataset and holdout are committed.
- Training and adaptation are quote-first and require `--confirm`; nothing spends credits by accident.
- Rate limits protect the classifier endpoint from abuse: 30 analyses / 10 min per client address.

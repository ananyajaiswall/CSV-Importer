# GrowEasy — AI-Powered CSV Importer

Upload **any** CSV — messy headers, mixed date/phone formats, extra columns, multiple emails per cell — and an LLM maps and normalizes every row into the strict **GrowEasy CRM schema**. The browser parses the file for an instant, virtualized preview; the backend does the AI mapping with batching, cost-optimized payloads, Zod-validated responses, and automatic retries.

<p align="center"><em>Next.js + Tailwind frontend · Node/Express + TypeScript backend · OpenAI (or an offline mock provider)</em></p>

<b>Hosted Application : https://csv-importer-vert.vercel.app/</b>

---

## Table of contents

- [Features](#features)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Quick start (no API key needed)](#quick-start-no-api-key-needed)
- [Environment variables](#environment-variables)
- [Run with Docker](#run-with-docker)
- [How the AI mapping works](#how-the-ai-mapping-works)
- [Target CRM schema](#target-crm-schema)
- [API reference](#api-reference)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security notes](#security-notes)

---

## Features

**Frontend (Next.js / React / TypeScript / Tailwind)**

- Drag-and-drop upload (`react-dropzone`) with CSV type + 10 MB size validation.
- **Streaming CSV parsing** with PapaParse in chunked worker mode — large files never freeze the tab. UTF-8, quoted values, embedded commas, escaped newlines, and auto delimiter detection are all handled.
- **Virtualized preview + results tables** (`@tanstack/react-virtual`) with sticky headers — smooth at 10k+ rows. Fully responsive (desktop / tablet / mobile).
- Robust UX: spinners, disabled buttons, streaming parse progress, eased AI-progress bar, cancellable imports, toast notifications, and a top-level **error boundary**.
- Handles every failure mode: invalid CSV, empty CSV, wrong file type, network errors, backend failures, AI timeouts, and partial batch failures.
- One-click **download** of the mapped records as a clean CSV.

**Backend (Node / Express / TypeScript)**

- Security: `helmet`, configurable `cors`, and a fixed-window **rate limiter** on import routes.
- `multer` in-memory upload with a hard **10 MB** cap and CSV MIME/extension allow-list.
- **Batched AI mapping** — batch size configurable via env.
- **Cost optimization** — empty cells are stripped before the LLM call so only columns with real values consume tokens.
- **Cached system prompt** — built once from the config enums and reused for every batch (never rebuilt per row).
- **Temperature 0** deterministic output.
- **Zod validates every LLM response**; on failure the batch **retries with exponential backoff + jitter**. A batch that still fails does not sink the whole import — its rows are surfaced as skipped.
- Strict enum config (`crmStatus.ts`, `dataSources.ts`) is the single source of truth for prompt, validators, and OpenAPI docs.
- Structured logging (`pino` + `morgan`), graceful shutdown, centralized typed error handling.
- **Swagger UI** at `/api/docs` and a Postman collection.

---

## Architecture

```
┌──────────────┐   multipart CSV    ┌──────────────────────────────────────────────┐
│  Next.js UI  │ ─────────────────▶ │  Express API  /api/import                     │
│  (browser)   │                    │                                               │
│  • dropzone  │                    │  parse CSV → clean payload → batch →           │
│  • PapaParse │                    │  LLM map (retry+backoff) → Zod validate →      │
│  • preview   │ ◀───────────────── │  contact skip-rule → assemble result          │
│  • summary   │   ImportResult     └───────────────┬──────────────────────────────┘
└──────────────┘                                    │
                                          ┌──────────▼──────────┐
                                          │  LLM provider        │
                                          │  openai | mock       │
                                          └─────────────────────┘
```

The browser parses the CSV **locally** for the preview; the file is uploaded to the backend which re-parses authoritatively and runs the AI pipeline. (A JSON `/api/import/rows` endpoint also accepts already-parsed rows.)

---

## Project structure

```
groweasy/
├─ backend/
│  ├─ src/
│  │  ├─ config/        # env (Zod), crmStatus.ts, dataSources.ts  ← enum source of truth
│  │  ├─ schemas/       # crmRecord.ts (Zod target schema)
│  │  ├─ validators/    # llmResponse.ts, importRequest.ts
│  │  ├─ prompts/       # systemPrompt.ts  (cached singleton)
│  │  ├─ services/      # aiMappingService, importService, llmClient, payloadCleaner, mockMapper
│  │  ├─ controllers/   # importController, healthController
│  │  ├─ routes/        # importRoutes, index
│  │  ├─ middleware/    # upload (multer), rateLimiter, errorHandler, requestLogger
│  │  ├─ utils/         # logger, retry, csv, contact, pool, asyncHandler, AppError
│  │  ├─ docs/          # openapi.ts
│  │  ├─ app.ts         # Express app (no port bind — imported by tests)
│  │  └─ server.ts      # entrypoint
│  └─ tests/            # vitest unit + supertest integration
├─ frontend/
│  └─ src/
│     ├─ app/           # layout.tsx, page.tsx, globals.css
│     ├─ components/    # FileDropzone, VirtualTable, DataPreviewTable, MappedResultsTable, ImportSummary, …
│     ├─ hooks/         # useCsvParser (streaming), useImport, useToast
│     ├─ services/      # importApi.ts (typed fetch client)
│     ├─ types/         # CrmRecord, ImportResult, …
│     ├─ utils/         # format, csvFile
│     └─ constants/     # API base, CRM columns, status styles
├─ samples/             # example CSVs (messy + simple)
├─ docker-compose.yml
├─ postman_collection.json
└─ package.json         # npm workspaces + husky/lint-staged
```

---

## Quick start (no API key needed)

Requires **Node 20+**. The default `LLM_PROVIDER=mock` runs a deterministic, offline heuristic mapper so you can try the whole flow with zero setup, then switch to OpenAI when ready.

```bash
# from the repo root — installs both workspaces
npm install

# terminal 1 — backend on :4000 (mock provider by default)
cd backend && cp .env.example .env && npm run dev

# terminal 2 — frontend on :3000
cd frontend && cp .env.example .env && npm run dev
```

Open **http://localhost:3000**, drag in `samples/messy-leads.csv`, and click **Import to GrowEasy**.

Or run both together from the root:

```bash
npm run dev        # concurrently starts backend + frontend
```

### Use real OpenAI mapping

```bash
# backend/.env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

> The client SDK is `openai`, pointed at Chat Completions with `response_format: json_object` and `temperature: 0`. Set `OPENAI_BASE_URL` to target Azure OpenAI or any OpenAI-compatible gateway.

---

## Environment variables

### Backend (`backend/.env`)

| Variable               | Default        | Description                                                    |
| ---------------------- | -------------- | ------------------------------------------------------------- |
| `NODE_ENV`             | `development`  | `development` \| `test` \| `production`                       |
| `PORT`                 | `4000`         | HTTP port                                                     |
| `CORS_ORIGIN`          | `*`            | Comma-separated allow-list, or `*`                            |
| `LLM_PROVIDER`         | `openai`       | `openai` (real) \| `mock` (offline deterministic)             |
| `OPENAI_API_KEY`       | —              | Required when `LLM_PROVIDER=openai`                           |
| `OPENAI_MODEL`         | `gpt-4o-mini`  | Chat model id                                                 |
| `OPENAI_BASE_URL`      | —              | Optional OpenAI-compatible endpoint override                 |
| `BATCH_SIZE`           | `25`           | **Rows per LLM call** (batching)                             |
| `LLM_CONCURRENCY`      | `4`            | Batches mapped in parallel                                   |
| `LLM_MAX_RETRIES`      | `3`            | Retries per batch on validation/API failure                  |
| `LLM_RETRY_BASE_MS`    | `500`          | Backoff base delay                                           |
| `LLM_TIMEOUT_MS`       | `60000`        | Per-request LLM timeout                                      |
| `MAX_FILE_SIZE_BYTES`  | `10485760`     | Upload cap (10 MB)                                           |
| `MAX_ROWS`             | `50000`        | Max rows per file                                            |
| `RATE_LIMIT_WINDOW_MS` | `60000`        | Rate-limit window                                           |
| `RATE_LIMIT_MAX`       | `30`           | Max import requests per window                              |
| `LOG_LEVEL`            | `info`         | pino level                                                  |
| `PRETTY_LOGS`          | `false`        | Human-readable logs in dev                                  |

> **Required by the spec:** `PORT`, `BATCH_SIZE`, `OPENAI_API_KEY`, `OPENAI_MODEL`.

### Frontend (`frontend/.env`)

| Variable                   | Default                 | Description                            |
| -------------------------- | ----------------------- | -------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:4000` | Backend URL the **browser** calls      |

---

## Run with Docker

```bash
cp .env.example .env          # optional — set OPENAI_API_KEY / LLM_PROVIDER
docker compose up --build
```

- Frontend → http://localhost:3000
- Backend → http://localhost:4000 (Swagger at `/api/docs`)

The backend defaults to `LLM_PROVIDER=mock`, so `docker compose up` works with no key. For real AI, set `LLM_PROVIDER=openai` and `OPENAI_API_KEY` in the root `.env`. Both images are multi-stage, run as a non-root user, and the frontend uses Next.js `standalone` output for a minimal runtime.

---

## How the AI mapping works

1. **Parse** the uploaded CSV (PapaParse, backend) into header-keyed rows.
2. **Clean the payload** (`payloadCleaner.ts`): drop empty cells so the LLM only sees columns with real data → fewer tokens, lower cost.
3. **Batch** rows into `BATCH_SIZE` groups, mapped with bounded `LLM_CONCURRENCY`.
4. **Map** each batch with the **cached system prompt** + the batch payload, `temperature: 0`, JSON response format.
5. **Validate** the response with **Zod** (`crmRecordSchema`). Wrong shape, bad enum, or a row-count mismatch ⇒ **retry with exponential backoff + jitter** (`LLM_MAX_RETRIES`).
6. A batch that still fails after all retries has its rows marked **skipped** (partial success — the rest of the import still returns).
7. **Contact rule:** a mapped record with **neither a valid email nor a valid mobile** is **skipped** with `reason: "Missing email and mobile"`, preserving its original row index.
8. **Assemble** the exact API contract.

The system prompt, enums, and validators are all generated from `config/` so the AI instructions can never drift from what validation accepts.

---

## Target CRM schema

Every mapped record is string-only and uniform:

```
created_at, name, email, country_code, mobile_without_country_code,
company, city, state, country, lead_owner,
crm_status, data_source, crm_note, possession_time, description
```

- `crm_status` ∈ `GOOD_LEAD_FOLLOW_UP | DID_NOT_CONNECT | BAD_LEAD | SALE_DONE | ""`
- `data_source` ∈ `leads_on_demand | meridian_tower | eden_park | varah_swamy | sarjapur_plots | ""`
- `email` holds the **primary** address; extra emails/phones/comments are routed into `crm_note`.

### Response shape

```json
{
  "importedCount": 120,
  "skippedCount": 5,
  "importedRecords": [ /* mapped CRM objects */ ],
  "skippedRecords": [{ "index": 12, "reason": "Missing email and mobile" }],
  "meta": { "totalRows": 125, "provider": "openai", "totalBatches": 5, "failedBatches": 0, "droppedColumns": [], "processingMs": 8123 }
}
```

`meta` is non-contractual diagnostics — safe to ignore on the client.

---

## API reference

| Method | Path               | Description                                   |
| ------ | ------------------ | --------------------------------------------- |
| `GET`  | `/api/health`      | Liveness/readiness probe                      |
| `POST` | `/api/import`      | Multipart CSV upload (field `file`, ≤ 10 MB)  |
| `POST` | `/api/import/rows` | JSON `{ rows, fileName? }` (client-parsed)    |
| `GET`  | `/api/docs`        | Swagger UI                                    |
| `GET`  | `/api/docs.json`   | Raw OpenAPI 3.0 spec                           |

Import the **`postman_collection.json`** at the repo root to try every route (set the `baseUrl` variable).

```bash
# quick curl
curl -X POST http://localhost:4000/api/import -F "file=@samples/messy-leads.csv"
```

---

## Testing

```bash
# backend — vitest unit + supertest integration (uses the mock provider, no key)
cd backend && npm test

# frontend — vitest + React Testing Library (jsdom)
cd frontend && npm test

# everything from the root
npm test
```

Backend tests cover the CSV parser, payload cleaner, contact/skip rule, the strict CRM Zod schema, the full `runImport` pipeline, and every API route (including 415/400/404/429 paths). Frontend tests cover the formatting/validation utils and the `ImportSummary` rendering.

---

## Deployment

The frontend and backend deploy independently. Set the frontend's `NEXT_PUBLIC_API_BASE_URL` to the deployed backend URL, and the backend's `CORS_ORIGIN` to the deployed frontend URL.

### Vercel — frontend (recommended)

1. Import the repo in Vercel and set **Root Directory** to `frontend`.
2. Framework preset: **Next.js** (build `npm run build`, output auto-detected).
3. Env var: `NEXT_PUBLIC_API_BASE_URL=https://<your-backend-host>`.
4. Deploy. Vercel handles the App Router build automatically.

> Vercel is ideal for the frontend. For the backend prefer Railway/Render (long-running Node server); if you must run the API on Vercel, adapt the Express app into serverless functions.

### Railway — backend

1. **New Project → Deploy from Repo**, set the service **Root Directory** to `backend`.
2. Railway detects Node; set **Build** `npm run build` and **Start** `npm start` (or use the provided `Dockerfile`).
3. Variables: `LLM_PROVIDER=openai`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `BATCH_SIZE`, `CORS_ORIGIN=https://<frontend-host>`. `PORT` is injected by Railway and read by the app.
4. Deploy and copy the public URL into the frontend's `NEXT_PUBLIC_API_BASE_URL`.

### Render — backend and/or frontend

**Backend (Web Service):**

- Root Directory `backend`, Runtime **Node** (or **Docker** using the Dockerfile).
- Build `npm install && npm run build`, Start `npm start`.
- Health Check Path `/api/health`.
- Add env vars as above (`PORT` is provided by Render).

**Frontend (Web Service):**

- Root Directory `frontend`, Build `npm install && npm run build`, Start `npm start`.
- Env var `NEXT_PUBLIC_API_BASE_URL=https://<backend-host>` (set **before** build — it's inlined).

> Both Dockerfiles are production-ready if you prefer container deploys on Railway/Render/Fly/any host.

---

## Security notes

- 10 MB upload cap + CSV allow-list (multer), rate limiting, and Helmet security headers.
- Files are held **in memory only** — never written to disk.
- API keys and auth headers are redacted from logs.
- Every LLM response is schema-validated before it can enter a response; unknown keys the model might hallucinate are stripped.
- Env is validated at boot (`config/env.ts`) — a misconfigured server fails fast instead of starting in a bad state.

> **On `npm audit` and Next.js:** the app pins the latest maintained **Next 14.2.x**. Some outstanding advisories carry very broad version ranges whose only npm-suggested remediation is a breaking major bump to Next 16 (React 19). They target features this app does **not** use — the image optimizer `remotePatterns`, `rewrites`, middleware, i18n, CSP nonces, and WebSocket upgrades (every page here is statically prerendered). Bump to Next 15/16 when you're ready to adopt React 19; the app code is otherwise upgrade-ready.

---

## License

MIT

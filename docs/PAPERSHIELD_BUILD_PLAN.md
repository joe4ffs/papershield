# PAPERSHIELD — MASTER BUILD PLAN (for Claude Code CLI)

> **READ THIS ENTIRE FILE BEFORE WRITING ANY CODE.** It is the single source of truth.
> You are building a hackathon submission under a hard deadline, as the sole engineer, with one human who handles only the steps you cannot do (consoles, browser flags, recording, submitting).
> Do not ask the human questions except at the **HUMAN GATES** in §13. Everywhere else: decide using this file, log the decision in `docs/DECISIONS.md`, and keep moving.

---

## 0. Mission and clock

| Item | Value |
|---|---|
| Hackathon | **#BuildHybridAI 2026** (Google / Firebase, administered by Devpost) — https://firebasehybridaihackathon.devpost.com |
| Product | **PaperShield** — a privacy-verifiable AI paperwork *action engine*. Working name only: a different iOS notes app is called "Paper Shield". Keep the name in ONE constant (`src/config/app.ts → APP_NAME`) so it can be renamed in one line. |
| Platform | **Web, Chrome Desktop** (also targets the "Best Web/Chrome" prize) |
| Submission deadline | **Mon Nov 30, 2026, 2:00 PM PT = Tue Dec 1, 04:00 AM Dhaka (UTC+6)**. No extensions. Internal target: **submitted by Mon Nov 30, 6:00 PM Dhaka.** |
| Now | Mon Nov 23, 2026, ~22:30 Dhaka. About 7 days. |
| Judging | Stage 1 pass/fail on completeness. Stage 2: four equally weighted criteria scored 1–5: **Technological Implementation** (how effectively Firebase AI Logic *hybrid* inference is used), **Design** (complete product, not a proof of concept), **Potential Impact** (real problem, real audience), **Quality of the Idea** (creative, non-obvious). Ties break in that order. |

**One-sentence pitch:** *Understand sensitive paperwork and get a document-grounded action plan with cloud-grade AI, while your original document never leaves your device, and prove it with a live, inspectable privacy audit.*

**Why it can win:** redact → cloud AI → restore alone is not novel (several products do it). Our differentiators are (1) hybrid inference used as an enforced **privacy architecture** with a compile-time and runtime boundary, (2) **Proof of Privacy**: a live audit judges can inspect, plus automated leak tests, (3) an **action plan grounded in verified quotes**, not a summary, (4) honest, measured claims.

---

## 1. NON-NEGOTIABLE RULES

### 1.1 Hackathon rules (violating any can disqualify)
1. **All AI inference goes through Firebase AI Logic** (`firebase/ai`). Do NOT call any other model API directly (no raw Gemini REST, no OpenAI, no Anthropic, no Hugging Face, **no Tesseract.js or any other ML/OCR model**, no `window.ai`/`LanguageModel` *for inference* — `LanguageModel.availability()` may be used for status display only).
2. **Firebase AI Logic must be imported and actually called at runtime** in the repo.
3. **App Check is required.** Debug tokens are accepted in submissions. **Never commit** debug tokens, `.env*` (except `.env.example`), service account keys, or any production secret.
4. Public GitHub repo with an **open-source license visible in the About section** → use **Apache-2.0**. Repo must contain all source, assets, and run instructions.
5. Demo video ≤ **3:00**, public on YouTube, English (or English subtitles), shows the project running on its target platform.
6. App must support English. No third-party logos/trademarks implying sponsorship. No PII/real documents anywhere in repo, samples, screenshots, or video. **All samples are synthetic.**
7. Project must be free to use for judges (free-tier models only: **do not use billing-required models**, no TTS, no image generation). A working link must stay live through **Dec 16, 2026**.
8. The app must be newly built during the contest period (it is). Document in README that there is no pre-existing code.

### 1.2 Privacy invariants (the product's whole credibility)
- **P1.** The raw document (file, image, extracted text) is processed only by the **on-device lane** (`ONLY_ON_DEVICE`) or deterministic local code. It is never sent to the cloud, never logged, never stored (no localStorage, IndexedDB, cookies, Firestore, analytics).
- **P2.** If the on-device model is unavailable, **never fall back to cloud for raw content.** Degrade to *pattern-only detection + manual Flight Check* (still private), or tell the user the feature is unavailable (e.g., image reading).
- **P3.** Only text the user explicitly approved in **Flight Check** can cross the **cloud boundary**. Enforced in the type system (branded `ApprovedPayload`) AND at runtime (leak check + fetch tripwire).
- **P4.** The placeholder→real-value map exists **only in memory** on the client. Never serialized to disk, network, logs, analytics, or audit exports.
- **P5.** The cloud never decides where real values go. Restoration is deterministic client-side replacement, then user review.
- **P6.** No telemetry, no analytics SDKs, no third-party scripts, no external font/CDN at runtime. (Self-host fonts via `@fontsource`.)
- **P7.** UI copy never over-promises. Never say "100% secure/private/anonymous". Say: *"Your original document never leaves this device. Only the redacted text you approve is sent."* Automated detection is **not perfect**; the UI must say so at Flight Check.
- **P8.** No logging of document content: `console.log/info/debug/warn/error` on content is banned (ESLint `no-console` = error; use `src/lib/safeLog.ts`, which logs only event names, counts, and durations).

### 1.3 Honesty rules (product behavior)
- Distinguish **"From your document"** (a verified quote exists) from **"Suggested"** (general guidance / unverified).
- **Never state a deadline unless the document states it.** Never compute legal deadlines. Never state legal rights/entitlements outside the supported jurisdiction; for non-US, limit to what the document says.
- Not legal, medical, or insurance advice. Disclaimer visible on Results.
- Supported documents in MVP: **US healthcare billing/insurance denials (primary)** and **rental/lease notices (secondary)**. **Lab reports and medical records are explicitly unsupported** (classifier returns `unsupported`; show a friendly message).
- Never invent metrics. Any number in README/Devpost text (recall, latency) must come from an actual run of `npm run eval:redaction` or the Hybrid Lab, with date and hardware noted.

### 1.4 Engineering rules
- **Never guess an SDK API.** Verify against (a) installed type definitions under `node_modules/firebase/` (`ai`, `app-check`, `remote-config`) and (b) the official docs. Fetchable plain-text docs:
  - https://firebase.google.com/docs/ai-logic/hybrid/web/get-started.md.txt
  - https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options.md.txt
  - Chrome Prompt API / built-in AI hardware requirements: https://developer.chrome.com/docs/ai/get-started and https://developer.chrome.com/docs/ai/firebase-ai-logic
  - Firebase production checklist: https://firebase.google.com/docs/ai-logic/production-checklist
  If docs and this file disagree, **docs win**; record the difference in `docs/DECISIONS.md`.
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, no `any` (use `unknown` + zod).
- Pure functions for all redaction logic (no DOM, no SDK) so they are unit-testable.
- After every task: `npm run verify` (typecheck + lint + unit tests + build). Never leave the tree red at the end of a phase.
- Small commits; one commit per completed phase minimum (`git commit -m "phase N: …"`). Never commit secrets (`npm run check:secrets` must pass before each commit).
- Keep `STATUS.md` current (done / in progress / next / blockers). Keep `HUMAN_TODO.md` current (see §14). Keep `docs/DECISIONS.md` as a running log.

---

## 2. OPERATING PROTOCOL

1. **Phase 0 first step:** create a concise `CLAUDE.md` in the repo root (≤ 80 lines) containing §1 (rules), the folder map (§4.2), the commands (§4.4), and "read PAPERSHIELD_BUILD_PLAN.md for the full plan". This keeps rules in context across sessions. Keep this plan file in `docs/PAPERSHIELD_BUILD_PLAN.md`.
2. Work **phase by phase** (§13). At the end of each phase: run `npm run verify`, update `STATUS.md`, commit, then print a ≤10-line summary and proceed. Stop and wait **only** at HUMAN GATES.
3. **When blocked on a human step:** append it to `HUMAN_TODO.md` with exact instructions, implement the code path behind an interface with a **mock** (§8.1), and continue.
4. **Scope ladder.** Every feature is tagged **[P0] must / [P1] should / [P2] stretch**. Finish all P0 before any P1; all P1 before P2. If behind schedule apply the **cut list** (§16).
5. **Definition of done for any feature:** typed, tested (unit and/or e2e), accessible (keyboard + labels), has loading/empty/error states, no console noise, no raw-content logging.
6. Prefer boring, well-known solutions. No clever abstractions. No premature configurability.
7. Do not add dependencies beyond §4.1 without writing the reason in `docs/DECISIONS.md`.

---

## 3. PRODUCT SPEC

### 3.1 Users
People who must understand and respond to sensitive administrative paperwork but don't want to expose identifying information to cloud AI. First demo audience: **US adults with a medical bill or insurance denial**. (Impact evidence: a Commonwealth Fund survey of 5,602 US adults, published Aug 2024, found 45% of insured workers got a bill or copay for a service they thought insurance should have covered; fewer than half challenged it; 38% of those who did got the bill reduced or eliminated. Cite as US-specific problem evidence, **not** as a claim about our app's results.)

### 3.2 Workflows
| ID | Label | Status | Notes |
|---|---|---|---|
| `us_healthcare_billing` | Medical bill / EOB / insurance denial | **[P0] primary** | Findings, issues to check, action plan, questions, appeal/request letter |
| `rental_notice` | Rental or lease notice | **[P1] secondary** | Proves the architecture generalizes |
| `unsupported` | Anything else | **[P0]** | Friendly message; user may manually pick a workflow |

Future expansion (README only, do not build): banking, employment, education paperwork.

### 3.3 End-to-end user journey (4 steps in the UI stepper)
1. **Add** — paste text, drop a text PDF, drop/choose an image (JPEG/PNG), or load a built-in **synthetic sample**. Jurisdiction selector (default: United States).
2. **Review text** *(only when text came from an image/scanned PDF)* — the local transcript is shown for the user to correct, entirely on-device.
3. **Flight Check** — detections (pattern + local AI + user), editable; exact outbound payload shown; checklist + **Approve & send**.
4. **Action plan** — Findings, Deadlines, Possible issues, Action steps, Questions to ask, Appeal/request letter (placeholders restored locally, user reviews before copy), follow-up Q&A, and the **Proof of Privacy** panel (always one click away).

### 3.4 Feature list with priority
| Feature | Pri |
|---|---|
| Hybrid lanes + cloud boundary + branded `ApprovedPayload` | P0 |
| Deterministic pattern detection (regex) | P0 |
| Local AI entity detection (Nano, `ONLY_ON_DEVICE`) with substring-verified entities | P0 |
| Flight Check (toggle detections, manual redaction by text selection, outbound payload view, leak check, approve) | P0 |
| Cloud analysis with structured JSON + evidence quotes verified client-side | P0 |
| Deterministic rehydration + unresolved-placeholder guard + letter editor | P0 |
| Proof of Privacy panel (timeline, original-vs-outbound, exact payload, restored identifiers, self-check) | P0 |
| Source badges on every AI output (On-device / Cloud) from `inferenceSource` | P0 |
| Offline/failed-cloud fallback to on-device "lite" analysis | P0 |
| Model setup flow (download progress, status chips, graceful degradation) | P0 |
| Synthetic samples (3) with ground-truth files | P0 |
| App Check (debug in dev, reCAPTCHA in prod) + Remote Config + Hosting | P0 |
| Text PDF extraction (pdf.js) | P0 |
| Image transcription on-device (Nano multimodal) | P1 |
| Scanned-PDF → page images → on-device transcription | P1 |
| Rental notice workflow | P1 |
| "This is me" tagging on a PERSON detection (improves letter) | P1 |
| Residual-risk scan ("check these" hints for leftover capitalized names) | P1 |
| Fetch tripwire during raw stages + network ledger | P1 |
| Playwright privacy e2e (outbound-request interception) | P1 |
| `npm run eval:redaction` + in-app Lab eval with real Nano | P1 |
| Strict CSP headers | P1 |
| Dark mode | P1 |
| Follow-up Q&A (single-turn, redacted) | P1 |
| PWA/offline app shell, audit-report export, print stylesheet | P2 |
| Chrome extension surface | P2 (probably skip) |

---

## 4. TECHNICAL FOUNDATION

### 4.1 Stack (pin exact versions in the lockfile; Node ≥ 20)
- **Vite + React 18 + TypeScript** (strict). No Tailwind (avoid version drift) — use **CSS custom properties + CSS Modules** (`*.module.css`) with a tokens file.
- **State:** React Context + `useReducer` in `src/state/`. No Redux/Zustand.
- **Firebase:** `firebase` **≥ 12.5.0** (required for hybrid + `inferenceSource`). Modules: `firebase/app`, `firebase/ai`, `firebase/app-check`, `firebase/remote-config`. **No Firestore, no Auth** — deliberate (privacy story; document this in README).
- **Validation:** `zod`.
- **PDF:** `pdfjs-dist` (text extraction + page rendering to canvas). Configure the worker for Vite: `import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'; pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;`.
- **UI extras:** `lucide-react` (icons), `@fontsource-variable/inter`, `@fontsource-variable/fraunces`.
- **Dev/test:** `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@playwright/test`, `@axe-core/playwright`, `eslint` + `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-jsx-a11y`, `prettier`.
- **Firebase CLI** for Hosting/Remote Config deploy (human installs: `npm i -g firebase-tools`).
- Recommended: install Firebase agent skills for coding agents: `claude plugin marketplace add firebase/agent-skills` then `claude plugin install firebase@firebase` (optional; do not block on it).

### 4.2 Folder map
```
/
├─ CLAUDE.md                     # concise rules (you create it in Phase 0)
├─ STATUS.md  HUMAN_TODO.md  README.md  LICENSE (Apache-2.0)
├─ firebase.json  .firebaserc  remoteconfig.template.json
├─ .env.example  .gitignore  .editorconfig  .prettierrc  eslint.config.js
├─ docs/
│  ├─ PAPERSHIELD_BUILD_PLAN.md  DECISIONS.md  ARCHITECTURE.md
│  ├─ PRIVACY_MODEL.md  JUDGE_QUICKSTART.md  DEVPOST_SUBMISSION.md  DEMO_SCRIPT.md
├─ public/samples/               # synthetic docs + ground truth
│  ├─ insurance-denial.txt  insurance-denial.truth.json
│  ├─ medical-bill.txt      medical-bill.truth.json
│  ├─ rental-notice.txt     rental-notice.truth.json
├─ scripts/
│  ├─ check-secrets.mjs  eval-redaction.ts
├─ src/
│  ├─ main.tsx  App.tsx
│  ├─ config/        app.ts  remoteDefaults.ts  endpoints.ts
│  ├─ firebase/      init.ts  appCheck.ts  remoteConfig.ts
│  ├─ ai/
│  │   ├─ types.ts           # AIProvider interface, Lane ids, InferenceSource
│  │   ├─ lanes.ts           # builds model instances per lane (real SDK)
│  │   ├─ firebaseProvider.ts# real implementation
│  │   ├─ mockProvider.ts    # dev/test only (tree-shaken from prod)
│  │   ├─ localRaw.ts        # ONLY module allowed to run raw content on-device
│  │   ├─ cloudBoundary.ts   # ONLY module allowed to reach cloud-capable lanes
│  │   ├─ prompts.ts  schemas.ts
│  │   ├─ orchestrator.ts    # online → cloud analysis; offline/error → local lite
│  │   └─ deviceModel.ts     # availability + download + status
│  ├─ privacy/
│  │   ├─ patterns.ts  detect.ts  merge.ts  redact.ts  rehydrate.ts
│  │   ├─ leakCheck.ts  residualScan.ts  placeholders.ts
│  │   ├─ networkGuard.ts    # fetch wrapper: ledger + tripwire
│  │   └─ audit.ts           # AuditEvent store (in-memory)
│  ├─ ingest/        readText.ts  readPdf.ts  readImage.ts  chunk.ts
│  ├─ workflows/     healthcareBilling.ts  rentalNotice.ts  index.ts
│  ├─ analysis/      verifyEvidence.ts  parseResult.ts  letter.ts
│  ├─ state/         store.tsx  reducer.ts  selectors.ts
│  ├─ ui/
│  │   ├─ tokens.css  global.css  fonts.ts
│  │   ├─ components/  (Button, Card, Badge, Chip, Stepper, Toast, Modal, Drawer, Tabs, Spinner, Banner, Tooltip, FileDrop, SourceBadge, EvidenceQuote, PlaceholderText)
│  │   └─ screens/     Onboarding  AddDocument  ReviewText  FlightCheck  Results  ProofOfPrivacy  Lab(dev)
│  ├─ lib/           safeLog.ts  hash.ts  time.ts  a11y.ts
│  └─ test/          fixtures, helpers
└─ tests/e2e/        *.spec.ts (Playwright)
```

### 4.3 Environment (`.env.example` — commit this; never commit `.env.local`)
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_RECAPTCHA_SITE_KEY=        # production App Check provider (reCAPTCHA v3 or Enterprise — match what the human registers)
VITE_AI_PROVIDER=firebase       # 'firebase' | 'mock' (mock honored only in dev/test builds)
```
Firebase web config values are not secrets, but keep them in env anyway. Dev App Check debug token is **never** stored in a file — it is printed to the browser console and registered by the human (§14).

### 4.4 npm scripts (create exactly these)
`dev`, `build`, `preview`, `typecheck` (`tsc -b --noEmit`), `lint`, `format`, `test` (vitest run), `test:watch`, `test:e2e` (playwright), `eval:redaction` (`tsx scripts/eval-redaction.ts`), `check:secrets`, **`verify`** = `typecheck && lint && test && check:secrets && build`.

### 4.5 Pipeline overview
```
 INPUT (text | text-PDF | image | scanned PDF)             ── all raw handling is LOCAL ──
   │  ingest/*  (pdf.js text; images → downscale → LOCAL lane transcription; paste)
   ▼
 RAW TEXT (memory only)
   │  STAGE A  classify (LOCAL lane, ONLY_ON_DEVICE)           [fallback: user picks workflow]
   │  STAGE B  detect: patterns → LOCAL AI entities → merge     [fallback: patterns only]
   ▼
 FLIGHT CHECK (user edits detections, reviews exact outbound text, approves)
   │  redact.ts → RedactedDoc + RedactionMap (memory only)
   │  leakCheck.ts → must pass → mints ApprovedPayload (branded)
   ▼
 ════════════════ CLOUD BOUNDARY (cloudBoundary.ts) ════════════════
   │  STAGE C  analysis (PREFER_IN_CLOUD, structured JSON)   [offline/error → LOCAL lite]
   │  STAGE D  follow-ups (PREFER_ON_DEVICE → cloud if needed), always via boundary
   ▼
 RESULT (placeholders) → verifyEvidence → rehydrate (client) → user review → copy
```

### 4.6 Inference lanes (the hybrid story — judges score this)
| Lane id | Mode (`InferenceMode`) | Used for | Input | Rule |
|---|---|---|---|---|
| `LOCAL_RAW` | `ONLY_ON_DEVICE` | image transcription, classification, entity detection, offline "lite" analysis | **raw** | Never falls back to cloud. Throws if no local model. Only `localRaw.ts` may import it. |
| `CLOUD_REASONING` | `PREFER_IN_CLOUD` | main analysis + letter | **approved redacted** | Cloud when online; SDK may fall back on-device. Only `cloudBoundary.ts`. |
| `LOCAL_FIRST_REDACTED` | `PREFER_ON_DEVICE` | follow-up Q&A on redacted context | **approved redacted** | Free + instant; falls back to cloud. Only `cloudBoundary.ts`. |
| `CLOUD_ONLY` | `ONLY_IN_CLOUD` | implemented but optional ("Second opinion" button, **[P2]**) | approved redacted | |

Each mode configuration is its **own model instance** (cache them in `lanes.ts`). Record the actual source for every call from `result.response.inferenceSource` (`ON_DEVICE` | `IN_CLOUD`) into the audit log and show a **SourceBadge** in the UI. If the property is missing at runtime, record `unknown` and log a DECISIONS entry.

Model names/config: cloud model name comes from **Remote Config** (`cloud_model_name`), passed through `inCloudParams: { model }`. The official docs list different defaults in different places (e.g., `gemini-2.5-flash-lite` on the configuration page vs `gemini-3.5-flash-lite` in other pages/FAQ). **In Phase 1, determine empirically which free-tier model works for your project** (try the Remote Config default first; list the working model in `docs/DECISIONS.md`). Use only models marked "billing not required".

---

## 5. DATA CONTRACTS (create in `src/privacy/types.ts` and `src/ai/types.ts`)

```ts
export type EntityType =
  | 'PERSON' | 'ADDRESS' | 'PHONE' | 'EMAIL' | 'DOB' | 'ID'
  | 'ACCOUNT' | 'ORG' | 'SSN' | 'CARD' | 'OTHER';

export type DetectionSource = 'pattern' | 'local_ai' | 'user';

export interface Occurrence { start: number; end: number }          // offsets into RAW text

export interface Detection {
  id: string;                    // stable per unique normalized value
  type: EntityType;
  value: string;                 // raw value (memory only!)
  occurrences: Occurrence[];     // ALL occurrences, found deterministically
  source: DetectionSource;
  enabled: boolean;              // true = will be redacted
  placeholder: string;           // e.g. "[PERSON_1]" (stable per unique value)
  isMe?: boolean;                // only meaningful for PERSON
}

export interface RedactionMap {                 // memory only — never persist/log/export
  byPlaceholder: Record<string, string>;        // "[PERSON_1]" -> "Jordan Example"
}

export interface RedactedDoc { text: string; map: RedactionMap; detections: Detection[] }

declare const approved: unique symbol;
export type ApprovedPayload = { readonly [approved]: true; readonly text: string; readonly sha256: string; readonly createdAt: number };
// ONLY privacy/leakCheck.ts → mintApprovedPayload() may construct this (use a module-private factory).

export type InferenceSource = 'ON_DEVICE' | 'IN_CLOUD' | 'unknown';
export type Stage = 'ingest' | 'transcribe' | 'classify' | 'detect' | 'redact' | 'cloud_analysis' | 'local_lite_analysis' | 'followup' | 'rehydrate';

export interface AuditEvent {
  id: string; ts: number; stage: Stage;
  requestedMode: 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'PREFER_IN_CLOUD' | 'ONLY_IN_CLOUD' | 'none';
  actualSource: InferenceSource;
  durationMs: number; inputChars: number; outputChars?: number;
  payloadSha256?: string; note?: string; ok: boolean; errorKind?: string;
}

export interface NetworkLedgerEntry { ts: number; host: string; path: string; method: string; stage: Stage | 'idle'; aiEndpoint: boolean }
```

**Analysis result** (`src/ai/schemas.ts`): define BOTH a zod schema (lenient: optional arrays default to `[]`) and a Firebase `Schema` object for structured output (verify builder names — `Schema.object/array/string/enumString/boolean/integer` — in the installed `firebase/ai` types).
```ts
interface Evidence { quote: string; verified?: boolean }                        // `verified` set by client only
interface Finding { label: string; value: string; evidence?: Evidence }
interface DeadlineItem { description: string; dateText?: string; established: boolean; evidence?: Evidence }
interface ActionStep { title: string; detail: string; basis: 'document' | 'general_guidance'; priority: 1 | 2 | 3; evidence?: Evidence }
interface PossibleIssue { issue: string; reasoning: string; confidence: 'low' | 'medium' | 'high'; evidence?: Evidence }
interface Letter { subject: string; body: string }                              // body contains placeholders and <<FILL: …>> markers
interface AnalysisResult {
  summary: string; findings: Finding[]; deadlines: DeadlineItem[]; actionPlan: ActionStep[];
  possibleIssues: PossibleIssue[]; questionsToAsk: string[]; letter?: Letter; caveats: string[];
}
interface LiteAnalysis { summary: string; findings: { label: string; value: string }[]; nextSteps: string[]; questions: string[] }
```
Parsing rule: **lenient** — if the model returns partial JSON, render what exists; if JSON is invalid, retry once with a "return valid JSON only" nudge; if still invalid, show the raw text in a clearly marked "Unstructured response" card (it is already redacted text, so safe to show; rehydrate placeholders in display).

---

## 6. REDACTION ENGINE SPEC (`src/privacy/*`) — pure, heavily tested

### 6.1 Layer 1 — deterministic patterns (`patterns.ts`)
Each pattern: `{ type, regex, group?, label, defaultEnabled }`. Must cover (with unit tests incl. **negatives**):
- Email; US phone (several formats, extensions); **SSN** (`###-##-####`, and masked `***-**-1234` still flagged as ID-ish OTHER); credit-card-like numbers (13–19 digits with separators, **Luhn-validated**); DOB (dates preceded within ~25 chars by `DOB|Date of Birth|Born|Birth Date`, many date formats); ZIP/ZIP+4 on address lines; street address lines (`\d+ [A-Za-z0-9 .'-]+ (St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Ct|Court|Way|Pl|Place|Apt|Unit|Suite|#)`); labeled IDs (`Member ID|Policy|Group|Claim|Case|Reference|Account|Acct|Patient ID|Customer|Subscriber` followed by `#`, `:`, `No.`, then an alphanumeric token ≥ 5 chars with ≥ 1 digit); URLs containing long tokens/query params; labeled names (`Patient|Member|Insured|Subscriber|Tenant|Resident|Name|Dear|Attn|Re:|Sincerely,` followed by capitalized words → PERSON, 1–4 tokens).
- **Do NOT redact:** dollar amounts, service dates, notice dates, deadlines, procedure/diagnosis words, CPT/denial codes (they are needed for reasoning and are not identifying alone). Provide a stop-list test to prove amounts/dates survive.
- Output `Detection[]` per **unique normalized value** with all occurrences found via case-insensitive, whitespace-tolerant matching.

### 6.2 Layer 2 — local AI semantic detection (`ai/localRaw.ts` + `privacy/detect.ts`)
- Chunk raw text by paragraphs to ≤ `chunk_size_chars` (Remote Config, default **1800**), overlap 150 chars. Run chunks **sequentially** (one on-device session at a time) with a progress callback.
- Prompt returns `entities: [{ text, type }]` (**strings, not offsets** — small models give unreliable offsets). Client then:
  1. Drops any entity whose `text` is not a case-insensitive substring of the chunk (hallucination guard).
  2. Drops entities > 80 chars or < 2 chars, and obvious stop-words.
  3. Locates **all** occurrences in the full raw text deterministically.
  4. Dedupes against pattern detections (pattern wins on exact overlap; keep both if spans differ).
- On JSON failure: retry once; on second failure mark that chunk `detectionIncomplete` and surface a warning banner in Flight Check ("Local AI couldn't scan part of the document — review carefully").
- Per-chunk timeout 60 s (`Promise.race`; also pass `AbortSignal` if the SDK supports it — verify).
- If the local model is unavailable → skip layer 2, set `mode: 'pattern_only'`, show a persistent banner in Flight Check.

### 6.3 Merge, placeholders, redaction
- `merge.ts`: resolve overlaps (longer span wins; tie → `pattern` over `local_ai` over `user`). Same normalized value → same Detection → same placeholder everywhere.
- `placeholders.ts`: format `[TYPE_n]` with per-type counters in order of first appearance, e.g. `[PERSON_1]`, `[ORG_2]`. Placeholder regex: `/\[(PERSON|ADDRESS|PHONE|EMAIL|DOB|ID|ACCOUNT|ORG|SSN|CARD|OTHER)_\d+\]/g`. User manual redactions use type `OTHER`.
- `redact.ts`: applies only `enabled` detections, builds `RedactedDoc`. Pure + deterministic.
- **Manual redaction:** user selects text in the raw-text pane → "Redact" → creates a `user` Detection (all occurrences, case-insensitive). Also supports "Un-redact" per detection (with a warning that this sends the value).

### 6.4 Leak check (`leakCheck.ts`) — the hard gate
`assertNoLeak(payloadText, detections)`:
- For every **enabled** detection value: normalize (lowercase; collapse whitespace; strip zero-width chars) and ensure not present in normalized payload; for values of type `PHONE|ID|ACCOUNT|SSN|CARD|DOB` (≥ 6 digits) also compare **digits-only** forms.
- Disabled detections are the user's explicit choice → **not** a failure, but Flight Check must show "You are sending N identifiers unredacted" and require an extra confirm checkbox.
- On failure: block approval, show which placeholder leaked (type + index only, never the value in logs).
- `mintApprovedPayload(text, detections)` runs `assertNoLeak`, computes SHA-256 (`lib/hash.ts`, SubtleCrypto), and returns the branded `ApprovedPayload`. **It is the only way to construct one.**

### 6.5 Rehydration (`rehydrate.ts`)
- Deterministic replace of known placeholders using the in-memory map.
- Validate: (a) placeholders in output not in the map → "unresolved" list (keep literal text, highlight), (b) `<<FILL: …>>` markers → "to do" list, (c) key placeholders missing from the letter (e.g., the sender's) → warning.
- Copy/Download of the letter is disabled until the user ticks "I reviewed this letter" and there are zero unresolved placeholders (or the user explicitly acknowledges).

### 6.6 Residual scan [P1] (`residualScan.ts`)
Heuristic only: find sequences of 2–3 Capitalized words (not at sentence start, not in a stop-list of common billing/legal terms) in the **outbound** text and underline them as "Check these — might be a name". Label clearly as a heuristic.

---

## 7. AI LAYER SPEC (`src/ai/*`)

### 7.1 Provider interface (enables mocking, testing, and the real SDK)
```ts
interface AIProvider {
  deviceStatus(): Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>;
  initDevice(onProgress: (fraction: number) => void): Promise<void>;     // must be called from a user gesture
  runLocalRaw<T>(req: LocalRequest<T>): Promise<{ data: T; source: InferenceSource; ms: number }>;       // ONLY_ON_DEVICE
  runBoundary<T>(lane: 'CLOUD_REASONING' | 'LOCAL_FIRST_REDACTED' | 'CLOUD_ONLY', payload: ApprovedPayload, req: BoundaryRequest<T>): Promise<{ data: T; source: InferenceSource; ms: number }>;
}
```
- `FirebaseProvider` (real) and `MockProvider` (dev/test only; excluded from prod via `import.meta.env.DEV || import.meta.env.MODE === 'test'` so it tree-shakes). `MockProvider` must exercise realistic behaviors: configurable latency, malformed JSON, local-unavailable, offline errors, and a "cloud" implemented as an actual `fetch` to a mock URL (so network interception tests see real requests).
- `runBoundary` **requires** an `ApprovedPayload` argument; the prompt text sent is built from `payload.text` plus static instructions only. Add a unit test + an ESLint `no-restricted-imports` rule so that nothing outside `cloudBoundary.ts` imports cloud-capable lanes, and nothing outside `localRaw.ts` imports the raw lane. Add a test that greps `src/` for violations.

### 7.2 Device model flow (`deviceModel.ts`)
- Status via Chrome `LanguageModel.availability()` (declare minimal types in `src/globals.d.ts`; guard with `typeof LanguageModel !== 'undefined'`). Use status for UI chips only.
- `initDevice` calls the SDK's `initializeDeviceModel(progressCallback)` on the **ONLY_ON_DEVICE** model instance **after a user click** (required). Show progress %, estimated "this can take several minutes", allow continuing in "pattern-only" mode meanwhile.
- Compatibility checks shown to the user on Onboarding: Chrome Desktop ≥ 139? Flag enabled? Model status? Cloud reachable? App Check OK? Each chip has a "How to fix" popover (flag: `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → Enabled → restart; hardware/storage requirements: copy from the Chrome built-in AI docs you fetched in Phase 1 — do not guess).

### 7.3 Prompts (`prompts.ts`) — keep verbatim unless the real Nano proves a rewrite is needed (log changes in DECISIONS.md)
On-device prompts must be **short, single-task**, instructions inside the user prompt (do not rely on system-instruction support on-device — verify).

**LOCAL_CLASSIFY** (structured output enum `{ kind: us_healthcare_billing | rental_notice | unsupported, confidence: low|medium|high }`; input = first 1500 chars):
```
You classify paperwork. Choose exactly one category for the text below.
- us_healthcare_billing: a medical bill, an insurance explanation of benefits, or an insurance claim denial or appeal notice
- rental_notice: a notice from a landlord or property manager about rent, fees, lease terms, repairs, entry, or eviction
- unsupported: anything else (lab results, medical records, prescriptions, banking, employment, school, other)
Return JSON only.

TEXT:
"""
{{text}}
"""
```

**LOCAL_ENTITIES** (structured output `{ entities: { text: string; type: enum }[] }`):
```
Find personal or identifying information in the text below. List each item exactly as written in the text.
Types:
PERSON = names of people (patient, member, tenant, signer, contact person)
ADDRESS = street addresses, unit numbers, city/state/ZIP lines
ORG = names of insurers, doctors, clinics, hospitals, landlords, property companies, employers
ID = member, policy, group, claim, case, reference, account, or customer numbers
PHONE, EMAIL, DOB (date of birth), SSN, OTHER (anything else that could identify the person)
Do NOT list dollar amounts, service dates, deadlines, procedure names, or generic words.
Copy text exactly. Do not invent items. If there are none, return an empty list.
Return JSON only.

TEXT:
"""
{{chunk}}
"""
```

**LOCAL_TRANSCRIBE** (image part + plain-text output): `Transcribe all text in this image exactly as written, in reading order. Do not summarize or explain. Output plain text only.` — images: JPEG/PNG only, **downscale client-side** (longest edge `max_image_edge_px`, default 1280, JPEG q≈0.85) to stay under the on-device image token cap (9,216 tokens); one page per call; show per-page progress. Never use file URLs (inline data only).

**LOCAL_LITE_ANALYSIS** (offline / cloud-failure fallback; structured `LiteAnalysis`; input = approved redacted text; run on `LOCAL_RAW` lane since the user may be offline — acceptable because input is already redacted): `Explain this document in plain language. Use only the text. List key facts, what to do next, and questions to ask. Keep placeholders like [PERSON_1] unchanged. Do not invent dates or amounts. Return JSON only.`

**CLOUD_SYSTEM_INSTRUCTION** (pass as the cloud model's system instruction; verify the config key under `inCloudParams`):
```
You are PaperShield's analysis engine. You help a person understand a sensitive administrative document and choose sensible next steps. The document has been privacy-redacted: identifying details were replaced with placeholders like [PERSON_1], [ADDRESS_1], [ORG_2], [ID_3].

RULES
1. Use ONLY information in the document text provided. Never invent facts, dates, amounts, deadlines, policy terms, laws, or regulations.
2. Every claim about the document must include evidence.quote: an EXACT contiguous excerpt (max 200 characters) copied character-for-character from the document. If you cannot quote support, omit evidence and set basis to "general_guidance".
3. Deadlines: report one only if the document states it; put the wording in dateText and set established=true. If the document states no deadline, return one deadline item with established=false saying the document does not state one. Never calculate dates and never assume legal deadlines.
4. Keep placeholders exactly as written (same brackets, capitalization, number). Never guess the real value behind a placeholder. Never invent new placeholders.
5. You are not a lawyer, doctor, or insurer. Do not give legal or medical advice or predict outcomes. Describe what the document says, what is unclear, and sensible administrative steps (verify, ask in writing, keep records, appeal in writing).
6. Jurisdiction: {{jurisdiction}}. If it is not "United States", do not describe legal rights or official processes; limit yourself to what the document says and neutral next steps.
7. Keep these separate: findings = facts stated in the document; possibleIssues = things worth checking, with reasoning and a confidence level (never certain); actionPlan = suggested steps (basis "document" only when you have a quote).
8. Plain language, short sentences, about an 8th-grade reading level.
9. letter: a polite, factual, reviewable draft from the sender's perspective{{senderNote}}. Use placeholders for personal details. For information not in the document, write <<FILL: what to add>>. Do not assert legal claims. Do not threaten.
10. Return JSON matching the provided schema only.
```
`{{senderNote}}` = ` ([PERSON_n] is the sender)` when the user tagged "this is me", else empty.

**CLOUD_USER_PROMPT:**
```
{{workflowGuidance}}

DOCUMENT KIND: {{kind}}
DOCUMENT TEXT (redacted):
"""
{{approvedText}}
"""
```

**Workflow guidance** (`workflows/*.ts`):
- *healthcare billing:* "Look for: who is billing or denying; billed vs allowed vs patient-responsibility amounts; service dates; denial or adjustment reason and any codes; whether prior authorization, network status, or missing information is cited; appeal or contact instructions and any deadline printed in the document; whether an itemized bill or EOB is referenced. Possible issues to consider: amounts that don't reconcile, duplicate-looking lines, denial reasons that cite missing paperwork, unclear codes. Steps to consider: request itemized bill and EOB; ask for the specific denial reason and the policy language relied on; verify the appeal window printed on the notice; keep a log of calls; prepare a written appeal or request letter."
- *rental notice:* "Look for: notice type; amounts and fees; dates (pay-by, cure, entry, move-out) stated in the document; lease sections cited; repair or entry details. Possible issues: unexplained fees, missing itemization, unclear dates. Steps: compare with your lease, request a written itemization, keep records and photos, and consult local tenant resources (rules vary by location; do not state any)."
- Build workflows as data (`label`, `kind`, `guidance`, `sampleIds`, `letterType`) so adding one is a config change.

**LOCAL_FIRST follow-up prompt:** `Answer the user's question using only the redacted document and analysis summary below. If the answer isn't in the document, say so. Keep placeholders unchanged. Plain language, under 150 words.` + redacted doc + summary + (redacted) question. **Single-turn only** (on-device multi-turn is unsupported); re-pack context each time. The user's question text goes through the same pattern redaction + known-value replacement + leak check; show the exact outbound text in a compact inline confirm before sending.

### 7.4 Orchestrator (`orchestrator.ts`)
```
analyze(approved: ApprovedPayload, ctx):
  if navigator.onLine and !remoteConfig.kill_switch_cloud:
      try  runBoundary('CLOUD_REASONING', …full schema…)           // retry once on 503 with backoff (500ms, 1500ms)
      catch (network | 429 | 503 | model-not-found)  → fall through (record errorKind in audit)
  → runLocalRaw(LOCAL_LITE_ANALYSIS) on approved.text              // banner: "Offline/limited mode — simpler on-device explanation"
  if local unavailable too → show recoverable error with a retry button; never crash
```
Record `requestedMode` and the SDK-reported `actualSource` for each call. Parse leniently (§5). Run `verifyEvidence` and `rehydrate` after parsing.

### 7.5 Evidence verification (`analysis/verifyEvidence.ts`)
For each `evidence.quote`: normalize (case-insensitive, collapse whitespace, normalize quotes/dashes); `verified = approvedText.includes(normalizedQuote)`. Items with `basis: 'document'` but unverified evidence are **downgraded** to "Suggested (unverified)" in the UI. Deadlines with `established: true` but unverified evidence → shown as "Not confirmed in your document". UI shows a "Verified quote" chip only when `verified === true`, and clicking it scrolls/highlights the passage in the document pane (rehydrate the quote and locate it in the raw text for the local view; fallback to the redacted view).

---

## 8. FIREBASE SETUP (code side)

### 8.1 Init (`src/firebase/*`)
- `initializeApp(config)`; **initialize App Check before any AI call**:
  - DEV: `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` **before** `initializeAppCheck`; print a one-time console instruction ("Register the debug token shown above in Firebase console → App Check → Apps → Manage debug tokens"). Never store the token.
  - PROD: `ReCaptchaV3Provider` (or `ReCaptchaEnterpriseProvider` — match what the human registered) with `VITE_RECAPTCHA_SITE_KEY`, `isTokenAutoRefreshEnabled: true`.
  - Do NOT add `localhost` to reCAPTCHA allowed domains.
- `getAI(app, { backend: new GoogleAIBackend() })` (Gemini Developer API; free tier).
- If App Check or AI init fails: show a clear "Setup problem" screen with the exact error class (no secrets) and the checklist from the Firebase docs; still allow the **pattern-only + manual Flight Check** path to demo the privacy UI.

### 8.2 Remote Config (`remoteConfig.ts`, `remoteconfig.template.json`)
Defaults live in code (`remoteDefaults.ts`) so the app works offline/with fetch failure. Keys:
| Key | Default | Purpose |
|---|---|---|
| `cloud_model_name` | *(determined in Phase 1)* | cloud model for `inCloudParams.model` |
| `chunk_size_chars` | `1800` | local AI chunk size |
| `max_image_edge_px` | `1280` | image downscale |
| `kill_switch_cloud` | `false` | force local-only for analysis |
| `prompt_version` | `1` | shown in audit |
| `max_document_chars` | `20000` | reject/trim huge inputs with a clear message |
`minimumFetchIntervalMillis`: 0 in dev, 3600000 in prod. Fetch failures are non-fatal. Remote Config values are shown in Proof of Privacy → Timeline header (transparency).

### 8.3 Hosting (`firebase.json`)
- `public: "dist"`, SPA rewrite `** → /index.html`, long-cache for hashed assets, `no-cache` for `index.html`.
- **Security headers [P1]:** start with `Content-Security-Policy-Report-Only`; once the production build is verified working (including reCAPTCHA + Firebase AI endpoints), switch to enforcing. Allow: `default-src 'self'`; `script-src 'self' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`; `frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com`; `connect-src 'self' https://*.googleapis.com https://firebase.googleapis.com https://firebaseinstallations.googleapis.com https://content-firebaseappcheck.googleapis.com https://www.google.com/recaptcha/ …` (derive the exact list empirically from the browser network tab; also covers the AI endpoint host(s)); `img-src 'self' data: blob:`; `style-src 'self' 'unsafe-inline'`; `worker-src 'self' blob:`; `font-src 'self'`. Also `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. If CSP breaks prod, relax minimally and log in DECISIONS.md — do not ship a broken app for a header.

---

## 9. UI / UX SPEC

**Feel:** calm, trustworthy, editorial — "a secure document desk". Not a chatbot. Desktop-first (the on-device path needs Chrome Desktop), fully usable down to 360 px width (cloud/pattern path).

### 9.1 Design tokens (`ui/tokens.css`; light + dark via `[data-theme]` and `prefers-color-scheme`)
| Token | Light | Dark |
|---|---|---|
| `--bg` (paper) | `#F7F5F0` | `#0F1412` |
| `--surface` | `#FFFFFF` | `#171E1B` |
| `--ink` | `#1B1F2A` | `#EAF0ED` |
| `--muted` | `#5B6270` | `#A7B3AE` |
| `--line` | `#E3DFD6` | `#2A3531` |
| `--primary` (local/shield teal) | `#0F6B5C` | `#3CC4A9` |
| `--primary-ink` | `#FFFFFF` | `#06231D` |
| `--cloud` (indigo) | `#3B3BB3` | `#A5A5FF` |
| `--warn` / `--warn-bg` | `#B45309` / `#FEF3C7` | `#F5B454` / `#3A2A0B` |
| `--danger` / `--danger-bg` | `#B42318` / `#FEE4E2` | `#FF8A80` / `#3B1411` |
| `--ok` / `--ok-bg` | `#067647` / `#DCFAE6` | `#6CE9A6` / `#0B2E1E` |
| `--highlight-pii` | `#FFD9A8` | `#6B4A1B` |
Spacing scale 4/8/12/16/24/32/48; radii 8/12/16; one soft shadow; type: Inter Variable (UI), Fraunces Variable (headings); sizes 14/16/18/24/32/44. **Contrast ≥ 4.5:1 for text** (verify with axe). **Never convey meaning by color alone** — pair color with icon + text (e.g., "On-device" with a chip icon vs "Cloud" with a cloud icon). Respect `prefers-reduced-motion`.

### 9.2 Global layout
Header: logo + APP_NAME, jurisdiction `<select>`, theme toggle, **Proof of Privacy** button (shows a live shield icon with count of cloud calls), **Clear session** button (wipes memory state + map, confirms). Left or top **Stepper** (Add → Review → Flight Check → Action plan). Main panel. Footer: disclaimer + "How it works" link + license/GitHub link.

### 9.3 Screens and required states
1. **Onboarding / System Check (first load):** hero ("Understand your paperwork. Protect your identity. Know your next move."), 3 trust bullets, and a **System Check card** with chips: Browser (Chrome Desktop ≥139), Local model (Available / Downloadable / Downloading X% / Unavailable), Cloud (reachable?), App Check (OK/failed). Primary button **"Enable private mode"** (user gesture → `initDevice` with progress). Secondary: **"Continue without local AI (pattern-only)"** with honest explanation of what changes. Never block the app on model download.
2. **Add document:** three input cards — Paste text, Upload file (PDF / JPG / PNG), **Try a sample** (3 synthetic docs, clearly labeled SYNTHETIC). Drag-and-drop with keyboard alternative. Max size/limits stated. Classification result chip with "Change" dropdown. Unsupported → friendly panel (what we don't handle + "pick a workflow manually").
3. **Review text:** editable transcript textarea; page-by-page progress; "Looks right, continue".
4. **Flight Check (the hero screen):**
   - Left pane: **Your document (stays on this device)** — raw text with highlighted detections; text selection → floating "Redact selection" button.
   - Right pane: **What will be sent to the cloud** — exact redacted text, placeholders styled as chips; residual "check these" hints.
   - Under/side: **Detections list** grouped by type with per-item toggle, source badge (pattern / local AI / you), occurrence count, "this is me" radio for PERSON, "un-redact" with warning.
   - Summary bar: "N identifiers will be replaced · X characters sent · Y characters kept here". Banner when `pattern_only` or `detectionIncomplete`. Static honest line: "Automatic detection can miss things. Please read the right-hand text before sending."
   - Footer: checkbox "I reviewed the text that will be sent" (+ extra checkbox if any detection is disabled), **Approve & send** (disabled until valid), **Keep everything on this device** (runs local lite analysis only).
   - First cloud send shows a one-time **Privacy notice modal**: "The approved text will be processed by Google's Gemini API through Firebase AI Logic. Your original document and the real values stay on this device." (OK / Cancel).
5. **Action plan (Results):** header card with doc kind, SourceBadge for the analysis call, and "Verified facts vs Suggested" legend. Sections (cards): **Summary**, **What your document says** (Findings with EvidenceQuote chips), **Deadlines** (established vs "not stated"), **Things worth checking** (confidence chips), **Your action plan** (ordered steps with checkboxes the user can tick — in-memory only), **Questions to ask** (copy button), **Draft letter** (editor with highlighted placeholders and `<<FILL>>` items, "Restore my details" toggle, review checkbox, Copy / Download .txt), **Follow-up** input, **Disclaimer** card. Skeleton loaders while waiting; cancel button; error cards with retry.
6. **Proof of Privacy** (right-side drawer on desktop, full page on mobile): see §10.
7. **Lab (dev only, `#lab`)** — Hybrid Lab for Phase 1: buttons to run each mode on a test prompt, show `inferenceSource`, latency, errors; download-progress test; image transcription test; redaction eval against samples. Excluded from prod build.

### 9.4 Microcopy rules
Plain language; no jargon; never "AI-powered magic". Examples: "Your original file never leaves this device." · "Only the text on the right is sent." · "From your document" / "Suggested" · "Not stated in your document — check your notice or ask the sender." · "Offline: using a simpler on-device explanation."

### 9.5 Accessibility and quality bar
Keyboard-complete; visible focus rings; semantic landmarks; `aria-live="polite"` for progress/status; labelled form controls; focus management on step changes and modals (trap + restore); touch targets ≥ 44 px; text resizable to 200%; no flashing. `@axe-core/playwright` must report **zero serious/critical** violations on every screen (light + dark).

---

## 10. PROOF OF PRIVACY (the memorable feature — build it live, not animated)

Drawer with tabs, all driven by real data:
1. **Timeline:** every `AuditEvent`: stage, requested mode, **actual source** (SourceBadge), duration, input size, success/error. Header shows Remote Config values + prompt version.
2. **Original vs outbound:** side-by-side segments; counts by type; detection source breakdown (pattern/local AI/you).
3. **Exact payload:** the precise `ApprovedPayload.text` per cloud call (analysis + each follow-up), its **SHA-256**, character count, timestamp. "Copy" button.
4. **Restored locally:** list of placeholders with type and **masked** value (e.g., `J*** E*****`), and where they were restored (letter / display). Never show or export full raw values here by default (a "reveal" toggle is allowed but off by default and clears on close).
5. **Self-check:** button runs, live: (a) `assertNoLeak` against every recorded outbound payload; (b) network ledger scan — AI-endpoint requests made during raw stages = **0**; (c) all AI-endpoint requests correspond to a recorded approved payload hash; shows **PASS/FAIL** with counts. Plus "Export audit (JSON)" **[P2]** containing stages, modes, sources, hashes, counts — **never** raw values or the map.

**Network guard (`networkGuard.ts`) [P1]:** wrap `window.fetch` once at startup. Record `{ts, host, path, method, stage, aiEndpoint}` (never bodies). Maintain `currentStage`. During raw stages (`transcribe | classify | detect | redact | ingest`) any request whose host matches `AI_ENDPOINT_PATTERNS` (in `config/endpoints.ts`; **determine the real hosts empirically in Phase 1** from the Network tab — e.g., Firebase AI Logic / Generative Language hosts — and encode them) throws `PrivacyTripwireError` before the request is sent and records an audit event. The wrapper must pass through all other calls unchanged and must not break the SDK (App Check, Remote Config, Installations calls are allowed).

**Automated privacy tests (§12):** Playwright intercepts all requests; asserts none contains any synthetic identifier from `*.truth.json` (URL, headers, body); asserts the body of the AI request contains the placeholder tokens and equals the approved payload; asserts zero AI-endpoint requests before Approve.

---

## 11. SYNTHETIC SAMPLES (`public/samples/`) — entirely fictional, clearly labeled "SYNTHETIC SAMPLE — NOT REAL"

Use obviously fake identities (e.g., "Jordan Example", "Riverbend Health Plan", "123 Example Street", phone `555-0142`, email `jordan.example@example.com`). Each sample has a `*.truth.json` listing every identifier `{ type, value }` (ground truth for tests/eval).
1. **insurance-denial.txt** (~350–450 words): claim of **$1,240** denied because **prior authorization not obtained**; includes patient name, member ID, claim number, DOB, address, phone, insurer name, provider name, service date, a **stated appeal window** (document-stated, e.g., "within 180 days of the date of this notice"), appeal instructions, billed/allowed/patient-responsibility amounts, and a denial code.
2. **medical-bill.txt:** itemized bill with one duplicate-looking line and a line that doesn't reconcile to the total; **no stated deadline** (to demo "not established"); includes account number and guarantor name.
3. **rental-notice.txt:** late fee + "cleaning/repair" charge without itemization; lease section reference; notice date and pay-by date stated; landlord/property names, tenant name, unit address.
Samples must exercise: names in prose (not only labeled), a name only in a salutation/signature, ID formats with letters+digits, a DOB, phone with parentheses, an address split across lines, and text that must NOT be redacted (amounts/dates/codes).

---

## 12. TESTING STRATEGY

**Unit (vitest) — required before Phase 3 ends:**
- `patterns`: table-driven (≥ 60 cases incl. negatives); Luhn; DOB context; stop-list (amounts/dates/codes survive).
- `merge/placeholders`: overlap resolution, stable numbering, same value → same placeholder, case/whitespace variants.
- `redact/rehydrate`: round-trip equality on all samples; unknown placeholder handling; `<<FILL>>` extraction.
- `leakCheck`: digits-only, whitespace/zero-width variants, disabled-detection semantics, brand minting only via factory.
- `verifyEvidence`: exact/near/no match; downgrade rules.
- `parseResult`: valid, partial, malformed JSON, retry path (mock).
- `chunk`: boundaries, overlap, offsets map back correctly.
- `networkGuard`: tripwire throws only for AI hosts in raw stages; passthrough otherwise.
- Architecture test: no import of cloud-capable lanes outside `cloudBoundary.ts`; no import of raw lane outside `localRaw.ts`; no `console.*` in `src/`.
- Component tests for FlightCheck (toggle, manual redaction, approval gating) and Results (evidence chip behavior, letter review gating).

**Eval script (`npm run eval:redaction`):** run pattern layer alone + pattern layer with a mocked "perfect Nano" over all samples; print recall per type vs `truth.json`; fail the script if **structured identifiers** (EMAIL, PHONE, SSN, CARD, DOB, ID) recall < 100% on samples. Names/addresses reported honestly (they depend on Nano + user review). **In Phase 6, the human runs the same eval with the real on-device model from the Lab page; paste the real numbers (with date, Chrome version, hardware) into `docs/DEVPOST_SUBMISSION.md`.**

**E2E (Playwright, Chromium, MockProvider via `VITE_AI_PROVIDER=mock`; real Nano is not available in CI):**
1. Happy path: sample denial → detect → Flight Check → approve → results → letter restored → copy gated by review.
2. Privacy interception: no synthetic identifier appears in any request; AI request body equals approved payload.
3. Zero AI requests before Approve; tripwire test.
4. Manual redaction adds a placeholder to the outbound text.
5. Un-redact flow requires the extra confirmation.
6. Offline (`context.setOffline(true)`) → lite analysis banner + local source badge.
7. Cloud failure (mock 503, 429) → retry/backoff → fallback.
8. Pattern-only mode (mock local unavailable) → banner + manual Flight Check works.
9. Reload clears all state; Clear session wipes the map.
10. axe: zero serious/critical on Onboarding, Add, Flight Check, Results, Proof of Privacy (light + dark).

**Manual real-hardware checklist (human, Phase 6):** real Chrome ≥139 + flag; model download; each sample end-to-end with the real SDK; offline demo (airplane mode after model ready); App Check passes on the **hosted** URL from a fresh Chrome profile; verify Remote Config fetch; check hosted app in a Chrome **without** the flag (cloud-only path must still work and be honest).

---

## 13. PHASES, GATES, AND SCHEDULE (all times Dhaka, UTC+6)

> Hard rule: **feature freeze Sat Nov 28 at 23:59.** After that only bug fixes, docs, and submission assets.

### PHASE 0 — Foundation (Mon Nov 23 22:30 → Tue Nov 24 00:30)
Tasks: scaffold Vite+React+TS; install §4.1 deps; strict tsconfig; ESLint (incl. `no-console`, `no-restricted-imports` for lanes, jsx-a11y); Prettier; Vitest; Playwright config; scripts §4.4; `check-secrets.mjs` (greps for `AIza`, private keys, `FIREBASE_APPCHECK_DEBUG_TOKEN\s*=\s*['"]`, `.env` files tracked); `.gitignore` (`.env*`, `!.env.example`, `dist`, `node_modules`, `playwright-report`); LICENSE Apache-2.0 (copyright holder placeholder `<YOUR NAME>` → add to HUMAN_TODO); `CLAUDE.md`; `STATUS.md`; `HUMAN_TODO.md`; `docs/DECISIONS.md`; tokens.css + global.css skeleton; empty screens routed by a tiny step state machine; `git init` + first commit.
**DoD:** `npm run verify` green; `npm run dev` shows a styled shell.
**→ HUMAN GATE G0 (≤ 30 min of human time, do in parallel with Phase 1):** complete HUMAN_TODO items H1–H4 (§14).

### PHASE 1 — Feasibility spike: prove the boundary (Tue Nov 24 morning → 12:00) ★ CRITICAL ★
Tasks: `firebase/init.ts`, `appCheck.ts` (debug), `lanes.ts`, `firebaseProvider.ts` minimal, **Hybrid Lab** page (`#lab`) that: (1) shows `LanguageModel.availability()`; (2) calls `initializeDeviceModel` from a click with progress; (3) runs a trivial prompt in each of the four modes and prints `result.response.inferenceSource`, latency, and error class; (4) runs a structured-output (JSON schema) call on-device; (5) runs a JPEG/PNG transcription call on-device; (6) shows App Check status; (7) lists requested hosts from the Network ledger so you can fill `config/endpoints.ts`. Determine a working free-tier cloud model name. Record all API names actually used (`InferenceMode`, `getGenerativeModel` options, `inCloudParams`, `onDeviceParams`/create options, `Schema` builders, `inferenceSource`, `initializeDeviceModel`) in `docs/DECISIONS.md`.
**DoD:** the human can open `#lab` in Chrome and see on-device AND cloud calls succeed with correct `inferenceSource`. Hardware/Chrome version recorded.
**→ HUMAN GATE G1 — GO / NO-GO (Tue Nov 24 ≤ 12:00):**
- **GO** if `ONLY_ON_DEVICE` works and returns `ON_DEVICE`, and cloud works.
- **NO-GO on local model** (flag/hardware/download fails): do not proceed blindly. Escalate to the human with these options, in order: (1) try another Chrome Desktop machine that meets the Chrome built-in AI requirements; (2) re-verify flags/version/storage from the Chrome docs; (3) if truly impossible, continue the build with the **pattern-only privacy path + cloud** and `MockProvider` for local-AI paths, and tell the human the demo video must be recorded on a capable machine, because the rules require showing the hybrid features running. Record the decision.

### PHASE 2 — Core engine (Tue Nov 24 12:00 → Wed Nov 25 12:00)
Tasks: all of §5 types; `privacy/*` (patterns, detect, merge, placeholders, redact, rehydrate, leakCheck, residualScan [P1]); `ingest/*` (paste, pdf.js text, chunking; image/scanned-PDF paths [P1]); `localRaw.ts` (classify, entities, transcribe) with zod validation + hallucination guard; `cloudBoundary.ts` + branded `ApprovedPayload`; `prompts.ts`, `schemas.ts`; `orchestrator.ts` with fallback; `verifyEvidence`; `parseResult`; `MockProvider`; samples + truth files; unit tests §12; `eval:redaction` script; architecture tests.
**DoD:** all unit tests green; `eval:redaction` passes thresholds; a headless script can run sample → detections → redacted → mock cloud → result → rehydrated letter. `npm run verify` green. Commit.

### PHASE 3 — Product UI, full flow (Wed Nov 25 12:00 → Thu Nov 26 12:00)
Tasks: design system components; Onboarding/System Check; Add Document (+ classification chip/override, unsupported state); Review Text; **Flight Check** (all P0 interactions); Results (all cards, evidence chips, letter editor, gating); error/empty/loading states; Clear session; jurisdiction selector + non-US banner; Remote Config wiring; state machine; Privacy notice modal; stepper; responsive; dark mode [P1].
**DoD:** the whole journey works with `MockProvider` and with the real SDK in the human's Chrome; component tests green. Commit.
**→ HUMAN GATE G2 (Thu Nov 26, ~12:00, 30 min):** human runs the full flow on real hardware with the 3 samples, notes issues in `HUMAN_TODO.md` → "Findings".

### PHASE 4 — Proof of Privacy, resilience, second workflow (Thu Nov 26 12:00 → Fri Nov 27 12:00)
Tasks: `audit.ts`; Proof of Privacy drawer (all 5 tabs); `networkGuard.ts` + tripwire + endpoints config; Playwright suite §12 (items 1–9); offline + 429/503 handling polished; rental-notice workflow [P1]; "this is me" [P1]; follow-up Q&A [P1]; fix G2 findings.
**DoD:** Playwright green; Proof of Privacy self-check shows PASS on all samples; offline demo works. Commit.

### PHASE 5 — Polish, deploy, docs (Fri Nov 27 12:00 → Sat Nov 28 14:00)
Tasks: visual polish pass (spacing, empty states, microcopy, animations ≤ 200 ms, reduced-motion); axe fixes (item 10); performance (code-split pdf.js and Lab; lazy-load heavy screens; bundle report); `firebase.json` + headers (CSP Report-Only → enforce if safe); README (see §15); `docs/ARCHITECTURE.md`, `docs/PRIVACY_MODEL.md` (threat model: what is protected, what isn't, residual risks, honest limitations); `docs/JUDGE_QUICKSTART.md`; first deploy.
**→ HUMAN GATE G3 (Sat Nov 28, by 14:00):** human performs H5–H7 (reCAPTCHA + App Check enforcement, `firebase deploy`, push public repo, set license in About). Claude Code then verifies the **hosted** URL path with the human (fresh profile).

### PHASE 6 — Freeze + QA (Sat Nov 28 14:00 → 23:59)
Tasks: fix bugs only; run full `verify` + e2e + axe; human runs the manual checklist (§12) and the real-model eval from the Lab → numbers into docs; secrets audit (`git log -p | grep` for keys; confirm no debug token anywhere); repo hygiene (no `dist`, no stray files, README accuracy, license badge). **Tag `v1.0-submission`.**
**→ HUMAN GATE G4:** record video Sunday (see below).

### PHASE 7 — Submission assets (Sun Nov 29, full day)
Tasks (Claude Code): finalize `docs/DEVPOST_SUBMISSION.md` (§15), `docs/DEMO_SCRIPT.md` (shot list with exact clicks and timings), polished screenshots checklist, "testing instructions" text. Human: record, edit to ≤ 3:00, add English captions, **upload to YouTube early (processing can take hours)**, set Public.

### PHASE 8 — Submit (Mon Nov 30; buffer day)
Final fresh-profile test of the hosted URL; fill Devpost form; verify all links (repo public + license in About, video public, hosted URL); **submit by 18:00 Dhaka** (deadline is Dec 1 04:00). Keep the hosted app live through Dec 16. Do not push commits after submission unless fixing a bug that breaks the live link (post-deadline commits are not evaluated).

---

## 14. HUMAN CHECKLIST (maintain in `HUMAN_TODO.md`; give each item exact copy-paste instructions when you write it)

- **H1 — Account/eligibility:** register for the hackathon on Devpost; confirm country of residence isn't excluded; confirm age of majority.
- **H2 — Firebase project:** create project (Google Analytics not needed) → Build → **AI Logic** → Get started → choose **Gemini Developer API** → complete the guided flow (it enforces App Check) → add a **Web app** → copy config values into `.env.local`.
- **H3 — Chrome:** Chrome Desktop **≥ 139**; open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → Enabled → relaunch; ensure free disk space for the model; then in DevTools console run `await LanguageModel.availability()` (expect `available`/`downloadable`/`downloading`). If the model doesn't appear, follow the Chrome built-in AI troubleshooting docs Claude Code summarizes in HUMAN_TODO.
- **H4 — App Check debug token:** run `npm run dev`, open the app, copy the debug token from the browser console, register it in Firebase console → **App Check → Apps → Manage debug tokens**.
- **H5 — Production App Check:** create a reCAPTCHA (v3 or Enterprise) key for the Hosting domain, register it as the web app's App Check provider, put the **site key** in the production env (`VITE_RECAPTCHA_SITE_KEY`), confirm enforcement for AI Logic.
- **H6 — Remote Config:** `firebase deploy --only remoteconfig` using the template file (or paste keys in the console and publish).
- **H7 — Deploy & repo:** `npm i -g firebase-tools`; `firebase login`; set project id in `.firebaserc`; `npm run build && firebase deploy --only hosting`; create **public** GitHub repo; push; set **Apache-2.0** in About; replace `<YOUR NAME>` in LICENSE.
- **H8 — Real-model eval + QA:** run Lab eval and the manual checklist; paste results.
- **H9 — Video:** record per `docs/DEMO_SCRIPT.md`; ≤ 3:00; English; upload to YouTube **Public** early.
- **H10 — Devpost submission:** paste text from `docs/DEVPOST_SUBMISSION.md`, add links, select platform **Web**, submit before the internal deadline.
- **H11 — Optional validation:** have 2–3 people try the hosted app with a sample and write one-line quotes (only if time permits; never invent testimonials).

---

## 15. SUBMISSION PACKAGE (Claude Code writes these; fill measured numbers only from real runs)

**README.md** must contain: one-paragraph pitch; **GIF/screenshot placeholders** (human adds); "Why hybrid" with the lane table (§4.6); architecture diagram (ASCII or Mermaid) of the pipeline and cloud boundary; privacy model summary + honest limitations; run instructions (prereqs, `.env.local`, App Check debug, Chrome flag, `npm run dev`); test instructions; Firebase products used (AI Logic, App Check, Remote Config, Hosting) and why Firestore/Auth are deliberately unused; "built during the contest period; no pre-existing code"; license; synthetic-data notice; **Where Firebase AI Logic is called** (file paths) to satisfy the "actually called at runtime" check.

**docs/JUDGE_QUICKSTART.md:** (1) open the hosted URL in Chrome Desktop ≥139; (2) optional: enable the flag + click **Enable private mode** to try the on-device path (works without it in cloud/pattern-only mode); (3) click **Try a sample → Insurance denial**; (4) walk Flight Check; (5) open **Proof of Privacy → Self-check**; (6) toggle airplane mode to see the offline fallback. No login required.

**docs/DEVPOST_SUBMISSION.md** sections: *Inspiration/Problem* (with the Commonwealth Fund stats, labeled US-specific and cited) · *What it does* · *How we use Firebase AI Logic* (explicit routing table: each stage → mode → why → which input) · *Other Firebase products* · *How we built it* · *Privacy engineering* (three-layer detection, cloud boundary, tripwire, leak check, evidence verification) · *Measured results* (real eval numbers with date/hardware; **never fabricated**) · *Challenges* · *Limitations (honest)* · *What's next* (banking/employment/education, more jurisdictions, Android/iOS via the same lanes) · *Value proposition* (one tight paragraph).

**docs/DEMO_SCRIPT.md (3:00 budget):**
- 0:00–0:20 hook: person with a $1,240 denial; "I don't want to paste my identity into a chatbot." State the idea, the user, the problem, and "Firebase AI Logic hybrid inference makes it possible."
- 0:20–0:50 load synthetic sample; System Check shows local model ready.
- 0:50–1:35 **Flight Check**: highlights, toggles, manual redaction, exact outbound text; badge "On-device".
- 1:35–2:10 Approve → cloud analysis; action plan with verified quote chips; letter with restored details; "Suggested" vs "From your document".
- 2:10–2:40 **Proof of Privacy** → Timeline (modes + actual sources), exact payload + hash, Self-check PASS; then airplane mode → offline lite analysis with On-device badge.
- 2:40–3:00 architecture in one slide-like overlay, impact line, "Built with Firebase AI Logic + App Check + Remote Config".
Show the app **running in Chrome Desktop**; English captions; no real PII; no unlicensed logos/music.

---

## 16. RISK REGISTER AND CUT LIST

| Risk | Mitigation / fallback |
|---|---|
| Local model unavailable on the human's machine | G1 gate (Phase 1). Fallback per G1; never fake on-device behavior in the video. |
| Nano misses entities / returns bad JSON | Three layers (patterns + Nano + human Flight Check), retries, `detectionIncomplete` banner, honest copy, measured eval. |
| Nano quality for image transcription is poor | Transcript review step; P1 feature — drop image/scanned-PDF paths first; text paste + text PDF remain. |
| Hybrid SDK is in preview; API drift | Verify against installed types/docs in Phase 1; isolate SDK usage in `lanes.ts`/`firebaseProvider.ts`. |
| On-device model download takes minutes | Non-blocking onboarding, progress UI, pattern-only continue path. |
| App Check fails on hosted URL | Do G3 early (Sat morning), test in a fresh profile; keep the debug-token path for local dev only. |
| Free-tier rate limits (429/503) | Retry with backoff, then local lite fallback; low call volume by design. |
| CSP breaks reCAPTCHA/Firebase | Start Report-Only; relax minimally; correctness over headers. |
| Scope creep | §3.4 priority ladder; freeze Sat 23:59. |
| Over-claiming privacy | §1.2 P7, `docs/PRIVACY_MODEL.md` limitations section, no absolute claims. |

**Cut list (apply in this order if behind schedule):** PWA/export/print → Chrome extension → dark mode → CLOUD_ONLY second opinion → follow-up Q&A → residual scan → "this is me" → rental workflow → image/scanned-PDF ingestion → strict CSP enforcement (keep Report-Only). **Never cut:** boundary + branded payload, Flight Check, evidence verification, Proof of Privacy self-check, offline fallback, App Check, README/license/video assets, accessibility basics.

---

## 17. FINAL ACCEPTANCE CHECKLIST (all must be true before the human submits)

- [ ] `npm run verify` green; Playwright suite green; axe zero serious/critical.
- [ ] Hosted URL works from a **fresh Chrome profile** (cloud path) and with the flag + model (on-device path); App Check passing; live through Dec 16.
- [ ] Repo public; Apache-2.0 visible in About; README complete; no secrets, tokens, `.env*`, or real PII anywhere (`git log -p` audited).
- [ ] Firebase AI Logic is imported and called at runtime (README lists the files).
- [ ] Every AI output shows a correct SourceBadge from `inferenceSource`.
- [ ] Zero AI-endpoint requests occur before Approve (e2e + Self-check prove it).
- [ ] Letter copy is gated by review; unresolved placeholders are impossible to miss.
- [ ] Deadlines are never invented; "Verified quote" appears only for verified evidence.
- [ ] Offline demo works; cloud-failure fallback works; pattern-only mode works.
- [ ] Measured numbers in Devpost text come from real runs (dated, with hardware).
- [ ] Video ≤ 3:00, public on YouTube, English/captions, shows the running app in Chrome Desktop.
- [ ] Devpost form complete: description (how AI Logic is used, features, value), repo, video, hosted URL, testing instructions, platform = Web.
- [ ] Submitted by **Mon Nov 30, 18:00 Dhaka** (hard deadline Dec 1, 04:00 Dhaka).

---

### START NOW
1. Create the project in the current directory and execute **Phase 0** (including `CLAUDE.md`, `STATUS.md`, `HUMAN_TODO.md`).
2. Immediately write the human's H2–H4 instructions into `HUMAN_TODO.md`, print them in the terminal, and continue straight into **Phase 1** while the human completes them.
3. Stop at **G1** with a clear GO/NO-GO report. Continue autonomously afterward through the remaining phases, stopping only at the gates in §13.

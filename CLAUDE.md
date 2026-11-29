# PaperShield engineering context

Read docs/PAPERSHIELD_BUILD_PLAN.md for the full plan and STATUS.md to resume.
User execution requirements override document workflow suggestions.
All inference uses firebase/ai. Raw input ONLY_ON_DEVICE, never cloud fallback.
Only explicit Flight Check approval mints ApprovedPayload for cloudBoundary.
Mappings, documents, responses, audit payloads live in memory only.
No analytics, raw-content logs, persisted documents, or production mocks.
All AI claims use SDK inferenceSource. Never invent tests or metrics.
Verify evidence before marking document-grounded; never infer legal deadlines.
Strict TypeScript, no any; no-console. Check installed SDK and official docs.
src/ai: SDK lanes, localRaw, cloudBoundary, orchestration, schemas.
src/privacy: pure detection, redaction, approval, network guard, audit.
src/firebase: initialization, App Check, Remote Config.
src/ingest: deterministic local file reading. src/state: Context + reducer.
src/ui: tokens, components, screens. tests/e2e: browser privacy tests.
public/samples: synthetic input and truth. docs: evidence and submission.
Commands: dev, build, preview, typecheck, lint, format, test, test:watch,
test:e2e, eval:redaction, check:secrets, verify.
Run verify after each phase; check secrets before commits.
Update STATUS.md, HUMAN_TODO.md and docs/DECISIONS.md as work progresses.
No public pushes, hosting, costs or account changes without user approval.

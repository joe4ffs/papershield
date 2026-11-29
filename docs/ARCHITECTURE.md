# Architecture

The application is a static Vite/React client. A server receiving original documents would undermine the intended privacy boundary, so no document API, database or upload backend is deployed. Firebase AI Logic provides the on-device/cloud abstraction; App Check protects access; Remote Config supplies bounded operational settings; Hosting serves static assets.

## Trust boundaries

1. `ingest/` reads user-provided text and PDF bytes locally. File size, page and text-length limits bound work.
2. `privacy/patterns.ts` produces deterministic detections. `ai/localRaw.ts` is the sole caller of the raw lane. Its `ONLY_ON_DEVICE` model cannot fall back to cloud; it rejects unverified response sources.
3. Semantic detections are substring-checked, length-limited and located deterministically. Chunking runs sequentially. Pattern-only/incomplete scans are explicitly disclosed.
4. Flight Check shows the document text to be sent. A redaction change invalidates review. Disabled detections require an additional disclosure acknowledgement before cloud approval.
5. `leakCheck.ts` checks normalized enabled values and long numeric forms, hashes the document text, freezes the payload and registers it in a module-private WeakSet. Type branding alone is not trusted.
6. `cloudBoundary.ts` builds a prompt from static instructions and the approved text. `networkGuard.ts` permits an AI request only inside this boundary and checks its prompt part against the exact authorized prompt. It records hashes and metadata, never request bodies.
7. Structured output passes Zod validation. Quotes are verified locally; absent/mismatched evidence downgrades claims. Deadline wording must occur in its supporting quote. No legal date arithmetic is performed.
8. Known placeholders are restored deterministically. Unknown placeholders and fill markers block copying until corrected. The user reviews every letter.

## State and concurrency

React Context and a reducer hold document state; no persistence API stores documents. The raw lane serializes inference. Cloud request scope is exclusive. Session state is in memory; clearing resets the document, map, result and audit. Operations use a generation counter to avoid applying results to a replaced session. Existing cloud requests cannot be recalled.

## Real versus test execution

Normal builds contain real Firebase calls only. `import.meta.env.MODE === 'test'` activates a separately imported fixture provider for automated browser tests. The test provider deliberately makes a fetch request so interception exercises the network boundary. The build visibly states that its responses are simulated. Normal production bundling removes that provider and the development Lab.

## Operational configuration

The allowlisted cloud model is `gemini-3.5-flash-lite`; Remote Config cannot silently choose a billing-required model or expand configured limits. App Check initializes before any model. Development tokens stay outside source control. Production uses reCAPTCHA Enterprise with domain restrictions; v3 remains supported for other deployments. No Analytics, Firestore or Auth is imported.

SDK 13.4.0 uses lowercase runtime enum values (`on_device`, `in_cloud`). `source.ts` maps those values explicitly. Requested mode and actual source are separate evidence fields. Missing source data remains unknown.

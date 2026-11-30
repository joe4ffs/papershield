# Test evidence

## Completed runs

November 27, 2026, Windows 11, Intel Core i5-13420H, 16 GB RAM, Node 24.14.1, installed Chrome 158:

- `npm run verify`: typecheck, lint, 90 unit tests, repository secret scan and production build passed.
- `npm run test:e2e`: six Playwright tests passed. Network requests carried reviewed text and no synthetic ground-truth identifiers in the happy path; manual/disclosure gates, letter restoration/review, failed-cloud/offline local fixtures, reset and layout were exercised.
- Axe found zero serious/critical violations on tested Add, Flight Check, Results and Proof screens. Add was tested in both themes. This does not claim every screen/theme/input combination has been checked.
- `npm audit`: zero reported vulnerabilities after updating PDF.js and Vitest and overriding the vulnerable compatible gRPC dependency.

November 28: complete verify passed with 104 unit tests, including timeout and request-boundary regressions. November 29: all eight browser scenarios passed after isolating Vite caches and warming frequently used modules before startup. The suite includes clearing while a document is still loading, pattern-only approval, cloud failure/offline fixtures, letter restoration, dark-theme accessibility and mobile overflow. Earlier cold-start failures and a run interrupted by development reloads were investigated before this green run. Final empty-state copy and malformed-body audit fixes received subsequent unit/build verification.

## Real Firebase evidence — November 28

Latest complete verification on November 29 passed **110 unit tests** across seven files, typecheck, lint, the 95-file repository secret scan and production build. The main JavaScript bundle is approximately 407 KB (127 KB gzip); PDF extraction remains lazy-loaded. These sizes are build output, not user-perceived performance measurements.

- Registered Web app configuration retrieved by authenticated Firebase CLI management code into the ignored repository-root environment file.
- Billing API returned `billingEnabled: false`.
- AI Logic provider configuration created through Google's public API schema; Gemini Developer API enabled; telemetry disabled.
- App Check management API returned AI Logic service `firebaseml.googleapis.com` with `enforcementMode: ENFORCED`. A request with an invalid token was rejected (401).
- After enabling the missing App Check API, SDK debug-token exchange returned 200. A real `ONLY_IN_CLOUD` call through the app's cloud boundary returned 200 and SDK source `IN_CLOUD`; its JSON parsed. Single synthetic probe took approximately 3.42 seconds, not a latency benchmark.
- Observed AI endpoint: `firebasevertexai.googleapis.com/v1beta/projects/.../models/gemini-3.5-flash-lite:generateContent`. Exact prompt guard accepted the real SDK request shape; audit hash matched the approved payload.
- Remote Config management API published version 1 with all six parameters; the real workflow subsequently verified client retrieval.
- reCAPTCHA Enterprise provider is registered for the two Hosting domains. Hosted attestation remains untested until publication.

The subsequent real sample workflow passed using `PREFER_IN_CLOUD` and SDK source `IN_CLOUD`: three manual phrase redactions, one AI request, zero labeled synthetic identifiers in request URL/headers/body, 14 verified quote links, generated letter present, Remote Config fetched, and Proof of Privacy PASS. This run used pattern detection plus human-style manual redaction; it does not demonstrate Nano detection. [Sanitized evidence](evidence/cloud-workflow-2026-11-28.json) and [actual results](images/cloud-results.png) are included. No credential or debug token appears in the report or screenshot.

## Measured pattern-only evaluation

`npm run eval:redaction` ran November 27 at 09:33:44 UTC (15:33 Dhaka). Synthetic corpus only:

| Type | Removed / labeled |
|---|---:|
| Email | 3 / 3 |
| Phone | 3 / 3 |
| DOB | 2 / 2 |
| ID | 4 / 4 |
| Address | 8 / 8 |
| Person | 7 / 10 |
| Organization | 0 / 4 |
| Total | 27 / 34 |

This small corpus is not representative of real-world recall. The ground-truth oracle is only a deterministic plumbing check, **not a model benchmark**. SSN/card patterns are unit-tested but not represented in these three ground-truth files. No precision, savings, latency or real Nano accuracy claim is made.

## Reproduce

Run `npm ci`, `npm run verify`, `npm run test:e2e`, and `npm run eval:redaction`. Playwright uses installed Chrome and an isolated context. Fixture inference is explicitly enabled only by Vite test mode and labeled on-screen. Normal `npm run dev` uses genuine Firebase calls.

## Real on-device evidence — November 29

The isolated D: Chrome profile completed a genuine Firebase AI Logic warm-up, a structured `ONLY_ON_DEVICE` probe (SDK `ON_DEVICE`, 4,097 ms), and another probe after Playwright disabled browser networking (`ON_DEVICE`, 1,186 ms). Initial session creation took 28,748 ms and the warm-up prompt 11,306 ms. These are individual observations, not latency benchmarks. No hardware-performance override was used.

The real Lab evaluation processed the three synthetic documents: patterns plus local AI removed 32/34 labeled identifiers, compared with 27/34 for patterns alone. Organizations improved from 0/4 to 3/4; people from 7/10 to 9/10. Other counts were unchanged. The capture omitted the incomplete-scan counter and overall duration; no completeness or precision claim is made. [Sanitized local evidence](evidence/local-inference-2026-11-29.json).

A downloaded component manifest calls itself `v3Nano` (2025.06.30.1229). This proves neither the active runtime revision nor compliance with the rules' specific “Nano 4” wording; verify the active model/update state before claiming that generation.

## Outstanding real integration checks

November 30 (Dhaka): the complete three-document workflow passed through real Firebase calls. Denial and rental used local classification/detection followed by IN_CLOUD analysis; the medical bill used local classification, detection and lite analysis with browser networking disabled and zero cloud requests. Manual review added one redaction to denial and rental, zero to the bill. Every final outbound payload was checked against its full ground truth before approval; request URL/headers/body checks and Proof self-check passed. [Full sanitized evidence](evidence/hybrid-workflow-2026-11-30.json). An earlier real run failed an identifier-match assertion without saving sufficient diagnostics; its cause was not established. The successful rerun added an explicit final pre-approval check. Do not treat this as proof that automatic detection is complete.

The app was deployed to Firebase Hosting. The entrant confirmed production App Check “Verified” and a Cloud result for the fictional denial in normal Chrome. The automated profile was rejected with HTTP 403, while management API checks confirmed correct domains/provider and ENFORCED status. These hosted outcomes are explicitly human-reported, distinct from the instrumented local-development flows. [Deployment evidence](evidence/hosting-2026-11-30.json). CSP remains report-only because reCAPTCHA emitted an eval policy report.

- Active v4 model verification and evaluation; the earlier successful workflows used Chrome's older Nano component.
- Real invalid-output recovery and sustained free-tier quota behavior.
- Enforcing CSP compatibility; keep the deployed app available through the judging period.

Default automation settings initially made Nano unavailable. Removing Playwright's OptimizationHints/component-update/network blockers allowed download in the isolated D: profile. Earlier probes timed out under resource pressure. After serializing heavy tests and adding a real SDK warm-up, local execution succeeded. Document calls remain bounded at 60 seconds; a timeout does not cancel native execution. Availability alone is not proof of execution.

## Confidential Intelligence UI redesign — November 30
Baseline 10f8fa2 (tag ui-baseline-2026-11-30) passed 110 tests, typecheck, lint, secret scan and build before redesign. After redesign, all 110 unit tests, typecheck, lint and production build passed; all 10 browser scenarios passed, including two new appearance/storage regressions. The existing exact outbound request equality, approval reset, deliberate-disclosure gate, local restoration, failed-cloud/offline behavior, clearing and mobile checks remain in place. AI, Firebase, ingestion, state and privacy implementations were unchanged.

Rendered layout/accessibility review covered workspace, Flight Check, intelligence brief and privacy receipt at 1440x1000, 820x1180 and 390x844, each in light/dark mode: 24 combinations. No serious/critical axe violations remained. Page overflow checks passed on all non-modal screens; modal layouts were visually reviewed. The first pass exposed a visible/spoken button-label mismatch; fixed and rerun. Fixture screenshots are marked test build and retained only under ignored .local/design-review. [Sanitized matrix](evidence/ui-accessibility-2026-11-30.json).

The source scan permits browser storage only in the isolated theme hook; browser tests confirm only papershield-theme persists, document text disappears on reload, system preference updates work and storage denial does not break the UI. Same-origin appearance.js initializes theme before the app renders. Fonts are bundled; OFL notices ship under /licenses/. Development server checks returned 403 for a harmless .local canary and .env.local, 200 for appearance.js; response bodies were not printed.

The redesigned UI then completed a genuine Firebase local-scan-to-cloud-analysis session. SDK sources were ON_DEVICE for classification/detection and IN_CLOUD for reasoning (3,895.5 ms). Two manual redactions were applied; zero AI requests occurred before approval, one occurred afterward, and none of the ground-truth synthetic identifiers appeared in its URL/headers/body. Proof self-check passed. Twenty-five actual screenshots, including both themes, the letter editor, exact payload and inference ledger, are in [the presentation directory](images/redesign/manifest.json). This run used locally served real-provider code with development App Check, not a fixture or a claim of automated hosted attestation success.

Redesign deployed to Firebase Hosting version 72957e7756a6aa93. Hosted HTML matched the verified build byte-for-byte, returned 200, and loaded the new palette and bundled assets. Dark preference survived reload. [Hosted UI verification](evidence/ui-hosting-2026-11-30.json). This check did not repeat production attestation/inference; those hosted checks remain entrant-reported as documented above. Existing cached tabs may require a hard refresh.

Before the redesign, the newly enabled Chrome Gemma 4/v4 backend also completed all three real workflows. Chrome Broker State showed gemma4_component 2026.11.3.1140 Ready and 2,375.07 MiB weights. The supported Gemma 4 for Built-in AI flag maps to model_version/v4 in Chromium. [Sanitized rerun](evidence/hybrid-v4-workflow-2026-11-30.json) preserves actual SDK sources and durations. This is separate from the earlier v3 evidence, not a reinterpretation of that run. Marketing-name attribution remains qualified to the observed Chrome component.

# PaperShield

**Understand the paperwork. Keep your identity. Know your next move.**

PaperShield is a private document desk for people trying to understand a US medical bill, insurance denial, or rental notice. It turns reviewed, redacted text into an evidence-linked action plan and a letter the user can edit. Its central feature is an inspectable boundary: original documents stay in the browser, and only the document text explicitly approved in **Flight Check** can enter a cloud-capable inference lane.

[**Open PaperShield**](https://papershield-hybrid-2026.web.app) · [Source on GitHub](https://github.com/joe4ffs/papershield)

**Development status:** genuine Firebase AI Logic local-to-cloud workflows and a complete networking-disabled local analysis have succeeded on the synthetic corpus. The entrant confirmed hosted App Check and a Cloud result in normal Chrome. The November 30 interface uses the Confidential Editorial and Obsidian Vault themes, with preserved approval and privacy controls. Model observations and evaluation limitations are recorded in [testing evidence](docs/TESTING.md). Public video and Devpost submission remain on hold at the entrant's request. See [STATUS.md](STATUS.md) and [submission checklist](docs/SUBMISSION_CHECKLIST.md).

## Why hybrid

Hybrid inference is the privacy architecture, not just a speed setting.

| Stage | Firebase AI Logic mode | Input | Purpose |
|---|---|---|---|
| Local classification and identity detection | `ONLY_ON_DEVICE` | Original text | No cloud fallback for raw content |
| Main analysis | `PREFER_IN_CLOUD` | Explicitly approved redacted text | Structured reasoning; SDK source is recorded |
| Offline/failed-cloud explanation | `ONLY_ON_DEVICE` | Approved redacted text | Honest local fallback when a model is ready |
| Local-first/cloud-only Lab probes | `PREFER_ON_DEVICE` / `ONLY_IN_CLOUD` | Approved synthetic text | Inspect routing in Hybrid AI Lab |

```mermaid
flowchart LR
    A[Text or text PDF] --> B[Local extraction]
    B --> C[Patterns + optional local AI]
    C --> D[Flight Check: user edits and approves]
    D --> E[Leak check + immutable ApprovedPayload]
    E --> F[Runtime request guard]
    F --> G[Firebase AI Logic hybrid reasoning]
    G --> H[Validate JSON and evidence quotes]
    H --> I[Restore identifiers locally]
    I --> J[Review action plan and letter]
```

The placeholder map exists only in JavaScript memory. There is no document backend, login requirement, Firestore, Firebase Auth, analytics, or document storage. Firebase App Check, Remote Config and browser model setup can exchange service metadata; that is distinct from document content.

## Product experience

The dashboard organizes ten working screens around one in-memory document session: Overview, New Document, Document Sessions, Flight Check, Document Intelligence, Action Center, Letter Studio, Privacy Ledger, Hybrid AI Lab, and Settings. Navigation preserves task completion and letter edits; changing raw text or redactions invalidates previous results. Analytics use actual detected identifiers, successful SDK-reported executions, approved character counts, and task choices. No privacy score or invented history is shown. [Complete user testing guide](USER_TESTING_GUIDE.md).

[Overview](docs/images/dashboard/overview-analytics-dark.png) · [Flight Check](docs/images/dashboard/flight-check-light.png) · [Intelligence brief](docs/images/dashboard/insurance-denial-intelligence-light.png) · [Action Center](docs/images/dashboard/action-center-dark.png) · [Letter Studio](docs/images/dashboard/letter-studio-light.png) · [Privacy Ledger](docs/images/dashboard/privacy-ledger-dark.png)

These are actual dashboard captures from synthetic-document sessions with genuine Firebase local and cloud inference. [Capture manifest and runtime evidence](docs/images/dashboard/manifest.json) distinguish this run from fixture-based layout tests.

[View a genuine cloud-generated action plan](docs/images/cloud-results.png) from the synthetic denial sample. [Sanitized runtime evidence](docs/evidence/cloud-workflow-2026-11-28.json) records its source, approval hash, request count and privacy checks.

- **Flight Check:** original and outbound text side by side; repeated identifier replacement; manual phrase/selection redaction; explicit confirmation for any detected values left visible.
- **Proof of Privacy:** approval hashes, requested inference modes, actual SDK sources, fetch destinations, masked mappings and live checks against recorded requests.
- **Action plan:** findings, stated deadlines, possible issues, suggested next steps, questions and a locally restored letter. Exact quote matches are marked separately from suggestions.
- **Resilience:** pattern-only review when local AI is unavailable; local explanation when cloud fails and a model is ready; recoverable setup errors when neither lane is available.
- **Accessible document desk:** keyboard controls, focus management, responsive layout, reduced motion and light/dark themes. Fonts are bundled locally.

The **Soft Intelligence** visual system uses Lilac & Eucalyptus (light) and Midnight Pastel (dark) tokens: lavender marks intelligence, eucalyptus marks privacy, and peach marks findings and actions, kept separate from success/warning/error colors. Plus Jakarta Sans carries headings, Manrope the interface, and IBM Plex Mono placeholders and inference metadata. Theme follows the system until chosen; only the appearance preference is saved. Bundled font licenses are in `public/licenses/`.

## Run locally

Prerequisites: Node.js 20.19+ (tested with Node 24), npm, and Chrome Desktop for on-device functionality. Other browsers can use manual/pattern review and configured cloud analysis.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

On Windows, use `Copy-Item .env.example .env.local`. The environment file belongs **in the repository root next to package.json**. Fill it with your Firebase Web app config. The file is ignored by Git. Never add service-account credentials, OAuth tokens, or App Check debug tokens to it.

Configure Firebase AI Logic with the **Gemini Developer API**, using the free Spark plan. `gemini-3.5-flash-lite` is the allowlisted default; Firebase's [model documentation](https://firebase.google.com/docs/ai-logic/models) identifies it as billing-not-required. Runtime availability and quota must still be verified for your project.

In development, the Firebase App Check SDK generates its own debug token. Register that token privately in the project's App Check settings or through its authenticated management API. Production uses a registered reCAPTCHA Enterprise provider: set `VITE_RECAPTCHA_PROVIDER=enterprise` and `VITE_RECAPTCHA_SITE_KEY`. Existing v3 setups can select `v3` instead. Debug mode is compiled out of production. Test-mode builds are explicitly rejected by the build configuration.

For local AI, follow the [Firebase hybrid setup](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) and [Chrome hardware guidance](https://developer.chrome.com/docs/ai/get-started). The documented minimum is Chrome Desktop 139; current browser flags can change. Chrome lists 22 GB free on the profile volume and either a qualifying GPU or CPU configuration. Click **Enable private mode** to invoke the Firebase SDK's model initializer from a user gesture.

Open **Hybrid AI Lab** (`/#lab`) for real synthetic SDK probes. It is available in the dashboard and uses the same enforced boundaries. Diagnostic requests are explicitly separated from document approvals and analytics. No result is prefilled. A valid hybrid demonstration requires observed `ON_DEVICE` and `IN_CLOUD` responses, not merely availability or imported dependencies.

## Where Firebase AI Logic is called

- `src/ai/lanes.ts`: `getAI`, `GoogleAIBackend`, `getGenerativeModel`, all four `InferenceMode` configurations.
- `src/ai/localRaw.ts`: `initializeDeviceModel` and genuine local `generateContent` calls.
- `src/ai/cloudBoundary.ts`: genuine cloud-capable `generateContent`, accepting only runtime-issued `ApprovedPayload` objects.
- `src/ai/source.ts`: maps the installed SDK's lowercase source values to display labels; absent values remain unknown.
- `src/firebase/init.ts`: App Check initialization precedes AI construction.
- `src/firebase/remoteConfig.ts`: safe defaults, bounded configuration and cloud kill switch.

## Verify

```sh
npm run verify
npm run test:e2e
npm run eval:redaction
```

`verify` runs strict typechecking, lint, unit tests, secret checks and production build. Playwright uses installed Chrome, a separate test server and **explicit test mode**. Its simulated model responses exercise failures and the network boundary; they do not establish real model quality or availability. The test-build banner and test-only provider are absent from normal production output. See [testing evidence](docs/TESTING.md).

## Deploy

After project setup, production App Check registration, real inference verification and publication approval:

```sh
npm run verify
npm run build
firebase deploy --project YOUR_PROJECT_ID --only remoteconfig,hosting
```

`firebase.json` serves `dist` with SPA routing, hashed-asset caching and security headers. CSP begins in report-only mode until actual Firebase/reCAPTCHA origins have been verified. Never deploy `.local`, a development server, or `--mode test` output. The hosted app must remain available to judges through December 16, 2026.

## Limits and threat model

Automatic detection misses identifiers. Names, organizations and contextual clues require human review; redaction is not anonymization. Exact quote presence does not prove an interpretation is correct. PaperShield provides administrative help, not legal, medical or insurance advice. It does not calculate legal deadlines. Lab reports and medical records are unsupported.

The fetch guard covers this application's fetch-based AI requests, not browser extensions, compromised devices, OS telemetry or every possible browser networking mechanism. The cloud provider receives the approved text and normal service metadata. Clipboard copies and explicit downloads are user-controlled exports. Clearing a tab does not recall prior cloud requests or copies. See [PRIVACY_MODEL.md](docs/PRIVACY_MODEL.md).

## Build disclosure and license

This application was started during the November 2026 contest period from a new empty project folder. No pre-existing application code was incorporated. Standard open-source dependencies provide UI, parsing, Firebase integration and testing. OpenAI Codex assisted implementation, design, testing and documentation under the entrant's project specification; the entrant must review and own the final submission. All sample identities and documents are synthetic. No testimonials, real-model benchmarks or outcome guarantees have been invented.

Licensed under [Apache-2.0](LICENSE). See [build summary](docs/HACKATHON_BUILD_SUMMARY.md) for contribution and dependency disclosure.

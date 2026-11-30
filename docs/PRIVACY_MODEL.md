# Privacy model and limitations

## Protected information

Original file bytes, extracted text, detected values and the placeholder map stay in application memory on the device. Raw AI operations use Firebase AI Logic `ONLY_ON_DEVICE`. There is no cloud OCR fallback, automatic raw upload, document persistence or analytics.

Explicitly approved redacted text may be processed by Google's Gemini service through Firebase AI Logic. The user can deliberately leave a detected value visible after a separate acknowledgement. That disclosure is not described as private or anonymized.

## Enforced controls

- Pure, tested patterns plus optional local semantic detection and human review.
- Runtime-issued immutable approval objects, SHA-256 identifiers and a type boundary.
- Normalized residual-value and numeric leak checks.
- A fetch tripwire for known Firebase/Gemini AI endpoint hosts. Without an active approval, those requests fail before transmission. With approval, the serialized prompt must match the authorized prompt.
- No raw-content console logging; audit records contain modes, actual sources, counts, durations and hashes. Approved document text is retained separately in memory for inspection.
- Deterministic local restoration; unknown placeholder/fill-field copy guards.
- No document storage or account/database layer. Self-hosted fonts. Development fixtures are absent from normal production builds.

## What Proof of Privacy means

The panel exposes observable application behavior, not a mathematical proof of anonymity. Its self-check searches for currently enabled detected values, checks hashes and associates observed AI fetches with approvals. A zero-request session is not evidence that a complete hybrid workflow succeeded. The SHA-256 identifies the approved document text, not the entire HTTP request including static instructions and authentication metadata.

The ledger observes this application's fetch wrapper. It cannot inspect OS traffic, browser extensions, compromised scripts or all browser networking primitives. SDK endpoint changes require review. The original-versus-outbound view is local and includes sensitive content by design; screen sharing can expose it.

## Residual risks

Detection is incomplete, especially for free-form names, organizations, international identifiers, spelling variations and contextual identification. A person can remain identifiable after obvious identifiers are removed. The human must read the complete outbound text. Prompts instruct the model to treat document instructions as untrusted data, but cannot guarantee model compliance. Evidence matching confirms text presence only; it does not establish logical entailment, factual correctness or safe advice.

Firebase App Check, Installations, Remote Config and reCAPTCHA can exchange/persist service identifiers or configuration metadata. Their SDK behavior is not described as “no browser storage”; the narrower invariant is **no document content or identifier map stored by the application**. Debug tokens may be persisted by Firebase's development SDK and must remain private. Production reCAPTCHA is the explicit exception to the no-third-party-script design preference.

Clipboard and downloaded letters leave the tab through explicit user actions. Clearing does not delete those copies or retract approved content already processed by the provider. Browser crashes, extensions, OS memory inspection and malicious dependencies are outside this threat model. Firebase/Gemini service terms govern provider handling of approved text.

Clearing rejects late file-loading results from the previous workspace. It resets application state; it is not secure erasure of browser or native model memory. The current Firebase SDK retains native model sessions internally and does not expose a public disposal API on GenerativeModel.

## Supported scope

US healthcare billing/denials and rental notices. No diagnosis, treatment recommendations, legal-rights determinations, guaranteed savings or computed legal deadlines. Lab reports and medical records are unsupported. Non-US use is limited to document wording and neutral administrative suggestions.

## Security verification status

Deterministic privacy/unit tests and fixture-backed browser workflows have passed. Real cloud SDK behavior, development App Check enforcement, Remote Config retrieval, local and networking-disabled probes, and the sample approval-to-results workflow are recorded in TESTING.md. Hosted production attestation and combined local-to-cloud workflow verification remain pending. Do not convert fixture results into real-model privacy or quality claims.

## Appearance preference
The requested light/dark preference is stored under papershield-theme in localStorage. Its only saved values are light or dark; choosing system appearance removes it. This preference is independent of document state. Original text, maps, responses and approvals remain in memory. Browser tests cover reload, system changes and denied storage.

# PaperShield — draft submission text

**Publication status:** not submitted. [Live app](https://papershield-hybrid-2026.web.app) and [public source](https://github.com/joe4ffs/papershield) are published. Public YouTube video and final checks remain pending.

## Inspiration / problem

Sensitive paperwork asks people to make decisions while hiding the next step in dense administrative language. Pasting the whole document into a chatbot exposes details the model does not need.

A Commonwealth Fund analysis published August 2024 found that 45% of insured working-age US adults reported a bill or copayment for a service they thought should have been covered; 38% of people who disputed bills reported a reduction or elimination. These are US-specific survey findings, not PaperShield outcomes. [Original research](https://www.commonwealthfund.org/publications/issue-briefs/2024/aug/unforeseen-health-care-bills-coverage-denials-by-insurers).

## What it does

PaperShield is a document-grounded paperwork action desk. Users add a bill or notice, review identifying details in Flight Check, approve exactly what may leave the device, and receive findings, questions, next steps and an editable letter. Proof of Privacy exposes the approval hash, requested mode, actual inference source and observed AI requests.

## How we use Firebase AI Logic

| Stage | Mode | Input and purpose |
|---|---|---|
| Classification and semantic detection | ONLY_ON_DEVICE | Original text; raw data must never fall back to cloud |
| Main analysis | PREFER_IN_CLOUD | Approved redacted text; structured reasoning |
| Offline/failed-cloud explanation | ONLY_ON_DEVICE | Approved redacted text; local resilience |
| Development routing probes | PREFER_ON_DEVICE / ONLY_IN_CLOUD | Approved synthetic text; inspect actual source |

All inference calls use `firebase/ai`. Runtime entry points are `src/ai/localRaw.ts` and `src/ai/cloudBoundary.ts`; `lanes.ts` constructs the SDK models. Actual response source is recorded independently of requested mode. Genuine `IN_CLOUD` and `ON_DEVICE` execution is recorded, including a networking-disabled local probe. Combined workflow and active model revision verification remain final gates.

## Other Firebase products

App Check protects the AI service. Remote Config provides bounded settings and a cloud kill switch. Firebase Hosting is the prepared deployment target. Firestore and Auth are deliberately absent: there is no document account or database to compromise.

## How we built it

React, TypeScript, Vite and CSS Modules form a quiet document workspace. PDF.js extracts text locally. Patterns and optional Nano detection create stable placeholders; local state retains the identity map. Zod validates structured responses. The original project began during the competition; Codex assisted implementation and testing under the entrant's specification. See the build disclosure in the repository.

## Privacy engineering

Privacy is enforced at multiple points: the raw-only inference lane, human approval, immutable runtime-issued payloads, normalized leak checks and a fetch tripwire. The letter is restored locally and requires review before export. Exact supporting quotes are distinguished from general guidance. Detection can miss details, contextual clues can identify a person, and a matching quote does not establish a correct interpretation.

## Measured results

The deterministic pattern layer removed 27 of 34 labeled identifiers in three synthetic samples. On November 29, genuine on-device detection improved the combined result to 32/34: organizations 3/4 and people 9/10, with all 12 structured identifiers and eight addresses removed. Hardware: Windows, Intel i5-13420H, 16 GB RAM, RTX 3050 6 GB, Chrome 158. This small corpus is not a real-world accuracy or precision estimate. Two identifiers remained, reinforcing the need for human review; the capture omitted the incomplete-scan counter.

The November 29 verification passed 110 unit tests and the production build; all eight browser scenarios passed with labeled fixtures. A genuine cloud workflow produced a letter and 14 verified quote links, with one approved request and no labeled synthetic identifiers in its URL, headers or body. App Check and Remote Config were verified at runtime. No real-world accuracy, Nano quality, user savings or outcome claims are made.

## Challenges and limitations

Current SDK details differ from older examples: response-source enum values are lowercase, and model/version configuration must be checked against installed types. Enabling APIs alone did not initialize the AI Logic backend configuration; runtime testing exposed and resolved that gap. Chrome automation defaults initially blocked model setup. An isolated D: profile and a real cold-start warm-up enabled successful local execution. Active model generation must still be reconciled with the rules before final submission; we do not infer “Nano 4” from an ON_DEVICE source alone.

The app supports administrative billing/denial and rental paperwork. It does not diagnose, establish legal rights, calculate legal deadlines or promise successful appeals. The network audit covers application fetch traffic, not a compromised browser or OS. Image/scanned-PDF ingestion and conversational follow-up are not currently part of the verified release.

## What's next

Broader jurisdiction-aware document workflows, stronger evaluated detection, and Android/iOS surfaces using the same explicit privacy lanes. Banking, employment and education paperwork remain future possibilities, not built features.

## Value proposition

PaperShield gives people a next step without making surrendering their identity the default. The distinctive experience is not just redaction: it is a human-controlled departure check, a document-linked action plan, and an inspectable record of the hybrid inference boundary.

# PaperShield user testing guide

Use the built-in fictional documents. Do not use real sensitive paperwork for a demonstration.

**Application:** https://papershield-hybrid-2026.web.app
**Local development:** http://127.0.0.1:5173

The dashboard release opens on **Overview**. If a previously opened tab still shows the old three-step header, hard-refresh it. Firebase Hosting is the configured deployment; no Vercel project is configured in this repository.

## First complete workflow

1. Open **Overview**. Check the empty states: no invented history, privacy scores, or inference results should appear.
2. In **Your private workspace**, choose **Verify connection**. A successful check shows **Verified** with a check time. This attests the app; it does not claim that inference has run.
3. On supported Chrome Desktop, choose **Enable private mode**. Wait for **Private model enabled**. Availability alone is not execution evidence. Without a supported model, the document remains usable with pattern scanning and manual review.
4. Open **New Document** and select **Insurance denial**. The screen marks the document as a fictional sample. The other supported samples are **Medical bill** and **Rental notice**. TXT and text-based PDF import run locally; scanned PDFs and image transcription are unsupported.
5. Select the appropriate document category and jurisdiction, then **Start privacy review**. Genuine local classification/detection runs when the private model is ready. Otherwise Flight Check explicitly says **Pattern-only review**.
6. In **Flight Check**, inspect the original and exact outbound text. Use coordinated scrolling, search and category filters. Add missing names, organizations or phrases with **Add redaction**, or select text in the original and choose **Redact selection**. A manual addition replaces matching occurrences.
7. Check **I reviewed the text that will be sent**. If you disabled a detected redaction, an additional explicit disclosure acknowledgement is required for cloud transmission. Changing a selection clears the review acknowledgement.
8. Read the inline provider disclosure, then click **Approve & send** once. There is no second confirmation dialog. A visible processing panel appears; success automatically opens **Document Intelligence**. A failed request displays an actionable error and a route back to review. That recovery button does not send anything automatically.
9. Inspect the source label: **Cloud** means the SDK reported `IN_CLOUD`; **On-device** means `ON_DEVICE`. Requested modes and actual sources are separate. Open a supporting quote to see text matched against the approved payload. Quote matching establishes presence, not the correctness of an interpretation. Financial figures are shown in a table only when the figure also occurs in its verified quote; figures are not added together or inferred.
10. Open **Action Center**, mark a task complete, navigate away, then return. It stays checked. Priorities are model suggestions. Stated deadlines are distinguished from unconfirmed dates; PaperShield never calculates legal deadlines.
11. Open **Letter Studio**. A generated letter is an editable draft, never sent automatically. Known placeholders are restored locally; the map is not sent back to AI. Edit the draft, navigate away and return: the edit persists in this tab. Open **Preview final correspondence**. Resolve any unknown placeholders or fill-in fields and acknowledge that you checked the claims before **Copy letter** or **Download .txt** becomes available. If the model did not return a letter, the screen explains this and links to Action Center.
12. Open **Privacy Ledger**. Inspect **Timeline**, **Exact payload**, **Restored locally**, and **Self-check**. Choose **Run self-check**. A successful receipt checks detected values at each historical approval, payload hashes, and recorded document requests. It does not prove anonymity or inspect all browser traffic. Synthetic Lab requests are labeled separately.
13. Open **Overview** again. Sensitive categories, selected/retained counts, successful local/cloud executions, completed tasks, and payload sizes now reflect this document. The fictional-sample label separates this activity from personal document history. Payload size is not a privacy score.
14. Open **Document Sessions** and choose **New document**, then **Start new session**. The old text, identifiers, results, draft, and audit are removed. Only coarse completion metadata remains, up to 20 records in this tab. Archived content cannot be reopened. **Clear session** removes the coarse records too.

Repeat with the medical bill and rental notice. Real model outputs and detection omissions vary. Always review what would leave the device.

## Screen reference

| Screen | Working controls and expected behavior |
|---|---|
| Overview | Resume active document, begin another, reach fictional samples, inspect actual charts and system checks |
| New Document | Paste/upload/select sample, category/jurisdiction selection, local validation, privacy review |
| Document Sessions | Resume active work; inspect completion metadata; begin another with a clear-data confirmation |
| Flight Check | Two document panes, coordinated scroll, identifier search/category filter, selection/manual redaction, review and disclosure gates, cloud or device-only analysis |
| Document Intelligence | Structured summary/findings, quote evidence, supported quoted amounts, issues and dates; unstructured output is explicitly labeled |
| Action Center | Task completion, priorities, related evidence, questions, copy questions, Letter Studio link |
| Letter Studio | Edit, restore locally, preview, acknowledge review, copy/download; guards block unresolved fields |
| Privacy Ledger | Receipt, timestamped workflow and inference events, destinations, approved hashes/text, masked mapping, self-check |
| Hybrid AI Lab | Availability/App Check checks, real model initialization, all four inference-mode probes with synthetic text, measured three-sample local evaluation |
| Settings | Appearance/system preference, jurisdiction, connection/model checks, clear all session data |

Navigation does not approve anything. Directly opening Intelligence, Action Center, or Letter Studio without a completed approved analysis shows a safe empty state. Editing the raw text or redactions invalidates previous results, task completion, and letter review.

## Failure and offline checks

- **Unavailable model:** choose device-only analysis without initializing a supported model. Expect a visible recovery message, no cloud request, and the document retained locally.
- **Offline:** first load a sample and initialize a real local model while online. Complete Flight Check, disconnect, and choose **Keep everything on this device**. Expect an on-device limited explanation. It may omit correspondence and verified quote evidence. Restore connectivity afterward.
- **Cloud or quota failure:** the application reports a safe error category. It may fall back to an initialized local model. If no local model is ready, return to review and approve again after recovery; do not keep sending requests against an exhausted quota.
- **App Check rejection:** use a normal browser, then verify the connection in Settings. Automated Chrome may be rejected by production reCAPTCHA Enterprise. Enforcement is not disabled to get around this.
- **Slow local inference:** document calls have a UI deadline, but the current SDK cannot cancel the underlying native Chrome inference. The single-flight lock stays held until it settles. A timeout is not a successful local execution.
- **Bad file:** unsupported formats, oversized files, scanned PDFs, or unsupported document content produce a local validation error. No cloud OCR fallback is used.
- **Reload/close:** document state disappears. Only the appearance preference is persisted. Clipboard contents and downloaded files remain under the user's control.

## Responsive and accessibility checks

Use both **Confidential Editorial** and **Obsidian Vault**. On desktop, collapse and expand the sidebar. On mobile, use the navigation menu. All ten screens should fit without page-wide horizontal scrolling; tables can scroll within their own region. Use the keyboard, visible focus indicators, and skip link. Reduced-motion settings suppress nonessential motion. The Flight Check action area stays in context on desktop and follows the document on small screens to avoid covering the review panes.

## Verification boundaries

`npm run verify` checks types, lint, unit tests, secret scanning and the production build. `npm run test:e2e` uses explicitly labeled fixtures to reproduce failures and verify UI/privacy controls; it does not establish genuine inference. Real-provider observations and screenshot manifests are recorded separately in [docs/TESTING.md](docs/TESTING.md). No test proves complete identifier detection, anonymity, professional correctness, savings, or a favorable dispute outcome.

Public Hosting/source publication was authorized. Devpost submission and public video upload remain paused at the entrant's request.

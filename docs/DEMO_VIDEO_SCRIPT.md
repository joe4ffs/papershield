# Demonstration video script (final cut, 2:15)

Recorded November 30, 2026 from the genuine development build in Chrome Desktop. It shows real Firebase AI Logic execution: Gemini Nano on-device (identity scan, offline explanation) and Gemini in the cloud (brief), with a registered App Check debug token, which the contest rules accept. Three model waits are shortened and labeled on screen; the cloud response is shown at real speed. All documents are fictional. Video and English subtitles are kept outside the repository; upload is the entrant's action.

| Time | Narration |
|---|---|
| 0:00.0–0:06.5 | Medical bills, insurance denials, rental notices. Hard to read, and full of personal details. |
| 0:06.5–0:13.9 | The original stays on my device. I enable private mode: Gemini Nano, through Firebase AI Logic. |
| 0:13.9–0:20.3 | I load a fictional insurance denial. The identity scan runs strictly on-device. Nothing has left the browser. |
| 0:20.3–0:33.3 | This is Flight Check. On the left, my original. On the right, the exact text the AI will receive, with names, IDs and addresses replaced by placeholders. |
| 0:33.3–0:39.3 | Detection is not perfect. It missed some details, so I redact them myself. |
| 0:39.3–0:46.6 | Nothing leaves until I approve. Only the redacted text goes to Gemini in the cloud. |
| 0:46.6–1:03.5 | Back on my device, my details are restored locally. Findings quoted from the document are kept apart from suggestions, and this badge shows the real inference source reported by the SDK. Each verified finding opens its supporting passage. |
| 1:03.5–1:09.9 | The Action Center turns the brief into next steps I can track. |
| 1:09.9–1:18.4 | Letter Studio drafts an appeal with my details restored locally, and blocks copying until I have reviewed it. |
| 1:18.4–1:39.5 | The Privacy Ledger is the proof. A live pipeline shows what ran on device, what I approved, and where reasoning happened. Here is the exact approved payload and its hash, and a self-check matches every AI request to an approval. |
| 1:39.5–1:54.2 | Now I switch the network off and keep everything on this device. Gemini Nano still produces a simpler explanation, locally. |
| 1:54.2–2:15.4 | The dashboard counts only real executions: four on-device, one in the cloud. PaperShield. Understand the paperwork, keep your identity, know your next move. |

import { isAIEndpoint } from '../config/endpoints';
import { ledger, notifyAudit } from './audit';
import { assertApproved, type ApprovedPayload } from './leakCheck';
let active:
  | {
      payload: ApprovedPayload;
      prompt: string;
      scope: 'document' | 'diagnostic';
    }
  | undefined;
let installed = false;
export function installNetworkGuard() {
  if (installed) return;
  installed = true;
  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(
      request?.url ?? String(input),
      globalThis.location?.origin ?? 'http://localhost',
    );
    const ai = isAIEndpoint(url);
    const blocked = ai && !active;
    const entry = {
      ts: Date.now(),
      host: url.hostname,
      path: ai ? url.pathname : '[metadata request]',
      method: init?.method ?? request?.method ?? 'GET',
      aiEndpoint: ai,
      scope: active?.scope,
      approvedHash: ai ? active?.payload.sha256 : undefined,
      blocked,
    };
    ledger.push(entry);
    notifyAudit();
    if (blocked) throw new Error('PrivacyTripwireError');
    if (ai && active) {
      const body =
        typeof init?.body === 'string'
          ? init.body
          : request
            ? await request.clone().text()
            : '';
      // Firebase serializes prompt parts in contents. Require approved text in that body.
      let decoded: unknown;
      try {
        decoded = JSON.parse(body);
      } catch {
        entry.blocked = true;
        throw new Error('PrivacyTripwireBodyError');
      }
      if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
        entry.blocked = true;
        throw new Error('PrivacyTripwireBodyError');
      }
      const requestBody = decoded as {
        systemInstruction?: unknown;
        tools?: unknown;
        contents?: {
          role?: unknown;
          parts?: { text?: unknown; [key: string]: unknown }[];
        }[];
      };
      const contents = requestBody.contents;
      const parts = contents?.[0]?.parts;
      if (
        requestBody.systemInstruction !== undefined ||
        requestBody.tools !== undefined ||
        !Array.isArray(contents) ||
        contents.length !== 1 ||
        !Array.isArray(parts) ||
        parts.length !== 1 ||
        parts[0]?.text !== active.prompt ||
        Object.keys(parts[0] ?? {}).some((key) => key !== 'text')
      ) {
        entry.blocked = true;
        throw new Error('PrivacyTripwirePayloadError');
      }
    }
    return original(input, init);
  };
}
export async function withApprovedNetwork<T>(
  payload: ApprovedPayload,
  prompt: string,
  run: () => Promise<T>,
  scope: 'document' | 'diagnostic' = 'document',
) {
  assertApproved(payload);
  if (active) throw new Error('Inference already running');
  if (!prompt.includes(payload.text))
    throw new Error('Approved document missing from prompt');
  active = { payload, prompt, scope };
  try {
    return await run();
  } finally {
    active = undefined;
  }
}

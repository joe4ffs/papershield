import { normalize } from './patterns';
import type { Detection } from './types';
declare const approved: unique symbol;
export type ApprovedPayload = Readonly<{
  readonly [approved]: true;
  text: string;
  sha256: string;
  createdAt: number;
}>;
const issued = new WeakSet<object>();
const reviewedDetections = new WeakMap<object, Detection[]>();
export function assertNoLeak(text: string, detections: Detection[]) {
  const normalized = normalize(text);
  const digits = text.replace(/\D/g, '');
  for (const d of detections.filter((d) => d.enabled)) {
    const value = normalize(d.value);
    const numeric = d.value.replace(/\D/g, '');
    if (
      normalized.includes(value) ||
      (/^(PHONE|ID|ACCOUNT|SSN|CARD|DOB)$/.test(d.type) &&
        numeric.length >= 6 &&
        digits.includes(numeric))
    )
      throw new Error(`Privacy check blocked ${d.placeholder}`);
  }
}
export async function sha256(text: string) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
export async function mintApprovedPayload(
  text: string,
  detections: Detection[],
): Promise<ApprovedPayload> {
  assertNoLeak(text, detections);
  const payload = Object.freeze({
    text,
    sha256: await sha256(text),
    createdAt: Date.now(),
  }) as ApprovedPayload;
  issued.add(payload);
  reviewedDetections.set(
    payload,
    detections.map((d) => ({
      ...d,
      occurrences: d.occurrences.map((o) => ({ ...o })),
    })),
  );
  return payload;
}
export function assertReviewedPayload(payload: ApprovedPayload) {
  assertApproved(payload);
  assertNoLeak(payload.text, reviewedDetections.get(payload) ?? []);
}
export function assertApproved(payload: ApprovedPayload) {
  if (!issued.has(payload)) throw new Error('Unapproved payload rejected');
}

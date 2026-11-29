export type InferenceSource = 'ON_DEVICE' | 'IN_CLOUD' | 'unknown';
export interface AuditEvent {
  id: string;
  ts: number;
  stage: string;
  requestedMode: string;
  actualSource: InferenceSource;
  durationMs: number;
  inputChars: number;
  ok: boolean;
  errorKind?: string;
  payloadSha256?: string;
}
export interface NetworkEntry {
  ts: number;
  host: string;
  path: string;
  method: string;
  aiEndpoint: boolean;
  approvedHash?: string;
  blocked: boolean;
}
export const audit: AuditEvent[] = [];
export const ledger: NetworkEntry[] = [];
export function record(event: Omit<AuditEvent, 'id' | 'ts'>) {
  audit.push({ ...event, id: crypto.randomUUID(), ts: Date.now() });
}
export function clearAudit() {
  audit.length = 0;
  ledger.length = 0;
}

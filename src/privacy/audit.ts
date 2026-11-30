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
  scope?: 'document' | 'diagnostic';
}
export interface NetworkEntry {
  scope?: 'document' | 'diagnostic';
  ts: number;
  host: string;
  path: string;
  method: string;
  aiEndpoint: boolean;
  approvedHash?: string;
  blocked: boolean;
}
export interface WorkflowEvent {
  id: string;
  ts: number;
  stage: string;
  detail: string;
}
export const workflow: WorkflowEvent[] = [];
export function recordWorkflow(stage: string, detail: string) {
  workflow.push({ id: crypto.randomUUID(), ts: Date.now(), stage, detail });
  notifyAudit();
}
export const audit: AuditEvent[] = [];
export const ledger: NetworkEntry[] = [];
let version = 0;
const listeners = new Set<() => void>();
export function notifyAudit() {
  version++;
  listeners.forEach((fn) => fn());
}
export const auditVersion = () => version;
export function subscribeAudit(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function record(event: Omit<AuditEvent, 'id' | 'ts'>) {
  audit.push({ ...event, id: crypto.randomUUID(), ts: Date.now() });
  notifyAudit();
}
export function clearAudit() {
  audit.length = 0;
  ledger.length = 0;
  workflow.length = 0;
  notifyAudit();
}

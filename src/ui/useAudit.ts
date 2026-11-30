import { useSyncExternalStore } from 'react';
import { subscribeAudit, auditVersion } from '../privacy/audit';
export function useAudit() {
  return useSyncExternalStore(subscribeAudit, auditVersion);
}

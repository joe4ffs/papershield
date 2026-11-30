import type { State } from '../../state/store';
import type { AuditEvent } from '../../privacy/audit';
export const categoryNames: Record<string, string> = {
  PERSON: 'Names',
  ADDRESS: 'Addresses',
  PHONE: 'Phone numbers',
  EMAIL: 'Email addresses',
  DOB: 'Dates of birth',
  ID: 'Identification numbers',
  ACCOUNT: 'Accounts',
  ORG: 'Organizations',
  SSN: 'Social Security numbers',
  CARD: 'Payment cards',
  OTHER: 'Other details',
};
export const kindName = (kind: string) =>
  kind === 'rental_notice'
    ? 'Rental notice'
    : kind === 'us_healthcare_billing'
      ? 'Medical billing / insurance'
      : 'Other';
export function metrics(state: State, events: AuditEvent[]) {
  const byCategory = new Map<string, number>();
  for (const d of state.detections)
    byCategory.set(d.type, (byCategory.get(d.type) ?? 0) + 1);
  const successful = events.filter(
    (e) =>
      e.ok &&
      e.scope !== 'diagnostic' &&
      e.stage !== 'model_setup' &&
      e.stage !== 'lab',
  );
  return {
    categories: [...byCategory].sort((a, b) => b[1] - a[1]),
    selected: state.detections.filter((d) => d.enabled).length,
    retained: state.detections.filter((d) => !d.enabled).length,
    occurrences: state.detections.reduce((n, d) => n + d.occurrences.length, 0),
    local: successful.filter((e) => e.actualSource === 'ON_DEVICE').length,
    cloud: successful.filter((e) => e.actualSource === 'IN_CLOUD').length,
    unknown: successful.filter((e) => e.actualSource === 'unknown').length,
    tasks: state.outcome?.data?.actionPlan.length ?? 0,
    done: new Set(
      (state.completedActions ?? []).filter(
        (i) => i >= 0 && i < (state.outcome?.data?.actionPlan.length ?? 0),
      ),
    ).size,
  };
}

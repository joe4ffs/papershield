import { useStore } from '../../state/store';
import { audit } from '../../privacy/audit';
import { useAudit } from '../useAudit';
export function Pipeline({
  phase = '',
  error = '',
}: {
  phase?: string;
  error?: string;
}) {
  const { state } = useStore();
  useAudit();
  const reason = audit
    .filter((e) => e.scope !== 'diagnostic' && e.stage === 'cloud_analysis')
    .at(-1);
  const hasReview = state.step === 'flight' || state.step === 'results';
  const steps = [
    {
      name: 'Document',
      done: !!state.raw,
      detail: state.raw
        ? `${state.raw.length.toLocaleString()} characters held in memory`
        : 'Paste text or extract a supported file locally',
    },
    {
      name: 'Local text',
      done: !!state.raw,
      detail: 'Text stays in this browser; no cloud extraction',
    },
    {
      name: 'Detection',
      done: hasReview,
      active: phase === 'scan',
      detail: hasReview
        ? `${state.detections.length} identifiers · ${state.patternOnly ? 'patterns only' : 'patterns + local AI'}${state.incomplete ? ' · incomplete scan' : ''}`
        : 'Patterns and optional on-device AI',
    },
    {
      name: 'Redaction',
      done: hasReview,
      detail: hasReview
        ? `${state.detections.filter((d) => d.enabled).length} identifiers selected; inspect Flight Check`
        : 'Replace selected details with placeholders',
    },
    {
      name: 'Approval',
      done: state.approvedCurrent === true,
      detail: state.approved.length
        ? `${state.approved.length} approval receipt(s) in this session. ${state.approvedCurrent ? 'Current preview approved.' : 'Current preview needs review again.'}`
        : 'Nothing leaves until you approve the preview',
    },
    {
      name: 'Reasoning',
      done: !!state.outcome,
      active: phase === 'analysis',
      failed: !!error && state.approved.length > 0,
      detail: state.outcome
        ? `SDK source: ${state.outcome.source}`
        : reason?.ok
          ? `SDK source: ${reason.actualSource}`
          : 'Approved text only · cloud or device',
    },
    {
      name: 'Restoration',
      done: !!state.outcome?.data,
      detail: state.outcome?.data
        ? 'Known placeholders restored locally for display'
        : 'Identity map stays on this device',
    },
    {
      name: 'Intelligence',
      done: !!state.outcome,
      detail: state.outcome?.data
        ? 'Structured brief available'
        : state.outcome
          ? 'Unstructured output; no verified plan'
          : 'Findings, evidence, and next steps',
    },
  ];
  return (
    <section className="pipelineSection">
      <div className="sectionHeading">
        <div>
          <p className="eyebrow">The hybrid architecture / live state</p>
          <h2>Private by route. Inspectable by design.</h2>
        </div>
        <a href="#ledger">View ledger →</a>
      </div>
      <ol className="pipeline">
        {steps.map((s, i) => (
          <li
            key={s.name}
            className={`${s.active ? 'pipelineActive' : s.failed ? 'pipelineFailed' : s.done ? 'pipelineDone' : 'pipelinePending'} ${i === 5 ? 'pipelineBoundary' : ''}`}
          >
            <details>
              <summary>
                <span className="pipelineNode">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <strong>{s.name}</strong>
                <small>
                  {s.active
                    ? 'Running'
                    : s.failed
                      ? 'Failed'
                      : s.done
                        ? 'Available'
                        : 'Pending'}
                </small>
              </summary>
              <p>{s.detail}</p>
            </details>
          </li>
        ))}
      </ol>
      <p className="small">
        Device: original, detection, identity map, restoration. Cloud: approved
        text only when cloud reasoning actually runs. Expand any stage for
        evidence. Detection can miss identifying context.
      </p>
    </section>
  );
}

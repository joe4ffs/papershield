import { useState } from 'react';
import {
  FileText,
  TextCursorInput,
  ScanSearch,
  Scissors,
  ShieldCheck,
  BrainCircuit,
  KeyRound,
  ListChecks,
  Check,
  X,
  Minus,
  LockKeyhole,
  Cloud,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { audit } from '../../privacy/audit';
import { useAudit } from '../useAudit';

export type StageStatus =
  'done' | 'active' | 'failed' | 'pending' | 'unavailable';
interface Stage {
  id: string;
  name: string;
  icon: LucideIcon;
  zone: 'device' | 'gate' | 'boundary' | 'return';
  status: StageStatus;
  detail: string;
}
const statusText: Record<StageStatus, string> = {
  done: 'Complete',
  active: 'Running',
  failed: 'Failed',
  pending: 'Pending',
  unavailable: 'Unavailable',
};

/** Every status below is derived from real store state and audit events. */
export function useStages(phase = '', error = ''): Stage[] {
  const { state } = useStore();
  useAudit();
  const reason = audit
    .filter((e) => e.scope !== 'diagnostic' && e.stage === 'cloud_analysis')
    .at(-1);
  const hasReview = state.step === 'flight' || state.step === 'results';
  const failed = !!error && state.approved.length > 0 && !state.outcome;
  return [
    {
      id: 'document',
      name: 'Document',
      icon: FileText,
      zone: 'device',
      status: state.raw ? 'done' : 'pending',
      detail: state.raw
        ? `${state.raw.length.toLocaleString()} characters held in memory`
        : 'Paste text or extract a supported file locally',
    },
    {
      id: 'text',
      name: 'Local text',
      icon: TextCursorInput,
      zone: 'device',
      status: state.raw ? 'done' : 'pending',
      detail: 'Text stays in this browser; no cloud extraction',
    },
    {
      id: 'detection',
      name: 'Detection',
      icon: ScanSearch,
      zone: 'device',
      status: phase === 'scan' ? 'active' : hasReview ? 'done' : 'pending',
      detail: hasReview
        ? `${state.detections.length} identifiers · ${state.patternOnly ? 'patterns only' : 'patterns + local AI'}${state.incomplete ? ' · incomplete scan' : ''}`
        : 'Patterns and optional on-device AI',
    },
    {
      id: 'redaction',
      name: 'Redaction',
      icon: Scissors,
      zone: 'device',
      status: hasReview ? 'done' : 'pending',
      detail: hasReview
        ? `${state.detections.filter((d) => d.enabled).length} identifiers selected; inspect Flight Check`
        : 'Replace selected details with placeholders',
    },
    {
      id: 'approval',
      name: 'Approval',
      icon: ShieldCheck,
      zone: 'gate',
      status: state.approvedCurrent
        ? 'done'
        : phase === 'analysis'
          ? 'active'
          : 'pending',
      detail: state.approved.length
        ? `${state.approved.length} approval receipt(s) in this session. ${state.approvedCurrent ? 'Current preview approved.' : 'Current preview needs review again.'}`
        : 'Nothing leaves until you approve the preview',
    },
    {
      id: 'reasoning',
      name: 'Reasoning',
      icon: BrainCircuit,
      zone: 'boundary',
      status: failed
        ? 'failed'
        : phase === 'analysis'
          ? 'active'
          : state.outcome
            ? 'done'
            : 'pending',
      detail: state.outcome
        ? `SDK source: ${state.outcome.source}`
        : reason?.ok
          ? `SDK source: ${reason.actualSource}`
          : failed
            ? 'The last approved request did not complete. Review and approve again to retry.'
            : 'Approved text only · cloud or device',
    },
    {
      id: 'restoration',
      name: 'Restoration',
      icon: KeyRound,
      zone: 'return',
      status: state.outcome?.data
        ? 'done'
        : state.outcome
          ? 'unavailable'
          : 'pending',
      detail: state.outcome?.data
        ? 'Known placeholders restored locally for display'
        : state.outcome
          ? 'No structured output to restore'
          : 'Identity map stays on this device',
    },
    {
      id: 'intelligence',
      name: 'Intelligence',
      icon: ListChecks,
      zone: 'return',
      status: state.outcome?.data
        ? 'done'
        : state.outcome
          ? 'unavailable'
          : 'pending',
      detail: state.outcome?.data
        ? 'Structured brief available'
        : state.outcome
          ? 'Unstructured output; no verified plan'
          : 'Findings, evidence, and next steps',
    },
  ];
}

function StatusGlyph({ status }: { status: StageStatus }) {
  if (status === 'done') return <Check size={11} strokeWidth={3} />;
  if (status === 'failed') return <X size={11} strokeWidth={3} />;
  if (status === 'unavailable') return <Minus size={11} strokeWidth={3} />;
  return null;
}

/** Small inline indicator used while a document is processing. */
export function MiniPipeline({
  phase = '',
  error = '',
}: {
  phase?: string;
  error?: string;
}) {
  const stages = useStages(phase, error);
  return (
    <ol className="miniPipeline" aria-label="Processing progress">
      {stages.map((s) => {
        const Icon = s.icon;
        return (
          <li key={s.id} className={`stage-${s.status}`}>
            <span className="miniNode" aria-hidden="true">
              <Icon size={13} strokeWidth={2} />
            </span>
            <span className="miniName">
              {s.name}
              <span className="srOnly"> · {statusText[s.status]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const zones: {
  id: Stage['zone'];
  label: string;
  hint: string;
  icon: LucideIcon;
}[] = [
  {
    id: 'device',
    label: 'On this device',
    hint: 'Original text, detection and identity map',
    icon: LockKeyhole,
  },
  {
    id: 'gate',
    label: 'Your approval',
    hint: 'The only door out',
    icon: ShieldCheck,
  },
  {
    id: 'boundary',
    label: 'Reasoning lane',
    hint: 'Approved text only · cloud or device',
    icon: Cloud,
  },
  {
    id: 'return',
    label: 'Back on device',
    hint: 'Restored locally for you',
    icon: LockKeyhole,
  },
];

export function Pipeline({
  phase = '',
  error = '',
  showLedgerLink = true,
}: {
  phase?: string;
  error?: string;
  showLedgerLink?: boolean;
}) {
  const stages = useStages(phase, error);
  const auto =
    stages.findIndex((s) => s.status === 'active' || s.status === 'failed') >= 0
      ? stages.findIndex((s) => s.status === 'active' || s.status === 'failed')
      : Math.max(0, stages.findIndex((s) => s.status === 'pending') - 1);
  const [picked, setPicked] = useState<number>();
  const selected = picked ?? auto;
  const current = stages[selected]!;
  const done = stages.filter((s) => s.status === 'done').length;
  return (
    <section
      className="card panel pipelineSection"
      aria-labelledby="pipeline-title"
    >
      <div className="cardHead">
        <div>
          <p className="eyebrow">Hybrid architecture · live state</p>
          <h2 id="pipeline-title">Private by route. Inspectable by design.</h2>
        </div>
        <div className="pipelineHeadMeta">
          <span className="pill lavender">
            {done} of {stages.length} stages
          </span>
          {showLedgerLink && <a href="#ledger">View ledger →</a>}
        </div>
      </div>
      <div className="pipelineZones">
        {zones.map((zone) => {
          const ZoneIcon = zone.icon;
          const items = stages
            .map((s, i) => ({ s, i }))
            .filter(({ s }) => s.zone === zone.id);
          return (
            <div key={zone.id} className={`pipelineZone zone-${zone.id}`}>
              <p className="zoneLabel">
                <ZoneIcon size={13} />
                <span>{zone.label}</span>
              </p>
              <ol>
                {items.map(({ s, i }) => {
                  const Icon = s.icon;
                  return (
                    <li key={s.id} className={`stage-${s.status}`}>
                      <button
                        className="pipelineNode"
                        aria-expanded={selected === i}
                        aria-controls="pipeline-detail"
                        onClick={() => setPicked(i)}
                      >
                        <span className="nodeIcon" aria-hidden="true">
                          <Icon size={17} strokeWidth={1.9} />
                          <span className="nodeBadge">
                            <StatusGlyph status={s.status} />
                          </span>
                        </span>
                        <span className="nodeText">
                          <strong>{s.name}</strong>
                          <small>{statusText[s.status]}</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
      <div
        id="pipeline-detail"
        className={`pipelineDetail stage-${current.status}`}
        aria-live="polite"
        key={current.id}
      >
        <span className="pill">
          {String(selected + 1).padStart(2, '0')} · {statusText[current.status]}
        </span>
        <div>
          <strong>{current.name}</strong>
          <p>{current.detail}</p>
        </div>
      </div>
      <p className="small pipelineNote">
        Device: original, detection, identity map, restoration. Cloud: approved
        text only when cloud reasoning actually runs. Select any stage for
        evidence. Detection can miss identifying context.
      </p>
    </section>
  );
}

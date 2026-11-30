import { Fingerprint, Cpu, ListChecks, Send } from 'lucide-react';
import { useStore } from '../../state/store';
import { audit } from '../../privacy/audit';
import { useAudit } from '../useAudit';
import { categoryNames, metrics } from './metrics';
import { BarList, Donut, Ring, SplitMeter } from './Charts';

export function useMetrics() {
  const { state } = useStore();
  useAudit();
  return metrics(state, audit);
}

function EmptyChart({ children }: { children: string }) {
  return (
    <div className="chartEmpty">
      <div className="ghostBars" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p>{children}</p>
    </div>
  );
}

export function StatTiles() {
  const m = useMetrics();
  const { state } = useStore();
  const found = state.detections.length;
  const total = m.local + m.cloud;
  return (
    <div className="statTiles">
      <section className="card stat tint-eucalyptus lift">
        <div className="statTop">
          <span className="iconChip eucalyptus">
            <Fingerprint size={17} />
          </span>
          <span className="eyebrow">Identifiers found</span>
        </div>
        <p className="statValue num">{found || '—'}</p>
        {found ? (
          <>
            <SplitMeter
              label={`${m.selected} selected for redaction, ${m.retained} retained`}
              parts={[
                {
                  key: 's',
                  label: 'Selected',
                  value: m.selected,
                  tone: 'eucalyptus',
                },
                {
                  key: 'r',
                  label: 'Retained',
                  value: m.retained,
                  tone: 'muted',
                },
              ]}
            />
            <p className="small">
              {m.selected} selected · {m.retained} retained
            </p>
          </>
        ) : (
          <p className="small">Appears after a private scan.</p>
        )}
      </section>
      <section className="card stat tint-lavender lift">
        <div className="statTop">
          <span className="iconChip lavender">
            <Cpu size={17} />
          </span>
          <span className="eyebrow">Verified inference</span>
        </div>
        <p className="statValue num">{total || '—'}</p>
        <p className="small">
          {total
            ? `${m.local} on-device · ${m.cloud} cloud`
            : 'SDK-reported executions only.'}
        </p>
      </section>
      <section className="card stat tint-peach statWide lift">
        <div className="statTop">
          <span className="iconChip peach">
            <ListChecks size={17} />
          </span>
          <span className="eyebrow">Action plan</span>
        </div>
        {m.tasks > 0 ? (
          <div className="statRing">
            <Ring
              value={m.done}
              max={m.tasks}
              label={`${m.done} of ${m.tasks} actions complete`}
            />
            <div>
              <h3>
                {m.done} of {m.tasks} actions complete
              </h3>
              <p className="small">
                Marked by you. Not proof of a resolved dispute.{' '}
                <a href="#actions">Open Action Center →</a>
              </p>
            </div>
          </div>
        ) : (
          <div className="statRing">
            <span className="ringEmpty" aria-hidden="true" />
            <div>
              <h3>No action plan yet</h3>
              <p className="small">
                Next steps appear after an approved analysis.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function SensitiveCard() {
  const m = useMetrics();
  const { state } = useStore();
  return (
    <section className="card chartCard" aria-labelledby="sensitive-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">Identity review · current document</p>
          <h2 id="sensitive-title">Sensitive information</h2>
        </div>
        {m.categories.length > 0 && (
          <span className="pill eucalyptus">{m.occurrences} occurrences</span>
        )}
      </div>
      {m.categories.length ? (
        <>
          <BarList
            label="Unique identifiers by category"
            unit="unique identifiers"
            tone="lavender"
            rows={m.categories.map(([key, value]) => ({
              key,
              label: categoryNames[key] ?? key,
              value,
            }))}
          />
          <div className="coverageBlock">
            <div className="coverageHead">
              <strong>Redaction coverage</strong>
              <span className="small">
                {m.selected} of {state.detections.length} selected
              </span>
            </div>
            <SplitMeter
              label={`${m.selected} selected for redaction; ${m.retained} intentionally retained`}
              parts={[
                {
                  key: 's',
                  label: 'Selected for redaction',
                  value: m.selected,
                  tone: 'eucalyptus',
                },
                {
                  key: 'r',
                  label: 'Retained by you',
                  value: m.retained,
                  tone: 'peach',
                },
              ]}
            />
            <p className="small">
              {state.detections.length} unique identifiers · {m.occurrences}{' '}
              detected occurrences; overlapping matches may occur. This measures
              your selections, not anonymity.
            </p>
          </div>
        </>
      ) : (
        <EmptyChart>
          Run a privacy review to see the categories actually found in your
          document.
        </EmptyChart>
      )}
    </section>
  );
}

export function InferenceCard() {
  const m = useMetrics();
  const total = m.local + m.cloud;
  return (
    <section className="card chartCard" aria-labelledby="inference-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">Executed, not requested</p>
          <h2 id="inference-title">Hybrid inference</h2>
        </div>
      </div>
      {total ? (
        <Donut
          total={total}
          caption="executions"
          label={`${m.local} successful local executions; ${m.cloud} successful cloud executions`}
          segments={[
            {
              key: 'local',
              label: 'On-device',
              value: m.local,
              tone: 'eucalyptus',
            },
            {
              key: 'cloud',
              label: 'In cloud',
              value: m.cloud,
              tone: 'lavender',
            },
          ]}
        />
      ) : (
        <EmptyChart>
          No verified document inference yet. Pattern scanning is not counted as
          AI.
        </EmptyChart>
      )}
      <p className="small">
        SDK-reported sources for the current document. Diagnostics, warm-ups,
        failed calls, and {m.unknown} unknown-source call(s) are excluded.
      </p>
    </section>
  );
}

export function FootprintCard() {
  const { state } = useStore();
  const approved = state.approved.at(-1);
  if (!approved) return null;
  return (
    <section className="card chartCard" aria-labelledby="footprint-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">Transmission footprint</p>
          <h2 id="footprint-title">What you approved</h2>
        </div>
        <span className="iconChip lavender">
          <Send size={16} />
        </span>
      </div>
      <BarList
        label="Characters in original and approved text"
        unit="characters"
        tone="eucalyptus"
        rows={[
          { key: 'raw', label: 'Original document', value: state.raw.length },
          {
            key: 'approved',
            label: 'Latest approved text',
            value: approved.text.length,
          },
        ]}
      />
      <p className="small">
        Document text only; static instructions also accompany requests.
        Placeholders can increase length. Size is not a privacy score.{' '}
        <a href="#ledger">Inspect the exact payload →</a>
      </p>
    </section>
  );
}

import { useStore } from '../../state/store';
import { audit } from '../../privacy/audit';
import { useAudit } from '../useAudit';
import { categoryNames, metrics } from './metrics';
export function Analytics() {
  const { state } = useStore();
  useAudit();
  const m = metrics(state, audit);
  const total = m.local + m.cloud;
  return (
    <div className="analyticsGrid">
      <section className="chartSection">
        <p className="eyebrow">Identity review</p>
        <h2>Sensitive information</h2>
        {m.categories.length ? (
          <>
            <div
              className="barChart"
              role="img"
              aria-label={m.categories
                .map(([k, v]) => `${categoryNames[k]}: ${v} unique identifiers`)
                .join('; ')}
            >
              {m.categories.map(([key, value]) => (
                <div key={key}>
                  <span>{categoryNames[key]}</span>
                  <div className="barTrack">
                    <i
                      style={{
                        width: `${(value / Math.max(...m.categories.map((c) => c[1]))) * 100}%`,
                      }}
                    />
                  </div>
                  <b>{value}</b>
                </div>
              ))}
            </div>
            <p className="small">
              {state.detections.length} unique identifiers · {m.occurrences}{' '}
              detected occurrences; overlapping matches may occur.
            </p>
            <div className="coverage">
              <span
                style={{ flex: m.selected || 0.001 }}
                title={`${m.selected} selected`}
              />
              <i
                style={{ flex: m.retained || 0.001 }}
                title={`${m.retained} intentionally retained`}
              />
            </div>
            <p className="small">
              {m.selected} selected for redaction · {m.retained} retained. This
              measures your selections, not anonymity.
            </p>
          </>
        ) : (
          <p className="chartEmpty">
            Run a privacy review to see the categories actually found in your
            document.
          </p>
        )}
      </section>
      <section className="chartSection">
        <p className="eyebrow">Executed, not requested</p>
        <h2>Hybrid inference</h2>
        {total ? (
          <div className="donutLayout">
            <svg
              className="donut"
              viewBox="0 0 120 120"
              role="img"
              aria-label={`${m.local} successful local executions; ${m.cloud} successful cloud executions`}
            >
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="var(--line)"
                strokeWidth="13"
              />
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="13"
                pathLength="100"
                strokeDasharray={`${(m.local / total) * 100} 100`}
                transform="rotate(-90 60 60)"
              />
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="var(--local)"
                strokeWidth="13"
                pathLength="100"
                strokeDasharray={`${(m.cloud / total) * 100} 100`}
                strokeDashoffset={(-m.local / total) * 100}
                transform="rotate(-90 60 60)"
              />
              <text x="60" y="58" textAnchor="middle">
                {total}
              </text>
              <text className="donutCaption" x="60" y="75" textAnchor="middle">
                executions
              </text>
            </svg>
            <div>
              <p>
                <i className="legendDot" />
                {m.local} on-device
              </p>
              <p>
                <i className="legendDot cloudDot" />
                {m.cloud} in cloud
              </p>
              <p className="small">
                SDK-reported sources
                <br />
                Current document only
              </p>
            </div>
          </div>
        ) : (
          <p className="chartEmpty">
            No verified document inference yet. Pattern scanning is not counted
            as AI.
          </p>
        )}
        <p className="small">
          Diagnostics, warm-ups, failed calls, and {m.unknown} unknown-source
          call(s) are excluded.
        </p>
      </section>
      {m.tasks > 0 && (
        <section className="chartSection">
          <p className="eyebrow">Your next steps</p>
          <h2>
            {m.done} of {m.tasks} actions complete
          </h2>
          <progress
            aria-label="Action completion"
            max={m.tasks}
            value={m.done}
          />
          <p className="small">
            Completion is marked by you. Suggested actions are not proof of a
            resolved dispute.
          </p>
          <a href="#actions">Go to Action Center →</a>
        </section>
      )}
      {state.approved.length > 0 && (
        <section className="chartSection">
          <p className="eyebrow">Transmission footprint</p>
          <h2>What you approved</h2>
          <dl className="sizeComparison">
            <div>
              <dt>Original document</dt>
              <dd>{state.raw.length.toLocaleString()} characters</dd>
            </div>
            <div>
              <dt>Latest approved text</dt>
              <dd>
                {state.approved.at(-1)!.text.length.toLocaleString()} characters
              </dd>
            </div>
          </dl>
          <p className="small">
            Document text only; static instructions also accompany requests.
            Placeholders can increase length. Size is not a privacy score.
          </p>
          <a href="#ledger">Inspect the exact payload →</a>
        </section>
      )}
    </div>
  );
}

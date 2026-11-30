import { useState } from 'react';
import { deviceStatus } from '../../ai/deviceModel';
import { initializeDevice, runLocalRaw } from '../../ai/localRaw';
import { runBoundary } from '../../ai/cloudBoundary';
import { mintApprovedPayload } from '../../privacy/leakCheck';
import { SourceBadge } from '../components/SourceBadge';
import { checkAppCheck } from '../../firebase/init';
import type { InferenceSource } from '../../privacy/audit';
import { parseJSON } from '../../ai/schemas';
import { evaluateLocal, type Evaluation } from '../../ai/evaluateLocal';
import { settings, remoteStatus } from '../../firebase/remoteConfig';
type Row = {
  mode: string;
  source: InferenceSource;
  ms: number;
  ok: boolean;
  detail: string;
};
export default function Lab({
  onBusyChange = () => {},
}: {
  onBusyChange?: (busy: boolean) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, updateBusy] = useState(false);
  const setBusy = (value: boolean) => {
    updateBusy(value);
    onBusyChange(value);
  };
  const [status, setStatus] = useState('Not checked');
  const [download, setDownload] = useState('');
  const [evaluation, setEvaluation] = useState<Evaluation>();
  async function run(mode: string) {
    setBusy(true);
    const start = performance.now();
    try {
      let response;
      if (mode === 'ONLY_ON_DEVICE')
        response = await runLocalRaw(
          'Return JSON only: {"status":"ready"}.',
          'lab',
          undefined,
          'diagnostic',
        );
      else {
        const payload = await mintApprovedPayload(
          'SYNTHETIC TEST. Patient responsibility: $1,240. The claim was denied because prior authorization was not obtained. No personal details.',
          [],
        );
        response = await runBoundary(
          payload,
          mode === 'PREFER_IN_CLOUD'
            ? 'CLOUD_REASONING'
            : mode === 'PREFER_ON_DEVICE'
              ? 'LOCAL_FIRST_REDACTED'
              : 'CLOUD_ONLY',
          false,
          'diagnostic',
        );
      }
      parseJSON(response.text);
      setRows((r) => [
        ...r,
        {
          mode,
          source: response.source,
          ms: performance.now() - start,
          ok: true,
          detail: 'JSON parsed successfully',
        },
      ]);
    } catch {
      setRows((r) => [
        ...r,
        {
          mode,
          source: 'unknown',
          ms: performance.now() - start,
          ok: false,
          detail:
            'Call failed. Check Firebase configuration, App Check, model availability and browser support.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <p className="eyebrow">HYBRID AI / SYNTHETIC DIAGNOSTICS</p>
      <h1>Hybrid AI Lab.</h1>
      <p>
        These buttons execute genuine Firebase AI Logic requests with synthetic
        input. No successful result is prefilled.
      </p>
      <dl className="labConfiguration">
        <div>
          <dt>Cloud model</dt>
          <dd>{settings.cloud_model_name}</dd>
        </div>
        <div>
          <dt>Remote Config</dt>
          <dd>{remoteStatus}</dd>
        </div>
        <div>
          <dt>Cloud switch</dt>
          <dd>
            {settings.kill_switch_cloud
              ? 'Disabled remotely'
              : 'Available to request'}
          </dd>
        </div>
      </dl>
      <details>
        <summary>Browser details</summary>
        <p className="small break">{navigator.userAgent}</p>
      </details>
      <div className="buttonRow">
        <button
          className="secondary"
          onClick={() => void deviceStatus().then(setStatus)}
        >
          Check availability
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void initializeDevice((n) => setDownload(`${Math.round(n * 100)}%`))
              .then(
                () => setDownload('Ready'),
                () => setDownload('Initialization failed'),
              )
              .finally(() => setBusy(false));
          }}
        >
          Initialize device model
        </button>
        <button
          className="secondary"
          onClick={() =>
            void checkAppCheck().then(
              () => setStatus('App Check verified'),
              () => setStatus('App Check failed'),
            )
          }
        >
          Check App Check
        </button>
      </div>
      <p role="status">
        {status} · {download}
      </p>
      <div className="buttonRow">
        {[
          'ONLY_ON_DEVICE',
          'PREFER_IN_CLOUD',
          'PREFER_ON_DEVICE',
          'ONLY_IN_CLOUD',
        ].map((mode) => (
          <button
            className="primary"
            disabled={busy}
            onClick={() => void run(mode)}
            key={mode}
          >
            {mode}
          </button>
        ))}
      </div>
      {rows.map((r, i) => (
        <article className="auditRow" key={i}>
          <h3>
            {r.mode} · {r.ok ? 'Succeeded' : 'Failed'}
          </h3>
          <SourceBadge source={r.source} />
          <p>
            {Math.round(r.ms)} ms · {r.detail}
          </p>
        </article>
      ))}
      <h2>Measured local redaction</h2>
      <p>
        Three synthetic documents. This measures identifier removal on this
        small corpus, not real-world accuracy. No document is sent to cloud AI.
      </p>
      <button
        className="secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setEvaluation(undefined);
          try {
            setEvaluation(await evaluateLocal(setStatus));
            setStatus('Evaluation complete');
          } catch {
            setStatus(
              'Evaluation could not finish. Enable the private model and retry.',
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Evaluate local redaction
      </button>
      {evaluation && (
        <>
          <p>
            {evaluation.at} · {Math.round(evaluation.durationMs)} ms ·{' '}
            {evaluation.incompleteSamples} incompletely scanned sample(s)
          </p>
          <table>
            <caption>Identifiers removed / ground-truth identifiers</caption>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Patterns</th>
                <th scope="col">Patterns + local AI</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(evaluation.counts).map(([type, c]) => (
                <tr key={type}>
                  <th scope="row">{type}</th>
                  <td>
                    {c.pattern}/{c.total}
                  </td>
                  <td>
                    {c.combined}/{c.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <p className="small">
        These diagnostics use fictional input. A local test succeeds only when
        the SDK reports ON_DEVICE. A cloud test succeeds only when it reports
        IN_CLOUD.
      </p>
    </section>
  );
}

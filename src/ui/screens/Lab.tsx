import { useState } from 'react';
import { Cpu, Cloud, Activity, Settings2 } from 'lucide-react';
import { BarList } from '../dashboard/Charts';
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
  const modes = [
    {
      mode: 'ONLY_ON_DEVICE',
      title: 'Device only',
      detail: 'Gemini Nano through the SDK. Never falls back to cloud.',
      tone: 'eucalyptus',
      icon: Cpu,
    },
    {
      mode: 'PREFER_ON_DEVICE',
      title: 'Prefer device',
      detail: 'Redacted synthetic text; device first, cloud if unavailable.',
      tone: 'eucalyptus',
      icon: Cpu,
    },
    {
      mode: 'PREFER_IN_CLOUD',
      title: 'Prefer cloud',
      detail: 'Redacted synthetic text; cloud first, device if unavailable.',
      tone: 'lavender',
      icon: Cloud,
    },
    {
      mode: 'ONLY_IN_CLOUD',
      title: 'Cloud only',
      detail: 'Redacted synthetic text through Firebase AI Logic.',
      tone: 'lavender',
      icon: Cloud,
    },
  ];
  const succeeded = rows.filter((r) => r.ok);
  return (
    <section className="lab">
      <header className="pageHeader">
        <div>
          <p className="eyebrow">Hybrid AI · synthetic diagnostics</p>
          <h1>Hybrid AI Lab.</h1>
          <p>
            These buttons execute genuine Firebase AI Logic requests with
            synthetic input. No successful result is prefilled.
          </p>
        </div>
      </header>
      <div className="labTop">
        <section className="card" aria-labelledby="config-title">
          <div className="cardHead">
            <div>
              <p className="eyebrow">Remote Config</p>
              <h2 id="config-title">Configuration</h2>
            </div>
            <span className="iconChip lavender">
              <Settings2 size={16} />
            </span>
          </div>
          <dl className="labConfiguration">
            <div>
              <dt>Cloud model</dt>
              <dd className="mono">{settings.cloud_model_name}</dd>
            </div>
            <div>
              <dt>Remote Config</dt>
              <dd className="mono">{remoteStatus}</dd>
            </div>
            <div>
              <dt>Cloud switch</dt>
              <dd>
                <span
                  className={`pill ${settings.kill_switch_cloud ? 'warn' : 'ok'}`}
                >
                  {settings.kill_switch_cloud
                    ? 'Disabled remotely'
                    : 'Available to request'}
                </span>
              </dd>
            </div>
          </dl>
          <details>
            <summary>Browser details</summary>
            <p className="small break mono">{navigator.userAgent}</p>
          </details>
        </section>
        <section className="card" aria-labelledby="model-title">
          <div className="cardHead">
            <div>
              <p className="eyebrow">Device & service</p>
              <h2 id="model-title">Model status</h2>
            </div>
            <span className="iconChip eucalyptus">
              <Activity size={16} />
            </span>
          </div>
          <p role="status" className="labStatus">
            <span className="pill">{status}</span>
            {download && <span className="pill eucalyptus">{download}</span>}
          </p>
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
                void initializeDevice((n) =>
                  setDownload(`${Math.round(n * 100)}%`),
                )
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
        </section>
      </div>
      <section className="card panel" aria-labelledby="modes-title">
        <div className="cardHead">
          <div>
            <p className="eyebrow">Inference modes · synthetic input</p>
            <h2 id="modes-title">Run a genuine request</h2>
          </div>
          <span className="pill">{rows.length} run(s) this tab</span>
        </div>
        <div className="modeGrid">
          {modes.map((m) => {
            const Icon = m.icon;
            const last = rows.filter((r) => r.mode === m.mode).at(-1);
            return (
              <div key={m.mode} className={`modeCard tint-${m.tone}`}>
                <div className="modeHead">
                  <span className={`iconChip ${m.tone}`}>
                    <Icon size={16} />
                  </span>
                  <strong>{m.title}</strong>
                </div>
                <p className="small">{m.detail}</p>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void run(m.mode)}
                >
                  {m.mode}
                </button>
                <span className="small modeLast">
                  {last
                    ? `${last.ok ? 'Succeeded' : 'Failed'} · ${Math.round(last.ms)} ms`
                    : 'Not run yet'}
                </span>
              </div>
            );
          })}
        </div>
        {busy && (
          <div className="labBusy" role="status">
            <span className="spinner" /> Running a synthetic diagnostic…
          </div>
        )}
        {rows.length > 0 && (
          <div className="labResults">
            <div className="runList">
              {rows.map((r, i) => (
                <article className={`runRow ${r.ok ? 'ok' : 'failed'}`} key={i}>
                  <h3>
                    {r.mode} · {r.ok ? 'Succeeded' : 'Failed'}
                  </h3>
                  <SourceBadge source={r.source} />
                  <p className="small">
                    {Math.round(r.ms)} ms · {r.detail}
                  </p>
                </article>
              ))}
            </div>
            {succeeded.length > 0 && (
              <div className="latency">
                <p className="eyebrow">
                  Measured in this tab · not a benchmark
                </p>
                <BarList
                  label="Duration of successful diagnostic runs"
                  unit="ms"
                  tone="lavender"
                  rows={succeeded.map((r, i) => ({
                    key: String(i),
                    label: `${r.mode.replaceAll('_', ' ').toLowerCase()} #${i + 1}`,
                    value: Math.round(r.ms),
                  }))}
                />
              </div>
            )}
          </div>
        )}
      </section>
      <section className="card" aria-labelledby="eval-title">
        <div className="cardHead">
          <div>
            <p className="eyebrow">Three synthetic documents · no cloud</p>
            <h2 id="eval-title">Measured local redaction</h2>
          </div>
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
        </div>
        <p className="small">
          This measures identifier removal on this small corpus, not real-world
          accuracy. No document is sent to cloud AI.
        </p>
        {evaluation && (
          <>
            <p className="small mono">
              {evaluation.at} · {Math.round(evaluation.durationMs)} ms ·{' '}
              {evaluation.incompleteSamples} incompletely scanned sample(s)
            </p>
            <div className="tableWrap">
              <table>
                <caption>
                  Identifiers removed / ground-truth identifiers
                </caption>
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
                        <span className="cellBar">
                          <i
                            style={{
                              width: `${(c.pattern / Math.max(1, c.total)) * 100}%`,
                            }}
                          />
                        </span>
                        {c.pattern}/{c.total}
                      </td>
                      <td>
                        <span className="cellBar eucalyptus">
                          <i
                            style={{
                              width: `${(c.combined / Math.max(1, c.total)) * 100}%`,
                            }}
                          />
                        </span>
                        {c.combined}/{c.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <p className="small">
        These diagnostics use fictional input. A local test succeeds only when
        the SDK reports ON_DEVICE. A cloud test succeeds only when it reports
        IN_CLOUD.
      </p>
    </section>
  );
}

import { useState } from 'react';
import {
  ShieldCheck,
  Copy,
  LockKeyhole,
  Cloud,
  ScanLine,
  Fingerprint,
  Send,
  FileCheck2,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { audit, ledger, workflow } from '../../privacy/audit';
import { assertReviewedPayload, sha256 } from '../../privacy/leakCheck';
import { useAudit } from '../useAudit';
import { redact } from '../../privacy/redact';
import { settings, remoteStatus } from '../../firebase/remoteConfig';
import { Modal } from '../components/Modal';
import { SourceBadge } from '../components/SourceBadge';
import { DocumentText } from '../components/DocumentText';
import { Pipeline } from '../dashboard/Pipeline';
export function ProofOfPrivacy({
  onClose = () => {},
  embedded = false,
  phase = '',
  error = '',
}: {
  onClose?: () => void;
  embedded?: boolean;
  phase?: string;
  error?: string;
}) {
  const { state } = useStore();
  useAudit();
  const [tab, setTab] = useState('Overview');
  const [check, setCheck] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const doc = redact(state.raw, state.detections);
  const calls = ledger.filter(
    (e) => e.aiEndpoint && !e.blocked && e.scope !== 'diagnostic',
  );
  async function selfCheck() {
    if (!state.approved.length) {
      setCheck(
        'No document text has been approved yet. Synthetic Lab diagnostics are separate. This is not a completed document privacy test.',
      );
      return;
    }
    try {
      for (const p of state.approved) {
        assertReviewedPayload(p);
        if ((await sha256(p.text)) !== p.sha256) throw new Error();
      }
      if (
        calls.some(
          (c) => !state.approved.some((p) => p.sha256 === c.approvedHash),
        )
      )
        throw new Error();
      setCheck(
        `PASS for recorded checks · ${state.approved.length} approved payload(s), ${calls.length} observed AI request(s), ${ledger.filter((e) => e.blocked).length} blocked attempt(s). This checks detected values and this app’s fetch traffic; it cannot prove anonymity or observe all browser traffic.`,
      );
    } catch {
      setCheck(
        'FAIL · a leak, payload mismatch, or unapproved request was found. Do not send this document.',
      );
    }
  }
  const stats = (
    <div className="ledgerStats">
      <section className="card stat tint-eucalyptus">
        <div className="statTop">
          <span className="iconChip eucalyptus">
            <Fingerprint size={16} />
          </span>
          <span className="eyebrow">Identifiers replaced</span>
        </div>
        <p className="statValue num">
          {Object.keys(doc.map.byPlaceholder).length}
        </p>
        <p className="small">
          {state.detections.filter((d) => d.source === 'pattern').length}{' '}
          pattern ·{' '}
          {state.detections.filter((d) => d.source === 'local_ai').length} local
          AI · {state.detections.filter((d) => d.source === 'user').length}{' '}
          manual
        </p>
      </section>
      <section className="card stat tint-lavender">
        <div className="statTop">
          <span className="iconChip lavender">
            <Cloud size={16} />
          </span>
          <span className="eyebrow">Observed AI requests</span>
        </div>
        <p className="statValue num">{calls.length}</p>
        <p className="small">
          {ledger.filter((e) => e.blocked).length} blocked attempt(s) ·
          diagnostics excluded
        </p>
      </section>
      <section className="card stat tint-peach">
        <div className="statTop">
          <span className="iconChip peach">
            <Send size={16} />
          </span>
          <span className="eyebrow">Approved payloads</span>
        </div>
        <p className="statValue num">{state.approved.length}</p>
        <p className="small">
          {state.approved.length
            ? `Latest ${state.approved.at(-1)!.text.length.toLocaleString()} characters`
            : 'Flight Check is the approval gate'}
        </p>
      </section>
    </div>
  );
  const content = (
    <section className="card panel receipt" aria-labelledby="receipt-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">Session receipt · in memory only</p>
          <h2 id="receipt-title">A record of what crossed the boundary.</h2>
          <p className="small">
            Actual approvals, inference sources, and observed requests. Nothing
            here is a privacy score.
          </p>
        </div>
        <span className="iconChip lavender">
          <FileCheck2 size={18} />
        </span>
      </div>
      <nav className="tabs" aria-label="Privacy views">
        {[
          'Overview',
          'Timeline',
          'Exact payload',
          'Restored locally',
          'Self-check',
        ].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      <div className="tabPanel" key={tab}>
        {tab === 'Overview' && (
          <>
            <ol
              className="privacyRoute"
              aria-label="This session's privacy path"
            >
              <li className="tint-eucalyptus">
                <span className="iconChip eucalyptus">
                  <LockKeyhole size={15} />
                </span>
                <strong>Kept on this device</strong>
                <span>
                  {state.raw
                    ? 'Original text and identifier map stay in this tab.'
                    : 'No document added to this session.'}
                </span>
              </li>
              <li className="tint-peach">
                <span className="iconChip peach">
                  <ScanLine size={15} />
                </span>
                <strong>Reviewed by you</strong>
                <span>
                  {state.approved.length
                    ? `${state.approved.length} text version(s) explicitly approved.`
                    : 'No approved text yet. Flight Check is the approval gate.'}
                </span>
              </li>
              <li className="tint-lavender">
                <span className="iconChip lavender">
                  <Cloud size={15} />
                </span>
                <strong>Observed departure</strong>
                <span>
                  {calls.length
                    ? `${calls.length} AI request(s) recorded. Inspect their source and approval in Timeline.`
                    : 'No AI network request recorded in this session.'}
                </span>
              </li>
            </ol>
            <div className="compare">
              <section>
                <h3>
                  <LockKeyhole size={13} /> Original · this device
                </h3>
                <pre tabIndex={0} className="wrap" aria-label="Original text">
                  {state.raw || 'No document added.'}
                </pre>
              </section>
              <section>
                <h3>
                  <Cloud size={13} /> Redacted · reviewable
                </h3>
                <pre tabIndex={0} className="wrap" aria-label="Redacted text">
                  {doc.text ? (
                    <DocumentText
                      text={doc.text}
                      placeholders={doc.map.byPlaceholder}
                    />
                  ) : (
                    'No outbound text yet.'
                  )}
                </pre>
              </section>
            </div>
          </>
        )}
        {tab === 'Timeline' && (
          <>
            <p className="small mono break">
              Remote Config: {remoteStatus} · prompt {settings.prompt_version} ·
              model {settings.cloud_model_name} · cloud kill switch{' '}
              {String(settings.kill_switch_cloud)}
            </p>
            <div className="timelineGrid">
              <section>
                <h3>Document operations</h3>
                {workflow.length ? (
                  <ol className="timeline">
                    {workflow.map((e) => (
                      <li key={e.id}>
                        <time>{new Date(e.ts).toLocaleTimeString()}</time>
                        <strong>{e.stage}</strong>
                        <p>{e.detail}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="small">No document operations recorded yet.</p>
                )}
              </section>
              <section>
                <h3>Inference executions</h3>
                <p className="small">
                  Synthetic diagnostics are labeled separately and excluded from
                  document request counts and the document self-check.
                  Self-check uses the identifier selections at each approval,
                  not later edits.
                </p>
                {audit.length === 0 ? (
                  <p className="small">
                    No inference attempted. Pattern detection runs locally
                    without an AI model.
                  </p>
                ) : (
                  <ol className="timeline">
                    {audit.map((e) => (
                      <li key={e.id} className={e.ok ? 'ok' : 'failed'}>
                        <time>
                          {new Date(e.ts).toLocaleTimeString()} ·{' '}
                          {e.scope === 'diagnostic'
                            ? 'Synthetic diagnostic'
                            : 'Document workspace'}
                        </time>
                        <div className="timelineHead">
                          <strong>{e.stage.replaceAll('_', ' ')}</strong>
                          <SourceBadge source={e.actualSource} />
                        </div>
                        <p className="mono">
                          {e.requestedMode} · {Math.round(e.durationMs)} ms ·{' '}
                          {e.inputChars} input characters ·{' '}
                          {e.ok ? 'Succeeded' : e.errorKind}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
            <details>
              <summary>Observed network destinations ({ledger.length})</summary>
              <ul className="networkList">
                {ledger.map((e, i) => (
                  <li key={i}>
                    <span className="mono break">
                      {e.method} {e.host}
                      {e.path}
                    </span>
                    <span
                      className={`pill ${e.blocked ? 'danger' : e.aiEndpoint ? 'lavender' : ''}`}
                    >
                      {e.blocked
                        ? 'Blocked'
                        : e.aiEndpoint
                          ? `AI endpoint · ${e.scope === 'diagnostic' ? 'synthetic diagnostic' : 'document'}`
                          : 'Application metadata / asset'}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          </>
        )}
        {tab === 'Exact payload' && (
          <>
            {state.approved.length === 0 ? (
              <p className="small">
                No text has been approved. The right-hand Flight Check pane
                shows what would be sent.
              </p>
            ) : (
              state.approved.map((p, i) => (
                <section className="payload" key={`${p.createdAt}:${i}`}>
                  <div className="payloadHead">
                    <div>
                      <h3>Approved document text {i + 1}</h3>
                      <p className="small">
                        {new Date(p.createdAt).toLocaleString()} ·{' '}
                        {p.text.length} characters
                      </p>
                    </div>
                    <button
                      className="secondary"
                      onClick={() =>
                        void navigator.clipboard.writeText(p.text).then(
                          () => setCopyStatus('Copied approved text.'),
                          () =>
                            setCopyStatus(
                              'Clipboard unavailable. Select and copy the text.',
                            ),
                        )
                      }
                    >
                      <Copy size={15} />
                      Copy payload
                    </button>
                  </div>
                  <p className="mono break hash">SHA-256 {p.sha256}</p>
                  <pre
                    tabIndex={0}
                    className="wrap"
                    aria-label={`Approved document text ${i + 1}`}
                  >
                    <DocumentText
                      text={p.text}
                      placeholders={doc.map.byPlaceholder}
                    />
                  </pre>
                </section>
              ))
            )}
            <p className="small">
              The SDK request also includes static instructions, model settings
              and service authentication. This hash identifies the approved
              document text, not the complete HTTP body.
            </p>
            <p role="status" className="small">
              {copyStatus}
            </p>
          </>
        )}
        {tab === 'Restored locally' && (
          <>
            <p className="small">
              The map stays in memory. Masked values below are never part of an
              AI request.
            </p>
            {Object.keys(doc.map.byPlaceholder).length ? (
              <div className="tableWrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Placeholder</th>
                      <th scope="col">Masked local value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(doc.map.byPlaceholder).map(
                      ([key, value]) => (
                        <tr key={key}>
                          <td>
                            <span className="placeholder">{key}</span>
                          </td>
                          <td className="mono">
                            {value.replace(/\S/g, (c, index) =>
                              index === 0 ? c : '•',
                            )}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="small">No identity map in this session.</p>
            )}
            <p className="small">
              Known placeholders are restored for display and the draft letter.
              Clear session removes the map.
            </p>
          </>
        )}
        {tab === 'Self-check' && (
          <div className="selfCheck">
            <span className="iconChip eucalyptus">
              <ShieldCheck size={20} />
            </span>
            <h3>Check the recorded boundary</h3>
            <p>
              Scan approved payloads for enabled detections, verify their
              hashes, and match observed AI requests to an approval.
            </p>
            <button className="primary" onClick={() => void selfCheck()}>
              Run self-check
            </button>
            <p
              role="status"
              className={
                check.startsWith('FAIL')
                  ? 'error'
                  : check.startsWith('PASS')
                    ? 'notice success'
                    : 'notice'
              }
            >
              {check || 'Not run in this session.'}
            </p>
            <p className="small">
              No test can guarantee that automated detection found every
              identifier. Network observation is limited to fetch requests in
              this application.
            </p>
          </div>
        )}
      </div>
    </section>
  );
  return embedded ? (
    <section className="ledger">
      <header className="pageHeader">
        <div>
          <p className="eyebrow">Privacy · session evidence</p>
          <h1>Privacy Ledger.</h1>
          <p>Proof of Privacy — inspect what happened in this tab.</p>
        </div>
      </header>
      {stats}
      <Pipeline phase={phase} error={error} showLedgerLink={false} />
      {content}
    </section>
  ) : (
    <Modal title="Proof of Privacy" onClose={onClose} wide>
      {content}
    </Modal>
  );
}

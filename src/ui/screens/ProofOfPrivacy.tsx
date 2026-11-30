import { useState } from 'react';
import {
  ShieldCheck,
  Copy,
  LockKeyhole,
  Cloud,
  ScanLine,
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
export function ProofOfPrivacy({
  onClose = () => {},
  embedded = false,
}: {
  onClose?: () => void;
  embedded?: boolean;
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
  const content = (
    <>
      <div className="receiptIntro">
        <div>
          <p className="eyebrow">Session receipt / In memory only</p>
          <h3>A record of what crossed the boundary.</h3>
          <p className="small">
            Actual approvals, inference sources, and observed requests. Nothing
            here is a privacy score.
          </p>
        </div>
        <FileCheck2 size={42} strokeWidth={1} />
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
      {tab === 'Overview' && (
        <>
          <div className="privacyNumbers">
            <div>
              <strong>{Object.keys(doc.map.byPlaceholder).length}</strong>
              <span>identifiers replaced</span>
            </div>
            <div>
              <strong>{calls.length}</strong>
              <span>observed AI requests</span>
            </div>
            <div>
              <strong>{state.approved.length}</strong>
              <span>approved payloads</span>
            </div>
          </div>
          <ol className="privacyRoute" aria-label="This session's privacy path">
            <li>
              <LockKeyhole size={18} />
              <strong>01 · Kept on this device</strong>
              <span>
                {state.raw
                  ? 'Original text and identifier map stay in this tab.'
                  : 'No document added to this session.'}
              </span>
            </li>
            <li>
              <ScanLine size={18} />
              <strong>02 · Reviewed by you</strong>
              <span>
                {state.approved.length
                  ? `${state.approved.length} text version(s) explicitly approved.`
                  : 'No approved text yet. Flight Check is the approval gate.'}
              </span>
            </li>
            <li>
              <Cloud size={18} />
              <strong>03 · Observed departure</strong>
              <span>
                {calls.length
                  ? `${calls.length} AI request(s) recorded. Inspect their source and approval below.`
                  : 'No AI network request recorded in this session.'}
              </span>
            </li>
          </ol>
          <div className="compare">
            <section>
              <h3>Original · this device</h3>
              <pre tabIndex={0} className="wrap">
                {state.raw || 'No document added.'}
              </pre>
            </section>
            <section>
              <h3>Redacted · reviewable</h3>
              <pre tabIndex={0} className="wrap">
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
          <p className="small">
            Detection sources:{' '}
            {state.detections.filter((d) => d.source === 'pattern').length}{' '}
            pattern,{' '}
            {state.detections.filter((d) => d.source === 'local_ai').length}{' '}
            local AI,{' '}
            {state.detections.filter((d) => d.source === 'user').length} manual.
          </p>
        </>
      )}
      {tab === 'Timeline' && (
        <>
          <p className="small">
            Remote Config: {remoteStatus} · prompt {settings.prompt_version} ·
            model {settings.cloud_model_name} · cloud kill switch{' '}
            {String(settings.kill_switch_cloud)}
          </p>
          <h2>Document operations</h2>
          {workflow.length ? (
            workflow.map((e) => (
              <article className="auditRow" key={e.id}>
                <time>{new Date(e.ts).toLocaleTimeString()}</time>
                <h3>{e.stage}</h3>
                <p>{e.detail}</p>
              </article>
            ))
          ) : (
            <p>No document operations recorded yet.</p>
          )}
          <h2>Inference executions</h2>
          <p className="small">
            Synthetic diagnostics are labeled separately and excluded from
            document request counts and the document self-check. Self-check uses
            the identifier selections at each approval, not later edits.
          </p>
          {audit.length === 0 ? (
            <p>
              No inference attempted. Pattern detection runs locally without an
              AI model.
            </p>
          ) : (
            audit.map((e) => (
              <article className="auditRow" key={e.id}>
                <p>
                  {new Date(e.ts).toLocaleTimeString()} ·{' '}
                  {e.scope === 'diagnostic'
                    ? 'Synthetic diagnostic'
                    : 'Document workspace'}
                </p>
                <strong>{e.stage.replaceAll('_', ' ')}</strong>
                <SourceBadge source={e.actualSource} />
                <p>
                  {e.requestedMode} · {Math.round(e.durationMs)} ms ·{' '}
                  {e.inputChars} input characters ·{' '}
                  {e.ok ? 'Succeeded' : e.errorKind}
                </p>
              </article>
            ))
          )}
          <details>
            <summary>Observed network destinations</summary>
            {ledger.map((e, i) => (
              <p className="small break" key={i}>
                {e.method} {e.host}
                {e.path} ·{' '}
                {e.blocked
                  ? 'Blocked'
                  : e.aiEndpoint
                    ? `AI endpoint · ${e.scope === 'diagnostic' ? 'synthetic diagnostic' : 'document'}`
                    : 'Application metadata / asset'}
              </p>
            ))}
          </details>
        </>
      )}
      {tab === 'Exact payload' && (
        <>
          {state.approved.length === 0 ? (
            <p>
              No text has been approved. The right-hand Flight Check pane shows
              what would be sent.
            </p>
          ) : (
            state.approved.map((p, i) => (
              <section className="payload" key={`${p.createdAt}:${i}`}>
                <h3>Approved document text {i + 1}</h3>
                <p className="small">
                  {new Date(p.createdAt).toLocaleString()} · {p.text.length}{' '}
                  characters
                </p>
                <p className="mono break">SHA-256 {p.sha256}</p>
                <pre tabIndex={0} className="wrap">
                  <DocumentText
                    text={p.text}
                    placeholders={doc.map.byPlaceholder}
                  />
                </pre>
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
                  <Copy size={16} />
                  Copy payload
                </button>
              </section>
            ))
          )}
          <p className="small">
            The SDK request also includes static instructions, model settings
            and service authentication. This hash identifies the approved
            document text, not the complete HTTP body.
          </p>
          <p role="status">{copyStatus}</p>
        </>
      )}
      {tab === 'Restored locally' && (
        <>
          <p>
            The map stays in memory. Masked values below are never part of an AI
            request.
          </p>
          {Object.entries(doc.map.byPlaceholder).map(([key, value]) => (
            <p key={key}>
              <code>{key}</code>{' '}
              <span className="mono">
                {value.replace(/\S/g, (c, index) => (index === 0 ? c : '•'))}
              </span>
            </p>
          ))}
          <p className="small">
            Known placeholders are restored for display and the draft letter.
            Clear session removes the map.
          </p>
        </>
      )}
      {tab === 'Self-check' && (
        <>
          <ShieldCheck size={32} />
          <h3>Check the recorded boundary</h3>
          <p>
            Scan approved payloads for enabled detections, verify their hashes,
            and match observed AI requests to an approval.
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
            identifier. Network observation is limited to fetch requests in this
            application.
          </p>
        </>
      )}
    </>
  );
  return embedded ? (
    <section>
      <div className="pageIntro">
        <div>
          <p className="eyebrow">Privacy / Session evidence</p>
          <h1>Privacy Ledger.</h1>
        </div>
        <p>Proof of Privacy — inspect what happened in this tab.</p>
      </div>
      {content}
    </section>
  ) : (
    <Modal title="Proof of Privacy" onClose={onClose} wide>
      {content}
    </Modal>
  );
}

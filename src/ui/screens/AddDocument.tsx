import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  LockKeyhole,
  ShieldCheck,
  ScanLine,
  ArrowRight,
  Plus,
  Stethoscope,
  Receipt,
  Home,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { MAX_DOCUMENT_CHARS, MAX_FILE_BYTES } from '../../config/app';
import { SystemCheck } from './SystemCheck';
import { clearAudit, recordWorkflow } from '../../privacy/audit';
import styles from './Desk.module.css';
const samples = [
  {
    id: 'insurance-denial',
    title: 'Insurance denial',
    detail: '$1,240 denied · prior authorization',
    icon: Stethoscope,
    tone: 'lavender',
  },
  {
    id: 'medical-bill',
    title: 'Medical bill',
    detail: 'Duplicate-looking charges',
    icon: Receipt,
    tone: 'peach',
  },
  {
    id: 'rental-notice',
    title: 'Rental notice',
    detail: 'Unexplained fees & a stated date',
    icon: Home,
    tone: 'eucalyptus',
  },
];
export function AddDocument({
  onScan,
  busy,
}: {
  onScan: () => void;
  busy: boolean;
}) {
  const { state, dispatch } = useStore();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const setText = (raw: string, synthetic = false) => {
    if (!mounted.current) return false;
    if (raw !== state.raw) clearAudit();
    dispatch({
      type: 'patch',
      patch: { raw, synthetic },
      session: state.session,
    });
    if (raw)
      recordWorkflow(
        'Local document text',
        `${raw.length} characters loaded or edited in this browser. ${synthetic ? 'Fictional sample.' : 'User-provided text.'} No cloud extraction.`,
      );
    return true;
  };
  async function sample(id: string) {
    setError('');
    setLoading(true);
    try {
      const r = await fetch(`/samples/${id}.txt`, {
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error();
      if (!setText(await r.text(), true)) return;
      dispatch({
        type: 'patch',
        session: state.session,
        patch: {
          kind:
            id === 'rental-notice' ? 'rental_notice' : 'us_healthcare_billing',
        },
      });
    } catch {
      setError('The sample could not be loaded. You can paste text instead.');
    } finally {
      setLoading(false);
    }
  }
  async function read(file?: File) {
    if (!file || busy || loading) return;
    setError('');
    setLoading(true);
    try {
      if (file.size > MAX_FILE_BYTES)
        throw new Error('Choose a file smaller than 10 MB.');
      let text: string;
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf'))
        text = await (await import('../../ingest/readPdf')).readPdf(file);
      else if (file.type === 'text/plain' || file.name.endsWith('.txt'))
        text = await file.text();
      else
        throw new Error(
          'Choose a text PDF or TXT file. Image transcription is not available in this build.',
        );
      if (text.length > MAX_DOCUMENT_CHARS)
        throw new Error(
          'This document exceeds 20,000 characters. Paste the relevant pages instead.',
        );
      setText(text);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'File could not be read.');
    } finally {
      setLoading(false);
    }
  }
  const usage = Math.min(100, (state.raw.length / MAX_DOCUMENT_CHARS) * 100);
  return (
    <>
      <header className="pageHeader">
        <div>
          <p className="eyebrow">Step 1 · Private intake</p>
          <h1>New document.</h1>
          <p>
            A bill, a denial, a notice. Find your next step without handing over
            your original. You review what leaves this workspace.
          </p>
        </div>
        <ul className={styles.promises} aria-label="Privacy promises">
          <li>
            <LockKeyhole size={14} /> Original stays here
          </li>
          <li>
            <ScanLine size={14} /> Review before sending
          </li>
          <li>
            <ShieldCheck size={14} /> Inspect the proof
          </li>
        </ul>
      </header>
      <div className={styles.intake}>
        <section className={`card panel ${styles.editor}`}>
          <div className={styles.editorHead}>
            <label htmlFor="document-text">Paste your document text</label>
            <span className="pill eucalyptus">
              <LockKeyhole size={12} /> Local to this tab
            </span>
          </div>
          <textarea
            id="document-text"
            disabled={busy || loading}
            className={styles.textarea}
            value={state.raw}
            maxLength={MAX_DOCUMENT_CHARS}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a medical bill, insurance denial, or rental notice…"
          />
          <div className={styles.inputMeta}>
            <span className={styles.usage} aria-hidden="true">
              <i style={{ width: `${usage}%` }} />
            </span>
            <span>{state.raw.length.toLocaleString()} / 20,000 characters</span>
            <span>Original · not sent</span>
          </div>
          <div
            className={`${styles.upload} ${dragging ? styles.dragging : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void read(e.dataTransfer.files[0]);
            }}
          >
            <span className="iconChip lavender">
              <Upload size={17} />
            </span>
            <div>
              <p>
                <button
                  className="textButton"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy || loading}
                >
                  Choose a file
                </button>{' '}
                or drop it here
              </p>
              <p className="small">Text PDF or TXT · up to 10 MB · 20 pages</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              hidden
              accept=".pdf,.txt"
              onChange={(e) => {
                void read(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
          <div className="fieldRow">
            <label>
              Jurisdiction
              <select
                disabled={busy || loading}
                value={state.jurisdiction}
                onChange={(e) =>
                  dispatch({
                    type: 'patch',
                    patch: { jurisdiction: e.target.value },
                  })
                }
              >
                <option>United States</option>
                <option>Other / not specified</option>
              </select>
            </label>
            <label>
              Document type
              <select
                disabled={busy || loading}
                value={state.kind}
                onChange={(e) =>
                  dispatch({ type: 'patch', patch: { kind: e.target.value } })
                }
              >
                <option value="us_healthcare_billing">
                  Medical bill / insurance denial
                </option>
                <option value="rental_notice">Rental or lease notice</option>
                <option value="unsupported">Something else</option>
              </select>
            </label>
          </div>
          {state.kind === 'unsupported' && (
            <p className="warning">
              This desk supports billing paperwork and rental notices. Lab
              reports and medical records are not supported. Choose a supported
              workflow only if it fits your document.
            </p>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className={styles.startRow}>
            <p className="small">
              No account. No saved documents. Clear the tab to start fresh.
            </p>
            <button
              className="primary"
              disabled={
                busy ||
                loading ||
                !state.raw.trim() ||
                state.kind === 'unsupported'
              }
              onClick={onScan}
            >
              {busy || loading ? <span className="spinner" /> : null}
              {busy
                ? 'Reviewing privately…'
                : loading
                  ? 'Reading locally…'
                  : 'Start privacy review'}
              {!busy && !loading && <ArrowRight size={16} />}
            </button>
          </div>
        </section>
        <aside className={styles.intakeSide}>
          <section className="card">
            <div className="cardHead">
              <div>
                <p className="eyebrow">Sample collection</p>
                <h2>Try a fictional document</h2>
              </div>
            </div>
            <div className={styles.sampleList}>
              {samples.map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    data-sample={s.id}
                    className={styles.sample}
                    onClick={() => void sample(s.id)}
                    disabled={busy || loading}
                  >
                    <span className={`iconChip ${s.tone}`}>
                      <Icon size={16} />
                    </span>
                    <span className={styles.sampleText}>
                      <strong>{s.title}</strong> <small>{s.detail}</small>
                    </span>
                    <Plus className={styles.sampleMark} size={16} />
                  </button>
                );
              })}
            </div>
            <p className="small">All names and details are synthetic.</p>
          </section>
          <SystemCheck />
        </aside>
      </div>
    </>
  );
}

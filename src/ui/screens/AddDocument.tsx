import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Upload,
  LockKeyhole,
  ShieldCheck,
  ScanLine,
  ArrowUpRight,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { MAX_DOCUMENT_CHARS, MAX_FILE_BYTES } from '../../config/app';
import { SystemCheck } from './SystemCheck';
import { clearAudit, recordWorkflow } from '../../privacy/audit';
import styles from './Desk.module.css';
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
  return (
    <>
      <section className={styles.intro}>
        <div>
          <p className="eyebrow">01 / Private intake</p>
          <h1>New document.</h1>
        </div>
        <div>
          <p className={styles.lead}>
            A bill, a denial, a notice. Find your next step without handing over
            your original document. You review what leaves this workspace.
          </p>
          <div className={styles.promises}>
            <span>
              <LockKeyhole size={16} /> Original stays here
            </span>
            <span>
              <ScanLine size={16} /> Review before sending
            </span>
            <span>
              <ShieldCheck size={16} /> Inspect the proof
            </span>
          </div>
        </div>
      </section>
      <div className={styles.desk}>
        <section className={styles.input}>
          <div className="sectionHeading">
            <div>
              <p className="eyebrow">Document workspace</p>
              <h2>Your document starts here.</h2>
            </div>
            <FileText className="quietIcon" size={28} />
          </div>
          <div className={styles.inputBody}>
            <div className={styles.textLabel}>
              <label htmlFor="document-text">Paste your document text</label>
              <span>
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
              <span>
                {state.raw.length.toLocaleString()} / 20,000 characters
              </span>
              <span>Original / not sent</span>
            </div>
            <div
              className={styles.upload}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void read(e.dataTransfer.files[0]);
              }}
            >
              <Upload size={19} />
              <div>
                <button
                  className="textButton"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy || loading}
                >
                  Choose a file
                </button>
                <span> or drop it here</span>
                <p className="small">
                  Text PDF or TXT · up to 10 MB · 20 pages
                </p>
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
                reports and medical records are not supported. Choose a
                supported workflow only if it fits your document.
              </p>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className={styles.startRow}>
              <p className="small">
                No account. No saved documents.
                <br />
                Clear the tab to start fresh.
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
                {busy
                  ? 'Reviewing privately…'
                  : loading
                    ? 'Reading locally…'
                    : 'Start privacy review'}
                {!busy && !loading && <ArrowUpRight size={16} />}
              </button>
            </div>
          </div>
        </section>
        <aside>
          <section className={styles.samples}>
            <p className="eyebrow">The sample collection</p>
            <h3>Try a fictional document</h3>
            <p className="small">
              Explore the complete workflow with fictional paperwork.
            </p>
            {[
              [
                'insurance-denial',
                'Insurance denial',
                '$1,240 denied · prior authorization',
              ],
              ['medical-bill', 'Medical bill', 'Duplicate-looking charges'],
              [
                'rental-notice',
                'Rental notice',
                'Unexplained fees & a stated date',
              ],
            ].map(([id, title, detail]) => (
              <button
                key={id}
                data-sample={id}
                className={styles.sample}
                onClick={() => void sample(id!)}
                disabled={busy || loading}
              >
                <FileText size={19} />
                <span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
                <span className={styles.sampleMark}>+</span>
              </button>
            ))}
            <p className="small">All names and details are synthetic.</p>
          </section>
          <SystemCheck />
        </aside>
      </div>
    </>
  );
}

import { useMemo, useRef, useState } from 'react';
import {
  LockKeyhole,
  Cloud,
  Scissors,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { redact } from '../../privacy/redact';
import { detection } from '../../privacy/patterns';
import { mergeDetections, selectedSpans } from '../../privacy/merge';
import { Modal } from '../components/Modal';
import { DocumentText } from '../components/DocumentText';
import styles from './Desk.module.css';
export function FlightCheck({
  onApprove,
  busy,
}: {
  onApprove: (localOnly: boolean) => void;
  busy: boolean;
}) {
  const { state, dispatch } = useStore();
  const [reviewed, setReviewed] = useState(false);
  const [exposed, setExposed] = useState(false);
  const [notice, setNotice] = useState(false);
  const [manual, setManual] = useState('');
  const [message, setMessage] = useState('');
  const rawRef = useRef<HTMLPreElement>(null);
  const doc = useMemo(
    () => redact(state.raw, state.detections),
    [state.raw, state.detections],
  );
  const disabled = state.detections.filter((d) => !d.enabled).length;
  function changed(detections: typeof state.detections) {
    if (busy) return;
    setReviewed(false);
    setExposed(false);
    dispatch({ type: 'patch', patch: { detections } });
  }
  function add(value: string) {
    if (busy) return;
    if (
      value.trim().length < 2 ||
      !state.raw.toLowerCase().includes(value.trim().toLowerCase())
    ) {
      setMessage(
        'Enter or select at least two characters that appear in the original.',
      );
      return;
    }
    changed(
      mergeDetections([
        ...state.detections,
        detection(state.raw, value.trim(), 'OTHER', 'user'),
      ]),
    );
    setManual('');
    setMessage('Redaction added to every matching occurrence.');
  }
  const spans = selectedSpans(state.detections);
  let cursor = 0;
  const fragments = spans.map((s) => {
    const before = state.raw.slice(cursor, s.start);
    cursor = s.end;
    return (
      <span key={`${s.start}:${s.end}`}>
        {before}
        <mark title={s.detection.placeholder}>
          {state.raw.slice(s.start, s.end)}
        </mark>
      </span>
    );
  });
  return (
    <section>
      <div className="pageIntro">
        <div>
          <p className="eyebrow">02 / Review the departure</p>
          <h1>
            Flight Check<span className="titleDot">.</span>
          </h1>
        </div>
        <p>
          Your original stays here. Only the text in the outbound preview can
          leave, and only after your approval. Read it carefully.
        </p>
      </div>
      {state.patternOnly && (
        <div className="warning" role="status">
          <strong>Pattern-only review.</strong> Local AI has not scanned this
          document. Names and organizations in prose may be missed. Add those
          redactions yourself.
        </div>
      )}
      {state.incomplete && (
        <p className="warning">
          Local AI could not scan every passage. Review all text carefully.
        </p>
      )}
      <div className={styles.boundary} aria-label="Privacy boundary">
        <span>
          <LockKeyhole size={14} /> On this device
        </span>
        <strong>
          {reviewed
            ? 'Reviewed · ready for your decision'
            : 'Awaiting your review'}{' '}
          <ArrowRight size={14} />
        </strong>
        <span>
          <Cloud size={14} /> Cloud only after approval
        </span>
      </div>
      <div className={styles.reviewPanes}>
        <section className={styles.paperPane}>
          <div className={styles.paneHead}>
            <LockKeyhole size={18} />
            <div>
              <h2>Your original</h2>
              <span>Stays on this device</span>
            </div>
          </div>
          <pre
            tabIndex={0}
            aria-label="Original document"
            ref={rawRef}
            className={styles.document}
          >
            {fragments}
            {state.raw.slice(cursor)}
          </pre>
          <div className={styles.paneFoot}>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => {
                const selected = window.getSelection();
                if (
                  selected &&
                  rawRef.current?.contains(selected.anchorNode) &&
                  rawRef.current.contains(selected.focusNode)
                )
                  add(selected.toString());
                else
                  setMessage(
                    'Select text inside your original first, or use the field below.',
                  );
              }}
            >
              <Scissors size={16} />
              Redact selection
            </button>
          </div>
        </section>
        <section className={`${styles.paperPane} ${styles.outbound}`}>
          <div className={styles.paneHead}>
            <Cloud size={18} />
            <div>
              <h2>What AI will receive</h2>
              <span>
                Exact document text · {doc.text.length.toLocaleString()}{' '}
                characters
              </span>
            </div>
          </div>
          <pre
            tabIndex={0}
            aria-label="Approved document preview"
            data-testid="outbound"
            className={styles.document}
          >
            <DocumentText
              text={doc.text}
              placeholders={doc.map.byPlaceholder}
            />
          </pre>
          <div className={styles.paneFoot}>
            <p>
              Static analysis instructions accompany this text. Your identity
              map does not.
            </p>
          </div>
        </section>
      </div>
      <section className={styles.detectionSection}>
        <div className="sectionHeading">
          <h2>
            {Object.keys(doc.map.byPlaceholder).length} identifiers replaced
          </h2>
          <span className="small">Uncheck only what you intend to share</span>
        </div>
        {state.detections.length === 0 && (
          <p>
            No patterns found. This does not mean the document contains no
            identifying details.
          </p>
        )}
        <div className={styles.detectionGrid}>
          {state.detections.map((d) => (
            <label className={styles.detection} key={d.id}>
              <input
                type="checkbox"
                disabled={busy}
                aria-label={`Redact ${d.placeholder}`}
                checked={d.enabled}
                onChange={() =>
                  changed(
                    state.detections.map((x) =>
                      x.id === d.id ? { ...x, enabled: !x.enabled } : x,
                    ),
                  )
                }
              />
              <span>
                <strong>{d.value}</strong>
                <small>
                  {d.placeholder} ·{' '}
                  {d.source === 'local_ai'
                    ? 'Local AI'
                    : d.source === 'user'
                      ? 'You'
                      : 'Pattern'}{' '}
                  · {d.occurrences.length} match
                  {d.occurrences.length === 1 ? '' : 'es'}
                </small>
              </span>
            </label>
          ))}
        </div>
        <div className={styles.manual}>
          <label htmlFor="manual-redaction">
            Missed something? Redact an exact phrase
          </label>
          <div>
            <input
              id="manual-redaction"
              disabled={busy}
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="A name, clinic, employer, or other detail"
            />
            <button
              className="secondary"
              disabled={busy || !manual.trim()}
              onClick={() => add(manual)}
            >
              Add redaction
            </button>
          </div>
        </div>
        <p aria-live="polite" className="small">
          {message}
        </p>
      </section>
      <section className={styles.approval}>
        <div>
          <ShieldCheck size={26} />
          <h2>You control the departure.</h2>
          <p>
            Automatic detection can miss things. Removing identifiers does not
            guarantee anonymity; context can still identify someone.
          </p>
          <label className="check">
            <input
              type="checkbox"
              disabled={busy}
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
            />
            I reviewed the text that will be sent
          </label>
          {disabled > 0 && (
            <label className="check warning">
              <input
                type="checkbox"
                disabled={busy}
                checked={exposed}
                onChange={(e) => setExposed(e.target.checked)}
              />
              I understand I am sending {disabled} detected identifier
              {disabled === 1 ? '' : 's'} unredacted
            </label>
          )}
        </div>
        <div className={styles.approvalButtons}>
          <button
            className="primary"
            disabled={!reviewed || (disabled > 0 && !exposed) || busy}
            onClick={() => setNotice(true)}
          >
            Approve & send
          </button>
          <button
            className="secondary"
            disabled={!reviewed || busy}
            onClick={() => onApprove(true)}
          >
            Keep everything on this device
          </button>
        </div>
      </section>
      {notice && (
        <Modal
          title="Approve this cloud request"
          onClose={() => setNotice(false)}
        >
          <p>
            The reviewed text will be processed by Google’s Gemini API through
            Firebase AI Logic. Your original document and identifier map stay in
            this tab.
          </p>
          <p>
            Context and any details you left visible will be sent. You can
            return to Flight Check before proceeding.
          </p>
          <div className="buttonRow">
            <button className="secondary" onClick={() => setNotice(false)}>
              Return to review
            </button>
            <button
              className="primary"
              onClick={() => {
                setNotice(false);
                onApprove(false);
              }}
            >
              Send approved text
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

import { useMemo, useRef, useState } from 'react';
import {
  LockKeyhole,
  Cloud,
  Scissors,
  ShieldCheck,
  ArrowRight,
  ArrowDown,
  Search,
  Plus,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { redact } from '../../privacy/redact';
import { detection } from '../../privacy/patterns';
import { mergeDetections, selectedSpans } from '../../privacy/merge';
import { DocumentText } from '../components/DocumentText';
import { recordWorkflow } from '../../privacy/audit';
import { categoryNames } from '../dashboard/metrics';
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
  const [manual, setManual] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sync, setSync] = useState(true);
  const rawRef = useRef<HTMLPreElement>(null);
  const outboundRef = useRef<HTMLPreElement>(null);
  const syncing = useRef(false);
  function syncScroll(from: HTMLPreElement, to: HTMLPreElement | null) {
    if (!sync || !to || syncing.current) return;
    syncing.current = true;
    to.scrollTop =
      (from.scrollTop / Math.max(1, from.scrollHeight - from.clientHeight)) *
      (to.scrollHeight - to.clientHeight);
    requestAnimationFrame(() => {
      syncing.current = false;
    });
  }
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
    recordWorkflow(
      'Redaction selection changed',
      `${detections.filter((d) => d.enabled).length} selected identifiers. Previous results invalidated; review is required again.`,
    );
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
  const visible = state.detections.filter(
    (d) =>
      (category === 'all' || d.type === category) &&
      `${d.value} ${d.placeholder}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const types = [...new Set(state.detections.map((d) => d.type))];
  return (
    <section className={styles.flight}>
      <header className="pageHeader">
        <div>
          <p className="eyebrow">Step 2 · Review the departure</p>
          <h1>
            Flight Check<span className="titleDot">.</span>
          </h1>
          <p>
            Your original stays here. Only the text in the outbound preview can
            leave, and only after your approval. Read it carefully.
          </p>
        </div>
      </header>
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
      <div
        className={`${styles.boundary} ${reviewed ? styles.boundaryReady : ''}`}
        role="group"
        aria-label="Privacy boundary"
      >
        <span className={styles.boundaryEnd}>
          <LockKeyhole size={14} /> On this device
        </span>
        <span className={styles.boundaryLine} aria-hidden="true" />
        <strong>
          {reviewed
            ? 'Reviewed · ready for your decision'
            : 'Awaiting your review'}{' '}
          <ArrowRight size={14} />
        </strong>
        <span className={styles.boundaryLine} aria-hidden="true" />
        <span className={`${styles.boundaryEnd} ${styles.boundaryCloud}`}>
          <Cloud size={14} /> Cloud only after approval
        </span>
      </div>
      <div className={styles.flightTools}>
        <button
          className="secondary"
          aria-label="Jump to review decision ↓"
          onClick={() =>
            document
              .getElementById('flight-approval')
              ?.scrollIntoView({ block: 'center' })
          }
        >
          Jump to review decision
          <ArrowDown size={15} />
        </button>
        <div className={styles.legend} aria-hidden="true">
          <span>
            <mark>Detected</mark> in your original
          </span>
          <span>
            <span className="placeholder">[PERSON_1]</span> sent instead
          </span>
        </div>
        <label className={`check ${styles.syncToggle}`}>
          <input
            type="checkbox"
            checked={sync}
            onChange={(e) => setSync(e.target.checked)}
          />
          Coordinate document scrolling
        </label>
      </div>
      <div className={styles.reviewPanes}>
        <section className={`${styles.paperPane} ${styles.originalPane}`}>
          <div className={styles.paneHead}>
            <span className="iconChip eucalyptus">
              <LockKeyhole size={15} />
            </span>
            <div>
              <h2>Your original</h2>
              <span>Stays on this device</span>
            </div>
          </div>
          <pre
            tabIndex={0}
            aria-label="Original document"
            ref={rawRef}
            onScroll={(e) => syncScroll(e.currentTarget, outboundRef.current)}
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
              <Scissors size={15} />
              Redact selection
            </button>
            <span className="small">Select text above, then redact it.</span>
          </div>
        </section>
        <section className={`${styles.paperPane} ${styles.outbound}`}>
          <div className={styles.paneHead}>
            <span className="iconChip lavender">
              <Cloud size={15} />
            </span>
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
            ref={outboundRef}
            onScroll={(e) => syncScroll(e.currentTarget, rawRef.current)}
            className={styles.document}
          >
            <DocumentText
              text={doc.text}
              placeholders={doc.map.byPlaceholder}
            />
          </pre>
          <div className={styles.paneFoot}>
            <span className="small">
              Static analysis instructions accompany this text. Your identity
              map does not.
            </span>
          </div>
        </section>
      </div>
      <div className={styles.flightLower}>
        <section className={`card ${styles.detectionSection}`}>
          <div className="cardHead">
            <div>
              <p className="eyebrow">Uncheck only what you intend to share</p>
              <h2>
                {Object.keys(doc.map.byPlaceholder).length} identifiers replaced
              </h2>
            </div>
            <span className="pill eucalyptus">
              {state.detections.length - disabled} of {state.detections.length}{' '}
              selected
            </span>
          </div>
          <div className={styles.filters}>
            <label className={styles.searchField}>
              <Search size={15} aria-hidden="true" />
              <span className="srOnly">Search identifiers</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search a detail or placeholder"
              />
            </label>
            <label className={styles.categoryField}>
              <span className="srOnly">Identifier category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="all">All categories</option>
                {types.map((type) => (
                  <option key={type} value={type}>
                    {categoryNames[type] ?? type}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {types.length > 1 && (
            <div className={styles.chips} aria-hidden="true">
              {['all', ...types].map((type) => (
                <button
                  key={type}
                  tabIndex={-1}
                  data-active={category === type}
                  onClick={() => setCategory(type)}
                >
                  {type === 'all' ? 'All' : (categoryNames[type] ?? type)}
                  <span>
                    {type === 'all'
                      ? state.detections.length
                      : state.detections.filter((d) => d.type === type).length}
                  </span>
                </button>
              ))}
            </div>
          )}
          {state.detections.length === 0 && (
            <p>
              No patterns found. This does not mean the document contains no
              identifying details.
            </p>
          )}
          <div className={styles.detectionGrid}>
            {visible.map((d) => (
              <label
                className={`${styles.detection} ${d.enabled ? '' : styles.detectionOff}`}
                key={d.id}
              >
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
                    <span className="mono">{d.placeholder}</span> ·{' '}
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
            {state.detections.length > 0 && visible.length === 0 && (
              <p className="small">No identifiers match this filter.</p>
            )}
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
                <Plus size={15} />
                Add redaction
              </button>
            </div>
          </div>
          <p aria-live="polite" className="small">
            {message}
          </p>
        </section>
        <section
          id="flight-approval"
          className={`card panel ${styles.approval}`}
          aria-labelledby="approval-title"
        >
          <span className="iconChip eucalyptus">
            <ShieldCheck size={18} />
          </span>
          <h2 id="approval-title">You control the departure.</h2>
          <p>
            Approve &amp; send starts analysis through Google’s Gemini API using
            Firebase AI Logic. Only the reviewed text, including any details you
            leave visible, is sent. Your original and identity map stay here.
          </p>
          <p className="small">
            Automatic detection can miss things. Removing identifiers does not
            guarantee anonymity; context can still identify someone.
          </p>
          <div className={styles.approvalChecks}>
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
              onClick={() => onApprove(false)}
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
      </div>
    </section>
  );
}

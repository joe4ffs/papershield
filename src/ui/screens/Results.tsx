import { useMemo, useState, type ReactNode } from 'react';
import {
  Copy,
  Download,
  Quote,
  LockKeyhole,
  CalendarClock,
  FileSearch,
  AlertCircle,
  HelpCircle,
  Coins,
  ArrowRight,
  PenLine,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { redact } from '../../privacy/redact';
import { rehydrate } from '../../privacy/rehydrate';
import { SourceBadge } from '../components/SourceBadge';
import { Modal } from '../components/Modal';
import { Ring, SplitMeter, BarList } from '../dashboard/Charts';
import styles from './Desk.module.css';
type View = 'intelligence' | 'actions' | 'letter';
const titles: Record<View, [string, string]> = {
  intelligence: ['Intelligence · Document brief', 'Your next move.'],
  actions: ['Intelligence · Next steps', 'Action Center.'],
  letter: ['Intelligence · Correspondence', 'Letter Studio.'],
};
export function Results({ view = 'intelligence' }: { view?: View }) {
  const { state, dispatch } = useStore();
  const outcome = state.outcome;
  const data = outcome?.data;
  const map = useMemo(
    () => redact(state.raw, state.detections).map,
    [state.raw, state.detections],
  );
  const restore = state.restoreLetter ?? true;
  const setRestore = (value: boolean) =>
    dispatch({
      type: 'patch',
      patch: { restoreLetter: value, letterReviewed: false },
    });
  const originalLetter = data?.letter
    ? `${data.letter.subject}\n\n${data.letter.body}`
    : '';
  const letter = state.letterDraft ?? originalLetter;
  const setLetter = (value: string) =>
    dispatch({
      type: 'patch',
      patch: { letterDraft: value, letterReviewed: false },
    });
  const reviewed = state.letterReviewed ?? false;
  const setReviewed = (value: boolean) =>
    dispatch({ type: 'patch', patch: { letterReviewed: value } });
  const [message, setMessage] = useState('');
  const [quote, setQuote] = useState<string>();
  const rendered = restore ? rehydrate(letter, map).text : letter;
  const validation = rehydrate(letter, map);
  const canCopy =
    reviewed &&
    validation.unresolved.length === 0 &&
    validation.fill.length === 0;
  const display = (text: string) => rehydrate(text, map).text;
  const amounts = (data?.findings ?? []).flatMap((f) => {
    if (!f.evidence?.verified) return [];
    const values = [
      ...new Set(f.value.match(/[$€£]\s?\d[\d,]*(?:\.\d{2})?/g) ?? []),
    ];
    return values
      .filter((value) => f.evidence!.quote.includes(value))
      .map((value) => ({ label: f.label, value, evidence: f.evidence }));
  });
  const completed = new Set(
    (state.completedActions ?? []).filter(
      (i) => i >= 0 && i < (data?.actionPlan.length ?? 0),
    ),
  );
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied to clipboard.');
    } catch {
      setMessage(
        'Clipboard unavailable. Select the text and copy it manually.',
      );
    }
  }
  function evidence(e?: { quote: string; verified?: boolean }) {
    return e?.verified ? (
      <button className="evidence" onClick={() => setQuote(e.quote)}>
        <Quote size={12} />
        From your document · view quote
      </button>
    ) : (
      <span className="suggested">
        Suggested · not verified against the document
      </span>
    );
  }
  if (!outcome) return null;
  const [eyebrow, title] = titles[view];

  const deadlinesCard = data && (
    <section className="card" aria-labelledby="deadlines-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">Stated in the document only</p>
          <h2 id="deadlines-title">Dates &amp; deadlines</h2>
        </div>
        <span className="iconChip peach">
          <CalendarClock size={16} />
        </span>
      </div>
      {data.deadlines.length ? (
        <ol className={styles.timeline}>
          {data.deadlines.map((d, i) => (
            <li
              key={i}
              className={d.established ? styles.established : undefined}
            >
              <h3>
                {d.established ? display(d.dateText ?? '') : 'Not confirmed'}
              </h3>
              <p>{display(d.description)}</p>
              {d.established && evidence(d.evidence)}
            </li>
          ))}
        </ol>
      ) : (
        <p className="small">
          No deadline established. Check your notice or ask the sender.
        </p>
      )}
      <p className="small">We never calculate a legal deadline.</p>
    </section>
  );
  const questionsCard = data && (
    <section className="card" aria-labelledby="questions-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">For the sender</p>
          <h2 id="questions-title">Questions to ask</h2>
        </div>
        <span className="iconChip lavender">
          <HelpCircle size={16} />
        </span>
      </div>
      {data.questionsToAsk.length === 0 ? (
        <p className="small">
          No questions were suggested. Ask the sender about any details you
          still do not understand.
        </p>
      ) : (
        <>
          <ul className={styles.questions}>
            {data.questionsToAsk.map((q, i) => (
              <li key={i}>{display(q)}</li>
            ))}
          </ul>
          <button
            className="secondary"
            onClick={() =>
              void copy(data.questionsToAsk.map(display).join('\n'))
            }
          >
            <Copy size={15} />
            Copy questions
          </button>
        </>
      )}
    </section>
  );

  let body: ReactNode = null;
  if (data && view === 'intelligence') {
    const items = [
      ...data.findings.map((f) => f.evidence),
      ...data.possibleIssues.map((p) => p.evidence),
      ...data.actionPlan.map((a) => a.evidence),
    ];
    const verified = items.filter((e) => e?.verified).length;
    const established = data.deadlines.filter((d) => d.established).length;
    body = (
      <>
        <section className={`card panel tint-lavender ${styles.summaryHero}`}>
          <div>
            <p className="eyebrow">Read this first · AI interpretation</p>
            <p className={styles.summaryText}>{display(data.summary)}</p>
          </div>
          <dl className={styles.kpis}>
            <div>
              <dt>Findings</dt>
              <dd className="num">{data.findings.length}</dd>
            </div>
            <div>
              <dt>Quotes verified</dt>
              <dd className="num">
                {verified}
                <small>/{items.length}</small>
              </dd>
            </div>
            <div>
              <dt>Dates stated</dt>
              <dd className="num">{established}</dd>
            </div>
            <div>
              <dt>To check</dt>
              <dd className="num">{data.possibleIssues.length}</dd>
            </div>
          </dl>
          {items.length > 0 && (
            <div className={styles.verifyBar}>
              <SplitMeter
                label={`${verified} of ${items.length} claims matched to a quote in your document`}
                parts={[
                  {
                    key: 'v',
                    label: 'Matched to your document',
                    value: verified,
                    tone: 'eucalyptus',
                  },
                  {
                    key: 's',
                    label: 'Suggested, not verified',
                    value: items.length - verified,
                    tone: 'muted',
                  },
                ]}
              />
              <span className="small">
                {verified} of {items.length} claims matched to a quote in your
                document
              </span>
            </div>
          )}
        </section>
        <div className={styles.intelGrid}>
          <div className={styles.stack}>
            <section
              className="card"
              id="findings"
              aria-labelledby="findings-title"
            >
              <div className="cardHead">
                <div>
                  <p className="eyebrow">01 · Grounded in the text</p>
                  <h2 id="findings-title">What your document says</h2>
                </div>
                <span className="iconChip peach">
                  <FileSearch size={16} />
                </span>
              </div>
              {data.findings.length ? (
                <div className={styles.findingList}>
                  {data.findings.map((f, i) => (
                    <article key={i} className={styles.finding}>
                      <h3>{display(f.label)}</h3>
                      <p>{display(f.value)}</p>
                      {evidence(f.evidence)}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="small">No supported findings were returned.</p>
              )}
            </section>
            <section className="card" aria-labelledby="issues-title">
              <div className="cardHead">
                <div>
                  <p className="eyebrow">02 · Worth a second look</p>
                  <h2 id="issues-title">Things worth checking</h2>
                </div>
                <span className="iconChip lavender">
                  <AlertCircle size={16} />
                </span>
              </div>
              {data.possibleIssues.length === 0 && (
                <p className="small">
                  No additional issues were returned. Check the original for
                  anything the analysis missed.
                </p>
              )}
              <div className={styles.findingList}>
                {data.possibleIssues.map((p, i) => (
                  <article key={i} className={styles.finding}>
                    <div className={styles.findingHead}>
                      <h3>{display(p.issue)}</h3>
                      <span
                        className={`pill ${p.confidence === 'high' ? 'peach' : p.confidence === 'medium' ? 'lavender' : ''}`}
                      >
                        Model confidence: {p.confidence}
                      </span>
                    </div>
                    <p>{display(p.reasoning)}</p>
                    <div className={styles.findingFoot}>
                      {evidence(p.evidence)}
                      <span className="small">Not a probability</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
          <div className={styles.stack}>
            {deadlinesCard}
            {amounts.length > 0 && (
              <section
                className="card tint-peach"
                aria-labelledby="amounts-title"
              >
                <div className="cardHead">
                  <div>
                    <p className="eyebrow">Amounts in the document</p>
                    <h2 id="amounts-title">Numbers you can trace</h2>
                  </div>
                  <span className="iconChip peach">
                    <Coins size={16} />
                  </span>
                </div>
                <div className="tableWrap">
                  <table>
                    <caption>Quoted financial figures</caption>
                    <thead>
                      <tr>
                        <th scope="col">Finding</th>
                        <th scope="col">Amount</th>
                        <th scope="col">Evidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {amounts.map((a, i) => (
                        <tr key={i}>
                          <td>{display(a.label)}</td>
                          <td className="mono">{a.value}</td>
                          <td>{evidence(a.evidence)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="small">
                  Each amount occurs in a verified supporting quote. Labels are
                  AI interpretations; amounts are not estimated or added
                  together.
                </p>
              </section>
            )}
            {questionsCard}
            {data.caveats.length > 0 && (
              <section className="notice">
                <h3>Keep in mind</h3>
                <ul>
                  {data.caveats.map((c, i) => (
                    <li key={i}>{display(c)}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </>
    );
  }
  if (data && view === 'actions') {
    const total = data.actionPlan.length;
    const byPriority = [1, 2, 3]
      .map((p) => ({
        key: String(p),
        label: `Priority ${p}`,
        value: data.actionPlan.filter((a) => a.priority === p).length,
      }))
      .filter((r) => r.value > 0);
    body = (
      <>
        {total > 0 && (
          <section className={`card panel tint-peach ${styles.progressHero}`}>
            <Ring
              value={completed.size}
              max={total}
              size={84}
              label={`${completed.size} of ${total} tasks complete`}
            />
            <div>
              <p className="eyebrow">Your progress</p>
              <h2>
                {completed.size} of {total} tasks complete
              </h2>
              <p className="small">
                Priorities are suggested by AI. Check document-linked evidence
                before acting. Marking a task complete records your choice in
                this tab.
              </p>
            </div>
            <div className={styles.priorityChart}>
              <BarList
                label="Tasks by suggested priority"
                unit="tasks"
                tone="peach"
                rows={byPriority}
              />
            </div>
          </section>
        )}
        <div className={styles.intelGrid}>
          <section
            className="card"
            id="action-plan"
            aria-labelledby="plan-title"
          >
            <div className="cardHead">
              <div>
                <p className="eyebrow">Suggested next steps</p>
                <h2 id="plan-title">Your action plan</h2>
              </div>
              <a href="#letter" className={styles.headLink}>
                Open Letter Studio <ArrowRight size={14} />
              </a>
            </div>
            {total ? (
              <ol className={styles.tasks}>
                {data.actionPlan.map((a, i) => (
                  <li
                    key={i}
                    className={completed.has(i) ? styles.taskDone : undefined}
                  >
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={completed.has(i)}
                        onChange={(e) =>
                          dispatch({
                            type: 'patch',
                            patch: {
                              completedActions: e.target.checked
                                ? [...(state.completedActions ?? []), i]
                                : (state.completedActions ?? []).filter(
                                    (n) => n !== i,
                                  ),
                            },
                          })
                        }
                      />
                      <strong>{display(a.title)}</strong>
                    </label>
                    <div className={styles.taskMeta}>
                      <span
                        className={`pill ${a.priority === 1 ? 'peach' : a.priority === 2 ? 'lavender' : ''}`}
                      >
                        Priority {a.priority}
                      </span>
                      <span
                        className={`pill ${a.evidence?.verified ? 'eucalyptus' : ''}`}
                      >
                        {a.evidence?.verified ? 'Document-linked' : 'Suggested'}
                      </span>
                    </div>
                    <p>{display(a.detail)}</p>
                    {evidence(a.evidence)}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="small">
                No action steps were returned. Review the original and ask the
                sender to clarify anything uncertain.
              </p>
            )}
          </section>
          <div className={styles.stack}>
            {deadlinesCard}
            {questionsCard}
          </div>
        </div>
      </>
    );
  }
  if (data && view === 'letter') {
    const words = rendered.trim() ? rendered.trim().split(/\s+/).length : 0;
    body = data.letter ? (
      <div className={styles.studio} id="draft-letter">
        <section className={`card panel ${styles.editorCard}`}>
          <div className={styles.studioBar}>
            <label className="check">
              <input
                type="checkbox"
                checked={restore}
                onChange={(e) => {
                  setRestore(e.target.checked);
                  setReviewed(false);
                }}
              />
              Restore my details locally
            </label>
            <span
              className={`pill ${state.letterDraft !== undefined ? 'lavender' : ''}`}
            >
              {state.letterDraft !== undefined
                ? 'Edited by you'
                : 'AI-generated draft'}
            </span>
            <span className="small mono">
              {words} words · {rendered.length.toLocaleString()} chars
            </span>
          </div>
          <label htmlFor="letter" className={styles.editorLabel}>
            Review and edit before using
          </label>
          <textarea
            id="letter"
            className={styles.letterArea}
            value={rendered}
            onChange={(e) => {
              setLetter(e.target.value);
              setReviewed(false);
            }}
          />
          {validation.unresolved.length > 0 && (
            <p className="error">
              Unknown placeholders: {validation.unresolved.join(', ')}. Replace
              them before copying.
            </p>
          )}
          {validation.fill.length > 0 && (
            <p className="warning">
              Complete {validation.fill.length} fill-in field
              {validation.fill.length === 1 ? '' : 's'} before copying:{' '}
              {validation.fill.join(', ')}
            </p>
          )}
          <div className={styles.exportBar}>
            <label className="check">
              <input
                type="checkbox"
                checked={reviewed}
                onChange={(e) => setReviewed(e.target.checked)}
              />
              I reviewed this letter and checked its claims
            </label>
            <div className={styles.exportButtons}>
              <button
                className="primary"
                disabled={!canCopy}
                onClick={() => void copy(rendered)}
              >
                <Copy size={15} />
                Copy letter
              </button>
              <button
                className="secondary"
                disabled={!canCopy}
                onClick={() => {
                  const url = URL.createObjectURL(
                    new Blob([rendered], { type: 'text/plain' }),
                  );
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'reviewed-letter.txt';
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
              >
                <Download size={15} />
                Download .txt
              </button>
            </div>
          </div>
          <p className="small">
            Copied or downloaded content leaves this tab under your control.
          </p>
        </section>
        <aside className={styles.stack}>
          <section
            className={`card ${styles.previewCard}`}
            aria-labelledby="preview-title"
          >
            <div className="cardHead">
              <div>
                <p className="eyebrow">Local preview only</p>
                <h2 id="preview-title">Final correspondence</h2>
              </div>
              {reviewed && (
                <span className="pill ok">
                  <CheckCircle2 size={12} /> Reviewed
                </span>
              )}
            </div>
            <div className={styles.paper}>
              <pre className="wrap" tabIndex={0} aria-label="Letter preview">
                {rendered}
              </pre>
            </div>
          </section>
          <section className="card tint-eucalyptus">
            <div className="cardHead">
              <div>
                <p className="eyebrow">Draft · not sent</p>
                <h2>Your details return here.</h2>
              </div>
              <span className="iconChip eucalyptus">
                <LockKeyhole size={16} />
              </span>
            </div>
            <p className="small">
              Known placeholders are restored on this device. Your identity map
              is never sent with the cloud request. This is an editable starting
              point: check every claim and complete any fill-in fields. Typed
              details remain in your edited draft even if restoration is off.
            </p>
          </section>
        </aside>
      </div>
    ) : (
      <section className="emptyWorkspace card panel">
        <span className="iconChip peach">
          <PenLine size={20} />
        </span>
        <h2>No letter in this response</h2>
        <p>
          This analysis did not include correspondence. On-device explanations
          are deliberately simpler. You can use the questions and next steps in
          Action Center.
        </p>
        <a href="#actions">Open Action Center →</a>
      </section>
    );
  }

  return (
    <section className={`resultsWorkspace results-${view}`}>
      <header className="pageHeader">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>
            Check the facts, choose your next step, and make the draft your own.
          </p>
        </div>
        <div className={styles.briefMeta}>
          <SourceBadge source={outcome.source} />
          {data && (
            <nav aria-label="In this brief" className={styles.viewSwitch}>
              <a
                href="#intelligence"
                aria-current={view === 'intelligence' ? 'page' : undefined}
              >
                Findings
              </a>
              <a
                href="#actions"
                aria-current={view === 'actions' ? 'page' : undefined}
              >
                Action plan
              </a>
              {data.letter && (
                <a
                  href="#letter"
                  aria-current={view === 'letter' ? 'page' : undefined}
                >
                  Draft letter
                </a>
              )}
            </nav>
          )}
        </div>
      </header>
      {outcome.lite && (
        <p className="warning">
          Limited mode: this explanation was generated on-device. It may be
          simpler than a cloud response.
        </p>
      )}
      <p className={`small ${styles.disclaimer}`}>
        For information and administrative support only. This is not legal,
        medical, or insurance advice. Matching a quote confirms its presence,
        not the correctness of the model’s interpretation.
      </p>
      {outcome.unstructured && (
        <section className="card">
          <h2>Unstructured response</h2>
          <p>
            The model did not return a valid action plan. No claims or deadlines
            have been verified.
          </p>
          <pre className="wrap">{display(outcome.unstructured)}</pre>
        </section>
      )}
      {body}
      <p role="status" className="small">
        {message}
      </p>
      {quote && (
        <Modal
          title="The supporting passage"
          onClose={() => setQuote(undefined)}
        >
          <p className="small">
            Exact quote matched against the approved text. Details below are
            restored only on this device.
          </p>
          <blockquote>{display(quote)}</blockquote>
          <details>
            <summary>View in approved document</summary>
            <pre className="wrap">{state.approved.at(-1)?.text}</pre>
          </details>
        </Modal>
      )}
    </section>
  );
}

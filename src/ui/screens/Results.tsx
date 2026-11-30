import { useMemo, useState } from 'react';
import { Copy, Download, Quote, FileText, LockKeyhole } from 'lucide-react';
import { useStore } from '../../state/store';
import { redact } from '../../privacy/redact';
import { rehydrate } from '../../privacy/rehydrate';
import { SourceBadge } from '../components/SourceBadge';
import { Modal } from '../components/Modal';
import styles from './Desk.module.css';
export function Results({
  view = 'intelligence',
}: {
  view?: 'intelligence' | 'actions' | 'letter';
}) {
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
        <Quote size={14} />
        From your document · view quote
      </button>
    ) : (
      <span className="suggested">
        Suggested · not verified against the document
      </span>
    );
  }
  if (!outcome) return null;
  return (
    <section className={`resultsWorkspace results-${view}`}>
      <div className="pageIntro">
        <div>
          <p className="eyebrow">
            Intelligence /{' '}
            {view === 'letter'
              ? 'Correspondence'
              : view === 'actions'
                ? 'Next steps'
                : 'Document brief'}
          </p>
          <h1>
            {view === 'letter'
              ? 'Letter Studio.'
              : view === 'actions'
                ? 'Action Center.'
                : 'Your next move.'}
          </h1>
        </div>
        <p>
          Check the facts, choose your next step, and make the draft your own.
        </p>
      </div>
      <div className={styles.briefMeta}>
        <span>
          <FileText size={15} /> Document analysis{' '}
          <SourceBadge source={outcome.source} />
        </span>
        {data && (
          <nav aria-label="In this brief">
            <a href="#intelligence">Findings</a>
            <a href="#actions">Action plan</a>
            {data.letter && <a href="#letter">Draft letter</a>}
          </nav>
        )}
      </div>
      {outcome.lite && (
        <p className="warning">
          Limited mode: this explanation was generated on-device. It may be
          simpler than a cloud response.
        </p>
      )}
      <div className="notice">
        For information and administrative support only. This is not legal,
        medical, or insurance advice. Matching a quote confirms its presence,
        not the correctness of the model’s interpretation.
      </div>
      {outcome.unstructured && (
        <section className="paper">
          <h2>Unstructured response</h2>
          <p>
            The model did not return a valid action plan. No claims or deadlines
            have been verified.
          </p>
          <pre className="wrap">{display(outcome.unstructured)}</pre>
        </section>
      )}
      {data && (
        <>
          <section className={styles.resultSummary}>
            <p className="eyebrow">Read this first / AI interpretation</p>
            <p>{display(data.summary)}</p>
          </section>
          {view === 'intelligence' && amounts.length > 0 && (
            <section className="documentAmounts">
              <p className="eyebrow">Amounts in the document</p>
              <h2>Numbers you can trace.</h2>
              <p className="small">
                Each amount occurs in a verified supporting quote. Labels are AI
                interpretations; these amounts are not estimates or added
                together.
              </p>
              <div className="amountTable">
                <table>
                  <caption>Quoted financial figures</caption>
                  <thead>
                    <tr>
                      <th scope="col">Finding</th>
                      <th scope="col">Quoted amount</th>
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
            </section>
          )}
          {view === 'actions' && data.actionPlan.length > 0 && (
            <section className="actionProgress">
              <div>
                <p className="eyebrow">Your progress</p>
                <h2>
                  {state.completedActions?.length ?? 0} of{' '}
                  {data.actionPlan.length} tasks complete
                </h2>
                <progress
                  aria-label="Task completion"
                  value={state.completedActions?.length ?? 0}
                  max={data.actionPlan.length}
                />
              </div>
              <p className="small">
                Priorities are suggested by AI. Check document-linked evidence
                before acting. Marking a task complete records your choice in
                this tab.
              </p>
              <a href="#letter">Open Letter Studio →</a>
            </section>
          )}
          <div className={styles.resultsGrid}>
            <div>
              <section className="resultSection" id="findings">
                <h2>
                  <span className="sectionNumber" aria-hidden="true">
                    01
                  </span>{' '}
                  What your document says
                </h2>
                {data.findings.length ? (
                  data.findings.map((f, i) => (
                    <article key={i} className="finding">
                      <h3>{display(f.label)}</h3>
                      <p>{display(f.value)}</p>
                      {evidence(f.evidence)}
                    </article>
                  ))
                ) : (
                  <p>No supported findings were returned.</p>
                )}
              </section>
              <section className="resultSection" id="action-plan">
                <h2>
                  <span className="sectionNumber" aria-hidden="true">
                    02
                  </span>{' '}
                  Your action plan
                </h2>
                {data.actionPlan.length ? (
                  <ol className={styles.actions}>
                    {data.actionPlan.map((a, i) => (
                      <li key={i}>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={(state.completedActions ?? []).includes(i)}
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
                        <span className="taskPriority">
                          Priority {a.priority} ·{' '}
                          {a.evidence?.verified
                            ? 'Document-linked'
                            : 'Suggested'}
                        </span>
                        <p>{display(a.detail)}</p>
                        {evidence(a.evidence)}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>
                    No action steps were returned. Review the original and ask
                    the sender to clarify anything uncertain.
                  </p>
                )}
              </section>
              <section className="resultSection issuesSection">
                <h2>
                  <span className="sectionNumber" aria-hidden="true">
                    03
                  </span>{' '}
                  Things worth checking
                </h2>
                {data.possibleIssues.length === 0 && (
                  <p>
                    No additional issues were returned. Check the original for
                    anything the analysis missed.
                  </p>
                )}
                {data.possibleIssues.map((p, i) => (
                  <article key={i} className="finding">
                    <h3>{display(p.issue)}</h3>
                    <p>{display(p.reasoning)}</p>
                    <p className="small">
                      Model confidence: {p.confidence} · not a probability
                    </p>
                    {evidence(p.evidence)}
                  </article>
                ))}
              </section>
            </div>
            <aside>
              <section className={styles.deadlines}>
                <p className="eyebrow">Dates & deadlines</p>
                {data.deadlines.length ? (
                  data.deadlines.map((d, i) => (
                    <div key={i}>
                      <h3>
                        {d.established
                          ? display(d.dateText ?? '')
                          : 'Not confirmed'}
                      </h3>
                      <p>{display(d.description)}</p>
                      {d.established && evidence(d.evidence)}
                    </div>
                  ))
                ) : (
                  <p>
                    No deadline established. Check your notice or ask the
                    sender.
                  </p>
                )}
                <p className="small">We never calculate a legal deadline.</p>
              </section>
              <section className="resultSection">
                <h2>Questions to ask</h2>
                {data.questionsToAsk.length === 0 && (
                  <p>
                    No questions were suggested. Ask the sender about any
                    details you still do not understand.
                  </p>
                )}
                <ul className={styles.questions}>
                  {data.questionsToAsk.map((q, i) => (
                    <li key={i}>{display(q)}</li>
                  ))}
                </ul>
                {data.questionsToAsk.length > 0 && (
                  <button
                    className="secondary"
                    onClick={() =>
                      void copy(data.questionsToAsk.map(display).join('\n'))
                    }
                  >
                    <Copy size={16} />
                    Copy questions
                  </button>
                )}
              </section>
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
            </aside>
          </div>
          {data.letter && (
            <section className={styles.letter} id="draft-letter">
              <div className="sectionHeading">
                <div>
                  <p className="eyebrow">Correspondence / For your review</p>
                  <h2>Your draft letter</h2>
                </div>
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
              </div>
              <div className={styles.letterBody}>
                <aside className={styles.letterAside}>
                  <LockKeyhole size={22} strokeWidth={1.5} />
                  <h3>Your details return here.</h3>
                  <p>
                    Known placeholders are restored on this device. Your
                    identity map is never sent with the cloud request.
                  </p>
                  <p>
                    This is an editable starting point. Check every claim and
                    complete any fill-in fields before using it.
                  </p>
                  <p className="mono">Draft / Not sent</p>
                  <p>
                    {state.letterDraft !== undefined
                      ? 'Edited by you · changes held in this tab'
                      : 'AI-generated draft · not yet edited'}
                  </p>
                </aside>
                <div>
                  <label htmlFor="letter">Review and edit before using</label>
                  <textarea
                    id="letter"
                    value={rendered}
                    onChange={(e) => {
                      setLetter(e.target.value);
                      setReviewed(false);
                    }}
                  />
                  {validation.unresolved.length > 0 && (
                    <p className="error">
                      Unknown placeholders: {validation.unresolved.join(', ')}.
                      Replace them before copying.
                    </p>
                  )}
                  {validation.fill.length > 0 && (
                    <p className="warning">
                      Complete {validation.fill.length} fill-in field
                      {validation.fill.length === 1 ? '' : 's'} before copying:{' '}
                      {validation.fill.join(', ')}
                    </p>
                  )}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={reviewed}
                      onChange={(e) => setReviewed(e.target.checked)}
                    />
                    I reviewed this letter and checked its claims
                  </label>
                  <details className="letterPreview">
                    <summary>Preview final correspondence</summary>
                    <pre className="wrap">{rendered}</pre>
                    <p className="small">
                      Local preview only. Typed details remain in your edited
                      draft even if automatic restoration is turned off.
                    </p>
                  </details>
                  <div className="buttonRow">
                    <button
                      className="primary"
                      disabled={!canCopy}
                      onClick={() => void copy(rendered)}
                    >
                      <Copy size={16} />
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
                      <Download size={16} />
                      Download .txt
                    </button>
                  </div>
                  <p className="small">
                    Copied or downloaded content leaves this tab under your
                    control.
                  </p>
                </div>
              </div>
            </section>
          )}
          {view === 'letter' && !data.letter && (
            <div className="emptyWorkspace">
              <h2>No letter in this response</h2>
              <p>
                This analysis did not include correspondence. On-device
                explanations are deliberately simpler. You can use the questions
                and next steps in Action Center.
              </p>
              <a href="#actions">Open Action Center</a>
            </div>
          )}
        </>
      )}
      <p role="status">{message}</p>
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

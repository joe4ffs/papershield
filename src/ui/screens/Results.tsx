import { useMemo, useState } from 'react';
import { Copy, Download, Quote } from 'lucide-react';
import { useStore } from '../../state/store';
import { redact } from '../../privacy/redact';
import { rehydrate } from '../../privacy/rehydrate';
import { SourceBadge } from '../components/SourceBadge';
import { Modal } from '../components/Modal';
import styles from './Desk.module.css';
export function Results() {
  const { state } = useStore();
  const outcome = state.outcome;
  const data = outcome?.data;
  const map = useMemo(
    () => redact(state.raw, state.detections).map,
    [state.raw, state.detections],
  );
  const [restore, setRestore] = useState(true);
  const originalLetter = data?.letter
    ? `${data.letter.subject}\n\n${data.letter.body}`
    : '';
  const [letter, setLetter] = useState(originalLetter);
  const [reviewed, setReviewed] = useState(false);
  const [message, setMessage] = useState('');
  const [quote, setQuote] = useState<string>();
  const rendered = restore ? rehydrate(letter, map).text : letter;
  const validation = rehydrate(letter, map);
  const canCopy =
    reviewed &&
    validation.unresolved.length === 0 &&
    validation.fill.length === 0;
  const display = (text: string) => rehydrate(text, map).text;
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
    <section>
      <div className="pageIntro">
        <p className="eyebrow">CLARITY, WITH A PAPER TRAIL</p>
        <div className="sectionHeading">
          <h1>Your next move.</h1>
          <SourceBadge source={outcome.source} />
        </div>
        <p>
          Check the facts, choose your next step, and make the draft your own.
        </p>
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
            <p className="eyebrow">THE SHORT VERSION · AI INTERPRETATION</p>
            <p>{display(data.summary)}</p>
          </section>
          <div className={styles.resultsGrid}>
            <div>
              <section className="resultSection">
                <h2>What your document says</h2>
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
              <section className="resultSection">
                <h2>Your action plan</h2>
                {data.actionPlan.length ? (
                  <ol className={styles.actions}>
                    {data.actionPlan.map((a, i) => (
                      <li key={i}>
                        <label className="check">
                          <input type="checkbox" />
                          <strong>{display(a.title)}</strong>
                        </label>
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
              <section className="resultSection">
                <h2>Things worth checking</h2>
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
                <p className="eyebrow">DATES & DEADLINES</p>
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
            <section className={styles.letter}>
              <div className="sectionHeading">
                <div>
                  <p className="eyebrow">A STARTING POINT, IN YOUR WORDS</p>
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
                Copied or downloaded content leaves this tab under your control.
              </p>
            </section>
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

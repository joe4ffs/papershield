import { ArrowUpRight, FilePlus2, FileText } from 'lucide-react';
import { useStore } from '../../state/store';
import { Analytics } from './Analytics';
import { Pipeline } from './Pipeline';
import { kindName } from './metrics';
import { SystemCheck } from '../screens/SystemCheck';
import type { Page } from './navigation';
export function EmptyWorkspace({
  title,
  navigate,
}: {
  title: string;
  navigate: (p: Page) => void;
}) {
  const { state } = useStore();
  const next: Page = state.step === 'flight' ? 'flight' : 'new';
  return (
    <section className="emptyWorkspace">
      <FileText size={36} strokeWidth={1} />
      <p className="eyebrow">Document workspace</p>
      <h1>{title}</h1>
      <p>
        {state.raw
          ? 'Complete the privacy review and analysis to open this workspace. Your document remains in this tab.'
          : 'Start with a document or a fictional sample. Review the exact outbound text before any cloud analysis.'}
      </p>
      <button className="primary" onClick={() => navigate(next)}>
        {next === 'flight' ? 'Review Flight Check' : 'Add a document'}
        <ArrowUpRight size={16} />
      </button>
    </section>
  );
}
export function Overview({
  navigate,
  newSession,
}: {
  navigate: (p: Page) => void;
  newSession: () => void;
}) {
  const { state } = useStore();
  const real = (state.history ?? []).filter((s) => !s.synthetic);
  const synthetic = (state.history ?? []).filter((s) => s.synthetic);
  const activeCompleted = !!state.completedAt;
  const records = [
    ...real,
    ...(activeCompleted && !state.synthetic ? [{ kind: state.kind }] : []),
  ];
  return (
    <section>
      <div className="pageIntro dashboardIntro">
        <div>
          <p className="eyebrow">Your private workspace</p>
          <h1>Clarity, without oversharing.</h1>
          <p>
            Understand the paperwork. Decide what leaves. Take your next step.
          </p>
        </div>
        <button className="primary" onClick={newSession}>
          <FilePlus2 size={17} />
          New document
        </button>
      </div>
      <div className="overviewLead">
        <section className="activeSession">
          <p className="eyebrow">Current session</p>
          <h2>
            {state.raw
              ? kindName(state.kind)
              : 'A quiet space for complicated paperwork.'}
          </h2>
          <p>
            {state.raw
              ? `${state.step === 'results' ? 'Analysis ready' : state.step === 'flight' ? 'Awaiting your privacy review' : 'Document ready to review'} · ${state.raw.length.toLocaleString()} characters`
              : 'Medical bills, insurance denials, and rental notices. Your original stays in this browser.'}
          </p>
          {state.synthetic && (
            <p className="sampleNotice">
              Fictional sample · current-session charts below contain synthetic
              document activity.
            </p>
          )}
          <button
            className="secondary"
            onClick={() =>
              navigate(
                state.step === 'results'
                  ? 'intelligence'
                  : state.step === 'flight'
                    ? 'flight'
                    : 'new',
              )
            }
          >
            {state.raw ? 'Resume document' : 'Open New Document'}
            <ArrowUpRight size={16} />
          </button>
        </section>
        <section className="overviewSamples">
          <p className="eyebrow">Try it with fictional paperwork</p>
          {[
            ['insurance-denial', 'Insurance denial'],
            ['medical-bill', 'Medical bill'],
            ['rental-notice', 'Rental notice'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                navigate('new');
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLButtonElement>(`[data-sample="${id}"]`)
                    ?.focus(),
                );
              }}
            >
              {label}
              <ArrowUpRight size={16} />
            </button>
          ))}
          <p className="small">
            Choose a sample on the intake screen. Existing text is replaced only
            when you select it there.
          </p>
        </section>
      </div>
      <Analytics />
      <Pipeline />
      <div className="overviewBottom">
        <section>
          <p className="eyebrow">This tab / coarse metadata only</p>
          <h2>Document activity</h2>
          {records.length ? (
            <>
              <p>{records.length} completed personal document session(s)</p>
              <ul className="distribution">
                {['us_healthcare_billing', 'rental_notice'].map((k) => (
                  <li key={k}>
                    <span>{kindName(k)}</span>
                    <strong>
                      {records.filter((r) => r.kind === k).length}
                    </strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="chartEmpty">
              No completed personal document sessions. History begins here and
              disappears when this tab closes.
            </p>
          )}
          <p className="small">
            Separate synthetic sessions:{' '}
            {synthetic.length + (activeCompleted && state.synthetic ? 1 : 0)}.
            At most 20 previous session summaries are held in memory.
          </p>
          <a href="#sessions">Inspect session history →</a>
        </section>
        <SystemCheck />
      </div>
    </section>
  );
}
export function Sessions({
  navigate,
  newSession,
}: {
  navigate: (p: Page) => void;
  newSession: () => void;
}) {
  const { state } = useStore();
  return (
    <section>
      <div className="pageIntro">
        <div>
          <p className="eyebrow">Workspace / session memory</p>
          <h1>Document Sessions.</h1>
        </div>
        <button className="primary" onClick={newSession}>
          New document
        </button>
      </div>
      <p className="notice">
        Only the active document can be reopened. Starting another removes its
        text, identifiers, and results, keeping up to 20 coarse completion
        records in this tab. Clear session removes those records too.
      </p>
      {state.raw ? (
        <article className="sessionRow">
          <div>
            <p className="eyebrow">
              Active · {state.synthetic ? 'fictional sample' : 'your document'}
            </p>
            <h2>{kindName(state.kind)}</h2>
            <p>
              {state.step === 'results'
                ? 'Analysis ready'
                : state.step === 'flight'
                  ? 'Privacy review'
                  : 'Preparing document'}
            </p>
          </div>
          <button
            className="secondary"
            onClick={() =>
              navigate(
                state.step === 'results'
                  ? 'intelligence'
                  : state.step === 'flight'
                    ? 'flight'
                    : 'new',
              )
            }
          >
            Resume document
          </button>
        </article>
      ) : (
        <p className="chartEmpty">
          No active document. Start a session to review your paperwork.
        </p>
      )}
      <h2>Completed in this tab</h2>
      {state.history?.length ? (
        <ol className="sessionHistory">
          {[...state.history].reverse().map((s) => (
            <li key={s.id}>
              <time dateTime={new Date(s.completedAt).toISOString()}>
                {new Date(s.completedAt).toLocaleString()}
              </time>
              <strong>{kindName(s.kind)}</strong>
              <span>
                {s.synthetic ? 'Fictional sample' : 'Personal document'}
              </span>
              <small>Document content cleared</small>
            </li>
          ))}
        </ol>
      ) : (
        <p className="chartEmpty">
          Previous completion records will appear after you finish a document
          and begin another.
        </p>
      )}
    </section>
  );
}

import {
  ArrowRight,
  ArrowUpRight,
  FilePlus2,
  FileText,
  ScanLine,
  ShieldCheck,
  PenLine,
  ListChecks,
  Receipt,
  Home,
  Stethoscope,
  Clock3,
  Inbox,
  type LucideIcon,
} from 'lucide-react';
import { useStore, type State } from '../../state/store';
import {
  StatTiles,
  SensitiveCard,
  InferenceCard,
  FootprintCard,
} from './Analytics';
import { MiniPipeline } from './Pipeline';
import { kindName } from './metrics';
import type { Page } from './navigation';

const resumeTarget = (state: State): Page =>
  state.step === 'results'
    ? 'intelligence'
    : state.step === 'flight'
      ? 'flight'
      : 'new';
const stepLabel = (state: State) =>
  state.step === 'results'
    ? 'Analysis ready'
    : state.step === 'flight'
      ? 'Awaiting your privacy review'
      : 'Document ready to review';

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
    <section className="emptyWorkspace card panel">
      <span className="emptyArt" aria-hidden="true">
        <span className="iconChip lavender">
          <FileText size={22} />
        </span>
        <span className="iconChip eucalyptus">
          <ShieldCheck size={18} />
        </span>
        <span className="iconChip peach">
          <ListChecks size={18} />
        </span>
      </span>
      <p className="eyebrow">Document workspace</p>
      <h1>{title}</h1>
      <p>
        {state.raw
          ? 'Complete the privacy review and analysis to open this workspace. Your document remains in this tab.'
          : 'Start with a document or a fictional sample. Review the exact outbound text before any cloud analysis.'}
      </p>
      <ol className="emptySteps" aria-label="How a brief is created">
        <li className={state.raw ? 'done' : ''}>Add a document</li>
        <li className={state.step === 'flight' ? 'current' : ''}>
          Review Flight Check
        </li>
        <li>Approve outbound text</li>
      </ol>
      <button className="primary" onClick={() => navigate(next)}>
        {next === 'flight' ? 'Review Flight Check' : 'Add a document'}
        <ArrowRight size={16} />
      </button>
    </section>
  );
}

function PendingActions({ state }: { state: State }) {
  const tasks = state.outcome?.data?.actionPlan.length ?? 0;
  const done = new Set(state.completedActions ?? []).size;
  const items: {
    href: Page;
    title: string;
    detail: string;
    icon: LucideIcon;
    tone: string;
  }[] = [];
  if (!state.raw)
    items.push({
      href: 'new',
      title: 'Add a document',
      detail: 'Paste text, upload a text PDF, or open a fictional sample.',
      icon: FilePlus2,
      tone: 'lavender',
    });
  else if (state.step !== 'flight' && state.step !== 'results')
    items.push({
      href: 'new',
      title: 'Run the private scan',
      detail: 'Detect identifiers on this device before anything leaves.',
      icon: ScanLine,
      tone: 'eucalyptus',
    });
  if (
    state.step === 'flight' ||
    (state.step === 'results' && !state.approvedCurrent)
  )
    items.push({
      href: 'flight',
      title: 'Review the outbound text',
      detail: state.approved.length
        ? 'Selections changed since your last approval.'
        : 'Nothing is sent until you approve it in Flight Check.',
      icon: ShieldCheck,
      tone: 'eucalyptus',
    });
  if (state.step === 'results' && tasks > done)
    items.push({
      href: 'actions',
      title: `${tasks - done} next step${tasks - done === 1 ? '' : 's'} open`,
      detail: 'Check document-linked evidence before acting.',
      icon: ListChecks,
      tone: 'peach',
    });
  if (
    state.step === 'results' &&
    state.outcome?.data?.letter &&
    !state.letterReviewed
  )
    items.push({
      href: 'letter',
      title: 'Review your draft letter',
      detail: 'Confirm every claim before copying or downloading.',
      icon: PenLine,
      tone: 'peach',
    });
  if (state.approved.length)
    items.push({
      href: 'ledger',
      title: 'Inspect the privacy receipt',
      detail: 'Run the self-check against recorded approvals.',
      icon: Receipt,
      tone: 'lavender',
    });
  return (
    <section className="card pendingCard" aria-labelledby="pending-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">Derived from this session</p>
          <h2 id="pending-title">Pending actions</h2>
        </div>
        <span className="pill">{items.length}</span>
      </div>
      {items.length ? (
        <ul className="actionList">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title}>
                <a href={`#${item.href}`}>
                  <span className={`iconChip ${item.tone}`}>
                    <Icon size={16} />
                  </span>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.detail}</small>
                  </span>
                  <ArrowRight className="rowArrow" size={16} />
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="small">Nothing pending in this session.</p>
      )}
    </section>
  );
}

function RecentSessions({ state }: { state: State }) {
  const history = [...(state.history ?? [])].reverse().slice(0, 4);
  const real = (state.history ?? []).filter((s) => !s.synthetic);
  const records = [
    ...real,
    ...(state.completedAt && !state.synthetic ? [{ kind: state.kind }] : []),
  ];
  const synthetic =
    (state.history ?? []).filter((s) => s.synthetic).length +
    (state.completedAt && state.synthetic ? 1 : 0);
  return (
    <section className="card recentCard" aria-labelledby="recent-title">
      <div className="cardHead">
        <div>
          <p className="eyebrow">This tab · coarse metadata only</p>
          <h2 id="recent-title">Document activity</h2>
        </div>
        <a href="#sessions">View all →</a>
      </div>
      {state.raw && (
        <div className="recentActive">
          <i className="dot live" />
          <span>
            <strong>{kindName(state.kind)}</strong>
            <small>
              Active · {state.synthetic ? 'fictional sample' : 'your document'}
            </small>
          </span>
        </div>
      )}
      {history.length ? (
        <ul className="recentList">
          {history.map((s) => (
            <li key={s.id}>
              <span className="iconChip">
                {s.kind === 'rental_notice' ? (
                  <Home size={14} />
                ) : (
                  <Stethoscope size={14} />
                )}
              </span>
              <span>
                <strong>{kindName(s.kind)}</strong>
                <small>
                  {s.synthetic ? 'Fictional sample' : 'Personal document'} ·{' '}
                  content cleared
                </small>
              </span>
              <time dateTime={new Date(s.completedAt).toISOString()}>
                {new Date(s.completedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        !state.raw && (
          <div className="miniEmpty">
            <Inbox size={18} />
            <p className="small">
              No sessions yet. History begins here and disappears when this tab
              closes.
            </p>
          </div>
        )
      )}
      <p className="small">
        {records.length} completed personal session(s) · {synthetic} synthetic.
        At most 20 summaries are held in memory.
      </p>
    </section>
  );
}

function SampleCard({ navigate }: { navigate: (p: Page) => void }) {
  return (
    <section
      className="card tint-peach sampleCard"
      aria-labelledby="samples-title"
    >
      <p className="eyebrow">Fictional paperwork</p>
      <h2 id="samples-title">Try a sample</h2>
      <div className="sampleLinks">
        {[
          ['insurance-denial', 'Insurance denial', Stethoscope],
          ['medical-bill', 'Medical bill', Receipt],
          ['rental-notice', 'Rental notice', Home],
        ].map(([id, label, Icon]) => {
          const I = Icon as LucideIcon;
          return (
            <button
              key={id as string}
              onClick={() => {
                navigate('new');
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLButtonElement>(
                      `[data-sample="${id as string}"]`,
                    )
                    ?.focus(),
                );
              }}
            >
              <I size={15} />
              <span>{label as string}</span>
              <ArrowUpRight size={14} />
            </button>
          );
        })}
      </div>
      <p className="small">
        Opens the intake screen. Existing text is replaced only when you select
        a sample there.
      </p>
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
  return (
    <section className="overview">
      <header className="pageHeader">
        <div>
          <p className="eyebrow">Private workspace</p>
          <h1>Clarity, without oversharing.</h1>
          <p>
            Understand the paperwork. Decide what leaves. Take your next step.
          </p>
        </div>
        <div className="pageActions">
          <button className="primary" onClick={newSession}>
            <FilePlus2 size={16} />
            New document
          </button>
        </div>
      </header>
      <div className="bento">
        <section
          className="card panel sessionHero"
          aria-labelledby="session-title"
        >
          <div className="cardHead">
            <div>
              <p className="eyebrow">Current session</p>
              <h2 id="session-title">
                {state.raw
                  ? kindName(state.kind)
                  : 'A quiet space for complicated paperwork.'}
              </h2>
            </div>
            {state.raw ? (
              <span className="pill lavender">
                <Clock3 size={12} />
                {stepLabel(state)}
              </span>
            ) : (
              <span className="pill">Idle</span>
            )}
          </div>
          <p>
            {state.raw
              ? `${state.raw.length.toLocaleString()} characters held in this tab${state.synthetic ? ' · fictional sample' : ''}.`
              : 'Medical bills, insurance denials, and rental notices. Your original stays in this browser.'}
          </p>
          {state.synthetic && (
            <p className="sampleNotice">
              Fictional sample · current-session charts contain synthetic
              document activity.
            </p>
          )}
          <MiniPipeline />
          <div className="heroActions">
            <button
              className="secondary"
              onClick={() => navigate(resumeTarget(state))}
            >
              {state.raw ? 'Resume document' : 'Open New Document'}
              <ArrowRight size={16} />
            </button>
            <a href="#ledger" className="heroLink">
              Privacy pipeline details →
            </a>
          </div>
        </section>
        <StatTiles />
        <SensitiveCard />
        <InferenceCard />
        <PendingActions state={state} />
        <RecentSessions state={state} />
        <SampleCard navigate={navigate} />
        <FootprintCard />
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
      <header className="pageHeader">
        <div>
          <p className="eyebrow">Workspace · session memory</p>
          <h1>Document Sessions.</h1>
          <p>
            Only the active document can be reopened. Starting another removes
            its text, identifiers, and results, keeping up to 20 coarse
            completion records in this tab.
          </p>
        </div>
        <div className="pageActions">
          <button className="primary" onClick={newSession}>
            <FilePlus2 size={16} />
            New document
          </button>
        </div>
      </header>
      <div className="sessionsLayout">
        <section
          className="card panel activeSessionCard"
          aria-labelledby="active-title"
        >
          <div className="cardHead">
            <div>
              <p className="eyebrow">
                Active ·{' '}
                {state.raw
                  ? state.synthetic
                    ? 'fictional sample'
                    : 'your document'
                  : 'none'}
              </p>
              <h2 id="active-title">
                {state.raw ? kindName(state.kind) : 'No active document'}
              </h2>
            </div>
            {state.raw && (
              <span className="pill lavender">{stepLabel(state)}</span>
            )}
          </div>
          {state.raw ? (
            <>
              <MiniPipeline />
              <div className="heroActions">
                <button
                  className="secondary"
                  onClick={() => navigate(resumeTarget(state))}
                >
                  Resume document
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <p className="small">
              Start a session to review your paperwork. Clear session removes
              completion records too.
            </p>
          )}
        </section>
        <section className="card historyCard" aria-labelledby="history-title">
          <div className="cardHead">
            <div>
              <p className="eyebrow">Content removed · metadata only</p>
              <h2 id="history-title">Completed in this tab</h2>
            </div>
            <span className="pill">{state.history?.length ?? 0}</span>
          </div>
          {state.history?.length ? (
            <ol className="sessionHistory">
              {[...state.history].reverse().map((s) => (
                <li key={s.id}>
                  <span className="iconChip">
                    {s.kind === 'rental_notice' ? (
                      <Home size={14} />
                    ) : (
                      <Stethoscope size={14} />
                    )}
                  </span>
                  <span className="historyMain">
                    <strong>{kindName(s.kind)}</strong>
                    <time dateTime={new Date(s.completedAt).toISOString()}>
                      {new Date(s.completedAt).toLocaleString()}
                    </time>
                  </span>
                  <span
                    className={`pill ${s.synthetic ? 'peach' : 'lavender'}`}
                  >
                    {s.synthetic ? 'Fictional sample' : 'Personal document'}
                  </span>
                  <small>Document content cleared</small>
                </li>
              ))}
            </ol>
          ) : (
            <div className="miniEmpty">
              <Inbox size={18} />
              <p className="small">
                Previous completion records will appear after you finish a
                document and begin another.
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

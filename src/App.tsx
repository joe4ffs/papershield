import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useStore } from './state/store';
import { AddDocument } from './ui/screens/AddDocument';
import { FlightCheck } from './ui/screens/FlightCheck';
import { Results } from './ui/screens/Results';
import { ProofOfPrivacy } from './ui/screens/ProofOfPrivacy';
import { Modal } from './ui/components/Modal';
import { detectPatterns } from './privacy/patterns';
import { mergeDetections } from './privacy/merge';
import { redact } from './privacy/redact';
import { mintApprovedPayload } from './privacy/leakCheck';
import { classifyLocal, detectLocal, localReady } from './ai/localRaw';
import { analyze } from './ai/orchestrator';
import { clearAudit, recordWorkflow } from './privacy/audit';
import { validateDocumentText } from './ingest/validateText';
import { settings } from './firebase/remoteConfig';
import { useTheme } from './ui/useTheme';
import { Shell } from './ui/dashboard/Shell';
import { useNavigation } from './ui/dashboard/navigation';
import { Overview, Sessions, EmptyWorkspace } from './ui/dashboard/Workspace';
import { Pipeline } from './ui/dashboard/Pipeline';
import { SystemCheck } from './ui/screens/SystemCheck';
import './ui/dashboard/dashboard.css';
const Lab = lazy(() => import('./ui/screens/Lab'));
export default function App() {
  const { state, dispatch } = useStore();
  const { page, navigate } = useNavigation();
  const [newSession, setNewSession] = useState(false);
  const [phase, setPhase] = useState('');
  const running = useRef(false);
  const [clear, setClear] = useState(false);
  const { dark, toggle: toggleTheme, useSystem, preference } = useTheme();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const main = useRef<HTMLElement>(null);
  const epoch = useRef(0);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);
  async function scan() {
    if (running.current) return;
    try {
      validateDocumentText(state.raw, settings.max_document_chars);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unsupported document.');
      return;
    }
    const run = ++epoch.current;
    running.current = true;
    setBusy(true);
    setPhase('scan');
    setError('');
    setProgress('Finding identifying patterns on this device…');
    try {
      let detections = detectPatterns(state.raw);
      let incomplete = false;
      let kind = state.kind;
      const patternOnly = !localReady();
      if (localReady()) {
        try {
          kind = await classifyLocal(state.raw);
        } catch {
          incomplete = true;
        }
        const local = await detectLocal(state.raw, setProgress);
        detections = [...detections, ...local.detections];
        incomplete ||= local.incomplete;
      }
      if (run !== epoch.current) return;
      if (kind === 'unsupported') {
        dispatch({ type: 'patch', patch: { kind } });
        setError(
          'This looks like unsupported paperwork. Lab reports and medical records are outside this product’s scope.',
        );
        return;
      }
      dispatch({
        type: 'patch',
        patch: {
          detections: mergeDetections(detections),
          patternOnly,
          incomplete,
          kind,
          step: 'flight',
          approved: state.approved,
          approvedCurrent: false,
          outcome: undefined,
        },
      });
      recordWorkflow(
        'Private scan complete',
        `${mergeDetections(detections).length} identifiers detected. ${patternOnly ? 'Pattern-only review.' : 'Patterns and on-device AI.'} ${incomplete ? 'Some passages could not be scanned.' : ''}`,
      );
      navigate('flight');
    } catch {
      setError(
        'Private scanning could not finish. No raw document was sent. Try again.',
      );
    } finally {
      if (run === epoch.current) {
        running.current = false;
        setBusy(false);
        setPhase('');
        setProgress('');
      }
    }
  }
  async function approve(localOnly: boolean) {
    if (
      running.current ||
      (state.step !== 'flight' && state.step !== 'results')
    )
      return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    main.current?.focus();
    const run = ++epoch.current;
    running.current = true;
    setBusy(true);
    setPhase('analysis');
    setError('');
    setProgress(
      localOnly
        ? 'Preparing an on-device explanation…'
        : 'Sending your approved text for analysis…',
    );
    try {
      const doc = redact(state.raw, state.detections);
      const approved = await mintApprovedPayload(doc.text, state.detections);
      dispatch({
        type: 'patch',
        patch: {
          approved: [...state.approved, approved],
          approvedCurrent: true,
        },
      });
      recordWorkflow(
        'Outbound text approved',
        `${approved.text.length} characters. SHA-256 ${approved.sha256}. ${localOnly ? 'Device-only requested.' : 'Cloud analysis authorized.'}`,
      );
      const outcome = await analyze(approved, localOnly);
      if (run === epoch.current) {
        dispatch({
          type: 'patch',
          patch: {
            outcome,
            step: 'results',
            completedAt: Date.now(),
            letterDraft: undefined,
            letterReviewed: false,
            restoreLetter: true,
            completedActions: [],
          },
        });
        recordWorkflow(
          'Analysis received',
          `SDK source ${outcome.source}. ${outcome.data ? 'Structured output; evidence quotes checked locally.' : 'Unstructured response; no verified action plan.'}`,
        );
        navigate('intelligence');
      }
    } catch (e) {
      if (run === epoch.current)
        setError(
          e instanceof Error
            ? e.message
            : 'Analysis could not finish. Your original remains on this device.',
        );
    } finally {
      if (run === epoch.current) {
        running.current = false;
        setBusy(false);
        setPhase('');
        setProgress('');
      }
    }
  }
  function reset(kind: 'clear' | 'new-session') {
    if (running.current) return;
    epoch.current++;
    dispatch({ type: kind });
    clearAudit();
    setError('');
    setClear(false);
    setNewSession(false);
    navigate(kind === 'clear' ? 'overview' : 'new');
  }
  const startNew = () => (state.raw ? setNewSession(true) : navigate('new'));
  const hasResults =
    state.step === 'results' && !!state.outcome && state.approved.length > 0;
  const hasFlight = state.step === 'flight' || state.step === 'results';
  return (
    <Shell
      page={page}
      navigate={navigate}
      busy={busy}
      dark={dark}
      toggleTheme={toggleTheme}
      clear={() => setClear(true)}
    >
      <main id="main" ref={main} tabIndex={-1} className="dashboardMain">
        {import.meta.env.MODE === 'test' && (
          <p className="warning">
            AUTOMATED TEST BUILD · simulated model responses · not real
            inference
          </p>
        )}
        {state.synthetic && page !== 'overview' && page !== 'sessions' && (
          <p className="sampleRibbon">
            Fictional sample · document data and its analytics are synthetic
          </p>
        )}
        {error && (
          <div className="error operationError" role="alert">
            <strong>Analysis needs your attention</strong>
            <p>{error}</p>
            <div className="buttonRow">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => {
                  setError('');
                  navigate(state.step === 'flight' ? 'flight' : 'new');
                }}
              >
                Return to review & retry
              </button>
              <button
                className="textButton"
                onClick={() => navigate('settings')}
                disabled={busy}
              >
                Check connection in Settings
              </button>
            </div>
            <p className="small">
              Retry requires your approval again. No automatic resend from this
              message.
            </p>
          </div>
        )}
        {busy && (
          <div className="processingPanel" role="status">
            <span className="spinner" />
            <div>
              <strong>{progress || 'Running a synthetic diagnostic…'}</strong>
              <p>Keep this tab open. Raw document content stays on-device.</p>
            </div>
            <span className="mono">
              {phase === 'analysis' ? 'APPROVED TEXT' : 'ON THIS DEVICE'}
            </span>
          </div>
        )}
        {busy && phase !== 'diagnostic' && (
          <Pipeline phase={phase} error={error} />
        )}
        <div className="pageContent" key={page}>
          {page === 'overview' && (
            <Overview navigate={navigate} newSession={startNew} />
          )}
          {page === 'new' && (
            <div className="compactIntake">
              <AddDocument
                key={state.session}
                onScan={() => void scan()}
                busy={busy}
              />
            </div>
          )}
          {page === 'sessions' && (
            <Sessions navigate={navigate} newSession={startNew} />
          )}
          {page === 'flight' &&
            (hasFlight ? (
              <FlightCheck
                onApprove={(local) => void approve(local)}
                busy={busy}
              />
            ) : (
              <EmptyWorkspace
                title="Flight Check awaits a document."
                navigate={navigate}
              />
            ))}
          {(['intelligence', 'actions', 'letter'] as string[]).includes(page) &&
            (hasResults ? (
              <Results view={page as 'intelligence' | 'actions' | 'letter'} />
            ) : (
              <EmptyWorkspace
                title="A brief begins with your approval."
                navigate={navigate}
              />
            ))}
          {page === 'ledger' && (
            <>
              <ProofOfPrivacy embedded />
              <Pipeline phase={phase} error={error} />
            </>
          )}
          {page === 'lab' && (
            <>
              <Suspense fallback={<p role="status">Loading Hybrid AI Lab…</p>}>
                <Lab
                  onBusyChange={(value) => {
                    running.current = value;
                    setBusy(value);
                    setPhase(value ? 'diagnostic' : '');
                  }}
                />
              </Suspense>
              <Pipeline phase={phase} />
            </>
          )}
          {page === 'settings' && (
            <section>
              <div className="pageIntro">
                <div>
                  <p className="eyebrow">Privacy & system</p>
                  <h1>A workspace on your terms.</h1>
                </div>
              </div>
              <div className="settingsGrid">
                <section>
                  <h2>Appearance</h2>
                  <p>
                    Current preference: {preference}. Only this preference is
                    saved on this device.
                  </p>
                  <div className="buttonRow">
                    <button className="secondary" onClick={toggleTheme}>
                      {dark
                        ? 'Switch to Confidential Editorial'
                        : 'Switch to Obsidian Vault'}
                    </button>
                    <button
                      className="secondary"
                      onClick={useSystem}
                      disabled={preference === 'system'}
                    >
                      Use system appearance
                    </button>
                  </div>
                  <hr />
                  <h2>Jurisdiction</h2>
                  <label>
                    Document jurisdiction
                    <select
                      value={state.jurisdiction}
                      disabled={busy}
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
                  <p className="small">
                    For other locations, explanations and neutral administrative
                    steps only. Local legal processes are outside scope.
                  </p>
                  <hr />
                  <h2>Session retention</h2>
                  <p>
                    Documents, identifiers, letters, and audit events live only
                    in this tab. Starting another document clears its content.
                    Clearing this workspace also removes coarse session history.
                  </p>
                  <button
                    className="secondary"
                    onClick={() => setClear(true)}
                    disabled={busy}
                  >
                    Clear all session data
                  </button>
                  <p className="small">
                    Downloaded copies and previously transmitted approved text
                    cannot be recalled. App Check and Remote Config exchange
                    service metadata, never your original document.
                  </p>
                </section>
                <SystemCheck />
              </div>
            </section>
          )}
        </div>
      </main>
      {(clear || newSession) && (
        <Modal
          title={
            newSession ? 'Start another document?' : 'Clear this workspace?'
          }
          onClose={() => {
            setClear(false);
            setNewSession(false);
          }}
        >
          <p>
            Your document, identity map, results, and audit will be removed from
            this tab. Copies you downloaded or sent to the cloud cannot be
            recalled.
          </p>
          {newSession && (
            <p>
              Only a completion time, document category, and fictional-sample
              label are retained in this tab. No document content is archived.
            </p>
          )}
          {busy ? (
            <p className="warning">
              An operation is still running. Wait for it to finish before
              clearing this session.
            </p>
          ) : (
            <button
              className="primary"
              onClick={() => reset(newSession ? 'new-session' : 'clear')}
            >
              {newSession ? 'Start new session' : 'Clear session'}
            </button>
          )}
        </Modal>
      )}
    </Shell>
  );
}

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ShieldCheck, Sun, Moon, RotateCcw, LockKeyhole } from 'lucide-react';
import { APP_NAME } from './config/app';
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
import { clearAudit, ledger } from './privacy/audit';
import { validateDocumentText } from './ingest/validateText';
import { settings } from './firebase/remoteConfig';
import { useTheme } from './ui/useTheme';
import { BrandMark } from './ui/components/BrandMark';
const Lab =
  import.meta.env.DEV && import.meta.env.MODE !== 'test'
    ? lazy(() => import('./ui/screens/Lab'))
    : null;
export default function App() {
  const { state, dispatch } = useStore();
  const [proof, setProof] = useState(false);
  const [clear, setClear] = useState(false);
  const [help, setHelp] = useState(false);
  const { dark, toggle: toggleTheme, useSystem, preference } = useTheme();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const main = useRef<HTMLElement>(null);
  const epoch = useRef(0);
  useEffect(() => {
    main.current?.focus();
  }, [state.step]);
  async function scan() {
    try {
      validateDocumentText(state.raw, settings.max_document_chars);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unsupported document.');
      return;
    }
    const run = ++epoch.current;
    setBusy(true);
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
          approved: [],
          outcome: undefined,
        },
      });
    } catch {
      setError(
        'Private scanning could not finish. No raw document was sent. Try again.',
      );
    } finally {
      if (run === epoch.current) {
        setBusy(false);
        setProgress('');
      }
    }
  }
  async function approve(localOnly: boolean) {
    const run = ++epoch.current;
    setBusy(true);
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
        patch: { approved: [...state.approved, approved] },
      });
      const outcome = await analyze(approved, localOnly);
      if (run === epoch.current)
        dispatch({ type: 'patch', patch: { outcome, step: 'results' } });
    } catch (e) {
      if (run === epoch.current)
        setError(
          e instanceof Error
            ? e.message
            : 'Analysis could not finish. Your original remains on this device.',
        );
    } finally {
      if (run === epoch.current) {
        setBusy(false);
        setProgress('');
      }
    }
  }
  const cloudCalls = ledger.filter((e) => e.aiEndpoint && !e.blocked).length;
  return (
    <>
      <a className="skip" href="#main">
        Skip to workspace
      </a>
      <header className="header">
        <button
          className="brand"
          onClick={() => {
            if (state.raw) setClear(true);
          }}
        >
          <span className="brandIcon">
            <BrandMark />
          </span>
          {APP_NAME}
          <span className="brandSub">The private document atelier</span>
        </button>
        <div className="headerActions">
          <button
            className="proofButton"
            aria-label={`Proof of Privacy ${cloudCalls} observed AI requests`}
            onClick={() => setProof(true)}
          >
            <ShieldCheck size={18} />
            <span>Proof of Privacy </span>
            <span className="count">{cloudCalls}</span>
          </button>
          <button
            className="iconButton"
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            onClick={toggleTheme}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button
            className="iconButton"
            aria-label="Clear session"
            onClick={() => setClear(true)}
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </header>
      <div className="workspaceBar">
        <nav aria-label="Document progress">
          <ol className="stepper">
            {[
              ['add', 'Add document'],
              ['flight', 'Flight Check'],
              ['results', 'Action plan'],
            ].map(([id, label], i) => (
              <li
                key={id}
                aria-current={state.step === id ? 'step' : undefined}
              >
                <span>0{i + 1}</span>
                {label}
              </li>
            ))}
          </ol>
        </nav>
        <label className="jurisdiction">
          Jurisdiction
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
      </div>
      <main id="main" ref={main} tabIndex={-1} className="main">
        {import.meta.env.MODE === 'test' && (
          <p className="warning">
            AUTOMATED TEST BUILD · simulated model responses · not real
            inference
          </p>
        )}
        {state.jurisdiction !== 'United States' && (
          <p className="notice">
            We will explain the document and neutral administrative steps only.
            Local legal processes are outside scope.
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {busy && (
          <div className="progress" role="status">
            <span className="spinner" />
            {progress}
            <span className="small">
              Keep this tab open. Raw content stays on-device.
            </span>
          </div>
        )}
        {Lab && location.hash === '#lab' ? (
          <Suspense fallback={<p>Loading Hybrid Lab…</p>}>
            <Lab />
          </Suspense>
        ) : state.step === 'add' ? (
          <AddDocument
            key={state.session}
            onScan={() => void scan()}
            busy={busy}
          />
        ) : state.step === 'flight' ? (
          <FlightCheck onApprove={(local) => void approve(local)} busy={busy} />
        ) : (
          <Results key={state.approved.at(-1)?.sha256} />
        )}
      </main>
      <footer className="footer">
        <span>
          <LockKeyhole size={14} /> In-memory workspace · no document storage
        </span>
        <button className="textButton" onClick={() => setHelp(true)}>
          How it works
        </button>
        <span>Built with Firebase AI Logic · Apache-2.0</span>
      </footer>
      {proof && <ProofOfPrivacy onClose={() => setProof(false)} />}
      {clear && (
        <Modal title="Clear this workspace?" onClose={() => setClear(false)}>
          <p>
            Your document, identity map, results, and audit will be removed from
            this tab. Copies you downloaded or sent to the cloud cannot be
            recalled.
          </p>
          {busy ? (
            <p className="warning">
              An inference operation is still running. Wait for it to finish
              before clearing this session.
            </p>
          ) : (
            <button
              className="primary"
              onClick={() => {
                epoch.current++;
                dispatch({ type: 'clear' });
                clearAudit();
                setError('');
                setClear(false);
              }}
            >
              Clear session
            </button>
          )}
        </Modal>
      )}
      {help && (
        <Modal title="Privacy you can inspect" onClose={() => setHelp(false)}>
          <ol className="explanation">
            <li>
              <strong>Read locally.</strong> Text and PDF extraction happen in
              this tab. With a supported model, Firebase AI Logic runs identity
              detection strictly on-device.
            </li>
            <li>
              <strong>Approve the departure.</strong> Patterns, local AI, and
              your edits replace identifying details. Only approved text crosses
              the application boundary.
            </li>
            <li>
              <strong>Bring the answer home.</strong> Evidence is checked
              against approved text. Known placeholders are restored locally.
            </li>
          </ol>
          <p>
            Detection is imperfect. Context can identify you even after
            redaction. App Check and Remote Config exchange service metadata;
            they do not receive your document.
          </p>
          <hr />
          <p className="small">
            Appearance:{' '}
            {preference === 'system'
              ? 'follows your device'
              : `${preference} theme`}
            . Only this preference is saved; your document is not.
          </p>
          <button
            className="secondary"
            onClick={useSystem}
            disabled={preference === 'system'}
          >
            Use system appearance
          </button>
        </Modal>
      )}
    </>
  );
}

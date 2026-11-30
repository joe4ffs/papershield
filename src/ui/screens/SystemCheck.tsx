import { useEffect, useState } from 'react';
import { Cpu, ShieldCheck, Cloud, Monitor } from 'lucide-react';
import { deviceStatus, type DeviceStatus } from '../../ai/deviceModel';
import { initializeDevice, localReady } from '../../ai/localRaw';
import { configured, checkAppCheck } from '../../firebase/init';
import { loadRemoteConfig } from '../../firebase/remoteConfig';
import { audit } from '../../privacy/audit';
import { useAudit } from '../useAudit';
let lastVerifiedAt: number | undefined;
export function SystemCheck() {
  useAudit();
  const [status, setStatus] = useState<DeviceStatus>('unavailable');
  const [progress, setProgress] = useState<number>();
  const [appCheck, setAppCheck] = useState(
    lastVerifiedAt ? 'Verified' : configured ? 'Not checked' : 'Setup needed',
  );
  const [localError, setLocalError] = useState('');
  const [connectionError, setConnectionError] = useState('');
  useEffect(() => {
    void deviceStatus().then(setStatus);
  }, []);
  async function enable() {
    setLocalError('');
    setProgress(0);
    try {
      await initializeDevice(setProgress);
      setStatus('available');
    } catch {
      setLocalError(
        'Local model could not start. Check Firebase setup, Chrome flag, storage, and device support. Pattern-only review remains available.',
      );
    } finally {
      setProgress(undefined);
    }
  }
  async function check() {
    setConnectionError('');
    setAppCheck('Checking…');
    try {
      await checkAppCheck();
      lastVerifiedAt = Date.now();
      setAppCheck('Verified');
      await loadRemoteConfig();
    } catch {
      lastVerifiedAt = undefined;
      setAppCheck('Verification failed');
      setConnectionError(
        import.meta.env.DEV
          ? 'App Check could not verify. Register the development token locally or check the Firebase provider configuration. No document was sent.'
          : 'The secure connection could not be verified. Check your connection and try again in a normal browser window. No document was sent.',
      );
    }
  }
  const localLabel =
    progress !== undefined
      ? `Preparing ${Math.round(progress * 100)}%`
      : localReady()
        ? 'Ready'
        : status;
  const cloudLabel = audit.some((e) => e.ok && e.actualSource === 'IN_CLOUD')
    ? 'Cloud response verified'
    : configured
      ? 'Configured · inference untested'
      : 'Not configured';
  const tone = (good: boolean, warn = false) =>
    good ? 'ok' : warn ? 'warn' : '';
  return (
    <section className="card system" aria-label="System check">
      <div className="cardHead">
        <div>
          <p className="eyebrow">System check</p>
          <h2 className="systemTitle">Your private workspace</h2>
        </div>
        <span className="iconChip eucalyptus">
          <Cpu size={16} />
        </span>
      </div>
      <dl>
        <div>
          <dt>
            <Monitor size={15} /> Browser
          </dt>
          <dd>
            <span
              className={`pill ${tone(/Chrome\/(\d+)/.test(navigator.userAgent))}`}
            >
              {/Chrome\/(\d+)/.test(navigator.userAgent)
                ? 'Chrome detected'
                : 'Local AI needs Chrome Desktop'}
            </span>
          </dd>
        </div>
        <div>
          <dt>
            <Cpu size={15} /> Local model
          </dt>
          <dd>
            <span
              className={`pill ${tone(localReady(), progress !== undefined)}`}
            >
              {localLabel}
            </span>
          </dd>
        </div>
        <div>
          <dt>
            <Cloud size={15} /> Firebase
          </dt>
          <dd>
            <span className={`pill ${tone(cloudLabel.startsWith('Cloud'))}`}>
              {cloudLabel}
            </span>
          </dd>
        </div>
        <div>
          <dt>
            <ShieldCheck size={15} /> App Check
          </dt>
          <dd>
            <span
              className={`pill ${appCheck === 'Verified' ? 'ok' : appCheck === 'Verification failed' ? 'danger' : ''}`}
            >
              {appCheck}
            </span>
          </dd>
        </div>
      </dl>
      {progress !== undefined && (
        <div className="systemProgress" aria-hidden="true">
          <i style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
      {lastVerifiedAt && (
        <p className="small">
          App Check last verified at{' '}
          {new Date(lastVerifiedAt).toLocaleTimeString()}. Each cloud request is
          checked again by the service.
        </p>
      )}
      <div className="systemActions">
        <button
          className="secondary"
          onClick={() => void enable()}
          disabled={progress !== undefined || localReady()}
        >
          {progress !== undefined && <span className="spinner" />}
          {progress !== undefined
            ? 'Preparing local model…'
            : localReady()
              ? 'Private model enabled'
              : 'Enable private mode'}
        </button>
        <button
          className="textButton"
          onClick={() => void check()}
          disabled={!configured || appCheck === 'Checking…'}
        >
          Verify connection
        </button>
      </div>
      <p className="small">
        Local AI is optional for reviewing text. A first download can take
        several minutes.
      </p>
      {localError && (
        <p role="status" className="warning">
          {localError}
        </p>
      )}
      {connectionError && (
        <p role="status" className="warning">
          {connectionError}
        </p>
      )}
      <details>
        <summary>Setup & compatibility</summary>
        <p className="small">
          Chrome Desktop 139+, the multimodal Prompt API flag, and a supported
          device are needed. Chrome documents 22 GB free profile storage; CPU
          inference needs 16 GB RAM and 4 cores, or a GPU with more than 4 GB
          VRAM.
        </p>
        <p className="small break mono">
          chrome://flags/#prompt-api-for-gemini-nano-multimodal-input
        </p>
        <a
          href="https://developer.chrome.com/docs/ai/get-started"
          target="_blank"
          rel="noreferrer"
        >
          Chrome setup reference
        </a>
      </details>
    </section>
  );
}

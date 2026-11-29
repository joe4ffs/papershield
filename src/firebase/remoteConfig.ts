import {
  getRemoteConfig,
  fetchAndActivate,
  getString,
  getBoolean,
  getNumber,
} from 'firebase/remote-config';
import { firebaseApp, configured } from './init';
export const settings = {
  cloud_model_name: 'gemini-3.5-flash-lite',
  chunk_size_chars: 1800,
  max_image_edge_px: 1280,
  kill_switch_cloud: false,
  prompt_version: 1,
  max_document_chars: 20000,
};
export let remoteStatus = 'Defaults · not fetched';
let pending: Promise<void> | undefined;
let lastAttempt = 0;
export async function loadRemoteConfig() {
  if (!configured || import.meta.env.MODE === 'test') return;
  if (pending) return pending;
  if (Date.now() - lastAttempt < (import.meta.env.DEV ? 60000 : 3600000))
    return;
  lastAttempt = Date.now();
  pending = fetchSettings().finally(() => {
    pending = undefined;
  });
  return pending;
}
async function fetchSettings() {
  remoteStatus = 'Fetching';
  try {
    const rc = getRemoteConfig(firebaseApp());
    rc.defaultConfig = { ...settings };
    rc.settings.minimumFetchIntervalMillis = import.meta.env.DEV ? 0 : 3600000;
    rc.settings.fetchTimeoutMillis = 5000;
    await fetchAndActivate(rc);
    // Remote configuration cannot expand privacy or input-size limits.
    const model = getString(rc, 'cloud_model_name');
    if (model === 'gemini-3.5-flash-lite') settings.cloud_model_name = model;
    settings.kill_switch_cloud = getBoolean(rc, 'kill_switch_cloud');
    settings.chunk_size_chars = Math.max(
      500,
      Math.min(1800, getNumber(rc, 'chunk_size_chars') || 1800),
    );
    settings.max_document_chars = Math.max(
      1000,
      Math.min(20000, getNumber(rc, 'max_document_chars') || 20000),
    );
    settings.max_image_edge_px = Math.max(
      512,
      Math.min(1280, getNumber(rc, 'max_image_edge_px') || 1280),
    );
    remoteStatus = 'Fetched';
  } catch {
    remoteStatus = 'Fetch unavailable · safe defaults';
  }
}

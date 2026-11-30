import { lane, modes } from './lanes';
import { assertApproved, type ApprovedPayload } from '../privacy/leakCheck';
import { withApprovedNetwork } from '../privacy/networkGuard';
import { record, type InferenceSource } from '../privacy/audit';
import { settings, loadRemoteConfig } from '../firebase/remoteConfig';
import { analysisInstructions } from './prompts';
import { actualSource } from './source';
import { inferenceFailure } from './failure';
export async function runBoundary(
  payload: ApprovedPayload,
  id:
    | 'CLOUD_REASONING'
    | 'LOCAL_FIRST_REDACTED'
    | 'CLOUD_ONLY' = 'CLOUD_REASONING',
  retryJSON = false,
  scope: 'document' | 'diagnostic' = 'document',
) {
  assertApproved(payload);
  await loadRemoteConfig();
  if (settings.kill_switch_cloud) throw new Error('CloudDisabled');
  const start = performance.now();
  const prompt = `${analysisInstructions}${retryJSON ? '\nReturn valid JSON only.' : ''}\nDOCUMENT TEXT (redacted):\n"""\n${payload.text}\n"""`;
  return withApprovedNetwork(
    payload,
    prompt,
    async () => {
      try {
        if (import.meta.env.MODE === 'test') {
          const response = await (
            await import('./mockProvider')
          ).mockCloud(prompt);
          record({
            scope,
            stage: 'cloud_analysis',
            requestedMode: modes[id],
            actualSource: response.source,
            durationMs: performance.now() - start,
            inputChars: payload.text.length,
            ok: true,
            payloadSha256: payload.sha256,
          });
          return response;
        }
        const result = await lane(id, true).generateContent(prompt);
        const source: InferenceSource = actualSource(
          result.response.inferenceSource,
        );
        record({
          scope,
          stage: 'cloud_analysis',
          requestedMode: modes[id],
          actualSource: source,
          durationMs: performance.now() - start,
          inputChars: payload.text.length,
          ok: true,
          payloadSha256: payload.sha256,
        });
        return { text: result.response.text(), source };
      } catch (error) {
        const failure = inferenceFailure(error);
        record({
          scope,
          stage: 'cloud_analysis',
          requestedMode: modes[id],
          actualSource: 'unknown',
          durationMs: performance.now() - start,
          inputChars: payload.text.length,
          ok: false,
          errorKind: failure.kind,
          payloadSha256: payload.sha256,
        });
        throw failure;
      }
    },
    scope,
  );
}

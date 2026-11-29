import {
  getAI,
  GoogleAIBackend,
  getGenerativeModel,
  InferenceMode,
  type GenerativeModel,
} from 'firebase/ai';
import { firebaseApp } from '../firebase/init';
import { settings } from '../firebase/remoteConfig';
import { firebaseAnalysisSchema } from './schemas';
export type Lane =
  'LOCAL_RAW' | 'CLOUD_REASONING' | 'LOCAL_FIRST_REDACTED' | 'CLOUD_ONLY';
export const modes = {
  LOCAL_RAW: InferenceMode.ONLY_ON_DEVICE,
  CLOUD_REASONING: InferenceMode.PREFER_IN_CLOUD,
  LOCAL_FIRST_REDACTED: InferenceMode.PREFER_ON_DEVICE,
  CLOUD_ONLY: InferenceMode.ONLY_IN_CLOUD,
};
const models = new Map<string, GenerativeModel>();
export function lane(
  id: Lane,
  structured = false,
  multimodal = false,
  responseConstraint?: object,
) {
  const key = `${id}:${structured}:${multimodal}:${settings.cloud_model_name}:${JSON.stringify(responseConstraint)}`;
  const existing = models.get(key);
  if (existing) return existing;
  const ai = getAI(firebaseApp(), { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(
    ai,
    {
      mode: modes[id],
      onDeviceParams: {
        ...(responseConstraint
          ? { promptOptions: { responseConstraint } }
          : {}),
        createOptions: {
          expectedInputs: [
            { type: 'text', languages: ['en'] },
            ...(multimodal ? [{ type: 'image' as const }] : []),
          ],
          expectedOutputs: [{ type: 'text', languages: ['en'] }],
        },
      },
      inCloudParams: {
        model: settings.cloud_model_name,
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 5000,
          ...(structured
            ? {
                responseMimeType: 'application/json',
                responseSchema: firebaseAnalysisSchema,
              }
            : {}),
        },
      },
    },
    { timeout: 60000 },
  );
  models.set(key, model);
  return model;
}

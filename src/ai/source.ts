import { InferenceSource as SDKSource } from 'firebase/ai';
import type { InferenceSource } from '../privacy/audit';
export function actualSource(value: unknown): InferenceSource {
  return value === SDKSource.ON_DEVICE
    ? 'ON_DEVICE'
    : value === SDKSource.IN_CLOUD
      ? 'IN_CLOUD'
      : 'unknown';
}

export type DeviceStatus =
  'available' | 'downloadable' | 'downloading' | 'unavailable';
interface StatusAPI {
  availability(options?: unknown): Promise<DeviceStatus>;
}
export async function deviceStatus(): Promise<DeviceStatus> {
  const api = (globalThis as typeof globalThis & { LanguageModel?: StatusAPI })
    .LanguageModel;
  try {
    return api
      ? await api.availability({
          expectedInputs: [{ type: 'text', languages: ['en'] }],
          expectedOutputs: [{ type: 'text', languages: ['en'] }],
        })
      : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

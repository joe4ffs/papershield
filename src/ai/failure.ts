export class InferenceFailure extends Error {
  constructor(
    public readonly kind: string,
    message: string,
  ) {
    super(message);
    this.name = 'InferenceFailure';
  }
}
export function inferenceFailure(error: unknown): InferenceFailure {
  if (error instanceof InferenceFailure) return error;
  const e =
    error && typeof error === 'object'
      ? (error as { code?: unknown; message?: unknown; name?: unknown })
      : {};
  const detail = `${String(e.code ?? '')} ${String(e.name ?? '')} ${String(e.message ?? '')}`;
  if (/429|quota|resource.exhausted/i.test(detail))
    return new InferenceFailure(
      'QuotaExceeded',
      'The cloud quota is temporarily exhausted. Wait before retrying, or use an enabled on-device model.',
    );
  if (/403|401|app.?check|attestation|unauth|permission.denied/i.test(detail))
    return new InferenceFailure(
      'AttestationRejected',
      'The secure cloud connection was rejected. Verify the connection in Settings, then retry in a normal browser window.',
    );
  if (/timeout|timed.out|abort/i.test(detail))
    return new InferenceFailure(
      'RequestTimeout',
      'The analysis request timed out. Check your connection and retry, or choose on-device analysis.',
    );
  if (/FirebaseSetup|AppCheckSetup|api.key|404|model.not.found/i.test(detail))
    return new InferenceFailure(
      'ConfigurationRequired',
      'The AI service configuration is unavailable. Check connection status in Settings.',
    );
  if (/fetch|network|offline/i.test(detail))
    return new InferenceFailure(
      'NetworkUnavailable',
      'The cloud could not be reached. Check your connection, or enable the local model for offline analysis.',
    );
  return new InferenceFailure(
    'CloudInferenceFailed',
    'The AI service could not complete analysis. Try again or choose the on-device option.',
  );
}

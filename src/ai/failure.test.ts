import { expect, it } from 'vitest';
import { inferenceFailure } from './failure';
it.each([
  ['429 resource exhausted', 'QuotaExceeded'],
  ['403 App attestation failed', 'AttestationRejected'],
  ['request timed out', 'RequestTimeout'],
  ['404 model not found', 'ConfigurationRequired'],
  ['Failed to fetch', 'NetworkUnavailable'],
  ['unexpected response', 'CloudInferenceFailed'],
])('classifies %s without disclosing upstream details', (message, kind) => {
  const failure = inferenceFailure(new Error(message + ' PRIVATE_USER_VALUE'));
  expect(failure.kind).toBe(kind);
  expect(failure.message).not.toContain('PRIVATE_USER_VALUE');
  expect(inferenceFailure(failure)).toBe(failure);
});

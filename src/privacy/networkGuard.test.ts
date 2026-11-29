import { beforeAll, it, expect, vi } from 'vitest';
import { installNetworkGuard, withApprovedNetwork } from './networkGuard';
import { mintApprovedPayload } from './leakCheck';
import { ledger } from './audit';
const sent = vi.fn(async () => new Response('{}'));
beforeAll(() => {
  globalThis.fetch = sent;
  installNetworkGuard();
});
it('blocks AI endpoint requests without an approval', async () => {
  await expect(
    fetch('https://firebasevertexai.googleapis.com/v1/test', {
      method: 'POST',
      body: '{}',
    }),
  ).rejects.toThrow('PrivacyTripwireError');
  expect(sent).not.toHaveBeenCalled();
  expect(ledger.at(-1)?.blocked).toBe(true);
});
it('permits metadata fetches without document permission', async () => {
  await fetch('https://firebaseinstallations.googleapis.com/v1/test');
  expect(sent).toHaveBeenCalledOnce();
});
it('permits only the exact authorized prompt, not appended content or image parts', async () => {
  const payload = await mintApprovedPayload('[PERSON_1] safe', []);
  const prompt = 'STATIC\n' + payload.text;
  await withApprovedNetwork(payload, prompt, async () => {
    const request = (parts: unknown[]) =>
      fetch('https://firebasevertexai.googleapis.com/v1/test', {
        method: 'POST',
        body: JSON.stringify({ contents: [{ role: 'user', parts }] }),
      });
    await expect(request([{ text: prompt + ' RAW LEAK' }])).rejects.toThrow(
      'PrivacyTripwirePayloadError',
    );
    await expect(
      request([{ text: prompt }, { inlineData: { data: 'RAW' } }]),
    ).rejects.toThrow('PrivacyTripwirePayloadError');
    await request([{ text: prompt }]);
  });
  expect(ledger.at(-1)?.approvedHash).toBe(payload.sha256);
  await expect(
    fetch('https://firebasevertexai.googleapis.com/v1/test'),
  ).rejects.toThrow('PrivacyTripwireError');
});
it('blocks extra system instructions and records malformed requests as blocked', async () => {
  const payload = await mintApprovedPayload('safe document', []);
  await withApprovedNetwork(payload, payload.text, async () => {
    await expect(
      fetch('https://firebasevertexai.googleapis.com/v1/test', {
        method: 'POST',
        body: JSON.stringify({
          contents: [{ parts: [{ text: payload.text }] }],
          systemInstruction: { parts: [{ text: 'unapproved identity' }] },
        }),
      }),
    ).rejects.toThrow('PrivacyTripwirePayloadError');
    await expect(
      fetch('https://firebasevertexai.googleapis.com/v1/test', {
        method: 'POST',
        body: 'not JSON',
      }),
    ).rejects.toThrow('PrivacyTripwireBodyError');
    expect(ledger.at(-1)?.blocked).toBe(true);
  });
});
it.each(['null', '[]', '42'])(
  'records non-object JSON %s as blocked',
  async (body) => {
    const payload = await mintApprovedPayload('safe document', []);
    await withApprovedNetwork(payload, payload.text, async () => {
      await expect(
        fetch('https://firebasevertexai.googleapis.com/v1/test', {
          method: 'POST',
          body,
        }),
      ).rejects.toThrow('PrivacyTripwireBodyError');
      expect(ledger.at(-1)?.blocked).toBe(true);
    });
  },
);

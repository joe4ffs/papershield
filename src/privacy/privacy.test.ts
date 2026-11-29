import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { detectPatterns, detection, luhn } from './patterns';
import { mergeDetections } from './merge';
import { redact } from './redact';
import { rehydrate } from './rehydrate';
import {
  assertNoLeak,
  mintApprovedPayload,
  assertApproved,
  type ApprovedPayload,
} from './leakCheck';
import { chunk } from '../ingest/chunk';
const positives: [string, string][] = [
  ['EMAIL', 'hello@example.com'],
  ['EMAIL', 'first.last+tag@example.org'],
  ['EMAIL', 'A_B@Example.co.uk'],
  ['EMAIL', 'user123@example.net'],
  ['PHONE', '(202) 555-0142'],
  ['PHONE', '202-555-0142'],
  ['PHONE', '202.555.0142'],
  ['PHONE', '202 555 0142'],
  ['PHONE', '+1 (202) 555-0142'],
  ['PHONE', '1-202-555-0142'],
  ['PHONE', '(202) 555-0142 ext. 123'],
  ['PHONE', '(202) 555-0142 x45'],
  ['PHONE', '555-0142'],
  ['SSN', '123-45-6789'],
  ['OTHER', '***-**-1234'],
  ['CARD', '4111 1111 1111 1111'],
  ['CARD', '4012888888881881'],
  ['CARD', '378282246310005'],
  ['CARD', '5555-5555-5555-4444'],
  ['DOB', 'DOB: 04/18/1988'],
  ['DOB', 'Date of Birth: 1988-04-18'],
  ['DOB', 'Born: 4.18.1988'],
  ['DOB', 'Birth Date: 04/18/88'],
  ['ID', 'Member ID: RBH-482910'],
  ['ID', 'Policy: ABC12345'],
  ['ID', 'Group # G12345'],
  ['ID', 'Claim No. CLM-739204'],
  ['ID', 'Case: C12345'],
  ['ID', 'Reference: REF12345'],
  ['ID', 'Account: ACCT-209184'],
  ['ID', 'Acct: 123456'],
  ['ID', 'Patient ID: PAT12345'],
  ['ID', 'Customer: CUST12345'],
  ['ID', 'Subscriber ID: S12345'],
  ['ADDRESS', '123 Example Street'],
  ['ADDRESS', '123 Example St'],
  ['ADDRESS', '42 Fictional Road'],
  ['ADDRESS', '800 Fictional Avenue'],
  ['ADDRESS', '77 Fictional Lane, Unit 2C'],
  ['ADDRESS', '90 Fictional Drive'],
  ['ADDRESS', 'Sampletown, CA 90210'],
  ['ADDRESS', 'Sampletown, CA 90210-1234'],
  ['PERSON', 'Patient: Jordan Example'],
  ['PERSON', 'Dear Jordan Example,'],
  ['PERSON', 'Tenant: Sam Example'],
  ['PERSON', 'Sincerely,\nTaylor Example'],
  ['PERSON', 'Guarantor: Casey Example'],
  ['PERSON', 'Name: Avery Example'],
  ['PERSON', 'Member: Jordan Example'],
  ['PERSON', 'Insured: Avery Example'],
  ['PERSON', 'Resident: Sam Example'],
  ['PERSON', 'Attn: Jordan Example'],
];
const negatives = [
  '$1,240.00',
  '$315.00',
  'Service date: 10/28/2026',
  'Notice date: November 12, 2026',
  'within 180 days',
  'CPT 99213',
  'Denial code: PA-01',
  'Prior authorization was not obtained.',
  'Pay by December 2, 2026',
  '4111111111111112',
  '0000000000000000',
  'Member ID: ABCDE',
  'Medical bill',
  'Insurance payment: $100.00',
  'Lease section 8.2',
  '20 pages',
];
describe('identifier patterns', () => {
  it.each(positives)('detects %s in %s', (type, text) =>
    expect(detectPatterns(text).some((d) => d.type === type)).toBe(true),
  );
  it.each(negatives)('preserves reasoning context: %s', (text) =>
    expect(detectPatterns(text)).toEqual([]),
  );
  it('validates card checksums', () => {
    expect(luhn('4111-1111-1111-1111')).toBe(true);
    expect(luhn('4111-1111-1111-1112')).toBe(false);
  });
});
describe('redaction invariants', () => {
  it('locates every case and whitespace variant', () => {
    const text = 'Jordan Example\nJORDAN   EXAMPLE';
    const d = detection(text, 'Jordan Example', 'PERSON');
    expect(d.occurrences).toHaveLength(2);
    expect(redact(text, mergeDetections([d])).text).toBe(
      '[PERSON_1]\n[PERSON_1]',
    );
  });
  it('resolves overlap longest first', () => {
    const text = '123 Example Street';
    const ds = mergeDetections([
      detection(text, text, 'ADDRESS'),
      detection(text, 'Example', 'PERSON'),
    ]);
    expect(redact(text, ds).text).toBe('[ADDRESS_1]');
  });
  it('deduplicates normalized values and keeps pattern source', () => {
    const text = 'Jordan Example';
    const ds = mergeDetections([
      detection(text, text, 'PERSON', 'local_ai'),
      detection(text, text, 'PERSON'),
    ]);
    expect(ds).toHaveLength(1);
    expect(ds[0]?.source).toBe('pattern');
  });
  it.each(['insurance-denial', 'medical-bill', 'rental-notice'])(
    'round-trips sample %s',
    (id) => {
      const text = readFileSync(`public/samples/${id}.txt`, 'utf8');
      const doc = redact(text, mergeDetections(detectPatterns(text)));
      expect(rehydrate(doc.text, doc.map).text).toBe(text);
      assertNoLeak(doc.text, doc.detections);
    },
  );
  it('reports unknown placeholders and fill markers', () => {
    const out = rehydrate('[PERSON_99] <<FILL: date>>', { byPlaceholder: {} });
    expect(out.unresolved).toEqual(['[PERSON_99]']);
    expect(out.fill).toHaveLength(1);
  });
  it.each(['Jordan Example', 'JORDAN   EXAMPLE', 'Jor\u200bdan Example'])(
    'blocks normalized leak %s',
    (text) => {
      const d = detection('Jordan Example', 'Jordan Example', 'PERSON');
      d.placeholder = '[PERSON_1]';
      expect(() => assertNoLeak(text, [d])).toThrow('[PERSON_1]');
    },
  );
  it('blocks reformatted numeric identifiers', () => {
    expect(() =>
      assertNoLeak('2025550142', [
        detection('(202) 555-0142', '(202) 555-0142', 'PHONE'),
      ]),
    ).toThrow();
  });
  it('respects explicitly disabled detection', () => {
    const d = detection('Jordan Example', 'Jordan Example', 'PERSON');
    d.enabled = false;
    expect(() => assertNoLeak('Jordan Example', [d])).not.toThrow();
  });
  it('mints frozen approvals and rejects forged objects', async () => {
    const p = await mintApprovedPayload('safe text', []);
    expect(p.sha256).toHaveLength(64);
    expect(Object.isFrozen(p)).toBe(true);
    expect(() => assertApproved(p)).not.toThrow();
    expect(() => assertApproved({ ...p } as ApprovedPayload)).toThrow();
  });
  it('chunks with overlap and no missing text', () => {
    const text = 'word '.repeat(1000);
    const parts = chunk(text);
    expect(parts.every((p) => p.text.length <= 1800)).toBe(true);
    for (let i = 0; i < text.length; i++)
      expect(
        parts.some((p) => i >= p.start && i < p.start + p.text.length),
      ).toBe(true);
  });
});

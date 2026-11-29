import { it, expect } from 'vitest';
import { validateDocumentText } from './validateText';
it.each([
  'LAB REPORT\nHemoglobin: 12',
  'Medical record\nDiagnosis',
  'Discharge summary\nInstructions',
  'Prescription\nDosage',
])('blocks unsupported clinical input %s', (text) =>
  expect(() => validateDocumentText(text)).toThrow('not supported'),
);
it('rejects collision with reserved placeholders', () =>
  expect(() => validateDocumentText('Patient [PERSON_1]')).toThrow('reserved'));
it('preserves administrative references to clinical services', () =>
  expect(() =>
    validateDocumentText('Medical bill\nLaboratory test charge: $45.00'),
  ).not.toThrow());
it('honors a reduced remote document limit', () =>
  expect(() => validateDocumentText('x'.repeat(1001), 1000)).toThrow(
    '1,000-character',
  ));
it('remote settings cannot expand the hard document limit', () =>
  expect(() => validateDocumentText('x'.repeat(20001), 50000)).toThrow(
    '20,000-character',
  ));

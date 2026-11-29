import { MAX_DOCUMENT_CHARS } from '../config/app';
import { placeholderRegex } from '../privacy/rehydrate';
export function validateDocumentText(
  text: string,
  maximum = MAX_DOCUMENT_CHARS,
) {
  const limit = Math.min(MAX_DOCUMENT_CHARS, maximum);
  if (!text.trim()) throw new Error('Add some document text first.');
  if (text.length > limit)
    throw new Error(
      `This document exceeds the ${limit.toLocaleString('en-US')}-character limit.`,
    );
  if (new RegExp(placeholderRegex).test(text))
    throw new Error(
      'This text contains reserved redaction markers such as [PERSON_1]. Start with the original text, or remove those existing markers before review.',
    );
  if (
    /^\s*(?:lab(?:oratory)? (?:report|results)|clinical (?:record|notes)|medical record|discharge summary|prescription)\b/im.test(
      text,
    )
  )
    throw new Error(
      'Clinical records, lab reports, prescriptions and discharge summaries are not supported. This desk is for administrative bills, denials and rental notices.',
    );
}

import type {
  Detection,
  DetectionSource,
  EntityType,
  Occurrence,
} from './types';
export const normalize = (s: string) =>
  s
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function occurrences(text: string, value: string): Occurrence[] {
  if (!value.trim()) return [];
  const regex = new RegExp(
    value.trim().split(/\s+/).map(escape).join('\\s+'),
    'gi',
  );
  return [...text.matchAll(regex)].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
  }));
}
export function detection(
  text: string,
  value: string,
  type: EntityType,
  source: DetectionSource = 'pattern',
): Detection {
  return {
    id: `${type}:${normalize(value)}`,
    type,
    value,
    source,
    occurrences: occurrences(text, value),
    enabled: true,
    placeholder: '',
  };
}
export function luhn(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19 || /^(\d)\1+$/.test(digits))
    return false;
  let sum = 0;
  [...digits].reverse().forEach((d, i) => {
    let n = Number(d);
    if (i % 2) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  });
  return sum % 10 === 0;
}
const name = "([A-Z][a-zA-Z'-]+(?:[ \\t]+[A-Z][a-zA-Z'-]+){0,3})";
const rules: {
  type: EntityType;
  regex: RegExp;
  group?: number;
  validate?: (s: string) => boolean;
}[] = [
  { type: 'EMAIL', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  {
    type: 'PHONE',
    regex:
      /(?<!\d)(?:\+?1[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}(?:\s*(?:ext\.?|x)\s*\d{1,6})?(?!\d)/gi,
  },
  { type: 'PHONE', regex: /\b555[ .-]01\d{2}\b/g },
  { type: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { type: 'OTHER', regex: /\*{3}-\*{2}-\d{4}\b/g },
  { type: 'CARD', regex: /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g, validate: luhn },
  {
    type: 'DOB',
    regex:
      /\b(?:DOB|Date of Birth|Born|Birth Date)[^\n\d]{0,25}(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}|[A-Z][a-z]+ \d{1,2},? \d{4})/gi,
    group: 1,
  },
  {
    type: 'ID',
    regex:
      /\b(?:Member ID|Patient ID|Policy(?: Number)?|Group(?: Number)?|Claim(?: Number)?|Case|Reference|Account(?: Number)?|Acct|Customer|Subscriber(?: ID)?)\s*(?:#|:|No\.?)\s*([A-Z0-9][A-Z0-9-]{4,})/gi,
    group: 1,
    validate: (s) => /\d/.test(s),
  },
  {
    type: 'ADDRESS',
    regex:
      /\b\d{1,6}[ \t]+[A-Z0-9][A-Z0-9 .'-]{1,60}?\b(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Place|Pl)\b\.?(?:[ ,]+(?:Apt|Unit|Suite|#)\s*[A-Z0-9-]+)?/gi,
  },
  {
    type: 'ADDRESS',
    regex: /\b[A-Z][a-z]+(?: [A-Z][a-z]+)*,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/g,
  },
  {
    type: 'OTHER',
    regex: /https?:\/\/[^\s<>]+(?:\?[^\s<>]+|\/[A-Za-z0-9_-]{20,})/gi,
  },
  {
    type: 'PERSON',
    regex: new RegExp(
      '(?:^|\\n|\\b)(?:Patient|Member|Insured|Subscriber|Tenant|Resident|Guarantor|Name|Dear|Attn|Re|Sincerely)[,: \\t]+(?:\\r?\\n)?' +
        name,
      'g',
    ),
  },
];
export function detectPatterns(text: string): Detection[] {
  const result: Detection[] = [];
  for (const rule of rules)
    for (const match of text.matchAll(new RegExp(rule.regex))) {
      const value = match[rule.group ?? (rule.type === 'PERSON' ? 1 : 0)];
      if (
        value &&
        !(
          rule.type === 'PERSON' &&
          /^(ID|Services|Number|Responsibility)$/i.test(value)
        ) &&
        (!rule.validate || rule.validate(value))
      )
        result.push(detection(text, value, rule.type));
    }
  return result;
}

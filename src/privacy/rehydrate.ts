import type { RedactionMap } from './types';
export const placeholderRegex =
  /\[(?:PERSON|ADDRESS|PHONE|EMAIL|DOB|ID|ACCOUNT|ORG|SSN|CARD|OTHER)_\d+\]/g;
export function rehydrate(text: string, map: RedactionMap) {
  const unresolved: string[] = [];
  const restored = text.replace(placeholderRegex, (p) => {
    const value = map.byPlaceholder[p];
    if (value === undefined) unresolved.push(p);
    return value ?? p;
  });
  return {
    text: restored,
    unresolved: [...new Set(unresolved)],
    fill: [...text.matchAll(/<<FILL:[^>]+>>/g)].map((m) => m[0]),
  };
}

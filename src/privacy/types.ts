export const entityTypes = [
  'PERSON',
  'ADDRESS',
  'PHONE',
  'EMAIL',
  'DOB',
  'ID',
  'ACCOUNT',
  'ORG',
  'SSN',
  'CARD',
  'OTHER',
] as const;
export type EntityType = (typeof entityTypes)[number];
export type DetectionSource = 'pattern' | 'local_ai' | 'user';
export interface Occurrence {
  start: number;
  end: number;
}
export interface Detection {
  id: string;
  type: EntityType;
  value: string;
  occurrences: Occurrence[];
  source: DetectionSource;
  enabled: boolean;
  placeholder: string;
  isMe?: boolean;
}
export interface RedactionMap {
  byPlaceholder: Record<string, string>;
}
export interface RedactedDoc {
  text: string;
  map: RedactionMap;
  detections: Detection[];
}

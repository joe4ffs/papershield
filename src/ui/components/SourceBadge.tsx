import { Cloud, Cpu, HelpCircle } from 'lucide-react';
import type { InferenceSource } from '../../privacy/audit';
export function SourceBadge({ source }: { source: InferenceSource }) {
  const Icon =
    source === 'ON_DEVICE' ? Cpu : source === 'IN_CLOUD' ? Cloud : HelpCircle;
  return (
    <span
      className={`source ${source === 'IN_CLOUD' ? 'cloud' : source === 'unknown' ? 'unknown' : ''}`}
    >
      <Icon size={15} />
      {source === 'ON_DEVICE'
        ? 'On-device'
        : source === 'IN_CLOUD'
          ? 'Cloud'
          : 'Source unverified'}
    </span>
  );
}

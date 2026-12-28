import { TYPE_LABELS } from '../lib/format';
import type { MediaType } from '../types';

export function TypeBadge({ type, className = '' }: { type: MediaType; className?: string }) {
  return (
    <span className={`type-badge type-badge--${type} ${className}`.trim()}>
      <span className="type-badge__dot" aria-hidden="true" />
      {TYPE_LABELS[type]}
    </span>
  );
}

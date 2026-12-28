import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  secondary?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ icon: Icon, title, message, actionLabel, onAction, secondary, compact = false }: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <span className="empty-state__icon" aria-hidden="true">
        <Icon size={28} strokeWidth={1.7} />
      </span>
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__message">{message}</p>
      {(actionLabel || secondary) && (
        <div className="empty-state__actions">
          {actionLabel && onAction && (
            <button type="button" className="btn btn--primary" onClick={onAction}>
              {actionLabel}
            </button>
          )}
          {secondary}
        </div>
      )}
    </div>
  );
}

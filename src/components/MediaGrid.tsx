import type { Title } from '../types';
import { MediaCard } from './MediaCard';

interface MediaGridProps {
  titles: readonly Title[];
  isSaved: (titleId: string) => boolean;
  onOpen: (title: Title) => void;
  onToggleSave: (title: Title) => void;
  className?: string;
}

export function MediaGrid({ titles, isSaved, onOpen, onToggleSave, className = '' }: MediaGridProps) {
  return (
    <div className={`media-grid ${className}`.trim()}>
      {titles.map((title) => (
        <MediaCard
          key={title.id}
          title={title}
          saved={isSaved(title.id)}
          onOpen={onOpen}
          onToggleSave={onToggleSave}
        />
      ))}
    </div>
  );
}

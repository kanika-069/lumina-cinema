import { BookmarkCheck, BookmarkPlus, Share2, Star, X } from 'lucide-react';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '../context/ToastContext';
import { useWatchlistActions } from '../hooks/useWatchlistActions';
import { catalog, getRelatedTitles } from '../lib/catalog';
import {
  TYPE_LABELS,
  formatLength,
  formatVotes,
  formatYearRange,
} from '../lib/format';
import type { Title } from '../types';
import { TypeBadge } from './TypeBadge';

interface MediaModalProps {
  /** The title to show, or null when the modal is closed. */
  title: Title | null;
  onClose: () => void;
  /** Called when a "More like this" card is chosen. */
  onSelect: (title: Title) => void;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function MediaModal({ title, onClose, onSelect }: MediaModalProps) {
  const open = title !== null;
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const previousTitleIdRef = useRef<string | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const { showToast } = useToast();
  const { toggleTitle, isSaved } = useWatchlistActions();

  const related = useMemo(() => (title ? getRelatedTitles(title, catalog, 4) : []), [title]);

  // Body scroll lock, initial focus, Escape to close, focus trap and focus restore.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open]);

  // When "More like this" swaps the title, start the new story from the top.
  useEffect(() => {
    const currentId = title?.id ?? null;
    const previousId = previousTitleIdRef.current;
    if (currentId && previousId && previousId !== currentId) {
      scrollRef.current?.scrollTo({ top: 0 });
      dialogRef.current?.focus({ preventScroll: true });
    }
    previousTitleIdRef.current = currentId;
  }, [title]);

  if (!title) return null;

  const saved = isSaved(title.id);
  const length = formatLength(title);

  const facts: Array<{ label: string; value: ReactNode }> = [];
  if (title.director) {
    facts.push({ label: title.type === 'movie' ? 'Director' : 'Created by', value: title.director });
  }
  if (title.cast.length > 0) {
    facts.push({ label: 'Starring', value: title.cast.slice(0, 4).join(', ') });
  }
  if (title.originalTitle) {
    facts.push({ label: 'Original title', value: title.originalTitle });
  }
  if (title.country) {
    facts.push({ label: 'Country', value: title.country });
  }
  if (title.voteCount > 0) {
    facts.push({ label: 'Community', value: `${formatVotes(title.voteCount)} ratings on ${title.source}` });
  }

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/?title=${encodeURIComponent(title.id)}`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(shareUrl);
      showToast({ message: 'Share link copied to your clipboard.', tone: 'success' });
    } catch {
      showToast({ message: 'Couldn’t copy the link in this browser.', tone: 'error' });
    }
  };

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-modal-title"
        aria-describedby="media-modal-overview"
        tabIndex={-1}
        ref={dialogRef}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="modal__close"
          onClick={onClose}
          aria-label="Close details"
        >
          <X size={21} aria-hidden="true" />
        </button>

        <div className="modal__scroll" ref={scrollRef}>
          <div className={`modal__banner${title.source === 'Kitsu' ? ' modal__banner--banner' : ''}`}>
            {title.backdrop ? (
              title.source === 'Kitsu' ? (
                <>
                  <div
                    className="modal__banner-blur"
                    style={{ backgroundImage: `url("${title.backdrop}")` }}
                    aria-hidden="true"
                  />
                  <img className="modal__banner-art" src={title.backdrop} alt="" draggable={false} />
                </>
              ) : (
                <img className="modal__banner-img" src={title.backdrop} alt="" draggable={false} />
              )
            ) : (
              <div
                className="modal__banner-blur"
                style={{ backgroundImage: `url("${title.poster}")` }}
                aria-hidden="true"
              />
            )}
            <div className="modal__banner-fade" aria-hidden="true" />
            <TypeBadge type={title.type} className="modal__type" />
          </div>

          <div className="modal__content">
            <div className="modal__top">
              <div className="modal__poster-wrap">
                <img
                  className="modal__poster"
                  src={title.poster}
                  alt={`${title.title} poster`}
                  width={500}
                  height={750}
                  draggable={false}
                />
              </div>

              <div className="modal__heading">
                <div className="modal__badges">
                  <span className="status-chip">{title.status}</span>
                  {title.ageRating && <span className="age-chip">{title.ageRating}</span>}
                </div>
                <h2 id="media-modal-title" className="modal__title">
                  {title.title}
                </h2>
                {title.originalTitle && <p className="modal__original">{title.originalTitle}</p>}
                {title.tagline && <p className="modal__tagline">“{title.tagline}”</p>}

                <div className="modal__meta">
                  <span className="modal__rating">
                    <Star size={15} fill="currentColor" aria-hidden="true" />
                    {title.rating.toFixed(1)}
                    <span>/10</span>
                  </span>
                  <span>{formatYearRange(title)}</span>
                  {length && <span>{length}</span>}
                  {title.voteCount > 0 && <span>{formatVotes(title.voteCount)} ratings</span>}
                </div>

                <div className="modal__genres" aria-label="Genres">
                  {title.genres.map((genre) => (
                    <span key={genre} className="genre-tag">
                      {genre}
                    </span>
                  ))}
                </div>

                <div className="modal__actions">
                  <button
                    type="button"
                    className={`btn btn--primary${saved ? ' is-saved' : ''}`}
                    aria-pressed={saved}
                    onClick={() => toggleTitle(title)}
                  >
                    {saved ? (
                      <BookmarkCheck size={18} aria-hidden="true" />
                    ) : (
                      <BookmarkPlus size={18} aria-hidden="true" />
                    )}
                    {saved ? 'In your watchlist' : 'Add to watchlist'}
                  </button>
                  <button type="button" className="btn btn--secondary" onClick={handleShare}>
                    <Share2 size={17} aria-hidden="true" />
                    Share
                  </button>
                </div>
              </div>
            </div>

            <div className="modal__body">
              <section className="modal__section" aria-labelledby="media-modal-overview-heading">
                <h3 id="media-modal-overview-heading" className="modal__section-title">
                  Storyline
                </h3>
                <p id="media-modal-overview" className="modal__overview">
                  {title.overview}
                </p>
              </section>

              {facts.length > 0 && (
                <section className="modal__section" aria-labelledby="media-modal-facts-heading">
                  <h3 id="media-modal-facts-heading" className="modal__section-title">
                    Details
                  </h3>
                  <dl className="fact-grid">
                    {facts.map((fact) => (
                      <div className="fact-grid__item" key={fact.label}>
                        <dt>{fact.label}</dt>
                        <dd>{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {related.length > 0 && (
                <section className="modal__section modal__related" aria-labelledby="media-modal-related-heading">
                  <h3 id="media-modal-related-heading" className="modal__section-title">
                    More like this
                  </h3>
                  <div className="related-grid">
                    {related.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="related-card"
                        onClick={() => onSelect(item)}
                        aria-label={`View details for ${item.title}`}
                      >
                        <span className="related-card__poster">
                          <img src={item.poster} alt="" width={500} height={750} loading="lazy" draggable={false} />
                          <span className="related-card__rating">
                            <Star size={12} fill="currentColor" aria-hidden="true" />
                            {item.rating.toFixed(1)}
                          </span>
                        </span>
                        <span className="related-card__title">{item.title}</span>
                        <span className="related-card__meta">
                          {TYPE_LABELS[item.type]} · {item.year}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

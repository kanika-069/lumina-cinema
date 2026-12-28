import { BookmarkCheck, BookmarkPlus, ChevronLeft, ChevronRight, Info, Pause, Play, Star } from 'lucide-react';
import { useCallback, useEffect, useState, type FocusEvent } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { TYPE_LABELS, formatLength, formatYearRange } from '../lib/format';
import type { Title } from '../types';
import { TypeBadge } from './TypeBadge';

interface HeroProps {
  slides: readonly Title[];
  isSaved: (titleId: string) => boolean;
  onOpen: (title: Title) => void;
  onToggleSave: (title: Title) => void;
}

const ROTATION_MS = 8_000;

export function Hero({ slides, isSaved, onOpen, onToggleSave }: HeroProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);

  const active = slides[Math.min(activeIndex, Math.max(0, slides.length - 1))];
  const canRotate = slides.length > 1 && !reducedMotion;
  const playing = canRotate && !userPaused && !hovered && !focusWithin;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, ROTATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, playing, slides.length]);

  const goToSlide = useCallback(
    (index: number) => {
      const next = (index + slides.length) % slides.length;
      setActiveIndex(next);
      // A manual choice stops auto-rotation until the visitor presses Play.
      setUserPaused(true);
    },
    [slides.length],
  );

  const handleToggleRotation = () => {
    if (userPaused) {
      setUserPaused(false);
      setHovered(false);
      setFocusWithin(false);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    } else {
      setUserPaused(true);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocusWithin(false);
    }
  };

  if (!active) return null;

  const saved = isSaved(active.id);
  const rotationOn = canRotate && !userPaused;
  const length = formatLength(active);
  const statusLabel = active.status && active.type !== 'movie' ? active.status : '';

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocusWithin(true)}
      onBlur={handleBlur}
    >
      <div className="hero__backdrops" aria-hidden="true">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`hero__backdrop${index === activeIndex ? ' is-active' : ''}`}
            style={{ backgroundImage: `url("${slide.backdrop ?? slide.poster}")` }}
          />
        ))}
        <div className="hero__scrim" />
        <div className="hero__grain" />
      </div>

      <div className="container hero__inner">
        <div
          className="hero__copy"
          key={active.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${activeIndex + 1} of ${slides.length}: ${active.title}`}
        >
          <p className="eyebrow hero__eyebrow">
            <span className="eyebrow__spark" aria-hidden="true" />
            Spotlight
            <span className="eyebrow__sep" aria-hidden="true">
              /
            </span>
            {TYPE_LABELS[active.type]}
          </p>

          <h1 className="hero__title">{active.title}</h1>

          <div className="hero__meta">
            <span className="hero__rating">
              <Star size={16} fill="currentColor" aria-hidden="true" />
              {active.rating.toFixed(1)}
              <span className="hero__rating-max">/10</span>
            </span>
            <span className="hero__meta-sep" aria-hidden="true" />
            <span>{formatYearRange(active)}</span>
            {length && (
              <>
                <span className="hero__meta-sep" aria-hidden="true" />
                <span>{length}</span>
              </>
            )}
            {statusLabel && (
              <>
                <span className="hero__meta-sep" aria-hidden="true" />
                <span>{statusLabel}</span>
              </>
            )}
            {active.ageRating && <span className="age-chip">{active.ageRating}</span>}
          </div>

          <p className="hero__genres">
            {active.genres.map((genre) => (
              <span key={genre}>{genre}</span>
            ))}
          </p>

          {active.tagline && <p className="hero__tagline">“{active.tagline}”</p>}
          <p className="hero__overview">{active.overview}</p>

          <div className="hero__actions">
            <button type="button" className="btn btn--primary btn--lg" onClick={() => onOpen(active)}>
              <Info size={18} aria-hidden="true" />
              More details
            </button>
            <button
              type="button"
              className={`btn btn--glass btn--lg${saved ? ' is-saved' : ''}`}
              aria-pressed={saved}
              onClick={() => onToggleSave(active)}
            >
              {saved ? (
                <BookmarkCheck size={18} aria-hidden="true" />
              ) : (
                <BookmarkPlus size={18} aria-hidden="true" />
              )}
              {saved ? 'In your watchlist' : 'Add to watchlist'}
            </button>
          </div>
        </div>
      </div>

      <div className="hero__controls-wrap">
        <div className="container hero__controls">
          <div className="hero__pager">
            <span className="hero__counter" aria-hidden="true">
              <strong>{String(activeIndex + 1).padStart(2, '0')}</strong>
              <span>/ {String(slides.length).padStart(2, '0')}</span>
            </span>
            <div className="hero__dots" role="group" aria-label="Choose a featured title">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  className={`hero-dot${index === activeIndex ? ' is-active' : ''}`}
                  aria-label={`Show featured title ${index + 1}: ${slide.title}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  onClick={() => goToSlide(index)}
                >
                  <span className="hero-dot__fill" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="hero__arrows">
            {canRotate && (
              <button
                type="button"
                className="icon-button icon-button--glass"
                onClick={handleToggleRotation}
                aria-label={rotationOn ? 'Pause featured rotation' : 'Play featured rotation'}
                title={rotationOn ? 'Pause rotation' : 'Play rotation'}
              >
                {rotationOn ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              className="icon-button icon-button--glass"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="Previous featured title"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-button icon-button--glass"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next featured title"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div aria-hidden="true">
        <TypeBadge type={active.type} className="hero__type-watermark" />
      </div>
    </section>
  );
}

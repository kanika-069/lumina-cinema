import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Title } from '../types';
import { MediaCard } from './MediaCard';

interface TrendingRowProps {
  titles: readonly Title[];
  isSaved: (titleId: string) => boolean;
  onOpen: (title: Title) => void;
  onToggleSave: (title: Title) => void;
}

export function TrendingRow({ titles, isSaved, onOpen, onToggleSave }: TrendingRowProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateArrows = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanScrollLeft(rail.scrollLeft > 4);
    setCanScrollRight(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [updateArrows, titles.length]);

  const scrollByPage = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({ left: direction * Math.max(280, rail.clientWidth * 0.72), behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  if (titles.length === 0) return null;

  return (
    <section className="section trending" id="trending" aria-labelledby="trending-title">
      <div className="container">
        <div className="section-head section-head--split">
          <div>
            <p className="eyebrow">Popular right now</p>
            <h2 id="trending-title" className="section-title">
              Trending this week
            </h2>
          </div>
          <div className="rail-controls" aria-label="Scroll trending titles">
            <button
              type="button"
              className="icon-button icon-button--outline"
              onClick={() => scrollByPage(-1)}
              disabled={!canScrollLeft}
              aria-label="Scroll trending titles left"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-button icon-button--outline"
              onClick={() => scrollByPage(1)}
              disabled={!canScrollRight}
              aria-label="Scroll trending titles right"
            >
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="container trending__container">
        <div
          className="trending__rail"
          ref={railRef}
          onScroll={updateArrows}
          tabIndex={0}
          role="region"
          aria-label="Trending titles rail — scroll horizontally"
        >
          {titles.map((title, index) => (
            <div className="trending__item" key={title.id}>
              <span className="trending__rank" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <MediaCard title={title} saved={isSaved(title.id)} onOpen={onOpen} onToggleSave={onToggleSave} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

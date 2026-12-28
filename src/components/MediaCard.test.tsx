import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getTitleById } from '../lib/catalog';
import { MediaCard } from './MediaCard';

const interstellar = getTitleById('interstellar')!;

describe('MediaCard', () => {
  it('shows the poster, type, title, rating and runtime metadata', () => {
    render(<MediaCard title={interstellar} saved={false} onOpen={() => {}} onToggleSave={() => {}} />);

    expect(screen.getByAltText('Interstellar poster')).toBeInTheDocument();
    expect(screen.getByText('Movie')).toBeInTheDocument();
    expect(screen.getByText('Interstellar')).toBeInTheDocument();
    expect(screen.getByText('8.5')).toBeInTheDocument();
    expect(screen.getByText('2014 · 2h 49m')).toBeInTheDocument();
  });

  it('opens details from the poster button and toggles saving from the bookmark button', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onToggleSave = vi.fn();
    render(<MediaCard title={interstellar} saved={false} onOpen={onOpen} onToggleSave={onToggleSave} />);

    const openButton = screen.getByRole('button', { name: 'View details for Interstellar' });
    expect(openButton).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(openButton);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(interstellar);
    expect(onToggleSave).not.toHaveBeenCalled();

    const saveButton = screen.getByRole('button', { name: 'Add Interstellar to watchlist' });
    expect(saveButton).toHaveAttribute('aria-pressed', 'false');
    await user.click(saveButton);
    expect(onToggleSave).toHaveBeenCalledTimes(1);
    expect(onToggleSave).toHaveBeenCalledWith(interstellar);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('reflects the saved state with a pressed toggle and a remove label', async () => {
    const user = userEvent.setup();
    const onToggleSave = vi.fn();
    render(<MediaCard title={interstellar} saved onOpen={() => {}} onToggleSave={onToggleSave} />);

    const saveButton = screen.getByRole('button', { name: 'Remove Interstellar from watchlist' });
    expect(saveButton).toHaveAttribute('aria-pressed', 'true');
    expect(saveButton).toHaveClass('is-saved');
    await user.click(saveButton);
    expect(onToggleSave).toHaveBeenCalledWith(interstellar);
  });

  it('renders the type badge for every media type', () => {
    const breakingBad = getTitleById('breaking-bad')!;
    const frieren = getTitleById('frieren-beyond-journeys-end')!;
    const { rerender } = render(<MediaCard title={breakingBad} saved={false} onOpen={() => {}} onToggleSave={() => {}} />);
    expect(screen.getByText('Series')).toBeInTheDocument();
    rerender(<MediaCard title={frieren} saved={false} onOpen={() => {}} onToggleSave={() => {}} />);
    expect(screen.getByText('Anime')).toBeInTheDocument();
  });
});

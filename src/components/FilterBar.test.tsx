import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { FilterBar } from './FilterBar';

const genres = [
  { name: 'Drama', count: 42 },
  { name: 'Action', count: 25 },
  { name: 'Science Fiction', count: 18 },
];

function renderBar(overrides: Partial<ComponentProps<typeof FilterBar>> = {}) {
  const props: ComponentProps<typeof FilterBar> = {
    query: '',
    type: 'all',
    genre: 'all',
    sort: 'rating',
    genres,
    typeCounts: { all: 66, movie: 24, series: 22, anime: 20 },
    onQueryChange: vi.fn(),
    onTypeChange: vi.fn(),
    onGenreChange: vi.fn(),
    onSortChange: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<FilterBar {...props} />) };
}

describe('FilterBar', () => {
  it('renders genre counts, type counts and the default sort', () => {
    renderBar();
    expect(screen.getByRole('button', { name: /All 66/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Movies 24/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /Drama 42/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All genres' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Sort by')).toHaveValue('rating');
  });

  it('emits filter, genre, sort and query changes', async () => {
    const user = userEvent.setup();
    const { props } = renderBar();

    await user.click(screen.getByRole('button', { name: /Movies 24/ }));
    expect(props.onTypeChange).toHaveBeenCalledWith('movie');

    await user.click(screen.getByRole('button', { name: /Science Fiction 18/ }));
    expect(props.onGenreChange).toHaveBeenCalledWith('Science Fiction');

    await user.selectOptions(screen.getByLabelText('Sort by'), 'newest');
    expect(props.onSortChange).toHaveBeenCalledWith('newest');

    await user.type(screen.getByLabelText(/Search titles, genres, directors or cast/i), 'n');
    expect(props.onQueryChange).toHaveBeenCalledTimes(1);
    expect(props.onQueryChange).toHaveBeenLastCalledWith('n');
  });

  it('shows a clear button only when there is a query and emits an empty string', async () => {
    const user = userEvent.setup();
    const { props, rerender } = renderBar({ query: 'dune' });

    expect(screen.getByLabelText(/Search titles, genres, directors or cast/i)).toHaveValue('dune');
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(props.onQueryChange).toHaveBeenCalledWith('');

    rerender(<FilterBar {...props} query="" />);
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });

  it('marks the active type and genre as pressed', () => {
    renderBar({ type: 'anime', genre: 'Drama', sort: 'newest', query: 'frieren' });
    expect(screen.getByRole('button', { name: /Anime 20/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Drama 42/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All genres' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('Sort by')).toHaveValue('newest');
  });
});

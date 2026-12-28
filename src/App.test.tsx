import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('App flows', () => {
  it('redirects signed-out visitors from /watchlist to the sign-in page', async () => {
    renderAt('/watchlist');
    expect(await screen.findByRole('heading', { level: 1, name: 'Step back into the light.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explore with the demo account/i })).toBeInTheDocument();
  });

  it('shows a friendly 404 page for unknown routes', () => {
    renderAt('/not-a-real-page');
    expect(screen.getByRole('heading', { level: 1, name: /This scene didn’t make the final cut/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to discover/i })).toHaveAttribute('href', '/');
  });

  it('renders the home discovery view with the featured hero and paginated library', async () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Interstellar' })).toBeInTheDocument();

    const grid = document.querySelector('.library .media-grid') as HTMLElement;
    expect(within(grid).getAllByRole('article')).toHaveLength(12);
    expect(screen.getByText(/Showing/i)).toHaveTextContent('Showing 1–12 of 66 titles');
    expect(screen.getByRole('navigation', { name: /pagination/i })).toBeInTheDocument();
  });

  it('signs in with the demo account, saves a pending title, removes it, undoes and signs out', async () => {
    const user = userEvent.setup();
    const { container } = renderAt('/login?next=%2Fwatchlist&save=interstellar');

    // Contextual prompt names the title that will be saved.
    expect(screen.getByText('Interstellar', { selector: '.auth-context strong' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Explore with the demo account/i }));

    // Lands on the protected watchlist with the five seeded titles + Interstellar.
    expect(await screen.findByRole('heading', { level: 1, name: 'Watchlist' })).toBeInTheDocument();
    await waitFor(() => expect(container.querySelectorAll('.watchlist-section .media-card')).toHaveLength(6));
    expect(screen.getByText(/Added “Interstellar” to your watchlist/i)).toBeInTheDocument();
    expect(within(document.querySelector('.site-nav') as HTMLElement).getByText('6')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Alex' })).toBeInTheDocument();

    // Remove with Undo.
    await user.click(screen.getByRole('button', { name: 'Remove Interstellar from watchlist' }));
    await waitFor(() => expect(container.querySelectorAll('.watchlist-section .media-card')).toHaveLength(5));
    expect(screen.getByText(/Removed “Interstellar” from your watchlist/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(container.querySelectorAll('.watchlist-section .media-card')).toHaveLength(6));

    // Sign out through the account dropdown; the protected route sends the
    // visitor to sign-in and the session is cleared.
    await user.click(screen.getByRole('button', { name: 'Alex' }));
    expect(await screen.findByRole('menu', { name: 'Account menu' })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Step back into the light.' })).toBeInTheDocument();
    expect(screen.queryByRole('menu', { name: 'Account menu' })).not.toBeInTheDocument();
    expect(window.localStorage.getItem('lumina.auth.v1')).not.toContain('"session":{"userId"');
  });

  it('shows inline validation errors on an empty sign-in submit', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Please enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Please enter your password.')).toBeInTheDocument();
  });
});

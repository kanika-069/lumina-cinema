import { ChevronDown, Compass, LogOut, Bookmark } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useOnClickOutside } from '../hooks/useOnClickOutside';
import { firstName, getInitials } from '../lib/format';

/** Desktop account dropdown. Mobile uses the sheet inside MobileNav instead. */
export function AccountMenu() {
  const { currentUser, signOut } = useAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useOnClickOutside([rootRef], () => setOpen(false), open);

  useEffect(() => {
    if (!open) return;
    const firstItem = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    firstItem?.focus();

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (!currentUser) return null;

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + items.length) % items.length;
    if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = items.length - 1;
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  const handleSignOut = () => {
    setOpen(false);
    signOut();
    showToast({ message: 'Signed out. See you at the next screening.', tone: 'info' });
    // On protected pages <ProtectedRoute> now sends the visitor to /login;
    // everywhere else they simply stay on the current page as a guest.
  };

  return (
    <div className="account" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`account__trigger${open ? ' is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="avatar" aria-hidden="true">
          {getInitials(currentUser.name)}
        </span>
        <span className="account__name">{firstName(currentUser.name)}</span>
        <ChevronDown size={15} className="account__chevron" aria-hidden="true" />
      </button>

      {open && (
        <div
          id="account-menu"
          className="account__menu"
          role="menu"
          aria-label="Account menu"
          ref={menuRef}
          onKeyDown={handleMenuKeyDown}
        >
          <div className="account__identity">
            <span className="avatar avatar--lg" aria-hidden="true">
              {getInitials(currentUser.name)}
            </span>
            <div>
              <p className="account__fullname">{currentUser.name}</p>
              <p className="account__email">{currentUser.email}</p>
            </div>
          </div>
          <div className="account__divider" role="separator" />
          <Link to="/" role="menuitem" className="account__item" onClick={() => setOpen(false)}>
            <Compass size={17} aria-hidden="true" />
            Discover
          </Link>
          <Link to="/watchlist" role="menuitem" className="account__item" onClick={() => setOpen(false)}>
            <Bookmark size={17} aria-hidden="true" />
            My watchlist
          </Link>
          <div className="account__divider" role="separator" />
          <button type="button" role="menuitem" className="account__item account__item--danger" onClick={handleSignOut}>
            <LogOut size={17} aria-hidden="true" />
            Sign out
          </button>
          <p className="account__hint">Demo account · stored in this browser only</p>
        </div>
      )}
    </div>
  );
}

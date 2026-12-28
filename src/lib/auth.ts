import type { AuthState, AuthResult, PublicUser, SignUpInput, StoredUser } from '../types';
import { readStorage, writeStorage } from './storage';

export const AUTH_STORAGE_KEY = 'lumina.auth.v1';

export const DEMO_EMAIL = 'demo@lumina.tv';
export const DEMO_PASSWORD = 'lumina123';
export const DEMO_USER_ID = 'user-demo';
const DEMO_SALT = 'lumina-demo-salt';
/** sha256("lumina-demo-salt:lumina123") — precomputed so the demo account seeds synchronously. */
const DEMO_PASSWORD_HASH = '8e5255d59d0c6a429e626822882bc38528dc9a8fb5491a2eebb531521b52378f';
export const MIN_PASSWORD_LENGTH = 8;

export const DEMO_USER: StoredUser = {
  id: DEMO_USER_ID,
  name: 'Alex Mercer',
  email: DEMO_EMAIL,
  salt: DEMO_SALT,
  passwordHash: DEMO_PASSWORD_HASH,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export function createInitialAuthState(): AuthState {
  return { users: [{ ...DEMO_USER }], session: null };
}

function isStoredUser(value: unknown): value is StoredUser {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    typeof user.salt === 'string' &&
    typeof user.passwordHash === 'string'
  );
}

/** Load auth state from localStorage, repairing malformed data and always keeping the demo account. */
export function loadAuthState(): AuthState {
  const stored = readStorage<Partial<AuthState>>(AUTH_STORAGE_KEY);
  if (!stored || !Array.isArray(stored.users)) return createInitialAuthState();

  const users = stored.users.filter(isStoredUser);
  if (!users.some((user) => user.id === DEMO_USER_ID)) users.unshift({ ...DEMO_USER });

  const sessionUserId = stored.session?.userId;
  const session = sessionUserId && users.some((user) => user.id === sessionUserId) ? { userId: sessionUserId } : null;

  return { users, session };
}

export function saveAuthState(state: AuthState): void {
  writeStorage(AUTH_STORAGE_KEY, state);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Please enter your name.';
  if (trimmed.length < 2) return 'Name must be at least 2 characters.';
  if (trimmed.length > 60) return 'Name must be 60 characters or fewer.';
  return null;
}

export function validateEmail(email: string): string | null {
  const normalized = email.trim();
  if (!normalized) return 'Please enter your email address.';
  if (normalized.length > 254) return 'That email address is too long.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) return 'Enter a valid email, like name@example.com.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Please enter a password.';
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function getPasswordChecks(password: string) {
  return {
    length: password.length >= MIN_PASSWORD_LENGTH,
    letter: /[A-Za-z]/.test(password),
    number: /[0-9]/.test(password),
  };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function createSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export function createId(prefix: string): string {
  const random = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : bytesToHex(crypto.getRandomValues(new Uint8Array(8)));
  return `${prefix}-${random}`;
}

/**
 * Demo-only credential stretching: salted SHA-256 via Web Crypto.
 * This keeps plaintext passwords out of localStorage, but it is NOT a substitute
 * for server-side hashing (bcrypt/argon2) and must never be used for real accounts.
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure hashing is unavailable in this browser context.');
  }
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export interface AuthService {
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(input: { name: string; email: string; password: string }): Promise<AuthResult>;
}

export interface AuthAttempt {
  result: AuthResult;
  /** The next auth state when the attempt succeeded, otherwise null. */
  nextState: AuthState | null;
}

/** Validate credentials against an AuthState snapshot. Pure apart from Web Crypto. */
export async function attemptSignIn(state: AuthState, email: string, password: string): Promise<AuthAttempt> {
  const normalized = normalizeEmail(email);
  const user = state.users.find((candidate) => candidate.email === normalized);
  if (!user) {
    return { result: { ok: false, error: 'Incorrect email or password. Please try again.', field: 'form' }, nextState: null };
  }

  let hash: string;
  try {
    hash = await hashPassword(password, user.salt);
  } catch {
    return { result: { ok: false, error: 'Secure sign-in is unavailable in this browser.', field: 'form' }, nextState: null };
  }
  if (hash !== user.passwordHash) {
    return { result: { ok: false, error: 'Incorrect email or password. Please try again.', field: 'form' }, nextState: null };
  }

  return {
    result: { ok: true, user: toPublicUser(user) },
    nextState: { ...state, session: { userId: user.id } },
  };
}

/** Validate a sign-up payload and create a new local account. Pure apart from Web Crypto. */
export async function attemptSignUp(state: AuthState, { name, email, password }: SignUpInput): Promise<AuthAttempt> {
  const nameError = validateName(name);
  if (nameError) return { result: { ok: false, error: nameError, field: 'name' }, nextState: null };
  const emailError = validateEmail(email);
  if (emailError) return { result: { ok: false, error: emailError, field: 'email' }, nextState: null };
  const passwordError = validatePassword(password);
  if (passwordError) return { result: { ok: false, error: passwordError, field: 'password' }, nextState: null };

  const normalized = normalizeEmail(email);
  if (state.users.some((candidate) => candidate.email === normalized)) {
    return {
      result: { ok: false, error: 'An account with this email already exists. Try signing in instead.', field: 'email' },
      nextState: null,
    };
  }

  const salt = createSalt();
  let passwordHash: string;
  try {
    passwordHash = await hashPassword(password, salt);
  } catch {
    return { result: { ok: false, error: 'Secure sign-up is unavailable in this browser.', field: 'form' }, nextState: null };
  }

  const user: StoredUser = {
    id: createId('user'),
    name: name.trim().replace(/\s+/g, ' '),
    email: normalized,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  return {
    result: { ok: true, user: toPublicUser(user) },
    nextState: { users: [...state.users, user], session: { userId: user.id } },
  };
}

/** Stateful adapter used by unit tests and any non-React consumer. */
export function createAuthService(getState: () => AuthState, setState: (next: AuthState) => void): AuthService {
  return {
    async signIn(email, password) {
      const { result, nextState } = await attemptSignIn(getState(), email, password);
      if (nextState) setState(nextState);
      return result;
    },
    async signUp(input) {
      const { result, nextState } = await attemptSignUp(getState(), input);
      if (nextState) setState(nextState);
      return result;
    },
  };
}

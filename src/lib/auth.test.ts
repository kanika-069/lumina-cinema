import { beforeEach, describe, expect, it } from 'vitest';
import {
  AUTH_STORAGE_KEY,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_USER_ID,
  attemptSignIn,
  attemptSignUp,
  createAuthService,
  createInitialAuthState,
  getPasswordChecks,
  hashPassword,
  loadAuthState,
  normalizeEmail,
  validateEmail,
  validateName,
  validatePassword,
} from './auth';
import type { AuthState } from '../types';

function stateWithUsers(): AuthState {
  return { users: [{ ...createInitialAuthState().users[0] }], session: null };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('field validation', () => {
  it('validates names', () => {
    expect(validateName('')).toMatch(/enter your name/i);
    expect(validateName('A')).toMatch(/at least 2/i);
    expect(validateName('A'.repeat(61))).toMatch(/60 characters/i);
    expect(validateName('Riya Sharma')).toBeNull();
  });

  it('validates email addresses and normalises case/whitespace', () => {
    expect(validateEmail('')).toMatch(/enter your email/i);
    expect(validateEmail('not-an-email')).toMatch(/valid email/i);
    expect(validateEmail('a@b')).toMatch(/valid email/i);
    expect(validateEmail('a b@example.com')).toMatch(/valid email/i);
    expect(validateEmail('Riya@Example.com')).toBeNull();
    expect(normalizeEmail('  Riya@Example.COM ')).toBe('riya@example.com');
  });

  it('requires 8+ characters with at least one letter and one number', () => {
    expect(validatePassword('')).toMatch(/enter a password/i);
    expect(validatePassword('short1')).toMatch(/at least 8/i);
    expect(validatePassword('abcdefgh')).toMatch(/one letter and one number/i);
    expect(validatePassword('12345678')).toMatch(/one letter and one number/i);
    expect(validatePassword('cinema2026')).toBeNull();
  });

  it('exposes live password checklist flags', () => {
    expect(getPasswordChecks('')).toEqual({ length: false, letter: false, number: false });
    expect(getPasswordChecks('cinema')).toEqual({ length: false, letter: true, number: false });
    expect(getPasswordChecks('cinema2026')).toEqual({ length: true, letter: true, number: true });
  });
});

describe('password hashing', () => {
  it('matches the precomputed demo hash and never returns the plaintext', async () => {
    const hash = await hashPassword(DEMO_PASSWORD, 'lumina-demo-salt');
    expect(hash).toBe('8e5255d59d0c6a429e626822882bc38528dc9a8fb5491a2eebb531521b52378f');
    expect(hash).not.toContain(DEMO_PASSWORD);
    expect(hash).toHaveLength(64);
  });

  it('produces different hashes for identical passwords with different salts', async () => {
    const first = await hashPassword('cinema2026', 'salt-one');
    const second = await hashPassword('cinema2026', 'salt-two');
    expect(first).not.toBe(second);
  });
});

describe('attemptSignIn', () => {
  it('signs in the demo account with the documented credentials', async () => {
    const { result, nextState } = await attemptSignIn(stateWithUsers(), DEMO_EMAIL, DEMO_PASSWORD);
    expect(result).toMatchObject({ ok: true, user: { id: DEMO_USER_ID, email: DEMO_EMAIL, name: 'Alex Mercer' } });
    expect(nextState?.session).toEqual({ userId: DEMO_USER_ID });
    expect(JSON.stringify(result.user)).not.toContain('passwordHash');
    expect(JSON.stringify(result.user)).not.toContain('salt');
  });

  it('is case-insensitive for email', async () => {
    const { result } = await attemptSignIn(stateWithUsers(), '  DEMO@LUMINA.TV ', DEMO_PASSWORD);
    expect(result.ok).toBe(true);
  });

  it('returns the same generic error for a wrong password and an unknown email', async () => {
    const wrongPassword = await attemptSignIn(stateWithUsers(), DEMO_EMAIL, 'wrong-password-1');
    const unknownEmail = await attemptSignIn(stateWithUsers(), 'nobody@lumina.tv', DEMO_PASSWORD);
    expect(wrongPassword.result).toEqual({
      ok: false,
      error: 'Incorrect email or password. Please try again.',
      field: 'form',
    });
    expect(unknownEmail.result).toEqual(wrongPassword.result);
    expect(wrongPassword.nextState).toBeNull();
    expect(unknownEmail.nextState).toBeNull();
  });
});

describe('attemptSignUp', () => {
  it('creates a salted, hashed account and signs it in', async () => {
    const { result, nextState } = await attemptSignUp(stateWithUsers(), {
      name: '  Riya   Sharma ',
      email: 'Riya@Example.com',
      password: 'cinema2026',
    });

    expect(result.ok).toBe(true);
    expect(result.user).toMatchObject({ name: 'Riya Sharma', email: 'riya@example.com' });
    expect(nextState).not.toBeNull();
    expect(nextState!.users).toHaveLength(2);
    const stored = nextState!.users[1];
    expect(stored.passwordHash).toHaveLength(64);
    expect(stored.passwordHash).not.toBe('cinema2026');
    expect(stored.salt.length).toBeGreaterThanOrEqual(16);
    expect(nextState!.session).toEqual({ userId: stored.id });

    // The new account can immediately sign in again with the same password.
    const signIn = await attemptSignIn(nextState!, 'riya@example.com', 'cinema2026');
    expect(signIn.result.ok).toBe(true);
  });

  it('rejects duplicate emails, ignoring case and whitespace', async () => {
    const { result, nextState } = await attemptSignUp(stateWithUsers(), {
      name: 'Imposter',
      email: ' DEMO@lumina.tv ',
      password: 'cinema2026',
    });
    expect(result).toMatchObject({ ok: false, field: 'email' });
    expect(result.error).toMatch(/already exists/i);
    expect(nextState).toBeNull();
  });

  it('reports the first invalid field with a matching field key', async () => {
    const base = stateWithUsers();
    expect(await attemptSignUp(base, { name: 'A', email: 'bad', password: 'x' })).toMatchObject({
      result: { ok: false, field: 'name' },
    });
    expect(await attemptSignUp(base, { name: 'Riya', email: 'bad', password: 'x' })).toMatchObject({
      result: { ok: false, field: 'email' },
    });
    expect(await attemptSignUp(base, { name: 'Riya', email: 'riya@example.com', password: 'short' })).toMatchObject({
      result: { ok: false, field: 'password' },
    });
  });
});

describe('persistence and stateful adapter', () => {
  it('seeds the demo account when storage is empty', () => {
    const state = loadAuthState();
    expect(state.users).toHaveLength(1);
    expect(state.users[0]).toMatchObject({ id: DEMO_USER_ID, email: DEMO_EMAIL });
    expect(state.session).toBeNull();
  });

  it('repairs malformed storage and drops sessions pointing at unknown users', () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ users: 'nope', session: { userId: 'ghost' } }));
    expect(loadAuthState()).toEqual(createInitialAuthState());

    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ users: [], session: { userId: 'ghost' } }));
    const repaired = loadAuthState();
    expect(repaired.users.map((user) => user.id)).toEqual([DEMO_USER_ID]);
    expect(repaired.session).toBeNull();
  });

  it('works through the createAuthService adapter', async () => {
    let state = stateWithUsers();
    const service = createAuthService(
      () => state,
      (next) => {
        state = next;
      },
    );

    const signedUp = await service.signUp({ name: 'Riya', email: 'riya@example.com', password: 'cinema2026' });
    expect(signedUp.ok).toBe(true);
    expect(state.session?.userId).toBe(signedUp.user?.id);

    const failed = await service.signIn('riya@example.com', 'wrong-password-1');
    expect(failed.ok).toBe(false);
    expect(state.session?.userId).toBe(signedUp.user?.id);

    const signedIn = await service.signIn(DEMO_EMAIL, DEMO_PASSWORD);
    expect(signedIn.ok).toBe(true);
    expect(state.session?.userId).toBe(DEMO_USER_ID);
  });
});

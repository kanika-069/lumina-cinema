import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AUTH_STORAGE_KEY,
  attemptSignIn,
  attemptSignUp,
  loadAuthState,
  saveAuthState,
  toPublicUser,
} from '../lib/auth';
import type { AuthResult, AuthState, PublicUser, SignUpInput } from '../types';

interface AuthContextValue {
  currentUser: PublicUser | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => loadAuthState());
  const stateRef = useRef(state);

  const commit = useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // Keep the ref in sync with state that arrived from outside `commit` (initial render, HMR).
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    saveAuthState(state);
  }, [state]);

  // Keep tabs in sync: signing out in one tab signs out in the others.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== AUTH_STORAGE_KEY) return;
      const next = loadAuthState();
      stateRef.current = next;
      setState(next);
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const { result, nextState } = await attemptSignIn(stateRef.current, email, password);
      if (nextState) commit(nextState);
      return result;
    },
    [commit],
  );

  const signUp = useCallback(
    async (input: SignUpInput): Promise<AuthResult> => {
      const { result, nextState } = await attemptSignUp(stateRef.current, input);
      if (nextState) commit(nextState);
      return result;
    },
    [commit],
  );

  const signOut = useCallback(() => {
    commit({ ...stateRef.current, session: null });
  }, [commit]);

  const currentUser = useMemo<PublicUser | null>(() => {
    if (!state.session) return null;
    const record = state.users.find((user) => user.id === state.session?.userId);
    return record ? toPublicUser(record) : null;
  }, [state.session, state.users]);

  const value = useMemo<AuthContextValue>(
    () => ({ currentUser, signIn, signUp, signOut }),
    [currentUser, signIn, signOut, signUp],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}

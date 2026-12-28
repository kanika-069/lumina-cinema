import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { webcrypto } from 'node:crypto';
import { afterEach } from 'vitest';

// Vitest runs without global test APIs, so Testing Library's automatic cleanup
// is not registered. Unmount after every test to keep the DOM isolated.
afterEach(() => {
  cleanup();
});

// jsdom ships without SubtleCrypto. Point global crypto at Node's Web Crypto
// implementation so password hashing behaves exactly as it does in browsers.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
}

// Browser APIs jsdom does not implement (or only logs "Not implemented" for).
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

Object.defineProperty(window, 'scrollTo', { writable: true, value: () => {} });
Object.defineProperty(window, 'scrollBy', { writable: true, value: () => {} });
Element.prototype.scrollIntoView = () => {};
Element.prototype.scrollBy = (() => {}) as typeof Element.prototype.scrollBy;

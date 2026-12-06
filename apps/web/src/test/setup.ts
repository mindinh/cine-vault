import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// jsdom has no layout/scroll engine. Actual scrolling is checked in the browser smoke test.
Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

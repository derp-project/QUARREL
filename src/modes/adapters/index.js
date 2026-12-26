import { createLiveAdapter } from './liveAdapter.js';
import { createLocalAdapter } from './localAdapter.js';
import { createPostalAdapter } from './postalAdapter.js';

/** `visible` modes are offered in the Mode menu. Postal isn't: its battles start from a GitHub issue. */
export const MODE_FLAGS = Object.freeze({
  local: { enabled: true, visible: true },
  postal: { enabled: true, visible: false },
  live: { enabled: false, visible: false }
});

export function createModeAdapters() {
  return {
    local: createLocalAdapter(),
    postal: createPostalAdapter(),
    live: createLiveAdapter()
  };
}

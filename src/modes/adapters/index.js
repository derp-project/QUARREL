import { createLiveAdapter } from './liveAdapter.js';
import { createLocalAdapter } from './localAdapter.js';
import { createPostalAdapter } from './postalAdapter.js';

export const MODE_FLAGS = Object.freeze({
  local: { enabled: true, visible: true },
  postal: { enabled: true, visible: true },
  live: { enabled: false, visible: true }
});

export function createModeAdapters() {
  return {
    local: createLocalAdapter(),
    postal: createPostalAdapter(),
    live: createLiveAdapter()
  };
}

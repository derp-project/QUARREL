function unavailable(message) {
  return {
    ok: false,
    errors: [message]
  };
}

export function createLiveAdapter() {
  return {
    id: 'live',
    name: 'Live',
    capabilities: {
      ranked: true,
      submissions: true,
      leaderboard: true,
      replayLookup: true
    },

    async compileAndRunFromEditor() {
      return unavailable('Live mode is disabled in this MVP phase.');
    },

    async submitWarrior() {
      return unavailable('Live mode is disabled in this MVP phase.');
    },

    async requestMatch() {
      return unavailable('Live mode is disabled in this MVP phase.');
    },

    async getMatchStatus() {
      return unavailable('Live mode is disabled in this MVP phase.');
    },

    async getReplay() {
      return unavailable('Live mode is disabled in this MVP phase.');
    },

    async getLeaderboard() {
      return unavailable('Live mode is disabled in this MVP phase.');
    }
  };
}

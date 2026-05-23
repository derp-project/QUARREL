import { runMatch } from '../../mars-vm/trace.js';
import { validateMatchSpec, validateWarriorSubmission } from '../../contracts/v1/validators.js';

function makeUnsupported(method) {
  return {
    ok: false,
    errors: [`${method} is not supported in Local mode.`]
  };
}

export function createLocalAdapter() {
  const matchStore = new Map();

  return {
    id: 'local',
    name: 'Local',
    capabilities: {
      ranked: false,
      submissions: false,
      leaderboard: false,
      replayLookup: true
    },

    async compileAndRunFromEditor({ warriorA, warriorB, settings, seed }) {
      const execution = runMatch(warriorA, warriorB, settings, seed);
      if (!execution.ok) return execution;

      const matchId = `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const payload = {
        ok: true,
        matchId,
        seed: execution.seed,
        trace: execution.trace
      };
      matchStore.set(matchId, payload);
      return payload;
    },

    async submitWarrior(submission) {
      const validation = validateWarriorSubmission(submission);
      if (!validation.ok) {
        return { ok: false, errors: validation.errors };
      }
      return makeUnsupported('submitWarrior');
    },

    async requestMatch(spec) {
      const validation = validateMatchSpec(spec);
      if (!validation.ok) {
        return { ok: false, errors: validation.errors };
      }
      return makeUnsupported('requestMatch');
    },

    async getMatchStatus(matchId) {
      if (matchStore.has(matchId)) {
        return { ok: true, status: 'completed', matchId };
      }
      return { ok: false, errors: ['Match not found in local cache.'] };
    },

    async getReplay(matchId) {
      const found = matchStore.get(matchId);
      if (!found) return { ok: false, errors: ['Replay not found in local cache.'] };
      return { ok: true, matchId, trace: found.trace, seed: found.seed };
    },

    async getLeaderboard() {
      return makeUnsupported('getLeaderboard');
    }
  };
}

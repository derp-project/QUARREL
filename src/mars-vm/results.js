export function makeTerminalResult(live, cycle) {
  return {
    winnerId: live.length === 1 ? live[0].id : null,
    reason: live.length === 1 ? 'elimination' : 'mutual_destruction',
    cycles: cycle
  };
}

export function makeCycleLimitResult(live, cycle) {
  return {
    winnerId: live.length === 1 ? live[0].id : null,
    reason: 'cycle_limit',
    cycles: cycle
  };
}

export function pickWarrior(warriors, turn) {
  for (let offset = 0; offset < warriors.length; offset += 1) {
    const candidate = warriors[(turn + offset) % warriors.length];
    if (candidate.queue.length > 0) {
      return candidate;
    }
  }
  return null;
}

export function aliveWarriors(warriors) {
  return warriors.filter((warrior) => warrior.queue.length > 0);
}

export function applyProcessOutcome(warrior, outcome, processLimit) {
  const scheduled = {
    ...outcome,
    spawned: null
  };

  if (outcome.died) {
    return scheduled;
  }

  // ICWS '94: SPL queues the next instruction first, then the new process.
  warrior.queue.push(outcome.nextPc);
  if (outcome.spawnTarget != null && warrior.queue.length < processLimit) {
    warrior.queue.push(outcome.spawnTarget);
    scheduled.spawned = outcome.spawnTarget;
  }

  return scheduled;
}

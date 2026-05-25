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

  const availableSlots = processLimit - warrior.queue.length;
  if (outcome.spawnTarget != null && availableSlots >= 2) {
    warrior.queue.push(outcome.spawnTarget);
    scheduled.spawned = outcome.spawnTarget;
  }

  if (warrior.queue.length < processLimit) {
    warrior.queue.push(outcome.nextPc);
  }

  return scheduled;
}

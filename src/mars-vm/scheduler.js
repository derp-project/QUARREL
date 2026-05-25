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

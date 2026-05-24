export function normalizeReplayIndex(index) {
  if (!index || typeof index !== 'object' || !Array.isArray(index.items)) {
    return { items: [] };
  }
  return { items: [...index.items] };
}

export function upsertReplayItem(index, item) {
  const normalized = normalizeReplayIndex(index);
  const existingIndex = normalized.items.findIndex((entry) => entry.matchId === item.matchId);
  if (existingIndex >= 0) {
    normalized.items.splice(existingIndex, 1, item);
  } else {
    normalized.items.push(item);
  }
  normalized.items.sort((left, right) => {
    const a = Date.parse(left.generatedAt || 0);
    const b = Date.parse(right.generatedAt || 0);
    return b - a;
  });
  return normalized;
}

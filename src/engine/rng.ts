/**
 * Deterministic Mulberry32 PRNG so single-player runs and future multiplayer
 * Durable Object rooms replay identically given the same seed.
 */
export function nextRand(state: number): { value: number; state: number } {
  let t = (state + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  const value = ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  return { value, state: t >>> 0 };
}

export function randInt(state: number, min: number, maxInclusive: number): { value: number; state: number } {
  const { value, state: next } = nextRand(state);
  return {
    value: min + Math.floor(value * (maxInclusive - min + 1)),
    state: next,
  };
}

export function shuffleDeterministic<T>(items: readonly T[], seedState: number): { items: T[]; state: number } {
  const arr = [...items];
  let s = seedState;
  for (let i = arr.length - 1; i > 0; i--) {
    const res = randInt(s, 0, i);
    s = res.state;
    const j = res.value;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { items: arr, state: s };
}

export function pickOneDeterministic<T>(items: readonly T[], seedState: number): { item: T; state: number } {
  const res = randInt(seedState, 0, items.length - 1);
  return { item: items[res.value], state: res.state };
}

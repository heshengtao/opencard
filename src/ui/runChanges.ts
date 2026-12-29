import type { CardInstance, RunState } from '../engine/types';

export interface RunChangeEvent {
  id: number;
  kind:
    | 'card_gain'
    | 'card_remove'
    | 'card_upgrade'
    | 'card_transform'
    | 'relic_gain'
    | 'relic_remove'
    | 'relic_exhaust';
  /** Resulting (or gained / removed / upgraded) card instance. */
  card?: CardInstance;
  /** Pre-transform card instance (only for `card_transform`). */
  fromCard?: CardInstance;
  relicId?: string;
}

export interface ResourceFxEvent {
  id: number;
  kind: 'gold_gain' | 'gold_spend' | 'hp_heal' | 'hp_loss' | 'max_hp_change';
  amount: number;
}

export interface RunChangeBatch {
  id: number;
  items: RunChangeEvent[];
}

/**
 * Pure diff between two RunStates of the same run.
 * Card identity (`defId`) changes on an existing `uid` are reported as a single
 * `card_transform` (never remove + gain, and never double-reported as upgrade).
 */
export function computeRunChangeDiff(
  prev: RunState | null | undefined,
  next: RunState | null | undefined,
  nextId: () => number
): { runItems: RunChangeEvent[]; resourceItems: ResourceFxEvent[] } {
  if (!runOrNull(prev) || !runOrNull(next) || prev.seed !== next.seed) {
    return { runItems: [], resourceItems: [] };
  }

  const prevDeckMap = new Map(prev.deck.map((c) => [c.uid, c]));
  const nextDeckUids = new Set(next.deck.map((c) => c.uid));
  const prevRelics = new Set(prev.relics);
  const nextRelics = new Set(next.relics);
  const prevExhausted = new Set(prev.exhaustedRelics ?? []);

  const runItems: RunChangeEvent[] = [];
  for (const c of next.deck) {
    const prevCard = prevDeckMap.get(c.uid);
    if (!prevCard) {
      runItems.push({ id: nextId(), kind: 'card_gain', card: c });
    } else if (prevCard.defId !== c.defId) {
      runItems.push({ id: nextId(), kind: 'card_transform', card: c, fromCard: prevCard });
    } else if (!prevCard.upgraded && c.upgraded) {
      runItems.push({ id: nextId(), kind: 'card_upgrade', card: c });
    }
  }
  for (const c of prev.deck) {
    if (!nextDeckUids.has(c.uid)) {
      runItems.push({ id: nextId(), kind: 'card_remove', card: c });
    }
  }
  for (const rid of next.relics) {
    if (!prevRelics.has(rid)) {
      runItems.push({ id: nextId(), kind: 'relic_gain', relicId: rid });
    }
  }
  for (const rid of prev.relics) {
    if (!nextRelics.has(rid)) {
      runItems.push({ id: nextId(), kind: 'relic_remove', relicId: rid });
    }
  }
  for (const rid of next.exhaustedRelics ?? []) {
    if (!prevExhausted.has(rid) && nextRelics.has(rid)) {
      runItems.push({ id: nextId(), kind: 'relic_exhaust', relicId: rid });
    }
  }

  const resourceItems: ResourceFxEvent[] = [];
  const prevEffGold = prev.gold + (prev.battle?.bonusGoldEarned ?? 0);
  const nextEffGold = next.gold + (next.battle?.bonusGoldEarned ?? 0);
  const goldDelta = nextEffGold - prevEffGold;
  if (goldDelta > 0) {
    resourceItems.push({ id: nextId(), kind: 'gold_gain', amount: goldDelta });
  } else if (goldDelta < 0) {
    resourceItems.push({ id: nextId(), kind: 'gold_spend', amount: -goldDelta });
  }

  const maxHpDelta = next.maxHp - prev.maxHp;
  if (maxHpDelta !== 0) {
    resourceItems.push({ id: nextId(), kind: 'max_hp_change', amount: maxHpDelta });
  }

  if (prev.phase !== 'battle' && next.phase !== 'battle') {
    const hpDelta = next.hp - prev.hp;
    if (hpDelta > 0) {
      resourceItems.push({ id: nextId(), kind: 'hp_heal', amount: hpDelta });
    } else if (hpDelta < 0) {
      resourceItems.push({ id: nextId(), kind: 'hp_loss', amount: -hpDelta });
    }
  }

  return { runItems, resourceItems };
}

function runOrNull(r: RunState | null | undefined): r is RunState {
  return Boolean(r);
}

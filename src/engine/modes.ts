import { CARDS, getCardDef } from './data/cards';
import { CHARACTER_ORDER, CHARACTERS } from './data/characters';
import { RELICS } from './data/relics';
import { pickOneDeterministic, shuffleDeterministic } from './rng';
import type { CardRarity, GameMode, PlayableCharacterId, RunState } from './types';

const UTC8_OFFSET_MS = 8 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Returns current calendar date `YYYY-MM-DD` in Beijing time (UTC+8). */
export function getDailyDateString(nowMs: number = Date.now()): string {
  const shifted = new Date(nowMs + UTC8_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDailyDateString(daysAgo: number, nowMs: number = Date.now()): string {
  return getDailyDateString(nowMs - daysAgo * MS_PER_DAY);
}

export function getRecentDailyDates(count = 14, nowMs: number = Date.now()): string[] {
  return Array.from({ length: count }, (_, idx) => getOffsetDailyDateString(idx, nowMs));
}

export function getMsUntilNextDailyReset(nowMs: number = Date.now()): number {
  const shiftedNow = nowMs + UTC8_OFFSET_MS;
  const msIntoDay = ((shiftedNow % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY;
  return MS_PER_DAY - msIntoDay;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Deterministic non-zero 32-bit FNV-1a hash from a daily date string. */
export function hashDateToSeed(dateStr: string): number {
  const input = `opencard-daily-${dateStr}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  return unsigned === 0 ? 20261228 : unsigned;
}

export function formatDailySeedLabel(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return '#DAILY';
  return `#D${parts[0].slice(-2)}${parts[1]}${parts[2]}`;
}

export interface DailyChallengeConfig {
  dateStr: string;
  seed: number;
  seedLabel: string;
  characterId: PlayableCharacterId;
  startingRelicId: string;
  startingDeckIds: string[];
}

const DAILY_CONFIG_CACHE = new Map<string, DailyChallengeConfig>();

/**
 * Generates the deterministic Daily Benchmark setup for a given UTC+8 date:
 * 1 playable character + 1 random starting relic + 12-card balanced deck.
 */
export function getDailyChallengeConfig(dateStr: string): DailyChallengeConfig {
  const cached = DAILY_CONFIG_CACHE.get(dateStr);
  if (cached) return cached;

  const seed = hashDateToSeed(dateStr);
  let state = seed >>> 0 || 1337;

  const playableChars = CHARACTER_ORDER.filter((id) => CHARACTERS[id].playable) as PlayableCharacterId[];
  const charPick = pickOneDeterministic(playableChars, state);
  state = charPick.state;
  const characterId = charPick.item;
  const charDef = CHARACTERS[characterId];

  const eligibleRelics = Object.values(RELICS)
    .filter(
      (r) =>
        (!r.owner || r.owner === characterId) &&
        (r.rarity === 'common' || r.rarity === 'rare') &&
        !r.checkpointOnly &&
        r.id !== charDef.startingRelicId
    )
    .sort((a, b) => a.id.localeCompare(b.id));

  const relicPick = pickOneDeterministic(eligibleRelics, state);
  state = relicPick.state;
  const startingRelicId = relicPick.item?.id ?? charDef.startingRelicId;

  const nonTokenPool = Object.values(CARDS)
    .filter(
      (c) =>
        (c.owner === characterId || c.owner === 'neutral') &&
        !c.isToken &&
        !c.giftCard &&
        !c.coopOnly &&
        c.rarity !== 'mythic' &&
        c.kind !== 'status'
    )
    .sort((a, b) => a.id.localeCompare(b.id));

  const basicAttackId =
    nonTokenPool.find((c) => c.rarity === 'basic' && c.kind === 'attack')?.id ??
    charDef.startingDeck[0];
  const basicSkillId =
    nonTokenPool.find((c) => c.rarity === 'basic' && c.kind === 'skill')?.id ??
    charDef.startingDeck[charDef.startingDeck.length - 1];

  const commons = nonTokenPool.filter((c) => c.rarity === 'common');
  const rares = nonTokenPool.filter((c) => c.rarity === 'rare');
  const showcases = nonTokenPool.filter((c) => c.rarity === 'epic' || c.rarity === 'legendary');

  const shuffledCommons = shuffleDeterministic(commons, state);
  state = shuffledCommons.state;
  const shuffledRares = shuffleDeterministic(rares, state);
  state = shuffledRares.state;
  const shuffledShowcases = shuffleDeterministic(showcases, state);
  state = shuffledShowcases.state;

  const startingDeckIds: string[] = [
    basicAttackId,
    basicAttackId,
    basicAttackId,
    basicSkillId,
    basicSkillId,
    basicSkillId,
    ...shuffledCommons.items.slice(0, 3).map((c) => c.id),
    ...shuffledRares.items.slice(0, 2).map((c) => c.id),
    ...shuffledShowcases.items.slice(0, 1).map((c) => c.id),
  ].filter(Boolean);

  // Pad safely to exactly 12 cards if any rarity bucket ever shrinks
  while (startingDeckIds.length < 12 && nonTokenPool.length > 0) {
    const extra = pickOneDeterministic(nonTokenPool, state);
    state = extra.state;
    startingDeckIds.push(extra.item.id);
  }

  const config: DailyChallengeConfig = {
    dateStr,
    seed,
    seedLabel: formatDailySeedLabel(dateStr),
    characterId,
    startingRelicId,
    startingDeckIds,
  };
  DAILY_CONFIG_CACHE.set(dateStr, config);
  return config;
}

export interface RunScoreBreakdown {
  floorScore: number;
  clearBonus: number;
  bossBonus: number;
  eliteBonus: number;
  hpBonus: number;
  turnBonus: number;
  loopBonus: number;
  total: number;
}

export function computeRunScore(run: RunState): RunScoreBreakdown {
  const isVictory = run.phase === 'victory';
  const mode: GameMode = run.mode ?? 'standard';
  const loop = Math.max(1, run.loop ?? 1);
  const floorScore = Math.max(0, run.totalFloorsCleared) * 20;
  const clearBonus = isVictory ? 1000 : 0;
  const bossBonus = Math.max(0, run.stats.bossesDefeated ?? 0) * 200;
  const eliteBonus = Math.max(0, run.stats.elitesDefeated ?? 0) * 100;
  const hpBonus = isVictory
    ? Math.round((Math.max(0, run.hp) / Math.max(1, run.maxHp)) * 350)
    : 0;
  const turnBonus = isVictory
    ? Math.max(0, 600 - Math.max(0, run.stats.turnsPlayed - 20) * 12)
    : Math.max(0, 120 - run.stats.turnsPlayed * 2);
  const loopBonus = mode === 'endless' ? Math.max(0, (loop - 1) * 800) : 0;
  const total =
    floorScore + clearBonus + bossBonus + eliteBonus + hpBonus + turnBonus + loopBonus;
  return {
    floorScore,
    clearBonus,
    bossBonus,
    eliteBonus,
    hpBonus,
    turnBonus,
    loopBonus,
    total,
  };
}

export interface DeckSummaryCard {
  defId: string;
  upgraded: boolean;
}

export interface DeckSummaryPayload {
  total: number;
  upgraded: number;
  topCards: DeckSummaryCard[];
}

export interface RunLeaderboardPayload {
  mode: 'daily' | 'endless';
  dailyDate?: string;
  characterId: PlayableCharacterId;
  victory: boolean;
  score: number;
  scoreBreakdown: RunScoreBreakdown;
  loopNum: number;
  actNum: number;
  floorNum: number;
  totalFloors: number;
  turnsPlayed: number;
  durationSec: number;
  hp: number;
  maxHp: number;
  elitesDefeated: number;
  bossesDefeated: number;
  relics: string[];
  deckSummary: DeckSummaryPayload;
}

const RARITY_SORT_RANK: Record<CardRarity, number> = {
  mythic: 6,
  legendary: 5,
  epic: 4,
  rare: 3,
  special: 2,
  common: 1,
  basic: 0,
  status: -1,
};

export function buildRunLeaderboardPayload(run: RunState): RunLeaderboardPayload {
  const mode: 'daily' | 'endless' = run.mode === 'daily' ? 'daily' : 'endless';
  const breakdown = computeRunScore(run);
  const startMs = run.startedAtMs ?? Date.now();
  const endMs = run.finishedAtMs ?? Date.now();
  const durationSec = Math.max(1, Math.min(86400, Math.round((endMs - startMs) / 1000)));
  const upgradedCount = run.deck.filter((c) => c.upgraded).length;

  const sortedDeck = [...run.deck].sort((a, b) => {
    const da = getCardDef(a.defId);
    const db = getCardDef(b.defId);
    const ra = RARITY_SORT_RANK[da.rarity] ?? 0;
    const rb = RARITY_SORT_RANK[db.rarity] ?? 0;
    if (ra !== rb) return rb - ra;
    if (a.upgraded !== b.upgraded) return a.upgraded ? -1 : 1;
    return a.defId.localeCompare(b.defId);
  });

  const topCards: DeckSummaryCard[] = sortedDeck.slice(0, 8).map((c) => ({
    defId: c.defId,
    upgraded: c.upgraded,
  }));

  return {
    mode,
    dailyDate: mode === 'daily' ? (run.dailyDate ?? getDailyDateString()) : undefined,
    characterId: run.characterId,
    victory: run.phase === 'victory',
    score: breakdown.total,
    scoreBreakdown: breakdown,
    loopNum: Math.max(1, run.loop ?? 1),
    actNum: Math.max(1, run.act),
    floorNum: Math.max(0, run.floor),
    totalFloors: Math.max(0, run.totalFloorsCleared),
    turnsPlayed: Math.max(0, run.stats.turnsPlayed),
    durationSec,
    hp: Math.max(0, run.hp),
    maxHp: Math.max(1, run.maxHp),
    elitesDefeated: Math.max(0, run.stats.elitesDefeated ?? 0),
    bossesDefeated: Math.max(0, run.stats.bossesDefeated ?? 0),
    relics: [...run.relics],
    deckSummary: {
      total: run.deck.length,
      upgraded: upgradedCount,
      topCards,
    },
  };
}

import { SAVE_KEY } from './saveKey';
import {
  beginEndPlayerTurnPhase,
  endPlayerTurn,
  playCard,
  resolvePendingHandChoice,
  resolveSingleEnemyTurn,
  startBattle,
  startNextPlayerTurn,
  triggerKoTakeback,
  triggerTenuki,
} from './battle';
import { TOTAL_ACTS } from './data/acts';
import {
  AFFIXES,
  attachAffixToCard,
  canAttachAffixToCard,
  rollWeightedAffix,
} from './data/affixes';
import {
  CARDS,
  COOP_CARD_IDS,
  GIFT_CARD_IDS,
  getCardDef,
  getRewardPoolForCharacter,
  MYTHIC_CARD_IDS,
  MYTHIC_CARDS_BY_PIONEER,
} from './data/cards';
import { isFuturesCardDef, isStarAspectCardDef } from './gptMechanics';
import { getCharacterDef } from './data/characters';
import {
  ANCIENT_PIONEER_ORDER,
  CHECKPOINT_OPTIONS,
  formatCheckpointText,
  getCheckpointOptionDef,
  getCheckpointOptionsForPioneerAndSlot,
} from './data/checkpoints';
import {
  getBossPoolForAct,
  getEliteEncounterPool,
  getNormalEncounterPool,
} from './data/enemies';
import { EVENTS, getEventDef } from './data/events';
import { getEligibleRelicsForRun, getRelicDef } from './data/relics';
import { clampStressLevel } from './data/stress';
import { generateActMap, getSelectableNodeIds } from './map';
import { getDailyChallengeConfig, getDailyDateString } from './modes';
import { nextRand, pickOneDeterministic, randInt, shuffleDeterministic } from './rng';
import { getStorageAdapter } from './storage';
import type {
  ActiveCheckpointState,
  ActiveEventState,
  ActNumber,
  BattleStartSnapshot,
  BattleState,
  CardInstance,
  CardRarity,
  CharacterId,
  CheckpointChoicePayload,
  CheckpointOptionRoll,
  Context21State,
  DeckCardTransformSpec,
  EventChoice,
  EventOutcomePayload,
  GameMode,
  PlayableCharacterId,
  RewardState,
  RunQuest,
  RunQuestTrigger,
  RunState,
  ShopState,
  TreasureChestVariant,
  TokenMatchState,
  TokenMatchTile,
} from './types';

export const TREASURE_CHEST_VARIANTS: TreasureChestVariant[] = [
  'classic',
  'vault',
  'obsidian',
  'archive',
];

export { SAVE_KEY } from './saveKey';

export interface CreateRunOptions {
  mode?: GameMode;
  stressLevel?: number;
  dailyDate?: string;
  dailySeedLabel?: string;
  startingRelicId?: string;
  startingDeckIds?: string[];
}

export function createInitialRun(
  characterId: PlayableCharacterId = 'deepseek',
  seed = Date.now() & 0xffffffff,
  opts?: CreateRunOptions
): RunState {
  const char = getCharacterDef(characterId);
  let nextUid = 1;
  const deckIds = (opts?.startingDeckIds ?? char.startingDeck).filter(
    (defId) => !getCardDef(defId).coopOnly
  );
  const deck: CardInstance[] = deckIds.map((defId) => ({
    uid: `d_${nextUid++}`,
    defId,
    upgraded: false,
  }));
  const startingRelicId = opts?.startingRelicId ?? char.startingRelicId;

  const mode: GameMode = opts?.mode ?? 'standard';
  const stressLevel = mode === 'standard' ? clampStressLevel(opts?.stressLevel) : 0;

  let run: RunState = {
    version: 4,
    seed,
    rngState: seed >>> 0 || 1337,
    mode,
    stressLevel,
    loop: 1,
    dailyDate: opts?.dailyDate,
    dailySeedLabel: opts?.dailySeedLabel,
    startedAtMs: Date.now(),
    phase: 'map',
    selectedCharacterId: characterId,
    characterId,
    hp: char.maxHp,
    maxHp: char.maxHp,
    baseEnergy: char.baseEnergy,
    gold: 95,
    deck,
    relics: [],
    exhaustedRelics: [],
    relicCharges: {},
    runCounters: {},
    freeShopPurgeAvailable: false,
    shopPurgeCount: 0,
    act: 1,
    visitedPioneers: [],
    totalFloorsCleared: 0,
    map: generateActMap(seed, 1, stressLevel),
    currentNodeId: null,
    visitedNodeIds: [],
    floor: 0,
    battle: null,
    reward: null,
    shop: null,
    activeEvent: null,
    activeCheckpoint: null,
    treasure: null,
    seenEventIds: [],
    unlockedEventIds: [],
    eventFlags: [],
    quests: [],
    campDone: false,
    nextUid,
    stats: {
      turnsPlayed: 0,
      cardsPlayed: 0,
      enemiesDefeated: 0,
      damageDealt: 0,
      elitesDefeated: 0,
      bossesDefeated: 0,
      goldEarned: 0,
      cardsAcquired: 0,
    },
  };
  return equipRelicOntoRun(run, startingRelicId);
}

export function createDailyRun(dateStr: string = getDailyDateString()): RunState {
  const cfg = getDailyChallengeConfig(dateStr);
  return createInitialRun(cfg.characterId, cfg.seed, {
    mode: 'daily',
    dailyDate: cfg.dateStr,
    dailySeedLabel: cfg.seedLabel,
    startingRelicId: cfg.startingRelicId,
    startingDeckIds: cfg.startingDeckIds,
  });
}

export function createEndlessRun(
  characterId: PlayableCharacterId = 'deepseek',
  seed = Date.now() & 0xffffffff
): RunState {
  return createInitialRun(characterId, seed, { mode: 'endless' });
}

export function continueRunIntoEndless(run: RunState): RunState {
  const transitioned: RunState = {
    ...run,
    mode: 'endless',
    finishedAtMs: undefined,
    loop: Math.max(1, run.loop ?? 1),
  };
  return advanceToNextAct(transitioned);
}

function makeDeckCard(run: RunState, defId: string, upgraded = false): CardInstance {
  return {
    uid: `d_${run.nextUid++}`,
    defId,
    upgraded,
  };
}

function stripConsumedGiftCards(deck: CardInstance[], battle: BattleState): CardInstance[] {
  const consumedUids = new Set(
    (battle.players[0]?.exhaustPile ?? []).filter((c) => c.consumed).map((c) => c.uid)
  );
  if (consumedUids.size === 0) return deck;
  return deck.filter((c) => !consumedUids.has(c.uid));
}

/**
 * Adds a card to the player's run deck and triggers `arch_seal` (技术白皮书):
 * +3 Max HP & +3 HP whenever an Epic or Legendary card is added!
 */
function hasActiveRunRelic(run: RunState, relicId: string): boolean {
  return run.relics.includes(relicId) && !(run.exhaustedRelics ?? []).includes(relicId);
}

/**
 * Deterministic priority random card removal (v2.1 deckbuilder cost rule):
 * Tier 1: non-starter or upgraded cards (`!starter || upgraded`).
 * Tier 2: unupgraded starter cards (fallback only when Tier 1 is exhausted).
 */
export function removeRandomCardsPreferringNonBasic(
  run: RunState,
  count: number,
  excludeMythic = true
): RunState {
  if (count <= 0) return run;
  let s = run.rngState;
  const pool = run.deck.filter((c) => {
    const def = getCardDef(c.defId);
    return excludeMythic ? def.rarity !== 'mythic' : true;
  });
  const tier1 = pool.filter((c) => !getCardDef(c.defId).starter || c.upgraded);
  const tier2 = pool.filter((c) => getCardDef(c.defId).starter && !c.upgraded);
  const sh1 = shuffleDeterministic(tier1, s);
  s = sh1.state;
  const sh2 = shuffleDeterministic(tier2, s);
  s = sh2.state;
  const dropUids = new Set([...sh1.items, ...sh2.items].slice(0, count).map((c) => c.uid));
  return {
    ...run,
    rngState: s,
    deck: run.deck.filter((c) => !dropUids.has(c.uid)),
  };
}

function consumeRelicCharges(
  run: RunState,
  trigger: 'enter_normal' | 'enter_battle' | 'victory'
): { run: RunState; triggeredIds: string[] } {
  const triggeredIds: string[] = [];
  const nextCharges = { ...(run.relicCharges ?? {}) };
  let nextExhausted = [...(run.exhaustedRelics ?? [])];
  for (const rid of run.relics) {
    if (nextExhausted.includes(rid)) continue;
    const def = getRelicDef(rid);
    if (def.chargeTrigger !== trigger) continue;
    const cur = nextCharges[rid] ?? def.defaultCharges ?? 0;
    if (cur <= 0) continue;
    triggeredIds.push(rid);
    const left = Math.max(0, cur - 1);
    nextCharges[rid] = left;
    if (left === 0 && !nextExhausted.includes(rid)) {
      nextExhausted.push(rid);
    }
  }
  if (triggeredIds.length === 0) return { run, triggeredIds };
  return {
    run: {
      ...run,
      relicCharges: nextCharges,
      exhaustedRelics: nextExhausted,
    },
    triggeredIds,
  };
}

function cloneJsonValue<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
}

function createBattleStartSnapshot(run: RunState): BattleStartSnapshot | undefined {
  if (run.phase !== 'battle' || !run.battle) return undefined;
  const battleClone = cloneJsonValue(run.battle);
  battleClone.koTakebackSnapshot = undefined;
  return {
    battle: battleClone,
    deck: run.deck.map((c) => ({ ...c, affixes: c.affixes ? [...c.affixes] : undefined })),
    stats: { ...run.stats },
    rngState: run.rngState,
  };
}

function cloneRunForRetrySnapshot(run: RunState): RunState {
  return {
    ...run,
    retrySnapshot: undefined,
    battleStartSnapshot: undefined,
    deck: run.deck.map((c) => ({ ...c })),
    relics: [...run.relics],
    exhaustedRelics: [...(run.exhaustedRelics ?? [])],
    relicCharges: { ...(run.relicCharges ?? {}) },
    runCounters: { ...(run.runCounters ?? {}) },
    map: run.map.map((n) => ({ ...n, nextIds: [...n.nextIds] })),
    visitedNodeIds: [...run.visitedNodeIds],
    visitedPioneers: [...(run.visitedPioneers ?? [])],
    seenEventIds: [...run.seenEventIds],
    unlockedEventIds: run.unlockedEventIds ? [...run.unlockedEventIds] : undefined,
    eventFlags: run.eventFlags ? [...run.eventFlags] : undefined,
    quests: run.quests ? run.quests.map((q) => ({ ...q })) : undefined,
    stats: { ...run.stats },
    battle: null,
  };
}

function addCardToRunDeck(
  run: RunState,
  defId: string,
  upgraded = false,
  opts?: { fromQuest?: boolean; affixes?: CardInstance['affixes'] }
): RunState {
  const def = getCardDef(defId);
  const hasDuplicate = run.deck.some((c) => c.defId === defId);
  const reviewBonus = hasActiveRunRelic(run, 'cp_code_review') && hasDuplicate;
  const finalUpgraded = upgraded || reviewBonus;
  let newCard = makeDeckCard(run, defId, finalUpgraded);
  if (opts?.affixes && opts.affixes.length > 0) {
    for (const afId of opts.affixes) {
      if (canAttachAffixToCard(newCard, afId)) {
        newCard = attachAffixToCard(newCard, afId);
      }
    }
  }
  const nextDeck = [...run.deck, newCard];
  let maxHp = run.maxHp;
  let hp = run.hp;
  let gold = run.gold + (reviewBonus ? 20 : 0);
  if (
    !def.giftCard &&
    run.relics.includes('arch_seal') &&
    (def.rarity === 'epic' || def.rarity === 'legendary')
  ) {
    maxHp += 3;
    hp = Math.min(maxHp, hp + 3);
  }
  if (hasActiveRunRelic(run, 'cp_compute_tithe')) {
    hp = Math.max(1, hp - 5);
  }
  const updated: RunState = {
    ...run,
    deck: nextDeck,
    maxHp,
    hp,
    gold,
    stats: {
      ...run.stats,
      cardsAcquired: (run.stats.cardsAcquired ?? 0) + 1,
      goldEarned: (run.stats.goldEarned ?? 0) + (reviewBonus ? 20 : 0),
    },
  };
  if (!opts?.fromQuest && def.kind !== 'status' && !def.giftCard) {
    return advanceQuests(updated, 'cards_gained', 1);
  }
  return updated;
}

/**
 * Canonical in-place deck card transform shared by checkpoints, events, and declarative specs.
 * Preserves each transformed card's `uid` and array position (so UI diffs emit `card_transform`,
 * never `card_remove` + `card_gain`), and does NOT trigger new-card gain quests or `arch_seal`.
 */
export function transformDeckCards(run: RunState, spec: DeckCardTransformSpec): RunState {
  const poolType = spec.pool ?? 'reward_elite';
  let s = run.rngState;

  const matchesTarget = (c: CardInstance): boolean => {
    const def = getCardDef(c.defId);
    switch (spec.target ?? 'starter') {
      case 'basic':
        return def.rarity === 'basic';
      case 'status':
        return def.kind === 'status';
      case 'non_starter':
        return !def.starter && def.kind !== 'status';
      case 'all':
        return true;
      case 'starter':
      default:
        return Boolean(def.starter);
    }
  };

  const explicitUidSet =
    spec.targetUids && spec.targetUids.length > 0 ? new Set(spec.targetUids) : null;
  let candidates: CardInstance[];
  if (explicitUidSet) {
    candidates = run.deck.filter((c) => explicitUidSet.has(c.uid));
  } else {
    candidates = run.deck.filter(matchesTarget);
    // Legacy starter-transform fallback: if no starter cards remain, allow common cards.
    if (candidates.length === 0 && (spec.target ?? 'starter') === 'starter') {
      candidates = run.deck.filter((c) => getCardDef(c.defId).rarity === 'common');
    }
  }

  if (candidates.length === 0) return run;

  const rareEpicClassPool =
    poolType === 'rare_epic_class'
      ? Object.values(CARDS)
          .filter(
            (c) =>
              c.owner === run.characterId &&
              !c.isToken &&
              !c.coopOnly &&
              (c.rarity === 'rare' || c.rarity === 'epic')
          )
          .map((c) => c.id)
      : [];
  const fixedPool = (spec.intoCardIds ?? []).filter(Boolean);

  const rollResultDefId = (source: CardInstance): string => {
    if (poolType === 'fixed') {
      if (fixedPool.length === 0) return source.defId;
      const pick = pickOneDeterministic(fixedPool, s);
      s = pick.state;
      return pick.item;
    }
    if (poolType === 'rare_epic_class') {
      if (rareEpicClassPool.length === 0) return source.defId;
      const pick = pickOneDeterministic(rareEpicClassPool, s);
      s = pick.state;
      return pick.item;
    }
    const rolled = rollCardChoices(run.characterId, s, 1, 'elite');
    s = rolled.state;
    return rolled.choices[0] ?? source.defId;
  };

  const replacements = new Map<string, CardInstance>();
  const buildReplacement = (source: CardInstance) => {
    const nextDefId = rollResultDefId(source);
    if (nextDefId === source.defId) return;
    replacements.set(source.uid, {
      ...source,
      defId: nextDefId,
      upgraded: spec.preserveUpgraded ? source.upgraded : false,
    });
  };

  if (explicitUidSet || spec.count === 'all') {
    for (const c of candidates) {
      buildReplacement(c);
    }
  } else {
    let left = Math.max(0, Math.floor(spec.count ?? 1));
    const avail = [...candidates];
    while (left > 0 && avail.length > 0) {
      const picked = pickOneDeterministic(avail, s);
      s = picked.state;
      const idx = avail.findIndex((c) => c.uid === picked.item.uid);
      if (idx >= 0) avail.splice(idx, 1);
      buildReplacement(picked.item);
      left--;
    }
  }

  if (replacements.size === 0) {
    return { ...run, rngState: s };
  }

  return {
    ...run,
    deck: run.deck.map((c) => replacements.get(c.uid) ?? c),
    rngState: s,
  };
}

/**
 * Equips a plugin onto the run, handling starter replacements (`replacesRelicId`)
 * and immediate on-pickup plugin effects (`arch_seal`, `weight_duplicator`, `context_bookmark`).
 */
function equipRelicOntoRun(run: RunState, relicId: string): RunState {
  const def = getRelicDef(relicId);
  const prevCharges = { ...(run.relicCharges ?? {}) };
  let exhaustedRelics = [...(run.exhaustedRelics ?? [])];

  if (run.relics.includes(relicId)) {
    if (def.defaultCharges !== undefined) {
      prevCharges[relicId] = (prevCharges[relicId] ?? 0) + def.defaultCharges;
      exhaustedRelics = exhaustedRelics.filter((id) => id !== relicId);
      return { ...run, relicCharges: prevCharges, exhaustedRelics };
    }
    return run;
  }

  let nextRelics: string[];
  if (def.replacesRelicId && run.relics.includes(def.replacesRelicId)) {
    nextRelics = run.relics.map((id) => (id === def.replacesRelicId ? relicId : id));
  } else {
    nextRelics = [...run.relics, relicId];
  }
  if (def.defaultCharges !== undefined) {
    prevCharges[relicId] = def.defaultCharges;
    exhaustedRelics = exhaustedRelics.filter((id) => id !== relicId);
  }

  let hp = run.hp;
  let maxHp = run.maxHp;
  const deck = [...run.deck];
  let rngState = run.rngState;
  let nextUid = run.nextUid;
  let pendingRelicDeckPicker = run.pendingRelicDeckPicker ?? null;

  if (relicId === 'arch_seal') {
    maxHp += 6;
    hp = Math.min(maxHp, hp + 6);
  }

  // P12 Weight Cloner (`weight_duplicator`): duplicate every card currently in deck on pickup
  if (relicId === 'weight_duplicator') {
    const clones: CardInstance[] = deck.map((c) => ({
      ...c,
      uid: `d_${nextUid++}`,
    }));
    deck.push(...clones);
  }

  // P6 System Prompt Pin (`context_bookmark`): pick 1 card from deck to permanently gain System (Innate)
  if (relicId === 'context_bookmark' && deck.length > 0) {
    pendingRelicDeckPicker = { relicId: 'context_bookmark', kind: 'grant_innate' };
  }

  return {
    ...run,
    hp,
    maxHp,
    deck,
    relics: nextRelics,
    exhaustedRelics,
    relicCharges: prevCharges,
    pendingRelicDeckPicker,
    rngState,
    nextUid,
  };
}

export function resolvePendingRelicDeckPicker(
  run: RunState,
  cardUid: string | null
): RunState {
  if (!run.pendingRelicDeckPicker) return run;
  const picker = run.pendingRelicDeckPicker;
  let nextDeck = run.deck;
  if (picker.kind === 'grant_innate' && cardUid && run.deck.some((c) => c.uid === cardUid)) {
    nextDeck = run.deck.map((c) =>
      c.uid === cardUid ? attachAffixToCard(c, 'affix_system') : c
    );
  }
  return {
    ...run,
    deck: nextDeck,
    pendingRelicDeckPicker: null,
  };
}

function rollWeightedRelic(
  characterId: PlayableCharacterId,
  ownedRelics: string[],
  rngState: number,
  weights: Array<{ rarity: 'common' | 'rare' | 'shop' | 'boss'; weight: number }>,
  excludeIds: string[] = []
): { relicId?: string; state: number } {
  const excluded = new Set(excludeIds);
  const buckets = weights
    .map((w) => ({
      ...w,
      ids: getEligibleRelicsForRun(characterId, ownedRelics, [w.rarity]).filter(
        (id) => !excluded.has(id)
      ),
    }))
    .filter((b) => b.ids.length > 0);

  if (buckets.length === 0) return { state: rngState };
  const totalW = buckets.reduce((sum, b) => sum + b.weight, 0);
  const roll = nextRand(rngState);
  let s = roll.state;
  let cursor = roll.value * totalW;
  let chosenBucket = buckets[buckets.length - 1];
  for (const b of buckets) {
    cursor -= b.weight;
    if (cursor <= 0) {
      chosenBucket = b;
      break;
    }
  }
  const picked = pickOneDeterministic(chosenBucket.ids, s);
  return { relicId: picked.item, state: picked.state };
}

/**
 * Slay-the-Spire style weighted rarity card reward rolling:
 * Normal rooms: 52% common / 30% rare / 13% epic / 5% legendary
 * Elite rooms:  28% common / 36% rare / 24% epic / 12% legendary
 */
function rollCardChoices(
  characterId: PlayableCharacterId,
  rngState: number,
  count = 3,
  tier: 'normal' | 'elite' | 'boss' = 'normal'
): { choices: string[]; state: number } {
  const pool = getRewardPoolForCharacter(characterId).filter(
    (id) => getCardDef(id).rarity !== 'mythic'
  );
  const byRarity: Record<CardRarity, string[]> = {
    basic: [],
    common: [],
    rare: [],
    epic: [],
    legendary: [],
    mythic: [],
    special: [],
    status: [],
  };
  for (const id of pool) {
    byRarity[getCardDef(id).rarity].push(id);
  }

  let s = rngState;
  const picked: string[] = [];

  for (let i = 0; i < count; i++) {
    const r = nextRand(s);
    s = r.state;
    const roll = r.value;
    let targetRarity: CardRarity;
    if (tier === 'boss') {
      targetRarity = roll < 0.25 ? 'rare' : roll < 0.7 ? 'epic' : 'legendary';
    } else if (tier === 'elite') {
      targetRarity = roll < 0.28 ? 'common' : roll < 0.64 ? 'rare' : roll < 0.88 ? 'epic' : 'legendary';
    } else {
      targetRarity = roll < 0.52 ? 'common' : roll < 0.82 ? 'rare' : roll < 0.95 ? 'epic' : 'legendary';
    }

    let bucket = byRarity[targetRarity].filter((id) => !picked.includes(id));
    if (bucket.length === 0) {
      bucket = pool.filter((id) => !picked.includes(id));
    }
    if (bucket.length === 0) break;
    const chosen = pickOneDeterministic(bucket, s);
    s = chosen.state;
    picked.push(chosen.item);
  }

  return { choices: picked, state: s };
}

function generateShop(run: RunState): { shop: ShopState; state: number } {
  let s = run.rngState;
  let mult = 1;
  for (const rid of run.relics) {
    if ((run.exhaustedRelics ?? []).includes(rid)) continue;
    const rDef = getRelicDef(rid);
    if (rDef.shopPriceMult) mult *= rDef.shopPriceMult;
  }
  const applyPrice = (base: number) => Math.max(10, Math.round(base * mult));

  const pool = getRewardPoolForCharacter(run.characterId).filter(
    (id) => getCardDef(id).rarity !== 'mythic'
  );
  const shuffledCards = shuffleDeterministic(pool, s);
  s = shuffledCards.state;

  const cards = shuffledCards.items.slice(0, 5).map((defId, idx) => {
    const def = getCardDef(defId);
    const priceRange: [number, number] =
      def.rarity === 'legendary'
        ? [90, 100]
        : def.rarity === 'epic'
          ? [76, 86]
          : def.rarity === 'rare'
            ? [62, 72]
            : [50, 58];
    const roll = randInt(s, priceRange[0], priceRange[1]);
    s = roll.state;
    return { id: `sc_${idx}`, defId, price: applyPrice(roll.value), sold: false };
  });

  // 2 dedicated Gift Card consumable slots (distinct types rolled from the 20-card voucher pool)
  const shuffledGifts = shuffleDeterministic(GIFT_CARD_IDS, s);
  s = shuffledGifts.state;
  const giftCards = shuffledGifts.items.slice(0, 2).map((defId, idx) => {
    const baseGift = getCardDef(defId).shopPrice ?? 18;
    const jitter = randInt(s, -2, 2);
    s = jitter.state;
    const floated = Math.max(10, Math.min(30, baseGift + jitter.value));
    return {
      id: `sg_${idx}`,
      defId,
      price: applyPrice(floated),
      sold: false,
    };
  });

  // 3 structured Slay-the-Spire style plugin slots:
  // Slot 0: Shop-exclusive plugin · Slot 1: Common/Rare plugin · Slot 2: Voluntary Boss/Overclock plugin
  const chosenRelicIds: string[] = [];
  const slotConfigs: Array<{
    weights: Array<{ rarity: 'common' | 'rare' | 'shop' | 'boss'; weight: number }>;
  }> = [
    { weights: [{ rarity: 'shop', weight: 1 }] },
    {
      weights: [
        { rarity: 'common', weight: 45 },
        { rarity: 'rare', weight: 55 },
      ],
    },
    { weights: [{ rarity: 'boss', weight: 1 }] },
    {
      weights: [
        { rarity: 'common', weight: 60 },
        { rarity: 'rare', weight: 40 },
      ],
    },
  ];

  for (const cfg of slotConfigs) {
    let pick = rollWeightedRelic(run.characterId, run.relics, s, cfg.weights, chosenRelicIds);
    s = pick.state;
    if (!pick.relicId) {
      pick = rollWeightedRelic(
        run.characterId,
        run.relics,
        s,
        [
          { rarity: 'common', weight: 1 },
          { rarity: 'rare', weight: 1 },
          { rarity: 'shop', weight: 1 },
          { rarity: 'boss', weight: 1 },
        ],
        chosenRelicIds
      );
      s = pick.state;
    }
    if (pick.relicId) chosenRelicIds.push(pick.relicId);
  }

  const relics = chosenRelicIds.map((relicId, idx) => {
    const rDef = getRelicDef(relicId);
    const priceRange: [number, number] =
      rDef.rarity === 'boss'
        ? [300, 350]
        : rDef.rarity === 'rare'
          ? [235, 285]
          : rDef.rarity === 'shop'
            ? [190, 230]
            : [150, 185];
    const roll = randInt(s, priceRange[0], priceRange[1]);
    s = roll.state;
    return {
      id: `sr_${idx}`,
      relicId,
      price: applyPrice(roll.value),
      sold: false,
    };
  });

  // Channel A: Shop Affix Sticker Lab (`词条贴纸机`)
  const affixRoll = rollWeightedAffix(s, [
    { rarity: 'common', weight: 52 },
    { rarity: 'rare', weight: 28 },
    { rarity: 'epic', weight: 13 },
    { rarity: 'legendary', weight: 5.5 },
    { rarity: 'mythic', weight: 1.5 },
  ]);
  s = affixRoll.state;
  let affixOffer: ShopState['affixOffer'] = undefined;
  if (affixRoll.affixId) {
    const baseAffix = AFFIXES[affixRoll.affixId].shopPrice;
    const jitter = randInt(s, -5, 5);
    s = jitter.state;
    const floatedAffix = Math.max(50, Math.min(150, baseAffix + jitter.value));
    affixOffer = {
      affixId: affixRoll.affixId,
      price: applyPrice(floatedAffix),
      used: false,
    };
  }

  const purgeBase = 50 + (run.shopPurgeCount ?? 0) * 25;

  return {
    shop: {
      cards,
      giftCards,
      relics,
      purgePrice: run.freeShopPurgeAvailable
        ? 0
        : applyPrice(
            run.relics.includes('claude_billion_receipt') && !run.exhaustedRelics.includes('claude_billion_receipt')
              ? Math.floor(purgeBase * 0.7)
              : purgeBase
          ),
      purgeUsed: false,
      freeRefreshAvailable:
        run.relics.includes('gemini_ai_studio_pass') &&
        !run.exhaustedRelics.includes('gemini_ai_studio_pass'),
      purchasesThisVisit: 0,
      affixOffer,
    },
    state: s,
  };
}

function rollRewardCardAffixes(
  cardChoices: string[],
  tier: 'battle' | 'elite' | 'boss',
  rngState: number
): { map: Record<string, CardInstance['affixes']>; state: number } {
  let s = rngState;
  const chance = tier === 'boss' ? 0.4 : tier === 'elite' ? 0.25 : 0.12;
  const weights =
    tier === 'boss'
      ? [
          { rarity: 'common' as const, weight: 25 },
          { rarity: 'rare' as const, weight: 40 },
          { rarity: 'epic' as const, weight: 22 },
          { rarity: 'legendary' as const, weight: 10 },
          { rarity: 'mythic' as const, weight: 3 },
        ]
      : tier === 'elite'
        ? [
            { rarity: 'common' as const, weight: 45 },
            { rarity: 'rare' as const, weight: 38 },
            { rarity: 'epic' as const, weight: 13 },
            { rarity: 'legendary' as const, weight: 3.5 },
            { rarity: 'mythic' as const, weight: 0.5 },
          ]
        : [
            { rarity: 'common' as const, weight: 75 },
            { rarity: 'rare' as const, weight: 22 },
            { rarity: 'epic' as const, weight: 3 },
          ];
  const map: Record<string, CardInstance['affixes']> = {};
  for (const defId of cardChoices) {
    const r = nextRand(s);
    s = r.state;
    if (r.value >= chance) continue;
    const probe: CardInstance = { uid: 'probe', defId, upgraded: false };
    const picked = rollWeightedAffix(s, weights, (id) => canAttachAffixToCard(probe, id));
    s = picked.state;
    if (picked.affixId) {
      map[defId] = [picked.affixId];
    }
  }
  return { map, state: s };
}

function computeUpgradedChoiceIds(run: RunState, cardChoices: string[]): string[] {
  if (run.relics.includes('github_sponsor') && cardChoices.length > 0) {
    return [cardChoices[0]];
  }
  return [];
}

export function buildRewardForCoopPlayer(
  run: RunState,
  nodeType: 'battle' | 'elite' | 'boss',
  playerCount = 2
): { reward: RewardState; state: number } {
  const rolled = buildReward(run, nodeType);
  if (playerCount < 2) return rolled;
  // Every co-op clear offers at least one dedicated support card so the 12-card
  // co-op pool is discoverable through normal play. Rerolls use the standard pool.
  const pick = pickOneDeterministic(COOP_CARD_IDS, rolled.state);
  const choices = [...rolled.reward.cardChoices];
  if (choices.length === 0) choices.push(pick.item);
  else choices[choices.length - 1] = pick.item;
  return {
    reward: {
      ...rolled.reward,
      cardChoices: choices,
      upgradedChoiceIds: computeUpgradedChoiceIds(run, choices),
    },
    state: pick.state,
  };
}

function ensureFreeTierAdOffer(
  run: RunState,
  choices: string[],
  rngState: number
): { choices: string[]; state: number } {
  if (
    !run.relics.includes('gpt_free_tier_ads') ||
    choices.length === 0 ||
    choices.some((id) => isStarAspectCardDef(id) || isFuturesCardDef(id))
  ) {
    return { choices, state: rngState };
  }
  const pool = getRewardPoolForCharacter(run.characterId).filter(
    (id) => !choices.includes(id) && (isStarAspectCardDef(id) || isFuturesCardDef(id))
  );
  if (pool.length === 0) return { choices, state: rngState };
  const picked = pickOneDeterministic(pool, rngState);
  const next = [...choices];
  next[next.length - 1] = picked.item;
  return { choices: next, state: picked.state };
}

function buildReward(
  run: RunState,
  nodeType: 'battle' | 'elite' | 'boss',
  opts?: { speedrunBonus?: boolean }
): { reward: RewardState; state: number } {
  let s = run.rngState;
  const goldRoll = randInt(
    s,
    nodeType === 'boss' ? 85 : nodeType === 'elite' ? 50 : 28,
    nodeType === 'boss' ? 115 : nodeType === 'elite' ? 70 : 44
  );
  s = goldRoll.state;
  const bountyBonus = run.relics.includes('bounty_crawler') ? 15 : 0;
  const crowdfundBonus = run.relics.includes('open_crowdfund') ? 25 : 0;
  const speedrunGold = opts?.speedrunBonus ? 35 : 0;
  let goldMult = 1;
  if (hasActiveRunRelic(run, 'virus_half_gold')) goldMult *= 0.5;
  if (hasActiveRunRelic(run, 'cp_checkpoint_restore')) goldMult *= 0.85;
  const rawGold = goldRoll.value + bountyBonus + crowdfundBonus + speedrunGold;
  const finalGold = Math.max(0, Math.round(rawGold * goldMult));

  const hasMultimodal = hasActiveRunRelic(run, 'cp_multimodal_fusion');
  const hasComputeTithe = hasActiveRunRelic(run, 'cp_compute_tithe');
  const choiceCount = Math.max(1, 3 - (hasMultimodal ? 1 : 0));
  const rollTier: 'normal' | 'elite' | 'boss' =
    nodeType === 'boss' || hasComputeTithe || opts?.speedrunBonus
      ? 'boss'
      : nodeType === 'elite'
        ? 'elite'
        : 'normal';
  const cardRoll = rollCardChoices(run.characterId, s, choiceCount, rollTier);
  const ensured = ensureFreeTierAdOffer(run, cardRoll.choices, cardRoll.state);
  const finalChoices = ensured.choices;
  s = ensured.state;
  const affixMapRoll = rollRewardCardAffixes(finalChoices, nodeType, s);
  s = affixMapRoll.state;

  let relicId: string | undefined;
  let bossRelicChoices: string[] | undefined;
  if (nodeType === 'boss') {
    const pickedBossRelics: string[] = [];
    for (let i = 0; i < 3; i++) {
      let rp = rollWeightedRelic(
        run.characterId,
        run.relics,
        s,
        [{ rarity: 'boss', weight: 1 }],
        pickedBossRelics
      );
      s = rp.state;
      if (!rp.relicId) {
        rp = rollWeightedRelic(
          run.characterId,
          run.relics,
          s,
          [{ rarity: 'rare', weight: 1 }],
          pickedBossRelics
        );
        s = rp.state;
      }
      if (rp.relicId) pickedBossRelics.push(rp.relicId);
    }
    if (pickedBossRelics.length > 0) {
      bossRelicChoices = pickedBossRelics;
    }
  } else if (nodeType === 'elite') {
    const rp = rollWeightedRelic(run.characterId, run.relics, s, [
      { rarity: 'common', weight: 45 },
      { rarity: 'rare', weight: 40 },
      { rarity: 'boss', weight: 15 },
    ]);
    s = rp.state;
    relicId = rp.relicId;
  }

  const rerollsRemaining =
    (run.relics.includes('free_reroll_chip') ? 2 : 1) + (hasComputeTithe ? 1 : 0);
  const isBossReward = nodeType === 'boss';
  const isEndlessLoopWrap = isBossReward && (run.mode ?? 'standard') === 'endless' && run.act >= TOTAL_ACTS;
  const nextActNumber = isBossReward
    ? isEndlessLoopWrap
      ? (1 as ActNumber)
      : (Math.min(TOTAL_ACTS, run.act + 1) as ActNumber)
    : undefined;
  const nextLoopNumber = isBossReward
    ? isEndlessLoopWrap
      ? (run.loop ?? 1) + 1
      : (run.loop ?? 1)
    : undefined;
  const degradedCheckpoint =
    isBossReward &&
    (run.mode ?? 'standard') === 'standard' &&
    clampStressLevel(run.stressLevel) >= 7;
  const nextActHealPreview = isBossReward
    ? degradedCheckpoint
      ? 0
      : Math.max(0, run.maxHp - run.hp)
    : undefined;

  return {
    reward: {
      gold: finalGold,
      goldClaimed: false,
      cardChoices: finalChoices,
      upgradedChoiceIds: computeUpgradedChoiceIds(run, finalChoices),
      cardChoiceAffixes: Object.keys(affixMapRoll.map).length > 0
        ? (affixMapRoll.map as RewardState['cardChoiceAffixes'])
        : undefined,
      cardClaimed: false,
      relicId,
      relicClaimed: !relicId && !bossRelicChoices,
      rerollUsed: false,
      rerollsRemaining,
      isBossReward,
      bossRelicChoices,
      nextActNumber,
      nextLoopNumber,
      nextActHealPreview,
    },
    state: s,
  };
}

function buildActiveCheckpoint(
  run: RunState,
  opts?: { isCoop?: boolean; forcedPioneerId?: ActiveCheckpointState['pioneerId'] }
): { checkpoint: ActiveCheckpointState; state: number } {
  let s = run.rngState;
  const unvisited = ANCIENT_PIONEER_ORDER.filter((id) => !(run.visitedPioneers ?? []).includes(id));
  const pioneerPool = unvisited.length > 0 ? unvisited : ANCIENT_PIONEER_ORDER;
  let pioneerId: ActiveCheckpointState['pioneerId'];
  if (opts?.forcedPioneerId && ANCIENT_PIONEER_ORDER.includes(opts.forcedPioneerId)) {
    pioneerId = opts.forcedPioneerId;
  } else {
    const pioneerPick = pickOneDeterministic(pioneerPool, s);
    s = pioneerPick.state;
    pioneerId = pioneerPick.item;
  }
  const pioneerMythicPool = MYTHIC_CARDS_BY_PIONEER[pioneerId];

  const usedMythics = new Set<string>();
  const usedRelics = new Set<string>(run.relics);
  const hasBasicCard = run.deck.some((c) => Boolean(getCardDef(c.defId).starter));
  const options: CheckpointOptionRoll[] = [];

  for (const slot of [1, 2, 3] as const) {
    let candidates = getCheckpointOptionsForPioneerAndSlot(pioneerId, slot);
    if (!hasBasicCard) {
      candidates = candidates.filter((o) => o.id !== 't2_rewrite_basics');
    }
    if (opts?.isCoop) {
      candidates = candidates.filter((o) => !o.coopDisabled);
    }
    const pickedOpt = pickOneDeterministic(candidates, s);
    s = pickedOpt.state;
    const def = pickedOpt.item;

    const cardIds: string[] = [];
    if (def.rollMythicCards && def.rollMythicCards > 0) {
      for (let i = 0; i < def.rollMythicCards; i++) {
        let pool = pioneerMythicPool.filter((id) => !usedMythics.has(id));
        if (pool.length === 0) pool = [...pioneerMythicPool];
        const cp = pickOneDeterministic(pool, s);
        s = cp.state;
        usedMythics.add(cp.item);
        cardIds.push(cp.item);
      }
    }
    if (def.rollEpicClassCard) {
      const epicPool = Object.values(CARDS)
        .filter(
          (c) =>
            c.owner === run.characterId &&
            !c.isToken &&
            !c.coopOnly &&
            c.rarity === 'epic'
        )
        .map((c) => c.id);
      if (epicPool.length > 0) {
        const ep = pickOneDeterministic(epicPool, s);
        s = ep.state;
        cardIds.push(ep.item);
      }
    }
    if (def.rollHighRarityClassCards && def.rollHighRarityClassCards > 0) {
      const highPool = Object.values(CARDS)
        .filter(
          (c) =>
            c.owner === run.characterId &&
            !c.isToken &&
            !c.coopOnly &&
            (c.rarity === 'epic' || c.rarity === 'legendary')
        )
        .map((c) => c.id);
      const pickedHigh = new Set<string>();
      for (let i = 0; i < def.rollHighRarityClassCards; i++) {
        const avail = highPool.filter((id) => !pickedHigh.has(id));
        const pool = avail.length > 0 ? avail : highPool;
        if (pool.length === 0) break;
        const hpPick = pickOneDeterministic(pool, s);
        s = hpPick.state;
        pickedHigh.add(hpPick.item);
        cardIds.push(hpPick.item);
      }
    }
    if (def.id === 'g3_shusaku_scroll') {
      cardIds.push('myth_move_37', 'myth_mcts_foresight');
    }

    const relicIds: string[] = [...(def.grantRelicIds ?? [])];
    if (def.rollRelicRarities && def.rollRelicRarities.length > 0) {
      for (const rarity of def.rollRelicRarities) {
        const rp = rollWeightedRelic(
          run.characterId,
          run.relics,
          s,
          [{ rarity, weight: 1 }],
          Array.from(usedRelics)
        );
        s = rp.state;
        if (rp.relicId) {
          usedRelics.add(rp.relicId);
          relicIds.push(rp.relicId);
        }
      }
    }

    options.push({
      id: def.id,
      slot,
      cardIds: cardIds.length > 0 ? cardIds : undefined,
      upgradedCardPreview: def.upgradedCardPreview,
      relicIds: relicIds.length > 0 ? relicIds : undefined,
      penaltyRelicIds: def.penaltyRelicIds?.length ? [...def.penaltyRelicIds] : undefined,
    });
  }

  return {
    checkpoint: {
      pioneerId,
      options,
    },
    state: s,
  };
}

export function enterMapNode(
  run: RunState,
  nodeId: string,
  opts?: { isCoop?: boolean }
): RunState {
  const selectable = getSelectableNodeIds(run.map, run.currentNodeId);
  if (!selectable.includes(nodeId)) return run;
  const node = run.map.find((n) => n.id === nodeId);
  if (!node) return run;

  let next: RunState = {
    ...run,
    currentNodeId: nodeId,
    visitedNodeIds: [...run.visitedNodeIds, nodeId],
    floor: node.floor,
    totalFloorsCleared:
      node.type === 'checkpoint' ? run.totalFloorsCleared : run.totalFloorsCleared + 1,
    map: run.map.map((n) => (n.id === nodeId ? { ...n, cleared: true } : n)),
    reward: null,
    shop: null,
    activeEvent: null,
    activeCheckpoint: null,
    treasure: null,
    campDone: false,
    campCardChoices: undefined,
  };

  if (node.floor >= 1) {
    next = advanceQuests(next, 'nodes_cleared', 1);
  }

  if (node.type === 'checkpoint') {
    const built = buildActiveCheckpoint(next, { isCoop: opts?.isCoop });
    const degradedChoicePending =
      !opts?.isCoop &&
      next.act >= 2 &&
      (next.mode ?? 'standard') === 'standard' &&
      clampStressLevel(next.stressLevel) >= 7;
    next.activeCheckpoint = {
      ...built.checkpoint,
      degradedChoicePending: degradedChoicePending || undefined,
    };
    next.visitedPioneers = next.visitedPioneers.includes(built.checkpoint.pioneerId)
      ? [...next.visitedPioneers]
      : [...next.visitedPioneers, built.checkpoint.pioneerId];
    next.rngState = built.state;
    next.phase = 'checkpoint';
    return next;
  }

  if (node.type === 'event' && hasActiveRunRelic(next, 'cp_hackathon')) {
    next.gold += 30;
    next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + 30 };
  }

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    // Save retry snapshot BEFORE entering battle when Retry Snapshot contract is armed
    if (
      !opts?.isCoop &&
      hasActiveRunRelic(next, 'cp_checkpoint_restore') &&
      !(next.runCounters?.retryActive)
    ) {
      next.retrySnapshot = cloneRunForRetrySnapshot(run);
      next.runCounters = { ...(next.runCounters ?? {}), retryNodeId: node.floor };
    }

    let enemyDefIds: string[];
    if (node.type === 'boss') {
      const bossPool = getBossPoolForAct(next.act);
      const pickedBoss = pickOneDeterministic(bossPool, next.rngState);
      next.rngState = pickedBoss.state;
      enemyDefIds = [node.bossId && bossPool.includes(node.bossId) ? node.bossId : pickedBoss.item];
    } else {
      const encPool =
        node.type === 'elite'
          ? getEliteEncounterPool(next.act)
          : getNormalEncounterPool(next.act, node.floor);
      const picked = pickOneDeterministic(encPool, next.rngState);
      next.rngState = picked.state;
      enemyDefIds = picked.item;
    }

    let applyOneHpOpener = false;
    const consumedBattle = consumeRelicCharges(next, 'enter_battle');
    next = consumedBattle.run;
    if (consumedBattle.triggeredIds.includes('one_hp_opener')) {
      applyOneHpOpener = true;
    }
    if (node.type === 'battle') {
      const consumed = consumeRelicCharges(next, 'enter_normal');
      next = consumed.run;
    }

    next.battle = startBattle({
      seed: next.seed,
      rngState: next.rngState,
      act: next.act,
      loop: next.loop ?? 1,
      stressLevel: (next.mode ?? 'standard') === 'standard' ? clampStressLevel(next.stressLevel) : 0,
      stressAffixId: node.stressAffixId,
      floor: node.floor,
      nodeType: node.type,
      characterId: next.characterId,
      hp: next.hp,
      maxHp: next.maxHp,
      baseEnergy: next.baseEnergy,
      deck: next.deck,
      relics: next.relics,
      exhaustedRelics: next.exhaustedRelics ?? [],
      relicCharges: next.relicCharges ?? {},
      runCounters: next.runCounters ?? {},
      applyOneHpOpener,
      gold: next.gold,
      enemyDefIds,
    });
    next.rngState = next.battle.rngState;
    next.phase = 'battle';
    next.battleStartSnapshot = createBattleStartSnapshot(next);
    return next;
  }

  if (node.type === 'camp') {
    const rolled = rollCardChoices(next.characterId, next.rngState, 3, 'normal');
    next.campCardChoices = rolled.choices;
    next.rngState = rolled.state;
    next.phase = 'camp';
    return next;
  }

  if (node.type === 'shop') {
    const s = generateShop(next);
    next.shop = s.shop;
    next.rngState = s.state;
    next.phase = 'shop';
    return next;
  }

  if (node.type === 'treasure') {
    const goldRoll = randInt(next.rngState, 35, 55);
    next.rngState = goldRoll.state;
    // Supply Cache always rolls safe Common/Rare plugins (70% Rare / 30% Common) — never forces a downside Boss plugin!
    const rp = rollWeightedRelic(next.characterId, next.relics, next.rngState, [
      { rarity: 'rare', weight: 70 },
      { rarity: 'common', weight: 30 },
    ]);
    next.rngState = rp.state;
    const relicId = rp.relicId;
    let bonusCardDefId: string | undefined;
    let gold = goldRoll.value;

    if (!relicId) {
      gold += 75;
      const rolled = rollCardChoices(next.characterId, next.rngState, 1, 'elite');
      next.rngState = rolled.state;
      bonusCardDefId = rolled.choices[0];
    }

    const mimicRoll = nextRand(next.rngState);
    next.rngState = mimicRoll.state;
    const isMimic = mimicRoll.value < 0.25;

    const chestPick = pickOneDeterministic(TREASURE_CHEST_VARIANTS, next.rngState);
    next.rngState = chestPick.state;

    next.treasure = {
      opened: false,
      relicId,
      gold,
      bonusCardDefId,
      isMimic,
      chestVariant: chestPick.item,
    };
    next.phase = 'treasure';
    return next;
  }

  // Prioritize unlocked chain-only events (75% chance when available), else unseen act-eligible standard events
  const unlocked = next.unlockedEventIds ?? [];
  const unseenChains = EVENTS.filter(
    (e) =>
      e.chainOnly &&
      unlocked.includes(e.id) &&
      !next.seenEventIds.includes(e.id) &&
      (e.minAct === undefined || next.act >= e.minAct) &&
      (e.maxAct === undefined || next.act <= e.maxAct)
  );
  const eligibleStd = EVENTS.filter(
    (e) =>
      !e.chainOnly &&
      (e.minAct === undefined || next.act >= e.minAct) &&
      (e.maxAct === undefined || next.act <= e.maxAct)
  );
  const unseenStd = eligibleStd.filter((e) => !next.seenEventIds.includes(e.id));
  let pickedEv = unseenStd[0] ?? eligibleStd[0] ?? EVENTS[0];
  if (unseenChains.length > 0) {
    const chRoll = nextRand(next.rngState);
    next.rngState = chRoll.state;
    if (chRoll.value < 0.75 || unseenStd.length === 0) {
      const p = pickOneDeterministic(unseenChains, next.rngState);
      next.rngState = p.state;
      pickedEv = p.item;
    } else {
      const p = pickOneDeterministic(unseenStd, next.rngState);
      next.rngState = p.state;
      pickedEv = p.item;
    }
  } else {
    const pool = unseenStd.length > 0 ? unseenStd : eligibleStd.length > 0 ? eligibleStd : EVENTS.filter((e) => !e.chainOnly);
    const p = pickOneDeterministic(pool, next.rngState);
    next.rngState = p.state;
    pickedEv = p.item;
  }

  next.seenEventIds = [...next.seenEventIds, pickedEv.id];
  const createdEv = createActiveEventForRun(next, pickedEv.id);
  next.rngState = createdEv.rngState;
  next.activeEvent = createdEv.activeEvent;
  next.phase = 'event';
  return next;
}

export function createActiveEventForRun(
  run: RunState,
  eventId: string
): { activeEvent: ActiveEventState; rngState: number } {
  const pickedEv = getEventDef(eventId);
  if (pickedEv.miniGame === 'token_match') {
    const mg = createTokenMatchState(run);
    return {
      activeEvent: {
        defId: pickedEv.id,
        miniGameState: mg.state,
        stepCount: 0,
        historyLog: [],
      },
      rngState: mg.rngState,
    };
  }
  if (pickedEv.miniGame === 'context_21') {
    return {
      activeEvent: {
        defId: pickedEv.id,
        miniGameState: createContext21State(),
        stepCount: 0,
        historyLog: [],
      },
      rngState: run.rngState,
    };
  }
  return {
    activeEvent: { defId: pickedEv.id, stepCount: 0, historyLog: [] },
    rngState: run.rngState,
  };
}

export function finalizeBattleIfEnded(run: RunState): RunState {
  if (!run.battle) return run;
  const b = run.battle;
  const p = b.players[0];

  const reviewerMaxHpBonus = p.counters.reviewerMaxHpBonus ?? 0;
  const nextMaxHp = run.maxHp + reviewerMaxHpBonus;

  const removedSet = new Set(p.removedRelicsBattle ?? []);
  const remainingRelics =
    removedSet.size > 0 ? run.relics.filter((rid) => !removedSet.has(rid)) : run.relics;

  const updated: RunState = {
    ...run,
    deck: stripConsumedGiftCards(run.deck, b),
    relics: remainingRelics,
    maxHp: nextMaxHp,
    hp: Math.min(nextMaxHp, p.hp + reviewerMaxHpBonus),
    exhaustedRelics: [...(p.exhaustedRelics ?? run.exhaustedRelics ?? [])],
    rngState: b.rngState,
  };

  if (b.status === 'defeat') {
    // Retry Snapshot (`cp_checkpoint_restore`): consume once & replay the node cleanly!
    if (hasActiveRunRelic(updated, 'cp_checkpoint_restore') && updated.retrySnapshot) {
      const snap = cloneRunForRetrySnapshot(updated.retrySnapshot);
      const nextExhausted = [...(snap.exhaustedRelics ?? [])];
      if (!nextExhausted.includes('cp_checkpoint_restore')) {
        nextExhausted.push('cp_checkpoint_restore');
      }
      const nextCharges = { ...(snap.relicCharges ?? {}), cp_checkpoint_restore: 0 };
      const retryReady: RunState = {
        ...snap,
        exhaustedRelics: nextExhausted,
        relicCharges: nextCharges,
        runCounters: { ...(snap.runCounters ?? {}), retryActive: 1 },
        retrySnapshot: undefined,
      };
      const targetNodeId = updated.currentNodeId;
      if (targetNodeId) {
        return enterMapNode(retryReady, targetNodeId);
      }
      return retryReady;
    }
    updated.phase = 'defeat';
    updated.battleStartSnapshot = undefined;
    updated.finishedAtMs = Date.now();
    return updated;
  }

  if (b.status === 'victory') {
    let winState: RunState = { ...updated };
    // Clear retrySnapshot & battleStartSnapshot & apply -6 Max HP penalty if this win came from a triggered retry
    winState.retrySnapshot = undefined;
    winState.battleStartSnapshot = undefined;
    if (winState.runCounters?.retryActive) {
      winState.maxHp = Math.max(20, winState.maxHp - 6);
      winState.hp = Math.min(winState.hp, winState.maxHp);
      winState.runCounters = { ...(winState.runCounters ?? {}), retryActive: 0 };
    }
    if (winState.relics.includes('cooldown_fan') && p.totalHpLostBattle === 0) {
      winState.gold += 15;
      winState.stats = { ...winState.stats, goldEarned: (winState.stats.goldEarned ?? 0) + 15 };
      winState.maxHp += 2;
      winState.hp = Math.min(winState.maxHp, winState.hp + 2);
    }
    if (winState.relics.includes('github_sponsor') && p.openSourceCount >= 4) {
      winState.hp = Math.min(winState.maxHp, winState.hp + 6);
    }
    // Dragon Slayer (`cp_titan_go`): relative kills since pickup; +2 Max HP & +2 HP per kill
    if (hasActiveRunRelic(winState, 'cp_titan_go')) {
      const gained = b.enemies.length;
      const prevKills = winState.runCounters?.titanKills ?? 0;
      winState.runCounters = {
        ...(winState.runCounters ?? {}),
        titanKills: prevKills + gained,
      };
      winState.maxHp += gained * 2;
      winState.hp = Math.min(winState.maxHp, winState.hp + gained * 2);
    }
    // Generic K1 victory charge decrement (cp_zero_fixed_point, cp_pr_storm, cp_loss_inversion, cp_supercluster_sprint)
    winState = consumeRelicCharges(winState, 'victory').run;

    const speedrunBonus =
      hasActiveRunRelic(winState, 'cp_turn_limit_oath') &&
      b.turn <= (b.nodeType === 'battle' ? 4 : 6);

    const rawBonusGold = b.bonusGoldEarned + (b.isMimicBattle ? 50 : 0);
    const adjBonusGold =
      b.coldStartGoldHalfActive && rawBonusGold > 0
        ? Math.floor(rawBonusGold / 2)
        : rawBonusGold;
    winState.gold = Math.max(0, winState.gold + adjBonusGold);
    if (adjBonusGold > 0) {
      winState.stats = { ...winState.stats, goldEarned: (winState.stats.goldEarned ?? 0) + adjBonusGold };
    }
    if (b.bountyRefineGranted) {
      const upgradable = winState.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
      if (upgradable.length > 0) {
        const upPick = pickOneDeterministic(upgradable, winState.rngState);
        winState.rngState = upPick.state;
        winState.deck = winState.deck.map((c) =>
          c.uid === upPick.item.uid ? { ...c, upgraded: true } : c
        );
      }
    }
    if (b.bonusGiftCardDefId && CARDS[b.bonusGiftCardDefId]) {
      winState = addCardToRunDeck(winState, b.bonusGiftCardDefId);
    }
    winState.stats = {
      ...winState.stats,
      enemiesDefeated: winState.stats.enemiesDefeated + b.enemies.length,
      elitesDefeated: (winState.stats.elitesDefeated ?? 0) + (b.nodeType === 'elite' ? 1 : 0),
      bossesDefeated: (winState.stats.bossesDefeated ?? 0) + (b.nodeType === 'boss' ? 1 : 0),
    };
    winState = advanceQuests(winState, 'battles_won', 1);
    winState = advanceQuests(winState, 'enemies_defeated', b.enemies.length);
    if (b.nodeType === 'boss') {
      if ((winState.mode ?? 'standard') !== 'endless' && winState.act >= TOTAL_ACTS) {
        winState.battle = null;
        winState.phase = 'victory';
        winState.finishedAtMs = Date.now();
        return winState;
      }
      const r = buildReward(winState, 'boss', { speedrunBonus });
      if (b.coldStartGoldHalfActive) {
        r.reward.gold = Math.floor(r.reward.gold / 2);
      }
      winState.reward = r.reward;
      winState.rngState = r.state;
      winState.battle = null;
      winState.phase = 'reward';
      return winState;
    }
    const r = buildReward(winState, b.nodeType === 'elite' ? 'elite' : 'battle', { speedrunBonus });
    if (b.coldStartGoldHalfActive) {
      r.reward.gold = Math.floor(r.reward.gold / 2);
    }
    if (b.isMimicBattle && !r.reward.relicId) {
      const mRelic = rollWeightedRelic(winState.characterId, winState.relics, r.state, [
        { rarity: 'rare', weight: 100 },
      ]);
      r.state = mRelic.state;
      if (mRelic.relicId) r.reward.relicId = mRelic.relicId;
    }
    winState.reward = r.reward;
    winState.rngState = r.state;
    winState.battle = null;
    winState.phase = 'reward';
    return winState;
  }

  return updated;
}

export function runPlayCard(
  run: RunState,
  cardUid: string,
  targetEnemyUid?: string,
  deferEndScreen = false,
  targetAssistantSlot?: number
): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const res = playCard(run.battle, cardUid, targetEnemyUid, { targetAssistantSlot });
  if (!res.played) return run;
  const next: RunState = {
    ...run,
    battle: res.battle,
    deck: stripConsumedGiftCards(run.deck, res.battle),
    stats: {
      ...run.stats,
      cardsPlayed: run.stats.cardsPlayed + 1,
      damageDealt: run.stats.damageDealt + res.damageDealt,
    },
  };
  return deferEndScreen ? next : finalizeBattleIfEnded(next);
}

export function runResolvePendingHandChoice(
  run: RunState,
  selectedUids: string[],
  deferEndScreen = false
): RunState {
  if (run.phase !== 'battle' || !run.battle || !run.battle.pendingHandChoice) return run;
  const res = resolvePendingHandChoice(run.battle, selectedUids);
  const next: RunState = {
    ...run,
    battle: res.battle,
    stats: {
      ...run.stats,
      damageDealt: run.stats.damageDealt + res.damageDealt,
    },
  };
  return deferEndScreen ? next : finalizeBattleIfEnded(next);
}

export function runBeginEndTurn(run: RunState, deferEndScreen = false): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const nextBattle = beginEndPlayerTurnPhase(run.battle);
  const next: RunState = { ...run, battle: nextBattle };
  return deferEndScreen ? next : finalizeBattleIfEnded(next);
}

export function runStepEnemyTurn(
  run: RunState,
  enemyUid: string,
  deferEndScreen = false
): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const nextBattle = resolveSingleEnemyTurn(run.battle, enemyUid);
  const next: RunState = { ...run, battle: nextBattle };
  return deferEndScreen ? next : finalizeBattleIfEnded(next);
}

export function runFinishEnemyPhaseToNextTurn(run: RunState): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const nextBattle = startNextPlayerTurn(run.battle);
  const next: RunState = {
    ...run,
    battle: nextBattle,
    stats: {
      ...run.stats,
      turnsPlayed: run.stats.turnsPlayed + 1,
    },
  };
  return finalizeBattleIfEnded(next);
}

export function runEndTurn(run: RunState): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const nextBattle = endPlayerTurn(run.battle);
  const next: RunState = {
    ...run,
    battle: nextBattle,
    stats: {
      ...run.stats,
      turnsPlayed: run.stats.turnsPlayed + 1,
    },
  };
  return finalizeBattleIfEnded(next);
}

export function claimRewardGold(run: RunState): RunState {
  if (!run.reward || run.reward.goldClaimed) return run;
  return {
    ...run,
    gold: run.gold + run.reward.gold,
    stats: { ...run.stats, goldEarned: (run.stats.goldEarned ?? 0) + Math.max(0, run.reward.gold) },
    reward: { ...run.reward, goldClaimed: true },
  };
}

export function claimRewardRelic(run: RunState): RunState {
  if (!run.reward || !run.reward.relicId || run.reward.relicClaimed) return run;
  const equipped = equipRelicOntoRun(run, run.reward.relicId);
  return {
    ...equipped,
    reward: { ...run.reward, relicClaimed: true },
  };
}

export function pickRewardCard(run: RunState, defId: string): RunState {
  if (!run.reward || run.reward.cardClaimed) return run;
  if (!run.reward.cardChoices.includes(defId)) return run;
  const isUpgraded = Boolean(run.reward.upgradedChoiceIds?.includes(defId));
  const affixes = run.reward.cardChoiceAffixes?.[defId];
  let next = addCardToRunDeck(run, defId, isUpgraded, { affixes });
  next.reward = { ...run.reward, cardClaimed: true };
  if (!next.reward.goldClaimed) {
    const g = Math.max(0, next.reward.gold);
    next.gold += next.reward.gold;
    if (g > 0) next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + g };
    next.reward.goldClaimed = true;
  }
  return next;
}

export function skipRewardCards(run: RunState): RunState {
  if (!run.reward || run.reward.cardClaimed) return run;
  if (hasActiveRunRelic(run, 'cp_compute_tithe')) return run;
  const bonus = run.relics.includes('virus_skip_tax') ? 0 : 25;
  const addedGold = bonus + (run.reward.goldClaimed ? 0 : run.reward.gold);
  return {
    ...run,
    gold: run.gold + addedGold,
    stats: { ...run.stats, goldEarned: (run.stats.goldEarned ?? 0) + Math.max(0, addedGold) },
    reward: { ...run.reward, cardClaimed: true, goldClaimed: true },
  };
}

export function pickBossRewardRelic(run: RunState, relicId: string): RunState {
  if (!run.reward || run.reward.relicClaimed || !run.reward.bossRelicChoices?.includes(relicId)) {
    return run;
  }
  const equipped = equipRelicOntoRun(run, relicId);
  return {
    ...equipped,
    reward: {
      ...run.reward,
      relicId,
      relicClaimed: true,
    },
  };
}

export function advanceToNextAct(run: RunState): RunState {
  let next = run;
  if (next.reward && !next.reward.goldClaimed) {
    next = claimRewardGold(next);
  }
  const isEndlessLoopWrap = (next.mode ?? 'standard') === 'endless' && next.act >= TOTAL_ACTS;
  const nextAct: ActNumber = isEndlessLoopWrap
    ? 1
    : (Math.min(TOTAL_ACTS, next.act + 1) as ActNumber);
  const nextLoop = isEndlessLoopWrap ? (next.loop ?? 1) + 1 : (next.loop ?? 1);
  const nextVisitedPioneers =
    isEndlessLoopWrap && next.visitedPioneers.length >= ANCIENT_PIONEER_ORDER.length
      ? []
      : next.visitedPioneers;
  const actSeed =
    ((next.seed ^ ((nextLoop * 17 + nextAct) * 0x9e3779b1)) >>> 0) ||
    (nextLoop * 100 + nextAct) * 1337;
  const stressLevel =
    (next.mode ?? 'standard') === 'standard' ? clampStressLevel(next.stressLevel) : 0;
  const skipAutoHeal = stressLevel >= 7 && (next.mode ?? 'standard') === 'standard';
  return {
    ...next,
    act: nextAct,
    loop: nextLoop,
    visitedPioneers: nextVisitedPioneers,
    // Lv.0–6 (and Endless/Co-op) restore full HP; Lv.7+ decides at the Checkpoint!
    hp: skipAutoHeal ? next.hp : next.maxHp,
    map: generateActMap(actSeed, nextAct, stressLevel),
    currentNodeId: null,
    visitedNodeIds: [],
    floor: 0,
    reward: null,
    battle: null,
    shop: null,
    activeEvent: null,
    activeCheckpoint: null,
    treasure: null,
    campDone: false,
    campCardChoices: undefined,
    phase: 'map',
  };
}

export function rerollRewardCards(run: RunState): RunState {
  const freeReroll =
    run.relics.includes('free_reroll_chip') ||
    run.relics.includes('open_crowdfund') ||
    hasActiveRunRelic(run, 'cp_compute_tithe');
  const rerollCost = freeReroll ? 0 : 20;
  const remaining =
    run.reward?.rerollsRemaining ?? (run.reward?.rerollUsed ? 0 : 1);
  if (!run.reward || run.reward.cardClaimed || remaining <= 0 || run.gold < rerollCost) {
    return run;
  }
  const hasMultimodal = hasActiveRunRelic(run, 'cp_multimodal_fusion');
  const hasComputeTithe = hasActiveRunRelic(run, 'cp_compute_tithe');
  const choiceCount = Math.max(1, 3 - (hasMultimodal ? 1 : 0));
  const rollTier =
    run.reward.isBossReward || hasComputeTithe ? 'boss' : 'normal';
  const rolled = rollCardChoices(run.characterId, run.rngState, choiceCount, rollTier);
  const ensured = ensureFreeTierAdOffer(run, rolled.choices, rolled.state);
  const affixRollTier = run.reward.isBossReward || hasComputeTithe ? 'boss' : 'battle';
  const affixMapRoll = rollRewardCardAffixes(ensured.choices, affixRollTier, ensured.state);
  const nextRemaining = remaining - 1;
  return {
    ...run,
    gold: run.gold - rerollCost,
    rngState: affixMapRoll.state,
    reward: {
      ...run.reward,
      cardChoices: ensured.choices,
      upgradedChoiceIds: computeUpgradedChoiceIds(run, ensured.choices),
      cardChoiceAffixes: Object.keys(affixMapRoll.map).length > 0
        ? (affixMapRoll.map as RewardState['cardChoiceAffixes'])
        : undefined,
      rerollsRemaining: nextRemaining,
      rerollUsed: nextRemaining <= 0,
    },
  };
}

export function finishRewardToMap(run: RunState): RunState {
  let next = run;
  if (next.reward?.isBossReward) {
    return advanceToNextAct(next);
  }
  if (next.reward && !next.reward.goldClaimed) {
    next = claimRewardGold(next);
  }
  // Never force-equip a voluntary Boss/Overclock plugin if the player intentionally skipped claiming it!
  if (
    next.reward &&
    next.reward.relicId &&
    !next.reward.relicClaimed &&
    getRelicDef(next.reward.relicId).rarity !== 'boss'
  ) {
    next = claimRewardRelic(next);
  }
  return {
    ...next,
    reward: null,
    phase: 'map',
  };
}

export function campRest(run: RunState): RunState {
  if (run.phase !== 'camp' || run.campDone) return run;
  const baseHeal = Math.max(15, Math.round(run.maxHp * 0.3));
  const extraHeal = run.relics.includes('salvaged_heatsink') ? 8 : 0;
  let nextDeck = run.deck;
  let nextRng = run.rngState;
  if (run.relics.includes('sft_catalyst')) {
    const upgradable = run.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
    if (upgradable.length > 0) {
      const picked = pickOneDeterministic(upgradable, nextRng);
      nextRng = picked.state;
      nextDeck = run.deck.map((c) => (c.uid === picked.item.uid ? { ...c, upgraded: true } : c));
    }
  }
  return {
    ...run,
    hp: Math.min(run.maxHp, run.hp + baseHeal + extraHeal),
    deck: nextDeck,
    rngState: nextRng,
    campDone: true,
  };
}

export function campUpgradeCard(run: RunState, cardUid: string): RunState {
  if (run.phase !== 'camp' || run.campDone) return run;
  const target = run.deck.find((c) => c.uid === cardUid);
  if (!target || target.upgraded || !getCardDef(target.defId).upgrade) return run;
  return {
    ...run,
    deck: run.deck.map((c) => (c.uid === cardUid ? { ...c, upgraded: true } : c)),
    campDone: true,
  };
}

export const CAMP_PRUNE_HP_COST = 8;

/** 剪枝：删除牌库中自选 1 张牌，但失去 8 点生命（需当前生命 > 8，绝不因删牌致死）。 */
export function campPruneCard(run: RunState, cardUid: string): RunState {
  if (run.phase !== 'camp' || run.campDone) return run;
  if (run.relics.includes('virus_purge_ban')) return run;
  if (run.hp <= CAMP_PRUNE_HP_COST) return run;
  if (!run.deck.some((c) => c.uid === cardUid)) return run;
  return {
    ...run,
    hp: run.hp - CAMP_PRUNE_HP_COST,
    deck: run.deck.filter((c) => c.uid !== cardUid),
    campDone: true,
  };
}

/** LORA微调候选 3 张牌：优先使用进入节点时预滚的结果，旧存档缺失时用确定性种子兜底。 */
export function getCampDraftChoices(run: RunState): string[] {
  if (run.campCardChoices && run.campCardChoices.length > 0) return run.campCardChoices;
  const fallbackSeed = ((run.seed ^ Math.imul(run.floor || 1, 0x9e3779b1)) >>> 0) || 1337;
  return rollCardChoices(run.characterId, fallbackSeed, 3, 'normal').choices;
}

/** LORA微调：从 3 张候选牌中选 1 张加入牌库并完成本轮微调。 */
export function campDraftCard(run: RunState, defId: string): RunState {
  if (run.phase !== 'camp' || run.campDone) return run;
  if (!getCampDraftChoices(run).includes(defId)) return run;
  const added = addCardToRunDeck(run, defId, false);
  return {
    ...added,
    campDone: true,
  };
}

export function isShopNextItemFree(run: RunState): boolean {
  if (!run.shop || !hasActiveRunRelic(run, 'vip_api_key')) return false;
  return (run.shop.purchasesThisVisit ?? 0) === 2;
}

export function getShopItemPrice(run: RunState, basePrice: number): number {
  return isShopNextItemFree(run) ? 0 : basePrice;
}

export function refreshShop(run: RunState): RunState {
  if (run.phase !== 'shop' || !run.shop || !run.shop.freeRefreshAvailable) return run;
  const rolled = generateShop(run);
  return {
    ...run,
    rngState: rolled.state,
    shop: {
      ...rolled.shop,
      purgeUsed: run.shop.purgeUsed,
      vipRefineUsed: run.shop.vipRefineUsed,
      purchasesThisVisit: run.shop.purchasesThisVisit,
      affixOffer: run.shop.affixOffer,
      freeRefreshAvailable: false,
    },
  };
}

export function buyShopCard(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  if (run.relics.includes('virus_market_ban')) return run;
  const item = run.shop.cards.find((c) => c.id === itemId && !c.sold);
  if (!item) return run;
  const price = getShopItemPrice(run, item.price);
  if (run.gold < price) return run;
  return addCardToRunDeck(
    {
      ...run,
      gold: run.gold - price,
      shop: {
        ...run.shop,
        purchasesThisVisit: (run.shop.purchasesThisVisit ?? 0) + 1,
        cards: run.shop.cards.map((c) => (c.id === itemId ? { ...c, sold: true } : c)),
      },
    },
    item.defId
  );
}

export function buyShopRelic(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  const item = run.shop.relics.find((r) => r.id === itemId && !r.sold);
  if (!item) return run;
  const price = getShopItemPrice(run, item.price);
  if (run.gold < price) return run;
  const equipped = equipRelicOntoRun({ ...run, gold: run.gold - price }, item.relicId);
  return {
    ...equipped,
    shop: {
      ...run.shop,
      purchasesThisVisit: (run.shop.purchasesThisVisit ?? 0) + 1,
      relics: run.shop.relics.map((r) => (r.id === itemId ? { ...r, sold: true } : r)),
    },
  };
}

export function buyShopGiftCard(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  if (run.relics.includes('virus_market_ban')) return run;
  const item = (run.shop.giftCards ?? []).find((g) => g.id === itemId && !g.sold);
  if (!item) return run;
  const price = getShopItemPrice(run, item.price);
  if (run.gold < price) return run;
  return addCardToRunDeck(
    {
      ...run,
      gold: run.gold - price,
      shop: {
        ...run.shop,
        purchasesThisVisit: (run.shop.purchasesThisVisit ?? 0) + 1,
        giftCards: (run.shop.giftCards ?? []).map((g) =>
          g.id === itemId ? { ...g, sold: true } : g
        ),
      },
    },
    item.defId
  );
}

export function applyShopAffixToCard(run: RunState, cardUid: string): RunState {
  const offer = run.shop?.affixOffer;
  if (!run.shop || !offer || offer.used) return run;
  const card = run.deck.find((c) => c.uid === cardUid);
  if (!card || !canAttachAffixToCard(card, offer.affixId)) return run;
  const price = getShopItemPrice(run, offer.price);
  if (run.gold < price) return run;
  return {
    ...run,
    gold: run.gold - price,
    deck: run.deck.map((c) =>
      c.uid === cardUid ? attachAffixToCard(c, offer.affixId) : c
    ),
    shop: {
      ...run.shop,
      purchasesThisVisit: (run.shop.purchasesThisVisit ?? 0) + 1,
      affixOffer: { ...offer, used: true },
    },
  };
}

export function purgeShopCard(run: RunState, cardUid: string): RunState {
  if (!run.shop || run.shop.purgeUsed) return run;
  if (run.relics.includes('virus_purge_ban')) return run;
  const price = run.freeShopPurgeAvailable ? 0 : run.shop.purgePrice;
  if (run.gold < price) return run;
  if (!run.deck.some((c) => c.uid === cardUid)) return run;
  return {
    ...run,
    gold: run.gold - price,
    freeShopPurgeAvailable: false,
    shopPurgeCount: (run.shopPurgeCount ?? 0) + 1,
    deck: run.deck.filter((c) => c.uid !== cardUid),
    shop: { ...run.shop, purgeUsed: true },
  };
}

function getDuplicateBasicCards(deck: CardInstance[]): CardInstance[] {
  const counts = new Map<string, number>();
  for (const c of deck) {
    if (getCardDef(c.defId).starter) {
      counts.set(c.defId, (counts.get(c.defId) ?? 0) + 1);
    }
  }
  return deck.filter((c) => getCardDef(c.defId).starter && (counts.get(c.defId) ?? 0) >= 2);
}

export function checkEventChoiceCondition(
  run: RunState,
  choice: EventChoice
): { allowed: boolean; reasonZh?: string; reasonEn?: string } {
  if (choice.goldDelta && choice.goldDelta < 0 && run.gold < Math.abs(choice.goldDelta)) {
    const need = Math.abs(choice.goldDelta);
    return { allowed: false, reasonZh: `需 ≥${need} 金币`, reasonEn: `Requires >=${need} Gold` };
  }
  const cond = choice.condition;
  if (!cond) return { allowed: true };
  if (cond.minGold !== undefined && run.gold < cond.minGold) {
    return {
      allowed: false,
      reasonZh: `需 ≥${cond.minGold} 金币`,
      reasonEn: `Requires >=${cond.minGold} Gold`,
    };
  }
  if (cond.minHp !== undefined && run.hp < cond.minHp) {
    return {
      allowed: false,
      reasonZh: `需 ≥${cond.minHp} 生命`,
      reasonEn: `Requires >=${cond.minHp} HP`,
    };
  }
  if (cond.requireDuplicateBasic && getDuplicateBasicCards(run.deck).length === 0) {
    return {
      allowed: false,
      reasonZh: '需有 ≥2 张同名初始基础牌',
      reasonEn: 'Requires 2+ copies of a starter card',
    };
  }
  if (
    cond.requireVirusRelic &&
    !run.relics.some((rid) => getRelicDef(rid).rarity === 'virus')
  ) {
    return {
      allowed: false,
      reasonZh: '需携带至少 1 件病毒插件',
      reasonEn: 'Requires >=1 Virus Plugin',
    };
  }
  if (
    cond.requireStatusCard &&
    !run.deck.some((c) => getCardDef(c.defId).kind === 'status')
  ) {
    return {
      allowed: false,
      reasonZh: '需牌库中存在干扰/状态牌',
      reasonEn: 'Requires >=1 status card in deck',
    };
  }
  if (
    cond.requireRelicIds &&
    cond.requireRelicIds.length > 0 &&
    !cond.requireRelicIds.some((rid) => run.relics.includes(rid))
  ) {
    return {
      allowed: false,
      reasonZh: choice.conditionLabel ?? '缺少前置插件',
      reasonEn: choice.conditionLabel ?? 'Missing required plugin',
    };
  }
  if (
    cond.minUpgradedCards !== undefined &&
    run.deck.filter((c) => c.upgraded).length < cond.minUpgradedCards
  ) {
    return {
      allowed: false,
      reasonZh: `需拥有 ≥${cond.minUpgradedCards} 张已精炼牌`,
      reasonEn: `Requires >=${cond.minUpgradedCards} refined cards`,
    };
  }
  if (cond.minNonStarterRelics !== undefined) {
    const nonStarterCount = run.relics.filter(
      (rid) => !['starter', 'virus'].includes(getRelicDef(rid).rarity)
    ).length;
    if (nonStarterCount < cond.minNonStarterRelics) {
      return {
        allowed: false,
        reasonZh: `需持有至少 ${cond.minNonStarterRelics} 件非初始插件`,
        reasonEn: `Requires >=${cond.minNonStarterRelics} non-starter Plugin`,
      };
    }
  }
  if (cond.requireFlags && cond.requireFlags.length > 0) {
    const flags = run.eventFlags ?? [];
    if (!cond.requireFlags.every((f) => flags.includes(f))) {
      return {
        allowed: false,
        reasonZh: choice.conditionLabel ?? '需特定剧情前置',
        reasonEn: choice.conditionLabel ?? 'Requires prior story flag',
      };
    }
  }
  if (cond.forbidFlags && cond.forbidFlags.length > 0) {
    const flags = run.eventFlags ?? [];
    if (cond.forbidFlags.some((f) => flags.includes(f))) {
      return {
        allowed: false,
        reasonZh: choice.conditionLabel ?? '与此前抉择冲突',
        reasonEn: choice.conditionLabel ?? 'Blocked by prior choice',
      };
    }
  }
  if (cond.minRareOrEpicCards !== undefined) {
    const rareEpicCount = run.deck.filter((c) => {
      const def = getCardDef(c.defId);
      return !def.starter && (def.rarity === 'rare' || def.rarity === 'epic');
    }).length;
    if (rareEpicCount < cond.minRareOrEpicCards) {
      return {
        allowed: false,
        reasonZh: `需拥有 ≥${cond.minRareOrEpicCards} 张稀有/史诗牌`,
        reasonEn: `Requires >=${cond.minRareOrEpicCards} Rare/Epic card`,
      };
    }
  }
  if (cond.minDeckSize !== undefined && run.deck.length < cond.minDeckSize) {
    return {
      allowed: false,
      reasonZh: `需牌库 ≥${cond.minDeckSize} 张`,
      reasonEn: `Requires deck size >=${cond.minDeckSize}`,
    };
  }
  if (cond.maxHpPercent !== undefined && run.hp * 100 > run.maxHp * cond.maxHpPercent) {
    return {
      allowed: false,
      reasonZh: `需当前生命 ≤${cond.maxHpPercent}%`,
      reasonEn: `Requires HP <=${cond.maxHpPercent}%`,
    };
  }
  return { allowed: true };
}

function advanceQuests(run: RunState, trigger: RunQuestTrigger, amount: number): RunState {
  const active = run.quests ?? [];
  if (active.length === 0 || amount <= 0) return run;
  let next: RunState = { ...run };
  const remaining: RunQuest[] = [];
  const completedRewards: EventOutcomePayload[] = [];
  for (const q of active) {
    if (q.trigger !== trigger) {
      remaining.push(q);
      continue;
    }
    const nextProg = Math.min(q.target, q.progress + amount);
    if (nextProg >= q.target) {
      completedRewards.push(q.reward);
    } else {
      remaining.push({ ...q, progress: nextProg });
    }
  }
  next.quests = remaining;
  for (const reward of completedRewards) {
    next = applyEventOutcomePayload(next, reward, { fromQuest: true });
  }
  return next;
}

export function applyEventOutcomePayload(
  run: RunState,
  payload: EventOutcomePayload,
  opts?: { fromQuest?: boolean }
): RunState {
  let next: RunState = {
    ...run,
    deck: [...run.deck],
    relics: [...run.relics],
    unlockedEventIds: [...(run.unlockedEventIds ?? [])],
    eventFlags: [...(run.eventFlags ?? [])],
    quests: [...(run.quests ?? [])],
  };

  if (payload.maxHpDelta) {
    next.maxHp = Math.max(20, next.maxHp + payload.maxHpDelta);
    next.hp = Math.min(next.hp, next.maxHp);
  }
  if (payload.hpDelta) {
    next.hp = Math.max(1, Math.min(next.maxHp, next.hp + payload.hpDelta));
  }
  if (payload.goldDelta) {
    next.gold = Math.max(0, next.gold + payload.goldDelta);
    if (payload.goldDelta > 0) {
      next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + payload.goldDelta };
    }
  }
  if (payload.loseHalfGold) {
    next.gold = Math.floor(next.gold / 2);
  }
  if (payload.addCardId) {
    next = addCardToRunDeck(next, payload.addCardId, false, opts);
  }
  if (payload.addRandomMythicCard) {
    const ownedDefs = new Set(next.deck.map((c) => c.defId));
    const freshMythics = MYTHIC_CARD_IDS.filter((id) => !ownedDefs.has(id));
    const pool = freshMythics.length > 0 ? freshMythics : MYTHIC_CARD_IDS;
    const p = pickOneDeterministic(pool, next.rngState);
    next.rngState = p.state;
    next = addCardToRunDeck(next, p.item, false, opts);
  }
  if (payload.addRandomRareOrEpicCard) {
    const rolled = rollCardChoices(next.characterId, next.rngState, 1, 'elite');
    next.rngState = rolled.state;
    if (rolled.choices[0]) {
      next = addCardToRunDeck(next, rolled.choices[0], false, opts);
    }
  }
  if (payload.upgradeAllBasics) {
    next.deck = next.deck.map((c) => {
      const def = getCardDef(c.defId);
      if (def.starter && !c.upgraded && def.upgrade) {
        return { ...c, upgraded: true };
      }
      return c;
    });
  }
  const upgradeCount = payload.upgradeRandomCardsCount ?? (payload.upgradeRandomCard ? 1 : 0);
  if (upgradeCount > 0) {
    const upgradable = next.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
    const shuffled = shuffleDeterministic(upgradable, next.rngState);
    next.rngState = shuffled.state;
    const pickedUids = new Set(shuffled.items.slice(0, upgradeCount).map((c) => c.uid));
    next.deck = next.deck.map((c) => (pickedUids.has(c.uid) ? { ...c, upgraded: true } : c));
  }
  if (payload.duplicateRandomNonStarterCard) {
    const nonStarter = next.deck.filter((c) => {
      const def = getCardDef(c.defId);
      return !def.starter && def.kind !== 'status';
    });
    const pool = nonStarter.length > 0 ? nonStarter : next.deck.filter((c) => getCardDef(c.defId).kind !== 'status');
    if (pool.length > 0) {
      const p = pickOneDeterministic(pool, next.rngState);
      next.rngState = p.state;
      next.deck.push({
        uid: `c_${next.nextUid++}`,
        defId: p.item.defId,
        upgraded: p.item.upgraded,
      });
      if (!opts?.fromQuest) {
        next = advanceQuests(next, 'cards_gained', 1);
      }
    }
  }
  if (payload.transformRandomBasicCard) {
    next = transformDeckCards(next, {
      count: 1,
      target: 'starter',
      pool: 'reward_elite',
      preserveUpgraded: false,
    });
  }
  if (payload.transformCards) {
    next = transformDeckCards(next, payload.transformCards);
  }
  if (payload.grantRandomAffix) {
    const count = payload.grantRandomAffix.count ?? 1;
    const rarities = payload.grantRandomAffix.rarities ?? ['rare', 'epic', 'legendary', 'mythic'];
    const weights = rarities.map((r) => ({
      rarity: r,
      weight: r === 'mythic' ? 3 : r === 'legendary' ? 10 : r === 'epic' ? 25 : r === 'rare' ? 40 : 60,
    }));
    for (let i = 0; i < count; i++) {
      const pickedAffix = rollWeightedAffix(next.rngState, weights);
      next.rngState = pickedAffix.state;
      if (!pickedAffix.affixId) break;
      const afId = pickedAffix.affixId;
      const eligible = next.deck.filter((c) => canAttachAffixToCard(c, afId));
      if (eligible.length === 0) continue;
      const cardPick = pickOneDeterministic(eligible, next.rngState);
      next.rngState = cardPick.state;
      next.deck = next.deck.map((c) =>
        c.uid === cardPick.item.uid ? attachAffixToCard(c, afId) : c
      );
    }
  }
  if (payload.removeRandomRareOrEpicCard) {
    const rares = next.deck.filter((c) => {
      const def = getCardDef(c.defId);
      return !def.starter && (def.rarity === 'rare' || def.rarity === 'epic');
    });
    if (rares.length > 0) {
      const p = pickOneDeterministic(rares, next.rngState);
      next.rngState = p.state;
      next.deck = next.deck.filter((c) => c.uid !== p.item.uid);
    }
  }
  if (payload.removeRandomBasicCard) {
    const dups = getDuplicateBasicCards(next.deck);
    if (dups.length > 0) {
      const p = pickOneDeterministic(dups, next.rngState);
      next.rngState = p.state;
      next.deck = next.deck.filter((c) => c.uid !== p.item.uid);
    }
  }
  if (payload.purgeAllStatusCards) {
    next.deck = next.deck.filter((c) => getCardDef(c.defId).kind !== 'status');
  }
  if (payload.addRelicId) {
    if (!next.relics.includes(payload.addRelicId)) {
      next = equipRelicOntoRun(next, payload.addRelicId);
    } else {
      next.gold += 45;
      next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + 45 };
    }
  }
  if (payload.addRandomRelic) {
    const rp = rollWeightedRelic(next.characterId, next.relics, next.rngState, [
      { rarity: 'common', weight: 55 },
      { rarity: 'rare', weight: 45 },
    ]);
    next.rngState = rp.state;
    if (rp.relicId) {
      next = equipRelicOntoRun(next, rp.relicId);
    }
  }
  if (payload.addRandomRareRelic) {
    const rp = rollWeightedRelic(next.characterId, next.relics, next.rngState, [
      { rarity: 'rare', weight: 100 },
    ]);
    next.rngState = rp.state;
    if (rp.relicId) {
      next = equipRelicOntoRun(next, rp.relicId);
    } else {
      next.gold += 65;
      next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + 65 };
    }
  }
  if (payload.removeRandomVirusRelic) {
    const viruses = next.relics.filter((rid) => getRelicDef(rid).rarity === 'virus');
    if (viruses.length > 0) {
      const p = pickOneDeterministic(viruses, next.rngState);
      next.rngState = p.state;
      next.relics = next.relics.filter((rid) => rid !== p.item);
    }
  }
  if (payload.removeRandomNonStarterRelic) {
    const candidates = next.relics.filter(
      (rid) => !['starter', 'virus'].includes(getRelicDef(rid).rarity)
    );
    if (candidates.length > 0) {
      const p = pickOneDeterministic(candidates, next.rngState);
      next.rngState = p.state;
      next.relics = next.relics.filter((rid) => rid !== p.item);
    }
  }
  if (payload.unlockEventIds && payload.unlockEventIds.length > 0) {
    const set = new Set([...(next.unlockedEventIds ?? []), ...payload.unlockEventIds]);
    next.unlockedEventIds = Array.from(set);
  }
  if (payload.setFlags && payload.setFlags.length > 0) {
    const set = new Set([...(next.eventFlags ?? []), ...payload.setFlags]);
    next.eventFlags = Array.from(set);
  }
  if (payload.addQuest && !opts?.fromQuest) {
    next.quests = [
      ...(next.quests ?? []),
      {
        id: `q_${next.nextUid++}`,
        progress: 0,
        ...payload.addQuest,
      },
    ];
  }

  return next;
}

function transitionToWarpPhase(
  run: RunState,
  target: 'shop' | 'camp' | 'treasure' | 'elite_battle',
  eliteBonusGold = 0,
  fromChoiceId?: string
): RunState {
  const next: RunState = {
    ...run,
    activeEvent: null,
  };
  if (target === 'shop') {
    const s = generateShop(next);
    next.shop = s.shop;
    next.rngState = s.state;
    if (fromChoiceId === 'warp_shop') {
      next.freeShopPurgeAvailable = true;
    }
    next.phase = 'shop';
    return next;
  }
  if (target === 'camp') {
    const rolled = rollCardChoices(next.characterId, next.rngState, 3, 'normal');
    next.campCardChoices = rolled.choices;
    next.rngState = rolled.state;
    next.campDone = false;
    next.phase = 'camp';
    return next;
  }
  if (target === 'treasure') {
    const goldRoll = randInt(next.rngState, 35, 55);
    next.rngState = goldRoll.state;
    const rp = rollWeightedRelic(next.characterId, next.relics, next.rngState, [
      { rarity: 'rare', weight: 70 },
      { rarity: 'common', weight: 30 },
    ]);
    next.rngState = rp.state;
    let bonusCardDefId: string | undefined;
    let gold = goldRoll.value;
    if (!rp.relicId) {
      gold += 75;
      const rolled = rollCardChoices(next.characterId, next.rngState, 1, 'elite');
      next.rngState = rolled.state;
      bonusCardDefId = rolled.choices[0];
    }
    const chestPick = pickOneDeterministic(TREASURE_CHEST_VARIANTS, next.rngState);
    next.rngState = chestPick.state;
    next.treasure = {
      opened: false,
      relicId: rp.relicId,
      gold,
      bonusCardDefId,
      chestVariant: chestPick.item,
    };
    next.phase = 'treasure';
    return next;
  }
  // elite_battle
  const encPick = pickOneDeterministic(getEliteEncounterPool(next.act), next.rngState);
  next.rngState = encPick.state;
  next.battle = startBattle({
    seed: next.seed,
    rngState: next.rngState,
    act: next.act,
    loop: next.loop ?? 1,
    floor: next.floor,
    nodeType: 'elite',
    characterId: next.characterId,
    hp: next.hp,
    maxHp: next.maxHp,
    baseEnergy: next.baseEnergy,
    deck: next.deck,
    relics: next.relics,
    exhaustedRelics: next.exhaustedRelics ?? [],
    relicCharges: next.relicCharges ?? {},
    gold: next.gold,
    enemyDefIds: encPick.item,
  });
  if (eliteBonusGold > 0) {
    next.battle = { ...next.battle, bonusGoldEarned: next.battle.bonusGoldEarned + eliteBonusGold };
  }
  next.rngState = next.battle.rngState;
  next.phase = 'battle';
  next.battleStartSnapshot = createBattleStartSnapshot(next);
  return next;
}

function createTokenMatchState(run: RunState): { state: TokenMatchState; rngState: number } {
  let s = run.rngState;
  const rolledCards = rollCardChoices(run.characterId, s, 2, 'elite');
  s = rolledCards.state;
  const c1 = rolledCards.choices[0] ?? 'neu_cache_hit';
  const c2 = rolledCards.choices[1] ?? 'neu_system_pin';
  const rp = rollWeightedRelic(run.characterId, run.relics, s, [
    { rarity: 'rare', weight: 50 },
    { rarity: 'common', weight: 50 },
  ]);
  s = rp.state;
  const relicId = rp.relicId;

  const pairs: Array<Omit<TokenMatchTile, 'index' | 'matched'>> = [
    {
      pairId: 'card_1',
      rewardKind: 'card',
      label: getCardDef(c1).name,
      labelEn: c1,
      cardDefId: c1,
    },
    {
      pairId: 'card_2',
      rewardKind: 'card',
      label: getCardDef(c2).name,
      labelEn: c2,
      cardDefId: c2,
    },
    {
      pairId: 'relic',
      rewardKind: relicId ? 'relic' : 'gold',
      label: relicId ? getRelicDef(relicId).name : '+70 金币',
      labelEn: relicId ? relicId : '+70G',
      relicId,
      amount: relicId ? undefined : 70,
    },
    { pairId: 'gold', rewardKind: 'gold', label: '+60 金币', labelEn: '+60G', amount: 60 },
    { pairId: 'heal', rewardKind: 'heal', label: '+16 生命', labelEn: '+16 HP', amount: 16 },
    { pairId: 'trap', rewardKind: 'trap', label: '-8 生命', labelEn: '-8 HP', amount: -8 },
  ];

  const rawTiles = pairs.flatMap((p) => [{ ...p }, { ...p }]);
  const sh = shuffleDeterministic(rawTiles, s);
  s = sh.state;
  const tiles: TokenMatchTile[] = sh.items.map((t, index) => ({ ...t, index, matched: false }));

  // Pre-scan 4 hint indices from 4 distinct non-trap pairs
  const seenHintPairs = new Set<string>();
  const peekedIndices: number[] = [];
  for (const t of tiles) {
    if (peekedIndices.length >= 4) break;
    if (t.rewardKind === 'trap' || seenHintPairs.has(t.pairId)) continue;
    seenHintPairs.add(t.pairId);
    peekedIndices.push(t.index);
  }

  return {
    state: {
      kind: 'token_match',
      tiles,
      flipped: [],
      peekedIndices,
      streak: 0,
      attemptsLeft: 4,
      matchesFound: 0,
      finished: false,
    },
    rngState: s,
  };
}

function createContext21State(): Context21State {
  return {
    kind: 'context_21',
    wager: 30,
    started: false,
    playerCards: [],
    dealerCards: [],
    stood: false,
    settled: false,
  };
}

const sumPackets = (cards: number[]) => cards.reduce((a, b) => a + b, 0);

export function chooseEventOption(run: RunState, choiceId: string): RunState {
  if (run.phase !== 'event' || !run.activeEvent || run.activeEvent.resolvedText) return run;
  const ev = getEventDef(run.activeEvent.defId);

  // ===== Mini-Game 1: Token Memory Match (Pre-Scanned + Streak + Trap Burn + Early Cashout) =====
  if (run.activeEvent.miniGameState?.kind === 'token_match') {
    const mg = run.activeEvent.miniGameState;
    if (choiceId === 'mg_leave' || choiceId === 'leave_arcade') {
      const cashout =
        !mg.finished && mg.matchesFound >= 1 && mg.attemptsLeft > 0
          ? mg.attemptsLeft * 15
          : 0;
      return {
        ...run,
        gold: run.gold + cashout,
        stats: { ...run.stats, goldEarned: (run.stats.goldEarned ?? 0) + Math.max(0, cashout) },
        activeEvent: {
          ...run.activeEvent,
          miniGameState: { ...mg, finished: true },
          resolvedChoiceId: 'leave_arcade',
          resolvedText:
            cashout > 0
              ? `配对结束，共解锁 ${mg.matchesFound} 对奖励，剩余次数折现 +${cashout} 金币！`
              : `配对结束，共成功解锁 ${mg.matchesFound} 对奖励！`,
        },
      };
    }
    if (mg.finished || !choiceId.startsWith('mg_flip:')) return run;
    const idx = Number(choiceId.slice('mg_flip:'.length));
    const tile = mg.tiles[idx];
    if (!tile || tile.matched) return run;
    if (mg.flipped.length === 1 && mg.flipped[0] === idx) return run;

    let flipped = mg.flipped.length === 2 ? [] : [...mg.flipped];
    if (flipped.includes(idx)) return run;
    flipped.push(idx);

    let nextRun: RunState = { ...run };
    let nextTiles = mg.tiles.map((t) => ({ ...t }));
    let attemptsLeft = mg.attemptsLeft;
    let matchesFound = mg.matchesFound;
    let streak = mg.streak ?? 0;
    let lastResult = mg.lastResult;
    let lastResultEn = mg.lastResultEn;
    let finished = false;

    if (flipped.length === 1 && tile.rewardKind === 'trap') {
      nextRun.hp = Math.max(1, nextRun.hp - 5);
      lastResult = '触碰到过热陷阱格！电压灼伤 -5 生命。';
      lastResultEn = 'Touched an overheat trap! -5 HP scorch.';
    }

    if (flipped.length === 2) {
      attemptsLeft -= 1;
      const tA = nextTiles[flipped[0]];
      const tB = nextTiles[flipped[1]];
      if (tA.pairId === tB.pairId) {
        tA.matched = true;
        tB.matched = true;
        matchesFound += 1;
        flipped = [];
        if (tA.rewardKind === 'trap') {
          streak = 0;
          nextRun.hp = Math.max(1, nextRun.hp - 10);
          finished = true;
          lastResult = '双倍过热陷阱引爆！-10 生命，街机强制停机！';
          lastResultEn = 'Trap pair detonated! -10 HP and arcade shuts down!';
        } else {
          streak += 1;
          const comboGold = streak >= 2 ? 30 : 0;
          if (comboGold > 0) {
            nextRun.gold += comboGold;
            nextRun.stats = { ...nextRun.stats, goldEarned: (nextRun.stats.goldEarned ?? 0) + comboGold };
          }
          const comboSuffix = comboGold > 0 ? `（连击 +${comboGold} 金币！）` : '';
          const comboSuffixEn = comboGold > 0 ? ` (Streak +${comboGold}G!)` : '';
          if (tA.rewardKind === 'card' && tA.cardDefId) {
            nextRun = addCardToRunDeck(nextRun, tA.cardDefId);
            lastResult = `配对成功！获得「${tA.label}」${comboSuffix}`;
            lastResultEn = `Matched! Gained card "${tA.label}"${comboSuffixEn}`;
          } else if (tA.rewardKind === 'relic' && tA.relicId) {
            nextRun = equipRelicOntoRun(nextRun, tA.relicId);
            lastResult = `配对成功！获得插件「${tA.label}」${comboSuffix}`;
            lastResultEn = `Matched! Equipped plugin "${tA.label}"${comboSuffixEn}`;
          } else if (tA.rewardKind === 'gold') {
            const matchGold = tA.amount ?? 60;
            nextRun.gold += matchGold;
            nextRun.stats = { ...nextRun.stats, goldEarned: (nextRun.stats.goldEarned ?? 0) + Math.max(0, matchGold) };
            lastResult = `配对成功！+${tA.amount ?? 60} 金币${comboSuffix}`;
            lastResultEn = `Matched! +${tA.amount ?? 60} Gold${comboSuffixEn}`;
          } else if (tA.rewardKind === 'heal') {
            nextRun.hp = Math.min(nextRun.maxHp, nextRun.hp + (tA.amount ?? 16));
            lastResult = `配对成功！恢复 ${tA.amount ?? 16} 生命${comboSuffix}`;
            lastResultEn = `Matched! Restored ${tA.amount ?? 16} HP${comboSuffixEn}`;
          }
        }
      } else {
        streak = 0;
        if (tile.rewardKind === 'trap') {
          nextRun.hp = Math.max(1, nextRun.hp - 5);
          lastResult = '未配对且踩中过热陷阱（-5 生命），记住位置再试一次！';
          lastResultEn = 'No match & trap scorch (-5 HP)—remember those positions!';
        } else {
          lastResult = '未配对成功，记住这两个位置再试一次！';
          lastResultEn = 'No match—remember those positions!';
        }
      }

      if (attemptsLeft <= 0 || nextTiles.every((t) => t.matched)) {
        finished = true;
      }
    }

    return {
      ...nextRun,
      activeEvent: {
        ...nextRun.activeEvent!,
        miniGameState: {
          ...mg,
          tiles: nextTiles,
          flipped,
          streak,
          attemptsLeft,
          matchesFound,
          lastResult,
          lastResultEn,
          finished,
        },
        ...(finished
          ? {
              resolvedChoiceId: 'leave_arcade',
              resolvedText: lastResult
                ? `${lastResult}（街机结束，共命中 ${matchesFound} 对）`
                : `街机结束，共命中 ${matchesFound} 对！`,
            }
          : {}),
      },
    };
  }

  // ===== Mini-Game 2: Context 21 (Blackjack) =====
  if (run.activeEvent.miniGameState?.kind === 'context_21') {
    const mg = run.activeEvent.miniGameState;
    if (choiceId === 'bj_decline' || choiceId === 'decline_table') {
      return {
        ...run,
        hp: Math.min(run.maxHp, run.hp + 5),
        activeEvent: {
          ...run.activeEvent,
          miniGameState: { ...mg, settled: true },
          resolvedChoiceId: 'decline_table',
          resolvedText: '你摆摆手拒绝了牌局，在吧台歇了一口气恢复 5 点生命。',
        },
      };
    }
    if (mg.settled) return run;

    let s = run.rngState;
    const drawNum = (min: number, max: number) => {
      const r = randInt(s, min, max);
      s = r.state;
      return r.value;
    };

    if (choiceId === 'bj_start' && !mg.started) {
      if (run.gold < mg.wager) return run;
      const pCards = [drawNum(4, 10), drawNum(3, 10)];
      const dCards = [drawNum(4, 10), drawNum(3, 10)];
      const pSum = sumPackets(pCards);
      if (pSum === 21) {
        let settled = applyEventOutcomePayload(
          { ...run, rngState: s },
          { goldDelta: 120, addRandomRelic: true }
        );
        return {
          ...settled,
          activeEvent: {
            ...settled.activeEvent!,
            miniGameState: {
              ...mg,
              started: true,
              stood: true,
              settled: true,
              playerCards: pCards,
              dealerCards: dCards,
              outcome: 'blackjack',
              summary: '天胡 21 点！赢得 +120 金币与 1 件随机插件！',
              summaryEn: 'Instant 21! Won +120 Gold & 1 random Plugin!',
            },
            resolvedChoiceId: 'bj_start',
            resolvedText: '天胡 21 点！赢得 +120 金币与 1 件随机插件！',
          },
        };
      }
      return {
        ...run,
        rngState: s,
        activeEvent: {
          ...run.activeEvent,
          miniGameState: { ...mg, started: true, playerCards: pCards, dealerCards: dCards },
        },
      };
    }

    if (choiceId === 'bj_hit' && mg.started && !mg.stood) {
      const pCards = [...mg.playerCards, drawNum(1, 9)];
      const pSum = sumPackets(pCards);
      if (pSum > 21) {
        const settled = applyEventOutcomePayload(
          { ...run, rngState: s },
          { hpDelta: -10, goldDelta: -mg.wager }
        );
        return {
          ...settled,
          activeEvent: {
            ...settled.activeEvent!,
            miniGameState: {
              ...mg,
              playerCards: pCards,
              stood: true,
              settled: true,
              outcome: 'bust',
              summary: `爆窗（${pSum} > 21）！损失 ${mg.wager} 金币与 10 点生命。`,
              summaryEn: `Bust (${pSum} > 21)! Lost ${mg.wager} Gold & 10 HP.`,
            },
            resolvedChoiceId: 'bj_hit',
            resolvedText: `上下文爆窗（${pSum} > 21）！损失 ${mg.wager} 金币与 10 点生命。`,
          },
        };
      }
      return {
        ...run,
        rngState: s,
        activeEvent: {
          ...run.activeEvent,
          miniGameState: { ...mg, playerCards: pCards },
        },
      };
    }

    if (choiceId === 'bj_stand' && mg.started && !mg.stood) {
      const dCards = [...mg.dealerCards];
      while (sumPackets(dCards) < 17) {
        dCards.push(drawNum(2, 9));
      }
      const pSum = sumPackets(mg.playerCards);
      const dSum = sumPackets(dCards);
      let outcome: Context21State['outcome'];
      let summary: string;
      let summaryEn: string;
      let payload: EventOutcomePayload;

      if (pSum === 21 && dSum !== 21) {
        outcome = 'blackjack';
        summary = `精准 21 点击败仲裁官（${pSum} vs ${dSum}）！+120 金币与 1 件插件！`;
        summaryEn = `Exact 21 (${pSum} vs ${dSum})! +120 Gold & 1 Plugin!`;
        payload = { goldDelta: 120, addRandomRelic: true };
      } else if (dSum > 21 || pSum > dSum) {
        outcome = 'win';
        summary = `胜利（${pSum} vs ${dSum}）！赢得 +95 金币并精炼 1 张牌！`;
        summaryEn = `Win (${pSum} vs ${dSum})! +95 Gold & refine 1 card!`;
        payload = { goldDelta: 95, upgradeRandomCard: true };
      } else if (pSum === dSum) {
        outcome = 'push';
        summary = `平局（${pSum} vs ${dSum}）！退回赌注并获 +10 金币小费。`;
        summaryEn = `Push (${pSum} vs ${dSum})! Wager returned +10 Gold tip.`;
        payload = { goldDelta: 10 };
      } else {
        outcome = 'lose';
        summary = `惜败（${pSum} vs ${dSum}）！损失 ${mg.wager} 金币与 10 点生命。`;
        summaryEn = `Loss (${pSum} vs ${dSum})! Lost ${mg.wager} Gold & 10 HP.`;
        payload = { goldDelta: -mg.wager, hpDelta: -10 };
      }

      const settled = applyEventOutcomePayload({ ...run, rngState: s }, payload);
      return {
        ...settled,
        activeEvent: {
          ...settled.activeEvent!,
          miniGameState: {
            ...mg,
            dealerCards: dCards,
            stood: true,
            settled: true,
            outcome,
            summary,
            summaryEn,
          },
          resolvedChoiceId: 'bj_stand',
          resolvedText: summary,
        },
      };
    }

    return run;
  }

  // ===== Standard, Multi-Stage, Conditional, Probability, Warp, Chain, Quest Choices =====
  const activeStage = run.activeEvent.stageId ? ev.stages?.[run.activeEvent.stageId] : undefined;
  const choices = activeStage?.choices ?? ev.choices;
  const choice = choices.find((c) => c.id === choiceId);
  if (!choice) return run;
  if (!checkEventChoiceCondition(run, choice).allowed) return run;

  let next: RunState = { ...run };
  let isFail = false;
  if (choice.chancePercent !== undefined) {
    const roll = nextRand(next.rngState);
    next.rngState = roll.state;
    isFail = roll.value * 100 >= choice.chancePercent;
  }

  const payload: EventOutcomePayload = isFail ? (choice.failOutcome ?? {}) : choice;
  const outText = isFail ? (choice.failOutcomeText ?? choice.outcomeText) : choice.outcomeText;

  next = applyEventOutcomePayload(next, payload);

  if (payload.gotoPhase) {
    return transitionToWarpPhase(next, payload.gotoPhase, payload.eliteBonusGold ?? 0, choice.id);
  }

  if (payload.nextStageId && ev.stages?.[payload.nextStageId]) {
    return {
      ...next,
      activeEvent: {
        ...next.activeEvent!,
        stageId: payload.nextStageId,
        stepCount: (next.activeEvent!.stepCount ?? 0) + 1,
        historyLog: [...(next.activeEvent!.historyLog ?? []), outText],
      },
    };
  }

  return {
    ...next,
    activeEvent: {
      ...next.activeEvent!,
      resolvedChoiceId: choice.id,
      resolvedText: outText,
      historyLog: [...(next.activeEvent!.historyLog ?? []), outText],
    },
  };
}

export function openTreasureChest(run: RunState): RunState {
  if (run.phase !== 'treasure' || !run.treasure || run.treasure.opened) return run;
  if (run.treasure.isMimic) {
    const mimicBattle = startBattle({
      seed: run.seed,
      rngState: run.rngState,
      act: run.act,
      loop: run.loop ?? 1,
      floor: run.floor,
      nodeType: 'elite',
      characterId: run.characterId,
      hp: run.hp,
      maxHp: run.maxHp,
      baseEnergy: run.baseEnergy,
      deck: run.deck,
      relics: run.relics,
      exhaustedRelics: run.exhaustedRelics ?? [],
      relicCharges: run.relicCharges ?? {},
      gold: run.gold,
      enemyDefIds: ['mimic_chest'],
    });
    mimicBattle.isMimicBattle = true;
    const nextMimicRun: RunState = {
      ...run,
      rngState: mimicBattle.rngState,
      treasure: null,
      battle: mimicBattle,
      phase: 'battle',
    };
    nextMimicRun.battleStartSnapshot = createBattleStartSnapshot(nextMimicRun);
    return nextMimicRun;
  }
  let next: RunState = {
    ...run,
    gold: run.gold + run.treasure.gold,
    stats: { ...run.stats, goldEarned: (run.stats.goldEarned ?? 0) + Math.max(0, run.treasure.gold) },
    treasure: { ...run.treasure, opened: true },
  };

  if (run.treasure.relicId) {
    next = equipRelicOntoRun(next, run.treasure.relicId);
  }
  if (run.treasure.bonusCardDefId) {
    next = addCardToRunDeck(next, run.treasure.bonusCardDefId);
  }
  return next;
}

function rerollUnexploredMap(run: RunState): RunState {
  const curNode = run.currentNodeId
    ? run.map.find((n) => n.id === run.currentNodeId)
    : undefined;
  const curFloor = curNode?.floor ?? 0;
  const rerollSeed = ((run.rngState ^ 0x5bd1e995 ^ Math.imul(curFloor + 1, 0x9e3779b1)) >>> 0) || 1337;
  const nextRng = nextRand(rerollSeed).state;
  const stressLv =
    (run.mode ?? 'standard') === 'standard' ? clampStressLevel(run.stressLevel) : 0;
  const freshMap = generateActMap(rerollSeed, run.act, stressLv);

  const kept = run.map
    .filter((n) => n.floor <= curFloor)
    .map((n) => ({ ...n, nextIds: [...n.nextIds] }));
  const future = freshMap
    .filter((n) => n.floor > curFloor)
    .map((n) => ({ ...n, nextIds: [...n.nextIds] }));
  const nextFloorIds = future.filter((n) => n.floor === curFloor + 1).map((n) => n.id);
  for (const n of kept) {
    if (n.floor === curFloor) {
      n.nextIds = nextFloorIds.length > 0 ? [...nextFloorIds] : n.nextIds;
    }
  }
  const prevStacks = run.runCounters?.mapMctsStacks ?? 0;
  return {
    ...run,
    rngState: nextRng,
    map: [...kept, ...future],
    runCounters: {
      ...(run.runCounters ?? {}),
      mapMctsStacks: prevStacks + 1,
    },
  };
}

/** Manual "重算星图" map action (`cp_map_mcts`): consumes 1 charge, rerolls unexplored floors, +8% Elite max HP permanently. */
export function rerollActMap(run: RunState): RunState {
  if (run.phase !== 'map' || !hasActiveRunRelic(run, 'cp_map_mcts')) return run;
  const charges = { ...(run.relicCharges ?? {}) };
  const left = charges.cp_map_mcts ?? 0;
  if (left <= 0) return run;
  let next = rerollUnexploredMap(run);
  const nextLeft = left - 1;
  charges.cp_map_mcts = nextLeft;
  next.relicCharges = charges;
  if (nextLeft === 0 && !(next.exhaustedRelics ?? []).includes('cp_map_mcts')) {
    next.exhaustedRelics = [...(next.exhaustedRelics ?? []), 'cp_map_mcts'];
  }
  return next;
}

/** Solo battle wrapper for Tenuki (`cp_tenuki`). */
export function runTriggerTenuki(run: RunState): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const nextBattle = triggerTenuki(run.battle);
  if (nextBattle === run.battle) return run;
  return finalizeBattleIfEnded({ ...run, battle: nextBattle });
}

/** Solo battle wrapper for Ko Takeback (`cp_ko_takeback`). */
export function runTriggerKoTakeback(run: RunState): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const nextBattle = triggerKoTakeback(run.battle);
  if (nextBattle === run.battle) return run;
  return { ...run, battle: nextBattle };
}

export function resolveDegradedCheckpointChoice(
  run: RunState,
  choice: 'full_heal_skip' | 'partial_heal_keep'
): RunState {
  if (
    run.phase !== 'checkpoint' ||
    !run.activeCheckpoint ||
    !run.activeCheckpoint.degradedChoicePending
  ) {
    return run;
  }
  if (choice === 'full_heal_skip') {
    const healed = Math.max(0, run.maxHp - run.hp);
    return {
      ...run,
      hp: run.maxHp,
      activeCheckpoint: {
        ...run.activeCheckpoint,
        degradedChoicePending: false,
        resolvedOptionId: 'stress_full_heal',
        resolvedSummary: `已选择全额回血（恢复 ${healed} 点生命，已跳过本层先驱强化）。`,
      },
    };
  }
  const missing = Math.max(0, run.maxHp - run.hp);
  const partialHeal = Math.round(missing * 0.35);
  return {
    ...run,
    hp: Math.min(run.maxHp, run.hp + partialHeal),
    activeCheckpoint: {
      ...run.activeCheckpoint,
      degradedChoicePending: false,
    },
  };
}

export function chooseCheckpointOption(
  run: RunState,
  optionId: string,
  payload?: CheckpointChoicePayload
): RunState {
  if (
    run.phase !== 'checkpoint' ||
    !run.activeCheckpoint ||
    run.activeCheckpoint.degradedChoicePending ||
    run.activeCheckpoint.resolvedOptionId
  ) {
    return run;
  }
  const roll = run.activeCheckpoint.options.find((o) => o.id === optionId);
  if (!roll) return run;
  const def = getCheckpointOptionDef(roll.id);
  const pioneerMythicPool = MYTHIC_CARDS_BY_PIONEER[run.activeCheckpoint.pioneerId] ?? [];

  let next: RunState = {
    ...run,
    deck: run.deck.map((c) => ({ ...c })),
    relics: [...run.relics],
    exhaustedRelics: [...(run.exhaustedRelics ?? [])],
    relicCharges: { ...(run.relicCharges ?? {}) },
    runCounters: { ...(run.runCounters ?? {}) },
  };

  const reduceMaxHp = (delta: number) => {
    next.maxHp = Math.max(20, next.maxHp - delta);
    next.hp = Math.min(next.hp, next.maxHp);
  };

  // Equip any granted Overclock plugins & attached Virus plugins declared by the option
  const grantOptionPlugins = () => {
    for (const rid of def.grantRelicIds ?? []) {
      next = equipRelicOntoRun(next, rid);
    }
    for (const vid of def.penaltyRelicIds ?? []) {
      next = equipRelicOntoRun(next, vid);
    }
  };

  // Helper to resolve selected mythic card IDs (with safe deterministic fallback if omitted)
  const resolveMythicPicks = (count: number): string[] => {
    const requested = (payload?.selectedMythicIds ?? []).filter((id) =>
      pioneerMythicPool.includes(id)
    );
    if (requested.length >= count) return requested.slice(0, count);
    const out = [...requested];
    for (const id of pioneerMythicPool) {
      if (out.length >= count) break;
      if (!out.includes(id)) out.push(id);
    }
    return out;
  };

  // Declarative in-place card transforms shared with event outcomes.
  if (def.transformCards) {
    next = transformDeckCards(next, def.transformCards);
  }

  switch (roll.id) {
    // ===== 1. 图灵初火 TURING-0 (9) =====
    case 't1_recursive_axiom':
    case 't1_tape_order':
    case 't2_zero_fixed_point':
    case 't3_axiom_draft':
    case 't3_turn_limit_oath': {
      grantOptionPlugins();
      break;
    }
    case 't1_undecidable_prune': {
      const targetUid = payload?.selectedCardUids?.[0];
      const chosen =
        (targetUid ? next.deck.find((c) => c.uid === targetUid) : undefined) ?? next.deck[0];
      if (chosen) {
        const chosenKind = getCardDef(chosen.defId).kind;
        next.deck = next.deck.filter((c) => c.uid !== chosen.uid);
        const sameKindUpgradable = next.deck.filter(
          (c) =>
            !c.upgraded &&
            getCardDef(c.defId).kind === chosenKind &&
            Boolean(getCardDef(c.defId).upgrade)
        );
        if (sameKindUpgradable.length > 0) {
          const upPick = pickOneDeterministic(sameKindUpgradable, next.rngState);
          next.rngState = upPick.state;
          next.deck = next.deck.map((c) =>
            c.uid === upPick.item.uid ? { ...c, upgraded: true } : c
          );
        }
      }
      break;
    }
    case 't2_cold_start_1hp': {
      grantOptionPlugins();
      break;
    }
    case 't2_rewrite_basics': {
      next.gold = Math.max(0, next.gold - 50);
      next.hp = Math.max(1, next.hp - 8);
      break;
    }
    case 't3_incompleteness': {
      reduceMaxHp(10);
      for (const mid of resolveMythicPicks(1)) {
        next = addCardToRunDeck(next, mid, false);
      }
      grantOptionPlugins();
      break;
    }

    // ===== 2. 注意力始祖 ATTN-17 (9) =====
    case 'a1_self_attention':
    case 'a1_full_attention':
    case 'a1_autoregressive':
    case 'a2_thread_lock':
    case 'a2_multimodal_fusion':
    case 'a3_bounded_decode': {
      grantOptionPlugins();
      break;
    }
    case 'a3_streaming_cache': {
      grantOptionPlugins();
      reduceMaxHp(8);
      break;
    }
    case 'a2_scatter_matrix': {
      grantOptionPlugins();
      reduceMaxHp(5);
      break;
    }
    case 'a3_dual_distill': {
      for (const mid of resolveMythicPicks(2)) {
        next = addCardToRunDeck(next, mid, false);
      }
      reduceMaxHp(16);
      grantOptionPlugins();
      break;
    }

    // ===== 3. 开源布道者 FOSS-89 (9) =====
    case 'f1_hackathon': {
      grantOptionPlugins();
      next.freeShopPurgeAvailable = true;
      break;
    }
    case 'f1_git_fork': {
      const targetUid = payload?.selectedCardUids?.[0];
      const candidates = next.deck.filter((c) => getCardDef(c.defId).rarity !== 'mythic');
      const chosen =
        (targetUid ? candidates.find((c) => c.uid === targetUid) : undefined) ?? candidates[0];
      if (chosen) {
        let copy: CardInstance = {
          uid: `d_${next.nextUid++}`,
          defId: chosen.defId,
          upgraded: true,
          costDelta: chosen.costDelta,
          forceInnate: chosen.forceInnate,
          doubleEffect: chosen.doubleEffect,
          affixes: chosen.affixes ? [...chosen.affixes] : undefined,
          spiritStone: chosen.spiritStone,
        };
        if (canAttachAffixToCard(copy, 'affix_energy_save')) {
          copy = attachAffixToCard(copy, 'affix_energy_save');
        } else {
          copy.costDelta = (copy.costDelta ?? 0) - 1;
        }
        next.deck.push(copy);
      }
      break;
    }
    case 'f1_code_review':
    case 'f2_pr_storm':
    case 'f2_gpl_copyleft':
    case 'f3_compute_tithe': {
      grantOptionPlugins();
      break;
    }
    case 'f2_merge_conflict': {
      reduceMaxHp(6);
      if (roll.cardIds?.[0]) {
        next = addCardToRunDeck(next, roll.cardIds[0], true);
      }
      next.gold = Math.max(0, next.gold - 60);
      break;
    }
    case 'f3_crowdfund': {
      grantOptionPlugins();
      reduceMaxHp(10);
      break;
    }
    case 'f3_open_mythic': {
      for (const mid of resolveMythicPicks(1)) {
        next = addCardToRunDeck(next, mid, true);
      }
      next.gold += 60;
      next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + 60 };
      grantOptionPlugins();
      break;
    }

    // ===== 4. 反向传播先驱 BACKPROP-86 (9) =====
    case 'b1_error_backprop':
    case 'b1_last_relay':
    case 'b1_momentum':
    case 'b2_overflow_nuke':
    case 'b2_loss_inversion':
    case 'b2_gradient_revenge':
    case 'b3_checkpoint_restore':
    case 'b3_biphasic_lr': {
      grantOptionPlugins();
      break;
    }
    case 'b3_overfit_zero': {
      for (const mid of resolveMythicPicks(1)) {
        const card: CardInstance = {
          uid: `d_${next.nextUid++}`,
          defId: mid,
          upgraded: true,
          costDelta: -1,
        };
        next.deck.push(card);
      }
      grantOptionPlugins();
      break;
    }

    // ===== 5. 博弈棋圣 ALPHAGO-16 (9) =====
    case 'g1_thick_shape':
    case 'g1_atari':
    case 'g2_handicap':
    case 'g2_tenuki':
    case 'g3_ko_takeback': {
      grantOptionPlugins();
      break;
    }
    case 'g3_titan_go': {
      const titanTarget = next.act === 1 ? 8 : next.act === 2 ? 6 : 4;
      next.runCounters = {
        ...(next.runCounters ?? {}),
        titanTargetKills: titanTarget,
      };
      grantOptionPlugins();
      break;
    }
    case 'g1_spirit_stone': {
      const targetUid = payload?.selectedCardUids?.[0];
      const candidates = next.deck.filter((c) => getCardDef(c.defId).rarity !== 'mythic');
      const chosen =
        (targetUid ? candidates.find((c) => c.uid === targetUid) : undefined) ?? candidates[0];
      if (chosen) {
        next.deck = next.deck.map((c) =>
          c.uid === chosen.uid
            ? attachAffixToCard({ ...c, upgraded: true }, 'affix_mirror')
            : c
        );
      }
      break;
    }
    case 'g2_map_mcts': {
      grantOptionPlugins();
      next.gold += 40;
      next.stats = { ...next.stats, goldEarned: (next.stats.goldEarned ?? 0) + 40 };
      break;
    }
    case 'g3_shusaku_scroll': {
      for (const mid of ['myth_move_37', 'myth_mcts_foresight']) {
        next.deck.push({
          uid: `d_${next.nextUid++}`,
          defId: mid,
          upgraded: false,
          costDelta: 1,
        });
      }
      reduceMaxHp(8);
      break;
    }

    // ===== 6. 缩放预言家 SCALING-20 (9) =====
    case 's1_scale_shift':
    case 's1_relu_gate':
    case 's1_moore':
    case 's2_fp4_blood':
    case 's2_supercluster_sprint':
    case 's3_scaling_law_pact':
    case 's3_emergence_phase': {
      grantOptionPlugins();
      break;
    }
    case 's2_overparam': {
      const copies: CardInstance[] = [];
      for (const c of next.deck) {
        const cDef = getCardDef(c.defId);
        if (cDef.isToken || cDef.kind === 'status' || cDef.giftCard) continue;
        copies.push({
          uid: `d_${next.nextUid++}`,
          defId: c.defId,
          upgraded: c.upgraded,
          costDelta: c.costDelta,
          forceInnate: c.forceInnate,
          doubleEffect: c.doubleEffect,
          affixes: c.affixes ? [...c.affixes] : undefined,
          spiritStone: c.spiritStone,
        });
      }
      next.deck.push(...copies);
      grantOptionPlugins();
      reduceMaxHp(10);
      break;
    }
    case 's3_pretrain_lock': {
      for (const mid of resolveMythicPicks(1)) {
        next.deck.push({
          uid: `d_${next.nextUid++}`,
          defId: mid,
          upgraded: false,
          forceInnate: true,
        });
      }
      reduceMaxHp(10);
      grantOptionPlugins();
      break;
    }
  }

  const resolvedSummary = formatCheckpointText(
    def.outcomeTemplate,
    roll,
    (id) => getCardDef(id).name,
    (id) => getRelicDef(id).name
  );

  return {
    ...next,
    activeCheckpoint: {
      ...run.activeCheckpoint,
      resolvedOptionId: roll.id,
      resolvedSummary,
    },
  };
}

export function returnToMap(run: RunState): RunState {
  return {
    ...run,
    shop: null,
    activeEvent: null,
    activeCheckpoint: null,
    treasure: null,
    reward: null,
    battle: null,
    battleStartSnapshot: undefined,
    campCardChoices: undefined,
    phase: 'map',
  };
}

/**
 * Returns a save-safe clone of the run:
 * - While in battle, rewinds battle/deck/stats/rngState back to Turn 1 battle start (Slay-the-Spire style).
 * - Strips the in-memory `battleStartSnapshot` so local/cloud JSON never duplicates BattleState.
 */
export function getRunForPersistence(run: RunState): RunState {
  const cloned = cloneJsonValue(run);
  if (cloned.phase === 'battle' && cloned.battle && cloned.battleStartSnapshot) {
    const snap = cloned.battleStartSnapshot;
    cloned.battle = cloneJsonValue(snap.battle);
    cloned.deck = snap.deck.map((c) => ({
      ...c,
      affixes: c.affixes ? [...c.affixes] : undefined,
    }));
    cloned.stats = { ...snap.stats };
    cloned.rngState = snap.rngState;
  }
  cloned.battleStartSnapshot = undefined;
  return cloned;
}

/**
 * Hydrates a run for active play / resume:
 * - If currently in battle, ensures `battleStartSnapshot` is captured from the battle-start state
 *   so repeated save-and-exit cycles always return to Turn 1 cleanly.
 */
export function hydrateRunForResume(run: RunState): RunState {
  const rewound = getRunForPersistence(run);
  if (rewound.phase === 'battle' && rewound.battle) {
    rewound.battleStartSnapshot = createBattleStartSnapshot(rewound);
  }
  return rewound;
}

export function saveRun(run: RunState): void {
  const storage = getStorageAdapter();
  if (run.phase === 'victory' || run.phase === 'defeat') {
    storage.removeItem(SAVE_KEY);
    return;
  }
  storage.setItem(SAVE_KEY, JSON.stringify(getRunForPersistence(run)));
}

export function loadRun(): RunState | null {
  try {
    const raw = getStorageAdapter().getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunState;
    if (parsed && parsed.version === 4 && Array.isArray(parsed.map) && Array.isArray(parsed.deck)) {
      const legacyVirusMap: Record<string, string> = {
        turing_axiom_draft: 'virus_market_ban',
        focus_retain: 'virus_bandwidth_cap',
        high_heat_attention: 'virus_thermal_leak',
        open_crowdfund: 'virus_skip_tax',
        fortress_contract: 'virus_t1_lag',
        scaling_law_pact: 'virus_context_throttle',
      };
      const relics = Array.isArray(parsed.relics) ? [...parsed.relics] : [];
      const relicCharges: Record<string, number> =
        parsed.relicCharges && typeof parsed.relicCharges === 'object' ? { ...parsed.relicCharges } : {};
      // Migrate legacy saved persistent effects into unified Overclock + Virus plugins
      const legacyList = (parsed as { blessings?: Array<{ id?: string; charges?: number }> }).blessings;
      if (Array.isArray(legacyList)) {
        for (const item of legacyList) {
          if (!item?.id) continue;
          if (!relics.includes(item.id)) relics.push(item.id);
          if (item.charges !== undefined) relicCharges[item.id] = item.charges;
          const virusId = legacyVirusMap[item.id];
          if (virusId && !relics.includes(virusId)) relics.push(virusId);
        }
      }
      const normalized: RunState = {
        ...parsed,
        relics,
        relicCharges,
        exhaustedRelics: Array.isArray(parsed.exhaustedRelics) ? parsed.exhaustedRelics : [],
        runCounters:
          parsed.runCounters && typeof parsed.runCounters === 'object'
            ? { ...parsed.runCounters }
            : {},
        retrySnapshot: parsed.retrySnapshot
          ? { ...parsed.retrySnapshot, retrySnapshot: undefined }
          : undefined,
        freeShopPurgeAvailable: Boolean(parsed.freeShopPurgeAvailable),
        shopPurgeCount: Math.max(0, Math.floor(parsed.shopPurgeCount ?? 0)),
        act: parsed.act === 2 || parsed.act === 3 ? parsed.act : 1,
        visitedPioneers: Array.isArray(parsed.visitedPioneers) ? parsed.visitedPioneers : [],
        totalFloorsCleared: parsed.totalFloorsCleared ?? parsed.floor ?? 0,
        activeCheckpoint: parsed.activeCheckpoint ?? null,
        pendingRelicDeckPicker: parsed.pendingRelicDeckPicker ?? null,
        stats: {
          ...parsed.stats,
          goldEarned: Math.max(0, Math.floor(parsed.stats?.goldEarned ?? 0)),
          cardsAcquired: Math.max(0, Math.floor(parsed.stats?.cardsAcquired ?? 0)),
        },
      };
      // Migrate unresolved checkpoints referencing removed pre-v2.1 option IDs
      if (
        normalized.activeCheckpoint &&
        !normalized.activeCheckpoint.resolvedOptionId &&
        normalized.activeCheckpoint.options.some((o) => !CHECKPOINT_OPTIONS[o.id])
      ) {
        const rebuilt = buildActiveCheckpoint(normalized, {
          forcedPioneerId: normalized.activeCheckpoint.pioneerId,
        });
        normalized.activeCheckpoint = rebuilt.checkpoint;
        normalized.rngState = rebuilt.state;
      }
      return hydrateRunForResume(normalized);
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  getStorageAdapter().removeItem(SAVE_KEY);
}

export function getCharacterPreview(id: CharacterId) {
  return getCharacterDef(id);
}

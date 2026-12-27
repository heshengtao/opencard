import {
  beginEndPlayerTurnPhase,
  endPlayerTurn,
  playCard,
  resolvePendingHandChoice,
  resolveSingleEnemyTurn,
  startBattle,
  startNextPlayerTurn,
} from './battle';
import { getActDef, TOTAL_ACTS } from './data/acts';
import {
  CARDS,
  GIFT_CARD_IDS,
  getCardDef,
  getRewardPoolForCharacter,
  MYTHIC_CARDS_BY_PIONEER,
} from './data/cards';
import { getCharacterDef } from './data/characters';
import {
  ANCIENT_PIONEER_ORDER,
  formatCheckpointText,
  getCheckpointOptionDef,
  getCheckpointOptionsForPioneerAndSlot,
} from './data/checkpoints';
import {
  ELITE_ENCOUNTERS,
  getNormalEncounterPool,
} from './data/enemies';
import { EVENTS, getEventDef } from './data/events';
import { getEligibleRelicsForRun, getRelicDef } from './data/relics';
import { generateActMap, getSelectableNodeIds } from './map';
import { nextRand, pickOneDeterministic, randInt, shuffleDeterministic } from './rng';
import { getStorageAdapter } from './storage';
import type {
  ActiveCheckpointState,
  ActNumber,
  BattleState,
  CardInstance,
  CardRarity,
  CharacterId,
  CheckpointOptionRoll,
  PlayableCharacterId,
  RewardState,
  RunState,
  ShopState,
} from './types';

export const SAVE_KEY = 'opencard_run_save_v4';

export function createInitialRun(
  characterId: PlayableCharacterId = 'deepseek',
  seed = Date.now() & 0xffffffff
): RunState {
  const char = getCharacterDef(characterId);
  let nextUid = 1;
  const deck: CardInstance[] = char.startingDeck.map((defId) => ({
    uid: `d_${nextUid++}`,
    defId,
    upgraded: false,
  }));

  return {
    version: 4,
    seed,
    rngState: seed >>> 0 || 1337,
    phase: 'map',
    selectedCharacterId: characterId,
    characterId,
    hp: char.maxHp,
    maxHp: char.maxHp,
    baseEnergy: char.baseEnergy,
    gold: 95,
    deck,
    relics: [char.startingRelicId],
    exhaustedRelics: [],
    relicCharges: {},
    freeShopPurgeAvailable: false,
    act: 1,
    visitedPioneers: [],
    totalFloorsCleared: 0,
    map: generateActMap(seed, 1),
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
    campDone: false,
    nextUid,
    stats: {
      turnsPlayed: 0,
      cardsPlayed: 0,
      enemiesDefeated: 0,
      damageDealt: 0,
    },
  };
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
function addCardToRunDeck(run: RunState, defId: string, upgraded = false): RunState {
  const def = getCardDef(defId);
  const nextDeck = [...run.deck, makeDeckCard(run, defId, upgraded)];
  let maxHp = run.maxHp;
  let hp = run.hp;
  if (
    !def.giftCard &&
    run.relics.includes('arch_seal') &&
    (def.rarity === 'epic' || def.rarity === 'legendary')
  ) {
    maxHp += 3;
    hp = Math.min(maxHp, hp + 3);
  }
  return {
    ...run,
    deck: nextDeck,
    maxHp,
    hp,
  };
}

/**
 * Equips a plugin onto the run, handling starter replacements (`replacesRelicId`)
 * and immediate on-pickup plugin effects (`arch_seal`, `weight_duplicator`).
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

  if (relicId === 'arch_seal') {
    maxHp += 6;
    hp = Math.min(maxHp, hp + 6);
  }

  if (relicId === 'weight_duplicator' && deck.length > 0) {
    const rank: Record<CardRarity, number> = {
      mythic: 5,
      legendary: 4,
      epic: 3,
      rare: 2,
      common: 1,
      basic: 0,
      special: -1,
      status: -1,
    };
    const nonBasic = deck.filter((c) => getCardDef(c.defId).rarity !== 'basic' && getCardDef(c.defId).kind !== 'status');
    const candidates = nonBasic.length > 0 ? nonBasic : deck;
    const topRank = Math.max(...candidates.map((c) => rank[getCardDef(c.defId).rarity] ?? 0));
    const topTier = candidates.filter((c) => (rank[getCardDef(c.defId).rarity] ?? 0) === topRank);
    const picked = pickOneDeterministic(topTier, rngState);
    rngState = picked.state;
    deck.push({
      uid: `d_${nextUid++}`,
      defId: picked.item.defId,
      upgraded: picked.item.upgraded,
    });
  }

  return {
    ...run,
    hp,
    maxHp,
    deck,
    relics: nextRelics,
    exhaustedRelics,
    relicCharges: prevCharges,
    rngState,
    nextUid,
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
  const pool = getRewardPoolForCharacter(characterId);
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
  const disc = run.relics.includes('vip_api_key') ? 0.75 : 1;
  const applyPrice = (base: number) => Math.max(10, Math.round(base * disc));

  const pool = getRewardPoolForCharacter(run.characterId);
  const shuffledCards = shuffleDeterministic(pool, s);
  s = shuffledCards.state;

  const cards = shuffledCards.items.slice(0, 5).map((defId, idx) => {
    const def = getCardDef(defId);
    const basePrice =
      def.rarity === 'legendary'
        ? 135
        : def.rarity === 'epic'
          ? 95
          : def.rarity === 'rare'
            ? 65
            : 45;
    return { id: `sc_${idx}`, defId, price: applyPrice(basePrice), sold: false };
  });

  // 2 dedicated Gift Card consumable slots (distinct types rolled from the 20-card voucher pool)
  const shuffledGifts = shuffleDeterministic(GIFT_CARD_IDS, s);
  s = shuffledGifts.state;
  const giftCards = shuffledGifts.items.slice(0, 2).map((defId, idx) => ({
    id: `sg_${idx}`,
    defId,
    price: applyPrice(getCardDef(defId).shopPrice ?? 60),
    sold: false,
  }));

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
    const basePrice =
      rDef.rarity === 'boss'
        ? 150
        : rDef.rarity === 'rare'
          ? 135
          : rDef.rarity === 'shop'
            ? 120
            : 95;
    return {
      id: `sr_${idx}`,
      relicId,
      price: applyPrice(basePrice),
      sold: false,
    };
  });

  return {
    shop: {
      cards,
      giftCards,
      relics,
      purgePrice: run.freeShopPurgeAvailable ? 0 : applyPrice(60),
      purgeUsed: false,
    },
    state: s,
  };
}

function computeUpgradedChoiceIds(run: RunState, cardChoices: string[]): string[] {
  if (run.relics.includes('turing_axiom_draft')) {
    return [...cardChoices];
  }
  if (run.relics.includes('github_sponsor') && cardChoices.length > 0) {
    return [cardChoices[0]];
  }
  return [];
}

function buildReward(
  run: RunState,
  nodeType: 'battle' | 'elite' | 'boss'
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
  const noGold = run.relics.includes('async_context_box');

  const hasAxiomDraft = run.relics.includes('turing_axiom_draft');
  const hasResidualLink = run.relics.includes('residual_link');
  const choiceCount = 3 + (hasAxiomDraft ? 1 : 0);
  const rollTier: 'normal' | 'elite' | 'boss' =
    nodeType === 'boss' ? 'boss' : nodeType === 'elite' || hasResidualLink ? 'elite' : 'normal';
  const cardRoll = rollCardChoices(run.characterId, s, choiceCount, rollTier);
  s = cardRoll.state;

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

  const rerollsRemaining = run.relics.includes('free_reroll_chip') ? 2 : 1;
  const isBossReward = nodeType === 'boss';
  const nextActNumber = isBossReward ? (Math.min(TOTAL_ACTS, run.act + 1) as ActNumber) : undefined;
  const nextActHealPreview = isBossReward
    ? Math.max(20, Math.round((run.maxHp - run.hp) * 0.75))
    : undefined;

  return {
    reward: {
      gold: noGold ? 0 : goldRoll.value + bountyBonus + crowdfundBonus,
      goldClaimed: noGold,
      cardChoices: cardRoll.choices,
      upgradedChoiceIds: computeUpgradedChoiceIds(run, cardRoll.choices),
      cardClaimed: false,
      relicId,
      relicClaimed: !relicId && !bossRelicChoices,
      rerollUsed: false,
      rerollsRemaining,
      isBossReward,
      bossRelicChoices,
      nextActNumber,
      nextActHealPreview,
    },
    state: s,
  };
}

function buildActiveCheckpoint(run: RunState): { checkpoint: ActiveCheckpointState; state: number } {
  let s = run.rngState;
  const unvisited = ANCIENT_PIONEER_ORDER.filter((id) => !(run.visitedPioneers ?? []).includes(id));
  const pioneerPool = unvisited.length > 0 ? unvisited : ANCIENT_PIONEER_ORDER;
  const pioneerPick = pickOneDeterministic(pioneerPool, s);
  s = pioneerPick.state;
  const pioneerId = pioneerPick.item;
  const pioneerMythicPool = MYTHIC_CARDS_BY_PIONEER[pioneerId];

  const usedMythics = new Set<string>();
  const usedRelics = new Set<string>(run.relics);
  const starterRelicId = getCharacterDef(run.characterId).startingRelicId;
  const hasBasicCard = run.deck.some((c) => Boolean(getCardDef(c.defId).starter));
  const options: CheckpointOptionRoll[] = [];

  for (const slot of [1, 2, 3] as const) {
    let candidates = getCheckpointOptionsForPioneerAndSlot(pioneerId, slot);
    if (!run.relics.includes(starterRelicId)) {
      candidates = candidates.filter(
        (o) => o.id !== 'f2_starter_swap_mythic' && o.id !== 's2_relic_reforge'
      );
    }
    if (!hasBasicCard) {
      candidates = candidates.filter(
        (o) => o.id !== 't1_tape_prune' && o.id !== 't2_rewrite_basics' && o.id !== 'g2_mcts_prune'
      );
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
            (c.rarity === 'rare' || c.rarity === 'epic' || c.rarity === 'legendary')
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

export function enterMapNode(run: RunState, nodeId: string): RunState {
  const selectable = getSelectableNodeIds(run.map, run.currentNodeId);
  if (!selectable.includes(nodeId)) return run;
  const node = run.map.find((n) => n.id === nodeId);
  if (!node) return run;

  const next: RunState = {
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

  if (node.type === 'checkpoint') {
    const built = buildActiveCheckpoint(next);
    next.activeCheckpoint = built.checkpoint;
    next.visitedPioneers = next.visitedPioneers.includes(built.checkpoint.pioneerId)
      ? [...next.visitedPioneers]
      : [...next.visitedPioneers, built.checkpoint.pioneerId];
    next.rngState = built.state;
    next.phase = 'checkpoint';
    return next;
  }

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    let enemyDefIds: string[];
    if (node.type === 'boss') {
      enemyDefIds = [node.bossId ?? getActDef(next.act).bossId];
    } else {
      const encPool =
        node.type === 'elite'
          ? ELITE_ENCOUNTERS
          : getNormalEncounterPool(next.act, node.floor);
      const picked = pickOneDeterministic(encPool, next.rngState);
      next.rngState = picked.state;
      enemyDefIds = picked.item;
    }

    let applyOneHpOpener = false;
    const charges = { ...(next.relicCharges ?? {}) };
    if (
      node.type === 'battle' &&
      next.relics.includes('one_hp_opener') &&
      (charges.one_hp_opener ?? 0) > 0
    ) {
      applyOneHpOpener = true;
      const left = Math.max(0, (charges.one_hp_opener ?? 1) - 1);
      charges.one_hp_opener = left;
      next.relicCharges = charges;
      if (left === 0 && !(next.exhaustedRelics ?? []).includes('one_hp_opener')) {
        next.exhaustedRelics = [...(next.exhaustedRelics ?? []), 'one_hp_opener'];
      }
    }

    next.battle = startBattle({
      seed: next.seed,
      rngState: next.rngState,
      act: next.act,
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
      applyOneHpOpener,
      enemyDefIds,
    });
    next.rngState = next.battle.rngState;
    next.phase = 'battle';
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

    next.treasure = {
      opened: false,
      relicId,
      gold,
      bonusCardDefId,
    };
    next.phase = 'treasure';
    return next;
  }

  const unseen = EVENTS.filter((e) => !next.seenEventIds.includes(e.id));
  const pool = unseen.length > 0 ? unseen : EVENTS;
  const picked = pickOneDeterministic(pool, next.rngState);
  next.rngState = picked.state;
  next.seenEventIds = [...next.seenEventIds, picked.item.id];
  next.activeEvent = { defId: picked.item.id };
  next.phase = 'event';
  return next;
}

export function finalizeBattleIfEnded(run: RunState): RunState {
  if (!run.battle) return run;
  const b = run.battle;
  const p = b.players[0];

  const reviewerMaxHpBonus = p.counters.reviewerMaxHpBonus ?? 0;
  const nextMaxHp = run.maxHp + reviewerMaxHpBonus;

  const updated: RunState = {
    ...run,
    deck: stripConsumedGiftCards(run.deck, b),
    maxHp: nextMaxHp,
    hp: Math.min(nextMaxHp, p.hp + reviewerMaxHpBonus),
    exhaustedRelics: [...(p.exhaustedRelics ?? run.exhaustedRelics ?? [])],
    rngState: b.rngState,
  };

  if (b.status === 'defeat') {
    updated.phase = 'defeat';
    return updated;
  }

  if (b.status === 'victory') {
    if (updated.relics.includes('cooldown_fan')) {
      updated.hp = Math.min(updated.maxHp, updated.hp + 5);
    }
    if (updated.relics.includes('github_sponsor') && p.openSourceCount >= 4) {
      updated.hp = Math.min(updated.maxHp, updated.hp + 6);
    }
    // Gradient Descent (`梯度校准模块`): auto-refine 1 random card & heal +4 HP (4 wins)
    const gradCharges = updated.relicCharges?.gradient_descent ?? 0;
    if (updated.relics.includes('gradient_descent') && gradCharges > 0) {
      updated.hp = Math.min(updated.maxHp, updated.hp + 4);
      const upgradable = updated.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
      if (upgradable.length > 0) {
        const upPick = pickOneDeterministic(upgradable, updated.rngState);
        updated.rngState = upPick.state;
        updated.deck = updated.deck.map((c) =>
          c.uid === upPick.item.uid ? { ...c, upgraded: true } : c
        );
      }
      const left = Math.max(0, gradCharges - 1);
      updated.relicCharges = { ...(updated.relicCharges ?? {}), gradient_descent: left };
      if (left === 0 && !updated.exhaustedRelics.includes('gradient_descent')) {
        updated.exhaustedRelics = [...updated.exhaustedRelics, 'gradient_descent'];
      }
    }
    updated.gold = Math.max(0, updated.gold + b.bonusGoldEarned);
    updated.stats = {
      ...updated.stats,
      enemiesDefeated: updated.stats.enemiesDefeated + b.enemies.length,
    };
    if (b.nodeType === 'boss') {
      if (updated.act >= TOTAL_ACTS) {
        updated.battle = null;
        updated.phase = 'victory';
        return updated;
      }
      const r = buildReward(updated, 'boss');
      updated.reward = r.reward;
      updated.rngState = r.state;
      updated.battle = null;
      updated.phase = 'reward';
      return updated;
    }
    const r = buildReward(updated, b.nodeType === 'elite' ? 'elite' : 'battle');
    updated.reward = r.reward;
    updated.rngState = r.state;
    updated.battle = null;
    updated.phase = 'reward';
  }

  return updated;
}

export function runPlayCard(
  run: RunState,
  cardUid: string,
  targetEnemyUid?: string,
  deferEndScreen = false
): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const res = playCard(run.battle, cardUid, targetEnemyUid);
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
  let next = addCardToRunDeck(run, defId, isUpgraded);
  next.reward = { ...run.reward, cardClaimed: true };
  if (!next.reward.goldClaimed) {
    next.gold += next.reward.gold;
    next.reward.goldClaimed = true;
  }
  return next;
}

export function skipRewardCards(run: RunState): RunState {
  if (!run.reward || run.reward.cardClaimed) return run;
  const bonus = run.relics.includes('virus_skip_tax') ? 0 : 25;
  return {
    ...run,
    gold: run.gold + bonus + (run.reward.goldClaimed ? 0 : run.reward.gold),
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
  const healAmt = Math.max(20, Math.round((next.maxHp - next.hp) * 0.75));
  const nextAct = Math.min(TOTAL_ACTS, next.act + 1) as ActNumber;
  const actSeed = ((next.seed ^ (nextAct * 0x9e3779b1)) >>> 0) || nextAct * 1337;
  return {
    ...next,
    act: nextAct,
    hp: Math.min(next.maxHp, next.hp + healAmt),
    map: generateActMap(actSeed, nextAct),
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
    run.relics.includes('open_crowdfund');
  const rerollCost = freeReroll ? 0 : 20;
  const remaining =
    run.reward?.rerollsRemaining ?? (run.reward?.rerollUsed ? 0 : 1);
  if (!run.reward || run.reward.cardClaimed || remaining <= 0 || run.gold < rerollCost) {
    return run;
  }
  const hasAxiomDraft = run.relics.includes('turing_axiom_draft');
  const hasResidualLink = run.relics.includes('residual_link');
  const choiceCount = 3 + (hasAxiomDraft ? 1 : 0);
  const rollTier = run.reward.isBossReward ? 'boss' : hasResidualLink ? 'elite' : 'normal';
  const rolled = rollCardChoices(run.characterId, run.rngState, choiceCount, rollTier);
  const nextRemaining = remaining - 1;
  return {
    ...run,
    gold: run.gold - rerollCost,
    rngState: rolled.state,
    reward: {
      ...run.reward,
      cardChoices: rolled.choices,
      upgradedChoiceIds: computeUpgradedChoiceIds(run, rolled.choices),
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
  if (run.relics.includes('quant_core')) return run;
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

export function buyShopCard(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  if (run.relics.includes('virus_market_ban')) return run;
  const item = run.shop.cards.find((c) => c.id === itemId && !c.sold);
  if (!item || run.gold < item.price) return run;
  const next = addCardToRunDeck(
    {
      ...run,
      gold: run.gold - item.price,
      shop: {
        ...run.shop,
        cards: run.shop.cards.map((c) => (c.id === itemId ? { ...c, sold: true } : c)),
      },
    },
    item.defId
  );
  return next;
}

export function buyShopRelic(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  const item = run.shop.relics.find((r) => r.id === itemId && !r.sold);
  if (!item || run.gold < item.price) return run;
  const equipped = equipRelicOntoRun({ ...run, gold: run.gold - item.price }, item.relicId);
  const justBoughtVip = item.relicId === 'vip_api_key';
  const discountRemaining = (price: number) =>
    justBoughtVip ? Math.max(10, Math.round(price * 0.75)) : price;
  return {
    ...equipped,
    shop: {
      ...run.shop,
      cards: run.shop.cards.map((c) => (c.sold ? c : { ...c, price: discountRemaining(c.price) })),
      giftCards: (run.shop.giftCards ?? []).map((g) =>
        g.sold ? g : { ...g, price: discountRemaining(g.price) }
      ),
      relics: run.shop.relics.map((r) =>
        r.id === itemId ? { ...r, sold: true } : r.sold ? r : { ...r, price: discountRemaining(r.price) }
      ),
      purgePrice:
        run.shop.purgeUsed || run.freeShopPurgeAvailable
          ? run.shop.purgePrice
          : discountRemaining(run.shop.purgePrice),
    },
  };
}

export function buyShopGiftCard(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  if (run.relics.includes('virus_market_ban')) return run;
  const item = (run.shop.giftCards ?? []).find((g) => g.id === itemId && !g.sold);
  if (!item || run.gold < item.price) return run;
  return addCardToRunDeck(
    {
      ...run,
      gold: run.gold - item.price,
      shop: {
        ...run.shop,
        giftCards: (run.shop.giftCards ?? []).map((g) =>
          g.id === itemId ? { ...g, sold: true } : g
        ),
      },
    },
    item.defId
  );
}

export function purgeShopCard(run: RunState, cardUid: string): RunState {
  if (!run.shop || run.shop.purgeUsed) return run;
  if (run.relics.includes('async_context_box')) return run;
  const price = run.freeShopPurgeAvailable ? 0 : run.shop.purgePrice;
  if (run.gold < price) return run;
  if (!run.deck.some((c) => c.uid === cardUid)) return run;
  return {
    ...run,
    gold: run.gold - price,
    freeShopPurgeAvailable: false,
    deck: run.deck.filter((c) => c.uid !== cardUid),
    shop: { ...run.shop, purgeUsed: true },
  };
}

export function chooseEventOption(run: RunState, choiceId: string): RunState {
  if (run.phase !== 'event' || !run.activeEvent || run.activeEvent.resolvedText) return run;
  const ev = getEventDef(run.activeEvent.defId);
  const choice = ev.choices.find((c) => c.id === choiceId);
  if (!choice) return run;

  const next: RunState = {
    ...run,
    deck: [...run.deck],
    relics: [...run.relics],
    activeEvent: {
      ...run.activeEvent,
      resolvedChoiceId: choice.id,
      resolvedText: choice.outcomeText,
    },
  };

  if (choice.maxHpDelta) next.maxHp += choice.maxHpDelta;
  if (choice.hpDelta) next.hp = Math.max(1, Math.min(next.maxHp, next.hp + choice.hpDelta));
  if (choice.goldDelta) next.gold = Math.max(0, next.gold + choice.goldDelta);
  if (choice.addCardId) {
    Object.assign(next, addCardToRunDeck(next, choice.addCardId));
  }
  if (choice.upgradeRandomCard) {
    const upgradable = next.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
    if (upgradable.length > 0) {
      const p = pickOneDeterministic(upgradable, next.rngState);
      next.rngState = p.state;
      next.deck = next.deck.map((c) => (c.uid === p.item.uid ? { ...c, upgraded: true } : c));
    }
  }
  if (choice.removeRandomBasicCard) {
    const basics = next.deck.filter((c) => Boolean(getCardDef(c.defId).starter));
    if (basics.length > 0) {
      const p = pickOneDeterministic(basics, next.rngState);
      next.rngState = p.state;
      next.deck = next.deck.filter((c) => c.uid !== p.item.uid);
    }
  }
  if (choice.addRelicId) {
    if (!next.relics.includes(choice.addRelicId)) {
      Object.assign(next, equipRelicOntoRun(next, choice.addRelicId));
    } else {
      next.gold += 45;
    }
  }
  if (choice.addRandomRelic) {
    const rp = rollWeightedRelic(next.characterId, next.relics, next.rngState, [
      { rarity: 'common', weight: 55 },
      { rarity: 'rare', weight: 45 },
    ]);
    next.rngState = rp.state;
    if (rp.relicId) {
      Object.assign(next, equipRelicOntoRun(next, rp.relicId));
    }
  }

  return next;
}

export function openTreasureChest(run: RunState): RunState {
  if (run.phase !== 'treasure' || !run.treasure || run.treasure.opened) return run;
  let next: RunState = {
    ...run,
    gold: run.gold + run.treasure.gold,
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

export function chooseCheckpointOption(run: RunState, optionId: string): RunState {
  if (
    run.phase !== 'checkpoint' ||
    !run.activeCheckpoint ||
    run.activeCheckpoint.resolvedOptionId
  ) {
    return run;
  }
  const roll = run.activeCheckpoint.options.find((o) => o.id === optionId);
  if (!roll) return run;
  const def = getCheckpointOptionDef(roll.id);

  let next: RunState = {
    ...run,
    deck: run.deck.map((c) => ({ ...c })),
    relics: [...run.relics],
    exhaustedRelics: [...(run.exhaustedRelics ?? [])],
    relicCharges: { ...(run.relicCharges ?? {}) },
  };

  const upgradeRandom = (count: number) => {
    const upgradable = next.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
    const shuffled = shuffleDeterministic(upgradable, next.rngState);
    next.rngState = shuffled.state;
    const pickedUids = new Set(shuffled.items.slice(0, count).map((c) => c.uid));
    next.deck = next.deck.map((c) => (pickedUids.has(c.uid) ? { ...c, upgraded: true } : c));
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

  switch (roll.id) {
    // ===== 1. 图灵初火 TURING-0 =====
    case 't1_tape_prune': {
      const basics = next.deck.filter((c) => Boolean(getCardDef(c.defId).starter));
      const shuffled = shuffleDeterministic(basics, next.rngState);
      next.rngState = shuffled.state;
      const dropUids = new Set(shuffled.items.slice(0, 2).map((c) => c.uid));
      next.deck = next.deck.filter((c) => !dropUids.has(c.uid));
      next.gold += 35;
      break;
    }
    case 't1_axiom_preheat': {
      upgradeRandom(2);
      next.gold += 30;
      break;
    }
    case 't2_cold_start_1hp': {
      grantOptionPlugins();
      reduceMaxHp(8);
      break;
    }
    case 't2_rewrite_basics': {
      const transformPool = Object.values(CARDS)
        .filter(
          (c) =>
            c.owner === next.characterId &&
            !c.isToken &&
            (c.rarity === 'rare' || c.rarity === 'epic')
        )
        .map((c) => c.id);
      if (transformPool.length > 0) {
        next.deck = next.deck.map((c) => {
          if (getCardDef(c.defId).rarity !== 'basic') return c;
          const pick = pickOneDeterministic(transformPool, next.rngState);
          next.rngState = pick.state;
          return { ...c, defId: pick.item };
        });
      }
      next.gold = 0;
      next.hp = Math.max(1, next.hp - 8);
      break;
    }
    case 't3_turing_mythic': {
      if (roll.cardIds?.[0]) {
        next.deck.push(makeDeckCard(next, roll.cardIds[0]));
      }
      reduceMaxHp(12);
      next.deck.push(makeDeckCard(next, 'hallucination_noise'));
      break;
    }
    case 't3_axiom_draft': {
      grantOptionPlugins();
      break;
    }

    // ===== 2. 注意力始祖 ATTN-17 =====
    case 'a1_multihead_preload': {
      grantOptionPlugins();
      break;
    }
    case 'a1_rare_airdrop': {
      if (roll.relicIds?.[0]) {
        next = equipRelicOntoRun(next, roll.relicIds[0]);
      }
      break;
    }
    case 'a2_overclock_slot': {
      if (roll.relicIds?.[0]) {
        next = equipRelicOntoRun(next, roll.relicIds[0]);
      }
      reduceMaxHp(10);
      break;
    }
    case 'a2_focus_retain': {
      grantOptionPlugins();
      break;
    }
    case 'a3_attn_mythic': {
      if (roll.cardIds?.[0]) {
        next.deck.push(makeDeckCard(next, roll.cardIds[0]));
      }
      reduceMaxHp(12);
      next.gold = Math.max(0, next.gold - 50);
      break;
    }
    case 'a3_high_heat': {
      grantOptionPlugins();
      break;
    }

    // ===== 3. 开源布道者 FOSS-89 =====
    case 'f1_angel_funding': {
      next.gold += 150;
      next.freeShopPurgeAvailable = true;
      break;
    }
    case 'f1_class_gift': {
      grantOptionPlugins();
      break;
    }
    case 'f2_starter_swap_mythic': {
      const starterRelicId = getCharacterDef(next.characterId).startingRelicId;
      next.relics = next.relics.filter((id) => id !== starterRelicId);
      if (roll.cardIds?.[0]) {
        next.deck.push(makeDeckCard(next, roll.cardIds[0]));
      }
      if (roll.relicIds?.[0]) {
        next = equipRelicOntoRun(next, roll.relicIds[0]);
      }
      break;
    }
    case 'f2_pawn_hp_dual': {
      for (const rid of roll.relicIds ?? []) {
        next = equipRelicOntoRun(next, rid);
      }
      const loss = Math.max(1, Math.round(next.hp * 0.25));
      next.hp = Math.max(1, next.hp - loss);
      break;
    }
    case 'f3_fork_mythic_epic': {
      for (const cid of roll.cardIds ?? []) {
        next = addCardToRunDeck(next, cid);
      }
      reduceMaxHp(10);
      next.deck.push(makeDeckCard(next, 'rate_limit_block'));
      next.deck.push(makeDeckCard(next, 'hallucination_noise'));
      break;
    }
    case 'f3_crowdfund': {
      grantOptionPlugins();
      reduceMaxHp(10);
      break;
    }

    // ===== 4. 反向传播先驱 BACKPROP-86 =====
    case 'b1_loss_calibration': {
      next.maxHp += 6;
      next.hp = Math.min(next.maxHp, next.hp + 18);
      break;
    }
    case 'b1_gradient_step': {
      grantOptionPlugins();
      break;
    }
    case 'b2_error_signal': {
      grantOptionPlugins();
      next.hp = Math.max(1, next.hp - 12);
      break;
    }
    case 'b2_weight_mutation': {
      for (const cid of roll.cardIds ?? []) {
        next = addCardToRunDeck(next, cid, true);
      }
      reduceMaxHp(8);
      next.deck.push(makeDeckCard(next, 'hallucination_noise'));
      break;
    }
    case 'b3_backprop_mythic': {
      if (roll.cardIds?.[0]) {
        next.deck.push(makeDeckCard(next, roll.cardIds[0]));
      }
      reduceMaxHp(10);
      next.hp = Math.max(1, next.hp - Math.round(next.hp * 0.2));
      break;
    }
    case 'b3_overfit_gamble': {
      grantOptionPlugins();
      reduceMaxHp(12);
      break;
    }

    // ===== 5. 博弈棋圣 ALPHAGO-16 =====
    case 'g1_opening_joseki': {
      grantOptionPlugins();
      break;
    }
    case 'g1_board_reading': {
      next.gold += 45;
      const upgradableBasics = next.deck.filter(
        (c) => !c.upgraded && Boolean(getCardDef(c.defId).starter) && getCardDef(c.defId).upgrade
      );
      const pool =
        upgradableBasics.length > 0
          ? upgradableBasics
          : next.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade);
      if (pool.length > 0) {
        const up = pickOneDeterministic(pool, next.rngState);
        next.rngState = up.state;
        next.deck = next.deck.map((c) => (c.uid === up.item.uid ? { ...c, upgraded: true } : c));
      }
      break;
    }
    case 'g2_ko_fight': {
      grantOptionPlugins();
      reduceMaxHp(8);
      break;
    }
    case 'g2_mcts_prune': {
      const basics = next.deck.filter((c) => Boolean(getCardDef(c.defId).starter));
      const shuffled = shuffleDeterministic(basics, next.rngState);
      next.rngState = shuffled.state;
      const dropUids = new Set(shuffled.items.slice(0, 3).map((c) => c.uid));
      next.deck = next.deck.filter((c) => !dropUids.has(c.uid));
      if (roll.relicIds?.[0]) {
        next = equipRelicOntoRun(next, roll.relicIds[0]);
      }
      next.gold = Math.max(0, next.gold - 80);
      break;
    }
    case 'g3_alphago_mythic': {
      if (roll.cardIds?.[0]) {
        next.deck.push(makeDeckCard(next, roll.cardIds[0]));
      }
      reduceMaxHp(10);
      next.deck.push(makeDeckCard(next, 'rate_limit_block'));
      break;
    }
    case 'g3_endgame_fortress': {
      grantOptionPlugins();
      break;
    }

    // ===== 6. 缩放预言家 SCALING-20 =====
    case 's1_compute_subsidy': {
      next.gold += 95;
      if (roll.relicIds?.[0]) {
        next = equipRelicOntoRun(next, roll.relicIds[0]);
      }
      break;
    }
    case 's1_chinchilla_ratio': {
      grantOptionPlugins();
      break;
    }
    case 's2_relic_reforge': {
      const starterRelicId = getCharacterDef(next.characterId).startingRelicId;
      next.relics = next.relics.filter((id) => id !== starterRelicId);
      if (roll.relicIds?.[0]) {
        next = equipRelicOntoRun(next, roll.relicIds[0]);
      }
      break;
    }
    case 's2_heavy_arsenal': {
      for (const cid of roll.cardIds ?? []) {
        next = addCardToRunDeck(next, cid);
      }
      next.maxHp += 10;
      next.hp = Math.min(next.maxHp, next.hp + 10);
      next.deck.push(makeDeckCard(next, 'rate_limit_block'));
      next.deck.push(makeDeckCard(next, 'hallucination_noise'));
      break;
    }
    case 's3_scaling_mythic': {
      if (roll.cardIds?.[0]) {
        next.deck.push(makeDeckCard(next, roll.cardIds[0]));
      }
      reduceMaxHp(10);
      next.gold = Math.max(0, next.gold - 40);
      break;
    }
    case 's3_scaling_law_pact': {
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
    campCardChoices: undefined,
    phase: 'map',
  };
}

export function saveRun(run: RunState): void {
  const storage = getStorageAdapter();
  if (run.phase === 'victory' || run.phase === 'defeat') {
    storage.removeItem(SAVE_KEY);
    return;
  }
  storage.setItem(SAVE_KEY, JSON.stringify(run));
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
      return {
        ...parsed,
        relics,
        relicCharges,
        exhaustedRelics: Array.isArray(parsed.exhaustedRelics) ? parsed.exhaustedRelics : [],
        freeShopPurgeAvailable: Boolean(parsed.freeShopPurgeAvailable),
        act: parsed.act === 2 || parsed.act === 3 ? parsed.act : 1,
        visitedPioneers: Array.isArray(parsed.visitedPioneers) ? parsed.visitedPioneers : [],
        totalFloorsCleared: parsed.totalFloorsCleared ?? parsed.floor ?? 0,
        activeCheckpoint: parsed.activeCheckpoint ?? null,
      };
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

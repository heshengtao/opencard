import { endPlayerTurn, playCard, startBattle } from './battle';
import { getCardDef, getRewardPoolForCharacter } from './data/cards';
import { getCharacterDef } from './data/characters';
import { BOSS_ENCOUNTERS, ELITE_ENCOUNTERS, NORMAL_ENCOUNTERS } from './data/enemies';
import { EVENTS, getEventDef } from './data/events';
import { LOOT_RELIC_IDS } from './data/relics';
import { generateActMap, getSelectableNodeIds } from './map';
import { nextRand, pickOneDeterministic, randInt, shuffleDeterministic } from './rng';
import { getStorageAdapter } from './storage';
import type {
  CardInstance,
  CardRarity,
  CharacterId,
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
    map: generateActMap(seed),
    currentNodeId: null,
    visitedNodeIds: [],
    floor: 0,
    battle: null,
    reward: null,
    shop: null,
    activeEvent: null,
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

/**
 * Slay-the-Spire style weighted rarity card reward rolling:
 * Normal rooms: 52% common / 30% rare / 13% epic / 5% legendary
 * Elite rooms:  28% common / 36% rare / 24% epic / 12% legendary
 */
function rollCardChoices(
  characterId: PlayableCharacterId,
  rngState: number,
  count = 3,
  isElite = false
): { choices: string[]; state: number } {
  const pool = getRewardPoolForCharacter(characterId);
  const byRarity: Record<CardRarity, string[]> = {
    common: [],
    rare: [],
    epic: [],
    legendary: [],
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
    if (isElite) {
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
  const pool = getRewardPoolForCharacter(run.characterId);
  const shuffledCards = shuffleDeterministic(pool, s);
  s = shuffledCards.state;

  const cards = shuffledCards.items.slice(0, 5).map((defId, idx) => {
    const def = getCardDef(defId);
    const price =
      def.rarity === 'legendary'
        ? 135
        : def.rarity === 'epic'
          ? 95
          : def.rarity === 'rare'
            ? 65
            : 45;
    return { id: `sc_${idx}`, defId, price, sold: false };
  });

  const availRelics = LOOT_RELIC_IDS.filter((id) => !run.relics.includes(id));
  const shuffledRelics = shuffleDeterministic(availRelics, s);
  s = shuffledRelics.state;

  const relics = shuffledRelics.items.slice(0, 2).map((relicId, idx) => ({
    id: `sr_${idx}`,
    relicId,
    price: idx === 0 ? 110 : 135,
    sold: false,
  }));

  return {
    shop: {
      cards,
      relics,
      purgePrice: 60,
      purgeUsed: false,
    },
    state: s,
  };
}

function buildReward(
  run: RunState,
  nodeType: 'battle' | 'elite'
): { reward: RewardState; state: number } {
  let s = run.rngState;
  const goldRoll = randInt(s, nodeType === 'elite' ? 50 : 28, nodeType === 'elite' ? 70 : 44);
  s = goldRoll.state;

  const cardRoll = rollCardChoices(run.characterId, s, 3, nodeType === 'elite');
  s = cardRoll.state;

  let relicId: string | undefined;
  if (nodeType === 'elite') {
    const avail = LOOT_RELIC_IDS.filter((id) => !run.relics.includes(id));
    if (avail.length > 0) {
      const rp = pickOneDeterministic(avail, s);
      s = rp.state;
      relicId = rp.item;
    }
  }

  return {
    reward: {
      gold: goldRoll.value,
      goldClaimed: false,
      cardChoices: cardRoll.choices,
      cardClaimed: false,
      relicId,
      relicClaimed: !relicId,
      rerollUsed: false,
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
    map: run.map.map((n) => (n.id === nodeId ? { ...n, cleared: true } : n)),
    reward: null,
    shop: null,
    activeEvent: null,
    treasure: null,
    campDone: false,
  };

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    let enemyDefIds: string[];
    if (node.type === 'boss' && node.bossId) {
      enemyDefIds = [node.bossId];
    } else {
      const encPool =
        node.type === 'boss'
          ? BOSS_ENCOUNTERS
          : node.type === 'elite'
            ? ELITE_ENCOUNTERS
            : node.floor === 1
              ? [NORMAL_ENCOUNTERS[0], NORMAL_ENCOUNTERS[1], NORMAL_ENCOUNTERS[4]]
              : NORMAL_ENCOUNTERS;
      const picked = pickOneDeterministic(encPool, next.rngState);
      next.rngState = picked.state;
      enemyDefIds = picked.item;
    }

    next.battle = startBattle({
      seed: next.seed,
      rngState: next.rngState,
      floor: node.floor,
      nodeType: node.type,
      characterId: next.characterId,
      hp: next.hp,
      maxHp: next.maxHp,
      baseEnergy: next.baseEnergy,
      deck: next.deck,
      relics: next.relics,
      enemyDefIds,
    });
    next.rngState = next.battle.rngState;
    next.phase = 'battle';
    return next;
  }

  if (node.type === 'camp') {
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
    const availRelics = LOOT_RELIC_IDS.filter((id) => !next.relics.includes(id));
    let relicId: string | undefined;
    let bonusCardDefId: string | undefined;
    let gold = goldRoll.value;

    if (availRelics.length > 0) {
      const rp = pickOneDeterministic(availRelics, next.rngState);
      next.rngState = rp.state;
      relicId = rp.item;
    } else {
      gold += 75;
      const rolled = rollCardChoices(next.characterId, next.rngState, 1, true);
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

function finalizeBattleIfEnded(run: RunState): RunState {
  if (!run.battle) return run;
  const b = run.battle;
  const p = b.players[0];

  const updated: RunState = {
    ...run,
    hp: p.hp,
    rngState: b.rngState,
  };

  if (b.status === 'defeat') {
    updated.phase = 'defeat';
    return updated;
  }

  if (b.status === 'victory') {
    updated.gold += b.bonusGoldEarned;
    updated.stats = {
      ...updated.stats,
      enemiesDefeated: updated.stats.enemiesDefeated + b.enemies.length,
    };
    if (b.nodeType === 'boss') {
      updated.battle = null;
      updated.phase = 'victory';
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

export function runPlayCard(run: RunState, cardUid: string, targetEnemyUid?: string): RunState {
  if (run.phase !== 'battle' || !run.battle) return run;
  const res = playCard(run.battle, cardUid, targetEnemyUid);
  if (!res.played) return run;
  const next: RunState = {
    ...run,
    battle: res.battle,
    stats: {
      ...run.stats,
      cardsPlayed: run.stats.cardsPlayed + 1,
      damageDealt: run.stats.damageDealt + res.damageDealt,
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
  const relicId = run.reward.relicId;
  let hp = run.hp;
  let maxHp = run.maxHp;
  if (relicId === 'arch_seal') {
    maxHp += 8;
    hp = Math.min(maxHp, hp + 12);
  }
  return {
    ...run,
    hp,
    maxHp,
    relics: run.relics.includes(relicId) ? run.relics : [...run.relics, relicId],
    reward: { ...run.reward, relicClaimed: true },
  };
}

export function pickRewardCard(run: RunState, defId: string): RunState {
  if (!run.reward || run.reward.cardClaimed) return run;
  if (!run.reward.cardChoices.includes(defId)) return run;
  const next: RunState = { ...run, deck: [...run.deck] };
  next.deck.push(makeDeckCard(next, defId));
  next.reward = { ...run.reward, cardClaimed: true };
  if (!next.reward.goldClaimed) {
    next.gold += next.reward.gold;
    next.reward.goldClaimed = true;
  }
  return next;
}

export function skipRewardCards(run: RunState): RunState {
  if (!run.reward || run.reward.cardClaimed) return run;
  const bonus = 25;
  return {
    ...run,
    gold: run.gold + bonus + (run.reward.goldClaimed ? 0 : run.reward.gold),
    reward: { ...run.reward, cardClaimed: true, goldClaimed: true },
  };
}

export function rerollRewardCards(run: RunState): RunState {
  if (!run.reward || run.reward.cardClaimed || run.reward.rerollUsed || run.gold < 20) return run;
  const rolled = rollCardChoices(run.characterId, run.rngState, 3, false);
  return {
    ...run,
    gold: run.gold - 20,
    rngState: rolled.state,
    reward: { ...run.reward, cardChoices: rolled.choices, rerollUsed: true },
  };
}

export function finishRewardToMap(run: RunState): RunState {
  let next = run;
  if (next.reward && !next.reward.goldClaimed) {
    next = claimRewardGold(next);
  }
  if (next.reward && next.reward.relicId && !next.reward.relicClaimed) {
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
  const healAmt = Math.max(15, Math.round(run.maxHp * 0.3));
  return {
    ...run,
    hp: Math.min(run.maxHp, run.hp + healAmt),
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

export function buyShopCard(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  const item = run.shop.cards.find((c) => c.id === itemId && !c.sold);
  if (!item || run.gold < item.price) return run;
  const next: RunState = {
    ...run,
    gold: run.gold - item.price,
    deck: [...run.deck],
    shop: {
      ...run.shop,
      cards: run.shop.cards.map((c) => (c.id === itemId ? { ...c, sold: true } : c)),
    },
  };
  next.deck.push(makeDeckCard(next, item.defId));
  return next;
}

export function buyShopRelic(run: RunState, itemId: string): RunState {
  if (!run.shop) return run;
  const item = run.shop.relics.find((r) => r.id === itemId && !r.sold);
  if (!item || run.gold < item.price) return run;
  let hp = run.hp;
  let maxHp = run.maxHp;
  if (item.relicId === 'arch_seal') {
    maxHp += 8;
    hp = Math.min(maxHp, hp + 12);
  }
  return {
    ...run,
    hp,
    maxHp,
    gold: run.gold - item.price,
    relics: run.relics.includes(item.relicId) ? run.relics : [...run.relics, item.relicId],
    shop: {
      ...run.shop,
      relics: run.shop.relics.map((r) => (r.id === itemId ? { ...r, sold: true } : r)),
    },
  };
}

export function purgeShopCard(run: RunState, cardUid: string): RunState {
  if (!run.shop || run.shop.purgeUsed || run.gold < run.shop.purgePrice) return run;
  if (!run.deck.some((c) => c.uid === cardUid)) return run;
  return {
    ...run,
    gold: run.gold - run.shop.purgePrice,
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
    next.deck.push(makeDeckCard(next, choice.addCardId));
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
  if (choice.addRandomRelic) {
    const avail = LOOT_RELIC_IDS.filter((id) => !next.relics.includes(id));
    if (avail.length > 0) {
      const p = pickOneDeterministic(avail, next.rngState);
      next.rngState = p.state;
      next.relics.push(p.item);
      if (p.item === 'arch_seal') {
        next.maxHp += 8;
        next.hp = Math.min(next.maxHp, next.hp + 12);
      }
    }
  }

  return next;
}

export function openTreasureChest(run: RunState): RunState {
  if (run.phase !== 'treasure' || !run.treasure || run.treasure.opened) return run;
  let hp = run.hp;
  let maxHp = run.maxHp;
  const relics = [...run.relics];
  const deck = [...run.deck];

  if (run.treasure.relicId && !relics.includes(run.treasure.relicId)) {
    relics.push(run.treasure.relicId);
    if (run.treasure.relicId === 'arch_seal') {
      maxHp += 8;
      hp = Math.min(maxHp, hp + 12);
    }
  }

  const next: RunState = {
    ...run,
    hp,
    maxHp,
    gold: run.gold + run.treasure.gold,
    relics,
    deck,
    treasure: { ...run.treasure, opened: true },
  };

  if (run.treasure.bonusCardDefId) {
    next.deck.push(makeDeckCard(next, run.treasure.bonusCardDefId));
  }
  return next;
}

export function returnToMap(run: RunState): RunState {
  return {
    ...run,
    shop: null,
    activeEvent: null,
    treasure: null,
    reward: null,
    battle: null,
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
      return parsed;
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

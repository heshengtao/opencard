import { describe, expect, it } from 'vitest';
import {
  campPruneCard,
  chooseCheckpointOption,
  createInitialRun,
  enterMapNode,
  finalizeBattleIfEnded,
  loadRun,
  purgeShopCard,
  removeRandomCardsPreferringNonBasic,
  rerollActMap,
  rerollRewardCards,
  saveRun,
  skipRewardCards,
} from '../run';
import {
  canPlayCard,
  canTriggerTenuki,
  endPlayerTurn,
  getCardEffectiveCost,
  getMaxHandSize,
  playCard,
  startBattle,
  triggerKoTakeback,
  triggerTenuki,
} from '../battle';
import {
  ANCIENT_PIONEER_ORDER,
  CHECKPOINT_OPTIONS,
  getCheckpointOptionsForPioneerAndSlot,
} from '../data/checkpoints';
import { CARDS, MYTHIC_CARD_IDS, MYTHIC_CARDS_BY_PIONEER, resolveCard } from '../data/cards';
import { EVENTS } from '../data/events';
import { RELICS } from '../data/relics';
import { CONTENT_EN } from '../../i18n/contentEn';
import type { CardInstance } from '../types';

function makeDeck(ids: string[]): CardInstance[] {
  return ids.map((defId, i) => ({ uid: `c_${i}`, defId, upgraded: false }));
}

function makeCpRun(optionId: string, seed = 2026) {
  const def = CHECKPOINT_OPTIONS[optionId];
  const base = enterMapNode(createInitialRun('deepseek', seed), 'f0_c0');
  return {
    ...base,
    activeCheckpoint: {
      ...base.activeCheckpoint!,
      pioneerId: def.pioneerId,
      options: [{ id: optionId, slot: def.slot, cardIds: optionId === 'f2_merge_conflict' ? ['ds_local_deploy'] : undefined }],
    },
  };
}

describe('Checkpoint Overhaul v2.1 — full spec & mechanics suite', () => {
  it('inventory: exactly 54 unique options (6x3x3), 14/14 mythics reachable, 100% EN coverage, zero DeepSeek/heal/armor violations', () => {
    const opts = Object.values(CHECKPOINT_OPTIONS);
    expect(opts.length).toBe(54);
    expect(new Set(opts.map((o) => o.id)).size).toBe(54);
    for (const pid of ANCIENT_PIONEER_ORDER) {
      for (const slot of [1, 2, 3] as const) {
        expect(getCheckpointOptionsForPioneerAndSlot(pid, slot).length).toBe(3);
      }
      // Every pioneer has a mythic-granting option in slot 3
      const slot3 = getCheckpointOptionsForPioneerAndSlot(pid, 3);
      expect(slot3.some((o) => o.picker?.kind === 'mythic_pick' || o.id === 'g3_shusaku_scroll')).toBe(true);
    }
    expect(MYTHIC_CARD_IDS.length).toBe(14);
    const coveredMythics = new Set(Object.values(MYTHIC_CARDS_BY_PIONEER).flat());
    for (const mid of MYTHIC_CARD_IDS) {
      expect(coveredMythics.has(mid)).toBe(true);
    }
    for (const opt of opts) {
      expect(CONTENT_EN.checkpointOptions[opt.id]?.name, `missing EN opt ${opt.id}`).toBeTruthy();
      expect(opt.benefitTemplate).not.toMatch(/深思|白饭|服务器繁忙|立刻恢复|立即恢复/);
      expect(opt.tradeoffText ?? '').not.toMatch(/深思|白饭|服务器繁忙/);
    }
    for (const r of Object.values(RELICS)) {
      expect(r.name).not.toContain('护甲');
      expect(CONTENT_EN.relics[r.id]?.name, `missing EN relic ${r.id}`).toBeTruthy();
      expect(CONTENT_EN.relics[r.id].name.toLowerCase()).not.toContain('armor');
    }
  });

  it('co-op checkpoint filtering excludes the 3 shared-map/rollback options and keeps >=2 options per slot', () => {
    for (const seed of [1, 7, 13, 29, 42, 99, 123, 321, 777, 1337]) {
      const r = enterMapNode(createInitialRun('deepseek', seed), 'f0_c0', { isCoop: true });
      const ids = r.activeCheckpoint!.options.map((o) => o.id);
      expect(ids).not.toContain('g2_map_mcts');
      expect(ids).not.toContain('b3_checkpoint_restore');
      expect(ids).not.toContain('g3_ko_takeback');
    }
    for (const pid of ANCIENT_PIONEER_ORDER) {
      for (const slot of [1, 2, 3] as const) {
        const avail = getCheckpointOptionsForPioneerAndSlot(pid, slot).filter((o) => !o.coopDisabled);
        expect(avail.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('removeRandomCardsPreferringNonBasic removes Tier 1 (!starter || upgraded) before unupgraded starters', () => {
    const base = createInitialRun('deepseek', 55);
    const deck: CardInstance[] = [
      { uid: 's1', defId: 'ds_whale_leap', upgraded: false },
      { uid: 's2', defId: 'ds_deep_dive', upgraded: false },
      { uid: 'u1', defId: 'ds_whale_leap', upgraded: true },
      { uid: 'e1', defId: 'ds_local_deploy', upgraded: false },
    ];
    const next = removeRandomCardsPreferringNonBasic({ ...base, deck }, 2, true);
    expect(next.deck.map((c) => c.uid).sort()).toEqual(['s1', 's2']);
  });

  it('f2_merge_conflict costs Max HP + 60G without deleting cards & t3_incompleteness costs -10 Max HP + locks shop purge + camp prune', () => {
    const baseMerge = makeCpRun('f2_merge_conflict');
    const rMerge = chooseCheckpointOption(baseMerge, 'f2_merge_conflict');
    expect(rMerge.deck.some((c) => c.defId === 'ds_local_deploy' && c.upgraded)).toBe(true);
    expect(rMerge.deck.length).toBe(10 + 1);
    expect(rMerge.maxHp).toBe(baseMerge.maxHp - 6);
    expect(rMerge.gold).toBe(35);

    const baseInc = makeCpRun('t3_incompleteness');
    const rInc = chooseCheckpointOption(baseInc, 't3_incompleteness', {
      selectedMythicIds: ['myth_zero_shot_god'],
    });
    expect(rInc.deck.some((c) => c.defId === 'myth_zero_shot_god')).toBe(true);
    expect(rInc.relics).toContain('virus_purge_ban');
    expect(rInc.maxHp).toBe(baseInc.maxHp - 10);
    expect(rInc.deck.length).toBe(10 + 1);

    const campRun = { ...rInc, phase: 'camp' as const, campDone: false, hp: 50 };
    expect(campPruneCard(campRun, campRun.deck[0].uid)).toBe(campRun);

    const shopRun = {
      ...rInc,
      phase: 'shop' as const,
      gold: 200,
      shop: { cards: [], relics: [], purgePrice: 60, purgeUsed: false },
    };
    expect(purgeShopCard(shopRun, shopRun.deck[0].uid)).toBe(shopRun);
  });

  it('Turing & Attention hooks: recursive axiom, tape order, full attention cap 2, autoregressive leftover, thread lock cap 4, bounded decode', () => {
    let bRec = startBattle({
      seed: 10, rngState: 10, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 20,
      deck: [
        { uid: 'r_c1a', defId: 'ds_whale_leap', upgraded: false }, // cost 1
        { uid: 'r_c1b', defId: 'ds_whale_leap', upgraded: false }, // cost 1
        { uid: 'r_c0a', defId: 'ds_whale_leap', upgraded: false, costDelta: -1 }, // cost 0
        { uid: 'r_c2a', defId: 'ds_whale_leap', upgraded: false, costDelta: 1 }, // cost 2
      ],
      relics: ['cp_recursive_axiom'],
      enemyDefIds: ['overfit_sentinel'],
    });
    // Same cost twice does NOT trigger
    bRec = playCard(bRec, 'r_c1a', bRec.enemies[0].uid).battle;
    bRec = playCard(bRec, 'r_c1b', bRec.enemies[0].uid).battle;
    expect(bRec.players[0].sameCostRefundsThisTurn).toBe(0);
    expect(bRec.players[0].recursiveAxiomCosts).toEqual([1]);
    expect(bRec.players[0].energy).toBe(18);
    // 2nd distinct cost (0) refunds +1 Compute and resets tracker!
    bRec = playCard(bRec, 'r_c0a', bRec.enemies[0].uid).battle;
    expect(bRec.players[0].sameCostRefundsThisTurn).toBe(1);
    expect(bRec.players[0].recursiveAxiomCosts).toEqual([]);
    expect(bRec.players[0].energy).toBe(19);
    // 1 more cost (2) starts the next pair
    bRec = playCard(bRec, 'r_c2a', bRec.enemies[0].uid).battle;
    expect(bRec.players[0].sameCostRefundsThisTurn).toBe(1);
    expect(bRec.players[0].recursiveAxiomCosts).toEqual([2]);
    expect(bRec.players[0].energy).toBe(17);

    // Max 2 triggers per turn
    const recCards = ['u0a', 'u1a', 'u0b', 'u1b', 'u0c', 'u1c'].map((uid) => ({
      uid,
      defId: 'ds_whale_leap',
      upgraded: false,
      costDelta: uid.startsWith('u0') ? -1 : 0,
    }));
    let bRec2 = startBattle({
      seed: 10, rngState: 10, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 30,
      deck: recCards,
      relics: ['cp_recursive_axiom'],
      enemyDefIds: ['overfit_sentinel'],
    });
    bRec2 = {
      ...bRec2,
      enemies: [{ ...bRec2.enemies[0], hp: 999, maxHp: 999, traits: [] }],
      players: [{ ...bRec2.players[0], hand: recCards, drawPile: [], discardPile: [] }],
    };
    for (const uid of ['u0a', 'u1a', 'u0b', 'u1b', 'u0c', 'u1c']) {
      bRec2 = playCard(bRec2, uid, bRec2.enemies[0].uid).battle;
    }
    expect(bRec2.players[0].sameCostRefundsThisTurn).toBe(2); // capped at 2/turn!
    expect(bRec2.players[0].recursiveAxiomCosts).toEqual([0, 1]); // waits for next turn

    // Carries across turns
    let bRecCross = startBattle({
      seed: 10, rngState: 10, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 10,
      deck: [
        { uid: 'x1', defId: 'ds_whale_leap', upgraded: false },
        { uid: 'x0', defId: 'ds_whale_leap', upgraded: false, costDelta: -1 },
      ],
      relics: ['cp_recursive_axiom'],
      enemyDefIds: ['overfit_sentinel'],
    });
    bRecCross = {
      ...bRecCross,
      enemies: [{ ...bRecCross.enemies[0], hp: 999, maxHp: 999, traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
    };
    bRecCross = playCard(bRecCross, 'x1', bRecCross.enemies[0].uid).battle;
    expect(bRecCross.players[0].recursiveAxiomCosts).toEqual([1]);
    bRecCross = endPlayerTurn(bRecCross);
    expect(bRecCross.players[0].recursiveAxiomCosts).toEqual([1]); // preserved into Turn 2
    const eBefore = bRecCross.players[0].energy;
    bRecCross = playCard(bRecCross, 'x0', bRecCross.enemies[0].uid).battle;
    expect(bRecCross.players[0].sameCostRefundsThisTurn).toBe(1);
    expect(bRecCross.players[0].energy).toBe(eBefore + 1);

    // Full attention caps at 2 per turn
    let bAttn = startBattle({
      seed: 11, rngState: 11, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 10,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: ['cp_full_attention'],
      enemyDefIds: ['overfit_sentinel'],
    });
    for (let i = 0; i < 4; i++) {
      bAttn = playCard(bAttn, bAttn.players[0].hand[0].uid, bAttn.enemies[0].uid).battle;
    }
    expect(bAttn.players[0].attentionOnPlayCountThisTurn).toBe(2);

    // Autoregressive decoder reads leftover hand BEFORE discard
    let bAuto = startBattle({
      seed: 12, rngState: 12, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(12).fill('ds_deep_dive')),
      relics: ['cp_autoregressive'],
      enemyDefIds: ['overfit_sentinel'],
    });
    bAuto = { ...bAuto, players: [{ ...bAuto.players[0], hand: [bAuto.players[0].hand[0]] }] };
    bAuto = endPlayerTurn(bAuto);
    expect(bAuto.players[0].prevTurnRemainingHandCount).toBe(1);
    expect(bAuto.players[0].hand.length).toBe(7); // 5 base + 2 bonus

    // Bounded decode: hand limit 6 & ONLY 3rd card costs 0 and doubles (6th does not)
    let bBound = startBattle({
      seed: 13, rngState: 13, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 10,
      deck: makeDeck(Array(10).fill('ds_whale_leap')),
      relics: ['cp_bounded_decode'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(getMaxHandSize(bBound.players[0])).toBe(6);
    bBound = { ...bBound, enemies: [{ ...bBound.enemies[0], hp: 999, maxHp: 999, traits: [] }], players: [{ ...bBound.players[0], hand: makeDeck(Array(6).fill('ds_whale_leap')) }] };
    bBound = playCard(bBound, bBound.players[0].hand[0].uid, bBound.enemies[0].uid).battle; // 1st
    bBound = playCard(bBound, bBound.players[0].hand[0].uid, bBound.enemies[0].uid).battle; // 2nd
    expect(getCardEffectiveCost(bBound.players[0], resolveCard(bBound.players[0].hand[0]))).toBe(0); // 3rd is 0-cost!
    const hpBefore3 = bBound.enemies[0].hp;
    bBound = playCard(bBound, bBound.players[0].hand[0].uid, bBound.enemies[0].uid).battle; // 3rd doubles
    expect(bBound.enemies[0].hp).toBe(hpBefore3 - 12);
    bBound = playCard(bBound, bBound.players[0].hand[0].uid, bBound.enemies[0].uid).battle; // 4th
    bBound = playCard(bBound, bBound.players[0].hand[0].uid, bBound.enemies[0].uid).battle; // 5th
    expect(getCardEffectiveCost(bBound.players[0], resolveCard(bBound.players[0].hand[0]))).toBe(1); // 6th NOT free!

    // Thread lock: exact-0 Finale double & leftover Compute penalty next turn
    let bLock = startBattle({
      seed: 14, rngState: 14, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 2,
      deck: makeDeck(Array(6).fill('ds_whale_leap')),
      relics: ['cp_thread_lock'],
      enemyDefIds: ['overfit_sentinel'],
    });
    const hp0Lock = bLock.enemies[0].hp;
    bLock = playCard(bLock, bLock.players[0].hand[0].uid, bLock.enemies[0].uid).battle; // 2 -> 1
    expect(bLock.enemies[0].hp).toBe(hp0Lock - 6);
    bLock = playCard(bLock, bLock.players[0].hand[0].uid, bLock.enemies[0].uid).battle; // 1 -> 0 Finale x2!
    expect(bLock.enemies[0].hp).toBe(hp0Lock - 18);
    expect(bLock.players[0].threadLockDoubledThisTurn).toBe(true);
    bLock = endPlayerTurn(bLock);
    expect(bLock.players[0].energy).toBe(2); // no unspent penalty

    // Momentum Optimizer: 3rd card/turn -1 cost AND draws 1 card; 4th card NOT discounted
    let bMom = startBattle({
      seed: 15, rngState: 15, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 5,
      deck: makeDeck(Array(8).fill('ds_whale_leap')),
      relics: ['cp_momentum'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(getCardEffectiveCost(bMom.players[0], resolveCard(bMom.players[0].hand[0]))).toBe(1);
    bMom = playCard(bMom, bMom.players[0].hand[0].uid, bMom.enemies[0].uid).battle; // 1st: cost 1
    expect(getCardEffectiveCost(bMom.players[0], resolveCard(bMom.players[0].hand[0]))).toBe(1);
    bMom = playCard(bMom, bMom.players[0].hand[0].uid, bMom.enemies[0].uid).battle; // 2nd: cost 1
    expect(getCardEffectiveCost(bMom.players[0], resolveCard(bMom.players[0].hand[0]))).toBe(0); // 3rd: -1 cost!
    const handBefore3rd = bMom.players[0].hand.length;
    bMom = playCard(bMom, bMom.players[0].hand[0].uid, bMom.enemies[0].uid).battle; // 3rd played -> draws 1!
    expect(bMom.players[0].hand.length).toBe(handBefore3rd); // -1 played +1 drawn
    expect(getCardEffectiveCost(bMom.players[0], resolveCard(bMom.players[0].hand[0]))).toBe(1); // 4th: NOT discounted!

    // Streaming Cache (C5): Turn 1 spawns blank live mirror that updates to played card & auto-archives at end of turn
    let bStr = startBattle({
      seed: 16, rngState: 16, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_deep_dive', 'ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap']),
      relics: ['cp_streaming_cache'],
      enemyDefIds: ['overfit_sentinel'],
    });
    bStr = { ...bStr, enemies: [{ ...bStr.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    const initMirror = bStr.players[0].hand.find((c) => c.isLiveMirror)!;
    expect(initMirror.defId).toBe('cp_live_mirror_blank');
    bStr = playCard(bStr, bStr.players[0].hand.find((c) => c.defId === 'ds_whale_leap')!.uid, bStr.enemies[0].uid).battle;
    const syncedMirror = bStr.players[0].hand.find((c) => c.isLiveMirror)!;
    expect(syncedMirror.defId).toBe('ds_whale_leap');
    bStr = endPlayerTurn(bStr);
    expect(bStr.players[0].exhaustPile.some((c) => c.isLiveMirror)).toBe(true);
    const t2Mirror = bStr.players[0].hand.find((c) => c.isLiveMirror)!;
    expect(t2Mirror.defId).toBe('ds_whale_leap');

    // Thick Shape: Turn 1 starts with +6 Armor & retains up to 8 Armor at end of every turn
    let bThick = startBattle({
      seed: 17, rngState: 17, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 4,
      deck: makeDeck(Array(6).fill('ds_deep_dive')),
      relics: ['cp_thick_shape'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(bThick.players[0].block).toBe(6);
    bThick = { ...bThick, enemies: [{ ...bThick.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    bThick = playCard(bThick, bThick.players[0].hand[0].uid).battle; // 6 + 5 = 11 Armor
    expect(bThick.players[0].block).toBe(11);
    bThick = endPlayerTurn(bThick);
    expect(bThick.players[0].block).toBe(8); // retains up to 8 Armor

    // Spirit Stone: chosen non-Mythic card gets upgraded: true & affix_mirror (no longer affix_double)
    const rStoneBase = makeCpRun('g1_spirit_stone');
    const rStone = chooseCheckpointOption(rStoneBase, 'g1_spirit_stone');
    expect(rStone.deck[0].upgraded).toBe(true);
    expect(rStone.deck[0].affixes).toContain('affix_mirror');
    expect(rStone.deck[0].affixes).not.toContain('affix_double');
    // Skips mythic cards when selecting fallback
    const rStoneWithMythic = chooseCheckpointOption(
      {
        ...rStoneBase,
        deck: [
          { uid: 'my_1', defId: 'myth_turing_pass', upgraded: false },
          { uid: 'st_1', defId: 'ds_whale_leap', upgraded: false },
        ],
      },
      'g1_spirit_stone',
      { selectedCardUids: ['my_1'] }
    );
    expect(rStoneWithMythic.deck.find((c) => c.uid === 'my_1')?.affixes ?? []).not.toContain('affix_mirror');
    expect(rStoneWithMythic.deck.find((c) => c.uid === 'st_1')?.affixes).toContain('affix_mirror');
  });

  it('Backprop, AlphaGo & Scaling hooks: overflow nuke multi-draw mill, handicap steal-before-hit & T1 lock, tenuki, ko takeback, fp4 blood, emergence 12th, titan 8 kills, retry snapshot', () => {
    // Overflow nuke mills & deals 6 AoE per extra draw
    let bOver = startBattle({
      seed: 20, rngState: 20, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(15).fill('ds_whale_leap')),
      relics: ['cp_overflow_nuke'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(getMaxHandSize(bOver.players[0])).toBe(6);
    const eHp0 = bOver.enemies[0].hp;
    const discard0 = bOver.players[0].discardPile.length;
    bOver = {
      ...bOver,
      players: [{ ...bOver.players[0], energy: 3, hand: [...bOver.players[0].hand, { uid: 'x_draw', defId: 'ds_token_stream', upgraded: false }] }],
    };
    bOver = playCard(bOver, 'x_draw', bOver.enemies[0].uid).battle;
    expect(bOver.enemies[0].hp).toBeLessThan(eHp0);
    expect(bOver.players[0].discardPile.length).toBeGreaterThanOrEqual(discard0);

    // Handicap T1 attack lock & steal-before-hit on Turn 2
    let bHand = startBattle({
      seed: 21, rngState: 21, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(8).fill('ds_whale_leap')),
      relics: ['cp_handicap'],
      enemyDefIds: ['crawler_drone'],
    });
    expect(canPlayCard(bHand, bHand.players[0].hand[0].uid)).toBe(false);
    bHand = endPlayerTurn(bHand);
    const atk = bHand.players[0].hand.find((c) => resolveCard(c).kind === 'attack')!;
    const blockBefore = bHand.enemies[0].block;
    bHand = playCard(bHand, atk.uid, bHand.enemies[0].uid).battle;
    expect(bHand.players[0].block).toBe(blockBefore > 0 ? Math.min(6, blockBefore) : 4);

    // Tenuki (0 cards played guard!) & Ko Takeback (+1 Compute on undo!)
    let bTen = startBattle({
      seed: 22, rngState: 22, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(10).fill('ds_deep_dive')),
      relics: ['cp_tenuki', 'cp_ko_takeback'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(canTriggerTenuki(bTen)).toBe(true);
    const playedOnce = playCard(bTen, bTen.players[0].hand[0].uid).battle;
    expect(playedOnce.players[0].energy).toBe(2);
    expect(canTriggerTenuki(playedOnce)).toBe(false);
    expect(triggerTenuki(playedOnce)).toBe(playedOnce); // blocked after playing a card!
    const undone = triggerKoTakeback(playedOnce);
    expect(undone.players[0].energy).toBe(4); // 3 base + 1 Undo bonus!
    expect(undone.players[0].koTakebackUsed).toBe(true);
    expect(canTriggerTenuki(undone)).toBe(true);
    const afterTen = triggerTenuki(undone);
    expect(afterTen.players[0].energy).toBe(5);
    expect(afterTen.players[0].nextCardDouble).toBe(1);

    // INT4 Blood Quant compresses base>=2 to 1 & Emergence Phase triggers on 12th battle card
    let bScale = startBattle({
      seed: 23, rngState: 23, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_local_deploy', 'ds_whale_leap', 'ds_deep_dive']),
      relics: ['cp_fp4_blood', 'cp_emergence_phase'],
      enemyDefIds: ['overfit_sentinel'],
    });
    const heavy = bScale.players[0].hand.find((c) => c.defId === 'ds_local_deploy')!;
    expect(getCardEffectiveCost(bScale.players[0], resolveCard(heavy))).toBe(1);
    bScale = { ...bScale, players: [{ ...bScale.players[0], battleCardsPlayed: 11, hand: [{ uid: 'em1', defId: 'ds_cheap_api', upgraded: false }] }] };
    const emHp0 = bScale.enemies[0].hp;
    bScale = playCard(bScale, 'em1', bScale.enemies[0].uid).battle;
    expect(bScale.players[0].emergenceTriggeredThisTurn).toBe(true);
    expect(bScale.enemies[0].hp).toBeLessThanOrEqual(emHp0 - 35);

    // Retry snapshot consumes contract on defeat and applies -6 Max HP on retry victory
    let rRetry = chooseCheckpointOption(makeCpRun('b3_checkpoint_restore'), 'b3_checkpoint_restore');
    const b1 = rRetry.map.find((n) => n.floor === 1)!;
    rRetry = enterMapNode(
      {
        ...rRetry,
        currentNodeId: 'f0_c0',
        map: rRetry.map.map((n) => (n.id === 'f0_c0' ? { ...n, nextIds: [b1.id] } : n)),
      },
      b1.id
    );
    expect(rRetry.retrySnapshot).toBeDefined();
    const defeated = { ...rRetry, battle: { ...rRetry.battle!, status: 'defeat' as const } };
    const retried = finalizeBattleIfEnded(defeated);
    expect(retried.phase).toBe('battle');
    expect(retried.exhaustedRelics).toContain('cp_checkpoint_restore');
    expect(retried.runCounters?.retryActive).toBe(1);
    const wonRetry = finalizeBattleIfEnded({ ...retried, battle: { ...retried.battle!, status: 'victory' as const } });
    expect(wonRetry.maxHp).toBe(rRetry.maxHp - 6);

    // Map MCTS grants +40G without forcing an instant reroll; manual reroll consumes charge & keeps stress affix
    const baseMap = makeCpRun('g2_map_mcts');
    let rMap = chooseCheckpointOption(baseMap, 'g2_map_mcts');
    expect(rMap.runCounters?.mapMctsStacks ?? 0).toBe(0);
    expect(rMap.gold).toBe(baseMap.gold + 40);
    expect(rMap.relicCharges.cp_map_mcts).toBe(2);
    rMap = { ...rMap, phase: 'map', stressLevel: 10 };
    rMap = rerollActMap(rMap);
    expect(rMap.runCounters?.mapMctsStacks).toBe(1);
    expect(rMap.relicCharges.cp_map_mcts).toBe(1);
    expect(rMap.map.some((n) => n.type === 'elite' && Boolean(n.stressAffixId))).toBe(true);

    // Balance regression: enemy-turn Error Backprop & Loss Inversion carry cleanly into next player turn
    let bErr = startBattle({
      seed: 201, rngState: 201, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(10).fill('ds_deep_dive')),
      relics: ['cp_error_backprop', 'cp_loss_inversion'],
      enemyDefIds: ['overfit_sentinel'],
    });
    // Battle-start HP tax leaves 71/76 (>70% = 53)
    expect(bErr.players[0].hp).toBe(71);
    bErr = {
      ...bErr,
      enemies: [{ ...bErr.enemies[0], traits: [], currentIntent: { type: 'attack', value: 20, label: 'Hit' } }],
    };
    bErr = endPlayerTurn(bErr);
    expect(bErr.players[0].hp).toBe(51); // <= 70% triggers Loss Inversion during enemy turn!
    expect(bErr.players[0].energy).toBe(5); // 3 base + 2 from Error Backprop (20 HP lost -> 2 triggers)!
    expect(bErr.players[0].hand.length).toBe(7); // 5 base + 2 bonus draw!
    expect(bErr.players[0].allCardsZeroThisTurn).toBe(true); // carried into player's next turn!
    expect(bErr.enemies[0].elements?.cryo).toBe(2);

    // Balance regression: +1 maxEnergy relics ALWAYS carry downsides (cp_overparam, cp_titan_go) & a3_streaming_cache has cost
    const rStr = chooseCheckpointOption(makeCpRun('a3_streaming_cache'), 'a3_streaming_cache');
    expect(rStr.maxHp).toBe(68);
    expect(rStr.relics).toContain('virus_t1_lag');

    const rOver = chooseCheckpointOption(makeCpRun('s2_overparam'), 's2_overparam');
    expect(rOver.maxHp).toBe(66);
    const bOverP = startBattle({
      seed: 202, rngState: 202, nodeType: 'battle', characterId: 'deepseek',
      hp: 66, maxHp: 66, baseEnergy: 3,
      deck: makeDeck(Array(10).fill('ds_deep_dive')),
      relics: ['cp_overparam'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(bOverP.players[0].maxEnergy).toBe(4); // +1 max Compute (not +2)
    expect(bOverP.players[0].hand.length).toBe(4); // T1 draw -1 permanent downside

    // Dragon Slayer: Act-scaled target (Act 3 -> 4), keeps +6 enemy start Armor permanently after unlock
    const baseTitan = { ...makeCpRun('g3_titan_go'), act: 3 as const };
    const rTitan = chooseCheckpointOption(baseTitan, 'g3_titan_go');
    expect(rTitan.runCounters?.titanTargetKills).toBe(4);
    const bTitanUnlocked = startBattle({
      seed: 203, rngState: 203, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(10).fill('ds_deep_dive')),
      relics: ['cp_titan_go'],
      runCounters: { titanKills: 4, titanTargetKills: 4 },
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(bTitanUnlocked.players[0].maxEnergy).toBe(4); // +1 max Compute unlocked
    expect(bTitanUnlocked.players[0].hand.length).toBe(5); // T1 draw penalty lifted
    expect(bTitanUnlocked.enemies[0].block).toBe(6); // +6 enemy start Armor stays permanent!

    // Biphasic LR: odd +1E/+25% atk, even -1E & retain Armor only (does NOT retain hand)
    let bBi = startBattle({
      seed: 204, rngState: 204, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(12).fill('ds_deep_dive')),
      relics: ['cp_biphasic_lr'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(bBi.players[0].energy).toBe(4); // odd T1: +1
    bBi = { ...bBi, enemies: [{ ...bBi.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    bBi = endPlayerTurn(bBi); // enter even T2
    expect(bBi.players[0].energy).toBe(2); // even T2: -1
    bBi = { ...bBi, enemies: [{ ...bBi.enemies[0], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    bBi = playCard(bBi, bBi.players[0].hand[0].uid).battle; // +5 Armor
    bBi = endPlayerTurn(bBi); // enter odd T3
    expect(bBi.players[0].block).toBe(5); // even turn retained Armor
    expect(bBi.players[0].hand.length).toBe(5); // even turn did NOT retain extra hand!
    expect(bBi.players[0].energy).toBe(4); // odd T3: +1

    // INT4 Blood Quant costs 3 HP per original >=2 cost card
    let bFp4 = startBattle({
      seed: 205, rngState: 205, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_local_deploy']),
      relics: ['cp_fp4_blood'],
      enemyDefIds: ['overfit_sentinel'],
    });
    bFp4 = playCard(bFp4, bFp4.players[0].hand[0].uid).battle;
    expect(bFp4.players[0].hp).toBe(73);

    // Zero-Shot Overfit grants Refined+ discounted mythic; Overfit Shackle only penalizes Turns 1 & 2
    const rOv = chooseCheckpointOption(makeCpRun('b3_overfit_zero'), 'b3_overfit_zero', {
      selectedMythicIds: ['myth_gradient_explosion'],
    });
    expect(rOv.deck.some((c) => c.defId === 'myth_gradient_explosion' && c.upgraded && c.costDelta === -1)).toBe(true);
    let bSh = startBattle({
      seed: 206, rngState: 206, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(16).fill('ds_deep_dive')),
      relics: ['virus_overfit_shackle'],
      enemyDefIds: ['overfit_sentinel'],
    });
    bSh = { ...bSh, enemies: [{ ...bSh.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    expect(bSh.players[0].hand.length).toBe(4); // T1: -1
    bSh = endPlayerTurn(bSh);
    expect(bSh.players[0].hand.length).toBe(4); // T2: -1
    bSh = endPlayerTurn(bSh);
    expect(bSh.players[0].hand.length).toBe(5); // T3: normal 5 draw!

    // Retry Snapshot grants +1 T1 Guardrail & cuts gold by 15% (not 35%)
    const bRetryP = startBattle({
      seed: 207, rngState: 207, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(6).fill('ds_deep_dive')),
      relics: ['cp_checkpoint_restore'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(bRetryP.players[0].negateHits).toBe(1);

    // Elite +6% per manual MCTS map reroll
    const bEliteMcts = startBattle({
      seed: 208, rngState: 208, nodeType: 'elite', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(Array(6).fill('ds_deep_dive')),
      relics: ['cp_map_mcts'],
      runCounters: { mapMctsStacks: 1 },
      enemyDefIds: ['redteam_arbiter'],
    });
    expect(bEliteMcts.enemies[0].maxHp).toBe(Math.round(96 * 1.06));

    // Compute Tithe forbids skip & gives free reroll
    let rTithe = chooseCheckpointOption(makeCpRun('f3_compute_tithe'), 'f3_compute_tithe');
    const rewardRun = {
      ...rTithe,
      phase: 'reward' as const,
      gold: 0,
      reward: { gold: 40, goldClaimed: false, cardChoices: ['ds_token_stream'], cardClaimed: false, relicClaimed: true, rerollUsed: false, rerollsRemaining: 2 },
    };
    expect(skipRewardCards(rewardRun)).toBe(rewardRun);
    expect(rerollRewardCards(rewardRun).reward?.rerollsRemaining).toBe(1);
    expect(CARDS.myth_fork_universe.rarity).toBe('mythic');
  });

  it('loadRun migrates unresolved pre-v2.1 checkpoint option IDs & Section 8.2 event copy marks randomness clearly', () => {
    const base = enterMapNode(createInitialRun('deepseek', 333), 'f0_c0');
    const legacy = {
      ...base,
      activeCheckpoint: {
        pioneerId: 'turing_spark' as const,
        options: [
          { id: 't1_tape_prune', slot: 1 as const },
          { id: 't2_cold_start_1hp', slot: 2 as const },
          { id: 't3_turing_mythic', slot: 3 as const },
        ],
      },
    };
    saveRun(legacy);
    const loaded = loadRun()!;
    expect(loaded.activeCheckpoint!.pioneerId).toBe('turing_spark');
    for (const opt of loaded.activeCheckpoint!.options) {
      expect(CHECKPOINT_OPTIONS[opt.id]).toBeDefined();
    }

    // Section 8.2 event copy audit checks (ZH & EN)
    const kpi = EVENTS.find((e) => e.id === 'frontier_kpi_mandate')!.choices.find((c) => c.id === 'kpi_distill_prune')!;
    expect(kpi.detail).toContain('随机');
    expect(CONTENT_EN.events.frontier_kpi_mandate.choices.kpi_distill_prune.detail).toMatch(/randomly/i);
    const sac = EVENTS.find((e) => e.id === 'weight_sacrifice_altar')!.choices.find((c) => c.id === 'paperclip_surge')!;
    expect(sac.detail).toContain('随机');
    expect(CONTENT_EN.events.weight_sacrifice_altar.choices.paperclip_surge.detail).toMatch(/random/i);
    const pawn = EVENTS.find((e) => e.id === 'black_market_collector')!.choices.find((c) => c.id === 'pawn_relic')!;
    expect(pawn.detail).toContain('随机');
    expect(CONTENT_EN.events.black_market_collector.choices.pawn_relic.detail).toMatch(/randomly/i);
    const mythicPawn = EVENTS.find((e) => e.id === 'blue_option_pawnshop')!.choices.find((c) => c.id === 'pawn_two_for_mythic')!;
    expect(mythicPawn.detail).toContain('随机');
    expect(CONTENT_EN.events.blue_option_pawnshop.choices.pawn_two_for_mythic.detail).toMatch(/randomly/i);
  });

  it('copy hygiene: no spec/dev jargon or stray EN Block terminology in checkpoints, relics, or events', () => {
    const zhBanned = /充能契约|胜利扣次|选牌页：|原始基础费|四象元素|蓝字检定|休整校准|抽 1 张入库|blind test|humming/;
    const enBanned = /Card Select:|4-win pact|5-win pact|1-time pact|consumes 1 charge|\+\d+\s+Block\b|steal up to \d+ Block|100% Block|\+35% Block|ignores Block|Blue Check:/i;

    for (const opt of Object.values(CHECKPOINT_OPTIONS)) {
      const zhText = `${opt.name} ${opt.benefitTemplate} ${opt.tradeoffText ?? ''} ${opt.outcomeTemplate}`;
      expect(zhText, `ZH checkpoint jargon in ${opt.id}`).not.toMatch(zhBanned);
      const en = CONTENT_EN.checkpointOptions[opt.id];
      const enText = `${en.name} ${en.benefitTemplate} ${en.tradeoffText ?? ''} ${en.outcomeTemplate}`;
      expect(enText, `EN checkpoint jargon in ${opt.id}`).not.toMatch(enBanned);
    }

    for (const r of Object.values(RELICS)) {
      expect(`${r.name} ${r.description}`, `ZH relic jargon in ${r.id}`).not.toMatch(zhBanned);
      const en = CONTENT_EN.relics[r.id];
      expect(`${en.name} ${en.description}`, `EN relic jargon in ${r.id}`).not.toMatch(enBanned);
    }

    for (const ev of EVENTS) {
      for (const c of ev.choices) {
        const zhText = `${c.label} ${c.detail} ${c.outcomeText} ${c.badgeTag ?? ''}`;
        expect(zhText, `ZH event jargon in ${ev.id}.${c.id}`).not.toMatch(zhBanned);
        const en = CONTENT_EN.events[ev.id]?.choices[c.id];
        if (en) {
          const enText = `${en.label} ${en.detail} ${en.outcomeText} ${en.badgeTag ?? ''}`;
          expect(enText, `EN event jargon in ${ev.id}.${c.id}`).not.toMatch(enBanned);
        }
      }
      for (const st of Object.values(ev.stages ?? {})) {
        for (const c of st.choices) {
          const zhText = `${c.label} ${c.detail} ${c.outcomeText} ${c.badgeTag ?? ''}`;
          expect(zhText, `ZH event stage jargon in ${ev.id}.${st.id}.${c.id}`).not.toMatch(zhBanned);
        }
      }
    }
  });
});

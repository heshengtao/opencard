import { describe, expect, it } from 'vitest';
import {
  canPlayCard,
  endPlayerTurn,
  getCardEffectiveCost,
  getMaxHandSize,
  playCard,
  resolvePendingHandChoice,
  startBattle,
} from '../battle';
import { CHECKPOINT_OPTIONS } from '../data/checkpoints';
import { resolveCard } from '../data/cards';
import {
  buyShopCard,
  buyShopRelic,
  chooseCheckpointOption,
  chooseEventOption,
  createActiveEventForRun,
  createInitialRun,
  enterMapNode,
  finalizeBattleIfEnded,
  getShopItemPrice,
  isShopNextItemFree,
  resolvePendingRelicDeckPicker,
} from '../run';
import type { CardInstance, RunState } from '../types';

function makeDeck(ids: string[]): CardInstance[] {
  return ids.map((defId, i) => ({ uid: `u_${i}`, defId, upgraded: false }));
}

function makeCpRun(optionId: string, seed = 2026): RunState {
  const def = CHECKPOINT_OPTIONS[optionId];
  const base = enterMapNode(createInitialRun('deepseek', seed), 'f0_c0');
  return {
    ...base,
    activeCheckpoint: {
      ...base.activeCheckpoint!,
      pioneerId: def.pioneerId,
      options: [{ id: optionId, slot: def.slot }],
    },
  };
}

describe('User-specified P1-P16 & C1-C10 redesign suite', () => {
  it('P1 kv_cache copies last card played last turn as Archive copy on next turn start', () => {
    let b = startBattle({
      seed: 101,
      rngState: 101,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive']),
      relics: ['kv_cache'],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    const atk = b.players[0].hand.find((c) => c.defId === 'ds_whale_leap')!;
    b = playCard(b, atk.uid, b.enemies[0].uid).battle;
    b = endPlayerTurn(b);
    const copy = b.players[0].hand.find((c) => c.defId === 'ds_whale_leap' && c.tempExhaust);
    expect(copy).toBeDefined();
    b = playCard(b, copy!.uid, b.enemies[0].uid).battle;
    expect(b.players[0].exhaustPile.some((c) => c.uid === copy!.uid)).toBe(true);
  });

  it('P2 sandbox_fuse removes itself and heals 50% Max HP after >10 single-hit HP loss', () => {
    let b = startBattle({
      seed: 102,
      rngState: 102,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 30,
      maxHp: 80,
      baseEnergy: 3,
      deck: makeDeck(['ds_deep_dive']),
      relics: ['sandbox_fuse'],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], traits: [], currentIntent: { type: 'attack', value: 15, label: 'hit' } }] };
    b = endPlayerTurn(b);
    expect(b.players[0].relics).not.toContain('sandbox_fuse');
    expect(b.players[0].removedRelicsBattle).toContain('sandbox_fuse');
    expect(b.players[0].hp).toBe(55); // 30 - 15 + 40
    const run = finalizeBattleIfEnded({
      ...createInitialRun('deepseek', 102),
      relics: ['sandbox_fuse'],
      battle: { ...b, status: 'victory' },
    });
    expect(run.relics).not.toContain('sandbox_fuse');
  });

  it('P3 batch_bus doubles 1st repeat card name played each turn', () => {
    let b = startBattle({
      seed: 103,
      rngState: 103,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 4,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: ['batch_bus'],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], traits: [], block: 0 }] };
    const hp0 = b.enemies[0].hp;
    b = playCard(b, b.players[0].hand[0].uid, b.enemies[0].uid).battle; // 6
    b = playCard(b, b.players[0].hand[0].uid, b.enemies[0].uid).battle; // 12 (x2!)
    b = playCard(b, b.players[0].hand[0].uid, b.enemies[0].uid).battle; // 6 (only once per turn)
    expect(b.enemies[0].hp).toBe(hp0 - 24);
  });

  it('P4 cooldown_fan grants +15G & +2 Max HP only on flawless win', () => {
    const base = { ...createInitialRun('deepseek', 104), relics: ['cooldown_fan'], gold: 0, hp: 50, maxHp: 76 };
    const flawlessB = {
      ...startBattle({
        seed: 104, rngState: 104, nodeType: 'battle', characterId: 'deepseek',
        hp: 50, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']),
        relics: ['cooldown_fan'], enemyDefIds: ['overfit_sentinel'],
      }),
      status: 'victory' as const,
    };
    const w1 = finalizeBattleIfEnded({ ...base, battle: flawlessB });
    expect(w1.gold).toBe(15);
    expect(w1.maxHp).toBe(78);

    const hitB = { ...flawlessB, players: [{ ...flawlessB.players[0], totalHpLostBattle: 3 }] };
    const w2 = finalizeBattleIfEnded({ ...base, battle: hitB });
    expect(w2.gold).toBe(0);
    expect(w2.maxHp).toBe(76);
    expect(w2.hp).toBe(50);
  });

  it('P5 warmup_script makes 1st card of battle cost 0', () => {
    let b = startBattle({
      seed: 105, rngState: 105, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_local_deploy', 'ds_local_deploy']),
      relics: ['warmup_script'], enemyDefIds: ['overfit_sentinel'],
    });
    expect(getCardEffectiveCost(b.players[0], resolveCard(b.players[0].hand[0]))).toBe(0);
    b = playCard(b, b.players[0].hand[0].uid, b.enemies[0].uid).battle;
    expect(b.players[0].energy).toBe(3);
    expect(getCardEffectiveCost(b.players[0], resolveCard(b.players[0].hand[0]))).toBe(3);
  });

  it('P6 context_bookmark opens innate picker & P12 weight_duplicator clones entire deck on pickup', () => {
    const run = {
      ...createInitialRun('deepseek', 106),
      phase: 'shop' as const,
      gold: 500,
      shop: {
        cards: [],
        relics: [
          { id: 'r_pin', relicId: 'context_bookmark', price: 100, sold: false },
          { id: 'r_dup', relicId: 'weight_duplicator', price: 100, sold: false },
        ],
        purgePrice: 60,
        purgeUsed: false,
        purchasesThisVisit: 0,
      },
    };
    const afterPin = buyShopRelic(run, 'r_pin');
    expect(afterPin.pendingRelicDeckPicker).toEqual({ relicId: 'context_bookmark', kind: 'grant_innate' });
    const targetUid = afterPin.deck[0].uid;
    const pinned = resolvePendingRelicDeckPicker(afterPin, targetUid);
    expect(pinned.pendingRelicDeckPicker).toBeNull();
    expect(pinned.deck.find((c) => c.uid === targetUid)?.forceInnate).toBe(true);

    const beforeLen = pinned.deck.length;
    const duped = buyShopRelic(pinned, 'r_dup');
    expect(duped.deck.length).toBe(beforeLen * 2);
  });

  it('P7 archive_capacitor draws even-turn opening hands from discard while in-turn draws stay on the draw pile & P8 reflect_mirror deals 3 dmg on status inject', () => {
    const base = startBattle({
      seed: 107, rngState: 107, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck([
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
        'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive',
      ]),
      relics: ['archive_capacitor', 'reflect_mirror'],
      enemyDefIds: ['overfit_sentinel'],
    });
    // Turn 1 (odd) opens from the draw pile as usual.
    expect(base.turn).toBe(1);
    expect(base.players[0].hand.every((c) => c.uid.startsWith('u_'))).toBe(true);

    // Turn 2 (even): the entire opening hand comes from the discard pile, top card first.
    let turn2: typeof base = {
      ...base,
      enemies: [{ ...base.enemies[0], block: 0, traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
      players: [{
        ...base.players[0],
        hand: [],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
        discardPile: [
          { uid: 'disc_1', defId: 'ds_deep_dive', upgraded: false },
          { uid: 'disc_2', defId: 'ds_deep_dive', upgraded: false },
          { uid: 'disc_3', defId: 'ds_deep_dive', upgraded: false },
          { uid: 'disc_4', defId: 'ds_deep_dive', upgraded: false },
          { uid: 'disc_5', defId: 'ds_deep_dive', upgraded: false },
        ],
      }],
    };
    turn2 = endPlayerTurn(turn2);
    expect(turn2.turn).toBe(2);
    expect(turn2.players[0].hand.map((c) => c.uid)).toEqual(['disc_5', 'disc_4', 'disc_3', 'disc_2', 'disc_1']);
    expect(turn2.players[0].drawPile.length).toBe(5);

    // In-turn draws on an even turn still come from the draw pile.
    const topDrawUid = turn2.players[0].drawPile[0].uid;
    let midTurn2: typeof base = {
      ...turn2,
      players: [{
        ...turn2.players[0],
        hand: [{ uid: 'refill_b', defId: 'ds_rice_refill', upgraded: false }],
        discardPile: [{ uid: 'disc_turn2', defId: 'ds_deep_dive', upgraded: false }],
      }],
    };
    midTurn2 = playCard(midTurn2, 'refill_b').battle;
    expect(midTurn2.players[0].hand.some((c) => c.uid === topDrawUid)).toBe(true);
    expect(midTurn2.players[0].hand.some((c) => c.uid === 'disc_turn2')).toBe(false);
    expect(midTurn2.players[0].discardPile.some((c) => c.uid === 'disc_turn2')).toBe(true);

    // Turn 3 (odd) opens from the draw pile again, leaving the discard pile untouched.
    let turn3: typeof base = {
      ...turn2,
      enemies: [{ ...turn2.enemies[0], block: 0, traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
      players: [{
        ...turn2.players[0],
        hand: [],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
        discardPile: [{ uid: 'disc_odd', defId: 'ds_deep_dive', upgraded: false }],
      }],
    };
    turn3 = endPlayerTurn(turn3);
    expect(turn3.turn).toBe(3);
    expect(turn3.players[0].hand[0]?.uid).toBe('u_0');
    expect(turn3.players[0].hand.some((c) => c.uid === 'disc_odd')).toBe(false);
    expect(turn3.players[0].discardPile.some((c) => c.uid === 'disc_odd')).toBe(true);

    // Turn 4 (even) with a short discard pile: draw what's available there, then fall back to the draw pile.
    let turn4: typeof base = {
      ...turn3,
      enemies: [{ ...turn3.enemies[0], block: 0, traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
      players: [{
        ...turn3.players[0],
        hand: [],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
        discardPile: [
          { uid: 'disc_a', defId: 'ds_deep_dive', upgraded: false },
          { uid: 'disc_b', defId: 'ds_deep_dive', upgraded: false },
        ],
      }],
    };
    turn4 = endPlayerTurn(turn4);
    expect(turn4.turn).toBe(4);
    expect(turn4.players[0].hand.map((c) => c.uid)).toEqual(['disc_b', 'disc_a', 'u_0', 'u_1', 'u_2']);

    // P8 reflect_mirror deals 3 damage when a status card is injected.
    let mirror = startBattle({
      seed: 107, rngState: 107, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
      relics: ['archive_capacitor', 'reflect_mirror'],
      enemyDefIds: ['overfit_sentinel'],
    });
    mirror = {
      ...mirror,
      enemies: [{ ...mirror.enemies[0], block: 0, traits: [], currentIntent: { type: 'inject_status', value: 0, statusCardId: 'hallucination_noise', targetPile: 'discard', label: 'inject' } }],
    };
    const hp0 = mirror.enemies[0].hp;
    mirror = endPlayerTurn(mirror);
    expect(mirror.enemies[0].hp).toBe(hp0 - 3);
  });

  it('P9 checkpoint_anchor replaces Turn 2 opening hand with temp Archive copies of Turn 1 hand', () => {
    let b = startBattle({
      seed: 109, rngState: 109, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap', 'ds_local_deploy', 'ds_local_deploy', 'ds_local_deploy']),
      relics: ['checkpoint_anchor'],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    const t1Ids = b.players[0].hand.map((c) => c.defId);
    b = endPlayerTurn(b);
    expect(b.players[0].hand.map((c) => c.defId)).toEqual(t1Ids);
    expect(b.players[0].hand.every((c) => c.tempExhaust)).toBe(true);
  });

  it('P10 backup_battery prevents lethal, removes itself, and restores 25% Max HP', () => {
    let b = startBattle({
      seed: 110, rngState: 110, nodeType: 'battle', characterId: 'deepseek',
      hp: 5, maxHp: 80, baseEnergy: 3, deck: makeDeck(['ds_deep_dive']),
      relics: ['backup_battery'], enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], traits: [], currentIntent: { type: 'attack', value: 30, label: 'kill' } }] };
    b = endPlayerTurn(b);
    expect(b.status).toBe('ongoing');
    expect(b.players[0].hp).toBe(20);
    expect(b.players[0].relics).not.toContain('backup_battery');
    expect(b.players[0].removedRelicsBattle).toContain('backup_battery');
  });

  it('P11 vip_api_key makes every 3rd shop item per visit free', () => {
    let run: RunState = {
      ...createInitialRun('deepseek', 111),
      phase: 'shop',
      gold: 200,
      relics: ['vip_api_key'],
      shop: {
        cards: [
          { id: 'c1', defId: 'ds_whale_leap', price: 50, sold: false },
          { id: 'c2', defId: 'ds_deep_dive', price: 50, sold: false },
          { id: 'c3', defId: 'ds_whale_leap', price: 150, sold: false },
        ],
        relics: [],
        purgePrice: 60,
        purgeUsed: false,
        purchasesThisVisit: 0,
      },
    };
    run = buyShopCard(run, 'c1');
    run = buyShopCard(run, 'c2');
    expect(run.gold).toBe(100);
    expect(isShopNextItemFree(run)).toBe(true);
    expect(getShopItemPrice(run, 150)).toBe(0);
    run = buyShopCard(run, 'c3');
    expect(run.gold).toBe(100);
  });

  it('P13 quant_core (cap 4, +1E), P14 overclock_bus (+2 elem on HP dmg), P15 truncated_sampler (cap 40), P16 async_context_box (+1E & ~50% random temp draw)', () => {
    const b13 = startBattle({
      seed: 113, rngState: 113, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(Array(10).fill('ds_whale_leap')),
      relics: ['quant_core'], enemyDefIds: ['overfit_sentinel'],
    });
    expect(getMaxHandSize(b13.players[0])).toBe(4);
    expect(b13.players[0].maxEnergy).toBe(4);
    expect(b13.players[0].hand.length).toBe(4);

    let b14 = startBattle({
      seed: 114, rngState: 114, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']),
      relics: ['overclock_bus'], enemyDefIds: ['overfit_sentinel'],
    });
    b14 = { ...b14, enemies: [{ ...b14.enemies[0], block: 0 }] };
    b14 = playCard(b14, b14.players[0].hand[0].uid, b14.enemies[0].uid).battle;
    expect(Object.values(b14.enemies[0].elements ?? {}).reduce((a, v) => a + (v ?? 0), 0)).toBe(2);

    const b15 = startBattle({
      seed: 115, rngState: 115, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(Array(10).fill('ds_whale_leap')),
      relics: ['truncated_sampler'], enemyDefIds: ['overfit_sentinel'],
    });
    expect(getMaxHandSize(b15.players[0])).toBe(40);

    const b16 = startBattle({
      seed: 116, rngState: 116, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(Array(30).fill('ds_whale_leap')),
      relics: ['async_context_box'], enemyDefIds: ['overfit_sentinel'],
    });
    expect(b16.players[0].maxEnergy).toBe(4);
    expect(b16.players[0].hand.some((c) => c.tempExhaust)).toBe(true);
  });

  it('C1 one_hp_opener stuns enemies T1 & halves gold, C3 turing_axiom_draft upgrades all in <=12 deck, C6 cp_gpl_copyleft caps 3/turn, C7 cp_last_relay draws & recovers to hand', () => {
    const bC1 = startBattle({
      seed: 201, rngState: 201, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']),
      relics: ['one_hp_opener'], applyOneHpOpener: true, enemyDefIds: ['overfit_sentinel'],
    });
    expect(bC1.enemies[0].stunned).toBe(true);
    expect(bC1.coldStartGoldHalfActive).toBe(true);

    const wC1 = finalizeBattleIfEnded({
      ...createInitialRun('deepseek', 201),
      battle: { ...bC1, status: 'victory', bonusGoldEarned: 20 },
    });
    expect(wC1.reward?.gold).toBeLessThan(28);

    const rC3 = chooseCheckpointOption(makeCpRun('t3_axiom_draft'), 't3_axiom_draft');
    expect(rC3.relics).toContain('turing_axiom_draft');
    const bC3 = startBattle({
      seed: 203, rngState: 203, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(Array(12).fill('ds_whale_leap')),
      relics: ['turing_axiom_draft'], enemyDefIds: ['overfit_sentinel'],
    });
    expect(bC3.players[0].hand.every((c) => c.upgraded)).toBe(true);

    let bC6 = startBattle({
      seed: 206, rngState: 206, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 5, deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: ['cp_gpl_copyleft'], enemyDefIds: ['overfit_sentinel'],
    });
    const freeCard = bC6.players[0].hand.find((c) => c.gplFreeFinisher)!;
    expect(resolveCard(freeCard).cost).toBe(0);
    bC6 = playCard(bC6, freeCard.uid, bC6.enemies[0].uid).battle; // 1st card (free)
    expect(canPlayCard(bC6, bC6.players[0].hand[0].uid)).toBe(true);
    bC6 = playCard(bC6, bC6.players[0].hand[0].uid, bC6.enemies[0].uid).battle; // 2nd
    bC6 = playCard(bC6, bC6.players[0].hand[0].uid, bC6.enemies[0].uid).battle; // 3rd
    expect(canPlayCard(bC6, bC6.players[0].hand[0].uid)).toBe(false); // capped at 3/turn!

    // C7 cp_last_relay triggers archive choice when discard reshuffles into draw & recovers directly to hand at -1 cost
    let bC7 = startBattle({
      seed: 207, rngState: 207, nodeType: 'battle', characterId: 'deepseek',
      hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']),
      relics: ['cp_last_relay'], enemyDefIds: ['overfit_sentinel'],
    });
    bC7 = {
      ...bC7,
      enemies: [{ ...bC7.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
      players: [
        {
          ...bC7.players[0],
          drawPile: [],
          discardPile: makeDeck(['ds_deep_dive']),
          exhaustPile: [{ uid: 'ex_1', defId: 'ds_local_deploy', upgraded: false }],
        },
      ],
    };
    bC7 = endPlayerTurn(bC7);
    expect(bC7.pendingHandChoice?.kind).toBe('retrieve_exhaust_to_draw');
    bC7 = resolvePendingHandChoice(bC7, ['ex_1']).battle;
    expect(bC7.players[0].exhaustPile.some((c) => c.uid === 'ex_1')).toBe(false);
    const recoveredInHand = bC7.players[0].hand.find((c) => c.uid === 'ex_1')!;
    expect(recoveredInHand).toBeDefined();
    expect(recoveredInHand.tempCostOverride).toBe(Math.max(0, resolveCard({ uid: 'tmp', defId: 'ds_local_deploy', upgraded: false }).cost - 1));
  });

  it('Token Match arcade has 4 pre-peeked hints, 4 attempts, trap scorch, streak bonus, and early cashout', () => {
    const run = createInitialRun('deepseek', 1011);
    const evCreated = createActiveEventForRun(run, 'token_match_arcade');
    const mg = evCreated.activeEvent.miniGameState;
    expect(mg?.kind).toBe('token_match');
    if (mg?.kind !== 'token_match') return;
    expect(mg.attemptsLeft).toBe(4);
    expect(mg.peekedIndices?.length).toBe(4);

    let testRun: RunState = {
      ...run,
      phase: 'event',
      gold: 0,
      activeEvent: {
        defId: 'token_match_arcade',
        miniGameState: {
          kind: 'token_match',
          tiles: [
            { index: 0, pairId: 'g1', rewardKind: 'gold', label: '+60', labelEn: '+60', amount: 60, matched: false },
            { index: 1, pairId: 'g1', rewardKind: 'gold', label: '+60', labelEn: '+60', amount: 60, matched: false },
            { index: 2, pairId: 'g2', rewardKind: 'gold', label: '+60', labelEn: '+60', amount: 60, matched: false },
            { index: 3, pairId: 'g2', rewardKind: 'gold', label: '+60', labelEn: '+60', amount: 60, matched: false },
            { index: 4, pairId: 'tr', rewardKind: 'trap', label: '-8', labelEn: '-8', amount: -8, matched: false },
            { index: 5, pairId: 'tr', rewardKind: 'trap', label: '-8', labelEn: '-8', amount: -8, matched: false },
          ],
          flipped: [],
          streak: 0,
          attemptsLeft: 4,
          matchesFound: 0,
          finished: false,
        },
      },
    };
    testRun = chooseEventOption(testRun, 'mg_flip:0');
    testRun = chooseEventOption(testRun, 'mg_flip:1');
    expect(testRun.gold).toBe(60);
    testRun = chooseEventOption(testRun, 'mg_flip:2');
    testRun = chooseEventOption(testRun, 'mg_flip:3');
    expect(testRun.gold).toBe(150);
    testRun = chooseEventOption(testRun, 'mg_leave');
    expect(testRun.gold).toBe(180);
  });
});

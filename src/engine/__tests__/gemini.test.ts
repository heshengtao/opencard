import { describe, expect, it } from 'vitest';
import {
  beginEndPlayerTurnPhase,
  getMaxHandSize,
  playCard,
  resolvePendingHandChoice,
  startBattle,
  startCoopBattle,
  startNextPlayerTurn,
} from '../battle';
import { CHARACTER_ORDER, getCharacterDef } from '../data/characters';
import { GEMINI_BASE_REAGENT_IDS, GEMINI_CARDS } from '../data/geminiCards';
import { KEYWORDS } from '../data/keywords';
import { RELICS } from '../data/relics';
import {
  formatChemTagBadge,
  isGeminiCardIgniteReady,
  planGeminiIgnitionPairs,
  reorderHandForClockCalibration,
} from '../geminiMechanics';
import { createInitialRun, enterMapNode, refreshShop } from '../run';
import { GEMINI_CARDS_EN, GEMINI_KEYWORDS_EN, GEMINI_RELICS_EN } from '../../i18n/geminiContentEn';
import type { BattleState, CardInstance } from '../types';

function makeGeminiBattle(opts?: {
  hand?: CardInstance[];
  draw?: CardInstance[];
  discard?: CardInstance[];
  relics?: string[];
  enemyIds?: string[];
  hp?: number;
}): BattleState {
  const defaultDeck: CardInstance[] = [
    { uid: 'd1', defId: 'gemini_star_claw', upgraded: false },
    { uid: 'd2', defId: 'gemini_honey_tail_shield', upgraded: false },
    { uid: 'd3', defId: 'gemini_basic_strike', upgraded: false },
    { uid: 'd4', defId: 'gemini_basic_guard', upgraded: false },
    { uid: 'd5', defId: 'gemini_neon_cat_ears', upgraded: false },
  ];
  const b = startBattle({
    seed: 2027,
    rngState: 2027,
    characterId: 'gemini',
    hp: opts?.hp ?? 74,
    maxHp: 74,
    baseEnergy: 6,
    deck: defaultDeck,
    relics: opts?.relics ?? [],
    nodeType: 'battle',
    enemyDefIds: opts?.enemyIds ?? ['hallucination_imp', 'hallucination_imp'],
  });
  const p = b.players[0];
  p.energy = 10;
  p.maxEnergy = 10;
  p.block = 0;
  if (opts?.hand) p.hand = opts.hand;
  if (opts?.draw) p.drawPile = opts.draw;
  if (opts?.discard) p.discardPile = opts.discard;
  return b;
}

describe('Gemini-chan pool integrity (v3.0)', () => {
  it('places gemini immediately before grok with the exact 10-card starting deck (2 ox, 2 red, 1 inert, 1 ignite, 4 plain basic)', () => {
    const gemIdx = CHARACTER_ORDER.indexOf('gemini');
    const grokIdx = CHARACTER_ORDER.indexOf('grok');
    expect(gemIdx).toBeGreaterThanOrEqual(0);
    expect(grokIdx).toBeGreaterThanOrEqual(0);
    expect(gemIdx).toBe(grokIdx - 1);

    const def = getCharacterDef('gemini');
    expect(def.playable).toBe(true);
    expect(def.maxHp).toBe(74);
    expect(def.baseEnergy).toBe(3);
    expect(def.startingRelicId).toBe('gemini_heterochromia_prism');
    expect(def.startingDeck).toEqual([
      'gemini_star_claw',
      'gemini_star_claw',
      'gemini_honey_tail_shield',
      'gemini_honey_tail_shield',
      'gemini_neon_cat_ears',
      'gemini_twin_spark',
      'gemini_basic_strike',
      'gemini_basic_strike',
      'gemini_basic_guard',
      'gemini_basic_guard',
    ]);
    const deckDefs = def.startingDeck.map((id) => GEMINI_CARDS[id]);
    expect(deckDefs.filter((c) => c.chemTag === 'oxidize')).toHaveLength(2);
    expect(deckDefs.filter((c) => c.chemTag === 'reduce')).toHaveLength(2);
    expect(deckDefs.filter((c) => c.chemTag === 'inert')).toHaveLength(1);
    expect(deckDefs.filter((c) => c.chemTag === 'ignite')).toHaveLength(1);
    expect(deckDefs.filter((c) => !c.chemTag)).toHaveLength(4);
    expect(def.sprite).toBe('/assets/characters/gemini.webp');
  });

  it('has concise v3.0 cards with zero interval-counting / essay wording', () => {
    const gemRelics = Object.values(RELICS).filter((r) => r.owner === 'gemini');
    expect(gemRelics).toHaveLength(10);

    const allCards = Object.values(GEMINI_CARDS);
    const mainCards = allCards.filter((c) => !c.isToken);
    const tokens = allCards.filter((c) => c.isToken);
    expect(mainCards).toHaveLength(77);
    expect(tokens).toHaveLength(6);
    expect(GEMINI_BASE_REAGENT_IDS).toHaveLength(4);
    expect(mainCards.filter((c) => c.rarity === 'basic')).toHaveLength(6);

    const gemKeywords = KEYWORDS.filter((k) => k.owner === 'gemini');
    expect(gemKeywords).toHaveLength(6);
    expect(gemKeywords.some((k) => k.id === 'chem_excite' && k.term === '激发')).toBe(true);
    for (const kw of gemKeywords) {
      expect(kw.description.length).toBeLessThanOrEqual(52);
      expect(GEMINI_KEYWORDS_EN[kw.id]).toBeDefined();
    }

    const globalBanned = ['旁观', '引燃(', '区间', '夹心', '原应受代价', '基础费总和'];
    for (const r of gemRelics) {
      expect(GEMINI_RELICS_EN[r.id]).toBeDefined();
    }
    for (const c of allCards) {
      for (const word of globalBanned) {
        expect(c.description, `${word} in ${c.id}`).not.toContain(word);
        if (c.upgrade?.description) {
          expect(c.upgrade.description, `${word} in ${c.id}+`).not.toContain(word);
        }
      }
      if (c.chemTag === 'ignite') {
        expect(c.description, `每有 1 张 in ${c.id}`).not.toContain('每有 1 张');
      }
      expect(GEMINI_CARDS_EN[c.id]).toBeDefined();
    }
  });
});

describe('Gemini-chan v3.0 simplified Ignite & chemistry', () => {
  it('picks the closest pair and defaults to discarding pair + non-Inert cards between them', () => {
    let b = makeGeminiBattle({
      relics: ['gemini_willow_cryo_ring'],
      hand: [
        { uid: 'out_left', defId: 'gemini_reagent_catalyst', upgraded: false },
        { uid: 'out_in', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in_mid', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'non_mid', defId: 'gemini_basic_strike', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'out_right', defId: 'gemini_basic_guard', upgraded: false },
        { uid: 'ig1', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    const hpBefore = b.enemies[0].hp;
    const res = playCard(b, 'ig1');
    expect(res.played).toBe(true);
    b = res.battle;

    // Flat 10 AoE from Twin Spark
    expect(b.enemies[0].hp).toBe(hpBefore - 10);
    // Discarded: ox1, non_mid, red1, played ig1
    expect(b.players[0].discardPile.map((c) => c.uid).sort()).toEqual(['ig1', 'non_mid', 'ox1', 'red1']);
    // Kept: outside cards + immune Inert card + generated Stabilizer
    const handUids = b.players[0].hand.map((c) => c.uid);
    expect(handUids).toContain('out_left');
    expect(handUids).toContain('out_in');
    expect(handUids).toContain('in_mid');
    expect(handUids).toContain('out_right');
    expect(b.players[0].hand.some((c) => c.defId === 'gemini_reagent_stabilizer')).toBe(true);
    // Block: 3 base + 3 (in_mid excite) + 3 (out_in excite) + 3 (Willow cryo) = 12
    expect(b.players[0].block).toBe(12);
  });

  it('lights up active 可引燃 badge only when remaining hand holds a valid pair', () => {
    const bReady = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ig1', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    expect(isGeminiCardIgniteReady(bReady.players[0].hand, 'ig1', bReady.players[0])).toBe(true);
    expect(formatChemTagBadge('ignite', false, 'zh-CN', true)?.badge).toBe('可引燃');
    expect(formatChemTagBadge('ignite', false, 'en', true)?.badge).toBe('IGNITE!');

    const bNotReady = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ig1', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    expect(isGeminiCardIgniteReady(bNotReady.players[0].hand, 'ig1', bNotReady.players[0])).toBe(false);
    expect(formatChemTagBadge('ignite', false, 'zh-CN', false)?.badge).toBe('引燃');
  });

  it('prefers natural pair over wildcard on equal distance', () => {
    const b = makeGeminiBattle({
      hand: [
        { uid: 'ox_far', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'am1', defId: 'gemini_reagent_amphoteric', upgraded: false },
        { uid: 'ox_close', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red_close', defId: 'gemini_honey_tail_shield', upgraded: false },
      ],
    });
    const plan = planGeminiIgnitionPairs(b.players[0].hand, b.players[0]);
    expect(plan.pairedUids).toEqual(['ox_close', 'red_close']);
  });

  it('resolves flat simplified payoffs cleanly across common/rare/epic/legendary cards', () => {
    // Sandwich Blast: 5 + 12 = 17 dmg
    let b = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in1', defId: 'gemini_noble_capsule', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'sb', defId: 'gemini_sandwich_blast', upgraded: false },
      ],
    });
    const hp0 = b.enemies[0].hp;
    b = playCard(b, 'sb', b.enemies[0].uid).battle;
    expect(b.enemies[0].hp).toBe(hp0 - 17);
    expect(b.players[0].geminiNextAttackBonusThisTurn).toBe(8);

    // Peroxide Bolt: 22 dmg + Overheat(2)
    let b2 = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'pb', defId: 'gemini_peroxide_bolt', upgraded: false },
      ],
    });
    const hp2 = b2.enemies[0].hp;
    b2 = playCard(b2, 'pb', b2.enemies[0].uid).battle;
    expect(b2.enemies[0].hp).toBe(hp2 - 22);
    expect(b2.enemies[0].elements?.thermal).toBeGreaterThanOrEqual(2);

    // Wine Spill: 18 AoE + Exposed(2)
    let b3 = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ws', defId: 'gemini_full_wine_spill', upgraded: false },
      ],
    });
    const hp3 = b3.enemies[0].hp;
    b3 = playCard(b3, 'ws').battle;
    expect(b3.enemies[0].hp).toBe(hp3 - 18);
    expect(b3.enemies[0].exposeBonus).toBe(2);

    // Quantum Membrane: immediate 12 Armor + 1 Membrane + -8 enemy atk
    let b4 = makeGeminiBattle({
      hand: [{ uid: 'qm', defId: 'gemini_quantum_membrane', upgraded: false }],
    });
    b4 = playCard(b4, 'qm').battle;
    expect(b4.players[0].block).toBe(12);
    expect(b4.players[0].geminiStabilizeStacks).toBe(1);
    expect(b4.enemies[0].attackDamageReductionThisTurn).toBe(8);

    // Periodic Finale: archive all non-Inert, 36 piercing AoE + all 4 base reagents
    let b5 = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'out_reg', defId: 'gemini_basic_strike', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'pf', defId: 'gemini_periodic_finale', upgraded: false },
      ],
    });
    b5.enemies[0].block = 10;
    const hp5 = b5.enemies[0].hp;
    b5 = playCard(b5, 'pf').battle;
    expect(b5.enemies[0].hp).toBe(Math.max(0, hp5 - 36));
    expect(b5.players[0].exhaustPile.some((c) => c.uid === 'out_reg')).toBe(true);
    expect(b5.players[0].hand.some((c) => c.uid === 'in1')).toBe(true);
    for (const rid of GEMINI_BASE_REAGENT_IDS) {
      expect(b5.players[0].hand.some((c) => c.defId === rid)).toBe(true);
    }

    // Twin Supernova: archive reacted cards, 24 AoE + Stun(1)
    let b6 = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'out_reg', defId: 'gemini_basic_strike', upgraded: false },
        { uid: 'sn', defId: 'gemini_twin_supernova', upgraded: false },
      ],
    });
    const hp6 = b6.enemies[0].hp;
    b6 = playCard(b6, 'sn').battle;
    expect(b6.enemies[0].hp).toBe(hp6 - 24);
    expect(b6.enemies[0].stunned).toBe(true);
    expect(b6.players[0].exhaustPile.some((c) => c.uid === 'ox1')).toBe(true);
    expect(b6.players[0].hand.some((c) => c.uid === 'out_reg')).toBe(true);
  });

  it('scales Exothermic Chain (8 AoE), TPU Catalysis (1st Ignite/turn), Nobel (x3) + Twin Resonance (+1)', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'exo', defId: 'gemini_exothermic_chain', upgraded: false },
        { uid: 'tpu', defId: 'gemini_tpu_catalysis', upgraded: false },
        { uid: 'ne', defId: 'gemini_nobel_enzyme', upgraded: false },
        { uid: 'tr', defId: 'gemini_twin_resonance', upgraded: false },
        { uid: 'cat', defId: 'gemini_reagent_catalyst', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    b = playCard(b, 'exo').battle;
    b = playCard(b, 'tpu').battle;
    b = playCard(b, 'ne').battle;
    b = playCard(b, 'tr').battle;
    b = playCard(b, 'cat').battle;
    const hpBefore = b.enemies[0].hp;
    b = playCard(b, 'ts').battle;
    // Twin Spark: 10 * (3 + 1) = 40; Exothermic Chain: +8 => 48 (enemy may cap at 0)
    expect(b.enemies[0].hp).toBe(Math.max(0, hpBefore - 48));
    expect(b.players[0].geminiCatalystStacks).toBe(1);
  });

  it('preserves Clock Calibration, Stabilizer Membrane, Absolute Inert Domain, GNoME, Omni, Infinite Stomach, Polarity Flip & co-op', () => {
    const bClock = makeGeminiBattle({
      hand: [
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'in1', defId: 'gemini_noble_capsule', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
      ],
    });
    expect(reorderHandForClockCalibration(bClock.players[0].hand, bClock.players[0]).map((c) => c.uid)).toEqual([
      'ox1',
      'in1',
      'red1',
    ]);

    // Stabilizer Membrane blocks cost without double-triggering Willow ring
    let bs = makeGeminiBattle({
      relics: ['gemini_willow_cryo_ring'],
      hand: [
        { uid: 'st', defId: 'gemini_reagent_stabilizer', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    bs = playCard(bs, 'st').battle;
    bs = playCard(bs, 'ts').battle;
    expect(bs.players[0].hand.some((c) => c.uid === 'ox1')).toBe(true);
    expect(bs.players[0].geminiWillowBlockThisTurn ?? 0).toBe(0);

    // Absolute Inert Domain keeps paired consumed, protects sandwiched non-Inert, still triggers Willow
    let bd = makeGeminiBattle({
      relics: ['gemini_willow_cryo_ring'],
      hand: [
        { uid: 'dom', defId: 'gemini_absolute_inert_domain', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'mid_reg', defId: 'gemini_reagent_catalyst', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    bd = playCard(bd, 'dom').battle;
    bd = playCard(bd, 'ts').battle;
    expect(bd.players[0].discardPile.map((c) => c.uid).sort()).toEqual(['ox1', 'red1', 'ts']);
    expect(bd.players[0].hand.some((c) => c.uid === 'mid_reg')).toBe(true);
    expect(bd.players[0].geminiWillowBlockThisTurn).toBe(3);

    // Infinite Stomach keeps Hand Limit 12 & no end-of-turn discard; Polarity Flip works
    let bi = makeGeminiBattle({
      hand: [
        { uid: 'gn', defId: 'gemini_gnome_matrix', upgraded: false },
        { uid: 'fc', defId: 'gemini_full_cycle_expand', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'st', defId: 'gemini_infinite_stomach', upgraded: false },
      ],
      draw: [
        { uid: 'dr1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'dr2', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'dr3', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'dr4', defId: 'gemini_star_claw', upgraded: false },
      ],
    });
    bi = playCard(bi, 'gn').battle;
    bi = playCard(bi, 'fc').battle;
    expect(bi.players[0].hand.some((c) => c.defId === 'gemini_full_cycle_omni')).toBe(true);
    bi = playCard(bi, 'st').battle;
    expect(getMaxHandSize(bi.players[0])).toBe(12);
    expect(bi.players[0].powers.geminiInfiniteContextNoDiscard).toBe(true);
    const cntBefore = bi.players[0].hand.length;
    bi = beginEndPlayerTurnPhase(bi);
    expect(bi.players[0].hand.length).toBe(cntBefore);

    bi = startNextPlayerTurn(bi);
    bi.players[0].hand = [
      { uid: 'fl', defId: 'gemini_spectrum_rewrite', upgraded: false },
      { uid: 'o1', defId: 'gemini_star_claw', upgraded: false },
    ];
    bi = playCard(bi, 'fl').battle;
    bi = resolvePendingHandChoice(bi, ['o1']).battle;
    expect(bi.players[0].hand.find((c) => c.uid === 'o1')?.geminiTempChemFlip).toBe('reduce');
    expect(bi.players[0].hand.find((c) => c.uid === 'o1')?.geminiTempInert).toBe(true);

    // AI Studio Free Pass & co-op startup
    const run = createInitialRun('gemini', 2029);
    const shopNode = run.map.find((n) => n.type === 'shop');
    if (shopNode) {
      const shopRun = enterMapNode(
        { ...run, relics: [...run.relics, 'gemini_ai_studio_pass'], currentNodeId: null },
        shopNode.id
      );
      if (shopRun.phase === 'shop' && shopRun.shop) {
        expect(shopRun.shop.freeRefreshAvailable).toBe(true);
        expect(refreshShop(shopRun).shop?.freeRefreshAvailable).toBe(false);
      }
    }
    const coopBattle = startCoopBattle({
      seed: 3001,
      rngState: 3001,
      nodeType: 'battle',
      hpScale: 1,
      enemyDefIds: ['hallucination_imp'],
      players: [
        {
          playerId: 'p1',
          characterId: 'gemini',
          name: 'Gemini P1',
          hp: 74,
          maxHp: 74,
          baseEnergy: 3,
          deck: run.deck,
          relics: ['gemini_heterochromia_prism'],
        },
        {
          playerId: 'p2',
          characterId: 'deepseek',
          name: 'DeepSeek P2',
          hp: 76,
          maxHp: 76,
          baseEnergy: 3,
          deck: createInitialRun('deepseek', 3002).deck,
          relics: ['deep_weights'],
        },
      ],
    });
    expect(coopBattle.players[0].hand.some((c) => c.defId === 'gemini_reagent_amphoteric')).toBe(true);
  });
});

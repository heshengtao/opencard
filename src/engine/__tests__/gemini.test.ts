import { describe, expect, it } from 'vitest';
import {
  beginEndPlayerTurnPhase,
  canPlayCard,
  getCardEffectiveCost,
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
import { resolveCard } from '../data/cards';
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
    { uid: 'd3', defId: 'gemini_star_claw', upgraded: false },
    { uid: 'd4', defId: 'gemini_honey_tail_shield', upgraded: false },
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

describe('Gemini-chan pool integrity (v2.0)', () => {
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

  it('has 10 relics, 77 main cards (incl. 2 plain basics), 6 derivatives, formal chem_excite keyword, and zero legacy wording', () => {
    const gemRelics = Object.values(RELICS).filter((r) => r.owner === 'gemini');
    expect(gemRelics).toHaveLength(10);
    expect(gemRelics.filter((r) => r.rarity === 'starter')).toHaveLength(1);
    expect(gemRelics.filter((r) => r.rarity === 'common')).toHaveLength(2);
    expect(gemRelics.filter((r) => r.rarity === 'rare')).toHaveLength(4);
    expect(gemRelics.filter((r) => r.rarity === 'shop')).toHaveLength(1);
    expect(gemRelics.filter((r) => r.rarity === 'boss')).toHaveLength(2);

    const allCards = Object.values(GEMINI_CARDS);
    const mainCards = allCards.filter((c) => !c.isToken);
    const tokens = allCards.filter((c) => c.isToken);
    expect(mainCards).toHaveLength(77);
    expect(tokens).toHaveLength(6);
    expect(GEMINI_BASE_REAGENT_IDS).toHaveLength(4);

    // Rarity split
    expect(mainCards.filter((c) => c.rarity === 'basic')).toHaveLength(6);
    expect(mainCards.filter((c) => c.rarity === 'common')).toHaveLength(22);
    expect(mainCards.filter((c) => c.rarity === 'rare')).toHaveLength(22);
    expect(mainCards.filter((c) => c.rarity === 'epic')).toHaveLength(16);
    expect(mainCards.filter((c) => c.rarity === 'legendary')).toHaveLength(11);

    // Chem tag split
    expect(mainCards.filter((c) => c.chemTag === 'oxidize')).toHaveLength(17);
    expect(mainCards.filter((c) => c.chemTag === 'reduce')).toHaveLength(19);
    expect(mainCards.filter((c) => c.chemTag === 'inert')).toHaveLength(21);
    expect(mainCards.filter((c) => c.chemTag === 'ignite')).toHaveLength(18);

    // Keywords: 6 Gemini keywords incl. chem_excite, all <= 52 chars
    const gemKeywords = KEYWORDS.filter((k) => k.owner === 'gemini');
    expect(gemKeywords).toHaveLength(6);
    expect(gemKeywords.some((k) => k.id === 'chem_excite' && k.term === '激发')).toBe(true);
    for (const kw of gemKeywords) {
      expect(kw.description.length).toBeLessThanOrEqual(52);
      expect(kw.description).not.toContain('旁观');
      expect(kw.description).not.toContain('引燃(');
      expect(GEMINI_KEYWORDS_EN[kw.id]).toBeDefined();
    }

    // Zero legacy wording in any card description or EN translation
    for (const r of gemRelics) {
      expect(GEMINI_RELICS_EN[r.id]).toBeDefined();
    }
    for (const c of allCards) {
      expect(c.description, `legacy 旁观 in ${c.id}`).not.toContain('旁观');
      expect(c.description, `legacy 引燃( in ${c.id}`).not.toContain('引燃(');
      expect(c.description, `verbose excite in ${c.id}`).not.toContain('在手牌中见证「引燃」时');
      if (c.upgrade?.description) {
        expect(c.upgrade.description).not.toContain('旁观');
        expect(c.upgrade.description).not.toContain('引燃(');
      }
      expect(GEMINI_CARDS_EN[c.id]).toBeDefined();
      expect(GEMINI_CARDS_EN[c.id].description).not.toContain('Ignite(1)');
      expect(GEMINI_CARDS_EN[c.id].description).not.toContain('Observe:');
    }
  });
});

describe('Gemini-chan v2.0 closest-pair interval chemistry', () => {
  it('always selects the single closest pair, preferring natural substrates over wildcards on equal distance', () => {
    const b = makeGeminiBattle({
      hand: [
        { uid: 'ox_far', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'am1', defId: 'gemini_reagent_amphoteric', upgraded: false },
        { uid: 'ox_close', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red_close', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'red_far', defId: 'gemini_honey_tail_shield', upgraded: false },
      ],
    });
    const plan = planGeminiIgnitionPairs(b.players[0].hand, b.players[0]);
    expect(plan.pairs).toHaveLength(1);
    // Distance 1 options: (ox_far, am1) penalty 1; (am1, ox_close) penalty 1; (ox_close, red_close) penalty 0!
    expect(plan.pairedUids).toEqual(['ox_close', 'red_close']);
    expect(plan.intervalIndices).toEqual([2, 3]);
    expect(plan.sandwichIndices).toEqual([]);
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

  it('default interval cost discards closest pair + non-Inert between them, leaving Inert & outside cards untouched', () => {
    let b = makeGeminiBattle({
      relics: ['gemini_willow_cryo_ring'],
      hand: [
        { uid: 'out_left', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'out_pad', defId: 'gemini_adhesive_pizza', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in_mid', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'mid_ox', defId: 'gemini_daily_pebble', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'out_right', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'ig1', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    // Closest pair must be (ox1 @2, red1 @5), distance 3 -> keep outside cards neutral (non-oxidize/non-reduce)!
    b.players[0].hand = [
      { uid: 'out_left', defId: 'gemini_reagent_catalyst', upgraded: false },
      { uid: 'out_in', defId: 'gemini_neon_cat_ears', upgraded: false },
      { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
      { uid: 'in_mid', defId: 'gemini_neon_cat_ears', upgraded: false },
      { uid: 'non_mid', defId: 'gemini_reagent_catalyst', upgraded: false },
      { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
      { uid: 'out_right', defId: 'gemini_reagent_catalyst', upgraded: false },
      { uid: 'ig1', defId: 'gemini_twin_spark', upgraded: false },
    ];
    // Wait: out_left is index 0, ox1 is index 2, red1 is index 5 -> closest pair is (ox1 @2, red1 @5), distance 3!
    // Sandwich between them: in_mid (Inert -> immune!) & non_mid (non-Inert -> discarded!)
    const enemyHpBefore = b.enemies[0].hp;
    const res = playCard(b, 'ig1');
    expect(res.played).toBe(true);
    b = res.battle;

    // Interval S = 4 (ox1, in_mid, non_mid, red1) => 4 * 4 = 16 AoE dmg
    expect(b.enemies[0].hp).toBe(enemyHpBefore - 16);
    // Discarded: ox1, non_mid, red1, played ig1
    expect(b.players[0].discardPile.map((c) => c.uid).sort()).toEqual(['ig1', 'non_mid', 'ox1', 'red1']);
    // Kept in hand: out_left, out_in, in_mid (immune!), out_right, plus generated Stabilizer
    const handUids = b.players[0].hand.map((c) => c.uid);
    expect(handUids).toContain('out_left');
    expect(handUids).toContain('out_in');
    expect(handUids).toContain('in_mid');
    expect(handUids).toContain('out_right');
    expect(b.players[0].hand.some((c) => c.defId === 'gemini_reagent_stabilizer')).toBe(true);
    // Block: 3 base + 3 (in_mid excite) + 3 (out_in excite) + 3 (Willow cryo for in_mid immune) = 12
    expect(b.players[0].block).toBe(12);
  });

  it('uses Amphoteric wildcard pairing when a side is missing', () => {
    const b = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'am1', defId: 'gemini_reagent_amphoteric', upgraded: false },
      ],
    });
    const plan = planGeminiIgnitionPairs(b.players[0].hand, b.players[0]);
    expect(plan.pairs).toHaveLength(1);
    expect(plan.pairedUids).toEqual(['ox1', 'am1']);
  });

  it('applies persistent cross-turn surcharge only to outside non-Inert cards via Peroxide Bolt', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'out_reg', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'out_in', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'pb', defId: 'gemini_peroxide_bolt', upgraded: false },
      ],
    });
    const hpBefore = b.enemies[0].hp;
    b = playCard(b, 'pb', b.enemies[0].uid).battle;
    // Closest pair: (ox1, red1) S = 2 => 12 + 2*4 = 20 dmg
    expect(b.enemies[0].hp).toBe(hpBefore - 20);
    const outReg = b.players[0].hand.find((c) => c.uid === 'out_reg')!;
    const outIn = b.players[0].hand.find((c) => c.uid === 'out_in')!;
    expect(getCardEffectiveCost(b.players[0], resolveCard(outReg))).toBe(2);
    expect(getCardEffectiveCost(b.players[0], resolveCard(outIn))).toBe(1);

    b = beginEndPlayerTurnPhase(b);
    b = startNextPlayerTurn(b);
    const allCopies = [...b.players[0].hand, ...b.players[0].drawPile, ...b.players[0].discardPile];
    expect(allCopies.find((c) => c.uid === 'out_reg')!.geminiSurcharge).toBe(1);
  });

  it('marks outside non-Inert hand Brittle on Wine Spill: disabled & archived at end of turn', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'out_reg', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'out_in', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ws', defId: 'gemini_full_wine_spill', upgraded: false },
      ],
    });
    b = playCard(b, 'ws').battle;
    expect(canPlayCard(b, 'out_reg')).toBe(false);
    expect(canPlayCard(b, 'out_in')).toBe(true);

    b = beginEndPlayerTurnPhase(b);
    expect(b.players[0].exhaustPile.some((c) => c.uid === 'out_reg')).toBe(true);
    expect(b.players[0].exhaustPile.some((c) => c.uid === 'out_in')).toBe(false);
  });

  it('reorders hand with 7:20 Clock Calibration & scores sandwich hits with Inert cushion', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'in1', defId: 'gemini_noble_capsule', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'sb', defId: 'gemini_sandwich_blast', upgraded: false },
      ],
    });
    const sorted = reorderHandForClockCalibration(b.players[0].hand, b.players[0]);
    expect(sorted.map((c) => c.uid)).toEqual(['ox1', 'in1', 'sb', 'red1']);

    b.players[0].hand = [
      { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
      { uid: 'in1', defId: 'gemini_noble_capsule', upgraded: false },
      { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
      { uid: 'sb', defId: 'gemini_sandwich_blast', upgraded: false },
    ];
    const hpBefore = b.enemies[0].hp;
    b = playCard(b, 'sb', b.enemies[0].uid).battle;
    // 5 base + 7 * 1 sandwich = 12 damage, and Noble Gas Pod excites for +9 next attack!
    expect(b.enemies[0].hp).toBe(hpBefore - 12);
    expect(b.players[0].geminiNextAttackBonusThisTurn).toBe(9);
    expect(b.players[0].hand.some((c) => c.uid === 'in1')).toBe(true);
  });

  it('scales Exothermic Chain & TPU Catalysis on sandwich size W >= 2', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'exo', defId: 'gemini_exothermic_chain', upgraded: false },
        { uid: 'tpu', defId: 'gemini_tpu_catalysis', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'in2', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    b = playCard(b, 'exo').battle;
    b = playCard(b, 'tpu').battle;
    const hpBefore = b.enemies[0].hp;
    b = playCard(b, 'ts').battle;
    // Twin Spark: S=4 * 4 = 16 AoE; Exothermic: 5 + W(2)*3 = 11 AoE => total 27 AoE
    expect(b.enemies[0].hp).toBe(hpBefore - 27);
    expect(b.players[0].geminiCatalystStacks).toBe(1);
  });

  it('upgrades Catalyst permanently to x3 with Nobel Enzyme and stacks Twin Resonance additively', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'ne', defId: 'gemini_nobel_enzyme', upgraded: false },
        { uid: 'tr', defId: 'gemini_twin_resonance', upgraded: false },
        { uid: 'cat', defId: 'gemini_reagent_catalyst', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    b = playCard(b, 'ne').battle;
    b = playCard(b, 'tr').battle;
    b = playCard(b, 'cat').battle;
    const hpBefore = b.enemies[0].hp;
    b = playCard(b, 'ts').battle;
    // S = 2, base AoE = 2 * 4 = 8; mult = 3 (Nobel Catalyst) + 1 (Twin Resonance) = 4 => 32 AoE!
    expect(b.enemies[0].hp).toBe(hpBefore - 32);
  });

  it('prevents Stabilize Membrane from double-triggering Inert immune relics and keeps Absolute Inert Domain honest', () => {
    let b = makeGeminiBattle({
      relics: ['gemini_willow_cryo_ring'],
      hand: [
        { uid: 'st', defId: 'gemini_reagent_stabilizer', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    b = playCard(b, 'st').battle;
    b = playCard(b, 'ts').battle;
    expect(b.players[0].hand.some((c) => c.uid === 'ox1')).toBe(true);
    expect(b.players[0].hand.some((c) => c.uid === 'red1')).toBe(true);
    expect(b.players[0].geminiWillowBlockThisTurn ?? 0).toBe(0);

    // Absolute Inert Domain: paired substrates still consumed; non-paired protected; Inert still immunized
    let b2 = makeGeminiBattle({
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
    b2 = playCard(b2, 'dom').battle;
    b2 = playCard(b2, 'ts').battle;
    expect(b2.players[0].discardPile.map((c) => c.uid).sort()).toEqual(['ox1', 'red1', 'ts']);
    expect(b2.players[0].hand.some((c) => c.uid === 'mid_reg')).toBe(true);
    expect(b2.players[0].hand.some((c) => c.uid === 'in1')).toBe(true);
    expect(b2.players[0].geminiWillowBlockThisTurn).toBe(3);
  });

  it('supports GNoME crystallization, Full-Cycle Omni, Infinite Stomach, Polarity Flip, AI Studio Pass & co-op', () => {
    let b = makeGeminiBattle({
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
    b = playCard(b, 'gn').battle;
    b = playCard(b, 'fc').battle;
    expect(b.players[0].hand.some((c) => c.defId === 'gemini_full_cycle_omni')).toBe(true);

    b = playCard(b, 'st').battle;
    expect(getMaxHandSize(b.players[0])).toBe(12);
    expect(b.players[0].powers.geminiInfiniteContextNoDiscard).toBe(true);
    expect(b.players[0].geminiGnomeCrystallizedBattle).toBe(1);

    const handCountBeforeEnd = b.players[0].hand.length;
    b = beginEndPlayerTurnPhase(b);
    expect(b.players[0].hand.length).toBe(handCountBeforeEnd);

    b = startNextPlayerTurn(b);
    b.players[0].hand = [
      { uid: 'fl', defId: 'gemini_spectrum_rewrite', upgraded: false },
      { uid: 'o1', defId: 'gemini_star_claw', upgraded: false },
    ];
    b = playCard(b, 'fl').battle;
    expect(b.pendingHandChoice?.kind).toBe('gemini_flip_polarity');
    b = resolvePendingHandChoice(b, ['o1']).battle;
    expect(b.players[0].hand.find((c) => c.uid === 'o1')?.geminiTempChemFlip).toBe('reduce');
    expect(b.players[0].hand.find((c) => c.uid === 'o1')?.geminiTempInert).toBe(true);

    const run = createInitialRun('gemini', 2029);
    const shopNode = run.map.find((n) => n.type === 'shop');
    if (shopNode) {
      const shopRun = enterMapNode(
        { ...run, relics: [...run.relics, 'gemini_ai_studio_pass'], currentNodeId: null },
        shopNode.id
      );
      if (shopRun.phase === 'shop' && shopRun.shop) {
        expect(shopRun.shop.freeRefreshAvailable).toBe(true);
        const refreshed = refreshShop(shopRun);
        expect(refreshed.shop?.freeRefreshAvailable).toBe(false);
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
    expect(coopBattle.players[0].characterId).toBe('gemini');
    expect(coopBattle.players[0].hand.some((c) => c.defId === 'gemini_reagent_amphoteric')).toBe(true);
  });
});

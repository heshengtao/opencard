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
import { planGeminiIgnitionPairs, reorderHandForClockCalibration } from '../geminiMechanics';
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

describe('Gemini-chan pool integrity (v1.1)', () => {
  it('places gemini immediately before grok and matches playable roster config', () => {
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
    expect(def.startingDeck).toHaveLength(10);
    expect(def.sprite).toBe('/assets/characters/gemini.webp');
  });

  it('has exactly 10 relics, 75 main cards, 6 derivatives, exact curve, tags, and EN i18n', () => {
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
    expect(mainCards).toHaveLength(75);
    expect(tokens).toHaveLength(6);
    expect(GEMINI_BASE_REAGENT_IDS).toHaveLength(4);

    // Rarity split
    expect(mainCards.filter((c) => c.rarity === 'basic')).toHaveLength(4);
    expect(mainCards.filter((c) => c.rarity === 'common')).toHaveLength(22);
    expect(mainCards.filter((c) => c.rarity === 'rare')).toHaveLength(22);
    expect(mainCards.filter((c) => c.rarity === 'epic')).toHaveLength(16);
    expect(mainCards.filter((c) => c.rarity === 'legendary')).toHaveLength(11);

    // Kind split
    expect(mainCards.filter((c) => c.kind === 'attack')).toHaveLength(22);
    expect(mainCards.filter((c) => c.kind === 'skill')).toHaveLength(38);
    expect(mainCards.filter((c) => c.kind === 'power')).toHaveLength(15);

    // Cost curve
    expect(mainCards.filter((c) => c.cost === 0)).toHaveLength(7);
    expect(mainCards.filter((c) => c.cost === 1)).toHaveLength(40);
    expect(mainCards.filter((c) => c.cost === 2)).toHaveLength(25);
    expect(mainCards.filter((c) => c.cost === 3)).toHaveLength(3);

    // Chem tag split
    expect(mainCards.filter((c) => c.chemTag === 'oxidize')).toHaveLength(17);
    expect(mainCards.filter((c) => c.chemTag === 'reduce')).toHaveLength(19);
    expect(mainCards.filter((c) => c.chemTag === 'inert')).toHaveLength(21);
    expect(mainCards.filter((c) => c.chemTag === 'ignite')).toHaveLength(18);

    // Keyword lengths <= 52
    for (const kw of KEYWORDS.filter((k) => k.owner === 'gemini')) {
      expect(kw.description.length).toBeLessThanOrEqual(52);
      expect(GEMINI_KEYWORDS_EN[kw.id]).toBeDefined();
    }

    // Complete English translations
    for (const r of gemRelics) {
      expect(GEMINI_RELICS_EN[r.id]).toBeDefined();
    }
    for (const c of allCards) {
      expect(GEMINI_CARDS_EN[c.id]).toBeDefined();
    }
  });
});

describe('Gemini-chan core hand-alchemy mechanisms', () => {
  it('pairs left-to-right, includes Inert in H count, keeps Inert immune, and triggers Observe', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'ig1', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    const enemyHpBefore = b.enemies[0].hp;
    const res = playCard(b, 'ig1');
    expect(res.played).toBe(true);
    b = res.battle;

    // H = 3 (neon + ox + red) => 3 * 3 = 9 AoE dmg to enemy
    expect(b.enemies[0].hp).toBe(enemyHpBefore - 9);
    // Neon cat ears stays in hand (immune!), plus generated Stabilizer
    expect(b.players[0].hand.some((c) => c.uid === 'in1')).toBe(true);
    expect(b.players[0].hand.some((c) => c.defId === 'gemini_reagent_stabilizer')).toBe(true);
    // 3 base block + 3 observe block = 6 block
    expect(b.players[0].block).toBe(6);
    // Paired ox & red + played ig1 discarded
    expect(b.players[0].discardPile.map((c) => c.uid).sort()).toEqual(['ig1', 'ox1', 'red1']);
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

  it('applies persistent cross-turn surcharge on non-Inert cards via Peroxide Bolt', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'reg1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'pb', defId: 'gemini_peroxide_bolt', upgraded: false },
      ],
    });
    b = playCard(b, 'pb', b.enemies[0].uid).battle;
    const reg = b.players[0].hand.find((c) => c.uid === 'reg1')!;
    const inert = b.players[0].hand.find((c) => c.uid === 'in1')!;
    expect(getCardEffectiveCost(b.players[0], resolveCard(reg))).toBe(2);
    expect(getCardEffectiveCost(b.players[0], resolveCard(inert))).toBe(1);

    // End turn & start next turn: surcharge persists on reg1!
    b = beginEndPlayerTurnPhase(b);
    b = startNextPlayerTurn(b);
    const allCopies = [...b.players[0].hand, ...b.players[0].drawPile, ...b.players[0].discardPile];
    const regAfter = allCopies.find((c) => c.uid === 'reg1')!;
    expect(regAfter.geminiSurcharge).toBe(1);
  });

  it('marks hand Brittle on Wine Spill: disabled this turn & archives non-Inert at end of turn', () => {
    let b = makeGeminiBattle({
      hand: [
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'reg1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ws', defId: 'gemini_full_wine_spill', upgraded: false },
      ],
    });
    b = playCard(b, 'ws').battle;
    expect(canPlayCard(b, 'reg1')).toBe(false);
    expect(canPlayCard(b, 'in1')).toBe(true);

    b = beginEndPlayerTurnPhase(b);
    expect(b.players[0].exhaustPile.some((c) => c.uid === 'reg1')).toBe(true);
    expect(b.players[0].exhaustPile.some((c) => c.uid === 'in1')).toBe(false);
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
    // 4 base + 6 * 1 sandwich = 10 damage, and Noble Gas Pod gives +9 next attack bonus!
    expect(b.enemies[0].hp).toBe(hpBefore - 10);
    expect(b.players[0].geminiNextAttackBonusThisTurn).toBe(9);
    expect(b.players[0].hand.some((c) => c.uid === 'in1')).toBe(true);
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
    // H = 2, base AoE = 2 * 3 = 6; mult = 3 (Nobel Catalyst) + 1 (Twin Resonance additive) = 4 => 24 AoE!
    expect(b.enemies[0].hp).toBe(hpBefore - 24);
  });

  it('prevents Stabilize Membrane from double-triggering Inert immune relics', () => {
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
    // Membrane consumed: paired cards stay in hand, Willow ring NOT triggered
    expect(b.players[0].hand.some((c) => c.uid === 'ox1')).toBe(true);
    expect(b.players[0].hand.some((c) => c.uid === 'red1')).toBe(true);
    expect(b.players[0].geminiWillowBlockThisTurn ?? 0).toBe(0);
  });

  it('keeps paired substrates consumed under Absolute Inert Domain while protecting non-paired cards', () => {
    let b = makeGeminiBattle({
      relics: ['gemini_willow_cryo_ring'],
      hand: [
        { uid: 'dom', defId: 'gemini_absolute_inert_domain', upgraded: false },
        { uid: 'ox1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'red1', defId: 'gemini_honey_tail_shield', upgraded: false },
        { uid: 'reg1', defId: 'gemini_star_claw', upgraded: false },
        { uid: 'in1', defId: 'gemini_neon_cat_ears', upgraded: false },
        { uid: 'ts', defId: 'gemini_twin_spark', upgraded: false },
      ],
    });
    b = playCard(b, 'dom').battle;
    b = playCard(b, 'ts').battle;
    // Paired substrates still discarded (anti-infinite!), plus played ts
    expect(b.players[0].discardPile.map((c) => c.uid).sort()).toEqual(['ox1', 'red1', 'ts']);
    // Non-paired card protected by domain; Inert card STILL counts as immunized!
    expect(b.players[0].hand.some((c) => c.uid === 'reg1')).toBe(true);
    expect(b.players[0].hand.some((c) => c.uid === 'in1')).toBe(true);
    expect(b.players[0].geminiWillowBlockThisTurn).toBe(3);
  });

  it('supports GNoME crystallization, Full-Cycle Omni, Infinite Stomach, and Polarity Flip', () => {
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

    // Hand is NOT discarded at end of turn
    const handCountBeforeEnd = b.players[0].hand.length;
    b = beginEndPlayerTurnPhase(b);
    expect(b.players[0].hand.length).toBe(handCountBeforeEnd);

    // Polarity flip via Full-Spectrum Flip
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
  });

  it('supports AI Studio Free Pass shop refresh and Gemini co-op startup', () => {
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

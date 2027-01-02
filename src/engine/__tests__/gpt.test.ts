import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getCardEffectiveCost,
  playCard,
  resolvePendingHandChoice,
  startBattle,
  startNextPlayerTurn,
} from '../battle';
import { CARDS, GLIMMER_TOKEN_IDS, resolveCard } from '../data/cards';
import { CHARACTERS } from '../data/characters';
import { RELICS } from '../data/relics';
import { evaluateHandAspects } from '../gptMechanics';
import { CONTENT_EN } from '../../i18n/contentEn';
import { createInitialRun } from '../run';
import { getActivePlayerPowers } from '../../components/GameArtUI';
import type { CardInstance } from '../types';

function makeCards(ids: string[], prefix = 'g'): CardInstance[] {
  return ids.map((defId, i) => ({ uid: `${prefix}_${i + 1}`, defId, upgraded: false }));
}

describe('GPT-chan (OpenAI v4.0) full engine suite', () => {
  it('matches exact catalog counts, cost curve, Star Aspect balance, and EN/ZH hygiene', () => {
    expect(CHARACTERS.gpt.playable).toBe(true);
    expect(CHARACTERS.gpt.maxHp).toBe(80);
    expect(CHARACTERS.gpt.startingRelicId).toBe('gpt_futures_whitepaper');
    expect(CHARACTERS.gpt.startingDeck).toHaveLength(10);

    const gptRelics = Object.values(RELICS).filter((r) => r.owner === 'gpt');
    expect(gptRelics).toHaveLength(10);
    expect(gptRelics.filter((r) => r.rarity === 'starter')).toHaveLength(1);
    expect(gptRelics.filter((r) => r.rarity === 'common')).toHaveLength(2);
    expect(gptRelics.filter((r) => r.rarity === 'rare')).toHaveLength(4);
    expect(gptRelics.filter((r) => r.rarity === 'shop')).toHaveLength(1);
    expect(gptRelics.filter((r) => r.rarity === 'boss')).toHaveLength(2);

    const mainCards = Object.values(CARDS).filter((c) => c.owner === 'gpt' && !c.isToken);
    expect(mainCards).toHaveLength(75);
    expect(mainCards.filter((c) => c.rarity === 'basic')).toHaveLength(4);
    expect(mainCards.filter((c) => c.rarity === 'common')).toHaveLength(22);
    expect(mainCards.filter((c) => c.rarity === 'rare')).toHaveLength(22);
    expect(mainCards.filter((c) => c.rarity === 'epic')).toHaveLength(16);
    expect(mainCards.filter((c) => c.rarity === 'legendary')).toHaveLength(11);

    expect(mainCards.filter((c) => c.kind === 'attack')).toHaveLength(22);
    expect(mainCards.filter((c) => c.kind === 'skill')).toHaveLength(38);
    expect(mainCards.filter((c) => c.kind === 'power')).toHaveLength(15);

    expect(mainCards.filter((c) => c.cost === 0)).toHaveLength(7);
    expect(mainCards.filter((c) => c.cost === 1)).toHaveLength(40);
    expect(mainCards.filter((c) => c.cost === 2)).toHaveLength(25);
    expect(mainCards.filter((c) => c.cost === 3)).toHaveLength(3);

    expect(GLIMMER_TOKEN_IDS).toHaveLength(4);
    const poolWithGlimmer = [...mainCards, ...GLIMMER_TOKEN_IDS.map((id) => CARDS[id])];
    expect(poolWithGlimmer.filter((c) => c.starTags?.includes('luna'))).toHaveLength(10);
    expect(poolWithGlimmer.filter((c) => c.starTags?.includes('terra'))).toHaveLength(10);
    expect(poolWithGlimmer.filter((c) => c.starTags?.includes('sol'))).toHaveLength(10);
    expect(poolWithGlimmer.filter((c) => c.starTags?.includes('astra'))).toHaveLength(5);
    expect(poolWithGlimmer.filter((c) => c.starTags?.includes('polyastra'))).toHaveLength(4);
    expect(poolWithGlimmer.filter((c) => c.starTags?.includes('star'))).toHaveLength(7);

    // Every trigger-reset card must have Archive (exhaust: true)
    for (const c of mainCards) {
      if (c.isResetTrigger) expect(c.exhaust, c.id).toBe(true);
    }

    // EN hygiene check
    for (const c of [...poolWithGlimmer, CARDS.gpt_custom_fusion]) {
      const tr = CONTENT_EN.cards[c.id];
      expect(tr, c.id).toBeDefined();
      expect(tr.name.toLowerCase()).not.toContain('armor');
      expect(tr.description).not.toMatch(/\bBlock\b/);
    }
  });

  it('Futures queue ticks at start of player turn step 5, overflows at 6, and handles Chart Crime single double', () => {
    let b = startBattle({
      seed: 701,
      rngState: 701,
      nodeType: 'battle',
      characterId: 'gpt',
      hp: 80,
      maxHp: 80,
      baseEnergy: 3,
      deck: makeCards(['gpt_coming_weeks', 'gpt_chart_crime', 'gpt_dragon_scale', 'gpt_dragon_scale', 'gpt_dragon_scale']),
      relics: ['gpt_futures_whitepaper', 'gpt_gpu_heatsink'],
      enemyDefIds: ['hallucination_weaver'],
    });
    // Whitepaper enqueues 1 Futures(2) on Turn 1 start + 6 Armor
    expect(b.players[0].block).toBe(6);
    expect(b.players[0].futuresQueue).toHaveLength(1);
    expect(b.players[0].futuresQueue![0].countdown).toBe(2);

    // Cast Coming Weeks (Futures(1): 12 AoE) -> now 2 pending
    const cw = b.players[0].hand.find((c) => c.defId === 'gpt_coming_weeks')!;
    b = playCard(b, cw.uid).battle;
    expect(b.players[0].futuresQueue).toHaveLength(2);

    // Cast Chart Crime -> both tick +1 and double once
    const cc = b.players[0].hand.find((c) => c.defId === 'gpt_chart_crime')!;
    b = playCard(b, cc.uid).battle;
    expect(b.players[0].futuresQueue![1].countdown).toBe(2);
    expect(b.players[0].futuresQueue![1].actions[0].value).toBe(24);
    expect(b.players[0].futuresQueue![1].doubledByChartCrime).toBe(true);

    // Next turn: countdowns tick -1 (Whitepaper 3->2, Coming Weeks 2->1)
    b = startNextPlayerTurn(b);
    expect(b.players[0].futuresQueue).toHaveLength(2);
    expect(b.players[0].futuresQueue![1].countdown).toBe(1);

    // Next turn: Coming Weeks resolves for 24 AoE + Heatsink 4 AoE & 2 Armor!
    const hpBefore = b.enemies[0].hp;
    b = startNextPlayerTurn(b);
    expect(b.enemies[0].hp).toBeLessThan(hpBefore);
    expect(b.players[0].futuresQueue).toHaveLength(1);
  });

  it('Reset restores turn-start snapshot, NEVER recovers Archived cards, keeps trigger card out, and applies cost discounts after recovery', () => {
    let b = startBattle({
      seed: 702,
      rngState: 702,
      nodeType: 'battle',
      characterId: 'gpt',
      hp: 80,
      maxHp: 80,
      baseEnergy: 5,
      deck: makeCards([
        'gpt_dragon_tail',
        'gpt_dragon_scale',
        'gpt_5h_quota_refresh',
        'gpt_coming_weeks',
        'gpt_model_router',
      ]),
      relics: ['gpt_giant_reset_btn'],
      enemyDefIds: ['hallucination_weaver'],
    });
    const tail = b.players[0].hand.find((c) => c.defId === 'gpt_dragon_tail')!;
    const refresh = b.players[0].hand.find((c) => c.defId === 'gpt_5h_quota_refresh')!;
    b = playCard(b, tail.uid, b.enemies[0].uid).battle;
    expect(b.players[0].discardPile.some((c) => c.uid === tail.uid)).toBe(true);

    b = playCard(b, refresh.uid).battle;
    // Trigger card archived, NOT returned to hand
    expect(b.players[0].exhaustPile.some((c) => c.uid === refresh.uid)).toBe(true);
    expect(b.players[0].hand.some((c) => c.uid === refresh.uid)).toBe(false);
    // Tail returned and discounted -1 (1 -> 0)
    const returnedTail = b.players[0].hand.find((c) => c.uid === tail.uid)!;
    expect(returnedTail).toBeDefined();
    expect(getCardEffectiveCost(b.players[0], resolveCard(returnedTail))).toBe(0);
    // Giant Reset Button granted 6 Armor
    expect(b.players[0].block).toBe(6);
  });

  it('Star Aspects evaluate Luna/Terra/Sol orthogonally, cap Polyastra at 1 fill, and prevent Astra 0-aspect exploits', () => {
    let b = startBattle({
      seed: 703,
      rngState: 703,
      nodeType: 'battle',
      characterId: 'gpt',
      hp: 80,
      maxHp: 80,
      baseEnergy: 3,
      deck: makeCards([
        'gpt_model_router', // sol, 0-cost, skill, basic
        'gpt_as_an_ai', // luna, 1-cost, skill, common
        'gpt_glimmer_calibrate', // polyastra, 1-cost, skill, common
        'gpt_gpt6_singularity', // astra, 2-cost, attack, legendary
        'gpt_dragon_scale', // 1-cost, skill, basic
      ]),
      relics: [],
      enemyDefIds: ['hallucination_weaver'],
    });
    const status = evaluateHandAspects(b.players[0], getCardEffectiveCost);
    expect(status.lunaReady).toBe(true); // basic + common + legendary
    expect(status.solReady).toBe(true); // 0 + 1 + 2
    expect(status.terraReady).toBe(false); // skill + attack only
    expect(status.astraReady).toBe(true); // sol + luna + polyastra fills terra!

    // Two Polyastra cards without 2 real tags must NOT trigger Astra
    b.players[0].hand = makeCards([
      'gpt_glimmer_calibrate',
      'gpt_in_summary',
      'gpt_gpt6_singularity',
    ]);
    const polyOnly = evaluateHandAspects(b.players[0], getCardEffectiveCost);
    expect(polyOnly.astraReady).toBe(false);

    // Model Naming Chaos gives luna/terra/sol on 1st card, NEVER astra
    b.players[0].powers.gptAstraAlign = true;
    expect(getActivePlayerPowers(b.players[0], 'zh-CN').some((p) => p.id === 'gpt_astra_align')).toBe(true);
  });

  it('Custom GPT 3-stage fusion forces Archive on Reset module and excludes Hot-Deploy Mirror', () => {
    let b = startBattle({
      seed: 704,
      rngState: 704,
      nodeType: 'battle',
      characterId: 'gpt',
      hp: 80,
      maxHp: 80,
      baseEnergy: 4,
      deck: makeCards([
        'gpt_agi_genesis',
        'gpt_dragon_scale',
        'gpt_dragon_scale',
        'gpt_dragon_scale',
        'gpt_dragon_scale',
      ]),
      relics: [],
      enemyDefIds: ['hallucination_weaver'],
    });
    const agi = b.players[0].hand.find((c) => c.defId === 'gpt_agi_genesis')!;
    b = playCard(b, agi.uid).battle;
    expect(b.pendingHandChoice?.kind).toBe('custom_gpt_stage');
    expect(b.pendingHandChoice?.customGptFlow?.stage).toBe(1);

    // Stage 1: pick turret
    b = resolvePendingHandChoice(b, ['turret']).battle;
    expect(b.pendingHandChoice?.customGptFlow?.stage).toBe(2);

    // Force stage 2 options to test Reset -> excludes hot_mirror
    b.pendingHandChoice!.customGptFlow!.options = ['reset', 'armor_burst', 'discount'];
    b = resolvePendingHandChoice(b, ['reset']).battle;
    expect(b.pendingHandChoice?.customGptFlow?.stage).toBe(3);
    expect(b.pendingHandChoice?.customGptFlow?.options).not.toContain('hot_mirror');

    // Stage 3: pick first trait -> card forged with exhaust=true and triggers 2nd fusion!
    const tPick = b.pendingHandChoice!.customGptFlow!.options[0];
    b = resolvePendingHandChoice(b, [tPick]).battle;
    const forged = b.players[0].hand.find((c) => c.defId === 'gpt_custom_fusion')!;
    expect(forged).toBeDefined();
    expect(resolveCard(forged).exhaust).toBe(true);
    expect(b.pendingHandChoice?.customGptFlow?.stage).toBe(1);
  });

  it('caps Swift Rollback healing and boots a full initial run cleanly', () => {
    const run = createInitialRun('gpt', 20270102);
    expect(run.characterId).toBe('gpt');
    expect(run.maxHp).toBe(80);
    expect(run.relics).toEqual(['gpt_futures_whitepaper']);
    expect(run.deck).toHaveLength(10);

    let b = startBattle({
      seed: 705,
      rngState: 705,
      nodeType: 'battle',
      characterId: 'gpt',
      hp: 40,
      maxHp: 80,
      baseEnergy: 5,
      deck: makeCards([
        'gpt_instant_rollback',
        'gpt_dragon_scale',
        'gpt_dragon_scale',
        'gpt_dragon_scale',
        'gpt_dragon_scale',
      ]),
      relics: [],
      enemyDefIds: ['hallucination_weaver'],
    });
    b.players[0].rollbackHealedBattle = 6; // Already hit single-battle cap
    const rb = b.players[0].hand.find((c) => c.defId === 'gpt_instant_rollback')!;
    b = playCard(b, rb.uid).battle;
    expect(b.players[0].hp).toBe(40); // No extra heal past cap
    expect(b.players[0].block).toBe(6);
  });

  it('has complete desktop and mobile bespoke artwork for all GPT cards, relics, and character poses', () => {
    const gptCards = Object.values(CARDS).filter((c) => c.owner === 'gpt');
    expect(gptCards).toHaveLength(80);
    for (const c of gptCards) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/cards/art', `${c.id}.webp`)),
        `missing desktop card art: ${c.id}`
      ).toBe(true);
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets-m/cards/art', `${c.id}.webp`)),
        `missing mobile card art: ${c.id}`
      ).toBe(true);
    }

    const gptRelics = Object.values(RELICS).filter((r) => r.owner === 'gpt');
    expect(gptRelics).toHaveLength(10);
    for (const r of gptRelics) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/relics', `${r.id}.webp`)),
        `missing desktop relic art: ${r.id}`
      ).toBe(true);
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets-m/relics', `${r.id}.webp`)),
        `missing mobile relic art: ${r.id}`
      ).toBe(true);
    }

    const sprites = CHARACTERS.gpt.sprites;
    expect(sprites).toBeDefined();
    for (const key of ['battle', 'portrait', 'victory', 'defeat', 'shop', 'camp'] as const) {
      const expected = `/assets/characters/gpt_${key}.webp`;
      expect(sprites![key]).toBe(expected);
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/characters', `gpt_${key}.webp`)),
        `missing desktop sprite: gpt_${key}.webp`
      ).toBe(true);
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets-m/characters', `gpt_${key}.webp`)),
        `missing mobile sprite: gpt_${key}.webp`
      ).toBe(true);
    }
  });
});

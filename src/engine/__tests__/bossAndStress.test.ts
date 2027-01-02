import { describe, expect, it } from 'vitest';
import {
  applyElementToEnemy,
  canPlayCard,
  endPlayerTurn,
  playCard,
  resolveSingleEnemyTurn,
  startBattle,
} from '../battle';
import { getEnemyDef } from '../data/enemies';
import { generateActMap } from '../map';
import {
  advanceToNextAct,
  createInitialRun,
  enterMapNode,
  resolveDegradedCheckpointChoice,
} from '../run';
import {
  getUnlockedStressLevel,
  loadIdentityState,
  recordLocalRunStats,
  setLastSelectedStressLevel,
} from '../../services/identity';
import type { CardInstance } from '../types';

function makeDeck(ids: string[]): CardInstance[] {
  return ids.map((defId, i) => ({ uid: `u_${i}`, defId, upgraded: false }));
}

describe('Reworked Bosses, VRAM OOM Elite & Stress Difficulty Lv.0–10', () => {
  it('HTTP Gateway Golem: 200 OK (+1 draw), 404 (+8 block + blank page), 429 (no permanent OC), 503 (stun + restart OC)', () => {
    // 200 OK Keep-Alive
    let b = startBattle({
      seed: 1001,
      rngState: 1001,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(Array(10).fill('ds_whale_leap')),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b = playCard(b, b.players[0].hand[0].uid, b.enemies[0].uid).battle;
    b = endPlayerTurn(b);
    expect(b.players[0].hand.length).toBe(6); // 5 base + 1 Keep-Alive draw!
    expect(b.enemies[0].overclock).toBe(0);

    // 404 Not Found (0 damage dealt)
    let b404 = startBattle({
      seed: 1002,
      rngState: 1002,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(Array(8).fill('ds_deep_dive')),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b404 = {
      ...b404,
      enemies: [{ ...b404.enemies[0], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
    };
    b404 = endPlayerTurn(b404);
    expect(b404.players[0].drawPile.some((c) => c.defId === 'http_404_page') || b404.players[0].hand.some((c) => c.defId === 'http_404_page') || b404.players[0].discardPile.some((c) => c.defId === 'http_404_page')).toBe(true);

    // 429 Too Many Requests (4 plays, <32 dmg -> NO permanent overclock!)
    let b429 = startBattle({
      seed: 1003,
      rngState: 1003,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 10,
      deck: makeDeck(Array(8).fill('ds_whale_leap')),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    for (let i = 0; i < 4; i++) {
      b429 = playCard(b429, b429.players[0].hand[0].uid, b429.enemies[0].uid).battle;
    }
    expect(b429.enemies[0].httpStatusCode).toBe(429);
    b429 = endPlayerTurn(b429);
    expect(b429.enemies[0].overclock).toBe(0);
    expect(
      b429.players[0].discardPile.some((c) => c.defId === 'rate_limit_block') ||
      b429.players[0].drawPile.some((c) => c.defId === 'rate_limit_block') ||
      b429.players[0].hand.some((c) => c.defId === 'rate_limit_block')
    ).toBe(true);

    // 503 via ≥32 dmg & Lv.9 restart overclock = 3
    let b503 = startBattle({
      seed: 1004,
      rngState: 1004,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 10,
      stressLevel: 9,
      deck: makeDeck(['ds_whale_monolith', 'ds_whale_monolith']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b503 = {
      ...b503,
      players: [{
        ...b503.players[0],
        energy: 10,
        hand: [
          { uid: 'm1', defId: 'ds_whale_monolith', upgraded: true },
          { uid: 'm2', defId: 'ds_whale_monolith', upgraded: true },
        ],
      }],
    };
    b503 = playCard(b503, 'm1', b503.enemies[0].uid).battle;
    b503 = playCard(b503, 'm2', b503.enemies[0].uid).battle;
    expect(b503.enemies[0].httpStatusCode).toBe(503);
    expect(b503.enemies[0].stunned).toBe(true);
    b503 = endPlayerTurn(b503);
    expect(b503.enemies[0].overclock).toBe(3); // Lv.9 awakened
  });

  it('CloseAI Paywall: P1 Trial tag playable + injects popup, P2 break armor -6 self-dmg & no thorns', () => {
    let b = startBattle({
      seed: 1101,
      rngState: 1101,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_deep_dive', 'ds_deep_dive']),
      relics: [],
      enemyDefIds: ['boss_closeai_paywall'],
    });
    const trialCard = b.players[0].hand.find((c) => c.paywallTrial);
    expect(trialCard).toBeDefined();
    expect(canPlayCard(b, trialCard!.uid)).toBe(true);
    b = playCard(b, trialCard!.uid, b.enemies[0].uid).battle;
    expect(b.players[0].discardPile.some((c) => c.defId === 'popup_ad_token')).toBe(true);

    // P2 break armor triggers -6 unsubscribe dmg and zero thorns
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], phase: 2, hpBarsRemaining: 1, hp: 50, block: 5, thorns: 0 }],
      players: [{ ...b.players[0], hp: 70, energy: 5, hand: [{ uid: 'brk', defId: 'ds_whale_leap', upgraded: false }] }],
    };
    b = playCard(b, 'brk', b.enemies[0].uid).battle;
    expect(b.players[0].hp).toBe(70); // no thorns!
    expect(b.enemies[0].hp).toBe(43); // 50 - (6-5) - 6 unsub = 43
  });

  it('T-1000 Liquid Mimic: Bar 2 cold/heat shatters buffer & Bar 3 cycles phase3Intents without reverting to P1', () => {
    let b = startBattle({
      seed: 1201,
      rngState: 1201,
      act: 2,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive']),
      relics: [],
      enemyDefIds: ['boss_t1000'],
    });
    // Bar 2 buffer shatter via cryo
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], phase: 2, hpBarsRemaining: 2, liquidBufferActive: true }],
    };
    b = applyElementToEnemy(b, b.enemies[0].uid, 'cryo', 1);
    expect(b.enemies[0].liquidBufferActive).toBe(false);
    expect(b.enemies[0].exposeBonus).toBeGreaterThanOrEqual(3);

    // Bar 3 intent cycle regression check!
    const def = getEnemyDef('boss_t1000');
    b = {
      ...b,
      enemies: [{
        ...b.enemies[0],
        phase: 3,
        hpBarsRemaining: 1,
        intentIndex: 0,
        currentIntent: def.phase3Intents![0],
      }],
    };
    b = resolveSingleEnemyTurn(b, b.enemies[0].uid);
    expect(b.enemies[0].currentIntent.label).toBe(def.phase3Intents![1].label);
  });

  it('HAL-9000: single HP bar, Chip 1 door lock unlocks on playing other card, Chip 2 returns isolated card at 0-cost', () => {
    let b = startBattle({
      seed: 1301,
      rngState: 1301,
      act: 3,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_deep_dive', 'ds_deep_dive', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_hal_singularity'],
    });
    expect(b.enemies[0].hpBarsTotal).toBe(1);
    expect(b.enemies[0].halChipsRemaining).toBe(3);
    const locked = b.players[0].hand.find((c) => c.halLocked);
    const other = b.players[0].hand.find((c) => !c.halLocked)!;
    expect(locked).toBeDefined();
    expect(canPlayCard(b, locked!.uid)).toBe(false);
    b = playCard(b, other.uid, b.enemies[0].uid).battle;
    expect(b.players[0].hand.some((c) => c.halLocked)).toBe(false);

    // Chip 2 unplugged at 50% HP returns isolated card at 0-cost
    const maxHp = b.enemies[0].maxHp;
    b = {
      ...b,
      enemies: [{
        ...b.enemies[0],
        hp: Math.floor(maxHp * 0.5) + 2,
        halChipsRemaining: 2,
        halIsolatedCards: [{ uid: 'iso_1', defId: 'ds_whale_monolith', upgraded: false }],
      }],
      players: [{
        ...b.players[0],
        energy: 5,
        hand: [{ uid: 'hit1', defId: 'ds_whale_leap', upgraded: false }],
      }],
    };
    b = playCard(b, 'hit1', b.enemies[0].uid).battle;
    expect(b.enemies[0].halChipsRemaining).toBe(1);
    const returned = b.players[0].hand.find((c) => c.uid === 'iso_1');
    expect(returned).toBeDefined();
    expect(returned!.tempCostOverride).toBe(0);
  });

  it('VRAM OOM Elite: starts 8GB, unplayed hand leaks +2GB/card, enemy turn +6GB, >=24GB OOM deals 14 & resets to 8GB', () => {
    let b = startBattle({
      seed: 1401,
      rngState: 1401,
      act: 1,
      nodeType: 'elite',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive']),
      relics: [],
      enemyDefIds: ['prompt_hydra_alpha'],
    });
    expect(b.enemies[0].vramGb).toBe(8);
    expect(b.enemies[0].block).toBe(0);
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], currentIntent: { type: 'defend', value: 10, label: 'idle' } }],
    };
    // 5 unplayed cards (+10GB) + enemy turn (+6GB) = 24GB -> triggers OOM and resets to 8GB!
    b = endPlayerTurn(b);
    expect(b.enemies[0].vramGb).toBe(8);
    expect(b.enemies[0].block).toBe(0);
    expect(b.players[0].hp).toBe(62); // 76 - 14 OOM damage!
  });

  it('Stress Difficulty Lv.0–10: scaling, Lv.7 checkpoint choice, Lv.8 spike turn, Lv.10 map affixes & unlock persistence', () => {
    // Lv.1 opening armor + Lv.2 HP mult + Lv.10 extra HP & map affix
    const map10 = generateActMap(2026, 1, 10);
    const eliteNode = map10.find((n) => n.type === 'elite')!;
    const bossNode = map10.find((n) => n.type === 'boss')!;
    expect(eliteNode.stressAffixId).toBeDefined();
    expect(bossNode.stressAffixId).toBeDefined();

    const b0 = startBattle({
      seed: 1500, rngState: 1500, act: 1, nodeType: 'elite', stressLevel: 0,
      characterId: 'deepseek', hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap']), relics: [], enemyDefIds: ['redteam_arbiter'],
    });
    const b10 = startBattle({
      seed: 1500, rngState: 1500, act: 1, nodeType: 'elite', stressLevel: 10, stressAffixId: 'preheat_charge',
      characterId: 'deepseek', hp: 76, maxHp: 76, baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap']), relics: [], enemyDefIds: ['redteam_arbiter'],
    });
    expect(b10.enemies[0].block).toBe(6);
    expect(b10.enemies[0].maxHp).toBeGreaterThan(b0.enemies[0].maxHp);
    expect(b10.stressSpikeTurn === 3 || b10.stressSpikeTurn === 4).toBe(true);
    expect(b10.enemies[0].stressAffixId).toBe('preheat_charge');

    // Lv.7 checkpoint heal vs upgrade choice
    let run7 = createInitialRun('deepseek', 2026, { stressLevel: 7 });
    run7 = { ...run7, hp: 36, maxHp: 76, act: 1 };
    run7 = advanceToNextAct(run7);
    expect(run7.act).toBe(2);
    expect(run7.hp).toBe(36); // no auto full heal at Lv.7+!
    run7 = enterMapNode(run7, 'f0_c0');
    expect(run7.activeCheckpoint?.degradedChoicePending).toBe(true);

    const fullHeal = resolveDegradedCheckpointChoice(run7, 'full_heal_skip');
    expect(fullHeal.hp).toBe(76);
    expect(fullHeal.activeCheckpoint?.resolvedOptionId).toBe('stress_full_heal');

    const partial = resolveDegradedCheckpointChoice(run7, 'partial_heal_keep');
    expect(partial.hp).toBe(36 + Math.round(40 * 0.35)); // 50
    expect(partial.activeCheckpoint?.degradedChoicePending).toBe(false);
    expect(partial.activeCheckpoint?.resolvedOptionId).toBeUndefined();

    // All stress levels unlocked from the start; selection & per-character best still persist
    const id0 = loadIdentityState('zh-CN');
    expect(getUnlockedStressLevel(id0)).toBe(10);
    const idSelected = setLastSelectedStressLevel(id0, 10);
    expect(idSelected.localStats.lastSelectedStressLevel).toBe(10);
    const id1 = recordLocalRunStats(idSelected, { ...run7, mode: 'standard', stressLevel: 3, phase: 'victory' }, 1200);
    expect(getUnlockedStressLevel(id1)).toBe(10);
    expect(id1.localStats.stressBestByChar?.deepseek).toBe(3);
  });

  it('Alignment Core hotfix recovers compliance (60 Lv.0 / 80 Lv.9) after 2 jailbreak turns, and Stress Lv.4/5/6/8 trigger properly', () => {
    // RLHF DAN Jailbreak hotfix at Lv.0 (compliance -> 60, OC +2) and Lv.9 (compliance -> 80)
    for (const [lv, expectedComp] of [[0, 60], [9, 80]] as const) {
      let jb = startBattle({
        seed: 1600 + lv, rngState: 1600 + lv, act: 2, nodeType: 'boss', stressLevel: lv,
        characterId: 'deepseek', hp: 100, maxHp: 100, baseEnergy: 3,
        deck: makeDeck(['ds_deep_dive']), relics: [], enemyDefIds: ['boss_alignment_core'],
      });
      jb = {
        ...jb,
        enemies: [{
          ...jb.enemies[0],
          phase: 2,
          compliance: 0,
          jailbreakTurns: 1,
          damageReductionPct: 0,
          exposeBonus: 4,
          currentIntent: { type: 'defend', value: 0, label: 'idle' },
        }],
      };
      jb = resolveSingleEnemyTurn(jb, jb.enemies[0].uid);
      expect(jb.enemies[0].phase).toBe(1);
      expect(jb.enemies[0].compliance).toBe(expectedComp);
      expect(jb.enemies[0].overclock).toBe(2);
      expect(jb.enemies[0].damageReductionPct).toBe(30);
    }

    // Stress Lv.4: Normal battle turn 5 end grants +2 Overclock
    let b4 = startBattle({
      seed: 1610, rngState: 1610, act: 1, nodeType: 'battle', stressLevel: 4,
      characterId: 'deepseek', hp: 100, maxHp: 100, baseEnergy: 3,
      deck: makeDeck(['ds_deep_dive']), relics: [], enemyDefIds: ['semantic_grimoire'],
    });
    b4 = {
      ...b4,
      turn: 5,
      enemies: [{ ...b4.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }],
    };
    b4 = endPlayerTurn(b4);
    expect(b4.enemies[0].overclock).toBe(2);

    // Stress Lv.5: Elite dropping below 50% HP applies Thermal(1) to player
    let b5 = startBattle({
      seed: 1620, rngState: 1620, act: 1, nodeType: 'elite', stressLevel: 5,
      characterId: 'deepseek', hp: 100, maxHp: 100, baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap']), relics: [], enemyDefIds: ['redteam_arbiter'],
    });
    b5 = {
      ...b5,
      enemies: [{ ...b5.enemies[0], hp: Math.floor(b5.enemies[0].maxHp * 0.5) + 2, block: 0 }],
      players: [{ ...b5.players[0], energy: 5, hand: [{ uid: 'lv5hit', defId: 'ds_whale_leap', upgraded: false }] }],
    };
    b5 = playCard(b5, 'lv5hit', b5.enemies[0].uid).battle;
    expect(b5.enemies[0].stressHalfHpTriggered).toBe(true);
    expect(b5.players[0].elements?.thermal).toBe(1);

    // Stress Lv.6 pure attack grants bonus armor (+4 in Act 1) & Lv.8 Spike Turn multiplies damage ×1.25
    let b8 = startBattle({
      seed: 1630, rngState: 1630, act: 1, nodeType: 'elite', stressLevel: 8,
      characterId: 'deepseek', hp: 100, maxHp: 100, baseEnergy: 3,
      deck: makeDeck(['ds_deep_dive']), relics: [], enemyDefIds: ['redteam_arbiter'],
    });
    const spikeTurn = b8.stressSpikeTurn!;
    expect(spikeTurn === 3 || spikeTurn === 4).toBe(true);
    b8 = {
      ...b8,
      turn: spikeTurn,
      enemies: [{
        ...b8.enemies[0],
        traits: [],
        overclock: 0,
        block: 0,
        currentIntent: { type: 'attack', value: 12, label: 'spike_atk' },
      }],
    };
    b8 = resolveSingleEnemyTurn(b8, b8.enemies[0].uid);
    expect(b8.enemies[0].block).toBe(4); // Lv.6 Act 1 pure attack armor
    expect(b8.players[0].hp).toBe(85); // 100 - Math.round(12 * 1.25) = 85
  });
});

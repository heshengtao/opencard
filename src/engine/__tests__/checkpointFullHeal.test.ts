import { describe, expect, it } from 'vitest';
import {
  advanceToNextAct,
  chooseCheckpointOption,
  continueRunIntoEndless,
  createInitialRun,
  enterMapNode,
  finalizeBattleIfEnded,
  finishRewardToMap,
} from '../run';
import { startBattle, startCoopBattle } from '../battle';
import { applyCoopAction, createCoopRoomState, joinCoopRoom } from '../coop';
import { CHECKPOINT_OPTIONS, getCheckpointOptionDef } from '../data/checkpoints';
import { localizeCheckpointOption } from '../../i18n';

function makeCpRun(hp: number, maxHp = 76) {
  const base = enterMapNode(createInitialRun('deepseek', 909), 'f0_c0');
  return {
    ...base,
    hp,
    maxHp,
    deck: base.deck.map((c) => ({ ...c, upgraded: false })),
    activeCheckpoint: {
      ...base.activeCheckpoint!,
      pioneerId: 'backprop_forge' as const,
      options: [{ id: 'b1_loss_calibration', slot: 1 as const }],
    },
  };
}

describe('Chapter clear full-HP restore & full-HP checkpoint options', () => {
  it('advanceToNextAct restores full HP instead of 75% of missing HP (and endless wrap/continue too)', () => {
    const run = createInitialRun('deepseek', 2026);
    const low = { ...run, act: 2 as const, hp: 7, maxHp: 76, phase: 'map' as const };
    const next = advanceToNextAct(low);
    expect(next.act).toBe(3);
    expect(next.hp).toBe(76);

    const loopWrap = advanceToNextAct({ ...low, mode: 'endless', act: 3 as const, loop: 1, hp: 11 });
    expect(loopWrap.loop).toBe(2);
    expect(loopWrap.act).toBe(1);
    expect(loopWrap.hp).toBe(76);

    const stdVictory = { ...run, act: 3 as const, hp: 9, maxHp: 76, phase: 'victory' as const };
    const cont = continueRunIntoEndless(stdVictory);
    expect(cont.hp).toBe(76);
    expect(cont.mode).toBe('endless');
  });

  it('solo boss reward -> finishRewardToMap arrives at Act 2 Floor-0 checkpoint at FULL HP with exact preview', () => {
    const run0 = createInitialRun('deepseek', 777);
    const b = startBattle({
      seed: 777,
      rngState: run0.rngState,
      act: 1,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 70,
      maxHp: 76,
      baseEnergy: 3,
      deck: run0.deck,
      relics: ['deep_weights'],
      enemyDefIds: ['boss_429'],
    });
    let r = finalizeBattleIfEnded({
      ...run0,
      hp: 70,
      phase: 'battle',
      battle: { ...b, status: 'victory' },
    });
    expect(r.phase).toBe('reward');
    expect(r.reward?.isBossReward).toBe(true);
    // Exact missing HP at victory time (6), not old max(20, round(6*0.75)) = 20.
    expect(r.reward?.nextActHealPreview).toBe(Math.max(0, r.maxHp - r.hp));

    r = finishRewardToMap(r);
    expect(r.act).toBe(2);
    expect(r.phase).toBe('map');
    expect(r.hp).toBe(r.maxHp);

    r = enterMapNode(r, 'f0_c0');
    expect(r.phase).toBe('checkpoint');
    expect(r.hp).toBe(r.maxHp);
  });

  it('co-op boss victory entering next Act restores FULL HP to every member run', () => {
    const p1 = { playerId: 'p1', displayName: 'P1', authType: 'guest' as const };
    const p2 = { playerId: 'p2', displayName: 'P2', authType: 'guest' as const };
    let room = createCoopRoomState('BOSS42', p1, true, 1234);
    room = joinCoopRoom(room, p2).state;

    const r1 = createInitialRun('deepseek', 101);
    const r2 = createInitialRun('deepseek', 202);
    let b = startCoopBattle({
      seed: 1234,
      rngState: 1234,
      act: 1,
      nodeType: 'boss',
      hpScale: 1,
      enemyDefIds: ['boss_429'],
      players: [
        { playerId: 'p1', name: 'P1', characterId: 'deepseek', hp: 40, maxHp: 76, baseEnergy: 5, deck: r1.deck, relics: ['deep_weights'] },
        { playerId: 'p2', name: 'P2', characterId: 'deepseek', hp: 10, maxHp: 76, baseEnergy: 5, deck: r2.deck, relics: ['deep_weights'] },
      ],
    });
    const lethal = { uid: 'p1_lethal', defId: 'ds_whale_leap', upgraded: true };
    b = {
      ...b,
      enemies: b.enemies.map((e) => ({ ...e, hp: 1, block: 0, alive: true, negateHits: 0, traits: [] })),
      players: b.players.map((pl, idx) => (idx === 0 ? { ...pl, energy: 5, maxEnergy: 5, hand: [lethal, ...pl.hand.slice(0, 2)] } : pl)),
    };
    room = {
      ...room,
      phase: 'battle',
      act: 1,
      battle: b,
      playerRuns: {
        p1: { ...r1, hp: 40, phase: 'battle', battle: b },
        p2: { ...r2, hp: 10, phase: 'battle', battle: b },
      },
    };

    const next = applyCoopAction(room, 'p1', {
      type: 'play_card',
      cardUid: 'p1_lethal',
      targetEnemyUid: b.enemies[0].uid,
    });
    expect(next.act).toBe(2);
    expect(next.playerRuns.p1.hp).toBe(next.playerRuns.p1.maxHp);
    expect(next.playerRuns.p2.hp).toBe(next.playerRuns.p2.maxHp);
  });

  it('b1_loss_calibration is now non-heal gradient preheat: +6 Max HP and 2 random refinements (never +18 HP heal)', () => {
    const full = chooseCheckpointOption(makeCpRun(76, 76), 'b1_loss_calibration');
    expect(full.maxHp).toBe(82);
    expect(full.hp).toBe(82);
    expect(full.deck.filter((c) => c.upgraded).length).toBe(2);

    // Even if exercised below max HP, it must NOT run the old instant +18 HP heal:
    // expected HP = min(82, 40 + 6) = 46 (old heal produced 58).
    const hurt = chooseCheckpointOption(makeCpRun(40, 76), 'b1_loss_calibration');
    expect(hurt.maxHp).toBe(82);
    expect(hurt.hp).toBe(46);
    expect(hurt.deck.filter((c) => c.upgraded).length).toBe(2);
    expect(hurt.activeCheckpoint?.resolvedOptionId).toBe('b1_loss_calibration');
  });

  it('localized checkpoint texts and pool contain no instant current-HP heal benefit', () => {
    const def = getCheckpointOptionDef('b1_loss_calibration');
    expect(def.name).toBe('反向梯度预热');
    expect(def.benefitTemplate).not.toContain('恢复');
    expect(def.benefitTemplate).toContain('最大生命 +6');
    expect(def.benefitTemplate).toContain('精炼');

    const en = localizeCheckpointOption(def, 'en');
    expect(en.name).toBe('Backprop Preheat');
    expect(en.benefitTemplate).not.toMatch(/Restore\s+18\s+HP/i);
    expect(en.benefitTemplate).toMatch(/Max HP|Refine/i);

    for (const opt of Object.values(CHECKPOINT_OPTIONS)) {
      const ben = opt.benefitTemplate;
      expect(ben).not.toMatch(/立刻恢复\s*\d+\s*点生命|立即恢复\s*\d+\s*点生命/);
    }
  });
});

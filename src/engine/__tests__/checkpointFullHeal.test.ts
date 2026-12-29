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

function makeCpRun(pioneerId: 'turing_spark' | 'backprop_forge', optionId: string, slot: 1 | 2 | 3, hp: number, maxHp = 76) {
  const base = enterMapNode(createInitialRun('deepseek', 909), 'f0_c0');
  return {
    ...base,
    hp,
    maxHp,
    deck: base.deck.map((c) => ({ ...c, upgraded: false })),
    activeCheckpoint: {
      ...base.activeCheckpoint!,
      pioneerId,
      options: [{ id: optionId, slot }],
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

  it('t1_undecidable_prune and b3_checkpoint_restore never grant instant current-HP heal', () => {
    const pruneRun = makeCpRun('turing_spark', 't1_undecidable_prune', 1, 40, 76);
    const chosenUid = pruneRun.deck[0].uid;
    const chosenKind = pruneRun.deck[0].defId;
    const pruned = chooseCheckpointOption(pruneRun, 't1_undecidable_prune', {
      selectedCardUids: [chosenUid],
    });
    expect(pruned.hp).toBe(40);
    expect(pruned.deck.length).toBe(pruneRun.deck.length - 1);
    expect(pruned.deck.some((c) => c.uid === chosenUid)).toBe(false);
    expect(pruned.deck.filter((c) => c.upgraded).length).toBe(1);
    expect(chosenKind).toBeTruthy();

    const retryRun = makeCpRun('backprop_forge', 'b3_checkpoint_restore', 3, 50, 76);
    const afterRetry = chooseCheckpointOption(retryRun, 'b3_checkpoint_restore');
    expect(afterRetry.hp).toBe(50);
    expect(afterRetry.relics).toContain('cp_checkpoint_restore');
    expect(afterRetry.activeCheckpoint?.resolvedOptionId).toBe('b3_checkpoint_restore');
  });

  it('all 54 localized checkpoint texts contain no instant current-HP heal benefit', () => {
    expect(Object.keys(CHECKPOINT_OPTIONS).length).toBe(54);
    for (const opt of Object.values(CHECKPOINT_OPTIONS)) {
      expect(opt.benefitTemplate).not.toMatch(/立刻恢复\s*\d+\s*点生命|立即恢复\s*\d+\s*点生命|恢复\s*\d+\s*点生命/);
      const en = localizeCheckpointOption(opt, 'en');
      expect(en.benefitTemplate).not.toMatch(/Restore\s+\d+\s+HP|Heal\s+\d+\s+HP/i);
    }
    const def = getCheckpointOptionDef('t1_undecidable_prune');
    expect(def.name).toBe('停机裁剪');
    expect(localizeCheckpointOption(def, 'en').name).toBe('Halt Pruning');
  });
});

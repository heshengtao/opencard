import { describe, expect, it } from 'vitest';
import {
  applyCoopAction,
  createCoopRoomState,
  getCoopEnemyHpScale,
  joinCoopRoom,
  leaveCoopRoom,
  pruneExpiredCardQueue,
} from '../coop';
import {
  assistCoopAlly,
  playCardForPlayer,
  rebootCoopAlly,
  resolveCoopEnemyPhase,
  startCoopBattle,
} from '../battle';
import { getSelectableNodeIds } from '../map';
import { createInitialRun } from '../run';
import type { CoopPlayerProfile } from '../../shared/coopTypes';

function makeProfile(id: string, name?: string): CoopPlayerProfile {
  return {
    playerId: id,
    displayName: name ?? id.toUpperCase(),
    authType: 'guest',
    avatarUrl: null,
  };
}

function makeTwoPlayerReadyRoom() {
  let state = createCoopRoomState('EV1234', makeProfile('p1', '蓝鲸测手'), true, 2026);
  const joined = joinCoopRoom(state, makeProfile('p2', '金鲸测手'));
  expect(joined.ok).toBe(true);
  state = joined.state;
  state = applyCoopAction(state, 'p1', { type: 'select_char', characterId: 'deepseek' });
  state = applyCoopAction(state, 'p2', { type: 'select_char', characterId: 'deepseek' });
  state = applyCoopAction(state, 'p1', { type: 'toggle_ready' });
  state = applyCoopAction(state, 'p2', { type: 'toggle_ready' });
  return state;
}

function enterFirstBattle(state: ReturnType<typeof createCoopRoomState>) {
  // Floor 0 starts at checkpoint node (f0_c0); clear it first so Floor 1 battles unlock
  const f0 = getSelectableNodeIds(state.map, state.currentNodeId);
  const f0Node = state.map.find((n) => f0.includes(n.id));
  if (f0Node && f0Node.type !== 'battle') {
    state = applyCoopAction(state, 'p1', { type: 'vote_node', nodeId: f0Node.id });
    state = applyCoopAction(state, 'p2', { type: 'vote_node', nodeId: f0Node.id });
    state = applyCoopAction(state, 'p1', { type: 'finish_node' });
    state = applyCoopAction(state, 'p2', { type: 'finish_node' });
  }
  const selectable = getSelectableNodeIds(state.map, state.currentNodeId);
  const battleNode = state.map.find(
    (n) => selectable.includes(n.id) && n.type === 'battle'
  );
  const nodeId = battleNode?.id ?? selectable[0];
  state = applyCoopAction(state, 'p1', { type: 'vote_node', nodeId });
  expect(state.phase).toBe('map');
  state = applyCoopAction(state, 'p2', { type: 'vote_node', nodeId });
  return state;
}

describe('Co-op room lifecycle & staging', () => {
  it('supports up to 4 players simultaneously selecting DeepSeek and rejects a 5th player', () => {
    let state = createCoopRoomState('EV9999', makeProfile('p1'), true, 42);
    expect(joinCoopRoom(state, makeProfile('p2')).ok).toBe(true);
    state = joinCoopRoom(state, makeProfile('p2')).state;
    state = joinCoopRoom(state, makeProfile('p3')).state;
    state = joinCoopRoom(state, makeProfile('p4')).state;
    expect(state.members).toHaveLength(4);
    expect(state.members.every((m) => m.characterId === 'deepseek')).toBe(true);

    const fifth = joinCoopRoom(state, makeProfile('p5'));
    expect(fifth.ok).toBe(false);
    expect(fifth.error).toBe('room_full');

    // Reconnecting an existing member succeeds even when full
    const rejoin = joinCoopRoom(state, makeProfile('p2', '重连玩家'));
    expect(rejoin.ok).toBe(true);
    expect(rejoin.state.members.find((m) => m.playerId === 'p2')?.displayName).toBe('重连玩家');
  });

  it('reassigns host on leave in staging and marks disconnected mid-run', () => {
    let state = makeTwoPlayerReadyRoom();
    const afterLeaveStaging = leaveCoopRoom(state, 'p1');
    expect(afterLeaveStaging.members).toHaveLength(1);
    expect(afterLeaveStaging.hostPlayerId).toBe('p2');

    // Mid-run disconnect keeps member slot but sets connected=false
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    expect(state.phase).toBe('map');
    const afterLeaveRun = leaveCoopRoom(state, 'p2');
    expect(afterLeaveRun.members).toHaveLength(2);
    expect(afterLeaveRun.members.find((m) => m.playerId === 'p2')?.connected).toBe(false);
  });

  it('requires all joined members ready and host authority to start_run', () => {
    let state = createCoopRoomState('EV0001', makeProfile('p1'), true, 100);
    state = joinCoopRoom(state, makeProfile('p2')).state;
    state = applyCoopAction(state, 'p1', { type: 'toggle_ready' });

    // Not all ready
    expect(applyCoopAction(state, 'p1', { type: 'start_run' }).phase).toBe('staging');

    // Non-host cannot start even when everyone ready
    state = applyCoopAction(state, 'p2', { type: 'toggle_ready' });
    expect(applyCoopAction(state, 'p2', { type: 'start_run' }).phase).toBe('staging');

    // Host starts with 2P
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    expect(state.phase).toBe('map');
    expect(Object.keys(state.playerRuns)).toEqual(['p1', 'p2']);

    // Also works with 4P
    let four = createCoopRoomState('EV0004', makeProfile('p1'), true, 104);
    for (const id of ['p2', 'p3', 'p4']) {
      four = joinCoopRoom(four, makeProfile(id)).state;
    }
    for (const id of ['p1', 'p2', 'p3', 'p4']) {
      four = applyCoopAction(four, id, { type: 'toggle_ready' });
    }
    four = applyCoopAction(four, 'p1', { type: 'start_run' });
    expect(four.phase).toBe('map');
    expect(four.members).toHaveLength(4);
    expect(Object.keys(four.playerRuns)).toHaveLength(4);
  });
});

describe('Co-op scaling, simultaneous battle, assist, reboot & FIFO queue', () => {
  it('scales enemy HP monotonically by player count', () => {
    expect(getCoopEnemyHpScale(1)).toBe(1.0);
    expect(getCoopEnemyHpScale(2)).toBe(1.75);
    expect(getCoopEnemyHpScale(3)).toBe(2.45);
    expect(getCoopEnemyHpScale(4)).toBe(3.15);

    const run = createInitialRun('deepseek', 77);
    const b1 = startCoopBattle({
      seed: 77,
      rngState: 77,
      act: 1,
      nodeType: 'battle',
      hpScale: getCoopEnemyHpScale(1),
      enemyDefIds: ['en_overheat_fan'],
      players: [
        {
          playerId: 'p1',
          name: 'P1',
          characterId: 'deepseek',
          hp: run.hp,
          maxHp: run.maxHp,
          baseEnergy: run.baseEnergy,
          deck: run.deck,
          relics: run.relics,
        },
      ],
    });
    const b2 = startCoopBattle({
      seed: 77,
      rngState: 77,
      act: 1,
      nodeType: 'battle',
      hpScale: getCoopEnemyHpScale(2),
      enemyDefIds: ['en_overheat_fan'],
      players: [
        {
          playerId: 'p1',
          name: 'P1',
          characterId: 'deepseek',
          hp: run.hp,
          maxHp: run.maxHp,
          baseEnergy: run.baseEnergy,
          deck: run.deck,
          relics: run.relics,
        },
        {
          playerId: 'p2',
          name: 'P2',
          characterId: 'deepseek',
          hp: run.hp,
          maxHp: run.maxHp,
          baseEnergy: run.baseEnergy,
          deck: run.deck,
          relics: run.relics,
        },
      ],
    });
    expect(b2.enemies[0].maxHp).toBe(Math.round(b1.enemies[0].maxHp * 1.75));
    expect(b2.coopHpScale).toBe(1.75);
  });

  it('preserves player slots when playing cards simultaneously and builds FIFO cardQueue', () => {
    let state = makeTwoPlayerReadyRoom();
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    state = enterFirstBattle(state);
    expect(state.phase).toBe('battle');
    expect(state.battle).not.toBeNull();

    const b0 = state.battle!;
    const p1Card =
      b0.players[0].hand.find((c) => !c.defId.startsWith('coop_')) ?? b0.players[0].hand[0];
    const p2Card =
      b0.players[1].hand.find((c) => !c.defId.startsWith('coop_')) ?? b0.players[1].hand[0];
    const enemyUid = b0.enemies[0].uid;

    // Play P1 card, then P2 card
    state = applyCoopAction(state, 'p1', {
      type: 'play_card',
      cardUid: p1Card.uid,
      targetEnemyUid: enemyUid,
    });
    expect(state.battle!.players[0].id).toBe('p1');
    expect(state.battle!.players[1].id).toBe('p2');
    expect(state.cardQueue).toHaveLength(1);
    expect(state.cardQueue[0].slot).toBe(0);

    state = applyCoopAction(state, 'p2', {
      type: 'play_card',
      cardUid: p2Card.uid,
      targetEnemyUid: enemyUid,
    });
    // Ensure slot order is STILL p1 then p2 after P2 played!
    expect(state.battle!.players[0].id).toBe('p1');
    expect(state.battle!.players[1].id).toBe('p2');
    expect(state.cardQueue).toHaveLength(2);
    expect(state.cardQueue[0].slot).toBe(0);
    expect(state.cardQueue[1].slot).toBe(1);
    expect(state.cardQueue[0].seq).toBeLessThan(state.cardQueue[1].seq);
  });

  it('prunes expired resolved entries from cardQueue while keeping fresh FIFO entries', () => {
    const base = createCoopRoomState('PRUNE1', {
      playerId: 'p1',
      displayName: 'Host',
      authType: 'guest',
    });
    const now = 100_000;
    const withEntries = {
      ...base,
      cardQueue: [
        {
          seq: 1,
          slot: 0,
          playerName: 'P1',
          defId: 'ds_whale_leap',
          cardName: '鲸跃',
          cost: 1,
          upgraded: false,
          summary: '',
          timestamp: now - 6000,
        },
        {
          seq: 2,
          slot: 1,
          playerName: 'P2',
          defId: 'ds_open_slash',
          cardName: '开源斩击',
          cost: 1,
          upgraded: false,
          summary: '',
          timestamp: now - 1200,
        },
        {
          seq: 3,
          slot: 2,
          playerName: 'P3',
          defId: 'ds_r1_think',
          cardName: 'R1 深思',
          cost: 1,
          upgraded: false,
          summary: '',
          timestamp: now - 200,
        },
      ],
      nextQueueSeq: 4,
    };
    const pruned = pruneExpiredCardQueue(withEntries, now);
    expect(pruned.cardQueue.map((e) => e.seq)).toEqual([2, 3]);
  });

  it('supports assist (+8 block, 1 energy, once/turn), reboot (revive at 30% HP), and defeat only when all downed', () => {
    const run = createInitialRun('deepseek', 55);
    let battle = startCoopBattle({
      seed: 55,
      rngState: 55,
      act: 1,
      nodeType: 'battle',
      hpScale: getCoopEnemyHpScale(2),
      enemyDefIds: ['en_overheat_fan'],
      players: [
        {
          playerId: 'p1',
          name: 'P1',
          characterId: 'deepseek',
          hp: run.hp,
          maxHp: 80,
          baseEnergy: 3,
          deck: run.deck,
          relics: run.relics,
        },
        {
          playerId: 'p2',
          name: 'P2',
          characterId: 'deepseek',
          hp: run.hp,
          maxHp: 80,
          baseEnergy: 3,
          deck: run.deck,
          relics: run.relics,
        },
      ],
    });

    // Assist ally once per turn
    const p1EnergyBefore = battle.players[0].energy;
    const p2BlockBefore = battle.players[1].block;
    const assist1 = assistCoopAlly(battle, 0, 1);
    expect(assist1.ok).toBe(true);
    battle = assist1.battle;
    expect(battle.players[0].energy).toBe(p1EnergyBefore - 1);
    expect(battle.players[1].block).toBe(p2BlockBefore + 8);
    expect(assistCoopAlly(battle, 0, 1).ok).toBe(false);

    // Downed ally doesn't end battle; reboot restores 30% HP + 6 block for 2 energy
    battle = {
      ...battle,
      players: [
        { ...battle.players[0], energy: 3 },
        { ...battle.players[1], hp: 0, block: 0 },
      ],
    };
    const reb = rebootCoopAlly(battle, 0, 1);
    expect(reb.ok).toBe(true);
    battle = reb.battle;
    expect(battle.players[0].energy).toBe(1);
    expect(battle.players[1].hp).toBe(Math.round(80 * 0.3));
    expect(battle.players[1].block).toBe(6);

    // Ensure slot swap works cleanly on direct playCardForPlayer too
    const p2Card = battle.players[1].hand[0];
    if (p2Card) {
      const res = playCardForPlayer(battle, 1, p2Card.uid, battle.enemies[0].uid);
      expect(res.battle.players[0].id).toBe('p1');
      expect(res.battle.players[1].id).toBe('p2');
    }

    // Battle becomes defeat only when ALL players are at 0 HP
    const allDown = resolveCoopEnemyPhase({
      ...battle,
      players: battle.players.map((p) => ({ ...p, hp: 0 })),
    });
    expect(allDown.players.every((p) => p.hp <= 0)).toBe(true);
    expect(allDown.status).toBe('defeat');
  });

  it('follows Slay the Spire 2 co-op death rules: partial death continues battle, auto-advances if survivors ended turn, and dead allies revive on victory', () => {
    let state = makeTwoPlayerReadyRoom();
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    state = enterFirstBattle(state);
    expect(state.phase).toBe('battle');

    const maxHp0 = state.battle!.players[0].maxHp;
    // Kill P1 while P2 stays alive
    state = {
      ...state,
      battle: {
        ...state.battle!,
        players: [
          { ...state.battle!.players[0], hp: 0, block: 0 },
          { ...state.battle!.players[1], hp: 40, block: 0 },
        ],
      },
    };

    // Enemy phase with only P1 dead must keep battle ongoing and target only alive P2
    const afterEnemy = resolveCoopEnemyPhase(state.battle!);
    expect(afterEnemy.status).toBe('ongoing');
    const targets = Object.values(afterEnemy.coopEnemyTargets ?? {});
    expect(targets.every((t) => t === 1)).toBe(true);

    // Only P2 ending turn resolves the turn without waiting for dead P1
    const turnBefore = state.battle!.turn;
    state = applyCoopAction(state, 'p2', { type: 'toggle_end_turn' });
    if (state.phase === 'battle' && state.battle) {
      expect(state.battle.turn).toBe(turnBefore + 1);
      expect(state.battle.players[0].hp).toBe(0);
    }

    // P2 wins the battle while P1 is still at 0 HP -> P1 automatically revives at 25% maxHp and gets rewards
    const nearWinBattle = {
      ...state.battle!,
      players: [
        { ...state.battle!.players[0], hp: 0, block: 0 },
        {
          ...state.battle!.players[1],
          hp: 35,
          energy: 3,
          hand: [{ uid: 'win_strike', defId: 'ds_whale_leap', upgraded: false }],
        },
      ],
      enemies: state.battle!.enemies.map((e, i) => ({
        ...e,
        hp: i === 0 ? 1 : 0,
        alive: i === 0,
        block: 0,
      })),
    };
    let winState: ReturnType<typeof createCoopRoomState> = {
      ...state,
      phase: 'battle',
      battle: nearWinBattle,
    };
    winState = applyCoopAction(winState, 'p2', {
      type: 'play_card',
      cardUid: 'win_strike',
      targetEnemyUid: nearWinBattle.enemies[0].uid,
    });
    expect(winState.phase).toBe('node');
    expect(winState.playerRuns.p1.hp).toBe(Math.max(1, Math.round(maxHp0 * 0.25)));
    expect(winState.playerRuns.p1.phase).toBe('reward');
    expect(winState.playerRuns.p1.reward).not.toBeNull();
    expect(winState.playerRuns.p2.phase).toBe('reward');

    // All players dead -> defeat
    const allDeadRoom = {
      ...state,
      phase: 'battle' as const,
      battle: {
        ...state.battle!,
        status: 'ongoing' as const,
        players: state.battle!.players.map((p) => ({ ...p, hp: 0, block: 0 })),
      },
    };
    const defeated = resolveCoopEnemyPhase(allDeadRoom.battle);
    expect(defeated.status).toBe('defeat');
  });

  it('resolves enemy phase only when all alive connected players end turn', () => {
    let state = makeTwoPlayerReadyRoom();
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    state = enterFirstBattle(state);
    expect(state.phase).toBe('battle');
    expect(state.battle!.turn).toBe(1);

    // Only P1 ends turn -> still turn 1
    state = applyCoopAction(state, 'p1', { type: 'toggle_end_turn' });
    expect(state.battle!.turn).toBe(1);
    expect(state.battle!.coopEndedTurn?.[0]).toBe(true);

    // P2 ends turn -> resolves enemy phase and advances to turn 2 (clearing queue & ended flags)
    state = applyCoopAction(state, 'p2', { type: 'toggle_end_turn' });
    if (state.phase === 'battle' && state.battle) {
      expect(state.battle.turn).toBe(2);
      expect(state.battle.coopEndedTurn).toEqual({});
      expect(state.cardQueue).toEqual([]);
    }
  });

  it('supports non-blocking pre-voting after finish_node and democratic majority / tie-random voting (no host privilege)', () => {
    // 1. Pre-voting from finished node + 2P unanimous auto-enter when teammate finishes
    let state = makeTwoPlayerReadyRoom();
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    const f0Id = getSelectableNodeIds(state.map, state.currentNodeId)[0];
    state = applyCoopAction(state, 'p1', { type: 'vote_node', nodeId: f0Id });
    state = applyCoopAction(state, 'p2', { type: 'vote_node', nodeId: f0Id });
    expect(state.phase).toBe('node');

    const f1Selectable = getSelectableNodeIds(state.map, state.currentNodeId);
    expect(f1Selectable.length).toBeGreaterThanOrEqual(2);
    const nA = f1Selectable[0];
    const nB = f1Selectable[1];

    // P1 finishes checkpoint early and immediately pre-votes nA while P2 is still inside node
    state = applyCoopAction(state, 'p1', { type: 'finish_node' });
    expect(state.phase).toBe('node');
    state = applyCoopAction(state, 'p1', { type: 'vote_node', nodeId: nA });
    expect(state.mapVotes.p1).toBe(nA);
    // Unfinished P2 cannot vote yet
    state = applyCoopAction(state, 'p2', { type: 'vote_node', nodeId: nB });
    expect(state.mapVotes.p2).toBeUndefined();

    // P2 finishes checkpoint -> back to map, preserving P1's vote!
    state = applyCoopAction(state, 'p2', { type: 'finish_node' });
    expect(state.phase).toBe('map');
    expect(state.mapVotes.p1).toBe(nA);

    // 2P tie (1 vs 1) -> everyone voted -> randomly enters either nA or nB!
    state = applyCoopAction(state, 'p2', { type: 'vote_node', nodeId: nB });
    expect(['battle', 'node']).toContain(state.phase);
    expect([nA, nB]).toContain(state.currentNodeId);

    // 2. 3P strict majority (2/3) enters immediately without waiting for P3
    let three = createCoopRoomState('EV0003', makeProfile('p1'), true, 303);
    three = joinCoopRoom(three, makeProfile('p2')).state;
    three = joinCoopRoom(three, makeProfile('p3')).state;
    for (const id of ['p1', 'p2', 'p3']) three = applyCoopAction(three, id, { type: 'toggle_ready' });
    three = applyCoopAction(three, 'p1', { type: 'start_run' });
    // Clear Floor 0 checkpoint
    const cp3 = getSelectableNodeIds(three.map, three.currentNodeId)[0];
    three = applyCoopAction(three, 'p1', { type: 'vote_node', nodeId: cp3 });
    three = applyCoopAction(three, 'p2', { type: 'vote_node', nodeId: cp3 }); // 2/3 majority!
    expect(three.phase).toBe('node');
    for (const id of ['p1', 'p2', 'p3']) three = applyCoopAction(three, id, { type: 'finish_node' });
    expect(three.phase).toBe('map');
    const f1Three = getSelectableNodeIds(three.map, three.currentNodeId);
    three = applyCoopAction(three, 'p1', { type: 'vote_node', nodeId: f1Three[0] });
    expect(three.phase).toBe('map');
    three = applyCoopAction(three, 'p2', { type: 'vote_node', nodeId: f1Three[0] }); // 2/3 majority!
    expect(three.currentNodeId).toBe(f1Three[0]);
    expect(['battle', 'node']).toContain(three.phase);

    // 3. 4P unique plurality when everyone votes (2-1-1) picks the 2-vote node
    let four = createCoopRoomState('EV0044', makeProfile('p1'), true, 404);
    for (const id of ['p2', 'p3', 'p4']) four = joinCoopRoom(four, makeProfile(id)).state;
    for (const id of ['p1', 'p2', 'p3', 'p4']) four = applyCoopAction(four, id, { type: 'toggle_ready' });
    four = applyCoopAction(four, 'p1', { type: 'start_run' });
    const cp4 = getSelectableNodeIds(four.map, four.currentNodeId)[0];
    four = applyCoopAction(four, 'p1', { type: 'vote_node', nodeId: cp4 });
    four = applyCoopAction(four, 'p2', { type: 'vote_node', nodeId: cp4 });
    expect(four.phase).toBe('map'); // 2/4 is NOT strictly > half!
    four = applyCoopAction(four, 'p3', { type: 'vote_node', nodeId: cp4 });
    expect(four.phase).toBe('node'); // 3/4 IS strictly > half!
    for (const id of ['p1', 'p2', 'p3', 'p4']) four = applyCoopAction(four, id, { type: 'finish_node' });
    const f1Four = getSelectableNodeIds(four.map, four.currentNodeId);
    if (f1Four.length >= 3) {
      four = applyCoopAction(four, 'p1', { type: 'vote_node', nodeId: f1Four[0] });
      four = applyCoopAction(four, 'p2', { type: 'vote_node', nodeId: f1Four[1] });
      four = applyCoopAction(four, 'p3', { type: 'vote_node', nodeId: f1Four[1] });
      expect(four.phase).toBe('map'); // 2/4 not yet > half
      four = applyCoopAction(four, 'p4', { type: 'vote_node', nodeId: f1Four[2] });
      expect(four.currentNodeId).toBe(f1Four[1]); // plurality wins (2-1-1)
    }
  });

  it('routes targetAllySlot through play_card actions and settles support on the chosen teammate', () => {
    let state = makeTwoPlayerReadyRoom();
    state = applyCoopAction(state, 'p1', { type: 'start_run' });
    state = enterFirstBattle(state);
    expect(state.phase).toBe('battle');
    const battle = state.battle!;
    const p2BlockBefore = battle.players[1].block;
    const p1HandUid = 'qa_coop_shield';
    state = {
      ...state,
      battle: {
        ...battle,
        players: [
          {
            ...battle.players[0],
            energy: 4,
            hand: [
              { uid: p1HandUid, defId: 'coop_shield_link', upgraded: false },
              ...battle.players[0].hand,
            ],
          },
          battle.players[1],
        ],
      },
    };

    // Missing target must not silently fall back to the first teammate.
    const noTarget = applyCoopAction(state, 'p1', { type: 'play_card', cardUid: p1HandUid });
    expect(noTarget.battle!.players[1].block).toBe(p2BlockBefore);
    expect(noTarget.battle!.players[0].hand.some((c) => c.uid === p1HandUid)).toBe(true);

    const played = applyCoopAction(state, 'p1', {
      type: 'play_card',
      cardUid: p1HandUid,
      targetAllySlot: 1,
    });
    expect(played.battle!.players[1].block).toBe(p2BlockBefore + 12);
    expect(played.battle!.players[0].energy).toBe(3);
    expect(played.cardQueue.at(-1)?.defId).toBe('coop_shield_link');
    expect(played.battle!.players.map((p) => p.id)).toEqual(['p1', 'p2']);
  });
});

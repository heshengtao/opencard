import { TOTAL_ACTS } from './data/acts';
import { COOP_STARTER_ALLY_CARD_IDS, getCardDef, resolveCard } from './data/cards';
import { getCharacterDef } from './data/characters';
import { getBossPoolForAct, getEliteEncounterPool, getNormalEncounterPool } from './data/enemies';
import { generateActMap, getSelectableNodeIds } from './map';
import { pickOneDeterministic } from './rng';
import {
  assistCoopAlly,
  playCardForPlayer,
  rebootCoopAlly,
  resolveCoopEnemyPhase,
  resolvePendingHandChoiceForPlayer,
  startCoopBattle,
} from './battle';
import { buildRewardForCoopPlayer, createInitialRun, enterMapNode } from './run';
import type {
  CoopClientAction,
  CoopMemberState,
  CoopPlayerProfile,
  CoopRoomState,
} from '../shared/coopTypes';
import { COOP_MAX_PLAYERS } from '../shared/coopTypes';
import type { ActNumber, MapNode, PlayableCharacterId, RunState } from './types';

const COOP_QUEUE_RETENTION_MS = 5000;

export function pruneExpiredCardQueue(
  state: CoopRoomState,
  now = Date.now(),
  ttlMs = COOP_QUEUE_RETENTION_MS
): CoopRoomState {
  const fresh = state.cardQueue.filter((e) => now - e.timestamp < ttlMs);
  if (fresh.length === state.cardQueue.length) return state;
  return { ...state, cardQueue: fresh };
}

export function getCoopEnemyHpScale(playerCount: number): number {
  if (playerCount <= 1) return 1.0;
  if (playerCount === 2) return 1.75;
  if (playerCount === 3) return 2.45;
  return 3.15;
}

export function createCoopRoomState(
  roomCode: string,
  host: CoopPlayerProfile,
  isPublic = true,
  seed = Date.now() & 0xffffffff
): CoopRoomState {
  const now = Date.now();
  const hostMember: CoopMemberState = {
    slot: 0,
    playerId: host.playerId,
    displayName: host.displayName,
    authType: host.authType,
    avatarUrl: host.avatarUrl ?? null,
    selectedCharacterId: 'deepseek',
    characterId: 'deepseek',
    ready: false,
    connected: true,
    nodeReady: false,
  };
  return {
    version: 1,
    roomCode: roomCode.toUpperCase(),
    isPublic,
    maxPlayers: COOP_MAX_PLAYERS,
    seed,
    rngState: seed >>> 0 || 1337,
    hostPlayerId: host.playerId,
    phase: 'staging',
    act: 1,
    floor: 0,
    map: [],
    currentNodeId: null,
    visitedNodeIds: [],
    mapVotes: {},
    members: [hostMember],
    playerRuns: {},
    battle: null,
    cardQueue: [],
    nextQueueSeq: 1,
    pings: [],
    nextPingId: 1,
    createdAt: now,
    updatedAt: now,
  };
}

export function joinCoopRoom(
  state: CoopRoomState,
  profile: CoopPlayerProfile
): { ok: boolean; error?: string; state: CoopRoomState } {
  const existing = state.members.find((m) => m.playerId === profile.playerId);
  if (existing) {
    const members = state.members.map((m) =>
      m.playerId === profile.playerId
        ? {
            ...m,
            displayName: profile.displayName,
            authType: profile.authType,
            avatarUrl: profile.avatarUrl ?? null,
            connected: true,
          }
        : m
    );
    const now = Date.now();
    return {
      ok: true,
      state: pruneExpiredCardQueue(
        { ...state, members, updatedAt: now },
        now
      ),
    };
  }
  if (state.phase !== 'staging') {
    return { ok: false, error: 'run_in_progress', state };
  }
  if (state.members.length >= state.maxPlayers) {
    return { ok: false, error: 'room_full', state };
  }
  const usedSlots = new Set(state.members.map((m) => m.slot));
  let slot = 0;
  while (usedSlots.has(slot) && slot < COOP_MAX_PLAYERS) slot++;
  const nextMember: CoopMemberState = {
    slot,
    playerId: profile.playerId,
    displayName: profile.displayName,
    authType: profile.authType,
    avatarUrl: profile.avatarUrl ?? null,
    selectedCharacterId: 'deepseek',
    characterId: 'deepseek',
    ready: false,
    connected: true,
    nodeReady: false,
  };
  return {
    ok: true,
    state: {
      ...state,
      members: [...state.members, nextMember].sort((a, b) => a.slot - b.slot),
      updatedAt: Date.now(),
    },
  };
}

export function leaveCoopRoom(state: CoopRoomState, playerId: string): CoopRoomState {
  const now = Date.now();
  if (state.phase === 'staging') {
    const remaining = state.members.filter((m) => m.playerId !== playerId);
    const nextHost =
      remaining.some((m) => m.playerId === state.hostPlayerId)
        ? state.hostPlayerId
        : (remaining[0]?.playerId ?? '');
    return {
      ...state,
      members: remaining,
      hostPlayerId: nextHost,
      updatedAt: now,
    };
  }
  const members = state.members.map((m) =>
    m.playerId === playerId ? { ...m, connected: false } : m
  );
  let nextState: CoopRoomState = { ...state, members, updatedAt: now };
  if (nextState.phase === 'node') {
    nextState = maybeAdvanceFromNodes(nextState);
  } else if (nextState.phase === 'battle' && nextState.battle) {
    nextState = maybeResolveCoopTurn(nextState);
  }
  return nextState;
}

function enterNodeForSquad(state: CoopRoomState, nodeId: string): CoopRoomState {
  const node: MapNode | undefined = state.map.find((n) => n.id === nodeId);
  if (!node) return state;
  const selectable = getSelectableNodeIds(state.map, state.currentNodeId);
  if (!selectable.includes(nodeId)) return state;

  const updatedMap = state.map.map((n) => (n.id === nodeId ? { ...n, cleared: true } : n));
  const visitedNodeIds = state.visitedNodeIds.includes(nodeId)
    ? state.visitedNodeIds
    : [...state.visitedNodeIds, nodeId];
  let rngState = state.rngState;
  const now = Date.now();

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    let enemyDefIds: string[] = [];
    if (node.type === 'boss') {
      const pool = getBossPoolForAct(state.act);
      if (node.bossId && pool.includes(node.bossId)) {
        enemyDefIds = [node.bossId];
      } else {
        const pick = pickOneDeterministic(pool, rngState);
        rngState = pick.state;
        enemyDefIds = [pick.item];
      }
    } else if (node.type === 'elite') {
      const pick = pickOneDeterministic(getEliteEncounterPool(state.act), rngState);
      rngState = pick.state;
      enemyDefIds = pick.item;
    } else {
      const pick = pickOneDeterministic(getNormalEncounterPool(state.act, node.floor), rngState);
      rngState = pick.state;
      enemyDefIds = pick.item;
    }

    const battlePlayers = state.members.map((m) => {
      const pr = state.playerRuns[m.playerId] ?? createInitialRun(m.characterId, state.seed + m.slot);
      return {
        playerId: m.playerId,
        name: m.displayName,
        characterId: m.characterId,
        hp: Math.max(1, pr.hp),
        maxHp: pr.maxHp,
        baseEnergy: pr.baseEnergy,
        deck: pr.deck,
        relics: pr.relics,
        exhaustedRelics: pr.exhaustedRelics ?? [],
        relicCharges: pr.relicCharges ?? {},
      };
    });

    const battle = startCoopBattle({
      seed: state.seed + node.floor * 131,
      rngState,
      act: state.act,
      loop: 1,
      floor: node.floor,
      nodeType: node.type,
      hpScale: getCoopEnemyHpScale(state.members.length),
      enemyDefIds,
      players: battlePlayers,
    });

    return {
      ...state,
      phase: 'battle',
      rngState: battle.rngState,
      map: updatedMap,
      currentNodeId: nodeId,
      visitedNodeIds,
      floor: node.floor,
      mapVotes: {},
      battle,
      cardQueue: [],
      members: state.members.map((m) => ({ ...m, nodeReady: false })),
      updatedAt: now,
    };
  }

  // Non-combat nodes: each player resolves their own instance concurrently!
  const nextRuns: Record<string, RunState> = { ...state.playerRuns };
  for (const m of state.members) {
    const baseRun = nextRuns[m.playerId] ?? createInitialRun(m.characterId, state.seed + m.slot);
    const synced: RunState = {
      ...baseRun,
      act: state.act,
      map: state.map,
      currentNodeId: state.currentNodeId,
      visitedNodeIds: state.visitedNodeIds,
      floor: state.floor,
    };
    const entered = enterMapNode(synced, nodeId, { isCoop: true });
    // Avoid solo mimic battle trapping co-op inside single-player battle
    if (entered.phase === 'battle') {
      nextRuns[m.playerId] = { ...entered, phase: 'treasure', battle: null };
    } else if (entered.treasure?.isMimic) {
      nextRuns[m.playerId] = {
        ...entered,
        treasure: { ...entered.treasure, isMimic: false },
      };
    } else {
      nextRuns[m.playerId] = entered;
    }
  }

  return {
    ...state,
    phase: 'node',
    map: updatedMap,
    currentNodeId: nodeId,
    visitedNodeIds,
    floor: node.floor,
    mapVotes: {},
    battle: null,
    playerRuns: nextRuns,
    members: state.members.map((m) => ({ ...m, nodeReady: false })),
    updatedAt: now,
  };
}

function maybeResolveMapVote(state: CoopRoomState): CoopRoomState {
  if (state.phase !== 'map') return state;
  const connected = state.members.filter((m) => m.connected);
  if (connected.length === 0) return state;

  const selectable = new Set(getSelectableNodeIds(state.map, state.currentNodeId));
  const counts = new Map<string, number>();
  let totalVoted = 0;

  for (const m of connected) {
    const v = state.mapVotes[m.playerId];
    if (v && selectable.has(v)) {
      totalVoted++;
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
  }
  if (totalVoted === 0) return state;

  let maxVotes = 0;
  let topNodes: string[] = [];
  for (const [nodeId, c] of counts.entries()) {
    if (c > maxVotes) {
      maxVotes = c;
      topNodes = [nodeId];
    } else if (c === maxVotes) {
      topNodes.push(nodeId);
    }
  }

  // Strictly more than half of connected players picked the same node -> auto-enter!
  if (maxVotes > connected.length / 2) {
    return enterNodeForSquad(state, topNodes[0]);
  }

  // Everyone has voted -> pick unique plurality or break ties deterministically at random.
  if (totalVoted >= connected.length) {
    if (topNodes.length === 1) {
      return enterNodeForSquad(state, topNodes[0]);
    }
    const pick = pickOneDeterministic(topNodes, state.rngState);
    return enterNodeForSquad({ ...state, rngState: pick.state }, pick.item);
  }

  return state;
}

function maybeAdvanceFromNodes(state: CoopRoomState): CoopRoomState {
  const connected = state.members.filter((m) => m.connected);
  if (connected.length > 0 && connected.every((m) => m.nodeReady)) {
    const nextState: CoopRoomState = {
      ...state,
      phase: 'map',
      members: state.members.map((m) => ({ ...m, nodeReady: false })),
      updatedAt: Date.now(),
    };
    // Preserve any votes already cast by players who returned to the map early!
    return maybeResolveMapVote(nextState);
  }
  return state;
}

function finalizeCoopBattleIfEnded(state: CoopRoomState): CoopRoomState {
  const b = state.battle;
  if (!b || b.status === 'ongoing') return state;

  const nextRuns: Record<string, RunState> = { ...state.playerRuns };
  for (let i = 0; i < state.members.length; i++) {
    const m = state.members[i];
    const p = b.players.find((bp) => bp.id === m.playerId) ?? b.players[m.slot] ?? b.players[i];
    const prev = nextRuns[m.playerId];
    if (!prev || !p) continue;
    const revivedHp =
      b.status === 'victory'
        ? p.hp > 0
          ? p.hp
          : Math.max(1, Math.round(p.maxHp * 0.25))
        : 0;
    nextRuns[m.playerId] = {
      ...prev,
      hp: Math.min(prev.maxHp, revivedHp),
      exhaustedRelics: [...(p.exhaustedRelics ?? prev.exhaustedRelics ?? [])],
      stats: {
        ...prev.stats,
        enemiesDefeated: prev.stats.enemiesDefeated + b.enemies.length,
        turnsPlayed: prev.stats.turnsPlayed + b.turn,
      },
      phase: b.status === 'victory' ? 'reward' : 'defeat',
      battle: null,
    };
  }

  if (b.status === 'defeat') {
    return {
      ...state,
      phase: 'defeat',
      battle: null,
      playerRuns: nextRuns,
      updatedAt: Date.now(),
    };
  }

  if (b.nodeType === 'boss' && state.act >= TOTAL_ACTS) {
    for (const m of state.members) {
      if (nextRuns[m.playerId]) {
        nextRuns[m.playerId] = { ...nextRuns[m.playerId], phase: 'victory' };
      }
    }
    return {
      ...state,
      phase: 'victory',
      battle: null,
      playerRuns: nextRuns,
      updatedAt: Date.now(),
    };
  }

  // Assign individual parallel post-battle rewards!
  const coopPlayerCount = state.members.length;
  for (const m of state.members) {
    const pr = nextRuns[m.playerId];
    if (!pr) continue;
    const rw = buildRewardForCoopPlayer(
      pr,
      b.nodeType === 'boss' ? 'boss' : b.nodeType === 'elite' ? 'elite' : 'battle',
      coopPlayerCount
    );
    nextRuns[m.playerId] = {
      ...pr,
      reward: rw.reward,
      rngState: rw.state,
      phase: 'reward',
    };
  }

  // If this was a Boss victory with another Act ahead, prepare the next Act map right away
  // so players who finish their Boss reward early can immediately browse & pre-vote on Act N+1.
  if (b.nodeType === 'boss' && state.act < TOTAL_ACTS) {
    const nextAct = (state.act + 1) as ActNumber;
    const actSeed = ((state.seed ^ (nextAct * 0x9e3779b1)) >>> 0) || nextAct * 1337;
    const nextMap = generateActMap(actSeed, nextAct);
    for (const m of state.members) {
      const pr = nextRuns[m.playerId];
      if (!pr) continue;
      nextRuns[m.playerId] = {
        ...pr,
        act: nextAct,
        // Chapter clear restores HP to full; next Act Floor-0 checkpoint starts at full HP.
        hp: pr.maxHp,
        reward: pr.reward ? { ...pr.reward, nextActHealPreview: 0 } : pr.reward,
        map: nextMap,
        currentNodeId: null,
        visitedNodeIds: [],
        floor: 0,
      };
    }
    return {
      ...state,
      phase: 'node',
      act: nextAct,
      floor: 0,
      map: nextMap,
      currentNodeId: null,
      visitedNodeIds: [],
      mapVotes: {},
      battle: null,
      playerRuns: nextRuns,
      members: state.members.map((m) => ({ ...m, nodeReady: false })),
      updatedAt: Date.now(),
    };
  }

  return {
    ...state,
    phase: 'node',
    battle: null,
    playerRuns: nextRuns,
    members: state.members.map((m) => ({ ...m, nodeReady: false })),
    updatedAt: Date.now(),
  };
}

function maybeResolveCoopTurn(state: CoopRoomState): CoopRoomState {
  const b = state.battle;
  if (!b || b.status !== 'ongoing') return state;
  const ended = b.coopEndedTurn ?? {};
  const aliveConnected = state.members.filter(
    (m) => m.connected && (b.players[m.slot]?.hp ?? 0) > 0
  );
  if (aliveConnected.length === 0) return state;
  if (aliveConnected.every((m) => Boolean(ended[m.slot]))) {
    const after = resolveCoopEnemyPhase(b);
    return finalizeCoopBattleIfEnded({
      ...state,
      battle: after,
      cardQueue: [],
      updatedAt: Date.now(),
    });
  }
  return state;
}

export function applyCoopAction(
  state: CoopRoomState,
  playerId: string,
  action: CoopClientAction
): CoopRoomState {
  const member = state.members.find((m) => m.playerId === playerId);
  if (!member) return state;
  const isHost = state.hostPlayerId === playerId;
  const now = Date.now();

  switch (action.type) {
    case 'select_char': {
      if (state.phase !== 'staging') return state;
      const charDef = getCharacterDef(action.characterId);
      const nextPlayable: PlayableCharacterId = charDef.playable
        ? (charDef.id as PlayableCharacterId)
        : member.characterId;
      return {
        ...state,
        members: state.members.map((m) =>
          m.playerId === playerId
            ? {
                ...m,
                selectedCharacterId: action.characterId,
                characterId: nextPlayable,
                ready: charDef.playable ? m.ready : false,
              }
            : m
        ),
        updatedAt: now,
      };
    }

    case 'toggle_ready': {
      if (state.phase !== 'staging') return state;
      return {
        ...state,
        members: state.members.map((m) =>
          m.playerId === playerId ? { ...m, ready: !m.ready } : m
        ),
        updatedAt: now,
      };
    }

    case 'start_run': {
      if (state.phase !== 'staging' || !isHost) return state;
      if (state.members.length === 0) return state;
      const allReady = state.members.every((m) => m.ready);
      if (!allReady) return state;
      const seed = (Date.now() & 0xffffffff) || 2026;
      const map = generateActMap(seed, 1);
      const playerRuns: Record<string, RunState> = {};
      for (const m of state.members) {
        const r = createInitialRun(m.characterId, ((seed + m.slot * 997) >>> 0) || 1337);
        // Every co-op run opens with a different ally-target support card so the
        // P-targeting interaction is immediately playable instead of reward-only.
        const starterCoopCardId =
          state.members.length >= 2
            ? COOP_STARTER_ALLY_CARD_IDS[m.slot % COOP_STARTER_ALLY_CARD_IDS.length]
            : null;
        const rWithCoopStarter: RunState = {
          ...r,
          deck: starterCoopCardId
            ? [
                ...r.deck,
                { uid: `coop_starter_${m.slot}`, defId: starterCoopCardId, upgraded: false },
              ]
            : r.deck,
          nextUid: starterCoopCardId ? r.nextUid + 1 : r.nextUid,
        };
        playerRuns[m.playerId] = { ...rWithCoopStarter, map };
      }
      return {
        ...state,
        phase: 'map',
        seed,
        rngState: seed >>> 0 || 1337,
        act: 1,
        floor: 0,
        map,
        currentNodeId: null,
        visitedNodeIds: [],
        mapVotes: {},
        playerRuns,
        battle: null,
        cardQueue: [],
        updatedAt: now,
      };
    }

    case 'vote_node': {
      const canPreVote = state.phase === 'node' && member.nodeReady;
      if (state.phase !== 'map' && !canPreVote) return state;
      const selectable = getSelectableNodeIds(state.map, state.currentNodeId);
      if (!selectable.includes(action.nodeId)) return state;
      const nextVotes = { ...state.mapVotes, [playerId]: action.nodeId };
      return maybeResolveMapVote({
        ...state,
        mapVotes: nextVotes,
        updatedAt: now,
      });
    }

    case 'play_card': {
      if (state.phase !== 'battle' || !state.battle) return state;
      const p = state.battle.players[member.slot];
      const inst = p?.hand.find((c) => c.uid === action.cardUid);
      const res = playCardForPlayer(
        state.battle,
        member.slot,
        action.cardUid,
        action.targetEnemyUid,
        action.targetAllySlot,
        action.targetAssistantSlot
      );
      if (!res.played) return state;
      const def = inst ? getCardDef(inst.defId) : null;
      const resolved = inst ? resolveCard(inst) : null;
      const freshQueue = state.cardQueue
        .filter((e) => now - e.timestamp < COOP_QUEUE_RETENTION_MS)
        .slice(-11);
      const nextQueue = [
        ...freshQueue,
        {
          seq: state.nextQueueSeq,
          slot: member.slot,
          playerName: member.displayName,
          defId: inst?.defId ?? 'unknown',
          cardName: resolved?.name ?? def?.name ?? 'Card',
          cost: resolved?.cost ?? def?.cost ?? 0,
          upgraded: Boolean(inst?.upgraded),
          summary: (resolved?.description ?? def?.description ?? '').slice(0, 26),
          timestamp: now,
        },
      ];
      return maybeResolveCoopTurn(
        finalizeCoopBattleIfEnded({
          ...state,
          battle: res.battle,
          cardQueue: nextQueue,
          nextQueueSeq: state.nextQueueSeq + 1,
          updatedAt: now,
        })
      );
    }

    case 'resolve_hand_choice': {
      if (state.phase !== 'battle' || !state.battle) return state;
      const res = resolvePendingHandChoiceForPlayer(
        state.battle,
        member.slot,
        action.selectedUids
      );
      return maybeResolveCoopTurn(
        finalizeCoopBattleIfEnded({
          ...state,
          battle: res.battle,
          updatedAt: now,
        })
      );
    }

    case 'assist_ally': {
      if (state.phase !== 'battle' || !state.battle) return state;
      const res = assistCoopAlly(state.battle, member.slot, action.targetSlot);
      if (!res.ok) return state;
      return {
        ...state,
        battle: res.battle,
        updatedAt: now,
      };
    }

    case 'reboot_ally': {
      if (state.phase !== 'battle' || !state.battle) return state;
      const res = rebootCoopAlly(state.battle, member.slot, action.targetSlot);
      if (!res.ok) return state;
      return {
        ...state,
        battle: res.battle,
        updatedAt: now,
      };
    }

    case 'toggle_end_turn': {
      if (state.phase !== 'battle' || !state.battle) return state;
      const ended = { ...(state.battle.coopEndedTurn ?? {}) };
      ended[member.slot] = !ended[member.slot];
      return maybeResolveCoopTurn({
        ...state,
        battle: { ...state.battle, coopEndedTurn: ended },
        updatedAt: now,
      });
    }

    case 'send_ping': {
      const nextPings = [
        ...state.pings.filter((p) => now - p.timestamp < 10_000).slice(-5),
        {
          id: state.nextPingId,
          slot: member.slot,
          playerName: member.displayName,
          pingId: action.pingId,
          timestamp: now,
        },
      ];
      return {
        ...state,
        pings: nextPings,
        nextPingId: state.nextPingId + 1,
        updatedAt: now,
      };
    }

    case 'update_node_run': {
      if (state.phase !== 'node') return state;
      return {
        ...state,
        playerRuns: {
          ...state.playerRuns,
          [playerId]: action.run,
        },
        updatedAt: now,
      };
    }

    case 'finish_node': {
      if (state.phase !== 'node') return state;
      const nextState: CoopRoomState = {
        ...state,
        members: state.members.map((m) =>
          m.playerId === playerId ? { ...m, nodeReady: true } : m
        ),
        updatedAt: now,
      };
      return maybeAdvanceFromNodes(nextState);
    }

    case 'return_to_staging': {
      if (!isHost && state.phase !== 'victory' && state.phase !== 'defeat') return state;
      return {
        ...state,
        phase: 'staging',
        battle: null,
        cardQueue: [],
        mapVotes: {},
        members: state.members.map((m) => ({ ...m, ready: false, nodeReady: false })),
        updatedAt: now,
      };
    }

    default:
      return state;
  }
}

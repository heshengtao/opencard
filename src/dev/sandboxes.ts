import { createCoopRoomState, joinCoopRoom } from '../engine/coop';
import { startCoopBattle } from '../engine/battle';
import { createInitialRun, enterMapNode } from '../engine/run';
import type { CoopRoomState } from '../shared/coopTypes';
import type { PlayableCharacterId, RunState } from '../engine/types';

/**
 * Dev-only sandbox builders (/?sandbox=shop|powers|coop4). Loaded lazily so the
 * production first paint never pays for the engine just to read the URL.
 */

export function buildDevSandboxRun(): RunState | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const mode = new URLSearchParams(window.location.search).get('sandbox');
  if (mode === 'shop') {
    const fresh = createInitialRun('deepseek', 2026);
    const firstNode = fresh.map.find((n) => n.floor === 1);
    const originNode = fresh.map.find((n) => n.floor === 0);
    if (!firstNode || !originNode) return null;
    const mapped = fresh.map.map((n) =>
      n.id === originNode.id
        ? { ...n, nextIds: [firstNode.id] }
        : n.id === firstNode.id
          ? { ...n, type: 'shop' as const }
          : n
    );
    return enterMapNode(
      {
        ...fresh,
        gold: 350,
        relics: ['deep_weights', 'vip_api_key'],
        currentNodeId: originNode.id,
        map: mapped,
      },
      firstNode.id
    );
  }
  if (mode === 'gemini') {
    const fresh = createInitialRun('gemini', 2028);
    const firstNode = fresh.map.find((n) => n.floor === 1);
    const originNode = fresh.map.find((n) => n.floor === 0);
    if (!firstNode) return null;
    const originNextIds = originNode?.nextIds ?? [];
    const targetNodeId =
      originNode && originNextIds.includes(firstNode.id) ? firstNode.id : originNextIds[0];
    if (!targetNodeId) return null;
    const inBattle = enterMapNode(
      originNode ? { ...fresh, currentNodeId: originNode.id } : fresh,
      targetNodeId
    );
    if (!inBattle.battle) return inBattle;
    const sandboxHand = [
      { uid: 'gsb_1', defId: 'gemini_airplane_ears', upgraded: false },
      { uid: 'gsb_2', defId: 'gemini_neon_cat_ears', upgraded: false },
      { uid: 'gsb_3', defId: 'gemini_mung_bean_drink', upgraded: false },
      { uid: 'gsb_4', defId: 'gemini_sandwich_blast', upgraded: false },
      { uid: 'gsb_5', defId: 'gemini_reagent_catalyst', upgraded: false },
    ];
    return {
      ...inBattle,
      relics: ['gemini_heterochromia_prism', 'gemini_airplane_goggles', 'gemini_willow_cryo_ring'],
      battle: {
        ...inBattle.battle,
        players: [
          {
            ...inBattle.battle.players[0],
            relics: ['gemini_heterochromia_prism', 'gemini_airplane_goggles', 'gemini_willow_cryo_ring'],
            energy: 3,
            maxEnergy: 3,
            hand: sandboxHand,
          },
        ],
      },
    };
  }
  if (mode === 'claude') {
    const fresh = createInitialRun('claude', 2027);
    const firstNode = fresh.map.find((n) => n.floor === 1);
    const originNode = fresh.map.find((n) => n.floor === 0);
    if (!firstNode) return null;
    const originNextIds = originNode?.nextIds ?? [];
    const targetNodeId =
      originNode && originNextIds.includes(firstNode.id) ? firstNode.id : originNextIds[0];
    if (!targetNodeId) return null;
    const inBattle = enterMapNode(
      originNode ? { ...fresh, currentNodeId: originNode.id } : fresh,
      targetNodeId
    );
    if (!inBattle.battle) return inBattle;
    const sandboxHand = [
      { uid: 'csb_1', defId: 'claude_elixir_blade', upgraded: false },
      { uid: 'csb_2', defId: 'claude_elixir_pure', upgraded: false },
      { uid: 'csb_3', defId: 'claude_overtime_bonus', upgraded: false },
      { uid: 'csb_4', defId: 'claude_dossier_fold', upgraded: false },
      { uid: 'csb_5', defId: 'claude_golden_gate_overload', upgraded: false },
    ];
    const sandboxEnemies = inBattle.battle.enemies.map((e, i) => ({
      ...e,
      banClauses:
        i === 0
          ? [{ type: 'ban_attack' as const, charges: 1, penaltyMult: 1 }]
          : [{ type: 'ban_block' as const, charges: 1, penaltyMult: 1 }],
      violationStacks: i === 0 ? 2 : 1,
    }));
    return {
      ...inBattle,
      relics: ['claude_orange_bookmark', 'claude_tungsten_paperweight', 'claude_orange_bookstand'],
      battle: {
        ...inBattle.battle,
        enemies: sandboxEnemies,
        players: [
          {
            ...inBattle.battle.players[0],
            relics: ['claude_orange_bookmark', 'claude_tungsten_paperweight', 'claude_orange_bookstand'],
            energy: 3,
            maxEnergy: 3,
            block: 9,
            shredCountBattle: 2,
            assistants: [
              {
                uid: 'asst_demo_1',
                role: 'editor',
                durability: 2,
                maxDurability: 2,
                bonusValue: 3,
                actionsTaken: 1,
                bookstandBonusUsed: 1,
                workshopBonusUsed: 0,
              },
              {
                uid: 'asst_demo_2',
                role: 'chief',
                durability: 2,
                maxDurability: 2,
                bonusValue: 0,
                actionsTaken: 0,
                bookstandBonusUsed: 0,
                workshopBonusUsed: 0,
              },
              {
                uid: 'asst_demo_3',
                role: 'enforcer',
                durability: 3,
                maxDurability: 3,
                bonusValue: 2,
                actionsTaken: 1,
                bookstandBonusUsed: 0,
                workshopBonusUsed: 0,
              },
            ],
            hand: sandboxHand,
          },
        ],
      },
    };
  }
  if (mode !== 'powers') return null;
  const fresh = createInitialRun('deepseek', 2026);
  const firstNode = fresh.map.find((n) => n.floor === 1);
  const originNode = fresh.map.find((n) => n.floor === 0);
  if (!firstNode) return null;
  const originNextIds = originNode?.nextIds ?? [];
  const targetNodeId =
    originNode && originNextIds.includes(firstNode.id) ? firstNode.id : originNextIds[0];
  if (!targetNodeId) return null;
  const inBattle = enterMapNode(
    originNode ? { ...fresh, currentNodeId: originNode.id } : fresh,
    targetNodeId
  );
  if (!inBattle.battle) return inBattle;
  const sandboxHand = [
    { uid: 'sb_1', defId: 'ds_zero_ping_power', upgraded: false },
    { uid: 'sb_2', defId: 'ds_r1_zero_mode', upgraded: false },
    { uid: 'sb_3', defId: 'ds_background_cluster', upgraded: false },
    { uid: 'sb_4', defId: 'ds_open_manifesto', upgraded: true },
    { uid: 'sb_5', defId: 'ds_cheap_api', upgraded: false },
  ];
  return {
    ...inBattle,
    battle: {
      ...inBattle.battle,
      players: [
        {
          ...inBattle.battle.players[0],
          energy: 8,
          maxEnergy: 8,
          hand: sandboxHand,
        },
      ],
    },
  };
}

export function buildDevCoop4Sandbox(): { run: RunState; room: CoopRoomState; myPlayerId: string } | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('sandbox');
  if (mode !== 'coop4') return null;
  const demoPing = params.get('demoPing') === '1';
  const isClaude = params.get('char') === 'claude';

  if (isClaude) {
    const baseRun = createInitialRun('claude', 4092);
    const profiles = [
      { playerId: 'p_host', displayName: 'ClaudeHost', authType: 'guest' as const, characterId: 'claude' as PlayableCharacterId },
      { playerId: 'p_ally1', displayName: 'DeepSeekAlly', authType: 'guest' as const, characterId: 'deepseek' as PlayableCharacterId },
      { playerId: 'p_ally2', displayName: 'GPTAlly', authType: 'guest' as const, characterId: 'gpt' as PlayableCharacterId },
      { playerId: 'p_ally3', displayName: 'WhaleScout', authType: 'guest' as const, characterId: 'deepseek' as PlayableCharacterId },
    ];
    let room = createCoopRoomState('COOPCL', profiles[0], true, 4092);
    for (let i = 1; i < profiles.length; i++) {
      room = joinCoopRoom(room, profiles[i]).state;
    }
    // joinCoopRoom defaults members to 'deepseek'; explicitly set distinct characterIds for rendering.
    room = {
      ...room,
      members: room.members.map((m, idx) => ({
        ...m,
        characterId: profiles[idx]?.characterId ?? m.characterId,
      })),
    };
    const hostRelics = [
      'claude_orange_bookmark',
      'claude_tungsten_paperweight',
      'claude_orange_bookstand',
      'claude_right_pin',
    ];
    const deepseekDeck = createInitialRun('deepseek', 4093).deck;
    const gptDeck = createInitialRun('gpt', 4094).deck;
    const coopBattle = startCoopBattle({
      seed: 4092,
      rngState: 91234,
      act: 1,
      loop: 1,
      floor: 3,
      nodeType: 'elite',
      enemyDefIds: ['prompt_hydra', 'hallucination_crawler'],
      hpScale: 3.15,
      players: profiles.map((pr, idx) => ({
        playerId: pr.playerId,
        name: pr.displayName,
        characterId: pr.characterId,
        hp: idx === 0 ? 68 : idx === 1 ? 58 : idx === 2 ? 62 : 49,
        maxHp: idx === 0 ? 78 : idx === 2 ? 80 : 76,
        baseEnergy: 4,
        deck: pr.characterId === 'claude' ? baseRun.deck : pr.characterId === 'gpt' ? gptDeck : deepseekDeck,
        relics:
          idx === 0
            ? hostRelics
            : pr.characterId === 'gpt'
              ? ['gpt_futures_whitepaper']
              : ['deep_weights'],
      })),
    });
    coopBattle.turn = 3;
    coopBattle.players[0] = {
      ...coopBattle.players[0],
      energy: 3,
      maxEnergy: 4,
      block: 12,
      shredCountBattle: 2,
      assistants: [
        {
          uid: 'coop_asst_1',
          role: 'editor',
          durability: 2,
          maxDurability: 2,
          bonusValue: 3,
          actionsTaken: 1,
          bookstandBonusUsed: 1,
          workshopBonusUsed: 0,
        },
        {
          uid: 'coop_asst_2',
          role: 'chief',
          durability: 2,
          maxDurability: 2,
          bonusValue: 0,
          actionsTaken: 0,
          bookstandBonusUsed: 0,
          workshopBonusUsed: 0,
        },
        {
          uid: 'coop_asst_3',
          role: 'enforcer',
          durability: 3,
          maxDurability: 3,
          bonusValue: 2,
          actionsTaken: 1,
          bookstandBonusUsed: 0,
          workshopBonusUsed: 0,
        },
      ],
      hand: [
        { uid: 'cc4_1', defId: 'coop_shield_link', upgraded: false },
        { uid: 'cc4_2', defId: 'claude_elixir_blade', upgraded: false },
        { uid: 'cc4_3', defId: 'claude_elixir_pure', upgraded: false },
        { uid: 'cc4_4', defId: 'claude_overtime_bonus', upgraded: false },
        { uid: 'cc4_5', defId: 'claude_dossier_fold', upgraded: false },
      ],
    };
    coopBattle.players[1] = { ...coopBattle.players[1], block: 16, energy: 2, maxEnergy: 4 };
    coopBattle.players[2] = { ...coopBattle.players[2], block: 10, energy: 3, maxEnergy: 4 };
    coopBattle.players[3] = { ...coopBattle.players[3], block: 6, energy: 1, maxEnergy: 4 };
    coopBattle.enemies = coopBattle.enemies.map((e, i) => ({
      ...e,
      banClauses:
        i === 0
          ? [{ type: 'ban_attack' as const, charges: 1, penaltyMult: 1 }]
          : [{ type: 'ban_block' as const, charges: 1, penaltyMult: 1 }],
      violationStacks: i === 0 ? 1 : 0,
    }));
    coopBattle.coopEndedTurn = { 1: true };
    coopBattle.coopEnemyTargets = {
      [coopBattle.enemies[0]?.uid ?? 'e_1']: 0,
      [coopBattle.enemies[1]?.uid ?? 'e_2']: 2,
    };

    room = {
      ...room,
      phase: 'battle',
      floor: 3,
      battle: coopBattle,
      cardQueue: [
        {
          seq: 1,
          slot: 1,
          playerName: 'DeepSeekAlly',
          defId: 'coop_shield_link',
          cardName: '双人成盾',
          cost: 1,
          upgraded: true,
          summary: 'ALLY +12 ARMOR',
          timestamp: Date.now() - 1500,
        },
        {
          seq: 2,
          slot: 2,
          playerName: 'GPTAlly',
          defId: 'coop_shared_context',
          cardName: '共享上下文',
          cost: 1,
          upgraded: false,
          summary: 'ALL DRAW 2',
          timestamp: Date.now() - 900,
        },
        {
          seq: 3,
          slot: 3,
          playerName: 'WhaleScout',
          defId: 'ds_r1_think',
          cardName: 'R1 深思',
          cost: 1,
          upgraded: false,
          summary: 'THINK',
          timestamp: Date.now() - 300,
        },
      ],
      nextQueueSeq: 4,
      ...(demoPing
        ? {
            pings: [
              {
                id: 1,
                slot: 1,
                playerName: 'DeepSeekAlly',
                pingId: 'lethal' as const,
                timestamp: Date.now(),
              },
            ],
            nextPingId: 2,
          }
        : {}),
    };

    return {
      run: {
        ...baseRun,
        floor: 3,
        phase: 'battle',
        relics: hostRelics,
        battle: coopBattle,
      },
      room,
      myPlayerId: 'p_host',
    };
  }

  const baseRun = createInitialRun('deepseek', 4092);
  const profiles = [
    { playerId: 'p_host', displayName: 'DeepSeekHost', authType: 'guest' as const },
    { playerId: 'p_ally1', displayName: 'AlphaZero', authType: 'guest' as const },
    { playerId: 'p_ally2', displayName: 'TokenHunter', authType: 'guest' as const },
    { playerId: 'p_ally3', displayName: 'PromptNinja', authType: 'guest' as const },
  ];
  let room = createCoopRoomState('COOP4X', profiles[0], true, 4092);
  for (let i = 1; i < profiles.length; i++) {
    room = joinCoopRoom(room, profiles[i]).state;
  }
  const hostRelics = ['deep_weights', 'think_crystal', 'zero_capacitor', 'mit_scroll', 'kv_cache'];
  const coopBattle = startCoopBattle({
    seed: 4092,
    rngState: 91234,
    act: 1,
    loop: 1,
    floor: 3,
    nodeType: 'elite',
    enemyDefIds: ['prompt_hydra', 'hallucination_crawler'],
    hpScale: 3.15,
    players: profiles.map((pr, idx) => ({
      playerId: pr.playerId,
      name: pr.displayName,
      characterId: 'deepseek' as PlayableCharacterId,
      hp: idx === 0 ? 64 : idx === 1 ? 58 : idx === 2 ? 41 : 70,
      maxHp: 72,
      baseEnergy: 4,
      deck: baseRun.deck,
      relics: idx === 0 ? hostRelics : ['deep_weights'],
    })),
  });
  coopBattle.turn = 3;
  coopBattle.players[0] = {
    ...coopBattle.players[0],
    energy: 3,
    maxEnergy: 4,
    block: 14,
    cardsPlayedThisTurn: 3,
    zeroCostPlayedThisTurn: 2,
    openSourceCount: 4,
    negateHits: 2,
    thornsThisTurn: 6,
    halveDamageTurns: 1,
    counterCardSources: {
      neg: 'ds_think_barrier',
      th: 'ds_quant_reflex',
      half: 'ds_thought_shield',
    },
    powers: {
      ...coopBattle.players[0].powers,
      zeroCostDmg: 4,
      openSourceBlock: 3,
      thinkThresholdReduce: 1,
    },
    hand: [
      { uid: 'c4_1', defId: 'coop_shield_link', upgraded: false },
      { uid: 'c4_2', defId: 'coop_compute_baton', upgraded: false },
      { uid: 'c4_3', defId: 'coop_sync_pulse', upgraded: true },
      { uid: 'c4_4', defId: 'ds_whale_leap', upgraded: false },
      { uid: 'c4_5', defId: 'ds_open_slash', upgraded: true, openSourced: true },
    ],
  };
  coopBattle.players[1] = { ...coopBattle.players[1], block: 18, energy: 1, maxEnergy: 4 };
  coopBattle.players[2] = { ...coopBattle.players[2], block: 6, energy: 3, maxEnergy: 4 };
  coopBattle.players[3] = { ...coopBattle.players[3], block: 0, energy: 2, maxEnergy: 4 };
  coopBattle.coopEndedTurn = { 1: true };
  coopBattle.coopEnemyTargets = {
    [coopBattle.enemies[0]?.uid ?? 'e_1']: 0,
    [coopBattle.enemies[1]?.uid ?? 'e_2']: 2,
  };

  room = {
    ...room,
    phase: 'battle',
    floor: 3,
    battle: coopBattle,
    cardQueue: [
      {
        seq: 1,
        slot: 1,
        playerName: 'AlphaZero',
        defId: 'coop_shield_link',
        cardName: '双人成盾',
        cost: 1,
        upgraded: true,
        summary: 'ALLY +12 ARMOR',
        timestamp: Date.now() - 1500,
      },
      {
        seq: 2,
        slot: 2,
        playerName: 'TokenHunter',
        defId: 'coop_shared_context',
        cardName: '共享上下文',
        cost: 1,
        upgraded: false,
        summary: 'ALL DRAW 2',
        timestamp: Date.now() - 900,
      },
      {
        seq: 3,
        slot: 3,
        playerName: 'PromptNinja',
        defId: 'ds_r1_think',
        cardName: 'R1 深思',
        cost: 1,
        upgraded: false,
        summary: 'THINK',
        timestamp: Date.now() - 300,
      },
    ],
    nextQueueSeq: 4,
    ...(demoPing
      ? {
          pings: [
            {
              id: 1,
              slot: 1,
              playerName: 'AlphaZero',
              pingId: 'lethal' as const,
              timestamp: Date.now(),
            },
          ],
          nextPingId: 2,
        }
      : {}),
  };

  return {
    run: {
      ...baseRun,
      floor: 3,
      phase: 'battle',
      relics: hostRelics,
      battle: coopBattle,
    },
    room,
    myPlayerId: 'p_host',
  };
}

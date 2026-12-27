import type { ActNumber, EnemyDef } from '../types';

/**
 * OpenCard v5 — Commercial-Grade Enemy Compendium (13 Main Enemies + 1 Summoned Shard)
 * Every single enemy has a unique sprite, a distinct AI/LLM flavor meme, and an explicit
 * passive `traits` mechanism that tests a different strategic dimension.
 */
export const ENEMIES: Record<string, EnemyDef> = {
  // =========================================================================
  // 1. 普通测试单位（NORMAL · 7 种 — 每只都是一道截然不同的微型战术题）
  // =========================================================================
  semantic_grimoire: {
    id: 'semantic_grimoire',
    name: '热搜复读机',
    title: '流量饥渴 · 浮空折纸棱柱',
    maxHp: 42,
    tier: 'normal',
    sprite: '/assets/enemies/origami_sentinel_v3.webp',
    motif: 'grimoire',
    traits: [{ id: 'traffic_hunger', value: 10 }],
    intents: [
      { type: 'attack', value: 9, label: '热搜刷屏' },
      { type: 'attack_defend', value: 6, secondaryValue: 7, label: '复读护身' },
      { type: 'throttle', value: 1, secondaryValue: 5, label: '词条拥塞（繁忙 1）' },
    ],
  },
  context_page: {
    id: 'context_page',
    name: '爬虫分片',
    title: '集群共振 · 散落分片',
    maxHp: 22,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_context_page.webp',
    motif: 'page',
    traits: [{ id: 'cluster_sync', value: 2 }],
    intents: [
      { type: 'attack', value: 5, label: '纸刃掠击' },
      { type: 'defend', value: 7, label: '折叠成盾' },
      { type: 'multi_attack', value: 3, times: 2, label: '并发抓斩' },
    ],
  },
  overfit_sentinel: {
    id: 'overfit_sentinel',
    name: '过拟合方碑',
    title: '过拟合学习 · 执念方碑',
    maxHp: 56,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_overfit_sentinel.webp',
    motif: 'sentinel',
    traits: [{ id: 'overfit_memory', value: 4 }],
    intents: [
      { type: 'defend', value: 10, label: '固化参数' },
      { type: 'attack', value: 12, label: '死记硬背' },
      { type: 'overclock', value: 2, label: '权重漂移（过载 +2）' },
    ],
  },
  token_thief: {
    id: 'token_thief',
    name: 'Token 刺客',
    title: 'Token 暗刺 · 冗长注脚',
    maxHp: 38,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_token_thief.webp',
    motif: 'thief',
    traits: [{ id: 'token_siphon', value: 12 }],
    intents: [
      { type: 'attack', value: 7, label: '窃取词元' },
      { type: 'inject_status', value: 6, statusCardId: 'hallucination_noise', label: '乱码注入 + 6伤' },
    ],
  },
  prompt_hydra: {
    id: 'prompt_hydra',
    name: '越狱三头蛇',
    title: '注入裂口 · 越狱三联链',
    maxHp: 48,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_prompt_hydra.webp',
    motif: 'hydra',
    traits: [{ id: 'injection_rift', value: 1 }],
    intents: [
      { type: 'multi_attack', value: 3, times: 3, label: '三头提示注入' },
      { type: 'throttle', value: 1, secondaryValue: 6, label: '越狱拥塞（繁忙 1）' },
      { type: 'multi_attack', value: 3, times: 4, label: '四链狂噬' },
    ],
  },
  crawler_drone: {
    id: 'crawler_drone',
    name: '人机验证码机',
    title: '校验破盾 · 高频抓包机',
    maxHp: 42,
    tier: 'normal',
    startingBlock: 16,
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'captcha_shield', value: 16 }],
    intents: [
      { type: 'attack_defend', value: 8, secondaryValue: 8, label: '校验反击' },
      { type: 'inject_status', value: 6, statusCardId: 'rate_limit_block', label: '封包阻塞 + 6伤' },
      { type: 'overclock', value: 2, secondaryValue: 8, label: '重装验证（过载+2）' },
    ],
  },
  latency_turret: {
    id: 'latency_turret',
    name: '长思考重炮塔',
    title: '散热暴露 · 高耗时重炮',
    maxHp: 60,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_latency_turret.webp',
    motif: 'turret',
    traits: [{ id: 'overheat_expose', value: 5 }],
    intents: [
      { type: 'defend', value: 12, label: '长思考蓄能' },
      { type: 'attack', value: 24, label: '超时重炮' },
      { type: 'sleep', value: 0, label: '过热散热（暴露 5）' },
    ],
  },

  // =========================================================================
  // 2. 红队精英单位（ELITE · 3 种毕业流派考官）
  // =========================================================================
  redteam_arbiter: {
    id: 'redteam_arbiter',
    name: '红队合规官',
    title: '精英 · 白嫖审计官',
    maxHp: 96,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_redteam_arbiter.webp',
    motif: 'arbiter',
    traits: [{ id: 'zero_audit', value: 3, secondaryValue: 4 }],
    intents: [
      { type: 'attack_defend', value: 11, secondaryValue: 12, label: '盾刃压测' },
      { type: 'multi_attack', value: 8, times: 2, label: '合规双斩' },
      { type: 'throttle', value: 2, secondaryValue: 9, label: '高并发审计（繁忙2 + 9伤）' },
      { type: 'overclock', value: 3, secondaryValue: 14, label: '红队升级（过载+3 / 护甲14）' },
    ],
  },
  hallucination_weaver: {
    id: 'hallucination_weaver',
    name: '幻觉织网机',
    title: '精英 · 幻觉增殖织机',
    maxHp: 84,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_hallucination_loom.webp',
    motif: 'weaver',
    traits: [{ id: 'summon_shards', value: 2 }],
    intents: [
      { type: 'summon', value: 2, label: '幻觉增殖（召唤分片）' },
      { type: 'inject_status', value: 8, statusCardId: 'rate_limit_block', label: '塞入限流阻塞' },
      { type: 'multi_attack', value: 6, times: 2, label: '高频扫描连击' },
      { type: 'attack', value: 16, label: '悖论重压' },
    ],
  },
  prompt_hydra_alpha: {
    id: 'prompt_hydra_alpha',
    name: '显存黑洞 · OOM 吞噬者',
    title: '精英 · 显存泄漏核心',
    maxHp: 108,
    tier: 'elite',
    startingBlock: 26,
    sprite: '/assets/enemies/enemy_hydra_alpha.webp',
    motif: 'hydra',
    traits: [{ id: 'oom_sleep', value: 2 }],
    intents: [
      { type: 'sleep', value: 0, label: '显存休眠（破盾可唤醒）' },
      { type: 'attack_defend', value: 14, secondaryValue: 10, label: '内存泄漏吞噬' },
      { type: 'multi_attack', value: 6, times: 3, label: 'OOM 三联爆' },
    ],
  },

  // =========================================================================
  // 3. 终极盲测首领（BOSS · 3 位专属机制与阶段演出首领）
  // =========================================================================
  boss_429: {
    id: 'boss_429',
    name: '429 限流魔像',
    title: '首领 · QPS 速率闸门',
    maxHp: 145,
    tier: 'boss',
    sprite: '/assets/enemies/boss_429_v3.webp',
    arenaBg: '/assets/bg/boss_429_arena.webp',
    motif: 'boss_429',
    traits: [{ id: 'qps_limiter', value: 6, secondaryValue: 5 }],
    intents: [
      { type: 'attack_defend', value: 10, secondaryValue: 12, label: '流量筑闸' },
      { type: 'inject_status', value: 12, statusCardId: 'rate_limit_block', label: '过载限流（阻塞 + 12伤）' },
      { type: 'overclock', value: 3, secondaryValue: 12, label: '算力过载（过载+3 / 护甲12）' },
      { type: 'multi_attack', value: 7, times: 3, label: '熔断三连击' },
      { type: 'throttle', value: 2, secondaryValue: 10, label: '降频惩戒（繁忙2 + 10伤）' },
    ],
  },
  boss_alignment_core: {
    id: 'boss_alignment_core',
    name: '对齐奇点 · RLHF-Ω',
    title: '首领 · 双相价值对齐核心',
    maxHp: 155,
    tier: 'boss',
    sprite: '/assets/enemies/boss_alignment_core.webp',
    arenaBg: '/assets/bg/boss_alignment_arena.webp',
    motif: 'boss_alignment',
    traits: [{ id: 'rlhf_dual_phase', value: 50 }],
    intents: [
      { type: 'defend', value: 16, label: '安全护栏展开' },
      { type: 'inject_status', value: 9, statusCardId: 'hallucination_noise', label: '偏好惩罚（乱码 + 9伤）' },
      { type: 'attack_defend', value: 12, secondaryValue: 12, label: '对齐审判盾击' },
    ],
    phase2Intents: [
      { type: 'attack', value: 18, label: '失控对齐光束' },
      { type: 'multi_attack', value: 5, times: 4, label: '奖励黑客四连裁决' },
      { type: 'overclock', value: 3, secondaryValue: 10, label: '黑客狂飙（过载+3 / 护甲10）' },
    ],
  },
  boss_benchmark_overlord: {
    id: 'boss_benchmark_overlord',
    name: '榜单裁决者 · SOTA-0',
    title: '首领 · 动态盲测主脑',
    maxHp: 170,
    tier: 'boss',
    sprite: '/assets/enemies/boss_benchmark_overlord.webp',
    arenaBg: '/assets/bg/boss_overlord_arena.webp',
    motif: 'boss_overlord',
    traits: [{ id: 'benchmark_exam' }],
    intents: [
      { type: 'attack_defend', value: 14, secondaryValue: 12, label: '速度考题裁决' },
      { type: 'attack', value: 18, label: '爆发考题裁决' },
      { type: 'multi_attack', value: 8, times: 3, label: '终审三维度连击' },
    ],
  },
};

/** Summoned combat minion definitions kept separate so the 13 main compendium enemies maintain 100% unique sprites. */
export const SUMMON_ENEMIES: Record<string, EnemyDef> = {
  hallucination_shard: {
    id: 'hallucination_shard',
    name: '虚假引用',
    title: '分片 · 幻觉回声',
    maxHp: 18,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_context_page.webp',
    motif: 'page',
    traits: [{ id: 'shard_link', value: 50 }],
    intents: [
      { type: 'inject_status', value: 4, statusCardId: 'hallucination_noise', label: '伪造引用（乱码 + 4伤）' },
      { type: 'attack', value: 6, label: '误导突袭' },
    ],
  },
};

export function getEnemyDef(id: string): EnemyDef {
  return ENEMIES[id] ?? SUMMON_ENEMIES[id] ?? ENEMIES.semantic_grimoire;
}

/** Floor 1–3 Easy Warmup Pool (no Turn-1 12-dmg multi-hit ambush!) */
export const EASY_NORMAL_ENCOUNTERS: string[][] = [
  ['semantic_grimoire'],
  ['context_page', 'context_page'],
  ['token_thief'],
  ['crawler_drone'],
];

/** Floor 4+ Hard Pool (includes 3-enemy AoE pack + distinct trait pairings!) */
export const HARD_NORMAL_ENCOUNTERS: string[][] = [
  ['context_page', 'context_page', 'context_page'],
  ['prompt_hydra'],
  ['overfit_sentinel', 'context_page'],
  ['latency_turret', 'crawler_drone'],
  ['semantic_grimoire', 'token_thief'],
  ['overfit_sentinel'],
  ['latency_turret'],
];

/** Act 2 Curated Normal Pools (escalated trait synergy pairings) */
export const ACT2_EASY_ENCOUNTERS: string[][] = [
  ['overfit_sentinel', 'crawler_drone'],
  ['latency_turret', 'token_thief'],
  ['prompt_hydra'],
  ['semantic_grimoire', 'crawler_drone'],
];

export const ACT2_HARD_ENCOUNTERS: string[][] = [
  ['overfit_sentinel', 'latency_turret'],
  ['prompt_hydra', 'token_thief'],
  ['latency_turret', 'context_page', 'context_page'],
  ['overfit_sentinel', 'semantic_grimoire'],
  ['crawler_drone', 'prompt_hydra'],
];

/** Act 3 Curated Normal Pools (high-stakes late-game gauntlets) */
export const ACT3_EASY_ENCOUNTERS: string[][] = [
  ['overfit_sentinel', 'prompt_hydra'],
  ['latency_turret', 'semantic_grimoire'],
  ['token_thief', 'token_thief', 'crawler_drone'],
  ['overfit_sentinel', 'overfit_sentinel'],
];

export const ACT3_HARD_ENCOUNTERS: string[][] = [
  ['latency_turret', 'latency_turret'],
  ['prompt_hydra', 'overfit_sentinel'],
  ['crawler_drone', 'latency_turret', 'token_thief'],
  ['semantic_grimoire', 'overfit_sentinel', 'crawler_drone'],
];

export function getNormalEncounterPool(act: ActNumber, floor: number): string[][] {
  if (act === 2) return floor <= 3 ? ACT2_EASY_ENCOUNTERS : ACT2_HARD_ENCOUNTERS;
  if (act >= 3) return floor <= 3 ? ACT3_EASY_ENCOUNTERS : ACT3_HARD_ENCOUNTERS;
  return floor <= 3 ? EASY_NORMAL_ENCOUNTERS : HARD_NORMAL_ENCOUNTERS;
}

export const NORMAL_ENCOUNTERS: string[][] = [
  ...EASY_NORMAL_ENCOUNTERS,
  ...HARD_NORMAL_ENCOUNTERS,
];

export const ELITE_ENCOUNTERS: string[][] = [
  ['redteam_arbiter'],
  ['hallucination_weaver'],
  ['prompt_hydra_alpha'],
];

export const BOSS_ENCOUNTERS: string[][] = [
  ['boss_429'],
  ['boss_alignment_core'],
  ['boss_benchmark_overlord'],
];

export const BOSS_IDS: string[] = ['boss_429', 'boss_alignment_core', 'boss_benchmark_overlord'];

/** Multiple sunlit normal combat stages; Floor 1 showcases the iconic sky atrium. */
export const NORMAL_ARENA_BACKGROUNDS: string[] = [
  '/assets/bg/arena_sky_atrium.webp',
  '/assets/bg/arena_data_concourse.webp',
  '/assets/bg/arena_cloud_observatory.webp',
  '/assets/bg/battle_stage_v3.webp',
];

export const ELITE_ARENA_BACKGROUND = '/assets/bg/arena_elite_corridor.webp';

/**
 * Resolves the stage background for any battle:
 * - Boss rooms ALWAYS use that Boss's dedicated custom-painted `arenaBg` (extensible per Boss!).
 * - Elite rooms use the dedicated Audit Corridor stage.
 * - Normal rooms use Floor 1's iconic sky atrium first, then rotate cleanly across all normal arenas.
 */
export function resolveStageBackground(
  nodeType: 'battle' | 'elite' | 'boss',
  enemyDefIds: string[],
  floor = 1,
  seed = 1
): string {
  if (nodeType === 'boss') {
    for (const id of enemyDefIds) {
      const def = ENEMIES[id];
      if (def?.arenaBg) return def.arenaBg;
    }
    return '/assets/bg/boss_429_arena.webp';
  }
  if (nodeType === 'elite') {
    return ELITE_ARENA_BACKGROUND;
  }
  if (floor <= 1) {
    return NORMAL_ARENA_BACKGROUNDS[0];
  }
  const idx = Math.abs((seed + floor) % NORMAL_ARENA_BACKGROUNDS.length);
  return NORMAL_ARENA_BACKGROUNDS[idx];
}

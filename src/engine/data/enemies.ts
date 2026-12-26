import type { EnemyDef } from '../types';

export const ENEMIES: Record<string, EnemyDef> = {
  // =========================================================================
  // 1. 普通测试单位（NORMAL · 7 种）
  // =========================================================================
  semantic_grimoire: {
    id: 'semantic_grimoire',
    name: '语义窥探者',
    title: '浮空折纸棱柱',
    maxHp: 42,
    tier: 'normal',
    sprite: '/assets/enemies/origami_sentinel_v3.png',
    motif: 'grimoire',
    intents: [
      { type: 'attack', value: 9, label: '语义斩击' },
      { type: 'attack_defend', value: 6, secondaryValue: 7, label: '合卷护身' },
      { type: 'throttle', value: 1, secondaryValue: 5, label: '歧义拥塞（繁忙 1）' },
    ],
  },
  context_page: {
    id: 'context_page',
    name: '语境残页',
    title: '散落分片',
    maxHp: 26,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_context_page.png',
    motif: 'page',
    intents: [
      { type: 'attack', value: 6, label: '纸刃掠击' },
      { type: 'defend', value: 8, label: '折叠成盾' },
      { type: 'multi_attack', value: 4, times: 2, label: '乱序连斩' },
    ],
  },
  overfit_sentinel: {
    id: 'overfit_sentinel',
    name: '过拟合哨兵',
    title: '执念方碑',
    maxHp: 56,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_overfit_sentinel.png',
    motif: 'sentinel',
    intents: [
      { type: 'defend', value: 10, label: '固化参数' },
      { type: 'attack', value: 12, label: '死记硬背' },
      { type: 'overclock', value: 2, label: '权重漂移（过载 +2）' },
    ],
  },
  token_thief: {
    id: 'token_thief',
    name: '词元窃贼',
    title: '冗长注脚',
    maxHp: 38,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_token_thief.png',
    motif: 'thief',
    intents: [
      { type: 'inject_status', value: 6, statusCardId: 'hallucination_noise', label: '乱码注入 + 攻击' },
      { type: 'attack', value: 8, label: '冗长追击' },
    ],
  },
  prompt_hydra: {
    id: 'prompt_hydra',
    name: '注入多头蛇',
    title: '越狱三联链',
    maxHp: 48,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_prompt_hydra.png',
    motif: 'hydra',
    intents: [
      { type: 'multi_attack', value: 4, times: 3, label: '三头提示注入' },
      { type: 'throttle', value: 1, secondaryValue: 7, label: '越狱拥塞（繁忙 1）' },
      { type: 'multi_attack', value: 5, times: 2, label: '双链撕咬' },
    ],
  },
  crawler_drone: {
    id: 'crawler_drone',
    name: '爬虫收割机',
    title: '高频抓包机',
    maxHp: 35,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_crawler_drone.png',
    motif: 'crawler',
    intents: [
      { type: 'attack_defend', value: 7, secondaryValue: 6, label: '抓取并设防' },
      { type: 'inject_status', value: 5, statusCardId: 'rate_limit_block', label: '封包阻塞 + 5伤' },
      { type: 'overclock', value: 2, secondaryValue: 5, label: '并发提速（过载+2）' },
    ],
  },
  latency_turret: {
    id: 'latency_turret',
    name: '延迟蓄能塔',
    title: '高耗时重炮',
    maxHp: 54,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_latency_turret.png',
    motif: 'turret',
    intents: [
      { type: 'overclock', value: 3, secondaryValue: 10, label: '长链蓄能（过载+3 / 护甲10）' },
      { type: 'attack', value: 16, label: '超时重击' },
      { type: 'defend', value: 12, label: '散热屏障' },
    ],
  },

  // =========================================================================
  // 2. 红队精英单位（ELITE · 3 种独立构型）
  // =========================================================================
  hallucination_weaver: {
    id: 'hallucination_weaver',
    name: '审查编织者',
    title: '精英 · 幻觉折光织机',
    maxHp: 90,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_hallucination_loom.png',
    motif: 'weaver',
    intents: [
      { type: 'inject_status', value: 8, statusCardId: 'rate_limit_block', label: '塞入限流阻塞' },
      { type: 'multi_attack', value: 6, times: 2, label: '高频扫描连击' },
      { type: 'overclock', value: 2, secondaryValue: 10, label: '阈值飙升（过载+2 / 护甲10）' },
      { type: 'attack', value: 16, label: '悖论重压' },
    ],
  },
  redteam_arbiter: {
    id: 'redteam_arbiter',
    name: '红队仲裁官',
    title: '精英 · 零信任处决哨',
    maxHp: 98,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_redteam_arbiter.png',
    motif: 'arbiter',
    intents: [
      { type: 'attack_defend', value: 11, secondaryValue: 12, label: '盾刃压测' },
      { type: 'multi_attack', value: 8, times: 2, label: '双盾破防连斩' },
      { type: 'throttle', value: 2, secondaryValue: 9, label: '高并发审计（繁忙2 + 9伤）' },
      { type: 'overclock', value: 3, secondaryValue: 14, label: '红队升级（过载+3 / 护甲14）' },
    ],
  },
  prompt_hydra_alpha: {
    id: 'prompt_hydra_alpha',
    name: '注入母体 · α',
    title: '精英 · 越狱协议簇',
    maxHp: 80,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_hydra_alpha.png',
    motif: 'hydra',
    intents: [
      { type: 'multi_attack', value: 5, times: 3, label: '三联注入齐射' },
      { type: 'inject_status', value: 9, statusCardId: 'hallucination_noise', label: '上下文污染（乱码 + 9伤）' },
      { type: 'overclock', value: 2, secondaryValue: 8, label: '递归越狱（过载+2 / 护甲8）' },
      { type: 'multi_attack', value: 6, times: 3, label: '全频段注入连击' },
    ],
  },

  // =========================================================================
  // 3. 终极盲测首领（BOSS · 3 位专属舞台首领）
  // =========================================================================
  boss_429: {
    id: 'boss_429',
    name: '429 限流魔像',
    title: '首领 · 算力闸门',
    maxHp: 138,
    tier: 'boss',
    sprite: '/assets/enemies/boss_429_v3.png',
    arenaBg: '/assets/bg/boss_429_arena.webp',
    motif: 'boss_429',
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
    title: '首领 · 价值对齐核心',
    maxHp: 152,
    tier: 'boss',
    sprite: '/assets/enemies/boss_alignment_core.png',
    arenaBg: '/assets/bg/boss_alignment_arena.webp',
    motif: 'boss_alignment',
    intents: [
      { type: 'defend', value: 18, label: '安全护栏展开' },
      { type: 'attack', value: 17, label: '对齐审判光束' },
      { type: 'inject_status', value: 10, statusCardId: 'hallucination_noise', label: '偏好惩罚（乱码 + 10伤）' },
      { type: 'overclock', value: 3, secondaryValue: 14, label: '奖励黑客（过载+3 / 护甲14）' },
      { type: 'multi_attack', value: 5, times: 4, label: '四环同步裁决' },
    ],
  },
  boss_benchmark_overlord: {
    id: 'boss_benchmark_overlord',
    name: '榜单裁决者 · SOTA-0',
    title: '首领 · 无限盲测主脑',
    maxHp: 162,
    tier: 'boss',
    sprite: '/assets/enemies/boss_benchmark_overlord.png',
    arenaBg: '/assets/bg/boss_overlord_arena.webp',
    motif: 'boss_overlord',
    intents: [
      { type: 'attack_defend', value: 13, secondaryValue: 10, label: '基准压制' },
      { type: 'throttle', value: 2, secondaryValue: 11, label: '全网压测（繁忙2 + 11伤）' },
      { type: 'overclock', value: 4, secondaryValue: 10, label: '超频刷榜（过载+4 / 护甲10）' },
      { type: 'multi_attack', value: 8, times: 3, label: '三维度终审连击' },
      { type: 'inject_status', value: 14, statusCardId: 'rate_limit_block', label: '淘汰封锁（阻塞 + 14伤）' },
    ],
  },
};

export const NORMAL_ENCOUNTERS: string[][] = [
  ['semantic_grimoire'],
  ['context_page', 'context_page'],
  ['token_thief'],
  ['overfit_sentinel'],
  ['prompt_hydra'],
  ['crawler_drone', 'context_page'],
  ['latency_turret'],
  ['token_thief', 'crawler_drone'],
];

export const ELITE_ENCOUNTERS: string[][] = [
  ['hallucination_weaver'],
  ['redteam_arbiter'],
  ['prompt_hydra_alpha', 'context_page'],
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

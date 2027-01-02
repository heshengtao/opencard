import type { ActNumber, StressNodeAffixId } from '../types';

export const MAX_STRESS_LEVEL = 10;

export type StressLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export function clampStressLevel(value?: number): StressLevel {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const clamped = Math.max(0, Math.min(MAX_STRESS_LEVEL, Math.round(value)));
  return clamped as StressLevel;
}

export interface StressNodeAffixDef {
  id: StressNodeAffixId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  accent: string;
}

export const STRESS_NODE_AFFIX_IDS: StressNodeAffixId[] = [
  'high_concurrency',
  'hot_standby',
  'escalating_armor',
  'preheat_charge',
];

export const STRESS_NODE_AFFIXES: Record<StressNodeAffixId, StressNodeAffixDef> = {
  high_concurrency: {
    id: 'high_concurrency',
    nameZh: '高并发',
    nameEn: 'High Concurrency',
    descZh: '每回合攻击的第一击额外造成 +4 点伤害。',
    descEn: 'The first attack hit each turn deals +4 bonus damage.',
    accent: '#DC2626',
  },
  hot_standby: {
    id: 'hot_standby',
    nameZh: '热备护盾',
    nameEn: 'Hot Standby',
    descZh: '首次生命跌破 50% 或切换血条时，获得 15% 最大生命护甲。',
    descEn: 'First time dropping below 50% HP (or breaking a bar), gains 15% Max HP Armor.',
    accent: '#0284C7',
  },
  escalating_armor: {
    id: 'escalating_armor',
    nameZh: '越叠越狠',
    nameEn: 'Escalating Guard',
    descZh: '每当通过行动意图获得护甲时，额外获得过载 +1。',
    descEn: 'Whenever an intent grants Armor, also gains +1 Overclock.',
    accent: '#B45309',
  },
  preheat_charge: {
    id: 'preheat_charge',
    nameZh: '起手蓄力',
    nameEn: 'Preheat Charge',
    descZh: '第 1 回合结束时，获得过载 +1。',
    descEn: 'At the end of Turn 1, gains +1 Overclock.',
    accent: '#7C3AED',
  },
};

export interface StressTierDef {
  level: StressLevel;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
}

export const STRESS_TIERS: readonly StressTierDef[] = [
  {
    level: 0,
    nameZh: '标准模式',
    nameEn: 'Standard',
    descZh: '默认公平难度，全部首领按新基准调平；压测等级 Lv.0–Lv.10 可随时自由选择。',
    descEn: 'Balanced baseline with reworked bosses. Stress levels Lv.0–Lv.10 are all freely selectable.',
  },
  {
    level: 1,
    nameZh: '开局带甲',
    nameEn: 'Opening Armor',
    descZh: '普通与精英敌人开战自带首回合护甲（Act 1~3：+6 / +10 / +14）。',
    descEn: 'Normal and Elite enemies start Turn 1 with Armor (Act 1–3: +6 / +10 / +14).',
  },
  {
    level: 2,
    nameZh: '血量加厚',
    nameEn: 'Reinforced HP',
    descZh: '普通敌人生命 +15%，精英与首领生命 +20%。',
    descEn: 'Normal enemies +15% Max HP; Elites and Bosses +20% Max HP.',
  },
  {
    level: 3,
    nameZh: '攻击加重',
    nameEn: 'Heavy Strikes',
    descZh: '敌人攻击伤害提升（Act 1~3：+1 / +2 / +3；多段攻击总伤封顶 +2 / +3 / +4）。',
    descEn: 'Enemy attack damage rises (Act 1–3: +1 / +2 / +3; multi-hits capped at +2 / +3 / +4 total).',
  },
  {
    level: 4,
    nameZh: '限时催促',
    nameEn: 'Turn Timer',
    descZh: '普通战第 5 回合、精英/首领战第 8 回合起，每回合末存活敌人过载 +2。',
    descEn: 'From Turn 5 (Normal) or Turn 8 (Elite/Boss), living enemies gain +2 Overclock each turn end.',
  },
  {
    level: 5,
    nameZh: '半血反扑',
    nameEn: 'Half-HP Surge',
    descZh: '精英与首领首次跌破半血时，清除自身 1 层元素异常并给玩家施加 1 层「过热」。',
    descEn: 'First time Elites/Bosses drop below 50% HP, cleanse 1 element and apply 1 Overheat to you.',
  },
  {
    level: 6,
    nameZh: '攻守兼备',
    nameEn: 'Armored Assault',
    descZh: '精英与首领的纯攻击行动额外附带护甲（Act 1~3：+4 / +6 / +8）。',
    descEn: 'Pure-attack intents of Elites and Bosses also grant Armor (Act 1–3: +4 / +6 / +8).',
  },
  {
    level: 7,
    nameZh: '回血抉择',
    nameEn: 'Heal vs. Upgrade',
    descZh: '第 2、3 章检查点不再自动满血：二选一「满血但跳过强化」或「回 35% 已损生命、照常强化」。',
    descEn: 'Act 2/3 Checkpoints no longer auto-heal: pick Full Heal (skip upgrade) or 35% missing HP (keep upgrade).',
  },
  {
    level: 8,
    nameZh: '危险回合',
    nameEn: 'Spike Turn',
    descZh: '精英与首领战开战预告 1 个高危回合（第 3 或第 4 回合），该回合敌方攻击伤害 +25%。',
    descEn: 'Elite/Boss fights telegraph 1 Spike Turn (Turn 3 or 4) with +25% enemy attack damage.',
  },
  {
    level: 9,
    nameZh: '首领觉醒',
    nameEn: 'Awakened Bosses',
    descZh: '全部 6 个首领启用强化版机制。',
    descEn: 'All 6 Bosses activate upgraded signature mechanics.',
  },
  {
    level: 10,
    nameZh: '终极词条',
    nameEn: 'Apex Affixes',
    descZh: '精英与首领开局携带 1 条地图可预见的强化词条，且全敌生命再 +15%。',
    descEn: 'Elites/Bosses carry 1 map-telegraphed affix, and all enemies gain another +15% Max HP.',
  },
] as const;

export function getStressTierDef(level: number): StressTierDef {
  return STRESS_TIERS[clampStressLevel(level)];
}

export function getActiveStressTiers(level: number): StressTierDef[] {
  const lv = clampStressLevel(level);
  if (lv <= 0) return [];
  return STRESS_TIERS.slice(1, lv + 1);
}

export function getStressOpeningArmor(
  stressLevel: number,
  act: ActNumber,
  tier: 'normal' | 'elite' | 'boss'
): number {
  if (clampStressLevel(stressLevel) < 1) return 0;
  if (tier === 'boss') return 0;
  if (act >= 3) return 14;
  if (act === 2) return 10;
  return 6;
}

export function getStressHpMult(
  stressLevel: number,
  tier: 'normal' | 'elite' | 'boss'
): number {
  const lv = clampStressLevel(stressLevel);
  let mult = 1;
  if (lv >= 2) {
    mult *= tier === 'normal' ? 1.15 : 1.2;
  }
  if (lv >= 10) {
    mult *= 1.15;
  }
  return mult;
}

export function getStressDmgBonus(
  stressLevel: number,
  act: ActNumber,
  isMulti: boolean,
  times = 1
): number {
  if (clampStressLevel(stressLevel) < 3) return 0;
  if (!isMulti) {
    return act >= 3 ? 3 : act === 2 ? 2 : 1;
  }
  // Multi-hit cap: total bonus <= +2 / +3 / +4
  const totalCap = act >= 3 ? 4 : act === 2 ? 3 : 2;
  const hitCount = Math.max(1, times);
  return Math.max(0, Math.floor(totalCap / hitCount));
}

export function getStressPureAttackArmor(
  stressLevel: number,
  act: ActNumber,
  tier: 'normal' | 'elite' | 'boss'
): number {
  if (clampStressLevel(stressLevel) < 6) return 0;
  if (tier === 'normal') return 0;
  if (act >= 3) return 8;
  if (act === 2) return 6;
  return 4;
}

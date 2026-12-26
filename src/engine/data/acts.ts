import type { ActNumber } from '../types';

export const TOTAL_ACTS = 3;

export interface ActDef {
  id: ActNumber;
  shortLabel: string;
  name: string;
  enName: string;
  bossId: string;
  accentColor: string;
  normalHpScale: number;
  eliteHpScale: number;
  bossHpScale: number;
  dmgBonus: number;
  multiHitDmgBonus: number;
}

export const ACT_DEFS: Record<ActNumber, ActDef> = {
  1: {
    id: 1,
    shortLabel: 'ACT I',
    name: '第一章 · 预训练沙盒',
    enName: 'ACT I // PRE-TRAINING SANDBOX',
    bossId: 'boss_429',
    accentColor: '#2563EB',
    normalHpScale: 1.0,
    eliteHpScale: 1.0,
    bossHpScale: 1.0,
    dmgBonus: 0,
    multiHitDmgBonus: 0,
  },
  2: {
    id: 2,
    shortLabel: 'ACT II',
    name: '第二章 · 对齐深水区',
    enName: 'ACT II // ALIGNMENT ABYSS',
    bossId: 'boss_alignment_core',
    accentColor: '#0D9488',
    normalHpScale: 1.38,
    eliteHpScale: 1.32,
    bossHpScale: 1.25,
    dmgBonus: 2,
    multiHitDmgBonus: 1,
  },
  3: {
    id: 3,
    shortLabel: 'ACT III',
    name: '第三章 · 终审奇点殿',
    enName: 'ACT III // SOTA SINGULARITY',
    bossId: 'boss_benchmark_overlord',
    accentColor: '#BE123C',
    normalHpScale: 1.72,
    eliteHpScale: 1.62,
    bossHpScale: 1.45,
    dmgBonus: 4,
    multiHitDmgBonus: 2,
  },
};

export function getActDef(act: number): ActDef {
  if (act === 2) return ACT_DEFS[2];
  if (act >= 3) return ACT_DEFS[3];
  return ACT_DEFS[1];
}

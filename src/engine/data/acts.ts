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

export function getGlobalActNumber(act: number, loop = 1): number {
  return (Math.max(1, loop) - 1) * TOTAL_ACTS + Math.max(1, act);
}

export interface EndlessLoopScaling {
  hpMult: number;
  dmgMult: number;
  bonusBlock: number;
  bossOverclock: number;
  eliteBossGuardrail: number;
}

export function getEndlessLoopScaling(loop = 1): EndlessLoopScaling {
  if (loop <= 1) {
    return {
      hpMult: 1,
      dmgMult: 1,
      bonusBlock: 0,
      bossOverclock: 0,
      eliteBossGuardrail: 0,
    };
  }
  const extra = loop - 1;
  return {
    hpMult: Number(Math.pow(1.4, extra).toFixed(3)),
    dmgMult: Number((1 + 0.2 * extra).toFixed(2)),
    bonusBlock: extra * 6,
    bossOverclock: extra,
    eliteBossGuardrail: loop >= 3 ? 1 : 0,
  };
}

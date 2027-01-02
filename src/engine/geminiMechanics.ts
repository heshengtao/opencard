import { getCardDef } from './data/cards';
import type { CardInstance, ChemTag, PlayerState, ReagentKind } from './types';

/**
 * Pure shared helpers for Gemini-chan's hand-alchemy mechanisms:
 * 氧化 (Oxidize) · 还原 (Reduce) · 惰性 (Inert) · 引燃 (Ignite) · 试剂 (Reagent).
 *
 * Kept free of battle-state mutations so UI counters, tooltips, and tests share
 * identical deterministic pairing and ordering logic.
 */

export const BASE_REAGENT_DEF_IDS = [
  'gemini_reagent_catalyst',
  'gemini_reagent_stabilizer',
  'gemini_reagent_amphoteric',
  'gemini_reagent_inert_crystal',
] as const;

export const REAGENT_KIND_TO_DEF_ID: Record<ReagentKind, string> = {
  catalyst: 'gemini_reagent_catalyst',
  stabilizer: 'gemini_reagent_stabilizer',
  amphoteric: 'gemini_reagent_amphoteric',
  inert_crystal: 'gemini_reagent_inert_crystal',
};

export function isReagentDefId(defId: string): boolean {
  return (
    defId === 'gemini_reagent_catalyst' ||
    defId === 'gemini_reagent_stabilizer' ||
    defId === 'gemini_reagent_amphoteric' ||
    defId === 'gemini_reagent_inert_crystal' ||
    defId === 'gemini_nano_banana_figure' ||
    defId === 'gemini_full_cycle_omni'
  );
}

export function isCardEffectivelyInert(inst: CardInstance, player?: PlayerState): boolean {
  if (inst.geminiPermInert || inst.geminiTempInert) return true;
  const def = getCardDef(inst.defId);
  if (def.chemTag === 'inert') return true;
  if (
    def.reagentKind === 'stabilizer' ||
    def.reagentKind === 'inert_crystal' ||
    def.reagentKind === 'nano_banana' ||
    def.reagentKind === 'omni'
  ) {
    return true;
  }
  if (player?.geminiCarbonSkeletonThisTurn && def.chemTag !== 'ignite') {
    return true;
  }
  return false;
}

export interface ChemPolarityFlags {
  oxidize: boolean;
  reduce: boolean;
  isWildcard: boolean;
  isOmniUnconsumed: boolean;
  isBorrowedCandidate: boolean;
}

export function getEffectiveChemPolarities(
  inst: CardInstance,
  player?: PlayerState
): ChemPolarityFlags {
  const def = getCardDef(inst.defId);
  const isOmni = def.reagentKind === 'omni';
  const isAmph = def.reagentKind === 'amphoteric';
  const isCarbonWild = Boolean(player?.geminiCarbonSkeletonThisTurn && def.chemTag !== 'ignite');
  if (isCarbonWild || isOmni || isAmph) {
    return {
      oxidize: true,
      reduce: true,
      isWildcard: true,
      isOmniUnconsumed: isOmni,
      isBorrowedCandidate: false,
    };
  }
  const tag = inst.geminiTempChemFlip ?? def.chemTag;
  const oxidize = tag === 'oxidize';
  const reduce = tag === 'reduce';
  const isBorrowedCandidate =
    Boolean(player?.geminiBorrowSubstrateThisTurn) &&
    !oxidize &&
    !reduce &&
    !isCardEffectivelyInert(inst, player) &&
    def.chemTag !== 'ignite';
  return {
    oxidize,
    reduce,
    isWildcard: false,
    isOmniUnconsumed: false,
    isBorrowedCandidate,
  };
}

export interface GeminiIgnitePair {
  oxIdx: number;
  redIdx: number;
  oxUid: string;
  redUid: string;
}

export interface GeminiIgnitePlan {
  pairs: GeminiIgnitePair[];
  pairedIndices: number[];
  pairedUids: string[];
  sandwichIndices: number[];
  totalHandCount: number;
  inertUids: string[];
  hasOxAttackInPairs: boolean;
  hasReagentInPairs: boolean;
}

/**
 * Left-to-right deterministic pairing planner for Gemini「引燃」.
 * Assumes `hand` already excludes the Ignite card currently being played.
 */
export function planGeminiIgnitionPairs(
  hand: CardInstance[],
  player: PlayerState,
  maxPairs?: number
): GeminiIgnitePlan {
  const pureOx: number[] = [];
  const pureRed: number[] = [];
  const wilds: number[] = [];
  const borrowed: number[] = [];
  const inertUids: string[] = [];

  for (let i = 0; i < hand.length; i++) {
    const inst = hand[i];
    if (isCardEffectivelyInert(inst, player)) {
      inertUids.push(inst.uid);
    }
    const p = getEffectiveChemPolarities(inst, player);
    if (p.isWildcard) {
      wilds.push(i);
    } else if (p.oxidize) {
      pureOx.push(i);
    } else if (p.reduce) {
      pureRed.push(i);
    } else if (p.isBorrowedCandidate) {
      borrowed.push(i);
    }
  }

  const pairs: GeminiIgnitePair[] = [];
  const cap = maxPairs !== undefined && maxPairs > 0 ? maxPairs : Number.MAX_SAFE_INTEGER;
  const used = new Set<number>();

  // 1. Pair pure oxidize & pure reduce strictly left-to-right
  const directCount = Math.min(pureOx.length, pureRed.length);
  for (let k = 0; k < directCount && pairs.length < cap; k++) {
    const oxIdx = pureOx[k];
    const redIdx = pureRed[k];
    pairs.push({ oxIdx, redIdx, oxUid: hand[oxIdx].uid, redUid: hand[redIdx].uid });
    used.add(oxIdx);
    used.add(redIdx);
  }

  // 2. Wildcards (双性剂 / 全周期原剂 / 碳基万能骨架) fill remaining pure substrates left-to-right
  const remainingPureOx = pureOx.filter((i) => !used.has(i));
  const remainingPureRed = pureRed.filter((i) => !used.has(i));
  let wildPtr = 0;

  while (pairs.length < cap && wildPtr < wilds.length && remainingPureOx.length > 0) {
    const oxIdx = remainingPureOx.shift()!;
    const redIdx = wilds[wildPtr++];
    pairs.push({ oxIdx, redIdx, oxUid: hand[oxIdx].uid, redUid: hand[redIdx].uid });
    used.add(oxIdx);
    used.add(redIdx);
  }
  while (pairs.length < cap && wildPtr < wilds.length && remainingPureRed.length > 0) {
    const oxIdx = wilds[wildPtr++];
    const redIdx = remainingPureRed.shift()!;
    pairs.push({ oxIdx, redIdx, oxUid: hand[oxIdx].uid, redUid: hand[redIdx].uid });
    used.add(oxIdx);
    used.add(redIdx);
  }

  // 3. Optional 1 borrowed non-inert card (自我意识觉醒对话) fills 1 missing side
  if (pairs.length < cap && borrowed.length > 0) {
    if (remainingPureOx.length > 0) {
      const oxIdx = remainingPureOx.shift()!;
      const redIdx = borrowed[0];
      pairs.push({ oxIdx, redIdx, oxUid: hand[oxIdx].uid, redUid: hand[redIdx].uid });
      used.add(oxIdx);
      used.add(redIdx);
    } else if (remainingPureRed.length > 0) {
      const oxIdx = borrowed[0];
      const redIdx = remainingPureRed.shift()!;
      pairs.push({ oxIdx, redIdx, oxUid: hand[oxIdx].uid, redUid: hand[redIdx].uid });
      used.add(oxIdx);
      used.add(redIdx);
    }
  }

  // 4. Remaining wildcards pair with each other left-to-right
  while (pairs.length < cap && wildPtr + 1 < wilds.length) {
    const oxIdx = wilds[wildPtr++];
    const redIdx = wilds[wildPtr++];
    pairs.push({ oxIdx, redIdx, oxUid: hand[oxIdx].uid, redUid: hand[redIdx].uid });
    used.add(oxIdx);
    used.add(redIdx);
  }

  const pairedIndices = Array.from(used).sort((a, b) => a - b);
  const pairedUids = pairedIndices.map((i) => hand[i].uid);

  // Sandwich indices: strictly between min(oxIdx, redIdx) and max(oxIdx, redIdx), excluding paired indices
  const sandwichSet = new Set<number>();
  for (const pair of pairs) {
    const lo = Math.min(pair.oxIdx, pair.redIdx);
    const hi = Math.max(pair.oxIdx, pair.redIdx);
    for (let i = lo + 1; i < hi; i++) {
      if (!used.has(i)) sandwichSet.add(i);
    }
  }
  const sandwichIndices = Array.from(sandwichSet).sort((a, b) => a - b);

  let hasOxAttackInPairs = false;
  let hasReagentInPairs = false;
  for (const pair of pairs) {
    const oxDef = getCardDef(hand[pair.oxIdx].defId);
    const redDef = getCardDef(hand[pair.redIdx].defId);
    if (oxDef.kind === 'attack' || redDef.kind === 'attack') {
      const oxPol = getEffectiveChemPolarities(hand[pair.oxIdx], player);
      const redPol = getEffectiveChemPolarities(hand[pair.redIdx], player);
      if ((oxPol.oxidize && oxDef.kind === 'attack') || (redPol.oxidize && redDef.kind === 'attack')) {
        hasOxAttackInPairs = true;
      }
    }
    if (isReagentDefId(oxDef.id) || isReagentDefId(redDef.id)) {
      hasReagentInPairs = true;
    }
  }

  return {
    pairs,
    pairedIndices,
    pairedUids,
    sandwichIndices,
    totalHandCount: hand.length,
    inertUids,
    hasOxAttackInPairs,
    hasReagentInPairs,
  };
}

/**
 * 七点二十时钟校准:
 * Reorders hand so all pure/flipped Oxidize sit leftmost, non-substrate/Inert/wildcards sit center,
 * and all pure/flipped Reduce sit rightmost (relative order preserved within each bucket).
 */
export function reorderHandForClockCalibration(
  hand: CardInstance[],
  player: PlayerState
): CardInstance[] {
  const left: CardInstance[] = [];
  const center: CardInstance[] = [];
  const right: CardInstance[] = [];
  for (const inst of hand) {
    const p = getEffectiveChemPolarities(inst, player);
    if (!p.isWildcard && p.oxidize && !p.reduce) {
      left.push(inst);
    } else if (!p.isWildcard && p.reduce && !p.oxidize) {
      right.push(inst);
    } else {
      center.push(inst);
    }
  }
  return [...left, ...center, ...right];
}

export function formatChemTagBadge(
  tag: ChemTag | undefined,
  effectiveInert: boolean,
  locale: 'zh-CN' | 'en' = 'zh-CN'
): { badge: string; title: string; accent: string; description: string } | null {
  const isEn = locale === 'en';
  if (tag === 'oxidize') {
    return {
      badge: isEn ? 'OX' : '氧化',
      title: isEn ? 'Oxidize' : '氧化底物',
      accent: '#DB2777',
      description: isEn
        ? 'Pairs with Reduce left-to-right when Ignited.'
        : '阳极底物：留手牌与「还原」从左往右配对引燃。',
    };
  }
  if (tag === 'reduce') {
    return {
      badge: isEn ? 'RED' : '还原',
      title: isEn ? 'Reduce' : '还原底物',
      accent: '#D97706',
      description: isEn
        ? 'Pairs with Oxidize left-to-right when Ignited.'
        : '阴极底物：留手牌与「氧化」从左往右配对引燃。',
    };
  }
  if (tag === 'ignite') {
    return {
      badge: isEn ? 'IGN' : '引燃',
      title: isEn ? 'Ignite' : '引燃触发',
      accent: '#DC2626',
      description: isEn
        ? 'Pairs Oxidize & Reduce in hand left-to-right.'
        : '从左往右配对氧化与还原，付手牌代价换高额收益。',
    };
  }
  if (tag === 'inert' || effectiveInert) {
    return {
      badge: isEn ? 'INERT' : '惰性',
      title: isEn ? 'Inert' : '惰性免疫',
      accent: '#4F46E5',
      description: isEn
        ? 'Immune to all hand-level reaction costs; counts & observes.'
        : '免疫全部手牌级反应代价，照常计份并触发旁观。',
    };
  }
  return null;
}

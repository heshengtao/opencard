import { getCardDef } from './data/cards';
import type { CardInstance, ChemTag, PlayerState, ReagentKind } from './types';

/**
 * Pure shared helpers for Gemini-chan's hand-alchemy mechanisms (v2.0):
 * 氧化 (Oxidize) · 还原 (Reduce) · 惰性 (Inert) · 引燃 (Ignite) · 激发 (Excitation) · 试剂 (Reagent).
 *
 * Kept free of battle-state mutations so UI counters, tooltips, and tests share
 * identical deterministic closest-pair interval pairing logic.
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
  lo: number;
  hi: number;
}

export interface GeminiIgnitePlan {
  pairs: GeminiIgnitePair[];
  pairedIndices: number[];
  pairedUids: string[];
  /** Inclusive reaction interval [lo..hi], length S >= 2 when a pair exists. */
  intervalIndices: number[];
  intervalUids: string[];
  /** Strictly between pair endpoints (lo..hi), length W >= 0. */
  sandwichIndices: number[];
  sandwichUids: string[];
  /** Count of effectively Inert cards seated inside [lo..hi]. */
  intervalInertCount: number;
  totalHandCount: number;
  inertUids: string[];
  hasOxAttackInPairs: boolean;
  hasReagentInPairs: boolean;
}

/**
 * Closest-pair deterministic planner for Gemini「引燃」.
 * Always chooses at most ONE pair (lo, hi) minimizing distance (hi - lo).
 * Tie-breaker on equal distance:
 *   1. Fewer wildcard / borrowed substitutions (0 < 1 < 2)
 *   2. Smaller lo (leftmost)
 *   3. Smaller hi
 * Assumes `hand` already excludes the Ignite card currently being played.
 */
export function planGeminiIgnitionPairs(
  hand: CardInstance[],
  player: PlayerState
): GeminiIgnitePlan {
  const pols: ChemPolarityFlags[] = [];
  const inertUids: string[] = [];
  const inertFlags: boolean[] = [];

  for (let i = 0; i < hand.length; i++) {
    const inst = hand[i];
    const inert = isCardEffectivelyInert(inst, player);
    inertFlags.push(inert);
    if (inert) inertUids.push(inst.uid);
    pols.push(getEffectiveChemPolarities(inst, player));
  }

  let best: {
    lo: number;
    hi: number;
    oxIdx: number;
    redIdx: number;
    dist: number;
    penalty: number;
  } | null = null;

  for (let lo = 0; lo < hand.length; lo++) {
    const a = pols[lo];
    const aPureOx = !a.isWildcard && a.oxidize && !a.reduce;
    const aPureRed = !a.isWildcard && a.reduce && !a.oxidize;
    const aCanAny = a.isWildcard || a.isBorrowedCandidate;
    if (!aPureOx && !aPureRed && !aCanAny) continue;

    for (let hi = lo + 1; hi < hand.length; hi++) {
      const b = pols[hi];
      const bPureOx = !b.isWildcard && b.oxidize && !b.reduce;
      const bPureRed = !b.isWildcard && b.reduce && !b.oxidize;
      const bCanAny = b.isWildcard || b.isBorrowedCandidate;
      if (!bPureOx && !bPureRed && !bCanAny) continue;

      let oxIdx = -1;
      let redIdx = -1;
      let penalty = 0;

      if (aPureOx && bPureRed) {
        oxIdx = lo;
        redIdx = hi;
        penalty = 0;
      } else if (aPureRed && bPureOx) {
        oxIdx = hi;
        redIdx = lo;
        penalty = 0;
      } else if (aPureOx && b.isWildcard) {
        oxIdx = lo;
        redIdx = hi;
        penalty = 1;
      } else if (a.isWildcard && bPureOx) {
        oxIdx = hi;
        redIdx = lo;
        penalty = 1;
      } else if (aPureRed && b.isWildcard) {
        oxIdx = hi;
        redIdx = lo;
        penalty = 1;
      } else if (a.isWildcard && bPureRed) {
        oxIdx = lo;
        redIdx = hi;
        penalty = 1;
      } else if (aPureOx && b.isBorrowedCandidate) {
        oxIdx = lo;
        redIdx = hi;
        penalty = 2;
      } else if (a.isBorrowedCandidate && bPureOx) {
        oxIdx = hi;
        redIdx = lo;
        penalty = 2;
      } else if (aPureRed && b.isBorrowedCandidate) {
        oxIdx = hi;
        redIdx = lo;
        penalty = 2;
      } else if (a.isBorrowedCandidate && bPureRed) {
        oxIdx = lo;
        redIdx = hi;
        penalty = 2;
      } else if (a.isWildcard && b.isWildcard) {
        oxIdx = lo;
        redIdx = hi;
        penalty = 2;
      } else {
        continue;
      }

      const dist = hi - lo;
      if (
        !best ||
        dist < best.dist ||
        (dist === best.dist &&
          (penalty < best.penalty ||
            (penalty === best.penalty &&
              (lo < best.lo || (lo === best.lo && hi < best.hi)))))
      ) {
        best = { lo, hi, oxIdx, redIdx, dist, penalty };
      }
    }
  }

  if (!best) {
    return {
      pairs: [],
      pairedIndices: [],
      pairedUids: [],
      intervalIndices: [],
      intervalUids: [],
      sandwichIndices: [],
      sandwichUids: [],
      intervalInertCount: 0,
      totalHandCount: hand.length,
      inertUids,
      hasOxAttackInPairs: false,
      hasReagentInPairs: false,
    };
  }

  const pair: GeminiIgnitePair = {
    oxIdx: best.oxIdx,
    redIdx: best.redIdx,
    oxUid: hand[best.oxIdx].uid,
    redUid: hand[best.redIdx].uid,
    lo: best.lo,
    hi: best.hi,
  };
  const pairedIndices = [best.lo, best.hi];
  const pairedUids = [hand[best.lo].uid, hand[best.hi].uid];

  const intervalIndices: number[] = [];
  const intervalUids: string[] = [];
  const sandwichIndices: number[] = [];
  const sandwichUids: string[] = [];
  let intervalInertCount = 0;

  for (let i = best.lo; i <= best.hi; i++) {
    intervalIndices.push(i);
    intervalUids.push(hand[i].uid);
    if (inertFlags[i]) intervalInertCount += 1;
    if (i > best.lo && i < best.hi) {
      sandwichIndices.push(i);
      sandwichUids.push(hand[i].uid);
    }
  }

  const oxDef = getCardDef(hand[best.oxIdx].defId);
  const redDef = getCardDef(hand[best.redIdx].defId);
  const oxPol = pols[best.oxIdx];
  const redPol = pols[best.redIdx];
  const hasOxAttackInPairs =
    (oxPol.oxidize && oxDef.kind === 'attack') ||
    (redPol.oxidize && redDef.kind === 'attack');
  const hasReagentInPairs = isReagentDefId(oxDef.id) || isReagentDefId(redDef.id);

  return {
    pairs: [pair],
    pairedIndices,
    pairedUids,
    intervalIndices,
    intervalUids,
    sandwichIndices,
    sandwichUids,
    intervalInertCount,
    totalHandCount: hand.length,
    inertUids,
    hasOxAttackInPairs,
    hasReagentInPairs,
  };
}

/**
 * Returns true iff the remaining hand (excluding `cardUid`) contains a valid Oxidize+Reduce pair.
 */
export function isGeminiCardIgniteReady(
  hand: CardInstance[],
  cardUid: string,
  player: PlayerState
): boolean {
  const remaining = hand.filter((c) => c.uid !== cardUid);
  return planGeminiIgnitionPairs(remaining, player).pairs.length > 0;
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
  locale: 'zh-CN' | 'en' = 'zh-CN',
  igniteReady = false
): {
  id: string;
  badge: string;
  title: string;
  accent: string;
  description: string;
  gradient?: string;
  borderColor?: string;
  textColor?: string;
  barcodeColor?: string;
} | null {
  const isEn = locale === 'en';
  if (tag === 'oxidize') {
    return {
      id: 'chem_oxidize',
      badge: isEn ? 'OX' : '氧化',
      title: isEn ? 'Oxidize' : '氧化底物',
      accent: '#DB2777',
      description: isEn
        ? 'Pairs with the closest Reduce card when Ignited.'
        : '阳极底物：留手牌与最近的「还原」配对引燃。',
    };
  }
  if (tag === 'reduce') {
    return {
      id: 'chem_reduce',
      badge: isEn ? 'RED' : '还原',
      title: isEn ? 'Reduce' : '还原底物',
      accent: '#D97706',
      description: isEn
        ? 'Pairs with the closest Oxidize card when Ignited.'
        : '阴极底物：留手牌与最近的「氧化」配对引燃。',
    };
  }
  if (tag === 'ignite') {
    if (igniteReady) {
      return {
        id: 'chem_ignite_ready',
        badge: isEn ? 'IGNITE!' : '可引燃',
        title: isEn ? 'Ignite Ready' : '可引燃就绪',
        accent: '#EA580C',
        description: isEn
          ? 'Ready! Pairs the closest Oxidize & Reduce cards in hand.'
          : '手牌存在可配对的氧化与还原，打出即引燃最近的一对！',
        gradient: 'linear-gradient(125deg, #FEF08A 0%, #FDBA74 42%, #FCA5A5 82%, #FDE047 100%)',
        borderColor: '#EA580C',
        textColor: '#7C2D12',
        barcodeColor: '#C2410C',
      };
    }
    return {
      id: 'chem_ignite',
      badge: isEn ? 'IGN' : '引燃',
      title: isEn ? 'Ignite' : '引燃触发',
      accent: '#DC2626',
      description: isEn
        ? 'Needs an Oxidize & Reduce card in hand; pairs the closest two.'
        : '默认弃置最接近的一对氧化/还原及其间非惰性牌，触发反应。',
    };
  }
  if (tag === 'inert' || effectiveInert) {
    return {
      id: 'chem_inert',
      badge: isEn ? 'INERT' : '惰性',
      title: isEn ? 'Inert' : '惰性免疫',
      accent: '#4F46E5',
      description: isEn
        ? 'Immune to all hand-level reaction costs; counts & triggers Excitation.'
        : '不受化学反应代价影响，照常计入区间并可触发「激发」。',
    };
  }
  return null;
}

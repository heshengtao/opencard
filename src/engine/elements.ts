import type { ElementMap, ElementType } from './types';

export const ALL_ELEMENTS: ElementType[] = ['thermal', 'cryo', 'volt', 'entropy'];

export const ELEMENT_META: Record<
  ElementType,
  { zh: string; en: string; icon: string; color: string; bg: string; debuffZh: string; debuffEn: string }
> = {
  thermal: {
    zh: '过热',
    en: 'OVERHEAT',
    icon: '🔥',
    color: '#FFFFFF',
    bg: '#DC2626',
    debuffZh: '回合末受 4 点伤害',
    debuffEn: '4 dmg at turn end',
  },
  cryo: {
    zh: '冰冻',
    en: 'FREEZE',
    icon: '❄️',
    color: '#FFFFFF',
    bg: '#0284C7',
    debuffZh: '攻击伤害 -25%',
    debuffEn: 'Attack dmg -25%',
  },
  volt: {
    zh: '触电',
    en: 'SHOCK',
    icon: '⚡',
    color: '#181A1F',
    bg: '#FACC15',
    debuffZh: '受到伤害 +25%',
    debuffEn: 'Damage taken +25%',
  },
  entropy: {
    zh: '病毒',
    en: 'VIRUS',
    icon: '☣️',
    color: '#FFFFFF',
    bg: '#15803D',
    debuffZh: '获得护甲 -30%',
    debuffEn: 'Armor gained -30%',
  },
};

export type ElementalReactionId =
  | 'melt_shock' // thermal + cryo -> 炸管融化
  | 'short_circuit' // volt + cryo -> 死机短路
  | 'chassis_fire' // thermal + volt -> 机箱起火
  | 'virus_spread'; // entropy + any -> 病毒扩散

export interface ElementalReactionOutcome {
  id: ElementalReactionId;
  labelZh: string;
  labelEn: string;
  otherElement: ElementType;
}

/**
 * Resolves whether applying `incoming` onto `existing` triggers one of the 4 symmetric reactions.
 * Returns null if no opposing/different element is present (duration simply refreshes).
 */
export function resolveReaction(
  existing: ElementMap | undefined,
  incoming: ElementType
): ElementalReactionOutcome | null {
  if (!existing) return null;
  const present = ALL_ELEMENTS.filter((el) => (existing[el] ?? 0) > 0 && el !== incoming);
  if (present.length === 0) return null;
  const other = present[0];

  const pair = new Set<ElementType>([incoming, other]);
  if (pair.has('thermal') && pair.has('cryo')) {
    return {
      id: 'melt_shock',
      labelZh: '炸管融化！',
      labelEn: 'THERMAL SHOCK!',
      otherElement: other,
    };
  }
  if (pair.has('volt') && pair.has('cryo')) {
    return {
      id: 'short_circuit',
      labelZh: '死机短路！',
      labelEn: 'SHORT CIRCUIT!',
      otherElement: other,
    };
  }
  if (pair.has('thermal') && pair.has('volt')) {
    return {
      id: 'chassis_fire',
      labelZh: '机箱起火！',
      labelEn: 'ARC OVERLOAD!',
      otherElement: other,
    };
  }
  // entropy + any other element
  const spreadEl = incoming === 'entropy' ? other : incoming;
  return {
    id: 'virus_spread',
    labelZh: '病毒扩散！',
    labelEn: 'VIRUS SPREAD!',
    otherElement: spreadEl,
  };
}

export function decayElements(existing: ElementMap | undefined): {
  next: ElementMap;
  thermalBurn: number;
} {
  const next: ElementMap = {};
  let thermalBurn = 0;
  if (!existing) return { next, thermalBurn };
  for (const el of ALL_ELEMENTS) {
    const turns = existing[el] ?? 0;
    if (turns <= 0) continue;
    if (el === 'thermal') thermalBurn = 4;
    if (turns > 1) next[el] = turns - 1;
  }
  return { next, thermalBurn };
}

export function hasAnyElement(existing: ElementMap | undefined): boolean {
  if (!existing) return false;
  return ALL_ELEMENTS.some((el) => (existing[el] ?? 0) > 0);
}

export function getActiveElementList(existing: ElementMap | undefined): Array<{ element: ElementType; turns: number }> {
  if (!existing) return [];
  const out: Array<{ element: ElementType; turns: number }> = [];
  for (const el of ALL_ELEMENTS) {
    const turns = existing[el] ?? 0;
    if (turns > 0) out.push({ element: el, turns });
  }
  return out;
}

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
    debuffZh: '下X次受到的伤害+50%',
    debuffEn: 'Next X hits taken +50%',
  },
  cryo: {
    zh: '冰冻',
    en: 'FREEZE',
    icon: '❄️',
    color: '#FFFFFF',
    bg: '#0284C7',
    debuffZh: '下X次造成的伤害-50%',
    debuffEn: 'Next X hits dealt -50%',
  },
  volt: {
    zh: '触电',
    en: 'SHOCK',
    icon: '⚡',
    color: '#181A1F',
    bg: '#FACC15',
    debuffZh: '下X次获得的护甲-50%',
    debuffEn: 'Next X armor gains -50%',
  },
  entropy: {
    zh: '病毒',
    en: 'VIRUS',
    icon: '☣️',
    color: '#FFFFFF',
    bg: '#15803D',
    debuffZh: '下X次造成的任意效果有50%概率丢失',
    debuffEn: 'Next X effects: 50% chance to fizzle',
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
  /** For virus_spread: the non-entropy element being spread. */
  otherElement: ElementType;
}

/**
 * Returns the symmetric pairwise reaction between two distinct elements, or null for identical elements.
 */
export function getPairReaction(a: ElementType, b: ElementType): ElementalReactionOutcome | null {
  if (a === b) return null;
  const pair = new Set<ElementType>([a, b]);
  if (pair.has('thermal') && pair.has('cryo')) {
    return {
      id: 'melt_shock',
      labelZh: '炸管融化！',
      labelEn: 'THERMAL SHOCK!',
      otherElement: b,
    };
  }
  if (pair.has('volt') && pair.has('cryo')) {
    return {
      id: 'short_circuit',
      labelZh: '死机短路！',
      labelEn: 'SHORT CIRCUIT!',
      otherElement: b,
    };
  }
  if (pair.has('thermal') && pair.has('volt')) {
    return {
      id: 'chassis_fire',
      labelZh: '机箱起火！',
      labelEn: 'ARC OVERLOAD!',
      otherElement: b,
    };
  }
  // entropy + any other element: spread the non-entropy element
  const spreadEl = a === 'entropy' ? b : a;
  return {
    id: 'virus_spread',
    labelZh: '病毒扩散！',
    labelEn: 'VIRUS SPREAD!',
    otherElement: spreadEl,
  };
}

/**
 * Active distinct elements in attachment (insertion) order — the reaction order.
 */
export function orderedActiveElements(elements: ElementMap | undefined): ElementType[] {
  if (!elements) return [];
  const out: ElementType[] = [];
  for (const key of Object.keys(elements)) {
    const el = key as ElementType;
    if (ALL_ELEMENTS.includes(el) && (elements[el] ?? 0) > 0) out.push(el);
  }
  return out;
}

/**
 * Resolves whether applying `incoming` onto `existing` triggers a reaction with the
 * earliest-attached different element. Returns null when no distinct element is present.
 */
export function resolveReaction(
  existing: ElementMap | undefined,
  incoming: ElementType
): ElementalReactionOutcome | null {
  if (!existing) return null;
  const present = orderedActiveElements(existing).filter((el) => el !== incoming);
  if (present.length === 0) return null;
  return getPairReaction(incoming, present[0]);
}

export function hasAnyElement(existing: ElementMap | undefined): boolean {
  return orderedActiveElements(existing).length > 0;
}

export function getActiveElementList(existing: ElementMap | undefined): Array<{ element: ElementType; turns: number }> {
  return orderedActiveElements(existing).map((element) => ({
    element,
    turns: existing?.[element] ?? 0,
  }));
}

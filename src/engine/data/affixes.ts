import { pickOneDeterministic } from '../rng';
import type { AffixRarity, CardAffixDef, CardAffixId, CardEffect, CardInstance } from '../types';
import { getCardDef } from './cards';

export const MAX_DEFAULT_CARD_AFFIXES = 2;

export const AFFIX_RARITY_ORDER: AffixRarity[] = [
  'mythic',
  'legendary',
  'epic',
  'rare',
  'common',
];

export const AFFIX_RARITY_RANK: Record<AffixRarity, number> = {
  mythic: 5,
  legendary: 4,
  epic: 3,
  rare: 2,
  common: 1,
};

const PALETTE = {
  mythic: {
    gradient: 'linear-gradient(125deg, #181A1F 0%, #3F2E05 42%, #7F1D1D 76%, #181A1F 100%)',
    borderColor: '#F59E0B',
    textColor: '#FDE68A',
    barcodeColor: '#FBBF24',
    accent: '#F59E0B',
  },
  legendary: {
    gradient: 'linear-gradient(125deg, #FEF3C7 0%, #FDE68A 38%, #FDBA74 72%, #FEF9C3 100%)',
    borderColor: '#D97706',
    textColor: '#7C2D12',
    barcodeColor: '#C2410C',
    accent: '#EA580C',
  },
  epic: {
    gradient: 'linear-gradient(125deg, #F3E8FF 0%, #DDD6FE 42%, #FBCFE8 78%, #EDE9FE 100%)',
    borderColor: '#7C3AED',
    textColor: '#3B0764',
    barcodeColor: '#6D28D9',
    accent: '#7C3AED',
  },
  rare: {
    gradient: 'linear-gradient(125deg, #E0F2FE 0%, #BAE6FD 46%, #CCFBF1 100%)',
    borderColor: '#0284C7',
    textColor: '#0C4A6E',
    barcodeColor: '#0369A1',
    accent: '#0284C7',
  },
  common: {
    gradient: 'linear-gradient(125deg, #F8FAFC 0%, #E2E8F0 52%, #E0E7FF 100%)',
    borderColor: '#475569',
    textColor: '#0F172A',
    barcodeColor: '#334155',
    accent: '#475569',
  },
  thermal: {
    gradient: 'linear-gradient(125deg, #FEE2E2 0%, #FECACA 55%, #FFEDD5 100%)',
    borderColor: '#DC2626',
    textColor: '#7F1D1D',
    barcodeColor: '#B91C1C',
    accent: '#DC2626',
  },
  cryo: {
    gradient: 'linear-gradient(125deg, #E0F2FE 0%, #BAE6FD 55%, #DBEAFE 100%)',
    borderColor: '#0284C7',
    textColor: '#0C4A6E',
    barcodeColor: '#0369A1',
    accent: '#0284C7',
  },
  volt: {
    gradient: 'linear-gradient(125deg, #FEF9C3 0%, #FDE047 55%, #FEF3C7 100%)',
    borderColor: '#CA8A04',
    textColor: '#713F12',
    barcodeColor: '#A16207',
    accent: '#CA8A04',
  },
  virus: {
    gradient: 'linear-gradient(125deg, #DCFCE7 0%, #BBF7D0 55%, #ECFCCB 100%)',
    borderColor: '#15803D',
    textColor: '#14532D',
    barcodeColor: '#166534',
    accent: '#15803D',
  },
};

/**
 * Complete neutral Affix ("词条") catalog:
 * 1 Mythic + 2 Legendary + 4 Epic + 8 Rare + 16 Common = 31 stickers.
 */
export const AFFIXES: Record<CardAffixId, CardAffixDef> = {
  // ===== Mythic (1) =====
  affix_overclock_limit: {
    id: 'affix_overclock_limit',
    rarity: 'mythic',
    badge: '∞槽',
    badgeEn: '∞ TAG',
    name: '极限超频',
    nameEn: 'Limitless Overclock',
    description: '此牌不再有词条承载上限（即使已满 2 个词条也能贴附；同名词条仍不重复）。',
    descriptionEn: 'Removes the 2-affix limit on this card (attachable even when full; no duplicate affixes).',
    ...PALETTE.mythic,
    shopPrice: 145,
  },

  // ===== Legendary (2) =====
  affix_double: {
    id: 'affix_double',
    rarity: 'legendary',
    badge: '×2',
    badgeEn: '×2',
    name: '双倍触发',
    nameEn: 'Double Trigger',
    description: '打出此牌时，其全部效果触发两次。',
    descriptionEn: 'Triggers all effects of this card twice whenever played.',
    ...PALETTE.legendary,
    shopPrice: 125,
  },
  affix_zero_cost: {
    id: 'affix_zero_cost',
    rarity: 'legendary',
    badge: '0费',
    badgeEn: '0 COST',
    name: '恒定零费',
    nameEn: 'Fixed Zero',
    description: '此牌的基础算力消耗永久变为 0。',
    descriptionEn: 'Sets this card base Compute cost permanently to 0.',
    ...PALETTE.legendary,
    shopPrice: 125,
  },

  // ===== Epic (4) =====
  affix_mirror: {
    id: 'affix_mirror',
    rarity: 'epic',
    badge: '镜像',
    badgeEn: 'MIRROR',
    name: '镜像衍生',
    nameEn: 'Mirror Spawn',
    description: '每场战斗首次打出此牌时，在手牌生成 1 张它的 0 费临时归档镜像。',
    descriptionEn: 'First play each battle: add a 0-cost temporary Archive mirror copy to your hand.',
    ...PALETTE.epic,
    shopPrice: 100,
  },
  affix_guardrail: {
    id: 'affix_guardrail',
    rarity: 'epic',
    badge: '护栏',
    badgeEn: 'WARD',
    name: '护栏附着',
    nameEn: 'Guardrail Ward',
    description: '每场战斗首次打出此牌时，获得 1 层护栏（抵消下一次受到的伤害）。',
    descriptionEn: 'First play each battle: gain 1 Guardrail stack (negates the next hit taken).',
    ...PALETTE.epic,
    shopPrice: 100,
  },
  affix_top_deck: {
    id: 'affix_top_deck',
    rarity: 'epic',
    badge: '回顶',
    badgeEn: 'RETOP',
    name: '置顶回收',
    nameEn: 'Top-Deck Return',
    description: '打出此牌后不进弃牌堆，改为放回抽牌堆顶（每回合限 1 次）。',
    descriptionEn: 'After play, return this card to the top of your draw pile instead of discarding (max 1/turn).',
    ...PALETTE.epic,
    shopPrice: 100,
  },
  affix_stun: {
    id: 'affix_stun',
    rarity: 'epic',
    badge: '震荡',
    badgeEn: 'STUN',
    name: '震荡击晕',
    nameEn: 'Concussive Stun',
    description: '每场战斗首次打出此牌时，令目标（无目标则随机 1 名存活敌人）眩晕 1 回合。',
    descriptionEn: 'First play each battle: Stun the target (or 1 random living enemy) for 1 turn.',
    ...PALETTE.epic,
    shopPrice: 100,
  },

  // ===== Rare (8) =====
  affix_energy_save: {
    id: 'affix_energy_save',
    rarity: 'rare',
    badge: '节能',
    badgeEn: '-1E',
    name: '永久减费',
    nameEn: 'Cost Saver',
    description: '此牌的基础算力消耗永久 -1（最低为 0）。',
    descriptionEn: 'Permanently reduces this card base Compute cost by 1 (min 0).',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_quick_draw: {
    id: 'affix_quick_draw',
    rarity: 'rare',
    badge: '速抽',
    badgeEn: '+1D',
    name: '高速过牌',
    nameEn: 'Quick Draw',
    description: '打出此牌时，额外抽 1 张牌。',
    descriptionEn: 'Draw 1 extra card whenever you play this card.',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_recharge: {
    id: 'affix_recharge',
    rarity: 'rare',
    badge: '回充',
    badgeEn: '+1E',
    name: '算力回充',
    nameEn: 'Compute Surge',
    description: '每场战斗首次打出此牌时，获得 1 点算力。',
    descriptionEn: 'First play each battle: gain +1 Compute.',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_pierce: {
    id: 'affix_pierce',
    rarity: 'rare',
    badge: '穿甲',
    badgeEn: 'PIERCE',
    name: '穿透打击',
    nameEn: 'Armor Pierce',
    description: '此牌造成的伤害无视敌方护甲；若无直接伤害，打出时对随机敌人造成 6 点穿甲伤害。',
    descriptionEn: 'Direct damage ignores enemy Armor; otherwise deals 6 piercing damage to a random enemy.',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_enchant: {
    id: 'affix_enchant',
    rarity: 'rare',
    badge: '附魔',
    badgeEn: 'EL+2',
    name: '双层附魔',
    nameEn: 'Elemental Infuse',
    description: '打出此牌时，对目标（无目标则随机敌人）施加 2 层随机元素。',
    descriptionEn: 'On play: apply 2 stacks of a random Element to the target (or random enemy).',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_vampire: {
    id: 'affix_vampire',
    rarity: 'rare',
    badge: '吸血',
    badgeEn: 'LEECH',
    name: '生命窃取',
    nameEn: 'Siphon HP',
    description: '每场战斗首次打出此牌时，回复 3 点生命。',
    descriptionEn: 'First play each battle: restore 3 HP.',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_gold_rush: {
    id: 'affix_gold_rush',
    rarity: 'rare',
    badge: '淘金',
    badgeEn: '+8G',
    name: '战利赏金',
    nameEn: 'Gold Bounty',
    description: '每场战斗首次打出此牌时，获得 +8 金币。',
    descriptionEn: 'First play each battle: earn +8 bonus Gold.',
    ...PALETTE.rare,
    shopPrice: 75,
  },
  affix_grow: {
    id: 'affix_grow',
    rarity: 'rare',
    badge: '成长',
    badgeEn: 'GROW',
    name: '迭代成长',
    nameEn: 'Iterative Growth',
    description: '本场战斗中，每次打出此牌后，此牌本场的直接伤害与护甲永久 +2。',
    descriptionEn: 'After each play this battle, this card gains +2 direct damage and Armor for the battle.',
    ...PALETTE.rare,
    shopPrice: 75,
  },

  // ===== Common (16) =====
  affix_system: {
    id: 'affix_system',
    rarity: 'common',
    badge: '系统',
    badgeEn: 'SYS',
    name: '系统固有',
    nameEn: 'System Innate',
    description: '每场战斗必定出现在起手手牌中。',
    descriptionEn: 'Always starts in your opening hand at battle start.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_retain: {
    id: 'affix_retain',
    rarity: 'common',
    badge: '常驻',
    badgeEn: 'PIN',
    name: '手牌常驻',
    nameEn: 'Hand Pin',
    description: '回合结束时保留在手牌中，不会被弃置。',
    descriptionEn: 'Retained in hand at end of turn instead of discarded.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_light_t1: {
    id: 'affix_light_t1',
    rarity: 'common',
    badge: '轻装',
    badgeEn: 'T1 -1',
    name: '首回合轻装',
    nameEn: 'Turn-1 Light',
    description: '第 1 回合在手中时，算力消耗 -1（最低为 0）。',
    descriptionEn: 'Costs -1 Compute while in hand on Turn 1 (min 0).',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_prefetch: {
    id: 'affix_prefetch',
    rarity: 'common',
    badge: '预读',
    badgeEn: 'PRE+3A',
    name: '抽牌预读',
    nameEn: 'Draw Prefetch',
    description: '每次抽到此牌时，立刻获得 3 点护甲。',
    descriptionEn: 'Whenever you draw this card, immediately gain 3 Armor.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_sharp: {
    id: 'affix_sharp',
    rarity: 'common',
    badge: '锋利',
    badgeEn: '+3 DMG',
    name: '锋利强化',
    nameEn: 'Honed Edge',
    description: '此牌直接伤害 +3；若非伤害牌，打出时对随机敌人造成 3 点伤害。',
    descriptionEn: '+3 direct damage; otherwise deals 3 damage to a random enemy on play.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_fortify: {
    id: 'affix_fortify',
    rarity: 'common',
    badge: '加厚',
    badgeEn: '+3A',
    name: '护甲加厚',
    nameEn: 'Reinforced',
    description: '打出此牌时，额外获得 3 点护甲。',
    descriptionEn: 'Gain 3 bonus Armor whenever played.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_splash: {
    id: 'affix_splash',
    rarity: 'common',
    badge: '溅射',
    badgeEn: '2 AoE',
    name: '全体溅射',
    nameEn: 'AoE Splash',
    description: '打出此牌时，对所有敌人造成 2 点伤害。',
    descriptionEn: 'Deal 2 damage to all enemies whenever played.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_thorns: {
    id: 'affix_thorns',
    rarity: 'common',
    badge: '反刺',
    badgeEn: 'CNT+3',
    name: '反击尖刺',
    nameEn: 'Spiked Counter',
    description: '打出此牌时，本回合获得 3 层反击。',
    descriptionEn: 'Gain Counter(3) this turn whenever played.',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_thermal: {
    id: 'affix_thermal',
    rarity: 'common',
    badge: '过热',
    badgeEn: 'HEAT',
    name: '过热附着',
    nameEn: 'Overheat Coat',
    description: '打出时对目标（或随机敌人）施加 1 层过热。',
    descriptionEn: 'On play: apply Overheat(1) to the target (or random enemy).',
    ...PALETTE.thermal,
    shopPrice: 55,
  },
  affix_cryo: {
    id: 'affix_cryo',
    rarity: 'common',
    badge: '冰冻',
    badgeEn: 'CRYO',
    name: '冰冻附着',
    nameEn: 'Freeze Coat',
    description: '打出时对目标（或随机敌人）施加 1 层冰冻。',
    descriptionEn: 'On play: apply Freeze(1) to the target (or random enemy).',
    ...PALETTE.cryo,
    shopPrice: 55,
  },
  affix_volt: {
    id: 'affix_volt',
    rarity: 'common',
    badge: '触电',
    badgeEn: 'VOLT',
    name: '触电附着',
    nameEn: 'Shock Coat',
    description: '打出时对目标（或随机敌人）施加 1 层触电。',
    descriptionEn: 'On play: apply Shock(1) to the target (or random enemy).',
    ...PALETTE.volt,
    shopPrice: 55,
  },
  affix_virus: {
    id: 'affix_virus',
    rarity: 'common',
    badge: '病毒',
    badgeEn: 'VIRUS',
    name: '病毒附着',
    nameEn: 'Virus Coat',
    description: '打出时对目标（或随机敌人）施加 1 层病毒。',
    descriptionEn: 'On play: apply Virus(1) to the target (or random enemy).',
    ...PALETTE.virus,
    shopPrice: 55,
  },
  affix_expose: {
    id: 'affix_expose',
    rarity: 'common',
    badge: '暴露',
    badgeEn: 'EXP+1',
    name: '暴露破防',
    nameEn: 'Armor Break',
    description: '打出时对目标（或随机敌人）施加 1 层暴露。',
    descriptionEn: 'On play: apply Exposed(1) to the target (or random enemy).',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_focus: {
    id: 'affix_focus',
    rarity: 'common',
    badge: '聚焦',
    badgeEn: 'ATTN+1',
    name: '聚焦标记',
    nameEn: 'Focus Mark',
    description: '打出时对目标（或随机敌人）施加 1 层注意力。',
    descriptionEn: 'On play: apply Attention(1) to the target (or random enemy).',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_cleanse: {
    id: 'affix_cleanse',
    rarity: 'common',
    badge: '净化',
    badgeEn: 'PURGE',
    name: '异常净化',
    nameEn: 'Cleanse',
    description: '打出时清除自身随机 1 层元素异常（无异常则获得 2 点护甲）。',
    descriptionEn: 'On play: remove 1 random Element stack from yourself (or gain 2 Armor if none).',
    ...PALETTE.common,
    shopPrice: 55,
  },
  affix_smooth: {
    id: 'affix_smooth',
    rarity: 'common',
    badge: '顺滑',
    badgeEn: '1st+1D',
    name: '顺滑首抽',
    nameEn: 'Smooth Open',
    description: '每场战斗首次打出此牌时，额外抽 1 张牌。',
    descriptionEn: 'First play each battle: draw 1 extra card.',
    ...PALETTE.common,
    shopPrice: 55,
  },
};

export const ALL_AFFIX_IDS = Object.keys(AFFIXES) as CardAffixId[];

export function sortAffixIds(ids: CardAffixId[]): CardAffixId[] {
  return [...ids].sort((a, b) => AFFIX_RARITY_RANK[AFFIXES[b].rarity] - AFFIX_RARITY_RANK[AFFIXES[a].rarity]);
}

/**
 * Normalizes a card instance's affix list, seamlessly folding legacy `forceInnate`
 * and `doubleEffect` booleans into `'affix_system'` and `'affix_double'`.
 */
export function getEffectiveCardAffixes(
  inst: Pick<CardInstance, 'affixes' | 'forceInnate' | 'doubleEffect'>
): CardAffixId[] {
  const seen = new Set<CardAffixId>();
  if (inst.affixes) {
    for (const id of inst.affixes) {
      if (id in AFFIXES) seen.add(id);
    }
  }
  if (inst.forceInnate) seen.add('affix_system');
  if (inst.doubleEffect) seen.add('affix_double');
  if (seen.size === 0) return [];
  return sortAffixIds(Array.from(seen));
}

export function hasUnlimitedAffixSlots(
  inst: Pick<CardInstance, 'affixes' | 'forceInnate' | 'doubleEffect'>
): boolean {
  return getEffectiveCardAffixes(inst).includes('affix_overclock_limit');
}

export function canAttachAffixToCard(inst: CardInstance, affixId: CardAffixId): boolean {
  const def = getCardDef(inst.defId);
  if (def.kind === 'status' || def.giftCard) return false;
  const current = getEffectiveCardAffixes(inst);
  if (current.includes(affixId)) return false;

  // M1 Limitless Overclock bypasses the 2-affix cap even when already full!
  if (affixId !== 'affix_overclock_limit') {
    if (!current.includes('affix_overclock_limit') && current.length >= MAX_DEFAULT_CARD_AFFIXES) {
      return false;
    }
  }

  const up = inst.upgraded && def.upgrade ? def.upgrade : null;
  const baseCost = Math.max(
    0,
    (up?.cost ?? def.cost) +
      (inst.costDelta ?? 0) -
      (current.includes('affix_energy_save') ? 1 : 0)
  );
  if (affixId === 'affix_energy_save' || affixId === 'affix_zero_cost') {
    if (baseCost <= 0 || current.includes('affix_zero_cost')) return false;
  }
  if (affixId === 'affix_system' && Boolean(up?.innate || def.innate)) return false;
  if (affixId === 'affix_retain' && Boolean(up?.retain || def.retain)) return false;

  return true;
}

export function attachAffixToCard(inst: CardInstance, affixId: CardAffixId): CardInstance {
  const next = new Set<CardAffixId>(getEffectiveCardAffixes(inst));
  next.add(affixId);
  return {
    ...inst,
    affixes: sortAffixIds(Array.from(next)),
    forceInnate: affixId === 'affix_system' ? true : inst.forceInnate,
    doubleEffect: affixId === 'affix_double' ? true : inst.doubleEffect,
  };
}

export function rollWeightedAffix(
  rngState: number,
  weights: Array<{ rarity: AffixRarity; weight: number }>,
  filterFn?: (id: CardAffixId) => boolean
): { affixId?: CardAffixId; state: number } {
  const buckets = weights
    .map((w) => ({
      ...w,
      ids: ALL_AFFIX_IDS.filter(
        (id) => AFFIXES[id].rarity === w.rarity && (!filterFn || filterFn(id))
      ),
    }))
    .filter((b) => b.ids.length > 0 && b.weight > 0);
  if (buckets.length === 0) return { affixId: undefined, state: rngState };

  const totalW = buckets.reduce((acc, b) => acc + b.weight, 0);
  const nextS = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
  let roll = (nextS / 0xffffffff) * totalW;
  let chosen = buckets[buckets.length - 1];
  for (const b of buckets) {
    roll -= b.weight;
    if (roll <= 0) {
      chosen = b;
      break;
    }
  }
  const picked = pickOneDeterministic(chosen.ids, nextS);
  return { affixId: picked.item, state: picked.state };
}

type AffixLocale = 'zh-CN' | 'en';

const STATIC_AFFIX_CLAUSES: Record<
  Exclude<CardAffixId, 'affix_system' | 'affix_retain' | 'affix_sharp' | 'affix_pierce'>,
  { zh: string; en: string }
> = {
  affix_overclock_limit: { zh: '词条上限解除', en: 'Unlimited affixes' },
  affix_double: { zh: '效果触发两次', en: 'Triggers twice' },
  affix_zero_cost: { zh: '基础费用恒为 0', en: 'Base cost is 0' },
  affix_energy_save: { zh: '基础费用永久 -1', en: 'Base cost -1' },
  affix_mirror: { zh: '首打生成 0 费临时归档镜像', en: '1st play: add 0-cost Archive mirror' },
  affix_guardrail: { zh: '首打获得 1 层护栏', en: '1st play: gain 1 Guardrail' },
  affix_top_deck: { zh: '打出后回抽牌堆顶(1次/回合)', en: 'Return to top of draw pile (1/turn)' },
  affix_stun: { zh: '首打令目标眩晕 1 回合', en: '1st play: Stun target 1 turn' },
  affix_quick_draw: { zh: '抽 1 张牌', en: 'Draw 1 card' },
  affix_recharge: { zh: '首打获得 1 点算力', en: '1st play: gain 1 Compute' },
  affix_enchant: { zh: '施加 2 层随机元素', en: 'Apply 2 random Elements' },
  affix_vampire: { zh: '首打回复 3 点生命', en: '1st play: heal 3 HP' },
  affix_gold_rush: { zh: '首打获得 8 金币', en: '1st play: gain 8 Gold' },
  affix_grow: { zh: '每次打出本场直接伤害与护甲 +2', en: 'After play: +2 dmg & Armor this battle' },
  affix_light_t1: { zh: '第 1 回合费用 -1', en: 'Costs -1 on Turn 1' },
  affix_prefetch: { zh: '抽到时获得 3 点护甲', en: 'On draw: gain 3 Armor' },
  affix_fortify: { zh: '额外获得 3 点护甲', en: 'Gain 3 Armor' },
  affix_splash: { zh: '对所有敌人造成 2 点伤害', en: 'Deal 2 damage to all enemies' },
  affix_thorns: { zh: '本回合获得 3 层反击', en: 'Gain 3 Counter this turn' },
  affix_thermal: { zh: '施加 1 层过热', en: 'Apply 1 Overheat' },
  affix_cryo: { zh: '施加 1 层冰冻', en: 'Apply 1 Freeze' },
  affix_volt: { zh: '施加 1 层触电', en: 'Apply 1 Shock' },
  affix_virus: { zh: '施加 1 层病毒', en: 'Apply 1 Virus' },
  affix_expose: { zh: '施加 1 层暴露', en: 'Apply 1 Exposed' },
  affix_focus: { zh: '施加 1 层注意力', en: 'Apply 1 Attention' },
  affix_cleanse: { zh: '清除 1 层自身元素异常(无则+2护甲)', en: 'Cleanse 1 self Element (or +2 Armor)' },
  affix_smooth: { zh: '首打额外抽 1 张牌', en: '1st play: draw 1 extra card' },
};

/**
 * Formats a card's displayed description so attached affixes accurately match
 * their runtime effects in `battle.ts`, in both `zh-CN` and `en`.
 */
export function formatCardDescriptionWithAffixes(
  baseDescription: string,
  params: {
    affixes: CardAffixId[];
    effects: CardEffect[];
    locale?: AffixLocale;
  }
): string {
  const { affixes, effects } = params;
  if (!affixes || affixes.length === 0) return baseDescription;
  const isEn = params.locale === 'en';
  let desc = baseDescription.trim();
  const ordered = sortAffixIds(Array.from(new Set(affixes)));

  const directDmgEffects = effects.filter(
    (e) => e.type === 'damage' || e.type === 'damage_all' || e.type === 'damage_random'
  );
  const hasDirectDamage = directDmgEffects.length > 0;
  let prependSystem = false;
  const clauses: string[] = [];

  for (const id of ordered) {
    if (id === 'affix_system') {
      const alreadyHas = isEn ? /(?:^|[.!?]\s*)system\b/i.test(desc) : desc.includes('系统');
      if (!alreadyHas) prependSystem = true;
      continue;
    }
    if (id === 'affix_retain') {
      const alreadyHas = isEn ? /\bpinned\b/i.test(desc) : desc.includes('常驻');
      if (!alreadyHas) clauses.push(isEn ? 'Pinned' : '常驻');
      continue;
    }
    if (id === 'affix_sharp') {
      if (hasDirectDamage) {
        let replaced = false;
        if (directDmgEffects.length === 1 && directDmgEffects[0].value > 0) {
          const baseVal = directDmgEffects[0].value;
          const boosted = baseVal + 3;
          if (isEn) {
            const re = new RegExp(`\\b(deals?\\s+)${baseVal}(\\s+damage)\\b`, 'i');
            if (re.test(desc)) {
              desc = desc.replace(re, `$1${boosted}$2`);
              replaced = true;
            }
          } else {
            const re = new RegExp(`(造成\\s*)${baseVal}(\\s*点伤害)`);
            if (re.test(desc)) {
              desc = desc.replace(re, `$1${boosted}$2`);
              replaced = true;
            }
          }
        }
        if (!replaced) {
          clauses.push(isEn ? 'Direct damage +3' : '直接伤害 +3');
        }
      } else {
        clauses.push(isEn ? 'Deal 3 damage to a random enemy' : '对随机敌人造成 3 点伤害');
      }
      continue;
    }
    if (id === 'affix_pierce') {
      if (hasDirectDamage) {
        clauses.push(isEn ? 'Ignores Armor' : '伤害无视护甲');
      } else {
        clauses.push(isEn ? 'Deal 6 piercing damage to a random enemy' : '对随机敌人造成 6 点穿甲伤害');
      }
      continue;
    }
    clauses.push(isEn ? STATIC_AFFIX_CLAUSES[id].en : STATIC_AFFIX_CLAUSES[id].zh);
  }

  if (prependSystem) {
    desc = isEn ? `System. ${desc}` : `系统。${desc}`;
  }

  if (clauses.length === 0) return desc;

  if (isEn) {
    if (desc && !/[.!?]$/.test(desc)) desc = `${desc}.`;
    return `${desc} ${clauses.join('; ')}.`;
  }

  if (desc && !/[。！？]$/.test(desc)) desc = `${desc}。`;
  const sep = clauses.length >= 4 ? '·' : '；';
  return `${desc}${clauses.join(sep)}。`;
}

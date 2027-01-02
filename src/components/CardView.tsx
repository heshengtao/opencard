import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { AFFIXES } from '../engine/data/affixes';
import { extractReferencedCards, getCardDef, resolveCard } from '../engine/data/cards';
import { CUSTOM_CARD_ART_IDS } from '../engine/data/customCardArt';
import { formatChemTagBadge } from '../engine/geminiMechanics';
import { extractCardKeywords, tokenizeDescription, type KeywordDef } from '../engine/data/keywords';
import type { ArtMotif, CardDef, CardInstance, CardKind, CardRarity, ResolvedCard } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { CARD_BASE_H, CARD_BASE_W, CARD_STICKER_TOP_BLEED } from '../ui/cardGeometry';
import { isFinePointer } from '../ui/pointerEnv';

export { CARD_BASE_H, CARD_BASE_W, CARD_STICKER_TOP_BLEED } from '../ui/cardGeometry';
export const CARD_STICKER_RIGHT_BLEED_TOP = 12;
export const CARD_STICKER_RIGHT_BLEED_SIDE = 46;

const SIZE_TO_SCALE: Record<'xs' | 'sm' | 'md' | 'lg', number> = {
  xs: 0.44,
  sm: 0.62,
  md: 0.74,
  lg: 0.96,
};

const KIND_META: Record<
  CardKind,
  {
    label: string;
    en: string;
    pillBg: string;
    pillText: string;
    cardTint: string;
    outerClip: string;
    outerStrokePts: string;
    accentPoly: string;
  }
> = {
  // 攻击：锐利斜刃大切角 + 朱红锋刃徽章
  attack: {
    label: '攻击',
    en: 'ATTACK',
    pillBg: '#E04832',
    pillText: '#FFFFFF',
    cardTint: '#FFFDF9',
    outerClip:
      'polygon(6px 0, 212px 0, 240px 28px, 240px 344px, 228px 356px, 28px 356px, 0 328px, 0 6px)',
    outerStrokePts: '6,2 211,2 238,29 238,343 227,354 29,354 2,327 2,6',
    accentPoly: '204,356 240,320 240,344 228,356',
  },
  // 技能：规整对称八角协议框架 + 钴蓝盾牌徽章
  skill: {
    label: '技能',
    en: 'SKILL',
    pillBg: '#1E3A8A',
    pillText: '#FFFFFF',
    cardTint: '#FCFDFD',
    outerClip:
      'polygon(14px 0, 226px 0, 240px 14px, 240px 342px, 226px 356px, 14px 356px, 0 342px, 0 14px)',
    outerStrokePts: '14,2 226,2 238,14 238,342 226,354 14,354 2,342 2,14',
    accentPoly: '216,356 240,332 240,342 226,356',
  },
  // 能力：与攻击/技能统一的大幅面矩形画框 + 顶部双切冠角与黑金能力徽章
  power: {
    label: '能力',
    en: 'POWER',
    pillBg: '#181A1F',
    pillText: '#F0BE00',
    cardTint: '#FFFBF0',
    outerClip:
      'polygon(18px 0, 222px 0, 240px 16px, 240px 340px, 224px 356px, 16px 356px, 0 340px, 0 16px)',
    outerStrokePts: '18,2 222,2 238,17 238,339 223,354 17,354 2,339 2,17',
    accentPoly: '212,356 240,328 240,340 224,356',
  },
  // 干扰：警戒故障框
  status: {
    label: '干扰',
    en: 'ERROR',
    pillBg: '#991B1B',
    pillText: '#FECACA',
    cardTint: '#FFF5F3',
    outerClip: 'polygon(0 0, 226px 0, 240px 14px, 240px 356px, 14px 356px, 0 342px)',
    outerStrokePts: '2,2 225,2 238,15 238,354 15,354 2,341',
    accentPoly: '214,356 240,330 240,356',
  },
  // 礼品卡：两侧 V 形票券撕口轮廓 + 翡翠青玉绿徽章 + 香槟暖米票券底
  gift: {
    label: '礼品',
    en: 'GIFT',
    pillBg: '#0F766E',
    pillText: '#FDE68A',
    cardTint: '#FFFDF4',
    outerClip:
      'polygon(10px 0, 230px 0, 240px 10px, 240px 211px, 231px 219px, 240px 227px, 240px 346px, 230px 356px, 10px 356px, 0 346px, 0 227px, 9px 219px, 0 211px, 0 10px)',
    outerStrokePts:
      '11,2 229,2 238,11 238,211 233,219 238,227 238,345 229,354 11,354 2,345 2,227 7,219 2,211 2,11',
    accentPoly: '210,356 240,326 240,346 230,356',
  },
};

const GIFT_THEME = {
  label: '礼品',
  enLabel: 'SPECIAL',
  borderColor: '#0F766E',
  costBg: '#0F766E',
  costText: '#FDE68A',
  titleColor: '#181A1F',
  titleUpgraded: '#0F766E',
  badgeText: '#0F766E',
  cornerFill: '#D97706',
  shadow: 'drop-shadow(0 10px 22px rgba(15,118,110,0.24))',
};

const RARITY_THEME: Record<
  CardRarity,
  {
    label: string;
    enLabel: string;
    borderColor: string;
    costBg: string;
    costText: string;
    titleColor: string;
    titleUpgraded: string;
    badgeText: string;
    cornerFill: string;
    shadow: string;
  }
> = {
  basic: {
    label: '基础',
    enLabel: 'BASIC',
    borderColor: '#78716C',
    costBg: '#44403C',
    costText: '#FAF5EE',
    titleColor: '#292524',
    titleUpgraded: '#1D4ED8',
    badgeText: '#78716C',
    cornerFill: '#A8A29E',
    shadow: 'drop-shadow(0 7px 14px rgba(24,26,31,0.16))',
  },
  common: {
    label: '普通',
    enLabel: 'COMMON',
    borderColor: '#475569',
    costBg: '#525C6B',
    costText: '#FFFFFF',
    titleColor: '#181A1F',
    titleUpgraded: '#2563EB',
    badgeText: '#475569',
    cornerFill: '#94A3B8',
    shadow: 'drop-shadow(0 8px 16px rgba(24,26,31,0.18))',
  },
  rare: {
    label: '稀有',
    enLabel: 'RARE',
    borderColor: '#2563EB',
    costBg: '#2563EB',
    costText: '#FFFFFF',
    titleColor: '#0F2A56',
    titleUpgraded: '#1D4ED8',
    badgeText: '#2563EB',
    cornerFill: '#3B82F6',
    shadow: 'drop-shadow(0 10px 20px rgba(37,99,235,0.22))',
  },
  epic: {
    label: '史诗',
    enLabel: 'EPIC',
    borderColor: '#7C3AED',
    costBg: '#7C3AED',
    costText: '#FFFFFF',
    titleColor: '#2E1065',
    titleUpgraded: '#6D28D9',
    badgeText: '#7C3AED',
    cornerFill: '#8B5CF6',
    shadow: 'drop-shadow(0 10px 22px rgba(124,58,237,0.24))',
  },
  legendary: {
    label: '传说',
    enLabel: 'LEGENDARY',
    borderColor: '#EA580C',
    costBg: '#EA580C',
    costText: '#FFFFFF',
    titleColor: '#7C2D12',
    titleUpgraded: '#C2410C',
    badgeText: '#EA580C',
    cornerFill: '#F59E0B',
    shadow: 'drop-shadow(0 12px 24px rgba(234,88,12,0.28))',
  },
  mythic: {
    label: '神话',
    enLabel: 'MYTHIC',
    borderColor: '#BE123C',
    costBg: '#9F1239',
    costText: '#FDE047',
    titleColor: '#881337',
    titleUpgraded: '#B45309',
    badgeText: '#BE123C',
    cornerFill: '#F59E0B',
    shadow: 'drop-shadow(0 0 14px rgba(245,158,11,0.42)) drop-shadow(0 12px 26px rgba(190,18,60,0.34))',
  },
  special: {
    label: '特殊',
    enLabel: 'SPECIAL',
    borderColor: '#0F766E',
    costBg: '#0F766E',
    costText: '#FDE68A',
    titleColor: '#181A1F',
    titleUpgraded: '#0F766E',
    badgeText: '#0F766E',
    cornerFill: '#D97706',
    shadow: 'drop-shadow(0 10px 22px rgba(15,118,110,0.24))',
  },
  status: {
    label: '干扰',
    enLabel: 'ERROR',
    borderColor: '#E04832',
    costBg: '#181A1F',
    costText: '#FCA5A5',
    titleColor: '#881B12',
    titleUpgraded: '#B91C1C',
    badgeText: '#E04832',
    cornerFill: '#E04832',
    shadow: 'drop-shadow(0 10px 20px rgba(224,72,50,0.24))',
  },
};

const ART_FILE_MAP: Record<ArtMotif, string> = {
  whale_tail: 'whale_tail',
  deep_wave: 'deep_wave',
  book_tea: 'book_tea',
  whale_star: 'whale_star',
  pages: 'pages',
  compass: 'compass',
  knot: 'knot',
  shield: 'shield',
  spark: 'spark',
  prism: 'counter_prism',
  hourglass: 'hourglass',
  circuit: 'circuit',
  eclipse: 'zero_core',
  feather: 'lora_branch',
  glitch: 'glitch',
  guardrail_wall: 'guardrail_wall',
  counter_prism: 'counter_prism',
  zero_core: 'zero_core',
  server_cluster: 'server_cluster',
  root_terminal: 'root_terminal',
  lora_branch: 'lora_branch',
  sota_crown: 'sota_crown',
  quant_matrix: 'quant_matrix',
};

/** Distinct vector emblem per card type (Attack = crossed blades, Skill = hex shield, Power = orbital core, Status = glitch warning). */
function CardKindEmblem({ kind, size = 12 }: { kind: CardKind; size?: number }) {
  if (kind === 'attack') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} fill="none">
        <path
          d="M13.5 2.5L6 10M13.5 2.5L10.5 2.5M13.5 2.5L13.5 5.5M4.5 8.5L7.5 11.5M2.5 13.5L5.5 10.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'skill') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} fill="none">
        <path
          d="M8 1.8L13.2 4V8.2C13.2 11.3 11 13.4 8 14.5C5 13.4 2.8 11.3 2.8 8.2V4L8 1.8Z"
          stroke="currentColor"
          strokeWidth="1.7"
          fill="currentColor"
          fillOpacity="0.22"
        />
      </svg>
    );
  }
  if (kind === 'power') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} fill="none">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 1.8" />
        <circle cx="8" cy="8" r="2.4" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'gift') {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} fill="none">
        <rect x="2.2" y="6" width="11.6" height="8" rx="1.2" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity="0.2" />
        <path d="M1.4 6h13.2M8 4.5v9.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 5C6.4 5 5 4.2 5 3.2 5 2.3 6.4 2 8 4.4 9.6 2 11 2.3 11 3.2 11 4.2 9.6 5 8 5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none">
      <path d="M8 2L14.2 13H1.8L8 2Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 6V9.2M8 11.2V11.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/** Uniform original-prototype chamfered square Cost Badge so players never mistake cost shapes for different resources. */
function CostBadge({
  displayCost,
  unplayable,
  bg,
  color,
}: {
  displayCost: number;
  unplayable: boolean;
  bg: string;
  color: string;
}) {
  if (unplayable) {
    return (
      <div
        className="flex h-[40px] w-[40px] shrink-0 items-center justify-center font-mono-ui text-[15px] font-bold"
        style={{
          backgroundColor: '#181A1F',
          color: '#FCA5A5',
          clipPath: 'polygon(6px 0, 40px 0, 40px 34px, 34px 40px, 0 40px, 0 6px)',
        }}
      >
        !
      </div>
    );
  }

  return (
    <div
      className="flex h-[44px] w-[44px] shrink-0 items-center justify-center font-display font-bold"
      style={{
        clipPath: 'polygon(6px 0, 44px 0, 44px 36px, 36px 44px, 0 44px, 0 6px)',
        backgroundColor: bg,
        color,
        fontSize: '26px',
        lineHeight: 1,
      }}
    >
      {displayCost}
    </div>
  );
}

export interface CardStatusBadgeInfo {
  id: string;
  badge: string;
  title: string;
  accent: string;
  description: string;
  gradient?: string;
  borderColor?: string;
  textColor?: string;
  barcodeColor?: string;
}

export function canPreviewCardUpgrade(
  card: Pick<CardInstance, 'defId' | 'customGpt'>
): boolean {
  return !card.customGpt && Boolean(getCardDef(card.defId).upgrade);
}

export function resolveCardForRefinePreview(
  card: CardInstance,
  previewUpgraded: boolean
): CardInstance {
  if (previewUpgraded === Boolean(card.upgraded)) return card;
  return { ...card, upgraded: previewUpgraded };
}

export function RefinePreviewToggle({
  checked,
  onToggle,
  label,
  compact = false,
  dark = false,
  dataAttr,
  className = '',
}: {
  checked: boolean;
  onToggle: () => void;
  label?: string;
  compact?: boolean;
  dark?: boolean;
  dataAttr?: Record<string, string>;
  className?: string;
}) {
  const { ui } = useI18n();
  const displayLabel = label ?? ui.card.refinePreview;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      {...dataAttr}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`touch-safe-button inline-flex shrink-0 cursor-pointer items-center border font-black tracking-[0.04em] transition-colors ${
        compact ? 'gap-1.5 px-2 py-0.5 text-[10.5px]' : 'gap-2 px-2.5 py-1 text-[11.5px]'
      } ${
        dark
          ? checked
            ? 'border-[#F0BE00] bg-[#F0BE00]/18 text-[#FDE68A]'
            : 'border-[#FFFDF8]/30 bg-[#181A1F]/80 text-[#FFFDF8]/90 hover:border-[#F0BE00]/70'
          : checked
            ? 'border-[#181A1F] bg-[#FEF3C7] text-[#181A1F]'
            : 'border-[#181A1F]/28 bg-[#FFFDF8] text-[#181A1F]/85 hover:border-[#181A1F]'
      } ${className}`}
    >
      <span className="whitespace-nowrap">{displayLabel}</span>
      <span
        className={`relative inline-flex shrink-0 items-center rounded-full border border-[#181A1F]/25 transition-colors ${
          compact ? 'h-[16px] w-[30px]' : 'h-[18px] w-[34px]'
        }`}
        style={{ backgroundColor: checked ? '#F0BE00' : dark ? '#475569' : '#DED9CC' }}
      >
        <span
          className={`inline-block rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
            compact ? 'h-[11px] w-[11px]' : 'h-[13px] w-[13px]'
          }`}
          style={{
            transform: checked
              ? compact
                ? 'translateX(15px)'
                : 'translateX(17px)'
              : 'translateX(2px)',
          }}
        />
      </span>
    </button>
  );
}

export function buildCardStatusBadges({
  resolved,
  displayCost,
  thinkReady,
  igniteReady = false,
  isEn,
  uiCard,
}: {
  resolved: ResolvedCard;
  displayCost: number;
  thinkReady: boolean;
  igniteReady?: boolean;
  isEn: boolean;
  uiCard: {
    stickerDouble: string;
    stickerDoubleTitle: string;
    stickerDoubleDesc: string;
    stickerLiveMirror: string;
    stickerLiveMirrorTitle: string;
    stickerLiveMirrorDesc: string;
    stickerTempArchive: string;
    stickerTempArchiveTitle: string;
    stickerTempArchiveDesc: string;
    stickerInnate: string;
    stickerInnateTitle: string;
    stickerInnateDesc: string;
    stickerGplFinisher: string;
    stickerGplFinisherTitle: string;
    stickerGplFinisherDesc: string;
    stickerPermOpen: string;
    stickerPermOpenTitle: string;
    stickerPermOpenDesc: string;
    stickerOpen: string;
    stickerOpenTitle: string;
    stickerOpenDesc: string;
    stickerThinkReady: string;
    stickerThinkReadyTitle: string;
    stickerThinkReadyDesc: string;
    stickerDiscount: (n: number) => string;
    stickerDiscountTitle: string;
    stickerDiscountDesc: (base: number, now: number) => string;
    stickerSurcharge: (n: number) => string;
    stickerSurchargeTitle: string;
    stickerSurchargeDesc: (base: number, now: number) => string;
  };
}): CardStatusBadgeInfo[] {
  const isDiscounted = displayCost < resolved.baseCost;
  const isCostIncreased = displayCost > resolved.baseCost;
  const cardStatuses: CardStatusBadgeInfo[] = [];

  for (const afId of resolved.affixes ?? []) {
    const af = AFFIXES[afId];
    if (!af) continue;
    const isDouble = afId === 'affix_double';
    const isInnate = afId === 'affix_system';
    cardStatuses.push({
      id: isDouble ? 'double_effect' : isInnate ? 'innate' : afId,
      badge: isEn ? af.badgeEn : af.badge,
      title: isEn ? af.nameEn : af.name,
      accent: af.accent,
      description: isEn ? af.descriptionEn : af.description,
      gradient: af.gradient,
      borderColor: af.borderColor,
      textColor: af.textColor,
      barcodeColor: af.barcodeColor,
    });
  }

  if (resolved.doubleEffect && !cardStatuses.some((s) => s.id === 'double_effect')) {
    cardStatuses.push({
      id: 'double_effect',
      badge: uiCard.stickerDouble,
      title: uiCard.stickerDoubleTitle,
      accent: '#D97706',
      description: uiCard.stickerDoubleDesc,
    });
  }
  if (resolved.isLiveMirror) {
    cardStatuses.push({
      id: 'live_mirror',
      badge: uiCard.stickerLiveMirror,
      title: uiCard.stickerLiveMirrorTitle,
      accent: '#7C3AED',
      description: uiCard.stickerLiveMirrorDesc,
    });
  } else if (resolved.tempExhaust) {
    cardStatuses.push({
      id: 'temp_archive',
      badge: uiCard.stickerTempArchive,
      title: uiCard.stickerTempArchiveTitle,
      accent: '#475569',
      description: uiCard.stickerTempArchiveDesc,
    });
  }
  if (resolved.forceInnate && !cardStatuses.some((s) => s.id === 'innate')) {
    cardStatuses.push({
      id: 'innate',
      badge: uiCard.stickerInnate,
      title: uiCard.stickerInnateTitle,
      accent: '#4F46E5',
      description: uiCard.stickerInnateDesc,
    });
  }
  if (resolved.gplFreeFinisher) {
    cardStatuses.push({
      id: 'gpl_finisher',
      badge: uiCard.stickerGplFinisher,
      title: uiCard.stickerGplFinisherTitle,
      accent: '#DC2626',
      description: uiCard.stickerGplFinisherDesc,
    });
  }
  if (resolved.permanentOpenSourced) {
    cardStatuses.push({
      id: 'perm_open',
      badge: uiCard.stickerPermOpen,
      title: uiCard.stickerPermOpenTitle,
      accent: '#22D3EE',
      description: uiCard.stickerPermOpenDesc,
    });
  } else if (resolved.openSourced) {
    cardStatuses.push({
      id: 'open',
      badge: uiCard.stickerOpen,
      title: uiCard.stickerOpenTitle,
      accent: '#38BDF8',
      description: uiCard.stickerOpenDesc,
    });
  }
  if (thinkReady) {
    cardStatuses.push({
      id: 'think_ready',
      badge: uiCard.stickerThinkReady,
      title: uiCard.stickerThinkReadyTitle,
      accent: '#F0BE00',
      description: uiCard.stickerThinkReadyDesc,
    });
  }
  if (isDiscounted && !resolved.gplFreeFinisher) {
    cardStatuses.push({
      id: 'discounted',
      badge: uiCard.stickerDiscount(resolved.baseCost - displayCost),
      title: uiCard.stickerDiscountTitle,
      accent: '#34D399',
      description: uiCard.stickerDiscountDesc(resolved.baseCost, displayCost),
    });
  }
  if (isCostIncreased) {
    cardStatuses.push({
      id: 'cost_increased',
      badge: uiCard.stickerSurcharge(displayCost - resolved.baseCost),
      title: uiCard.stickerSurchargeTitle,
      accent: '#E04832',
      description: uiCard.stickerSurchargeDesc(resolved.baseCost, displayCost),
    });
  }
  const chemBadge = formatChemTagBadge(
    resolved.chemTag,
    Boolean(resolved.effectiveInert),
    isEn ? 'en' : 'zh-CN',
    igniteReady
  );
  if (chemBadge) {
    cardStatuses.push({
      id: chemBadge.id,
      badge: chemBadge.badge,
      title: chemBadge.title,
      accent: chemBadge.accent,
      description: chemBadge.description,
      gradient: chemBadge.gradient,
      borderColor: chemBadge.borderColor,
      textColor: chemBadge.textColor,
      barcodeColor: chemBadge.barcodeColor,
    });
  }
  if (resolved.geminiPermInert && resolved.chemTag !== 'inert') {
    cardStatuses.push({
      id: 'gemini_crystallized',
      badge: isEn ? 'CRYS' : '晶化',
      title: isEn ? 'Crystallized Inert' : '晶化・惰性',
      accent: '#6366F1',
      description: isEn
        ? `Permanently Inert this battle (+${resolved.geminiCrystalBonus ?? 3}).`
        : `本场战斗永久附加「惰性」且数值 +${resolved.geminiCrystalBonus ?? 3}。`,
    });
  }
  if (resolved.geminiBrittleThisTurn) {
    cardStatuses.push({
      id: 'gemini_brittle',
      badge: isEn ? 'BRTL' : '脆化',
      title: isEn ? 'Unstable Brittle' : '不稳定脆化',
      accent: '#991B1B',
      description: isEn
        ? 'Disabled this turn; Archives if left in hand at end of turn.'
        : '本回合临时禁用；回合末仍在手牌中时直接归档。',
    });
  }

  return cardStatuses;
}

/**
 * Reusable holographic die-cut adhesive vinyl barcode sticker (modeled 1:1 on the `开源` sticker)
 * for card effects & universal affixes (`×2`, `∞槽`, `系统`, `0费·终结`, `镜像`, `临时`, etc.).
 */
export function VinylHoloSticker({
  statusId,
  badge,
  gradient,
  borderColor,
  textColor,
  barcodeColor,
  rotate = -4,
}: {
  statusId: string;
  badge: string;
  gradient: string;
  borderColor: string;
  textColor: string;
  barcodeColor: string;
  rotate?: number;
}) {
  return (
    <div
      data-card-status={statusId}
      className="relative inline-flex select-none items-center"
      style={{
        transform: `rotate(${rotate}deg)`,
        filter: 'drop-shadow(0 4px 6px rgba(24,26,31,0.34))',
      }}
    >
      <div className="rounded-[6px] bg-[#FFFFFF] p-[2.5px]">
        <div
          className="relative overflow-hidden rounded-[4px] border-[1.4px] px-2.5 pb-[5px] pt-[3px]"
          style={{ background: gradient, borderColor }}
        >
          <span
            className="pointer-events-none absolute -left-2 top-0 h-full w-6 opacity-55"
            style={{
              background: 'linear-gradient(90deg, transparent, #FFFFFF, transparent)',
              transform: 'skewX(-22deg)',
            }}
          />
          <div className="relative z-10 flex flex-col items-end leading-none">
            <span
              className="whitespace-nowrap text-[12.5px] font-black tracking-[0.06em]"
              style={{ color: textColor }}
            >
              {badge}
            </span>
            <svg
              viewBox="0 0 38 5"
              width={32}
              height={4}
              className="mt-[2px] opacity-80"
              fill={barcodeColor}
            >
              <rect x="0" y="0" width="2" height="5" />
              <rect x="4" y="0" width="1" height="5" />
              <rect x="7" y="0" width="3" height="5" />
              <rect x="12" y="0" width="1" height="5" />
              <rect x="15" y="0" width="2" height="5" />
              <rect x="19" y="0" width="3" height="5" />
              <rect x="24" y="0" width="1.5" height="5" />
              <rect x="27" y="0" width="2.5" height="5" />
              <rect x="31" y="0" width="1" height="5" />
              <rect x="34" y="0" width="3" height="5" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Tactile die-cut adhesive vinyl sticker / index tab affixed to the outer top rim of a card
 * (1:1 modeled on v4_06_card_status_stickers.png — zero overlap with the card illustration!).
 */
function CardStatusSticker({ status, rotate }: { status: CardStatusBadgeInfo; rotate?: number }) {
  if (status.gradient && status.borderColor && status.textColor && status.barcodeColor) {
    return (
      <VinylHoloSticker
        statusId={status.id}
        badge={status.badge}
        gradient={status.gradient}
        borderColor={status.borderColor}
        textColor={status.textColor}
        barcodeColor={status.barcodeColor}
        rotate={rotate ?? -4}
      />
    );
  }
  if (status.id === 'double_effect') {
    return (
      <VinylHoloSticker
        statusId="double_effect"
        badge={status.badge}
        gradient="linear-gradient(125deg, #FEF3C7 0%, #FDE68A 38%, #FECDD3 72%, #FEF9C3 100%)"
        borderColor="#D97706"
        textColor="#78350F"
        barcodeColor="#B45309"
        rotate={-5}
      />
    );
  }
  if (status.id === 'innate') {
    return (
      <VinylHoloSticker
        statusId="innate"
        badge={status.badge}
        gradient="linear-gradient(125deg, #E0E7FF 0%, #C7D2FE 45%, #BAE6FD 100%)"
        borderColor="#4F46E5"
        textColor="#1E1B4B"
        barcodeColor="#4338CA"
        rotate={-3}
      />
    );
  }
  if (status.id === 'gpl_finisher') {
    return (
      <VinylHoloSticker
        statusId="gpl_finisher"
        badge={status.badge}
        gradient="linear-gradient(125deg, #FEE2E2 0%, #FECACA 45%, #FDE68A 100%)"
        borderColor="#DC2626"
        textColor="#7F1D1D"
        barcodeColor="#B91C1C"
        rotate={-4}
      />
    );
  }
  if (status.id === 'live_mirror') {
    return (
      <VinylHoloSticker
        statusId="live_mirror"
        badge={status.badge}
        gradient="linear-gradient(125deg, #F3E8FF 0%, #DDD6FE 45%, #CFFAFE 100%)"
        borderColor="#7C3AED"
        textColor="#2E1065"
        barcodeColor="#6D28D9"
        rotate={-3}
      />
    );
  }
  if (status.id === 'temp_archive') {
    return (
      <VinylHoloSticker
        statusId="temp_archive"
        badge={status.badge}
        gradient="linear-gradient(125deg, #F1F5F9 0%, #CBD5E1 50%, #E0F2FE 100%)"
        borderColor="#475569"
        textColor="#0F172A"
        barcodeColor="#334155"
        rotate={-2}
      />
    );
  }
  if (status.id === 'open') {
    return (
      <VinylHoloSticker
        statusId="open"
        badge={status.badge}
        gradient="linear-gradient(125deg, #E0F7FF 0%, #BAE6FD 34%, #E9D5FF 68%, #CFFAFE 100%)"
        borderColor="#0284C7"
        textColor="#0C2A4A"
        barcodeColor="#0369A1"
        rotate={-5}
      />
    );
  }

  if (status.id === 'perm_open') {
    // Card 2 Left: Deep teal-obsidian gold-foil beveled index tab sticker ('始终开源 ∞')
    return (
      <div
        data-card-status={status.id}
        className="relative inline-flex select-none items-center"
        style={{
          transform: 'rotate(-1.5deg)',
          filter: 'drop-shadow(0 4px 6px rgba(24,26,31,0.34))',
        }}
      >
        <div
          className="bg-[#FFFFFF] p-[2.5px]"
          style={{
            clipPath:
              'polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px)',
          }}
        >
          <div
            className="flex items-center gap-1 px-2.5 py-[4px]"
            style={{
              background: 'linear-gradient(135deg, #0D3542 0%, #155E75 55%, #0A2730 100%)',
              clipPath:
                'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)',
            }}
          >
            <span className="inline-block h-2 w-2 rotate-45 bg-[#F0BE00]" />
            <span className="whitespace-nowrap text-[11.5px] font-black tracking-[0.04em] text-[#FDE047]">
              {status.badge}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (status.id === 'discounted') {
    // Card 2 Right: Emerald retail price-tag sticker with die-cut white halo & punch hole ('-1 费')
    return (
      <div
        data-card-status={status.id}
        className="relative inline-flex select-none items-center"
        style={{
          transform: 'rotate(-6deg)',
          filter: 'drop-shadow(0 4px 6px rgba(24,26,31,0.3))',
        }}
      >
        <div
          className="bg-[#FFFFFF] p-[2.5px]"
          style={{
            clipPath: 'polygon(5px 0, calc(100% - 9px) 0, 100% 50%, calc(100% - 9px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)',
          }}
        >
          <div
            className="flex items-center gap-1.5 pl-2 pr-3 py-[3.5px]"
            style={{
              background: 'linear-gradient(135deg, #047857 0%, #059669 100%)',
              clipPath: 'polygon(4px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 4px 100%, 0 calc(100% - 4px), 0 4px)',
            }}
          >
            <span className="whitespace-nowrap font-display text-[12px] font-bold tracking-[0.02em] text-[#FFFFFF]">
              {status.badge}
            </span>
            <span className="inline-block h-[5px] w-[5px] rounded-full border-[1.2px] border-[#FFFFFF]/90 bg-[#064E3B]" />
          </div>
        </div>
      </div>
    );
  }

  if (status.id === 'cost_increased') {
    // Surcharge counterpart: Crimson retail price-tag sticker with die-cut white halo & punch hole ('+1 费')
    return (
      <div
        data-card-status={status.id}
        className="relative inline-flex select-none items-center"
        style={{
          transform: 'rotate(-6deg)',
          filter: 'drop-shadow(0 4px 6px rgba(24,26,31,0.3))',
        }}
      >
        <div
          className="bg-[#FFFFFF] p-[2.5px]"
          style={{
            clipPath: 'polygon(5px 0, calc(100% - 9px) 0, 100% 50%, calc(100% - 9px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)',
          }}
        >
          <div
            className="flex items-center gap-1.5 pl-2 pr-3 py-[3.5px]"
            style={{
              background: 'linear-gradient(135deg, #B91C1C 0%, #E04832 100%)',
              clipPath: 'polygon(4px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 4px 100%, 0 calc(100% - 4px), 0 4px)',
            }}
          >
            <span className="whitespace-nowrap font-display text-[12px] font-bold tracking-[0.02em] text-[#FFFFFF]">
              {status.badge}
            </span>
            <span className="inline-block h-[5px] w-[5px] rounded-full border-[1.2px] border-[#FFFFFF]/90 bg-[#7F1D1D]" />
          </div>
        </div>
      </div>
    );
  }

  // Card 3: Mustard-yellow & obsidian tactical adhesive tape sticker ('慢思考就绪')
  return (
    <div
      data-card-status={status.id}
      className="relative inline-flex select-none items-center"
      style={{
        transform: 'rotate(2deg)',
        filter: 'drop-shadow(0 4px 6px rgba(24,26,31,0.34))',
      }}
    >
      <div
        className="bg-[#FFFFFF] p-[2.5px]"
        style={{
          clipPath: 'polygon(10px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
        }}
      >
        <div
          className="relative flex items-center gap-1.5 bg-[#F0BE00] px-2.5 py-[4px]"
          style={{
            clipPath: 'polygon(9px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)',
            borderBottom: '2.5px solid #181A1F',
            borderRight: '3px solid #181A1F',
          }}
        >
          <span
            className="inline-block h-3 w-[3px] bg-[#181A1F]"
            style={{ transform: 'skewX(-18deg)' }}
          />
          <span className="whitespace-nowrap text-[11.5px] font-black tracking-[0.05em] text-[#181A1F]">
            {status.badge}
          </span>
        </div>
      </div>
    </div>
  );
}

export function CardView({
  card,
  instance,
  defId,
  effectiveCost,
  size = 'md',
  scale,
  playable = true,
  selected = false,
  thinkReady = false,
  starReady = false,
  igniteReady = false,
  disabled = false,
  showKeywords = true,
  compact = false,
  nativeTitle = true,
  stickerSpace = 'reserve',
  onClick,
  onPointerDown,
  className = '',
}: {
  card?: ResolvedCard;
  instance?: CardInstance;
  defId?: string;
  effectiveCost?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  scale?: number;
  playable?: boolean;
  selected?: boolean;
  thinkReady?: boolean;
  starReady?: boolean;
  igniteReady?: boolean;
  disabled?: boolean;
  showKeywords?: boolean;
  compact?: boolean;
  nativeTitle?: boolean;
  stickerSpace?: 'reserve' | 'bleed';
  onClick?: () => void;
  onPointerDown?: (e: ReactPointerEvent<HTMLDivElement>) => void;
  className?: string;
}) {
  const { locale, ui, cardNameToId, tCard, tKeywords } = useI18n();
  const isEn = locale === 'en';
  const resolved: ResolvedCard = card
    ? card
    : tCard(
        instance
          ? resolveCard(instance)
          : resolveCard({
              uid: 'preview',
              defId: defId ?? 'ds_whale_leap',
              upgraded: false,
            })
      );

  const s = scale ?? SIZE_TO_SCALE[size];
  const outerW = Math.round(CARD_BASE_W * s);
  const outerH = Math.round(CARD_BASE_H * s);
  const isGift = resolved.giftCard || resolved.kind === 'gift';
  const theme = isGift ? GIFT_THEME : RARITY_THEME[resolved.rarity] ?? RARITY_THEME.common;
  const kindMeta = KIND_META[resolved.kind] ?? KIND_META.skill;
  const artFile = ART_FILE_MAP[resolved.artMotif] ?? 'whale_tail';
  const [customArtFailed, setCustomArtFailed] = useState(false);
  useEffect(() => {
    setCustomArtFailed(false);
  }, [resolved.defId]);
  const artSrc = assetUrl(
    CUSTOM_CARD_ART_IDS.has(resolved.defId) && !customArtFailed
      ? `/assets/cards/art/${resolved.defId}.webp`
      : `/assets/cards/${artFile}.webp`
  );

  const displayCost = effectiveCost !== undefined ? effectiveCost : resolved.cost;
  const isDiscounted = displayCost < resolved.baseCost;
  const isCostIncreased = displayCost > resolved.baseCost;
  const descLen = resolved.description.length;
  const descFontSize = isEn
    ? descLen > 210
      ? 7.6
      : descLen > 165
        ? 8.4
        : descLen > 128
          ? 9.2
          : descLen > 96
            ? 10.0
            : descLen > 74
              ? 10.8
              : descLen > 52
                ? 11.8
                : 13.2
    : descLen > 125
      ? 8.2
      : descLen > 95
        ? 9.0
        : descLen > 72
          ? 10.0
          : descLen > 54
            ? 11.0
            : descLen > 40
              ? 11.8
              : descLen > 28
                ? 13.0
                : descLen > 18
                  ? 14.2
                  : 15.4;
  const descLineHeight = isEn
    ? descLen > 210
      ? 1.16
      : descLen > 165
        ? 1.2
        : descLen > 128
          ? 1.25
          : descLen > 96
            ? 1.3
            : descLen > 74
              ? 1.35
              : descLen > 52
                ? 1.4
                : 1.44
    : descLen > 125
      ? 1.18
      : descLen > 95
        ? 1.22
        : descLen > 72
          ? 1.28
          : descLen > 54
            ? 1.34
            : descLen > 40
              ? 1.38
              : descLen > 28
                ? 1.42
                : 1.44;
  const compactDescFontSize = descLen > 75 ? 9 : descLen > 45 ? 9.5 : 10.5;
  const compactDescLineHeight = descLen > 45 ? 1.24 : 1.32;
  const localizedKeywords = tKeywords();
  const tokens = tokenizeDescription(resolved.description, localizedKeywords, isEn);
  const keywords = extractCardKeywords(resolved, localizedKeywords, isEn);
  const referencedCards = showKeywords ? extractReferencedCards(resolved, cardNameToId) : [];

  // Runtime card states & universal affix stickers rendered along outer top rim (1-3) + cascading right edge (4+)!
  const cardStatuses = buildCardStatusBadges({
    resolved,
    displayCost,
    thinkReady,
    igniteReady,
    isEn,
    uiCard: ui.card,
  });

  const hasPopover = cardStatuses.length > 0 || keywords.length > 0 || referencedCards.length > 0;
  const reserveStickers = stickerSpace === 'reserve' && cardStatuses.length > 0;
  const padTop = reserveStickers ? Math.ceil(CARD_STICKER_TOP_BLEED * s) : 0;
  const padRight = reserveStickers
    ? Math.ceil(
        (cardStatuses.length > 3 ? CARD_STICKER_RIGHT_BLEED_SIDE : CARD_STICKER_RIGHT_BLEED_TOP) * s
      )
    : 0;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickUntilRef = useRef(0);
  const [touchInspectOpen, setTouchInspectOpen] = useState(false);
  const [touchInspectUpgraded, setTouchInspectUpgraded] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{
    left: number;
    top: number;
    side: 'right' | 'left';
  } | null>(null);

  const shouldRenderTooltip = showKeywords && s >= 0.34 && hasPopover && tooltipPos !== null;

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  const updateTooltipPosition = () => {
    const el = rootRef.current;
    if (!el || !showKeywords || s < 0.34 || !hasPopover || !isFinePointer()) return;
    const rect = el.getBoundingClientRect();
    const tipW = 240;
    const stH = cardStatuses.length * 86;
    const kwH = keywords.length * 78;
    const refH = Math.min(referencedCards.length, 2) * 238;
    const estH = stH + kwH + refH + 16;
    const rightSpace = window.innerWidth - rect.right;
    const side: 'right' | 'left' = rightSpace >= tipW + 22 ? 'right' : 'left';
    const left = side === 'right' ? rect.right + 14 : Math.max(12, rect.left - tipW - 14);
    const idealTop = rect.top + 6;
    const maxTop = window.innerHeight - estH - 12;
    const top = Math.max(12, Math.min(idealTop, maxTop));
    setTooltipPos({ left, top, side });
  };

  useEffect(() => () => {
    clearLongPress();
    setTooltipPos(null);
  }, []);

  useEffect(() => {
    if (!touchInspectOpen) return;
    setTouchInspectUpgraded(Boolean(resolved.upgraded));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setTouchInspectOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [touchInspectOpen, resolved.uid, resolved.defId, resolved.upgraded]);

  const strokeColor = selected
    ? '#E04832'
    : resolved.openSourced
      ? '#0284C7'
      : igniteReady
        ? '#EA580C'
        : starReady
          ? '#8B5CF6'
          : thinkReady
            ? '#F0BE00'
            : theme.borderColor;
  const filterStyle = selected
    ? 'drop-shadow(0 16px 28px rgba(224,72,50,0.4))'
    : resolved.openSourced && thinkReady
      ? 'drop-shadow(0 0 13px rgba(6,182,212,0.85)) drop-shadow(0 0 10px rgba(240,190,0,0.75))'
      : resolved.openSourced
        ? 'drop-shadow(0 0 14px rgba(2,132,199,0.75)) drop-shadow(0 10px 22px rgba(2,132,199,0.28))'
        : igniteReady
          ? 'drop-shadow(0 0 13px rgba(234,88,12,0.88)) drop-shadow(0 10px 22px rgba(240,190,0,0.42))'
          : starReady
            ? 'drop-shadow(0 0 12px rgba(139,92,246,0.82)) drop-shadow(0 10px 22px rgba(240,190,0,0.34))'
            : thinkReady
              ? 'drop-shadow(0 0 12px rgba(240,190,0,0.75)) drop-shadow(0 10px 22px rgba(29,78,216,0.3))'
              : theme.shadow;

  const costBg = isDiscounted
    ? '#047857'
    : isCostIncreased
      ? '#B91C1C'
      : playable && !disabled
        ? theme.costBg
        : '#6B7280';
  const costColor =
    isDiscounted || isCostIncreased || resolved.upgraded ? '#FFE266' : theme.costText;

  if (compact) {
    const compactClip =
      resolved.kind === 'gift'
        ? 'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% 42%, calc(100% - 6px) 46%, 100% 50%, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 50%, 6px 46%, 0 42%, 0 8px)'
        : resolved.kind === 'attack'
        ? 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
        : 'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)';
    return (
      <div
        data-compact-card="true"
        onClick={disabled ? undefined : onClick}
        onPointerDown={(e) => {
          setTooltipPos(null);
          if (onPointerDown) onPointerDown(e);
        }}
        style={{
          filter: filterStyle,
          touchAction: onPointerDown ? 'none' : 'manipulation',
        }}
        className={[
          'card-shell relative flex w-full select-none flex-col',
          playable && !disabled ? 'card-shell-playable cursor-pointer' : '',
          disabled ? 'opacity-58 cursor-not-allowed' : '',
          className,
        ].join(' ')}
        title={nativeTitle ? `${resolved.name} · ${resolved.description}` : undefined}
      >
        <div
          className="w-full"
          style={{ clipPath: compactClip, backgroundColor: theme.borderColor, padding: '1.5px' }}
        >
          <div
            className="relative flex w-full flex-col overflow-hidden"
            style={{ clipPath: compactClip, backgroundColor: kindMeta.cardTint, minHeight: '208px' }}
          >
            <div
              className="flex h-[4px] w-full shrink-0"
              style={{ backgroundColor: resolved.kind === 'attack' ? '#E04832' : theme.borderColor }}
            />
            <div className="flex min-h-[42px] items-start gap-1.5 px-1.5 pt-1.5">
              <div
                className="flex h-[25px] w-[25px] shrink-0 items-center justify-center font-display text-[14px] font-bold"
                style={{
                  backgroundColor: costBg,
                  color: costColor,
                  clipPath: 'polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px)',
                }}
              >
                {displayCost}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className="line-clamp-2 text-[12px] font-black leading-[1.12] tracking-[0.01em]"
                  style={{ color: resolved.upgraded ? theme.titleUpgraded : theme.titleColor }}
                >
                  {resolved.name}
                </div>
                <div className="mt-0.5 font-mono-ui text-[7.5px] font-bold tracking-[0.06em]" style={{ color: theme.badgeText }}>
                  {isGift ? (isEn ? 'VOUCHER' : '一次性礼券') : ui.rarities[resolved.rarity]}
                </div>
              </div>
            </div>

            <div className="relative mx-1.5 aspect-[16/10] overflow-hidden bg-[#EDE7D9]">
              <img
                src={artSrc}
                alt={resolved.name}
                draggable={false}
                loading="lazy"
                decoding="async"
                onError={() => {
                  if (!customArtFailed) setCustomArtFailed(true);
                }}
                className="h-full w-full object-cover"
              />
              {(instance?.halLocked || instance?.paywallTrial || resolved.affixes.length > 0 || resolved.doubleEffect || resolved.openSourced || thinkReady || cardStatuses.length > 0) && (
                <span
                  className="absolute right-0.5 top-0.5 px-1 py-[1px] font-mono-ui text-[8px] font-black text-white"
                  style={{
                    backgroundColor: instance?.halLocked
                      ? '#991B1B'
                      : instance?.paywallTrial
                        ? '#CA8A04'
                        : resolved.affixes.includes('affix_overclock_limit')
                          ? '#181A1F'
                          : resolved.doubleEffect
                            ? '#D97706'
                            : resolved.openSourced
                              ? '#0284C7'
                              : resolved.gplFreeFinisher
                                ? '#DC2626'
                                : resolved.isLiveMirror
                                  ? '#7C3AED'
                                  : resolved.forceInnate
                                    ? '#4F46E5'
                                    : cardStatuses[0]?.accent
                                      ? cardStatuses[0].accent
                                      : isDiscounted
                                        ? '#047857'
                                        : isCostIncreased
                                          ? '#B91C1C'
                                          : '#B45309',
                  }}
                >
                  {instance?.halLocked
                    ? '🔒舱门锁'
                    : instance?.paywallTrial
                      ? '💰试用'
                      : resolved.affixes.includes('affix_overclock_limit')
                        ? `∞·${resolved.affixes.length}`
                        : resolved.affixes.length > 1
                          ? `${cardStatuses[0]?.badge}+${resolved.affixes.length - 1}`
                          : resolved.doubleEffect
                            ? ui.card.stickerDouble
                            : resolved.openSourced
                              ? ui.card.stickerOpen
                              : cardStatuses[0]?.badge}
                </span>
              )}
            </div>

            <div className="my-1 flex justify-center px-1">
              <span
                className="px-1.5 py-[1px] text-[9px] font-black leading-tight text-white"
                style={{ backgroundColor: kindMeta.pillBg, color: kindMeta.pillText }}
              >
                {ui.kinds[resolved.kind]}
              </span>
            </div>

            <div className="flex min-h-[68px] flex-1 items-start justify-center px-2 pb-2 text-center">
              <p
                data-compact-desc="true"
                className="m-0 font-semibold text-[#181A1F]"
                style={{
                  fontSize: `${compactDescFontSize}px`,
                  lineHeight: compactDescLineHeight,
                  wordBreak: 'break-word',
                }}
              >
                {tokens.map((seg, i) =>
                  seg.keyword ? (
                    <strong
                      key={i}
                      style={{
                        color: seg.keyword.colorLight,
                        borderBottom: `1px solid ${seg.keyword.colorLight}88`,
                        fontWeight: 800,
                      }}
                    >
                      {seg.text}
                    </strong>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  )
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={rootRef}
        data-sticker-space={reserveStickers ? 'reserve' : stickerSpace}
        onClick={disabled ? undefined : onClick}
        onClickCapture={(e) => {
          if (Date.now() < suppressClickUntilRef.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onPointerDown={(e) => {
          setTooltipPos(null);
          // The callback decides whether a disabled card may still be held for inspection.
          if (onPointerDown) {
            onPointerDown(e);
            return;
          }
          if (showKeywords && e.pointerType === 'touch') {
            clearLongPress();
            pressOriginRef.current = { x: e.clientX, y: e.clientY };
            longPressTimerRef.current = window.setTimeout(() => {
              longPressTimerRef.current = null;
              pressOriginRef.current = null;
              suppressClickUntilRef.current = Date.now() + 650;
              setTouchInspectOpen(true);
            }, 360);
          }
        }}
        onPointerMove={(e) => {
          const origin = pressOriginRef.current;
          if (!origin) return;
          if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 10) {
            clearLongPress();
          }
        }}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onContextMenu={(e) => {
          if (showKeywords && !isFinePointer()) e.preventDefault();
        }}
        onMouseEnter={updateTooltipPosition}
        onMouseLeave={() => {
          clearLongPress();
          setTooltipPos(null);
        }}
        style={{
          width: `${outerW + padRight}px`,
          height: `${outerH + padTop}px`,
          filter: filterStyle,
        }}
        className={[
          'card-shell relative shrink-0 select-none',
          playable && !disabled ? 'card-shell-playable cursor-pointer' : '',
          disabled ? 'opacity-58 cursor-not-allowed' : '',
          className,
        ].join(' ')}
        title={
          !nativeTitle || (showKeywords && s >= 0.34)
            ? undefined
            : resolved.unplayable
              ? ui.card.unplayableTitle(resolved.name)
              : `${resolved.name} · ${resolved.description}`
        }
      >
        {/* Fixed 240x356 canonical card coordinate space (outer unclipped wrapper hosts tactile die-cut stickers!) */}
        <div
          className="relative"
          style={{
            width: `${CARD_BASE_W}px`,
            height: `${CARD_BASE_H}px`,
            top: `${padTop}px`,
            left: '0px',
            transform: `scale(${s})`,
            transformOrigin: 'top left',
          }}
        >
        {/* Clipped card body with DISTINCT silhouette per Attack / Skill / Power / Status */}
        <div
          className="relative h-full w-full overflow-hidden"
          style={{
            clipPath: kindMeta.outerClip,
            backgroundColor: kindMeta.cardTint,
          }}
        >
          {/* Subtle type-specific background texture */}
          {resolved.rarity === 'mythic' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(140deg, rgba(254,243,199,0.55) 0%, rgba(255,253,248,0.2) 38%, rgba(255,228,230,0.48) 100%)',
              }}
            />
          )}
          {resolved.kind === 'attack' && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[58px]"
              style={{
                background:
                  'linear-gradient(135deg, rgba(224,72,50,0.11) 0%, rgba(224,72,50,0.03) 55%, transparent 100%)',
              }}
            />
          )}
          {resolved.kind === 'skill' && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[58px]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(37,99,235,0.09) 0%, transparent 100%)',
              }}
            />
          )}
          {resolved.kind === 'power' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 38%, rgba(240,190,0,0.16) 0%, rgba(240,190,0,0.03) 52%, transparent 72%)',
              }}
            />
          )}
          {resolved.kind === 'status' && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[8px]"
              style={{
                background:
                  'repeating-linear-gradient(-45deg, #E04832 0 8px, #181A1F 8px 16px)',
              }}
            />
          )}
          {resolved.kind === 'gift' && (
            <>
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 30%, rgba(15,118,110,0.09) 0%, rgba(217,155,0,0.05) 48%, transparent 75%)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-[6px]"
                style={{
                  background:
                    'repeating-linear-gradient(-45deg, #0F766E 0 10px, #14B8A6 10px 18px, #D97706 18px 28px)',
                }}
              />
            </>
          )}

          {/* HEADER: Distinct-Shape Cost Badge + Crisp Title + Rarity Sublabel */}
          <div
            className="absolute flex items-center gap-2.5"
            style={{
              left: resolved.kind === 'power' ? '16px' : '12px',
              right: resolved.kind === 'power' ? '16px' : '14px',
              top: resolved.kind === 'status' ? '14px' : resolved.kind === 'gift' ? '12px' : '11px',
              height: '46px',
            }}
          >
            <CostBadge
              displayCost={displayCost}
              unplayable={resolved.unplayable}
              bg={costBg}
              color={costColor}
            />

            <div className="min-w-0 flex-1">
              <div
                className="truncate font-black tracking-[0.02em]"
                style={{
                  fontSize:
                    resolved.name.length >= 22
                      ? '11.5px'
                      : resolved.name.length >= 20
                        ? '12.5px'
                        : resolved.name.length >= 15
                          ? '14px'
                          : isEn
                            ? resolved.name.length >= 12
                              ? '16px'
                              : '18px'
                            : resolved.name.length >= 6
                              ? '17px'
                              : '20px',
                  lineHeight: 1.15,
                  color: resolved.upgraded ? theme.titleUpgraded : theme.titleColor,
                }}
              >
                {resolved.name}
              </div>
              <div
                className="mt-0.5 flex items-center gap-1.5 font-mono-ui text-[9.5px] font-bold tracking-[0.14em]"
                style={{ color: theme.badgeText }}
              >
                <span>{theme.enLabel}</span>
                <span className="opacity-40">//</span>
                <span>{kindMeta.en}</span>
              </div>
            </div>
          </div>

          {/* ART WINDOW: Unified spacious 218×142 frame across Attack / Skill / Power / Status with subtle type chamfers */}
          <div
            className="absolute overflow-hidden"
            style={{
              left: '11px',
              top: '64px',
              width: '218px',
              height: '142px',
              clipPath:
                resolved.kind === 'attack'
                  ? 'polygon(0 0, 218px 0, 218px 114px, 190px 142px, 0 142px)'
                  : resolved.kind === 'gift'
                    ? 'polygon(10px 0, 208px 0, 218px 10px, 218px 132px, 208px 142px, 10px 142px, 0 132px, 0 10px)'
                  : resolved.kind === 'skill'
                    ? 'polygon(12px 0, 206px 0, 218px 12px, 218px 130px, 206px 142px, 12px 142px, 0 130px, 0 12px)'
                    : resolved.kind === 'power'
                      ? 'polygon(16px 0, 202px 0, 218px 14px, 218px 142px, 0 142px, 0 14px)'
                      : 'polygon(0 0, 218px 0, 218px 142px, 0 142px)',
              backgroundColor: '#EDE7D9',
            }}
          >
            <img
              src={artSrc}
              alt={resolved.name}
              draggable={false}
              loading="lazy"
              decoding="async"
              onError={() => {
                if (!customArtFailed) setCustomArtFailed(true);
              }}
              className="h-full w-full object-cover"
            />
            {/* Attack subtle diagonal crimson edge flash */}
            {resolved.kind === 'attack' && (
              <span
                className="pointer-events-none absolute bottom-0 right-0 h-[34px] w-[34px] bg-[#E04832]/85"
                style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
              />
            )}
            {/* Power subtle golden crown hairline across top rim */}
            {resolved.kind === 'power' && (
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#F0BE00]/90" />
            )}
            {isGift && (
              <span
                className="pointer-events-none absolute right-1.5 top-1.5 px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black tracking-[0.14em]"
                style={{ backgroundColor: 'rgba(15,118,110,0.92)', color: '#FDE68A' }}
              >
                GIFT
              </span>
            )}
          </div>

          {/* PROMINENT CENTER TYPE BANNER DIVIDER (Instant Glance Recognition: ⚔ 攻击 | 🛡 技能 | ◎ 能力) */}
          <div
            className="absolute inset-x-3 flex items-center justify-center gap-2"
            style={{ top: '209px', height: '20px' }}
          >
            <span
              className="flex-1"
              style={
                isGift
                  ? { borderTop: '1.5px dashed rgba(15,118,110,0.6)' }
                  : {
                      height: '1.5px',
                      backgroundColor:
                        resolved.kind === 'attack'
                          ? 'rgba(224,72,50,0.45)'
                          : resolved.kind === 'power'
                            ? 'rgba(240,190,0,0.85)'
                            : 'rgba(24,26,31,0.2)',
                    }
              }
            />
            <span
              className="flex items-center gap-1 px-2.5 py-[2px] text-[10.5px] font-black tracking-[0.08em] shadow-2xs"
              style={{
                backgroundColor: kindMeta.pillBg,
                color: kindMeta.pillText,
                borderRadius: isGift ? '999px' : undefined,
                border: isGift ? '1px solid rgba(240,190,0,0.85)' : undefined,
                clipPath: isGift
                  ? undefined
                  : resolved.kind === 'attack'
                    ? 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)'
                    : resolved.kind === 'power'
                      ? 'polygon(8px 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0 50%)'
                      : 'polygon(4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px), 0 4px)',
              }}
            >
              <CardKindEmblem kind={resolved.kind} size={11} />
              <span>{ui.kinds[resolved.kind]}</span>
            </span>
            <span
              className="flex-1"
              style={
                isGift
                  ? { borderTop: '1.5px dashed rgba(15,118,110,0.6)' }
                  : {
                      height: '1.5px',
                      backgroundColor:
                        resolved.kind === 'attack'
                          ? 'rgba(224,72,50,0.45)'
                          : resolved.kind === 'power'
                            ? 'rgba(240,190,0,0.85)'
                            : 'rgba(24,26,31,0.2)',
                    }
              }
            />
          </div>

          {/* DESCRIPTION AREA */}
          <div
            className="absolute flex items-center justify-center overflow-hidden px-3.5 text-center"
            style={{
              left: '8px',
              right: '8px',
              top: '231px',
              bottom: '26px',
              paddingRight: cardStatuses.length > 3 ? '24px' : undefined,
              color: '#181A1F',
            }}
          >
            <p
              className="m-0 font-semibold"
              style={{
                fontSize: `${descFontSize}px`,
                lineHeight: descLineHeight,
                wordBreak: 'break-word',
                textWrap: 'balance',
              }}
            >
              {tokens.map((seg, i) =>
                seg.keyword ? (
                  <strong
                    key={i}
                    style={{
                      color: seg.keyword.colorLight,
                      borderBottom: `1.5px solid ${seg.keyword.colorLight}88`,
                      fontWeight: 800,
                      paddingBottom: '0.5px',
                    }}
                  >
                    {seg.text}
                  </strong>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </p>
          </div>

          {/* Bottom micro-decor: rarity dashes + tag (inset cleanly away from bottom-right diagonal accent) */}
          <div
            className="pointer-events-none absolute bottom-2 left-5 right-7 flex items-center justify-between font-mono-ui text-[8.5px] font-bold tracking-[0.14em]"
            style={{ color: 'rgba(24,26,31,0.52)' }}
          >
            <span className="flex items-center gap-1">
              <span
                className="inline-block h-[4px] w-[14px]"
                style={{ backgroundColor: theme.borderColor, transform: 'skewX(-24deg)' }}
              />
              <span
                className="inline-block h-[4px] w-[7px]"
                style={{ backgroundColor: theme.cornerFill, transform: 'skewX(-24deg)' }}
              />
              <span
                className="inline-block h-[4px] w-[4px] bg-[#181A1F]/25"
                style={{ transform: 'skewX(-24deg)' }}
              />
            </span>
            <span>
              {isGift
                ? isEn
                  ? 'ONE-SHOT'
                  : '一次性消耗'
                : [
                    resolved.innate
                      ? localizedKeywords.find((k) => k.id === 'system_innate')?.term ?? 'System'
                      : '',
                    resolved.exhaust
                      ? localizedKeywords.find((k) => k.id === 'archive')?.term ?? 'Archive'
                      : '',
                    resolved.retain
                      ? localizedKeywords.find((k) => k.id === 'pinned')?.term ?? 'Pinned'
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || ui.rarities[resolved.rarity]}
            </span>
          </div>

          {/* Crisp closed SVG outer frame matching the card type's silhouette */}
          <svg
            viewBox="0 0 240 356"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
          >
            {resolved.rarity === 'mythic' && (
              <defs>
                <linearGradient id="mythicRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F59E0B" />
                  <stop offset="45%" stopColor="#BE123C" />
                  <stop offset="78%" stopColor="#E11D48" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
              </defs>
            )}
            <polygon
              points={kindMeta.accentPoly}
              fill={resolved.rarity === 'mythic' ? '#F59E0B' : isGift ? '#D97706' : theme.borderColor}
              fillOpacity="0.92"
            />
            {/* Mythic subtle double gold-crimson crown trim (clean, never blocks art center!) */}
            {resolved.rarity === 'mythic' && (
              <>
                <rect x="44" y="2" width="152" height="4.5" fill="#F59E0B" />
                <polygon points="0,318 0,342 24,356 42,356" fill="#BE123C" fillOpacity="0.88" />
                <polygon points="218,0 240,22 240,34 206,0" fill="#F59E0B" fillOpacity="0.92" />
              </>
            )}
            {/* Power top crown yellow accent bar */}
            {resolved.kind === 'power' && resolved.rarity !== 'mythic' && (
              <rect x="62" y="2" width="116" height="4.5" fill="#F0BE00" />
            )}
            {/* Attack bold top-right crimson blade slash */}
            {resolved.kind === 'attack' && resolved.rarity !== 'mythic' && (
              <polygon points="212,0 240,28 240,36 204,0" fill="#E04832" fillOpacity="0.9" />
            )}
            <polygon
              points={kindMeta.outerStrokePts}
              stroke={
                selected || resolved.openSourced || thinkReady
                  ? strokeColor
                  : resolved.rarity === 'mythic'
                    ? 'url(#mythicRimGrad)'
                    : strokeColor
              }
              strokeWidth={
                selected
                  ? '5'
                  : resolved.rarity === 'mythic'
                    ? '5.2'
                    : resolved.rarity === 'legendary'
                      ? '4.5'
                      : '3.8'
              }
              strokeLinejoin="miter"
            />
          </svg>
        </div>

        {/* TACTILE OUTER-EDGE STATUS & AFFIX STICKER TABS (1–3 along top rim; 4+ cascade down right edge!) */}
        {cardStatuses.length > 0 && (
          <div
            data-card-status-zone="true"
            className="pointer-events-none absolute -top-[20px] left-[40px] right-[-6px] z-30 flex flex-nowrap items-end justify-end gap-1"
          >
            {cardStatuses.slice(0, 3).map((st, i) => (
              <CardStatusSticker key={st.id} status={st} rotate={i % 2 === 0 ? -4 : 3} />
            ))}
          </div>
        )}
        {cardStatuses.length > 3 && (
          <div
            data-card-side-status-zone="true"
            className={`pointer-events-none absolute -right-[40px] top-[26px] z-30 flex flex-col items-end ${
              cardStatuses.length > 10 ? 'gap-[2px]' : 'gap-1'
            }`}
          >
            {cardStatuses.slice(3).map((st, i) => (
              <CardStatusSticker key={st.id} status={st} rotate={i % 2 === 0 ? 5 : -4} />
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Instant 100% opaque Vertical Stack: Card Status (Top) + Keyword Tooltips + Referenced Card Preview */}
      {shouldRenderTooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-card-hover-tooltip="true"
            className="pointer-events-none fixed z-[150] flex w-[240px] flex-col gap-2.5"
            style={{
              left: tooltipPos.left,
              top: tooltipPos.top,
            }}
          >
            <CardDetailPanels
              cardStatuses={cardStatuses}
              keywords={keywords}
              referencedCards={referencedCards}
              connectorSide={tooltipPos.side}
            />
          </div>,
          document.body
        )}

      {/* Universal touch long-press inspect sheet (portrait vertical / landscape 2-column) */}
      {touchInspectOpen &&
        typeof document !== 'undefined' &&
        (() => {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const isLandscapeModal = vw > vh;
          const canUpgradeInspect = canPreviewCardUpgrade({
            defId: resolved.defId,
            customGpt: resolved.customGpt,
          });
          const usePreviewVariant =
            canUpgradeInspect && touchInspectUpgraded !== Boolean(resolved.upgraded);
          const inspectCardInstance: CardInstance = usePreviewVariant
            ? {
                ...(instance ?? { uid: resolved.uid, defId: resolved.defId, upgraded: false }),
                defId: resolved.defId,
                upgraded: touchInspectUpgraded,
                affixes: instance?.affixes ?? resolved.affixes,
                forceInnate: instance?.forceInnate ?? resolved.forceInnate,
                doubleEffect: instance?.doubleEffect ?? resolved.doubleEffect,
                tempCostOverride: undefined,
              }
            : {
                uid: resolved.uid,
                defId: resolved.defId,
                upgraded: resolved.upgraded,
              };
          const inspectResolved = usePreviewVariant
            ? tCard(resolveCard(inspectCardInstance))
            : resolved;
          const inspectStatuses = usePreviewVariant
            ? buildCardStatusBadges({
                resolved: inspectResolved,
                displayCost: inspectResolved.cost,
                thinkReady: false,
                isEn,
                uiCard: ui.card,
              })
            : cardStatuses;
          const inspectKeywords = usePreviewVariant
            ? extractCardKeywords(inspectResolved, localizedKeywords, isEn)
            : keywords;
          const inspectReferencedCards = usePreviewVariant
            ? extractReferencedCards(inspectResolved, cardNameToId)
            : referencedCards;
          const inspectHasPopover =
            inspectStatuses.length > 0 ||
            inspectKeywords.length > 0 ||
            inspectReferencedCards.length > 0;
          const affixCount = inspectResolved.affixes.length;
          const effW =
            CARD_BASE_W +
            (affixCount > 3
              ? CARD_STICKER_RIGHT_BLEED_SIDE
              : affixCount > 0
                ? CARD_STICKER_RIGHT_BLEED_TOP
                : 0);
          const effH = CARD_BASE_H + (affixCount > 0 ? CARD_STICKER_TOP_BLEED : 0);
          const toggleReserve = canUpgradeInspect ? 34 : 0;
          const inspScale = isLandscapeModal
            ? Math.min(0.84, (vh - 56 - toggleReserve) / effH, (vw * 0.4) / effW)
            : Math.min(0.86, (vh * 0.42 - toggleReserve * 0.4) / effH, (vw - 64) / effW);
          const refineToggleNode = canUpgradeInspect ? (
            <RefinePreviewToggle
              compact
              checked={touchInspectUpgraded}
              onToggle={() => setTouchInspectUpgraded((v) => !v)}
              dataAttr={{ 'data-card-touch-refine-toggle': 'true' }}
            />
          ) : null;
          return createPortal(
            <div
              data-card-touch-inspect="true"
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-[160] flex touch-none items-center justify-center overflow-hidden bg-[#181A1F]/62 p-3 backdrop-blur-xs"
              onClick={(e) => {
                e.stopPropagation();
                setTouchInspectOpen(false);
              }}
            >
              <div
                className={`flex border-2 border-[#181A1F] bg-[#FAF6EC] shadow-2xl ${
                  isLandscapeModal
                    ? 'max-h-[calc(100dvh-24px)] w-full max-w-[660px] flex-row items-stretch gap-3 p-3'
                    : 'max-h-[calc(100dvh-24px)] w-full max-w-[340px] flex-col items-center gap-2.5 p-3'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {isLandscapeModal ? (
                  <>
                    <div className="flex shrink-0 flex-col items-center justify-center gap-2">
                      <CardView
                        card={inspectResolved}
                        scale={inspScale}
                        playable
                        disabled={false}
                        showKeywords={false}
                        nativeTitle={false}
                      />
                      {refineToggleNode}
                    </div>
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
                      <div className="flex shrink-0 items-center justify-between border-b border-[#181A1F]/16 pb-1.5">
                        <span className="flex items-center gap-1.5 font-mono-ui text-[10px] font-black tracking-[0.12em] text-[#181A1F]">
                          <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                          {isEn ? 'CARD DETAILS' : '卡牌详情与词条'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTouchInspectOpen(false)}
                          aria-label={ui.common.close}
                          className="touch-safe-button flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FFFDF8] text-[#181A1F]"
                        >
                          <X size={15} strokeWidth={2.5} />
                        </button>
                      </div>
                      <div className="game-scroll min-h-0 flex-1 overflow-y-auto pr-1">
                        {inspectHasPopover ? (
                          <CardDetailPanels
                            cardStatuses={inspectStatuses}
                            keywords={inspectKeywords}
                            referencedCards={inspectReferencedCards}
                            compact
                          />
                        ) : (
                          <p className="m-0 py-6 text-center text-[11.5px] font-medium text-[#5B606B]">
                            {isEn ? 'No extra affixes or keywords.' : '无附加词条或关键词说明。'}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex w-full shrink-0 items-center justify-between">
                      <span className="flex items-center gap-1.5 font-mono-ui text-[10px] font-black tracking-[0.12em] text-[#181A1F]">
                        <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                        {isEn ? 'CARD DETAILS' : '卡牌详情与词条'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTouchInspectOpen(false)}
                        aria-label={ui.common.close}
                        className="touch-safe-button flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FFFDF8] text-[#181A1F]"
                      >
                        <X size={15} strokeWidth={2.5} />
                      </button>
                    </div>
                    <div className="flex shrink-0 flex-col items-center gap-1.5">
                      <CardView
                        card={inspectResolved}
                        scale={inspScale}
                        playable
                        disabled={false}
                        showKeywords={false}
                        nativeTitle={false}
                      />
                      {refineToggleNode}
                    </div>
                    {inspectHasPopover && (
                      <div className="game-scroll min-h-0 w-full flex-1 overflow-y-auto pr-0.5">
                        <CardDetailPanels
                          cardStatuses={inspectStatuses}
                          keywords={inspectKeywords}
                          referencedCards={inspectReferencedCards}
                          compact
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>,
            document.body
          );
        })()}
    </>
  );
}

/**
 * Shared opaque detail panel stack (Statuses/Affixes + Keywords + Derivative cards).
 * Used identically by desktop hover tooltips, touch long-press sheets, CardZoomModal, RewardModal, and ShopScreen.
 */
export function CardDetailPanels({
  cardStatuses,
  keywords,
  referencedCards,
  compact = false,
  connectorSide = null,
}: {
  cardStatuses: CardStatusBadgeInfo[];
  keywords: KeywordDef[];
  referencedCards: CardDef[];
  compact?: boolean;
  connectorSide?: 'left' | 'right' | null;
}) {
  const { ui } = useI18n();
  if (cardStatuses.length === 0 && keywords.length === 0 && referencedCards.length === 0) {
    return null;
  }

  return (
    <div
      data-card-detail-panels="true"
      className={`flex w-full flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`}
    >
      {cardStatuses.length > 0 && (
        <div
          className={`flex w-full flex-col ${compact ? 'gap-1.5' : 'gap-2'}`}
          style={compact ? undefined : { filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.26))' }}
        >
          {cardStatuses.map((st, idx) => (
            <div key={st.id} className="relative overflow-visible">
              {connectorSide && idx === 0 && (
                <span
                  className="absolute top-3.5 h-[2px] w-3 bg-[#181A1F]"
                  style={connectorSide === 'right' ? { left: '-12px' } : { right: '-12px' }}
                />
              )}
              <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
                <div className={`flex items-center justify-between gap-2 bg-[#181A1F] ${compact ? 'px-2.5 py-1' : 'px-3.5 py-1.5'}`}>
                  <span className={`flex items-center gap-2 font-black tracking-[0.05em] text-[#FFFDF8] ${compact ? 'text-[11px]' : 'text-[12.5px]'}`}>
                    <span
                      className="inline-block h-3.5 w-[3.5px] shrink-0"
                      style={{ backgroundColor: st.accent }}
                    />
                    {st.title}
                  </span>
                  <span className="shrink-0 rounded-full bg-[#FAF6EC] px-2 py-0.5 font-mono-ui text-[9px] font-black tracking-[0.08em] text-[#181A1F]">
                    {ui.card.statusTag}
                  </span>
                </div>
                <p className={`m-0 bg-[#FFFDF8] font-medium leading-[1.45] text-[#181A1F] ${compact ? 'px-2.5 py-1.5 text-[10.5px]' : 'px-3.5 py-2 text-[11.5px]'}`}>
                  {st.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {keywords.length > 0 && (
        <div
          className={`flex w-full flex-col ${compact ? 'gap-1.5' : 'gap-2'}`}
          style={compact ? undefined : { filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.24))' }}
        >
          {keywords.map((kw, idx) => (
            <div key={kw.id} className="relative overflow-visible">
              {connectorSide && idx === 0 && cardStatuses.length === 0 && (
                <span
                  className="absolute top-3.5 h-[2px] w-3 bg-[#181A1F]"
                  style={connectorSide === 'right' ? { left: '-12px' } : { right: '-12px' }}
                />
              )}
              <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
                <div className={`flex items-center justify-between gap-2 bg-[#181A1F] ${compact ? 'px-2.5 py-1' : 'px-3.5 py-1.5'}`}>
                  <span className={`flex items-center gap-2 font-bold tracking-[0.06em] text-[#FFFDF8] ${compact ? 'text-[11px]' : 'text-[12.5px]'}`}>
                    <span className="inline-block h-2 w-2 shrink-0 bg-[#F0BE00]" />
                    {kw.term}
                  </span>
                  <span className="shrink-0 font-mono-ui text-[9px] font-semibold tracking-[0.14em] text-[#FFFDF8]/60">
                    {kw.en}
                  </span>
                </div>
                <p className={`m-0 bg-[#FFFDF8] font-medium leading-[1.45] text-[#181A1F] ${compact ? 'px-2.5 py-1.5 text-[10.5px]' : 'px-3.5 py-2 text-[11.5px]'}`}>
                  {kw.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {referencedCards.length > 0 && (
        <div
          className={`flex flex-col items-center border-[1.6px] border-[#181A1F] bg-[#FAF6EC]/96 ${compact ? 'gap-1.5 p-2' : 'gap-2 p-2.5'}`}
          style={compact ? undefined : { filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.24))' }}
        >
          <div className="flex w-full items-center justify-between border-b border-[#181A1F]/16 pb-1.5">
            <span className="flex items-center gap-1.5 text-[11px] font-black tracking-[0.08em] text-[#181A1F]">
              <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
              {ui.card.derivativeTitle}
            </span>
            <span className="font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#5B606B]">
              DERIVATIVE
            </span>
          </div>
          <div className={`flex flex-wrap items-center justify-center ${compact ? 'gap-1.5' : 'gap-2'}`}>
            {referencedCards.slice(0, 2).map((refDef) => (
              <CardView
                key={refDef.id}
                defId={refDef.id}
                scale={compact ? 0.48 : 0.54}
                playable={false}
                showKeywords={false}
                nativeTitle={false}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

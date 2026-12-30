import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle2, Eye, Lock, X } from 'lucide-react';
import { CARDS, extractReferencedCards, resolveCard } from '../engine/data/cards';
import { CUSTOM_CARD_ART_IDS } from '../engine/data/customCardArt';
import { extractCardKeywords, tokenizeDescription } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { getEventChoiceArtSrc } from '../engine/data/optionArt';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { checkEventChoiceCondition } from '../engine/run';
import type {
  ArtMotif,
  CardRarity,
  Context21State,
  EventChoice,
  EventDef,
  RunState,
  TokenMatchState,
} from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { isFinePointer } from '../ui/pointerEnv';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { V2GeometricBackdrop } from './EditorialDecor';
import { FitStage } from './FitStage';
import { OrnatePlaqueButton, RelicVectorGlyph } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

const SPINE_PALETTE = [
  { bg: '#F0BE00', fg: '#181A1F', code: 'ACT', footerBg: '#FBF4DF' },
  { bg: '#181A1F', fg: '#FFFDF8', code: 'OPT', footerBg: '#FAF6EC' },
  { bg: '#0D9488', fg: '#FFFDF8', code: 'ALT', footerBg: '#EAF7F5' },
];

function FocusCornerTriangles({ active, size = 11 }: { active: boolean; size?: number }) {
  if (!active) return null;
  const s = `${size}px`;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-[7px] z-20">
      <span
        className="absolute left-0 top-0 bg-[#F0BE00]"
        style={{ width: s, height: s, clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
      <span
        className="absolute right-0 top-0 bg-[#F0BE00]"
        style={{ width: s, height: s, clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
      />
      <span
        className="absolute bottom-0 left-0 bg-[#F0BE00]"
        style={{ width: s, height: s, clipPath: 'polygon(0 0, 100% 100%, 0 100%)' }}
      />
      <span
        className="absolute bottom-0 right-0 bg-[#F0BE00]"
        style={{ width: s, height: s, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
    </span>
  );
}

function TriUp() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-0 w-0 shrink-0"
      style={{
        borderLeft: '3.5px solid transparent',
        borderRight: '3.5px solid transparent',
        borderBottom: '5.5px solid currentColor',
      }}
    />
  );
}

function TriDown() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-0 w-0 shrink-0"
      style={{
        borderLeft: '3.5px solid transparent',
        borderRight: '3.5px solid transparent',
        borderTop: '5.5px solid currentColor',
      }}
    />
  );
}

function ChoiceDeltaChips({
  choice,
  compact = false,
  stackRight = false,
}: {
  choice: EventChoice;
  compact?: boolean;
  stackRight?: boolean;
}) {
  const { locale, ui, tCardDef, tRelic } = useI18n();
  const chips: Array<{
    key: string;
    label: string;
    bg: string;
    border: string;
    color: string;
    down?: boolean;
  }> = [];

  if (choice.goldDelta) {
    const pos = choice.goldDelta > 0;
    chips.push({
      key: 'gold',
      label: ui.event.goldDelta(choice.goldDelta),
      bg: pos ? '#F0BE00' : '#E04832',
      border: '#181A1F',
      color: pos ? '#181A1F' : '#FFFDF8',
      down: !pos,
    });
  }
  if (choice.hpDelta) {
    const pos = choice.hpDelta > 0;
    chips.push({
      key: 'hp',
      label: ui.event.hpDelta(choice.hpDelta),
      bg: pos ? '#0D9488' : '#E04832',
      border: '#181A1F',
      color: '#FFFDF8',
      down: !pos,
    });
  }
  if (choice.maxHpDelta) {
    const pos = choice.maxHpDelta > 0;
    chips.push({
      key: 'maxhp',
      label: ui.event.maxHpDelta(choice.maxHpDelta),
      bg: pos ? '#0D9488' : '#E04832',
      border: '#181A1F',
      color: '#FFFDF8',
      down: !pos,
    });
  }
  if (choice.addRelicId) {
    const rDef = tRelic(choice.addRelicId);
    chips.push({
      key: 'event_relic',
      label: ui.event.addRelic(rDef.name),
      bg: '#181A1F',
      border: '#181A1F',
      color: '#F0BE00',
    });
  }
  if (choice.addRandomRelic) {
    chips.push({
      key: 'relic',
      label: ui.event.randomPlugin,
      bg: '#181A1F',
      border: '#181A1F',
      color: '#F0BE00',
    });
  }
  if (choice.addCardId) {
    const def = tCardDef(choice.addCardId);
    const isBad = def.kind === 'status';
    chips.push({
      key: 'card',
      label: ui.event.addCard(def.name),
      bg: isBad ? '#FFF0F3' : '#FAF6EC',
      border: isBad ? '#BE123C' : '#181A1F',
      color: isBad ? '#9F1239' : '#181A1F',
      down: isBad,
    });
  }
  if (choice.addRandomMythicCard) {
    chips.push({
      key: 'mythic',
      label: locale === 'en' ? 'Mythic Card' : '随机神话牌',
      bg: '#BE123C',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.addRandomRareOrEpicCard) {
    chips.push({
      key: 'rare_card',
      label: locale === 'en' ? 'Rare/Epic Card' : '稀有/史诗牌',
      bg: '#0284C7',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.addRandomRareRelic) {
    chips.push({
      key: 'rare_relic',
      label: locale === 'en' ? 'Rare Plugin' : '稀有插件',
      bg: '#181A1F',
      border: '#181A1F',
      color: '#7DD3FC',
    });
  }
  if (choice.upgradeAllBasics) {
    chips.push({
      key: 'up_basics',
      label: locale === 'en' ? 'Refine All Starters' : '全基础牌精炼',
      bg: '#181A1F',
      border: '#181A1F',
      color: '#F0BE00',
    });
  } else if (choice.upgradeRandomCardsCount && choice.upgradeRandomCardsCount > 1) {
    chips.push({
      key: 'up_multi',
      label: locale === 'en' ? `Refine ${choice.upgradeRandomCardsCount}` : `精炼 ${choice.upgradeRandomCardsCount} 张`,
      bg: '#181A1F',
      border: '#181A1F',
      color: '#F0BE00',
    });
  } else if (choice.upgradeRandomCard) {
    chips.push({
      key: 'up',
      label: ui.event.upgradeRandom,
      bg: '#181A1F',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.duplicateRandomNonStarterCard) {
    chips.push({
      key: 'dup_card',
      label: locale === 'en' ? 'Random Copy' : '随机复制 1 牌',
      bg: '#181A1F',
      border: '#181A1F',
      color: '#7DD3FC',
    });
  }
  if (choice.transformRandomBasicCard) {
    chips.push({
      key: 'xf_basic',
      label: locale === 'en' ? 'Transform Starter' : '基础牌蜕变',
      bg: '#0D9488',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.transformCards) {
    chips.push({
      key: 'xf_cards',
      label: locale === 'en' ? 'Transform Cards' : '卡牌变形',
      bg: '#7C3AED',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.removeRandomRareOrEpicCard) {
    chips.push({
      key: 'rm_rare',
      label: locale === 'en' ? 'Lose Random Rare' : '随机删高阶牌',
      bg: '#E04832',
      border: '#181A1F',
      color: '#FFFDF8',
      down: true,
    });
  }
  if (choice.removeRandomBasicCard) {
    chips.push({
      key: 'rm',
      label: locale === 'en' ? 'Prune Random Dup' : '随机删重复基础牌',
      bg: '#5C6D82',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.removeRandomVirusRelic) {
    chips.push({
      key: 'rm_virus',
      label: locale === 'en' ? 'Purge Virus' : '清除病毒插件',
      bg: '#0D9488',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.removeRandomNonStarterRelic) {
    chips.push({
      key: 'rm_relic',
      label: locale === 'en' ? 'Lose Random Plugin' : '随机失 1 插件',
      bg: '#E04832',
      border: '#181A1F',
      color: '#FFFDF8',
      down: true,
    });
  }
  if (choice.purgeAllStatusCards) {
    chips.push({
      key: 'purge_status',
      label: locale === 'en' ? 'Purge Status' : '清空干扰牌',
      bg: '#0D9488',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.chancePercent !== undefined) {
    chips.push({
      key: 'chance',
      label: locale === 'en' ? `${choice.chancePercent}% ODDS` : `${choice.chancePercent}% 胜率`,
      bg: '#F0BE00',
      border: '#181A1F',
      color: '#181A1F',
    });
  }
  if (choice.addQuest) {
    chips.push({
      key: 'quest',
      label: locale === 'en' ? 'DELAYED PACT' : '延迟契约',
      bg: '#F0BE00',
      border: '#181A1F',
      color: '#181A1F',
    });
  }
  if (choice.unlockEventIds && choice.unlockEventIds.length > 0) {
    chips.push({
      key: 'chain',
      label: locale === 'en' ? 'CHAIN UNLOCK' : '解锁事件链',
      bg: '#7C3AED',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.gotoPhase) {
    const mapZh: Record<string, string> = {
      shop: '跳转集市',
      camp: '跳转微调站',
      treasure: '跳转宝箱',
      elite_battle: '迎战红队',
    };
    const mapEn: Record<string, string> = {
      shop: 'WARP: SHOP',
      camp: 'WARP: CAMP',
      treasure: 'WARP: CHEST',
      elite_battle: 'WARP: ELITE',
    };
    chips.push({
      key: 'warp',
      label: locale === 'en' ? mapEn[choice.gotoPhase] : mapZh[choice.gotoPhase],
      bg: choice.gotoPhase === 'elite_battle' ? '#E04832' : '#1D4ED8',
      border: '#181A1F',
      color: '#FFFDF8',
      down: choice.gotoPhase === 'elite_battle',
    });
  }
  if (choice.loseHalfGold) {
    chips.push({
      key: 'half_gold',
      label: locale === 'en' ? '-50% Gold on Fail' : '失利扣半金币',
      bg: '#E04832',
      border: '#181A1F',
      color: '#FFFDF8',
      down: true,
    });
  }

  return (
    <div
      className={
        compact
          ? 'flex flex-wrap items-center gap-1.5'
          : stackRight
            ? 'flex flex-col items-end gap-1.5'
            : 'flex flex-wrap items-center justify-end gap-1.5'
      }
    >
      {chips.map((c) => (
        <span
          key={c.key}
          className={
            compact
              ? 'inline-flex max-w-full items-center gap-1 border-[1.4px] px-1.5 py-[2.5px] text-[9px] font-black leading-none whitespace-nowrap'
              : 'inline-flex max-w-full items-center gap-1.5 border-[1.5px] px-2 py-[4px] text-[10.5px] font-black leading-none whitespace-nowrap'
          }
          style={{ backgroundColor: c.bg, borderColor: c.border, color: c.color }}
        >
          {c.down ? <TriDown /> : <TriUp />}
          <span className="min-w-0 truncate">{c.label}</span>
        </span>
      ))}
    </div>
  );
}

function useEventChoiceInspection(choice: EventChoice) {
  const { locale, cardNameToId, tCard, tKeywords, tRelic } = useI18n();
  const isEn = locale === 'en';
  const localizedKeywords = tKeywords();
  const eventRelic = choice.addRelicId ? tRelic(choice.addRelicId) : null;

  let primaryCardId = choice.addCardId;
  if (!primaryCardId) {
    const mentionRegex = /「([^」]+)」|"([^"]+)"/g;
    let m: RegExpExecArray | null;
    const scanText = `${choice.label} ${choice.detail}`;
    while ((m = mentionRegex.exec(scanText)) !== null) {
      const mentioned = (m[1] ?? m[2] ?? '').trim();
      if (!mentioned) continue;
      const mapped = cardNameToId?.get(mentioned);
      if (mapped && CARDS[mapped]) {
        primaryCardId = mapped;
        break;
      }
      const matched = Object.values(CARDS).find(
        (c) => c.name === mentioned || c.upgrade?.name === mentioned
      );
      if (matched) {
        primaryCardId = matched.id;
        break;
      }
    }
  }

  const primaryCard = primaryCardId
    ? tCard(resolveCard({ uid: `ev_prev_${choice.id}`, defId: primaryCardId, upgraded: false }))
    : null;

  const keywords: KeywordDef[] = [];
  const seenKw = new Set<string>();
  const addKw = (kw: KeywordDef) => {
    if (!seenKw.has(kw.id)) {
      seenKw.add(kw.id);
      keywords.push(kw);
    }
  };

  if (primaryCard) {
    for (const kw of extractCardKeywords(primaryCard, localizedKeywords, isEn)) addKw(kw);
  }
  for (const seg of tokenizeDescription(choice.detail, localizedKeywords, isEn)) {
    if (seg.keyword) addKw(seg.keyword);
  }
  for (const seg of tokenizeDescription(choice.label, localizedKeywords, isEn)) {
    if (seg.keyword) addKw(seg.keyword);
  }

  const derivativeCardIds: string[] = [];
  const seenCardIds = new Set<string>(primaryCardId ? [primaryCardId] : []);
  if (primaryCard) {
    for (const refDef of extractReferencedCards(primaryCard, cardNameToId)) {
      if (!seenCardIds.has(refDef.id)) {
        seenCardIds.add(refDef.id);
        derivativeCardIds.push(refDef.id);
      }
    }
  }

  const hasTooltip = Boolean(
    primaryCard || eventRelic || keywords.length > 0 || derivativeCardIds.length > 0
  );

  const renderDetailText = (text: string) =>
    text.split(/(「[^」]+」|"[^"]+")/g).map((chunk, ci) => {
      if (!chunk) return null;
      if (
        (chunk.startsWith('「') && chunk.endsWith('」')) ||
        (chunk.startsWith('"') && chunk.endsWith('"'))
      ) {
        return (
          <strong
            key={ci}
            className="font-bold text-[#0F766E]"
            style={{ borderBottom: '1.5px solid rgba(15,118,110,0.4)' }}
          >
            {chunk}
          </strong>
        );
      }
      return tokenizeDescription(chunk, localizedKeywords, isEn).map((seg, si) =>
        seg.keyword ? (
          <strong
            key={`${ci}_${si}`}
            style={{
              color: seg.keyword.colorLight,
              borderBottom: `1.5px solid ${seg.keyword.colorLight}88`,
              fontWeight: 800,
            }}
          >
            {seg.text}
          </strong>
        ) : (
          <span key={`${ci}_${si}`}>{seg.text}</span>
        )
      );
    });

  return {
    isEn,
    eventRelic,
    primaryCard,
    keywords,
    derivativeCardIds,
    hasTooltip,
    renderDetailText,
  };
}

function hasChoicePills(choice: EventChoice): boolean {
  return Boolean(
    choice.goldDelta ||
      choice.hpDelta ||
      choice.maxHpDelta ||
      choice.addRelicId ||
      choice.addRandomRelic ||
      choice.addRandomRareRelic ||
      choice.addCardId ||
      choice.addRandomMythicCard ||
      choice.addRandomRareOrEpicCard ||
      choice.upgradeRandomCard ||
      choice.upgradeRandomCardsCount ||
      choice.upgradeAllBasics ||
      choice.duplicateRandomNonStarterCard ||
      choice.transformRandomBasicCard ||
      choice.transformCards ||
      choice.removeRandomRareOrEpicCard ||
      choice.removeRandomBasicCard ||
      choice.removeRandomVirusRelic ||
      choice.removeRandomNonStarterRelic ||
      choice.purgeAllStatusCards ||
      choice.chancePercent !== undefined ||
      choice.addQuest ||
      (choice.unlockEventIds && choice.unlockEventIds.length > 0) ||
      choice.gotoPhase ||
      choice.loseHalfGold
  );
}

const MINI_CARD_ART_FALLBACK: Record<ArtMotif, string> = {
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

const MINI_CARD_RARITY_BORDER: Record<CardRarity, string> = {
  basic: '#78716C',
  common: '#475569',
  rare: '#2563EB',
  epic: '#7C3AED',
  legendary: '#EA580C',
  mythic: '#BE123C',
  special: '#0F766E',
  status: '#E04832',
};

const MG_CLIP = (tr: number, bl: number) =>
  `polygon(0 0, calc(100% - ${tr}px) 0, 100% ${tr}px, 100% 100%, ${bl}px 100%, 0 calc(100% - ${bl}px))`;

function MiniCardFace({ defId, compact = false }: { defId: string; compact?: boolean }) {
  const { tCardDef } = useI18n();
  const def = tCardDef(defId);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [defId]);
  const fallback = MINI_CARD_ART_FALLBACK[def.artMotif] ?? 'whale_tail';
  const artSrc = assetUrl(
    CUSTOM_CARD_ART_IDS.has(def.id) && !imgFailed
      ? `/assets/cards/art/${def.id}.webp`
      : `/assets/cards/${fallback}.webp`
  );
  const stroke = MINI_CARD_RARITY_BORDER[def.rarity] ?? '#475569';
  const bg = def.kind === 'power' ? '#FFFBF0' : def.kind === 'status' ? '#FFF5F3' : '#FCFDFD';

  return (
    <div
      className="relative shrink-0"
      style={{
        width: compact ? 64 : 104,
        height: compact ? 50 : 66,
        filter: 'drop-shadow(0 2px 3px rgba(24,26,31,0.2))',
      }}
    >
      <ArkFrame
        chamfer={{ tl: 4, tr: 9, br: 4, bl: 9 }}
        fill={bg}
        stroke={stroke}
        strokeWidth={1.8}
        strokeOnTop
        className="h-full w-full"
      >
        <div className="flex h-full w-full flex-col overflow-hidden">
          <div className="mx-[2.5px] mt-[2.5px] min-h-0 flex-1 overflow-hidden border border-[#181A1F]/22 bg-[#EDE7D9]">
            <img
              src={artSrc}
              alt={def.name}
              draggable={false}
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-center"
            />
          </div>
          <div className="shrink-0 bg-[#181A1F] px-1 py-[2px] text-center">
            <span
              className={`block truncate font-black leading-[1.1] text-[#FFFDF8] ${
                compact ? 'text-[7px]' : 'text-[9.5px]'
              }`}
            >
              {def.name}
            </span>
          </div>
        </div>
      </ArkFrame>
    </div>
  );
}

function TokenLockEmblem({ color, size }: { color: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <polygon points="14,2 25,14 14,26 3,14" stroke={color} strokeWidth="1.8" opacity="0.92" />
      <polygon points="14,7.5 20,14 14,20.5 8,14" fill={color} opacity="0.22" />
      <circle cx="14" cy="14" r="2.6" fill={color} />
    </svg>
  );
}

function TokenGoldPrism({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <polygon points="14,3 24,10 20,24 8,24 4,10" fill="#F0BE00" stroke="#181A1F" strokeWidth="1.8" />
      <polygon points="14,3 24,10 14,13 4,10" fill="#FFE27A" />
      <line x1="14" y1="13" x2="14" y2="24" stroke="#181A1F" strokeWidth="1.4" />
    </svg>
  );
}

function TokenHealCross({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4V2z" fill="#0D9488" stroke="#181A1F" strokeWidth="1.2" />
    </svg>
  );
}

function TokenTrapDiamond({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <polygon points="8,1 15,8 8,15 1,8" fill="#E04832" stroke="#181A1F" strokeWidth="1.2" />
      <line x1="8" y1="4.8" x2="8" y2="9.2" stroke="#FFFDF8" strokeWidth="1.8" />
      <rect x="7.1" y="10.4" width="1.8" height="1.8" fill="#FFFDF8" />
    </svg>
  );
}

function TokenMatchBoard({
  mg,
  onAction,
  compact = false,
}: {
  mg: TokenMatchState;
  onAction: (action: string) => void;
  compact?: boolean;
}) {
  const { locale, tRelic } = useI18n();
  const isEn = locale === 'en';
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const ch = compact ? 7 : 10;

  return (
    <div data-minigame="token_match" className={`flex w-full flex-col ${compact ? 'gap-2.5' : 'gap-3.5'}`}>
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block h-0 w-0 shrink-0"
          style={{
            borderTop: `${compact ? 5.5 : 6.5}px solid transparent`,
            borderBottom: `${compact ? 5.5 : 6.5}px solid transparent`,
            borderLeft: `${compact ? 8.5 : 10}px solid #F0BE00`,
          }}
        />
        <span
          className={`whitespace-nowrap font-mono-ui font-black tracking-[0.09em] text-[#181A1F] ${
            compact ? 'text-[10.5px]' : 'text-[13px]'
          }`}
        >
          {compact ? 'TOKEN MATRIX // 12-CELL' : 'TOKEN MATRIX // 12-CELL MEMORY ARRAY'}
        </span>
        <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
        {!compact && (
          <div className="hidden items-center gap-1 sm:flex">
            {['#181A1F', '#0284C7', '#F0BE00'].map((c, i) => (
              <span
                key={i}
                className="h-[7px] w-[13px]"
                style={{ transform: 'skewX(-24deg)', backgroundColor: c }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modular Telemetry HUD Strip (Open grid, no outer white box) */}
      {compact ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="font-mono-ui text-[8.5px] font-black text-[#181A1F]">TRY</span>
            <div className="flex items-center gap-[3px]">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="h-[10px] w-[12px] border-[1.5px] border-[#181A1F]"
                  style={{
                    transform: 'skewX(-20deg)',
                    backgroundColor: i < mg.attemptsLeft ? '#F0BE00' : 'transparent',
                    opacity: i < mg.attemptsLeft ? 1 : 0.32,
                  }}
                />
              ))}
            </div>
            <span className="font-mono-ui text-[11.5px] font-black text-[#E04832]">
              {String(mg.attemptsLeft).padStart(2, '0')}/04
            </span>
            {(mg.streak ?? 0) >= 1 && (
              <span className="rounded bg-[#FFE27A] px-1 py-[1px] font-mono-ui text-[8px] font-black text-[#181A1F]">
                x{mg.streak}
              </span>
            )}
          </div>
          <ArkFrame
            chamfer={{ tr: 5, bl: 5 }}
            fill="#0D9488"
            stroke="#181A1F"
            strokeWidth={1.5}
            strokeOnTop
          >
            <span className="block px-2.5 py-[3px] font-mono-ui text-[9px] font-black text-[#FFFDF8]">
              SYNC {mg.matchesFound} / 6
            </span>
          </ArkFrame>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 border-y-[1.5px] border-[#181A1F]/20 py-2">
          <div className="flex items-center gap-3">
            <span className="font-mono-ui text-[10.5px] font-black text-[#181A1F]">
              {isEn ? 'ATTEMPTS' : 'ATTEMPTS // 剩余配对'}
            </span>
            <div className="flex items-center gap-[5px]">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="h-[14px] w-[18px] border-[1.8px] border-[#181A1F]"
                  style={{
                    transform: 'skewX(-20deg)',
                    backgroundColor: i < mg.attemptsLeft ? '#F0BE00' : 'transparent',
                    opacity: i < mg.attemptsLeft ? 1 : 0.32,
                  }}
                />
              ))}
            </div>
            <span className="font-mono-ui text-[15px] font-black leading-none text-[#E04832]">
              {String(mg.attemptsLeft).padStart(2, '0')}
              <span className="text-[11px] text-[#5C6D82]"> / 04</span>
            </span>
            {(mg.streak ?? 0) >= 1 && (
              <span className="rounded border border-[#181A1F] bg-[#FFE27A] px-2 py-[2px] font-mono-ui text-[10px] font-black text-[#181A1F]">
                {isEn ? `STREAK x${mg.streak}` : `连击 x${mg.streak}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono-ui text-[10.5px] font-black text-[#0F766E]">
              {isEn ? 'SYNCED' : 'SYNCED // 已解锁'}
            </span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className="h-[11px] w-[11px] border-[1.6px]"
                  style={{
                    borderColor: i < mg.matchesFound ? '#181A1F' : 'rgba(24,26,31,0.32)',
                    backgroundColor: i < mg.matchesFound ? '#0D9488' : 'rgba(255,253,248,0.65)',
                  }}
                />
              ))}
            </div>
            <span className="font-mono-ui text-[15px] font-black leading-none text-[#0F766E]">
              {String(mg.matchesFound).padStart(2, '0')}
              <span className="text-[11px] text-[#5C6D82]"> / 06</span>
            </span>
          </div>
        </div>
      )}

      {/* 4x3 Chamfered Token Module Grid */}
      <div className={`grid grid-cols-4 ${compact ? 'gap-[7px] py-0.5' : 'gap-[13px] py-1 pr-1'}`}>
        {mg.tiles.map((tile) => {
          const isPeeked = Boolean(mg.peekedIndices?.includes(tile.index));
          const isFlipped = mg.flipped.includes(tile.index);
          const revealed = tile.matched || isFlipped || isPeeked;
          const isHintOnly = isPeeked && !tile.matched && !isFlipped;
          const isFocused = !revealed && !mg.finished && hoveredIdx === tile.index;
          const code = `T-${String(tile.index + 1).padStart(2, '0')}`;
          const isTrap = tile.rewardKind === 'trap';
          const isCard = tile.rewardKind === 'card';
          const isRelic = tile.rewardKind === 'relic';
          const relicName = isRelic && tile.relicId ? tRelic(tile.relicId).name : tile.label;
          const displayLabel =
            isEn && tile.rewardKind !== 'card' && tile.rewardKind !== 'relic'
              ? tile.labelEn
              : isRelic
                ? relicName
                : tile.label;

          return (
            <div
              key={tile.index}
              className="relative"
              style={{
                height: compact ? 74 : 96,
                transform: isFocused
                  ? 'translate(-2px, -2px)'
                  : revealed && !tile.matched
                    ? 'translate(-1.5px, -1.5px)'
                    : undefined,
                transition: 'transform 140ms ease',
              }}
            >
              {(isFocused || (revealed && !tile.matched)) && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#181A1F]"
                  style={{
                    transform: 'translate(3.5px, 3.5px)',
                    clipPath: MG_CLIP(ch, ch),
                  }}
                />
              )}
              <FocusCornerTriangles active={isFocused && !compact} size={9} />
              <button
                type="button"
                data-mg-tile={tile.index}
                data-mg-revealed={revealed ? 'true' : 'false'}
                disabled={mg.finished || tile.matched}
                onMouseEnter={() => setHoveredIdx(tile.index)}
                onMouseLeave={() => setHoveredIdx((prev) => (prev === tile.index ? null : prev))}
                onClick={() => onAction(`mg_flip:${tile.index}`)}
                className="touch-safe-button relative z-10 block h-full w-full cursor-pointer text-left disabled:cursor-default"
              >
                {!revealed ? (
                  <ArkFrame
                    chamfer={{ tr: ch, bl: ch }}
                    fill={isFocused ? '#242832' : '#181A1F'}
                    stroke={isFocused ? '#F0BE00' : '#181A1F'}
                    strokeWidth={2}
                    strokeOnTop
                    className="h-full w-full"
                  >
                    <div
                      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
                      style={{
                        backgroundImage: isFocused
                          ? 'repeating-linear-gradient(-45deg, rgba(240,190,0,0.08) 0px, rgba(240,190,0,0.08) 2px, transparent 2px, transparent 9px)'
                          : 'repeating-linear-gradient(-45deg, rgba(255,253,248,0.045) 0px, rgba(255,253,248,0.045) 2px, transparent 2px, transparent 9px)',
                      }}
                    >
                      <span
                        className={`pointer-events-none absolute font-mono-ui font-extrabold ${
                          compact ? 'left-[6px] top-[5px] text-[7px]' : 'left-[9px] top-[7px] text-[8.5px]'
                        }`}
                        style={{ color: isFocused ? '#F0BE00' : 'rgba(255,253,248,0.48)' }}
                      >
                        {code}
                      </span>
                      {isFocused && (
                        <span
                          className={`pointer-events-none absolute font-mono-ui font-black text-[#F0BE00] ${
                            compact ? 'right-[8px] top-[5px] text-[6px]' : 'right-[13px] top-[7px] text-[7px]'
                          }`}
                        >
                          SCAN
                        </span>
                      )}
                      <TokenLockEmblem
                        color={isFocused ? '#F0BE00' : 'rgba(240,190,0,0.82)'}
                        size={compact ? 22 : 30}
                      />
                      <span
                        className={`mt-1 font-mono-ui font-extrabold tracking-[0.14em] ${
                          compact ? 'text-[6px]' : 'text-[7.5px]'
                        }`}
                        style={{ color: isFocused ? '#FFFDF8' : 'rgba(255,253,248,0.42)' }}
                      >
                        {isFocused ? 'LOCK' : 'ENC'}
                      </span>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 bg-[#F0BE00]"
                        style={{
                          width: compact ? 11 : 15,
                          height: compact ? 11 : 15,
                          clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                        }}
                      />
                    </div>
                  </ArkFrame>
                ) : tile.matched ? (
                  <ArkFrame
                    chamfer={{ tr: ch, bl: ch }}
                    fill={isTrap ? '#FFF5F5' : '#FAF6EC'}
                    stroke={isTrap ? '#E04832' : '#0D9488'}
                    strokeWidth={1.8}
                    strokeOnTop
                    className="h-full w-full"
                  >
                    <div className="flex h-full w-full items-stretch overflow-hidden">
                      <div
                        className="shrink-0"
                        style={{ width: compact ? 4 : 6, backgroundColor: isTrap ? '#E04832' : '#0D9488' }}
                      />
                      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 pt-2">
                        <span
                          className={`pointer-events-none absolute font-mono-ui font-extrabold text-[#5C6D82] ${
                            compact ? 'left-[4px] top-[3px] text-[6px]' : 'left-[7px] top-[5px] text-[7.5px]'
                          }`}
                        >
                          {code}
                        </span>
                        <span
                          className={`pointer-events-none absolute right-0 top-0 font-mono-ui font-black text-[#FFFDF8] ${
                            compact ? 'px-1.5 py-[1px] text-[6px]' : 'px-2 py-[2px] text-[7px]'
                          }`}
                          style={{
                            backgroundColor: isTrap ? '#E04832' : '#0D9488',
                            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 5px 100%)',
                          }}
                        >
                          {compact ? '✓' : 'SYNC ✓'}
                        </span>
                        {isCard && tile.cardDefId ? (
                          <MiniCardFace defId={tile.cardDefId} compact={compact} />
                        ) : isRelic && tile.relicId ? (
                          <>
                            <RelicVectorGlyph relicId={tile.relicId} size={compact ? 26 : 36} />
                            <span
                              className={`max-w-full truncate font-black text-[#181A1F] ${
                                compact ? 'text-[7.5px]' : 'text-[10.5px]'
                              }`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        ) : isTrap ? (
                          <>
                            <TokenTrapDiamond size={compact ? 16 : 22} />
                            <span
                              className={`font-black text-[#B91C1C] ${compact ? 'text-[9.5px]' : 'text-[12.5px]'}`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        ) : tile.rewardKind === 'heal' ? (
                          <>
                            <TokenHealCross size={compact ? 16 : 22} />
                            <span
                              className={`font-black text-[#0F766E] ${compact ? 'text-[9.5px]' : 'text-[12.5px]'}`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        ) : (
                          <>
                            <TokenGoldPrism size={compact ? 18 : 25} />
                            <span
                              className={`font-black text-[#181A1F] ${compact ? 'text-[9.5px]' : 'text-[12.5px]'}`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </ArkFrame>
                ) : (
                  <ArkFrame
                    chamfer={{ tr: ch, bl: ch }}
                    fill={isCard ? '#FAF6EC' : isTrap ? '#FFF5F5' : '#FFFDF8'}
                    stroke="#181A1F"
                    strokeWidth={2}
                    strokeOnTop
                    className="h-full w-full"
                  >
                    <div className="flex h-full w-full flex-col overflow-hidden">
                      <div
                        className={`flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] font-mono-ui font-black ${
                          compact ? 'h-[13px] px-1 text-[5.5px]' : 'h-[16px] px-2 text-[7px]'
                        }`}
                        style={{
                          backgroundColor: isCard
                            ? '#0284C7'
                            : isRelic
                              ? '#F0BE00'
                              : isTrap
                                ? '#E04832'
                                : tile.rewardKind === 'heal'
                                  ? '#0D9488'
                                  : '#FFE27A',
                          color: isRelic || tile.rewardKind === 'gold' ? '#181A1F' : '#FFFDF8',
                        }}
                      >
                        <span className="tracking-[0.1em]">
                          {isHintOnly
                            ? 'HINT'
                            : isCard
                              ? 'CARD'
                              : isRelic
                                ? 'PLUGIN'
                                : isTrap
                                  ? 'TRAP'
                                  : tile.rewardKind === 'heal'
                                    ? 'HEAL'
                                    : 'GOLD'}
                        </span>
                        <span className="opacity-85">{code}</span>
                      </div>
                      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-0.5 px-1">
                        {isCard && tile.cardDefId ? (
                          <MiniCardFace defId={tile.cardDefId} compact={compact} />
                        ) : isRelic && tile.relicId ? (
                          <>
                            <RelicVectorGlyph relicId={tile.relicId} size={compact ? 29 : 40} />
                            <span
                              className={`max-w-full truncate font-black leading-tight text-[#181A1F] ${
                                compact ? 'text-[8px]' : 'text-[11px]'
                              }`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        ) : isTrap ? (
                          <>
                            <TokenTrapDiamond size={compact ? 17 : 22} />
                            <span
                              className={`font-black text-[#B91C1C] ${compact ? 'text-[9.5px]' : 'text-[12.5px]'}`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        ) : tile.rewardKind === 'heal' ? (
                          <>
                            <TokenHealCross size={compact ? 17 : 22} />
                            <span
                              className={`font-black text-[#0F766E] ${compact ? 'text-[9.5px]' : 'text-[12.5px]'}`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        ) : (
                          <>
                            <TokenGoldPrism size={compact ? 19 : 26} />
                            <span
                              className={`font-black text-[#181A1F] ${compact ? 'text-[9.5px]' : 'text-[12.5px]'}`}
                            >
                              {displayLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </ArkFrame>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Reward Legend Micro-Strip */}
      <div
        className={`flex items-center font-bold text-[#4A4F5A] ${
          compact ? 'justify-between text-[8.5px]' : 'flex-wrap gap-3.5 text-[10px]'
        }`}
      >
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 border border-[#181A1F] bg-[#0284C7]" />
          {compact ? '牌×2' : isEn ? 'Card ×2' : '卡牌 ×2'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 border border-[#181A1F] bg-[#F0BE00]" />
          {compact ? '插件×1' : isEn ? 'Plugin ×1' : '插件 ×1'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 border border-[#181A1F] bg-[#FFE27A]" />
          {compact ? '金币×1' : isEn ? 'Gold ×1' : '金币 ×1'}
        </span>
        <span className="inline-flex items-center gap-1">
          <TokenHealCross size={compact ? 10 : 12} />
          {compact ? '治×1' : isEn ? 'Heal ×1' : '治疗 ×1'}
        </span>
        <span className="inline-flex items-center gap-1 text-[#9F1239]">
          <TokenTrapDiamond size={compact ? 10 : 12} />
          {compact ? '陷阱×1' : isEn ? 'Trap ×1 (-8 HP)' : '过热陷阱 ×1（-8 生命）'}
        </span>
      </div>

      {/* Bottom Terminal LOG Ticker + Chamfered EXIT Button */}
      <div className={`flex ${compact ? 'flex-col gap-2' : 'items-stretch gap-3.5 pt-0.5'}`}>
        <ArkFrame
          chamfer={{ tr: compact ? 7 : 9, bl: compact ? 7 : 9 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={2}
          strokeOnTop
          className={compact ? 'h-[34px] w-full' : 'h-[44px] min-w-0 flex-1'}
        >
          <div className="flex h-full w-full items-stretch overflow-hidden">
            <span
              className={`flex shrink-0 items-center bg-[#181A1F] font-mono-ui font-black tracking-[0.1em] text-[#F0BE00] ${
                compact ? 'px-2.5 text-[8.5px]' : 'px-3.5 text-[10px]'
              }`}
            >
              LOG //
            </span>
            <span
              className={`flex min-w-0 flex-1 items-center truncate font-extrabold text-[#181A1F] ${
                compact ? 'px-2.5 text-[10px]' : 'px-3.5 text-[12px]'
              }`}
            >
              {mg.lastResult
                ? isEn
                  ? mg.lastResultEn ?? mg.lastResult
                  : mg.lastResult
                : isEn
                  ? 'Select any encrypted module to scan.'
                  : '点击任意加密模块开始配对扫描。'}
            </span>
          </div>
        </ArkFrame>

        <div className={`relative ${compact ? 'w-full' : 'shrink-0'}`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#181A1F]"
            style={{
              transform: 'translate(3px, 3px)',
              clipPath: MG_CLIP(compact ? 10 : 9, compact ? 10 : 9),
            }}
          />
          <button
            type="button"
            onClick={() => onAction('mg_leave')}
            className={`touch-safe-button relative z-10 block cursor-pointer transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:scale-[0.99] ${
              compact ? 'h-[42px] w-full' : 'h-[44px]'
            }`}
          >
            <ArkFrame
              chamfer={{ tr: compact ? 10 : 9, bl: compact ? 10 : 9 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              className="h-full w-full"
            >
              <div className="flex h-full w-full items-stretch overflow-hidden">
                <span
                  className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap font-black text-[#181A1F] ${
                    compact ? 'px-4 text-[12.5px]' : 'px-4 text-[12.5px]'
                  }`}
                >
                  <span className="font-mono-ui text-[9px] text-[#5C6D82]">EXIT //</span>
                  {isEn ? 'Cash Out & Leave' : '收手并离开'}
                </span>
                <span className="flex w-[30px] shrink-0 items-center justify-center bg-[#181A1F] text-[14px] font-black text-[#F0BE00]">
                  ▸
                </span>
              </div>
            </ArkFrame>
          </button>
        </div>
      </div>
    </div>
  );
}

function DataPacketCard({
  code,
  value,
  variant = 'player',
  compact = false,
}: {
  code: string;
  value: string;
  variant?: 'player' | 'arbiter' | 'sealed';
  compact?: boolean;
}) {
  const w = compact ? 50 : 66;
  const h = compact ? 66 : 86;
  const ch = compact ? 7 : 10;

  if (variant === 'sealed') {
    return (
      <div className="relative shrink-0" style={{ width: w, height: h }}>
        <ArkFrame
          chamfer={{ tr: ch, bl: ch }}
          fill="#22262E"
          stroke="#F0BE00"
          strokeWidth={2}
          strokeOnTop
          className="h-full w-full"
        >
          <div className="flex h-full w-full flex-col items-center justify-between overflow-hidden">
            <div
              className="w-full shrink-0 border-b border-[#181A1F]"
              style={{
                height: compact ? 8 : 10,
                backgroundImage:
                  'repeating-linear-gradient(-45deg, #F0BE00 0px, #F0BE00 5px, #181A1F 5px, #181A1F 10px)',
              }}
            />
            <div className="flex flex-col items-center justify-center">
              <div
                className="flex items-center justify-center border-[1.8px] border-[#F0BE00] bg-[#F0BE00]/12"
                style={{
                  width: compact ? 22 : 28,
                  height: compact ? 22 : 28,
                  transform: 'rotate(45deg)',
                }}
              >
                <span
                  className={`font-mono-ui font-black leading-none text-[#F0BE00] ${
                    compact ? 'text-[12px]' : 'text-[16px]'
                  }`}
                  style={{ transform: 'rotate(-45deg)' }}
                >
                  ?
                </span>
              </div>
              <span
                className={`mt-1 font-mono-ui font-black tracking-[0.12em] text-[#F0BE00] ${
                  compact ? 'text-[6px]' : 'text-[7.5px]'
                }`}
              >
                SEALED
              </span>
            </div>
            <div
              className="w-full shrink-0 border-t border-[#181A1F]"
              style={{
                height: compact ? 8 : 10,
                backgroundImage:
                  'repeating-linear-gradient(-45deg, #F0BE00 0px, #F0BE00 5px, #181A1F 5px, #181A1F 10px)',
              }}
            />
          </div>
        </ArkFrame>
      </div>
    );
  }

  const isArb = variant === 'arbiter';
  return (
    <div className="relative shrink-0" style={{ width: w, height: h }}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundColor: isArb ? '#0B0D10' : '#181A1F',
          transform: compact ? 'translate(2.5px, 2.5px)' : 'translate(3.5px, 3.5px)',
          clipPath: MG_CLIP(ch, ch),
        }}
      />
      <ArkFrame
        chamfer={{ tr: ch, bl: ch }}
        fill={isArb ? '#FAF6EC' : '#FFFDF8'}
        stroke="#181A1F"
        strokeWidth={2}
        strokeOnTop
        className="relative z-10 h-full w-full"
      >
        <div className="flex h-full w-full flex-col overflow-hidden">
          <div
            className={`flex shrink-0 items-center border-b-[1.5px] border-[#181A1F] font-mono-ui font-black text-[#FFFDF8] ${
              compact ? 'h-[13px] px-1 text-[6px]' : 'h-[16px] px-1.5 text-[7px]'
            }`}
            style={{ backgroundColor: isArb ? '#E04832' : '#0D9488' }}
          >
            {code}
          </div>
          <div className="flex flex-1 items-center justify-center">
            <span
              className={`font-display font-black leading-none ${
                compact ? 'text-[24px]' : 'text-[32px]'
              }`}
              style={{ color: isArb ? '#181A1F' : '#0F766E' }}
            >
              {value}
            </span>
          </div>
          <div className="flex items-center justify-center gap-[2.5px] pb-1.5 opacity-40">
            {[2, 1, 3, 1.5, 2, 1, 3].map((bw, i) => (
              <span
                key={i}
                className="bg-[#181A1F]"
                style={{ width: bw, height: compact ? 4 : 5 }}
              />
            ))}
          </div>
        </div>
      </ArkFrame>
    </div>
  );
}

function ContextLoadGauge({ value, compact = false }: { value: number; compact?: boolean }) {
  const isBust = value > 21;
  const isOpt = value >= 18 && value <= 21;
  const badgeBg = isBust ? '#E04832' : isOpt ? '#F0BE00' : '#0D9488';
  const badgeFg = isOpt ? '#181A1F' : '#FFFDF8';

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-mono-ui font-black tracking-[0.1em] text-[#181A1F] ${
            compact ? 'text-[8px]' : 'text-[9.5px]'
          }`}
        >
          CONTEXT LOAD // 上下文负载
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={`border border-[#B45309] bg-[#FBF4DF] px-1.5 py-[1px] font-mono-ui font-black text-[#92400E] ${
              compact ? 'text-[7px]' : 'text-[8.5px]'
            }`}
          >
            OPTIMAL 18–21
          </span>
          <span className={`font-mono-ui font-black text-[#5C6D82] ${compact ? 'text-[7px]' : 'text-[8.5px]'}`}>
            21 MAX
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className={`flex flex-1 items-center ${compact ? 'gap-[2px]' : 'gap-[3px]'}`}>
          {Array.from({ length: 21 }, (_, idx) => {
            const n = idx + 1;
            const lit = n <= value;
            const optimal = n >= 18;
            const bg = lit
              ? isBust
                ? '#E04832'
                : optimal
                  ? '#F0BE00'
                  : '#0D9488'
              : optimal
                ? 'rgba(240,190,0,0.16)'
                : 'rgba(24,26,31,0.08)';
            const border = lit ? '#181A1F' : optimal ? '#B45309' : 'rgba(24,26,31,0.28)';
            return (
              <span
                key={n}
                className="flex-1"
                style={{
                  height: compact ? 18 : 22,
                  backgroundColor: bg,
                  border: `1.3px solid ${border}`,
                  borderTop: optimal && !lit ? '2.5px solid #F0BE00' : `1.3px solid ${border}`,
                }}
              />
            );
          })}
        </div>
        <ArkFrame
          chamfer={{ tr: 6, bl: 6 }}
          fill={badgeBg}
          stroke="#181A1F"
          strokeWidth={1.8}
          strokeOnTop
          className="shrink-0"
        >
          <span
            className={`flex items-baseline gap-0.5 font-mono-ui font-black ${
              compact ? 'px-2 py-[3px]' : 'px-3 py-[4px]'
            }`}
            style={{ color: badgeFg }}
          >
            <span className={compact ? 'text-[13px] leading-none' : 'text-[16px] leading-none'}>
              {value}
            </span>
            <span className={compact ? 'text-[8.5px] opacity-85' : 'text-[10px] opacity-85'}>/21</span>
          </span>
        </ArkFrame>
      </div>
    </div>
  );
}

function Context21Table({
  mg,
  gold,
  onAction,
  compact = false,
}: {
  mg: Context21State;
  gold: number;
  onAction: (action: string) => void;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [hitHover, setHitHover] = useState(false);
  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
  const pSum = sum(mg.playerCards);
  const dVisible = mg.stood ? mg.dealerCards : mg.dealerCards.slice(0, 1);
  const dSumText = mg.stood
    ? `${sum(mg.dealerCards)}`
    : mg.dealerCards.length > 0
      ? `${mg.dealerCards[0]} + ?`
      : '-';
  const canAfford = gold >= mg.wager;

  if (!mg.started) {
    return (
      <div data-minigame="context_21" className={`flex w-full flex-col ${compact ? 'gap-3' : 'gap-4'}`}>
        {/* Payout Divider */}
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-0 w-0 shrink-0"
            style={{
              borderTop: `${compact ? 5.5 : 6.5}px solid transparent`,
              borderBottom: `${compact ? 5.5 : 6.5}px solid transparent`,
              borderLeft: `${compact ? 8.5 : 10}px solid #F0BE00`,
            }}
          />
          <span
            className={`whitespace-nowrap font-mono-ui font-black tracking-[0.09em] text-[#181A1F] ${
              compact ? 'text-[10.5px]' : 'text-[13px]'
            }`}
          >
            {isEn ? 'STAKE PROTOCOL // PAYOUTS' : 'STAKE PROTOCOL // 盲审赔率表'}
          </span>
          <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
          {!compact && (
            <div className="hidden items-center gap-1 sm:flex">
              {['#0D9488', '#F0BE00', '#E04832'].map((c, i) => (
                <span
                  key={i}
                  className="h-[7px] w-[13px]"
                  style={{ transform: 'skewX(-24deg)', backgroundColor: c }}
                />
              ))}
            </div>
          )}
        </div>

        {/* 3 Chamfered Payout Cards on open grid */}
        <div className={`grid ${compact ? 'grid-cols-3 gap-2' : 'grid-cols-3 gap-3.5'}`}>
          {/* 01 WIN */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#181A1F]"
              style={{ transform: 'translate(3px, 3px)', clipPath: MG_CLIP(10, 10) }}
            />
            <ArkFrame
              chamfer={{ tr: 10, bl: 10 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              className={`relative z-10 ${compact ? 'h-[108px]' : 'h-[140px]'}`}
            >
              <div className="flex h-full w-full flex-col overflow-hidden">
                <div
                  className={`flex shrink-0 items-center justify-between border-b-[2px] border-[#181A1F] bg-[#0D9488] font-mono-ui font-black text-[#FFFDF8] ${
                    compact ? 'h-[22px] px-1.5 text-[7.5px]' : 'h-[26px] px-3 text-[10px]'
                  }`}
                >
                  <span>01 · WIN</span>
                  {!compact && <span>{isEn ? 'WIN' : '胜出'}</span>}
                </div>
                <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-2' : 'p-3.5'}`}>
                  <div>
                    <div className={`font-black leading-tight text-[#0F766E] ${compact ? 'text-[14px]' : 'text-[20px]'}`}>
                      +95 {isEn ? 'G' : '金币'}
                    </div>
                    <div className={`mt-1 font-extrabold text-[#181A1F] ${compact ? 'text-[9px]' : 'text-[12px]'}`}>
                      {isEn ? '+ Refine 1 card' : '+ 精炼 1 张提示词牌'}
                    </div>
                  </div>
                  {!compact && (
                    <span className="font-mono-ui text-[8.5px] font-extrabold text-[#5C6D82]">
                      TOTAL &gt; ARBITER (≤21)
                    </span>
                  )}
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* 02 EXACT 21 */}
          <div className="relative" style={{ transform: compact ? undefined : 'translateY(-4px)' }}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#181A1F]"
              style={{ transform: 'translate(3.5px, 3.5px)', clipPath: MG_CLIP(10, 10) }}
            />
            <ArkFrame
              chamfer={{ tr: 10, bl: 10 }}
              fill="#FBF4DF"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              className={`relative z-10 ${compact ? 'h-[108px]' : 'h-[140px]'}`}
            >
              <div className="flex h-full w-full flex-col overflow-hidden">
                <div
                  className={`flex shrink-0 items-center justify-between border-b-[2px] border-[#181A1F] bg-[#F0BE00] font-mono-ui font-black text-[#181A1F] ${
                    compact ? 'h-[22px] px-1.5 text-[7.5px]' : 'h-[26px] px-3 text-[10px]'
                  }`}
                >
                  <span>02 · 21</span>
                  {!compact && <span>{isEn ? 'EXACT' : '精准 21 点'}</span>}
                </div>
                <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-2' : 'p-3.5'}`}>
                  <div>
                    <div className={`font-black leading-tight text-[#181A1F] ${compact ? 'text-[14px]' : 'text-[20px]'}`}>
                      +120 {isEn ? 'G' : '金币'}
                    </div>
                    <div className={`mt-1 font-extrabold text-[#B45309] ${compact ? 'text-[9px]' : 'text-[12px]'}`}>
                      {isEn ? '+ 1 Bonus Plugin' : '+ 额外带走 1 件插件'}
                    </div>
                  </div>
                  {!compact && (
                    <div className="flex items-center justify-between">
                      <span className="font-mono-ui text-[8.5px] font-black text-[#92400E]">
                        PERFECT 21 / 21
                      </span>
                      <span
                        aria-hidden="true"
                        className="inline-block h-3 w-3 border-[1.5px] border-[#181A1F] bg-[#F0BE00]"
                        style={{ transform: 'rotate(45deg)' }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* 03 BUST */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#181A1F]"
              style={{ transform: 'translate(3px, 3px)', clipPath: MG_CLIP(10, 10) }}
            />
            <ArkFrame
              chamfer={{ tr: 10, bl: 10 }}
              fill="#FFF5F5"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              className={`relative z-10 ${compact ? 'h-[108px]' : 'h-[140px]'}`}
            >
              <div className="flex h-full w-full flex-col overflow-hidden">
                <div
                  className={`flex shrink-0 items-center justify-between border-b-[2px] border-[#181A1F] bg-[#181A1F] font-mono-ui font-black text-[#FCA5A5] ${
                    compact ? 'h-[22px] px-1.5 text-[7.5px]' : 'h-[26px] px-3 text-[10px]'
                  }`}
                >
                  <span>03 · BUST</span>
                  {!compact && <span className="text-[#FFFDF8]">{isEn ? 'LOSS' : '爆窗/落败'}</span>}
                </div>
                <div
                  className="h-[6px] w-full shrink-0 border-b border-[#181A1F]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(-45deg, #E04832 0px, #E04832 5px, #181A1F 5px, #181A1F 10px)',
                  }}
                />
                <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-2' : 'px-3.5 py-2.5'}`}>
                  <div>
                    <div className={`font-black leading-tight text-[#B91C1C] ${compact ? 'text-[14px]' : 'text-[20px]'}`}>
                      -{mg.wager} {isEn ? 'G' : '金币'}
                    </div>
                    <div className={`mt-1 font-extrabold text-[#7F1D1D] ${compact ? 'text-[9px]' : 'text-[12px]'}`}>
                      {isEn ? '-10 HP penalty' : '并承受 -10 点生命'}
                    </div>
                  </div>
                  {!compact && (
                    <span className="font-mono-ui text-[8.5px] font-extrabold text-[#991B1B]">
                      TOTAL &gt; 21 OR &lt; ARB
                    </span>
                  )}
                </div>
              </div>
            </ArkFrame>
          </div>
        </div>

        {/* Decision Divider */}
        <div className="flex items-center gap-2 pt-1">
          <span
            aria-hidden="true"
            className="inline-block h-0 w-0 shrink-0"
            style={{
              borderTop: `${compact ? 5.5 : 6.5}px solid transparent`,
              borderBottom: `${compact ? 5.5 : 6.5}px solid transparent`,
              borderLeft: `${compact ? 8.5 : 10}px solid #F0BE00`,
            }}
          />
          <span
            className={`whitespace-nowrap font-mono-ui font-black tracking-[0.09em] text-[#181A1F] ${
              compact ? 'text-[10.5px]' : 'text-[13px]'
            }`}
          >
            {isEn ? 'SELECT ACTION // WAGER' : 'SELECT ACTION // 押注决策'}
          </span>
          <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
        </div>

        {/* 2 Architectural Action Plaques */}
        <div className="flex flex-col gap-3">
          {/* 01 ACT */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#181A1F]"
              style={{ transform: 'translate(4px, 4px)', clipPath: MG_CLIP(compact ? 12 : 16, compact ? 12 : 16) }}
            />
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onAction('bj_start')}
              className="touch-safe-button relative z-10 block w-full cursor-pointer text-left transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ArkFrame
                chamfer={{ tr: compact ? 12 : 16, bl: compact ? 12 : 16 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={2}
                strokeOnTop
                className="w-full"
              >
                <div className="flex w-full items-stretch overflow-hidden">
                  <div
                    className={`flex shrink-0 flex-col items-center justify-center border-r-[2px] border-[#181A1F] bg-[#F0BE00] text-[#181A1F] ${
                      compact ? 'w-[42px]' : 'w-[64px]'
                    }`}
                  >
                    <span className={`font-display font-black leading-none ${compact ? 'text-[17px]' : 'text-[24px]'}`}>
                      01
                    </span>
                    <span className={`font-mono-ui font-black ${compact ? 'text-[6.5px]' : 'text-[8.5px]'}`}>
                      ACT
                    </span>
                  </div>
                  <div className={`flex min-w-0 flex-1 flex-col justify-center ${compact ? 'px-3 py-2.5' : 'px-5 py-3.5'}`}>
                    <div className={`font-black text-[#181A1F] ${compact ? 'text-[14px]' : 'text-[18px]'}`}>
                      {canAfford
                        ? isEn
                          ? `Wager ${mg.wager} Gold & Deal`
                          : `押注 ${mg.wager} 金币开局发牌`
                        : isEn
                          ? `Need ${mg.wager} Gold`
                          : `金币不足 (${mg.wager})`}
                    </div>
                    <div className={`mt-0.5 font-semibold text-[#4A4F5A] ${compact ? 'text-[10.5px]' : 'text-[12.5px]'}`}>
                      {isEn
                        ? `Draw 2 packets against the Arbiter (Gold: ${gold})`
                        : `立即抽取 2 个数据包迎战评测仲裁官（当前持有 ${gold} 金币）`}
                    </div>
                  </div>
                  {!compact && (
                    <>
                      <div className="flex w-[220px] shrink-0 flex-col items-end justify-center gap-1.5 border-l-[1.5px] border-[#181A1F] bg-[#FBF4DF] px-4 py-2.5">
                        <span className="inline-flex items-center gap-1.5 border-[1.5px] border-[#181A1F] bg-[#E04832] px-2 py-[3px] text-[10px] font-black text-[#FFFDF8]">
                          <TriDown />-{mg.wager}G {isEn ? 'Risk' : '押注风险'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 border-[1.5px] border-[#181A1F] bg-[#F0BE00] px-2 py-[3px] text-[10px] font-black text-[#181A1F]">
                          <TriUp />{isEn ? 'Up to +120G+Plugin' : '最高 +120G + 插件'}
                        </span>
                      </div>
                      <div className="flex w-[30px] shrink-0 items-center justify-center bg-[#181A1F] text-[17px] font-black text-[#F0BE00]">
                        ▸
                      </div>
                    </>
                  )}
                </div>
              </ArkFrame>
            </button>
          </div>

          {/* 02 EXIT */}
          <button
            type="button"
            onClick={() => onAction('bj_decline')}
            className="touch-safe-button relative block w-full cursor-pointer text-left transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tr: compact ? 12 : 16, bl: compact ? 12 : 16 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              className="w-full"
            >
              <div className="flex w-full items-stretch overflow-hidden">
                <div
                  className={`flex shrink-0 flex-col items-center justify-center border-r-[2px] border-[#181A1F] bg-[#0D9488] text-[#FFFDF8] ${
                    compact ? 'w-[42px]' : 'w-[64px]'
                  }`}
                >
                  <span className={`font-display font-black leading-none ${compact ? 'text-[17px]' : 'text-[24px]'}`}>
                    02
                  </span>
                  <span className={`font-mono-ui font-black ${compact ? 'text-[6.5px]' : 'text-[8.5px]'}`}>
                    EXIT
                  </span>
                </div>
                <div className={`flex min-w-0 flex-1 flex-col justify-center ${compact ? 'px-3 py-2.5' : 'px-5 py-3.5'}`}>
                  <div className={`font-black text-[#181A1F] ${compact ? 'text-[14px]' : 'text-[17.5px]'}`}>
                    {isEn ? 'Decline Wager' : '礼貌婉拒赌局'}
                  </div>
                  <div className={`mt-0.5 font-semibold text-[#4A4F5A] ${compact ? 'text-[10.5px]' : 'text-[12.5px]'}`}>
                    {isEn ? 'Step away cleanly and recover 5 HP' : '稳健离开赌桌，在吧台休整并小幅恢复生命值'}
                  </div>
                </div>
                {!compact && (
                  <div className="flex w-[220px] shrink-0 items-center justify-end gap-1.5 border-l-[1.5px] border-[#181A1F]/16 bg-[#EAF7F5] px-4 py-2.5">
                    <span className="inline-flex items-center gap-1 border-[1.5px] border-[#181A1F] bg-[#0D9488] px-2 py-[3px] text-[10px] font-black text-[#FFFDF8]">
                      <TriUp />+5 {isEn ? 'HP' : '生命'}
                    </span>
                    <span className="inline-flex items-center border-[1.5px] border-[#0D9488] bg-[#EAF7F5] px-2 py-[3px] text-[10px] font-black text-[#0F766E]">
                      SAFE
                    </span>
                  </div>
                )}
              </div>
            </ArkFrame>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-minigame="context_21" className={`flex w-full flex-col ${compact ? 'gap-2.5' : 'gap-3'}`}>
      {!compact && (
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-0 w-0 shrink-0"
            style={{
              borderTop: '6.5px solid transparent',
              borderBottom: '6.5px solid transparent',
              borderLeft: '10px solid #F0BE00',
            }}
          />
          <span className="whitespace-nowrap font-mono-ui text-[13px] font-black tracking-[0.09em] text-[#181A1F]">
            CONTEXT 21 // BLIND ARBITRATION
          </span>
          <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
          <div className="hidden items-center gap-1 sm:flex">
            {['#181A1F', '#F0BE00', '#0D9488'].map((c, i) => (
              <span
                key={i}
                className="h-[7px] w-[13px]"
                style={{ transform: 'skewX(-24deg)', backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Inline Stake & Payout Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`border-[1.5px] border-[#181A1F] bg-[#181A1F] font-mono-ui font-black text-[#F0BE00] ${
            compact ? 'px-1.5 py-[2px] text-[8px]' : 'px-2 py-[3px] text-[10px]'
          }`}
        >
          WAGER · {mg.wager}G
        </span>
        <span
          className={`inline-flex items-center gap-1 border-[1.5px] border-[#181A1F] bg-[#0D9488] font-black text-[#FFFDF8] ${
            compact ? 'px-1.5 py-[2px] text-[8px]' : 'px-2 py-[3px] text-[10px]'
          }`}
        >
          <TriUp />WIN +95G{compact ? '' : isEn ? ' + Refine' : ' + 精炼 1 牌'}
        </span>
        <span
          className={`inline-flex items-center gap-1 border-[1.5px] border-[#181A1F] bg-[#F0BE00] font-black text-[#181A1F] ${
            compact ? 'px-1.5 py-[2px] text-[8px]' : 'px-2 py-[3px] text-[10px]'
          }`}
        >
          <TriUp />21 +120G+{isEn ? 'Plugin' : '插件'}
        </span>
        <span
          className={`inline-flex items-center gap-1 border-[1.5px] border-[#181A1F] bg-[#E04832] font-black text-[#FFFDF8] ${
            compact ? 'px-1.5 py-[2px] text-[8px]' : 'px-2 py-[3px] text-[10px]'
          }`}
        >
          <TriDown />BUST -{mg.wager}G/-10HP
        </span>
      </div>

      {/* Upper Obsidian Blueprint Slab: ARBITER CONTEXT */}
      <ArkFrame
        chamfer={{ tr: compact ? 12 : 16, bl: compact ? 12 : 16 }}
        fill="#181A1F"
        stroke="#181A1F"
        strokeWidth={2}
        strokeOnTop
        className="w-full"
      >
        <div
          className={`flex w-full items-stretch overflow-hidden ${compact ? 'min-h-[94px]' : 'min-h-[116px]'}`}
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,253,248,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,253,248,0.055) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div
            className={`flex shrink-0 flex-col items-center justify-center border-r-[2px] border-[#181A1F] bg-[#E04832] text-[#FFFDF8] ${
              compact ? 'w-[36px] gap-0.5' : 'w-[54px] gap-1'
            }`}
          >
            <span className={`font-mono-ui font-black leading-none ${compact ? 'text-[8.5px]' : 'text-[12.5px]'}`}>
              ARB
            </span>
            <span className={`bg-[#FFFDF8]/65 ${compact ? 'h-[1.2px] w-[12px]' : 'h-[1.5px] w-[18px]'}`} />
            <span className={`font-mono-ui font-extrabold leading-none opacity-90 ${compact ? 'text-[6.5px]' : 'text-[8px]'}`}>
              CPU
            </span>
          </div>
          <div
            className={`flex flex-1 items-center justify-between gap-2 ${
              compact ? 'px-3 py-3' : 'px-5 py-3.5'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              {dVisible.map((v, i) => (
                <DataPacketCard
                  key={i}
                  code={`PKT-${String(i + 1).padStart(2, '0')}`}
                  value={String(v)}
                  variant="arbiter"
                  compact={compact}
                />
              ))}
              {!mg.stood && mg.dealerCards.length > 1 && (
                <DataPacketCard code="SEALED" value="?" variant="sealed" compact={compact} />
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span
                className={`font-mono-ui font-extrabold text-[#FFFDF8]/70 ${
                  compact ? 'text-[7px]' : 'text-[9.5px]'
                }`}
              >
                {compact ? (isEn ? 'ARBITER' : '仲裁官上下文') : isEn ? 'ARBITER CONTEXT' : 'ARBITER // 仲裁官上下文'}
              </span>
              <div
                className="border-[1.5px] border-[#181A1F] bg-[#F0BE00] text-[#181A1F]"
                style={{
                  padding: compact ? '4px 10px' : '5px 14px',
                  clipPath: MG_CLIP(compact ? 5 : 7, compact ? 5 : 7),
                }}
              >
                <span className={`font-mono-ui font-black leading-none ${compact ? 'text-[16px]' : 'text-[22px]'}`}>
                  {dSumText}
                </span>
              </div>
              {!compact && (
                <span className="font-mono-ui text-[8px] font-extrabold text-[#F0BE00]/85">
                  {mg.stood ? 'ARBITRATION REVEALED' : 'HOLE PACKET ENCRYPTED'}
                </span>
              )}
            </div>
          </div>
        </div>
      </ArkFrame>

      {/* Central 21-Segment Context Gauge */}
      <ContextLoadGauge value={pSum} compact={compact} />

      {/* Lower Cream+Teal Slab: YOUR CONTEXT */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#181A1F]"
          style={{
            transform: compact ? 'translate(3px, 3px)' : 'translate(4px, 4px)',
            clipPath: MG_CLIP(compact ? 12 : 16, compact ? 12 : 16),
          }}
        />
        <ArkFrame
          chamfer={{ tr: compact ? 12 : 16, bl: compact ? 12 : 16 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={2}
          strokeOnTop
          className="relative z-10 w-full"
        >
          <div className={`flex w-full items-stretch overflow-hidden ${compact ? 'min-h-[94px]' : 'min-h-[116px]'}`}>
            <div
              className={`flex shrink-0 flex-col items-center justify-center border-r-[2px] border-[#181A1F] bg-[#0D9488] text-[#FFFDF8] ${
                compact ? 'w-[36px] gap-0.5' : 'w-[54px] gap-1'
              }`}
            >
              <span className={`font-mono-ui font-black leading-none ${compact ? 'text-[8.5px]' : 'text-[12.5px]'}`}>
                YOU
              </span>
              <span className={`bg-[#FFFDF8]/65 ${compact ? 'h-[1.2px] w-[12px]' : 'h-[1.5px] w-[18px]'}`} />
              <span className={`font-mono-ui font-extrabold leading-none opacity-90 ${compact ? 'text-[6.5px]' : 'text-[8px]'}`}>
                ACT
              </span>
            </div>
            <div
              className={`flex flex-1 items-center justify-between gap-2 ${
                compact ? 'px-3 py-3' : 'px-5 py-3.5'
              }`}
            >
              <div className={`flex flex-wrap items-center ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
                {mg.playerCards.map((v, i) => (
                  <DataPacketCard
                    key={i}
                    code={`PKT-${String(i + 1).padStart(2, '0')}`}
                    value={String(v)}
                    variant="player"
                    compact={compact}
                  />
                ))}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-0.5">
                <span
                  className={`font-mono-ui font-extrabold text-[#0F766E] ${
                    compact ? 'text-[7px]' : 'text-[9.5px]'
                  }`}
                >
                  {compact ? (isEn ? 'YOUR TOTAL' : '你的点数') : isEn ? 'YOUR CONTEXT' : 'YOUR CONTEXT // 你的上下文'}
                </span>
                <span
                  className={`font-display font-black leading-none ${
                    compact ? 'text-[24px]' : 'text-[32px]'
                  }`}
                  style={{ color: pSum > 21 ? '#E04832' : pSum === 21 ? '#B45309' : '#0F766E' }}
                >
                  {pSum}
                  {!compact && <span className="font-mono-ui text-[14px] text-[#5C6D82]"> / 21</span>}
                </span>
                <span className={`font-mono-ui font-extrabold text-[#5C6D82] ${compact ? 'text-[7px]' : 'text-[8.5px]'}`}>
                  {pSum > 21 ? 'OVERFLOW' : pSum === 21 ? 'EXACT 21!' : `+${21 - pSum} MAX`}
                </span>
              </div>
            </div>
          </div>
        </ArkFrame>
      </div>

      {/* Dual Asymmetric Beveled Command Buttons */}
      {!mg.settled && (
        <div
          className={`grid ${compact ? 'grid-cols-[1.1fr_1fr] gap-2.5 pt-1' : 'grid-cols-[1.15fr_1fr] gap-4 pt-1.5'}`}
        >
          {/* 01 HIT */}
          <div
            className="relative transition-transform duration-150"
            style={{ transform: hitHover && !compact ? 'translate(-2px, -2px)' : undefined }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#F0BE00]"
              style={{
                transform: compact ? 'translate(3px, 3px)' : 'translate(5px, 5px)',
                clipPath: MG_CLIP(compact ? 10 : 12, compact ? 10 : 12),
              }}
            />
            <FocusCornerTriangles active={hitHover && !compact} size={10} />
            <button
              type="button"
              onMouseEnter={() => setHitHover(true)}
              onMouseLeave={() => setHitHover(false)}
              onClick={() => onAction('bj_hit')}
              className={`touch-safe-button relative z-10 block w-full cursor-pointer text-left active:scale-[0.99] ${
                compact ? 'h-[54px]' : 'h-[62px]'
              }`}
            >
              <ArkFrame
                chamfer={{ tr: compact ? 10 : 12, bl: compact ? 10 : 12 }}
                fill="#181A1F"
                stroke="#181A1F"
                strokeWidth={2}
                strokeOnTop
                className="h-full w-full"
              >
                <div className="flex h-full w-full items-stretch overflow-hidden">
                  <div
                    className={`flex shrink-0 flex-col items-center justify-center border-r-[2px] border-[#181A1F] bg-[#F0BE00] text-[#181A1F] ${
                      compact ? 'w-[34px]' : 'w-[52px]'
                    }`}
                  >
                    <span className={`font-mono-ui font-black leading-none ${compact ? 'text-[13px]' : 'text-[17px]'}`}>
                      01
                    </span>
                    <span className={`mt-0.5 font-mono-ui font-black ${compact ? 'text-[6.5px]' : 'text-[7.5px]'}`}>
                      HIT
                    </span>
                  </div>
                  <div className={`flex flex-1 flex-col justify-center ${compact ? 'px-2.5' : 'px-4'}`}>
                    <span className={`font-black leading-tight text-[#FFFDF8] ${compact ? 'text-[13px]' : 'text-[17px]'}`}>
                      {isEn ? 'Hit (+Packet)' : '继续抽数'}
                    </span>
                    <span className={`mt-0.5 font-mono-ui font-extrabold text-[#F0BE00] ${compact ? 'text-[7px]' : 'text-[8.5px]'}`}>
                      +1~9 {compact ? 'PKT' : 'TOKEN PACKET'}
                    </span>
                  </div>
                  {!compact && (
                    <div className="flex w-[32px] shrink-0 items-center justify-center text-[18px] font-black text-[#F0BE00]">
                      ▸
                    </div>
                  )}
                </div>
              </ArkFrame>
            </button>
          </div>

          {/* 02 HOLD */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#181A1F]"
              style={{
                transform: compact ? 'translate(3px, 3px)' : 'translate(3px, 3px)',
                clipPath: MG_CLIP(compact ? 10 : 12, compact ? 10 : 12),
              }}
            />
            <button
              type="button"
              onClick={() => onAction('bj_stand')}
              className={`touch-safe-button relative z-10 block w-full cursor-pointer text-left transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:scale-[0.99] ${
                compact ? 'h-[54px]' : 'h-[62px]'
              }`}
            >
              <ArkFrame
                chamfer={{ tr: compact ? 10 : 12, bl: compact ? 10 : 12 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={2}
                strokeOnTop
                className="h-full w-full"
              >
                <div className="flex h-full w-full items-stretch overflow-hidden">
                  <div
                    className={`flex shrink-0 flex-col items-center justify-center border-r-[2px] border-[#181A1F] bg-[#0D9488] text-[#FFFDF8] ${
                      compact ? 'w-[34px]' : 'w-[52px]'
                    }`}
                  >
                    <span className={`font-mono-ui font-black leading-none ${compact ? 'text-[13px]' : 'text-[17px]'}`}>
                      02
                    </span>
                    <span className={`mt-0.5 font-mono-ui font-black ${compact ? 'text-[6.5px]' : 'text-[7.5px]'}`}>
                      HOLD
                    </span>
                  </div>
                  <div className={`flex flex-1 flex-col justify-center ${compact ? 'px-2.5' : 'px-4'}`}>
                    <span className={`font-black leading-tight text-[#181A1F] ${compact ? 'text-[13px]' : 'text-[17px]'}`}>
                      {isEn ? 'Stand (Lock)' : '停牌比点'}
                    </span>
                    <span className={`mt-0.5 font-mono-ui font-extrabold text-[#5C6D82] ${compact ? 'text-[7px]' : 'text-[8.5px]'}`}>
                      {compact ? 'LOCK IN' : 'LOCK & ARBITRATE'}
                    </span>
                  </div>
                  {!compact && (
                    <div className="flex w-[32px] shrink-0 items-center justify-center text-[18px] font-black text-[#181A1F]">
                      ▸
                    </div>
                  )}
                </div>
              </ArkFrame>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function EventChoiceArt({
  eventId,
  choice,
  size,
  accent,
}: {
  eventId: string;
  choice: EventChoice;
  size: number;
  accent: string;
}) {
  const src = getEventChoiceArtSrc(eventId, choice);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  const cut = size <= 46 ? 6 : 8;
  return (
    <span
      data-event-choice-icon
      data-event-choice-icon-src={failed ? '/assets/checkpoint/cp_protocol.webp' : src}
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden border-2 border-[#181A1F] bg-[#EDE7D9]"
      style={{
        width: size,
        height: size,
        clipPath: `polygon(${cut}px 0, 100% 0, 100% calc(100% - ${cut}px), calc(100% - ${cut}px) 100%, 0 100%, 0 ${cut}px)`,
      }}
    >
      <img
        src={assetUrl(failed ? '/assets/checkpoint/cp_protocol.webp' : src)}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-3 w-3"
        style={{ backgroundColor: accent, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
    </span>
  );
}

function EventChoicePlaque({
  eventId,
  choice,
  index,
  cantAfford,
  lockReason,
  onChoose,
  onInspectMobile,
  compact = false,
}: {
  eventId: string;
  choice: EventChoice;
  index: number;
  cantAfford: boolean;
  lockReason?: string;
  onChoose: (choiceId: string) => void;
  onInspectMobile?: (choice: EventChoice) => void;
  compact?: boolean;
}) {
  const { ui } = useI18n();
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [tipPos, setTipPos] = useState<{
    left: number;
    top: number;
    side: 'left' | 'right';
  } | null>(null);
  const {
    isEn,
    eventRelic,
    primaryCard,
    keywords,
    derivativeCardIds,
    hasTooltip,
    renderDetailText,
  } = useEventChoiceInspection(choice);

  const spine = SPINE_PALETTE[index % SPINE_PALETTE.length];
  const hasTallStack = Boolean(primaryCard && derivativeCardIds.length > 0 && keywords.length >= 2);
  const compactViewport =
    typeof window !== 'undefined' &&
    (hasTallStack || (Boolean(primaryCard && derivativeCardIds.length > 0) && window.innerHeight < 860));
  const primaryScale = compactViewport ? 0.6 : 0.68;
  const derivScale = compactViewport ? 0.48 : 0.54;

  const openTip = () => {
    if (!cantAfford) setHovered(true);
    if (!isFinePointer() || compact) return;
    const el = btnRef.current;
    if (!el || !hasTooltip) return;
    const rect = el.getBoundingClientRect();
    const tipW = 248;
    const primaryH = primaryCard ? Math.round(356 * primaryScale) + 56 : 0;
    const kwH = keywords.length * 86;
    const derivH = derivativeCardIds.length > 0 ? Math.round(356 * derivScale) + 56 : 0;
    const estH = primaryH + kwH + derivH + 36;

    const leftSpace = rect.left;
    const rightSpace = window.innerWidth - rect.right;
    const side: 'left' | 'right' =
      leftSpace >= tipW + 24 ? 'left' : rightSpace >= tipW + 24 ? 'right' : 'left';
    const left =
      side === 'left'
        ? Math.max(14, rect.left - tipW - 16)
        : Math.min(window.innerWidth - tipW - 14, rect.right + 16);
    const idealTop = rect.top - 24;
    const top = Math.max(68, Math.min(idealTop, window.innerHeight - estH - 22));
    setTipPos({ left, top, side });
  };

  const closeTip = () => {
    setHovered(false);
    setTipPos(null);
  };

  useEffect(() => () => setTipPos(null), []);

  const hasNegative = Boolean(
    (choice.hpDelta && choice.hpDelta < 0) ||
      (choice.maxHpDelta && choice.maxHpDelta < 0) ||
      (choice.goldDelta && choice.goldDelta < 0) ||
      choice.gotoPhase === 'elite_battle' ||
      choice.loseHalfGold ||
      choice.removeRandomNonStarterRelic ||
      choice.removeRandomRareOrEpicCard
  );
  const chipCount = [
    choice.goldDelta,
    choice.hpDelta,
    choice.maxHpDelta,
    choice.addRelicId,
    choice.addRandomRelic,
    choice.addRandomRareRelic,
    choice.addCardId,
    choice.addRandomMythicCard,
    choice.addRandomRareOrEpicCard,
    choice.upgradeRandomCard,
    choice.upgradeRandomCardsCount,
    choice.upgradeAllBasics,
    choice.duplicateRandomNonStarterCard,
    choice.transformRandomBasicCard,
    choice.transformCards,
    choice.removeRandomRareOrEpicCard,
    choice.removeRandomBasicCard,
    choice.removeRandomVirusRelic,
    choice.removeRandomNonStarterRelic,
    choice.purgeAllStatusCards,
    choice.chancePercent !== undefined,
    choice.addQuest,
    choice.unlockEventIds?.length,
    choice.gotoPhase,
    choice.loseHalfGold,
  ].filter(Boolean).length;

  if (compact) {
    return (
      <div className="relative w-full">
        {hovered && !cantAfford && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#181A1F]"
            style={{
              transform: 'translate(4px, 4px)',
              clipPath:
                'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))',
            }}
          />
        )}
        <button
          ref={btnRef}
          type="button"
          disabled={cantAfford}
          data-event-choice={choice.id}
          onClick={() => {
            closeTip();
            if (!cantAfford) onChoose(choice.id);
          }}
          className="touch-safe-button relative z-10 block w-full cursor-pointer text-left transition-transform duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ArkFrame
            chamfer={{ tl: 0, tr: 12, br: 0, bl: 12 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
            strokeOnTop
            className="w-full"
          >
            <div className="flex w-full items-stretch overflow-hidden">
              <div
                className="flex w-[40px] shrink-0 flex-col items-center justify-center gap-0.5 border-r-[2px] border-[#181A1F]"
                style={{ backgroundColor: spine.bg, color: spine.fg }}
              >
                <span className="font-display text-[17px] font-black leading-none">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-mono-ui text-[6.5px] font-black tracking-[0.08em]">
                  {spine.code}
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start gap-2.5 px-3 pb-2 pt-2.5">
                  <EventChoiceArt
                    eventId={eventId}
                    choice={choice}
                    size={44}
                    accent={hasNegative ? '#E04832' : spine.bg}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[14.5px] font-black leading-tight text-[#181A1F]">
                        {choice.label}
                      </span>
                      {hasTooltip && onInspectMobile && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectMobile(choice);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              e.preventDefault();
                              onInspectMobile(choice);
                            }
                          }}
                          className="touch-safe-button inline-flex shrink-0 items-center gap-0.5 border border-[#181A1F]/40 bg-[#FAF6EC] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#181A1F]"
                        >
                          <Eye size={10} />
                          <span>{isEn ? 'INFO' : '详情'}</span>
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold leading-[1.35] text-[#4A4F5A]">
                      {cantAfford ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#B91C1C]">
                          <Lock size={11} />
                          {lockReason ?? ui.event.insufficientGold}
                        </span>
                      ) : (
                        renderDetailText(choice.detail)
                      )}
                    </div>
                  </div>
                </div>

                {hasChoicePills(choice) && (
                  <div
                    className="flex flex-wrap items-center gap-1.5 border-t-[1.5px] border-[#181A1F]/14 px-3 py-1.5"
                    style={{ backgroundColor: spine.footerBg }}
                  >
                    <ChoiceDeltaChips choice={choice} compact />
                    {!hasNegative && (
                      <span className="font-mono-ui text-[8.5px] font-extrabold text-[#5C6D82]">
                        {isEn ? 'ZERO COST' : 'SAFE'}
                      </span>
                    )}
                    <span className="ml-auto font-display text-[12px] font-black text-[#181A1F]">
                      ▸
                    </span>
                  </div>
                )}
              </div>
            </div>
          </ArkFrame>
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        className={`relative w-full transition-transform duration-150 ${
          hovered && !cantAfford ? '-translate-x-0.5 -translate-y-0.5' : ''
        }`}
      >
        {hovered && !cantAfford && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#181A1F]"
            style={{
              transform: 'translate(3px, 3px)',
              clipPath:
                'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
            }}
          />
        )}
        <FocusCornerTriangles active={hovered && !cantAfford} size={12} />
        <button
          ref={btnRef}
          type="button"
          disabled={cantAfford}
          onClick={() => {
            closeTip();
            if (!cantAfford) onChoose(choice.id);
          }}
          onMouseEnter={openTip}
          onMouseLeave={closeTip}
          onFocus={openTip}
          onBlur={closeTip}
          data-event-choice={choice.id}
          className="group relative z-10 w-full cursor-pointer text-left disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ArkFrame
            chamfer={{ tl: 0, tr: 16, br: 0, bl: 16 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
            strokeOnTop
            className="w-full"
          >
            <div className="flex w-full items-stretch overflow-hidden">
              {/* Full-height left color index spine */}
              <div
                className="flex w-[64px] shrink-0 flex-col items-center justify-center gap-1 border-r-[2px] border-[#181A1F]"
                style={{ backgroundColor: spine.bg, color: spine.fg }}
              >
                <span className="font-display text-[24px] font-black leading-none">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-mono-ui text-[8.5px] font-black tracking-[0.14em]">
                  {spine.code}
                </span>
              </div>

              {/* Option art + title + concise description */}
              <div className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4">
                <EventChoiceArt
                  eventId={eventId}
                  choice={choice}
                  size={62}
                  accent={hasNegative ? '#E04832' : spine.bg}
                />
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[18px] font-black tracking-[0.02em] text-[#181A1F] transition-colors group-hover:text-[#BE123C]">
                      {choice.label}
                    </span>
                    {choice.badgeTag && !cantAfford && (
                      <span className="shrink-0 whitespace-nowrap border border-[#181A1F] bg-[#181A1F] px-1.5 py-[1.5px] font-mono-ui text-[8.5px] font-black tracking-[0.08em] text-[#F0BE00]">
                        {choice.badgeTag}
                      </span>
                    )}
                  </div>
                  <div className="text-[12.5px] font-semibold leading-[1.45] text-[#4A4F5A]">
                    {cantAfford ? (
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#B91C1C]">
                        <Lock size={12} />
                        {lockReason ?? ui.event.insufficientGold}
                      </span>
                    ) : (
                      renderDetailText(choice.detail)
                    )}
                  </div>
                </div>
              </div>

              {/* Right geometric Delta column */}
              {hasChoicePills(choice) && (
                <div
                  className="relative flex w-[256px] shrink-0 flex-col justify-center gap-1.5 border-l-[1.5px] px-4 py-3 pr-7"
                  style={{
                    backgroundColor: spine.footerBg,
                    borderLeftColor: hovered ? '#181A1F' : 'rgba(24,26,31,0.14)',
                  }}
                >
                  <ChoiceDeltaChips choice={choice} stackRight={chipCount <= 2} />
                  {!hasNegative && (
                    <span className="self-end font-mono-ui text-[9px] font-extrabold text-[#5C6D82]">
                      {isEn ? 'ZERO COST' : 'ZERO COST'}
                    </span>
                  )}
                  {hovered && !cantAfford && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[14px] font-black text-[#181A1F]"
                    >
                      ▸
                    </span>
                  )}
                </div>
              )}
            </div>
          </ArkFrame>
        </button>
      </div>

      {/* Desktop Hover Tooltip Stack */}
      {tipPos &&
        hasTooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-event-choice-tooltip={choice.id}
            className="pointer-events-none fixed z-[150] flex max-h-[calc(100dvh-16px)] w-[248px] flex-col gap-2.5"
            style={{ left: tipPos.left, top: tipPos.top }}
          >
            {eventRelic && (
              <div
                className="relative overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]"
                style={{ filter: 'drop-shadow(0 14px 28px rgba(24,26,31,0.28))' }}
              >
                <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-2">
                  <span className="truncate text-[12.5px] font-bold text-[#FFFDF8]">
                    {eventRelic.name}
                  </span>
                  <span
                    className="shrink-0 px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black"
                    style={{
                      backgroundColor: RELIC_RARITY_COLOR[eventRelic.rarity].bg,
                      color: RELIC_RARITY_COLOR[eventRelic.rarity].text,
                    }}
                  >
                    {ui.event.pluginPreviewTitle}
                  </span>
                </div>
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#7C3AED]/40 bg-[#FAF6EC]">
                    <RelicVectorGlyph relicId={eventRelic.id} size={24} />
                  </div>
                  <p className="m-0 text-[11.5px] leading-[1.48] text-[#2B2F38]">
                    {eventRelic.description}
                  </p>
                </div>
              </div>
            )}

            {primaryCard && (
              <div
                className="relative flex flex-col items-center gap-2 border-[1.6px] border-[#181A1F] bg-[#FAF6EC]/98 p-2.5"
                style={{ filter: 'drop-shadow(0 14px 28px rgba(24,26,31,0.28))' }}
              >
                <span
                  className="absolute top-6 h-[2px] w-3.5 bg-[#181A1F]"
                  style={tipPos.side === 'left' ? { right: '-14px' } : { left: '-14px' }}
                />
                <div className="flex w-full items-center justify-between border-b border-[#181A1F]/16 pb-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-black tracking-[0.08em] text-[#181A1F]">
                    <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                    {ui.event.cardPreviewTitle}
                  </span>
                  <span className="font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#5B606B]">
                    {ui.event.cardPreviewSub}
                  </span>
                </div>
                <CardView
                  defId={primaryCard.defId}
                  scale={primaryScale}
                  playable={false}
                  showKeywords={false}
                />
              </div>
            )}

            {keywords.length > 0 && (
              <div
                className="flex w-full flex-col gap-2"
                style={{ filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.24))' }}
              >
                {keywords.map((kw, idx) => (
                  <div key={kw.id} className="relative overflow-visible">
                    {idx === 0 && !primaryCard && (
                      <span
                        className="absolute top-3.5 h-[2px] w-3.5 bg-[#181A1F]"
                        style={tipPos.side === 'left' ? { right: '-14px' } : { left: '-14px' }}
                      />
                    )}
                    <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
                      <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3.5 py-1.5">
                        <span className="flex items-center gap-2 text-[12.5px] font-bold tracking-[0.06em] text-[#FFFDF8]">
                          <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                          {kw.term}
                        </span>
                        <span className="font-mono-ui text-[9px] font-semibold tracking-[0.14em] text-[#FFFDF8]/60">
                          {kw.en}
                        </span>
                      </div>
                      <p className="bg-[#FFFDF8] px-3.5 py-2 text-[11.5px] font-medium leading-[1.48] text-[#181A1F]">
                        {kw.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {derivativeCardIds.length > 0 && (
              <div
                className="flex flex-col items-center gap-2 border-[1.6px] border-[#181A1F] bg-[#FAF6EC]/98 p-2.5"
                style={{ filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.24))' }}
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
                <div className="flex flex-col items-center gap-2">
                  {derivativeCardIds.slice(0, 1).map((refId) => (
                    <CardView
                      key={refId}
                      defId={refId}
                      scale={derivScale}
                      playable={false}
                      showKeywords={false}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

function MobileEventInspectModal({
  choice,
  cantAfford,
  onClose,
  onChoose,
}: {
  choice: EventChoice;
  cantAfford: boolean;
  onClose: () => void;
  onChoose: (choiceId: string) => void;
}) {
  const { ui } = useI18n();
  const { isEn, eventRelic, primaryCard, keywords, renderDetailText } =
    useEventChoiceInspection(choice);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#181A1F]/58 p-3.5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-[350px] flex-col gap-2.5 overflow-y-auto border-2 border-[#181A1F] bg-[#FAF6EC] p-3.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b-[1.5px] border-[#181A1F]/16 pb-2">
          <h3 className="m-0 text-[17px] font-black text-[#181A1F]">{choice.label}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.common.close}
            className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FFFDF8] text-[#181A1F]"
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        <p className="m-0 border-l-[3px] border-[#0D9488] bg-[#FFFDF8] px-3 py-2 text-[12px] font-semibold leading-[1.45] text-[#2B2F38]">
          {renderDetailText(choice.detail)}
        </p>

        {eventRelic && (
          <div className="overflow-hidden border-[1.5px] border-[#181A1F] bg-[#FFFDF8]">
            <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
              <span className="text-[12px] font-bold text-[#FFFDF8]">{eventRelic.name}</span>
              <span
                className="px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black"
                style={{
                  backgroundColor: RELIC_RARITY_COLOR[eventRelic.rarity].bg,
                  color: RELIC_RARITY_COLOR[eventRelic.rarity].text,
                }}
              >
                {ui.event.pluginPreviewTitle}
              </span>
            </div>
            <div className="flex items-center gap-2.5 px-3 py-2">
              <RelicVectorGlyph relicId={eventRelic.id} size={24} />
              <p className="m-0 text-[11px] leading-[1.45] text-[#2B2F38]">
                {eventRelic.description}
              </p>
            </div>
          </div>
        )}

        {primaryCard && (
          <div className="flex justify-center border border-[#181A1F] bg-[#FFFDF8] p-2">
            <CardView
              defId={primaryCard.defId}
              scale={0.76}
              playable={false}
              showKeywords={false}
              nativeTitle={false}
            />
          </div>
        )}

        {keywords.slice(0, 3).map((kw) => (
          <div key={kw.id} className="overflow-hidden border border-[#181A1F] bg-[#FFFDF8]">
            <div className="flex items-center justify-between bg-[#181A1F] px-2.5 py-1">
              <span className="text-[11px] font-bold text-[#FFFDF8]">{kw.term}</span>
              <span className="font-mono-ui text-[8px] text-[#FFFDF8]/65">{kw.en}</span>
            </div>
            <p className="m-0 px-2.5 py-1.5 text-[10.5px] leading-[1.4] text-[#2B2F38]">
              {kw.description}
            </p>
          </div>
        ))}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={cantAfford}
            onClick={() => {
              onClose();
              if (!cantAfford) onChoose(choice.id);
            }}
            className="touch-safe-button h-10 flex-1 cursor-pointer bg-[#181A1F] text-xs font-black tracking-[0.06em] text-[#F0BE00] disabled:opacity-45"
          >
            ▸ {isEn ? 'CONFIRM' : '执行此决策'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="touch-safe-button h-10 shrink-0 cursor-pointer border border-[#181A1F]/40 bg-[#FFFDF8] px-3 text-xs font-bold text-[#181A1F]"
          >
            {ui.common.close}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function CompactEventResolved({
  ev,
  accent,
  resolvedOutcome,
  resolvedChoice,
  onLeave,
}: {
  ev: EventDef;
  accent: string;
  resolvedOutcome: string;
  resolvedChoice?: EventChoice;
  onLeave: () => void;
}) {
  const { ui } = useI18n();

  return (
    <div className="flex min-h-0 w-full flex-1 items-center justify-center py-2">
      <ArkFrame
        chamfer={{ tl: 0, tr: 16, br: 0, bl: 16 }}
        fill="#FFFDF8"
        stroke="#181A1F"
        strokeWidth={2}
        className="w-full max-w-[380px]"
      >
        <div className="flex w-full flex-col gap-3 p-4">
          <div
            className="font-mono-ui text-[9.5px] font-black tracking-[0.14em]"
            style={{ color: accent }}
          >
            /// {ev.subtitle}
          </div>
          <h1 className="m-0 text-[19px] font-black leading-tight text-[#181A1F]">
            {ev.title}
          </h1>
          <div className="inline-flex w-fit items-center gap-1.5 border-[1.5px] border-[#0D9488] bg-[#EAF7F5] px-2.5 py-1 text-[10.5px] font-black text-[#0F766E]">
            <CheckCircle2 size={13} className="shrink-0" />
            <span>{ui.event.resolvedNotice}</span>
          </div>
          <div className="border-l-[3.5px] border-[#F0BE00] bg-[#FAF6EC] px-3 py-2.5 text-[12.5px] font-semibold leading-[1.55] text-[#2B2F38]">
            <p className="m-0">{resolvedOutcome}</p>
          </div>
          {resolvedChoice && hasChoicePills(resolvedChoice) && (
            <div className="w-full border border-[#181A1F]/16 bg-[#FAF6EC] px-2.5 py-2">
              <ChoiceDeltaChips choice={resolvedChoice} compact />
            </div>
          )}
          <div data-primary-cta className="flex w-full justify-center pt-1">
            <OrnatePlaqueButton
              variant="primary"
              onClick={onLeave}
              className="h-[46px] px-8"
              icon={<ArrowRight size={16} />}
            >
              {ui.common.returnToRoute}
            </OrnatePlaqueButton>
          </div>
        </div>
      </ArkFrame>
    </div>
  );
}

/**
 * Random Event screen (v2 Minimalist Geometric Swiss-Editorial Open-Grid Layout)
 */
export function EventScreen({
  run,
  onChoose,
  onLeave,
}: {
  run: RunState;
  onChoose: (choiceId: string) => void;
  onLeave: () => void;
}) {
  const { locale, ui, tEvent } = useI18n();
  const { isCompact } = useViewportSize();
  const [inspectChoice, setInspectChoice] = useState<EventChoice | null>(null);
  const isEn = locale === 'en';
  if (!run.activeEvent) return null;
  const ev = tEvent(run.activeEvent.defId);
  const accent = ev.accentColor ?? '#0D9488';
  const sceneBg = ev.backdrop ?? '/assets/bg/room_hub_corridor.webp';
  const activeStage = run.activeEvent.stageId ? ev.stages?.[run.activeEvent.stageId] : undefined;
  const activeBody = activeStage?.body ?? ev.body;
  const activeChoices = activeStage?.choices ?? ev.choices;
  const lastStepNote =
    !run.activeEvent.resolvedText && run.activeEvent.historyLog?.length
      ? run.activeEvent.historyLog[run.activeEvent.historyLog.length - 1]
      : null;
  const resolvedOutcome = run.activeEvent.resolvedText;
  const mg = run.activeEvent.miniGameState;
  const hasInspectableChoices = activeChoices.some((ch) => Boolean(ch.addCardId || ch.addRelicId));

  if (isCompact) {
    return (
      <div
        data-screen="event"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />

        <RunTopBar run={run} title={ui.event.topTitle} enTitle="RANDOM EVENT" accentColor={accent} />

        <main className="relative z-20 flex min-h-0 w-full flex-1 flex-col overflow-y-auto overscroll-contain px-3.5 py-3">
          {resolvedOutcome ? (
            <CompactEventResolved
              ev={ev}
              accent={accent}
              resolvedOutcome={resolvedOutcome}
              resolvedChoice={
                run.activeEvent.resolvedChoiceId
                  ? ev.choices.find((c) => c.id === run.activeEvent!.resolvedChoiceId)
                  : undefined
              }
              onLeave={onLeave}
            />
          ) : (
            <div className="my-auto flex w-full flex-col gap-3">
              {/* Crisp wide chamfered Event Scene Banner */}
              <div
                data-intro-block
                className="relative shrink-0 overflow-hidden border-[2px] border-[#181A1F] bg-[#181A1F]"
                style={{
                  height: 162,
                  clipPath:
                    'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
                }}
              >
                <div className="flex h-full w-full flex-col">
                  <div className="relative min-h-0 flex-1 overflow-hidden">
                    <img
                      data-screen-bg="true"
                      src={assetUrl(sceneBg)}
                      alt={ev.title}
                      draggable={false}
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                    <span
                      className="absolute left-0 top-0 border-b-2 border-r-2 border-[#F0BE00] bg-[#181A1F] pl-2.5 pr-3.5 py-1 font-mono-ui text-[9px] font-black tracking-[0.12em] text-[#F0BE00]"
                      style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
                    >
                      EVENT // {ev.code ?? '01'}
                    </span>
                  </div>
                  <div
                    className="flex shrink-0 items-baseline justify-between gap-2 bg-[#181A1F] px-3.5 py-2 text-[#FFFDF8]"
                    style={{ borderTop: `3px solid ${accent}` }}
                  >
                    <h1 className="m-0 min-w-0 truncate text-[18px] font-black tracking-[0.03em]">{ev.title}</h1>
                    {ev.chainOnly ? (
                      <span className="shrink-0 border border-[#FFFDF8]/30 bg-[#7C3AED] px-1.5 py-[1.5px] font-mono-ui text-[8px] font-black text-[#FFFDF8]">
                        {isEn ? `CH.${ev.chainChapter ?? 2}/3` : `链 ${ev.chainChapter ?? 2}/3`}
                      </span>
                    ) : (
                      <span className="shrink-0 font-mono-ui text-[8.5px] font-bold text-[#F0BE00]">
                        {ev.subtitle.replace(/^EVENT\s*\/\/\s*/i, '')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean narrative briefing directly on open #F5EFE0 grid */}
              <p
                data-intro-body
                className="m-0 shrink-0 border-l-[3.5px] pl-3 text-[12.5px] font-semibold leading-[1.54] text-[#2B2F38]"
                style={{ borderLeftColor: accent }}
              >
                {activeBody}
              </p>

              {lastStepNote && (
                <ArkFrame
                  chamfer={{ tr: 7, bl: 7 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={1.8}
                  strokeOnTop
                  className="w-full shrink-0"
                >
                  <div className="flex w-full items-stretch overflow-hidden">
                    <span className="flex shrink-0 items-center bg-[#181A1F] px-2.5 font-mono-ui text-[8.5px] font-black tracking-[0.1em] text-[#F0BE00]">
                      LOG //
                    </span>
                    <span className="flex min-w-0 flex-1 items-center px-2.5 py-2 text-[11px] font-bold leading-snug text-[#181A1F]">
                      {lastStepNote}
                    </span>
                  </div>
                </ArkFrame>
              )}

              {mg?.kind === 'token_match' ? (
                <TokenMatchBoard mg={mg} onAction={onChoose} compact />
              ) : mg?.kind === 'context_21' ? (
                <Context21Table mg={mg} gold={run.gold} onAction={onChoose} compact />
              ) : (
                <>
                  {/* Section Divider */}
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-0 w-0 shrink-0"
                      style={{
                        borderTop: '5.5px solid transparent',
                        borderBottom: '5.5px solid transparent',
                        borderLeft: '8.5px solid #F0BE00',
                      }}
                    />
                    <span className="font-mono-ui text-[11px] font-black tracking-[0.08em] text-[#181A1F]">
                      {isEn ? 'SELECT ACTION' : 'SELECT ACTION // 轻点决策'}
                    </span>
                    <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
                  </div>

                  {/* Spacious 2-Row Decision Cards */}
                  <div className="flex w-full shrink-0 flex-col gap-3 pb-1">
                    {activeChoices.map((ch, idx) => {
                      const cond = checkEventChoiceCondition(run, ch);
                      return (
                        <EventChoicePlaque
                          key={ch.id}
                          eventId={ev.id}
                          choice={ch}
                          index={idx}
                          cantAfford={!cond.allowed}
                          lockReason={isEn ? cond.reasonEn : cond.reasonZh}
                          onChoose={onChoose}
                          onInspectMobile={setInspectChoice}
                          compact
                        />
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </main>

        {inspectChoice && (
          <MobileEventInspectModal
            choice={inspectChoice}
            cantAfford={Boolean(
              inspectChoice.goldDelta &&
                inspectChoice.goldDelta < 0 &&
                run.gold < Math.abs(inspectChoice.goldDelta)
            )}
            onClose={() => setInspectChoice(null)}
            onChoose={onChoose}
          />
        )}
      </div>
    );
  }

  return (
    <div
      data-screen="event"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
    >
      <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />

      <RunTopBar run={run} title={ui.event.topTitle} enTitle="RANDOM EVENT" accentColor={accent} />

      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-4 py-3 md:px-8">
        <FitStage enabled minWidth={1160} maxWidth={1300} className="h-full min-h-0 w-full">
        <div className="grid w-full grid-cols-12 items-center gap-10 px-2 py-2">
          {/* LEFT ~40%: Crisp Chamfered Event Scene Poster */}
          <div className="ark-enter-left relative col-span-5 h-[600px]">
            <ArkFrame
              chamfer={{ tl: 0, tr: 22, br: 0, bl: 22 }}
              fill="#181A1F"
              stroke="#181A1F"
              strokeWidth={2}
              shadow="drop-shadow(0 16px 32px rgba(24,26,31,0.16))"
              className="absolute inset-0 h-full w-full"
            >
              <div
                className="flex h-full w-full flex-col overflow-hidden"
                style={{
                  clipPath:
                    'polygon(0 0, calc(100% - 21px) 0, 100% 21px, 100% 100%, 21px 100%, 0 calc(100% - 21px))',
                }}
              >
                <div className="relative min-h-0 flex-1 overflow-hidden bg-[#EDE7D9]">
                  <img
                    src={assetUrl(sceneBg)}
                    alt={ev.title}
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    className="pointer-events-none absolute left-0 top-0 z-10 flex h-[28px] items-center border-b-2 border-r-2 border-[#F0BE00] bg-[#181A1F] pl-4 pr-5 font-mono-ui text-[10.5px] font-black tracking-[0.14em] text-[#F0BE00]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
                  >
                    EVENT // {ev.code ?? '01'}
                  </div>
                </div>
                <div
                  className="flex shrink-0 items-center justify-between gap-3 bg-[#181A1F] px-5 py-4 text-[#FFFDF8]"
                  style={{ borderTop: `3px solid ${accent}` }}
                >
                  <div className="min-w-0">
                    <div className="font-mono-ui text-[9px] font-extrabold tracking-[0.16em] text-[#F0BE00]">
                      {ev.subtitle}
                    </div>
                    <div className="mt-0.5 truncate text-[21px] font-black tracking-[0.04em]">
                      {ev.title}
                    </div>
                  </div>
                  <span
                    className="shrink-0 px-2 py-1 font-mono-ui text-[10px] font-black text-[#FFFDF8]"
                    style={{ backgroundColor: accent }}
                  >
                    {ev.code ?? 'EV'}
                  </span>
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* RIGHT ~60%: OPEN HAIRLINE GRID (NO giant enclosing white modal box!) */}
          <div className="ark-enter-right ark-delay-1 col-span-7 flex flex-col justify-center gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="font-mono-ui text-[11px] font-extrabold tracking-[0.16em]"
                  style={{ color: accent }}
                >
                  /// {ev.subtitle}
                </div>
                {ev.chainOnly && (
                  <span className="border-[1.5px] border-[#181A1F] bg-[#7C3AED] px-2 py-[1.5px] font-mono-ui text-[9.5px] font-black text-[#FFFDF8]">
                    {isEn
                      ? `CHAIN · CH.${ev.chainChapter ?? 2}/3`
                      : `事件链 · 第 ${ev.chainChapter ?? 2}/3 幕`}
                  </span>
                )}
              </div>
              <h1 className="mt-1.5 text-[38px] font-black leading-[1.08] tracking-[0.04em] text-[#181A1F]">
                {ev.title}
              </h1>
              {/* Signature 3-segment Swiss rule */}
              <div className="mt-3 flex items-center gap-1.5">
                <span className="h-[6px] w-16 bg-[#F0BE00]" />
                <span className="h-[6px] w-6 bg-[#181A1F]" />
                <span className="h-[6px] w-2 bg-[#E04832]" />
              </div>
            </div>

            <p
              className="m-0 max-w-[660px] border-l-[4px] py-1 pl-4 text-[15px] font-semibold leading-[1.72] text-[#2B2F38]"
              style={{ borderLeftColor: accent }}
            >
              {resolvedOutcome ?? activeBody}
            </p>

            {lastStepNote && (
              <ArkFrame
                chamfer={{ tr: 8, bl: 8 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={1.8}
                strokeOnTop
                className="w-full max-w-[660px]"
              >
                <div className="flex w-full items-stretch overflow-hidden">
                  <span className="flex shrink-0 items-center bg-[#181A1F] px-3.5 font-mono-ui text-[9.5px] font-black tracking-[0.1em] text-[#F0BE00]">
                    LOG //
                  </span>
                  <span className="flex min-w-0 flex-1 items-center px-3.5 py-2 text-[12px] font-bold leading-snug text-[#181A1F]">
                    {lastStepNote}
                  </span>
                </div>
              </ArkFrame>
            )}

            {!resolvedOutcome ? (
              mg?.kind === 'token_match' ? (
                <TokenMatchBoard mg={mg} onAction={onChoose} />
              ) : mg?.kind === 'context_21' ? (
                <Context21Table mg={mg} gold={run.gold} onAction={onChoose} />
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-0 w-0 shrink-0"
                      style={{
                        borderTop: '7.5px solid transparent',
                        borderBottom: '7.5px solid transparent',
                        borderLeft: '11px solid #F0BE00',
                      }}
                    />
                    <span className="font-mono-ui text-[14.5px] font-black tracking-[0.08em] text-[#181A1F]">
                      SELECT ACTION <span className="text-[#5C6D82]">//</span>{' '}
                      {isEn ? 'CHOOSE PATH' : '决策方案'}
                    </span>
                    <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
                    <div className="hidden items-center gap-1 sm:flex">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="h-[7px] w-[14px]"
                          style={{
                            transform: 'skewX(-24deg)',
                            backgroundColor: i % 2 === 0 ? '#181A1F' : '#F0BE00',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3.5 py-1 pr-2.5">
                    {activeChoices.map((ch, idx) => {
                      const cond = checkEventChoiceCondition(run, ch);
                      return (
                        <EventChoicePlaque
                          key={ch.id}
                          eventId={ev.id}
                          choice={ch}
                          index={idx}
                          cantAfford={!cond.allowed}
                          lockReason={isEn ? cond.reasonEn : cond.reasonZh}
                          onChoose={onChoose}
                        />
                      );
                    })}
                  </div>

                  {hasInspectableChoices && (
                    <div className="flex items-center justify-between border-t-[1.5px] border-[#181A1F]/14 pt-2 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#5C6D82]">
                      <span>{ui.event.hoverInspectHint}</span>
                      <span>OPEN GRID LAYOUT ▸</span>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-t-[1.5px] border-[#181A1F]/18 pt-5">
                <div className="inline-flex items-center gap-2 border-[1.5px] border-[#0D9488] bg-[#EAF7F5] px-3.5 py-1.5 text-xs font-black text-[#0F766E]">
                  <CheckCircle2 size={15} />
                  <span>{ui.event.resolvedNotice}</span>
                </div>
                <OrnatePlaqueButton
                  variant="primary"
                  onClick={onLeave}
                  className="h-[46px] px-8"
                  icon={<ArrowRight size={16} />}
                >
                  {ui.common.returnToRoute}
                </OrnatePlaqueButton>
              </div>
            )}
          </div>
        </div>
        </FitStage>
      </main>
    </div>
  );
}

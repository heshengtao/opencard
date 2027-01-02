import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  X,
} from 'lucide-react';
import { CARDS, extractReferencedCards, getCardDef, MYTHIC_CARDS_BY_PIONEER, resolveCard } from '../engine/data/cards';
import { formatCheckpointText } from '../engine/data/checkpoints';
import type {
  CheckpointIconKind,
  CheckpointOptionDef,
} from '../engine/data/checkpoints';
import { getCheckpointOptionFallbackArt } from '../engine/data/optionArt';
import { extractCardKeywords, tokenizeDescription } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { CardInstance, CheckpointChoicePayload, CheckpointOptionRoll, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { isFinePointer } from '../ui/pointerEnv';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardSelectView } from './CardSelectView';
import { CardView } from './CardView';
import { V2GeometricBackdrop } from './EditorialDecor';
import { FitStage } from './FitStage';
import { OrnatePlaqueButton, RelicVectorGlyph } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

const CHECKPOINT_ART_MAP: Record<CheckpointIconKind, string> = {
  prune: '/assets/checkpoint/cp_prune.webp',
  upgrade: '/assets/checkpoint/cp_upgrade.webp',
  sft: '/assets/checkpoint/cp_upgrade.webp',
  gold: '/assets/checkpoint/cp_gold.webp',
  open: '/assets/checkpoint/cp_open.webp',
  rewrite: '/assets/checkpoint/cp_open.webp',
  protocol: '/assets/checkpoint/cp_protocol.webp',
  turbo: '/assets/checkpoint/cp_overclock.webp',
  overclock: '/assets/checkpoint/cp_overclock.webp',
  overheat: '/assets/checkpoint/cp_overheat.webp',
  skull: '/assets/checkpoint/cp_overheat.webp',
  mythic: '/assets/checkpoint/cp_mythic.webp',
  dual_mythic: '/assets/checkpoint/cp_mythic.webp',
  relic: '/assets/checkpoint/cp_relic.webp',
  rice: '/assets/checkpoint/cp_relic.webp',
};

const TIER_SPINE: Record<
  'safe' | 'overclock' | 'mythic',
  { bg: string; fg: string; code: string; footerBg: string }
> = {
  safe: { bg: '#0D9488', fg: '#FFFDF8', code: 'SAFE', footerBg: '#FAF6EC' },
  overclock: { bg: '#F0BE00', fg: '#181A1F', code: 'OVR', footerBg: '#FBF4DF' },
  mythic: { bg: '#E04832', fg: '#FFFDF8', code: 'MYTH', footerBg: '#FDF2F2' },
};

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

function TriUp({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-0 w-0 shrink-0 ${className}`}
      style={{
        borderLeft: '3.5px solid transparent',
        borderRight: '3.5px solid transparent',
        borderBottom: '5.5px solid currentColor',
      }}
    />
  );
}

function TriDown({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-0 w-0 shrink-0 ${className}`}
      style={{
        borderLeft: '3.5px solid transparent',
        borderRight: '3.5px solid transparent',
        borderTop: '5.5px solid currentColor',
      }}
    />
  );
}

function OptionVisualShowcase({
  tier,
  iconKind,
  roll,
  size = 74,
}: {
  tier: 'safe' | 'overclock' | 'mythic';
  iconKind: CheckpointIconKind;
  roll: CheckpointOptionRoll;
  size?: number;
}) {
  const accent =
    tier === 'mythic' ? '#BE123C' : tier === 'overclock' ? '#F0BE00' : '#0D9488';
  const fallbackArt = getCheckpointOptionFallbackArt(roll.id);
  const [imgFailed, setImgFailed] = useState(false);
  const [fallbackArtFailed, setFallbackArtFailed] = useState(false);
  const firstCardId = roll.cardIds?.[0];
  useEffect(() => {
    setImgFailed(false);
  }, [firstCardId]);
  useEffect(() => {
    setFallbackArtFailed(false);
  }, [fallbackArt]);

  const cut = size <= 54 ? 6 : 8;
  const clipStyle = {
    width: size,
    height: size,
    clipPath: `polygon(${cut}px 0, 100% 0, 100% calc(100% - ${cut}px), calc(100% - ${cut}px) 100%, 0 100%, 0 ${cut}px)`,
  };

  if (roll.cardIds && roll.cardIds.length > 0 && firstCardId) {
    const isDual = roll.cardIds.length >= 2;
    const cardArtSrc = imgFailed
      ? '/assets/checkpoint/cp_mythic.webp'
      : `/assets/cards/art/${firstCardId}.webp`;
    return (
      <div
        className="relative flex shrink-0 items-center justify-center overflow-hidden border-[2px] border-[#181A1F] bg-[#181A1F]"
        style={clipStyle}
      >
        <img
          src={assetUrl(cardArtSrc)}
          alt=""
          draggable={false}
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        {isDual && (
          <span className="pointer-events-none absolute left-0.5 top-0.5 border border-[#181A1F] bg-[#F0BE00] px-1 font-mono-ui text-[7px] font-black text-[#181A1F]">
            ×{roll.cardIds.length}
          </span>
        )}
        {size >= 60 && (
          <span
            className="pointer-events-none absolute bottom-0 right-0 px-1.5 py-[1px] font-mono-ui text-[7px] font-black tracking-[0.08em] text-[#FFFDF8]"
            style={{ backgroundColor: tier === 'mythic' ? '#BE123C' : '#181A1F' }}
          >
            {tier === 'mythic' ? 'MYTHIC' : 'CARD'}
          </span>
        )}
      </div>
    );
  }

  if (roll.relicIds && roll.relicIds.length > 0) {
    return (
      <div
        className="relative flex shrink-0 items-center justify-center overflow-hidden border-[2px] border-[#181A1F] bg-[#FAF6EC]"
        style={clipStyle}
      >
        <span
          className="pointer-events-none absolute left-0 top-0 h-3 w-3"
          style={{ backgroundColor: accent, clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
        <span
          className="pointer-events-none absolute bottom-0 right-0 h-3 w-3"
          style={{ backgroundColor: '#181A1F', clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
        />
        <div className="relative z-10 flex items-center justify-center gap-0.5 px-1">
          {roll.relicIds.slice(0, 2).map((rid) => (
            <RelicVectorGlyph
              key={rid}
              relicId={rid}
              size={roll.relicIds!.length > 1 ? Math.round(size * 0.34) : Math.round(size * 0.54)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex shrink-0 items-center justify-center overflow-hidden border-[2px] border-[#181A1F] bg-[#EDE7D9]"
      style={clipStyle}
    >
      <img
        src={assetUrl(
          fallbackArtFailed
            ? (CHECKPOINT_ART_MAP[iconKind] ?? '/assets/checkpoint/cp_protocol.webp')
            : fallbackArt
        )}
        alt=""
        draggable={false}
        decoding="async"
        onError={() => setFallbackArtFailed(true)}
        className="h-full w-full object-cover"
      />
      <span
        className="pointer-events-none absolute bottom-0 right-0 h-3 w-3"
        style={{ backgroundColor: accent, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
    </div>
  );
}

function useCheckpointOptionInspection(roll: CheckpointOptionRoll) {
  const { locale, cardNameToId, tCard, tCardDef, tRelic, tCheckpointOption, tKeywords } =
    useI18n();
  const isEn = locale === 'en';
  const def = tCheckpointOption(roll.id);
  const localizedKeywords = tKeywords();

  const benefitText = formatCheckpointText(
    def.benefitTemplate,
    roll,
    (id) => tCardDef(id).name,
    (id) => tRelic(id).name
  );

  const previewCards = (roll.cardIds ?? []).map((id) =>
    tCard(resolveCard({ uid: `cp_prev_${id}`, defId: id, upgraded: Boolean(roll.upgradedCardPreview) }))
  );
  const previewRelics = (roll.relicIds ?? []).map((id) => tRelic(id));
  const penaltyRelics = (roll.penaltyRelicIds ?? def.penaltyRelicIds ?? []).map((id) => tRelic(id));
  const penaltyCardIds = def.penaltyCardIds ?? [];
  const penaltyCards = penaltyCardIds.map((id) =>
    tCard(resolveCard({ uid: `cp_pen_${id}`, defId: id, upgraded: false }))
  );

  const referencedCards: ReturnType<typeof tCard>[] = [];
  const seenCardIds = new Set<string>([
    ...previewCards.map((c) => c.defId),
    ...penaltyCards.map((c) => c.defId),
  ]);
  const pushRefCardId = (id?: string) => {
    if (!id || seenCardIds.has(id) || !CARDS[id]) return;
    seenCardIds.add(id);
    referencedCards.push(tCard(resolveCard({ uid: `cp_ref_${id}`, defId: id, upgraded: false })));
  };
  const scanCardMentions = (text?: string) => {
    if (!text) return;
    const mentionRegex = /「([^」]+)」|"([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = mentionRegex.exec(text)) !== null) {
      const mentioned = (m[1] ?? m[2] ?? '').trim();
      if (!mentioned) continue;
      const mapped = cardNameToId?.get(mentioned);
      if (mapped && CARDS[mapped]) {
        pushRefCardId(mapped);
        continue;
      }
      const matched = Object.values(CARDS).find(
        (c) => c.name === mentioned || c.upgrade?.name === mentioned
      );
      if (matched) pushRefCardId(matched.id);
    }
    if (text.includes('繁忙') || /\bBusy\b/.test(text)) {
      pushRefCardId('ds_busy_token');
    }
  };
  scanCardMentions(benefitText);
  scanCardMentions(def.tradeoffText);
  for (const r of previewRelics) scanCardMentions(r.description);
  for (const vr of penaltyRelics) scanCardMentions(vr.description);

  for (const c of [...previewCards, ...penaltyCards]) {
    for (const refDef of extractReferencedCards(c, cardNameToId)) {
      pushRefCardId(refDef.id);
    }
  }

  const keywords: KeywordDef[] = [];
  const seenKw = new Set<string>();
  const addKw = (kw: KeywordDef) => {
    if (!seenKw.has(kw.id)) {
      seenKw.add(kw.id);
      keywords.push(kw);
    }
  };
  for (const c of [...previewCards, ...penaltyCards, ...referencedCards]) {
    for (const kw of extractCardKeywords(c, localizedKeywords, isEn)) addKw(kw);
  }
  const scanKwText = (text?: string) => {
    if (!text) return;
    // Avoid false-positive combat keyword matches on plugin category labels ("过载插件", "常驻病毒").
    const cleaned = text.replace(/过载插件/g, '').replace(/常驻病毒/g, '');
    for (const seg of tokenizeDescription(cleaned, localizedKeywords, isEn)) {
      if (seg.keyword) addKw(seg.keyword);
    }
  };
  scanKwText(benefitText);
  scanKwText(def.tradeoffText);
  for (const r of previewRelics) scanKwText(r.description);
  for (const vr of penaltyRelics) scanKwText(vr.description);

  const renderHighlightedCopy = (text: string) =>
    tokenizeDescription(text, localizedKeywords, isEn).map((seg, si) =>
      seg.keyword ? (
        <strong
          key={si}
          style={{
            color: seg.keyword.colorLight,
            borderBottom: `1.5px solid ${seg.keyword.colorLight}88`,
            fontWeight: 800,
          }}
        >
          {seg.text}
        </strong>
      ) : (
        <span key={si}>{seg.text}</span>
      )
    );

  const hasTooltip =
    previewCards.length > 0 ||
    previewRelics.length > 0 ||
    penaltyRelics.length > 0 ||
    penaltyCards.length > 0 ||
    referencedCards.length > 0 ||
    keywords.length > 0;

  const isDualCards = previewCards.length >= 2;
  const shownKeywords = keywords.slice(0, 5);
  const shownRefCards = referencedCards.slice(0, 2);
  const isDense =
    (previewCards.length > 0 ? 1 : 0) +
      penaltyCards.length +
      shownRefCards.length +
      (shownKeywords.length >= 2 ? 1 : 0) >=
    3;
  const cardScale = isDualCards ? 0.5 : isDense || previewRelics.length > 0 ? 0.52 : 0.66;
  const subCardScale = isDense ? 0.44 : 0.5;

  return {
    isEn,
    localizedKeywords,
    def,
    benefitText,
    previewCards,
    previewRelics,
    penaltyRelics,
    penaltyCards,
    keywords,
    shownKeywords,
    shownRefCards,
    isDualCards,
    cardScale,
    subCardScale,
    hasTooltip,
    renderHighlightedCopy,
  };
}

function CheckpointDeltaTags({
  def,
  previewRelics,
  penaltyRelics,
  isEn,
  compact = false,
}: {
  def: CheckpointOptionDef;
  previewRelics: Array<{ id: string; name: string; rarity: string }>;
  penaltyRelics: Array<{ id: string; name: string }>;
  isEn: boolean;
  compact?: boolean;
}) {
  const { ui } = useI18n();
  const baseTagCls = compact
    ? 'inline-flex max-w-full items-center gap-1 border-[1.4px] border-[#181A1F] px-1.5 py-[2px] text-[9px] font-black leading-none whitespace-nowrap'
    : 'inline-flex max-w-full items-center gap-1.5 border-[1.5px] border-[#181A1F] px-2 py-[4px] text-[10px] font-black leading-none whitespace-nowrap';

  const hasOverclock = previewRelics.some((r) => r.rarity === 'boss');

  return (
    <>
      {def.tier === 'safe' && (
        <span className={`${baseTagCls} bg-[#0D9488] text-[#FFFDF8]`}>
          <TriUp />
          <span>{ui.checkpoint.tierSafe}</span>
        </span>
      )}
      {def.tier === 'overclock' && (
        <span className={`${baseTagCls} bg-[#181A1F] text-[#F0BE00]`}>
          <TriUp />
          <span>{hasOverclock ? (isEn ? 'OVERCLOCK PLUGIN' : '过载插件') : ui.checkpoint.tierOverclock}</span>
        </span>
      )}
      {def.tier === 'mythic' && (
        <span className={`${baseTagCls} bg-[#BE123C] text-[#FFFDF8]`}>
          <TriUp />
          <span>{hasOverclock ? (isEn ? 'OVERCLOCK' : '过载插件') : ui.checkpoint.tierMythic}</span>
        </span>
      )}

      {penaltyRelics.map((vr) => (
        <span
          key={vr.id}
          className={`${compact ? 'inline-flex max-w-full items-center gap-1 border-[1.4px] px-1.5 py-[2px] text-[9px] font-black leading-none whitespace-nowrap' : 'inline-flex max-w-full items-center gap-1.5 border-[1.5px] px-2 py-[4px] text-[10px] font-black leading-none whitespace-nowrap'}`}
          style={{ backgroundColor: '#2A1228', borderColor: '#BE123C', color: '#FDA4AF' }}
        >
          <TriDown />
          <span className="truncate">{isEn ? `VIRUS · ${vr.name}` : `病毒 · ${vr.name}`}</span>
        </span>
      ))}

      {!penaltyRelics.length && def.tradeoffText && (
        <span className={`${baseTagCls} bg-[#E04832] text-[#FFFDF8]`}>
          <TriDown />
          <span className="truncate">{compact ? def.tradeoffText.replace(/；.*/, '') : ui.checkpoint.tradeoffBadge}</span>
        </span>
      )}

      {!compact && def.tradeoffText && (
        <span className="font-mono-ui text-[9.5px] font-extrabold leading-[1.35] text-[#991B1B]">
          {def.tradeoffText}
        </span>
      )}

      {!def.tradeoffText && penaltyRelics.length === 0 && (
        <span className={`font-mono-ui font-extrabold text-[#0F766E] ${compact ? 'text-[9px]' : 'text-[10px]'}`}>
          {isEn ? '✓ NO VIRUS' : '✓ 无病毒感染'}
        </span>
      )}
    </>
  );
}

function CheckpointChoiceCard({
  roll,
  index,
  onChoose,
  onInspectMobile,
  compact = false,
}: {
  roll: CheckpointOptionRoll;
  index: number;
  onChoose: (optionId: string) => void;
  onInspectMobile?: (roll: CheckpointOptionRoll) => void;
  compact?: boolean;
}) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [tipPos, setTipPos] = useState<{ left: number; top: number; side: 'left' | 'right' } | null>(
    null
  );
  const {
    isEn,
    localizedKeywords,
    def,
    benefitText,
    previewCards,
    previewRelics,
    penaltyRelics,
    penaltyCards,
    shownKeywords,
    shownRefCards,
    isDualCards,
    cardScale,
    subCardScale,
    hasTooltip,
    renderHighlightedCopy,
  } = useCheckpointOptionInspection(roll);

  const spine = TIER_SPINE[def.tier];

  const openTip = () => {
    setHovered(true);
    if (!isFinePointer() || compact) return;
    const el = btnRef.current;
    if (!el || !hasTooltip) return;
    const rect = el.getBoundingClientRect();
    const tipW = isDualCards ? 304 : 268;
    const cardH = previewCards.length > 0 ? Math.round(356 * cardScale) + 52 : 0;
    const relicH = previewRelics.length * 98;
    const virusH = penaltyRelics.length * 96;
    const penH = penaltyCards.length > 0 ? Math.round(356 * subCardScale) + 46 : 0;
    const refH = shownRefCards.length > 0 ? Math.round(356 * subCardScale) + 46 : 0;
    const kwH = shownKeywords.length * 64;
    const estH = Math.min(window.innerHeight - 84, cardH + relicH + virusH + penH + refH + kwH + 28);

    const leftSpace = rect.left;
    const side: 'left' | 'right' = leftSpace >= tipW + 20 ? 'left' : 'right';
    const left =
      side === 'left'
        ? Math.max(14, rect.left - tipW - 18)
        : Math.min(window.innerWidth - tipW - 14, rect.right + 18);
    const idealTop = rect.top - 30;
    const top = Math.max(66, Math.min(idealTop, window.innerHeight - estH - 18));
    setTipPos({ left, top, side });
  };

  const closeTip = () => {
    setHovered(false);
    setTipPos(null);
  };

  useEffect(() => () => setTipPos(null), []);

  const { ui } = useI18n();

  if (compact) {
    return (
      <div className="relative w-full">
        {hovered && (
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
        <FocusCornerTriangles active={hovered} size={10} />
        <button
          ref={btnRef}
          type="button"
          data-checkpoint-option={roll.id}
          data-checkpoint-slot={roll.slot}
          onClick={() => {
            closeTip();
            onChoose(roll.id);
          }}
          className="touch-safe-button relative z-10 block w-full cursor-pointer text-left transition-transform duration-150 active:scale-[0.99]"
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
              {/* Full-height left color index spine */}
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

              {/* 2-row spacious touch content */}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2.5 px-3 pb-2 pt-2.5">
                  <div data-option-icon className="shrink-0">
                    <OptionVisualShowcase
                      tier={def.tier}
                      iconKind={def.iconKind}
                      roll={roll}
                      size={50}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[14.5px] font-black leading-tight text-[#181A1F]">
                        {def.name}
                      </span>
                      {hasTooltip && onInspectMobile && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectMobile(roll);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              e.preventDefault();
                              onInspectMobile(roll);
                            }
                          }}
                          className="touch-safe-button inline-flex shrink-0 items-center gap-0.5 border border-[#181A1F]/40 bg-[#FAF6EC] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#181A1F]"
                        >
                          <Eye size={10} />
                          <span>{isEn ? 'INFO' : '详情'}</span>
                        </span>
                      )}
                    </div>
                    <p className="m-0 mt-1 line-clamp-2 text-[11px] font-semibold leading-[1.35] text-[#374151]">
                      {benefitText}
                    </p>
                  </div>
                </div>

                {/* Hairline bottom Delta Footer Strip */}
                <div
                  className="flex flex-wrap items-center gap-1.5 border-t-[1.5px] border-[#181A1F]/14 px-3 py-1.5"
                  style={{ backgroundColor: spine.footerBg }}
                >
                  <CheckpointDeltaTags
                    def={def}
                    previewRelics={previewRelics}
                    penaltyRelics={penaltyRelics}
                    isEn={isEn}
                    compact
                  />
                  <span className="ml-auto font-display text-[12px] font-black text-[#181A1F]">
                    ▸
                  </span>
                </div>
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
          hovered ? '-translate-x-0.5 -translate-y-0.5' : ''
        }`}
      >
        {hovered && (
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
        <FocusCornerTriangles active={hovered} size={12} />
        <button
          ref={btnRef}
          type="button"
          data-checkpoint-option={roll.id}
          data-checkpoint-slot={roll.slot}
          onClick={() => {
            closeTip();
            onChoose(roll.id);
          }}
          onMouseEnter={openTip}
          onMouseLeave={closeTip}
          onFocus={openTip}
          onBlur={closeTip}
          className="group relative z-10 w-full cursor-pointer text-left"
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
              {/* Full-height solid color index spine */}
              <div
                className="flex w-[64px] shrink-0 flex-col items-center justify-center gap-1 border-r-[2px] border-[#181A1F]"
                style={{ backgroundColor: spine.bg, color: spine.fg }}
              >
                <span className="font-display text-[24px] font-black leading-none tracking-tight">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-mono-ui text-[8.5px] font-black tracking-[0.14em]">
                  {spine.code}
                </span>
              </div>

              {/* Thumbnail + Bold Title + Benefit Copy */}
              <div className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4">
                <OptionVisualShowcase
                  tier={def.tier}
                  iconKind={def.iconKind}
                  roll={roll}
                  size={76}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[19px] font-black tracking-[0.03em] text-[#181A1F] transition-colors group-hover:text-[#BE123C]">
                      {def.name}
                    </span>
                    <span className="font-mono-ui text-[10px] font-extrabold tracking-[0.12em] text-[#5C6D82]">
                      // {def.enName}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-semibold leading-[1.48] text-[#2B2F38]">
                    {benefitText.split(/(「[^」]+」|"[^"]+")/g).map((chunk, ci) => {
                      if (!chunk) return null;
                      if (
                        (chunk.startsWith('「') && chunk.endsWith('」')) ||
                        (chunk.startsWith('"') && chunk.endsWith('"'))
                      ) {
                        return (
                          <strong
                            key={ci}
                            className="font-black"
                            style={{
                              color: def.tier === 'mythic' ? '#BE123C' : '#0F766E',
                              borderBottom: `1.5px solid ${def.tier === 'mythic' ? 'rgba(190,18,60,0.45)' : 'rgba(15,118,110,0.45)'}`,
                            }}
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
                    })}
                  </p>
                </div>
              </div>

              {/* Right stark Delta Column */}
              <div
                className="relative flex w-[236px] shrink-0 flex-col items-start justify-center gap-2 border-l-[1.5px] px-4 py-3.5 pr-7"
                style={{
                  backgroundColor: spine.footerBg,
                  borderLeftColor: hovered ? '#181A1F' : 'rgba(24,26,31,0.14)',
                }}
              >
                <CheckpointDeltaTags
                  def={def}
                  previewRelics={previewRelics}
                  penaltyRelics={penaltyRelics}
                  isEn={isEn}
                />
                {hovered && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[14px] font-black text-[#181A1F]"
                  >
                    ▸
                  </span>
                )}
              </div>
            </div>
          </ArkFrame>
        </button>
      </div>

      {/* Desktop Hover Portal Preview */}
      {tipPos &&
        hasTooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-checkpoint-tooltip={roll.id}
            className="pointer-events-none fixed z-[160] flex flex-col gap-2 overflow-y-auto pr-0.5"
            style={{
              left: tipPos.left,
              top: tipPos.top,
              width: isDualCards ? '304px' : '268px',
              maxHeight: 'calc(100vh - 82px)',
            }}
          >
            {previewCards.length > 0 && (
              <div
                className="relative flex flex-col items-center gap-2 border-[1.8px] border-[#BE123C] bg-[#FAF6EC]/98 p-2.5"
                style={{ filter: 'drop-shadow(0 16px 32px rgba(136,19,55,0.34))' }}
              >
                <span
                  className="absolute top-6 h-[2px] w-4 bg-[#BE123C]"
                  style={tipPos.side === 'left' ? { right: '-16px' } : { left: '-16px' }}
                />
                <div className="flex w-full items-center justify-between border-b border-[#BE123C]/22 pb-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-black tracking-[0.08em] text-[#9F1239]">
                    <span className="inline-block h-2 w-2 bg-[#BE123C]" />
                    {ui.checkpoint.mythicCardPreviewTitle}
                  </span>
                  <span className="bg-[#9F1239] px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black text-[#FDE047]">
                    MYTHIC
                  </span>
                </div>
                <div className="flex items-center justify-center gap-2">
                  {previewCards.map((c) => (
                    <CardView
                      key={c.defId}
                      card={c}
                      scale={cardScale}
                      playable={false}
                      showKeywords={false}
                    />
                  ))}
                </div>
              </div>
            )}

            {previewRelics.map((r) => (
              <div
                key={r.id}
                className="relative overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]"
                style={{ filter: 'drop-shadow(0 14px 26px rgba(24,26,31,0.28))' }}
              >
                <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-2">
                  <span className="truncate text-[12.5px] font-bold text-[#FFFDF8]">{r.name}</span>
                  <span
                    className="shrink-0 px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black"
                    style={{
                      backgroundColor: RELIC_RARITY_COLOR[r.rarity].bg,
                      color: RELIC_RARITY_COLOR[r.rarity].text,
                    }}
                  >
                    {ui.relicRarities[r.rarity]}
                  </span>
                </div>
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#181A1F]/20 bg-[#FAF6EC]">
                    <RelicVectorGlyph relicId={r.id} size={24} />
                  </div>
                  <p className="m-0 text-[11.5px] leading-[1.48] text-[#2B2F38]">
                    {renderHighlightedCopy(r.description)}
                  </p>
                </div>
              </div>
            ))}

            {penaltyRelics.map((vr) => (
              <div
                key={vr.id}
                className="relative overflow-hidden border-[1.6px] border-[#BE123C] bg-[#FFF5F7]"
                style={{ filter: 'drop-shadow(0 14px 26px rgba(136,19,55,0.28))' }}
              >
                <div className="flex items-center justify-between gap-2 bg-[#2A1228] px-3 py-1.5">
                  <span className="truncate text-[12px] font-bold text-[#FFE4E6]">{vr.name}</span>
                  <span className="shrink-0 bg-[#BE123C] px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black text-[#FFFDF8]">
                    {ui.checkpoint.virusPluginPreviewTitle}
                  </span>
                </div>
                <div className="flex items-center gap-3 px-3 py-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#BE123C] bg-[#FFF0F3]">
                    <RelicVectorGlyph relicId={vr.id} size={22} />
                  </div>
                  <p className="m-0 text-[11.5px] leading-[1.48] text-[#881337]">
                    {renderHighlightedCopy(vr.description)}
                  </p>
                </div>
              </div>
            ))}

            {penaltyCards.length > 0 && (
              <div
                className="flex flex-col items-center gap-1.5 overflow-hidden border-[1.6px] border-[#B91C1C] bg-[#FFF5F5] p-2"
                style={{ filter: 'drop-shadow(0 12px 22px rgba(185,28,28,0.22))' }}
              >
                <div className="flex w-full items-center justify-between border-b border-[#B91C1C]/20 pb-1">
                  <span className="text-[11px] font-black tracking-[0.06em] text-[#991B1B]">
                    {ui.checkpoint.penaltyCardPreviewTitle}
                  </span>
                  <span className="bg-[#991B1B] px-1.5 py-[1px] font-mono-ui text-[8px] font-bold text-[#FECACA]">
                    ERROR
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {penaltyCards.map((pc) => (
                    <CardView
                      key={pc.defId}
                      defId={pc.defId}
                      scale={subCardScale}
                      playable={false}
                      showKeywords={false}
                    />
                  ))}
                </div>
              </div>
            )}

            {shownRefCards.length > 0 && (
              <div
                className="flex flex-col items-center gap-1.5 overflow-hidden border-[1.5px] border-[#181A1F] bg-[#FAF6EC]/98 p-2"
                style={{ filter: 'drop-shadow(0 12px 22px rgba(24,26,31,0.24))' }}
              >
                <div className="flex w-full items-center justify-between border-b border-[#181A1F]/16 pb-1">
                  <span className="text-[11px] font-black tracking-[0.06em] text-[#181A1F]">
                    {ui.event.cardPreviewTitle}
                  </span>
                  <span className="font-mono-ui text-[8px] font-bold tracking-[0.12em] text-[#5B606B]">
                    {ui.event.cardPreviewSub}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {shownRefCards.map((rc) => (
                    <CardView
                      key={rc.defId}
                      defId={rc.defId}
                      scale={subCardScale}
                      playable={false}
                      showKeywords={false}
                    />
                  ))}
                </div>
              </div>
            )}

            {shownKeywords.map((kw) => (
              <div
                key={kw.id}
                className="overflow-hidden border-[1.5px] border-[#181A1F] bg-[#FFFDF8]"
                style={{ filter: 'drop-shadow(0 10px 20px rgba(24,26,31,0.22))' }}
              >
                <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
                  <span className="flex items-center gap-1.5 text-[12px] font-bold text-[#FFFDF8]">
                    <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                    {kw.term}
                  </span>
                  <span className="font-mono-ui text-[8.5px] font-semibold tracking-[0.14em] text-[#FFFDF8]/60">
                    {kw.en}
                  </span>
                </div>
                <p className="m-0 px-3 py-1.5 text-[11px] font-medium leading-[1.45] text-[#181A1F]">
                  {kw.description}
                </p>
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}

function MobileCheckpointInspectModal({
  roll,
  onClose,
  onChoose,
}: {
  roll: CheckpointOptionRoll;
  onClose: () => void;
  onChoose: (optionId: string) => void;
}) {
  const { ui } = useI18n();
  const {
    isEn,
    def,
    benefitText,
    previewCards,
    previewRelics,
    penaltyRelics,
    penaltyCards,
    shownKeywords,
    renderHighlightedCopy,
  } = useCheckpointOptionInspection(roll);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#181A1F]/58 p-3.5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-[360px] flex-col gap-2.5 overflow-y-auto border-2 border-[#181A1F] bg-[#FAF6EC] p-3.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b-[1.5px] border-[#181A1F]/16 pb-2">
          <div>
            <div className="font-mono-ui text-[9px] font-black tracking-[0.14em] text-[#5C6D82]">
              // {def.enName}
            </div>
            <h3 className="m-0 mt-0.5 text-[17px] font-black text-[#181A1F]">{def.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.common.close}
            className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FFFDF8] text-[#181A1F]"
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        <p className="m-0 border-l-[3px] border-[#F0BE00] bg-[#FFFDF8] px-3 py-2 text-[12px] font-semibold leading-[1.48] text-[#2B2F38]">
          {benefitText}
        </p>

        {previewCards.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border border-[#BE123C]/40 bg-[#FFFDF8] p-2">
            {previewCards.map((c) => (
              <CardView
                key={c.defId}
                card={c}
                scale={previewCards.length > 1 ? 0.56 : 0.72}
                playable={false}
                showKeywords={false}
                nativeTitle={false}
              />
            ))}
          </div>
        )}

        {previewRelics.map((r) => (
          <div key={r.id} className="overflow-hidden border-[1.5px] border-[#181A1F] bg-[#FFFDF8]">
            <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
              <span className="text-[12px] font-bold text-[#FFFDF8]">{r.name}</span>
              <span
                className="px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black"
                style={{
                  backgroundColor: RELIC_RARITY_COLOR[r.rarity].bg,
                  color: RELIC_RARITY_COLOR[r.rarity].text,
                }}
              >
                {ui.relicRarities[r.rarity]}
              </span>
            </div>
            <div className="flex items-center gap-2.5 px-3 py-2">
              <RelicVectorGlyph relicId={r.id} size={24} />
              <p className="m-0 text-[11px] leading-[1.45] text-[#2B2F38]">
                {renderHighlightedCopy(r.description)}
              </p>
            </div>
          </div>
        ))}

        {penaltyRelics.map((vr) => (
          <div key={vr.id} className="overflow-hidden border-[1.5px] border-[#BE123C] bg-[#FFF5F7]">
            <div className="flex items-center justify-between gap-2 bg-[#2A1228] px-3 py-1.5">
              <span className="text-[12px] font-bold text-[#FFE4E6]">{vr.name}</span>
              <span className="bg-[#BE123C] px-1.5 py-[1px] font-mono-ui text-[8px] font-black text-[#FFFDF8]">
                {ui.checkpoint.virusPluginPreviewTitle}
              </span>
            </div>
            <div className="flex items-center gap-2.5 px-3 py-2">
              <RelicVectorGlyph relicId={vr.id} size={22} />
              <p className="m-0 text-[11px] leading-[1.45] text-[#881337]">
                {renderHighlightedCopy(vr.description)}
              </p>
            </div>
          </div>
        ))}

        {penaltyCards.length > 0 && (
          <div className="flex flex-col items-center gap-1.5 border border-[#B91C1C] bg-[#FFF5F5] p-2">
            <span className="font-mono-ui text-[9px] font-black text-[#991B1B]">
              {ui.checkpoint.penaltyCardPreviewTitle}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {penaltyCards.map((pc) => (
                <CardView key={pc.defId} defId={pc.defId} scale={0.5} playable={false} showKeywords={false} nativeTitle={false} />
              ))}
            </div>
          </div>
        )}

        {shownKeywords.slice(0, 3).map((kw) => (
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
            onClick={() => {
              onClose();
              onChoose(roll.id);
            }}
            className="touch-safe-button h-10 flex-1 cursor-pointer bg-[#181A1F] text-xs font-black tracking-[0.06em] text-[#F0BE00]"
          >
            ▸ {isEn ? 'SELECT PROTOCOL' : '装配此方案'}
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

function CompactCheckpointResolved({
  resolvedDef,
  resolvedOutcome,
  onLeave,
}: {
  resolvedDef?: CheckpointOptionDef;
  resolvedOutcome: string;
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
          <div className="inline-flex w-fit max-w-full items-center gap-1.5 border-[1.5px] border-[#0D9488] bg-[#EAF7F5] px-2.5 py-1 text-[10.5px] font-black leading-tight text-[#0F766E]">
            <CheckCircle2 size={13} className="shrink-0" />
            <span>{ui.checkpoint.resolvedNotice}</span>
          </div>
          <h1 className="m-0 text-[19px] font-black leading-tight text-[#181A1F]">
            {resolvedDef ? resolvedDef.name : ui.checkpoint.topTitle}
          </h1>
          {resolvedDef && (
            <div className="font-mono-ui text-[9.5px] font-bold tracking-[0.14em] text-[#5C6D82]">
              PROTOCOL INSTALLED // {resolvedDef.enName}
            </div>
          )}
          <div className="border-l-[3.5px] border-[#F0BE00] bg-[#FAF6EC] px-3 py-2.5 text-[12.5px] font-semibold leading-[1.55] text-[#2B2F38]">
            <p className="m-0">{resolvedOutcome}</p>
          </div>
          <div data-primary-cta className="flex w-full justify-center pt-1">
            <OrnatePlaqueButton
              variant="primary"
              onClick={onLeave}
              className="h-[46px] px-8"
              icon={<ArrowRight size={16} />}
            >
              {ui.checkpoint.departBtn}
            </OrnatePlaqueButton>
          </div>
        </div>
      </ArkFrame>
    </div>
  );
}

/**
 * Floor 00 Model Checkpoint (v2 Minimalist Geometric Swiss-Editorial Protocol Screen)
 */
export function CheckpointScreen({
  run,
  onChoose,
  onResolveDegradedChoice,
  onLeave,
}: {
  run: RunState;
  onChoose: (optionId: string, payload?: CheckpointChoicePayload) => void;
  onResolveDegradedChoice?: (choice: 'full_heal_skip' | 'partial_heal_keep') => void;
  onLeave: () => void;
}) {
  const { locale, ui, tPioneer, tCheckpointOption, tCardDef, tRelic } = useI18n();
  const { isCompact } = useViewportSize();
  const [inspectRoll, setInspectRoll] = useState<CheckpointOptionRoll | null>(null);
  const [activePickerOptionId, setActivePickerOptionId] = useState<string | null>(null);
  const isEn = locale === 'en';
  if (!run.activeCheckpoint) return null;

  const cp = run.activeCheckpoint;
  const pioneer = tPioneer(cp.pioneerId);

  const handleOptionSelect = (optionId: string) => {
    const optDef = tCheckpointOption(optionId);
    if (optDef.picker && !cp.resolvedOptionId) {
      setActivePickerOptionId(optionId);
      return;
    }
    onChoose(optionId);
  };

  if (activePickerOptionId && !cp.resolvedOptionId) {
    const pickerDef = tCheckpointOption(activePickerOptionId);
    const spec = pickerDef.picker;
    if (spec) {
      const isMythic = spec.kind === 'mythic_pick';
      const cards: CardInstance[] = isMythic
        ? (MYTHIC_CARDS_BY_PIONEER[cp.pioneerId] ?? []).map((mid) => ({
            uid: mid,
            defId: mid,
            upgraded:
              activePickerOptionId === 'f3_open_mythic' ||
              activePickerOptionId === 'b3_overfit_zero',
            costDelta: activePickerOptionId === 'b3_overfit_zero' ? -1 : undefined,
            forceInnate: activePickerOptionId === 's3_pretrain_lock',
          }))
        : spec.kind === 'deck_fork' || spec.kind === 'deck_spirit_stone'
          ? run.deck.filter((c) => getCardDef(c.defId).rarity !== 'mythic')
          : run.deck;
      const clampedMax = Math.min(spec.max, Math.max(1, cards.length));
      const clampedMin = Math.min(spec.min, clampedMax);
      return (
        <CardSelectView
          variant="page"
          title={pickerDef.name}
          enTag="// CHECKPOINT PROTOCOL"
          subtitle={pickerDef.benefitTemplate}
          items={cards.map((c) => ({ id: c.uid, card: c }))}
          min={clampedMin}
          max={clampedMax}
          onConfirm={(selectedIds) => {
            setActivePickerOptionId(null);
            if (isMythic) {
              onChoose(activePickerOptionId, { selectedMythicIds: selectedIds });
            } else {
              onChoose(activePickerOptionId, { selectedCardUids: selectedIds });
            }
          }}
          onCancel={() => setActivePickerOptionId(null)}
        />
      );
    }
  }
  const resolvedRoll = cp.resolvedOptionId
    ? cp.options.find((o) => o.id === cp.resolvedOptionId)
    : undefined;
  const resolvedDef = resolvedRoll ? tCheckpointOption(resolvedRoll.id) : undefined;
  const resolvedOutcome =
    resolvedRoll && resolvedDef
      ? formatCheckpointText(
          resolvedDef.outcomeTemplate,
          resolvedRoll,
          (id) => tCardDef(id).name,
          (id) => tRelic(id).name
        )
      : cp.resolvedSummary;

  const missingHp = Math.max(0, run.maxHp - run.hp);
  const partialHealAmt = Math.round(missingHp * 0.35);
  const renderDegradedChoicePanel = (compactMode: boolean) => (
    <div
      data-degraded-checkpoint-choice="true"
      className={`flex w-full flex-col gap-3 border-[2px] border-[#181A1F] bg-[#FFFDF8] ${
        compactMode ? 'p-3.5' : 'p-6'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="bg-[#181A1F] px-2 py-0.5 font-mono-ui text-[10px] font-black text-[#F0BE00]">
          压测 Lv.{run.stressLevel ?? 7} · 回血抉择
        </span>
        <span className="text-[12px] font-bold text-[#475569]">
          当前 HP {run.hp}/{run.maxHp}
        </span>
      </div>
      <div className="text-[13px] font-semibold leading-relaxed text-[#334155]">
        高阶压测下，本层模型检查点不再自动满血，请二选一：
      </div>
      <div className={`grid gap-3 ${compactMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
        <button
          type="button"
          data-degraded-choice="full_heal_skip"
          onClick={() => onResolveDegradedChoice?.('full_heal_skip')}
          className="touch-safe-button cursor-pointer border-[2px] border-[#181A1F] bg-[#FAF6EC] p-4 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="text-[15px] font-black text-[#0F766E]">
            全额回血 · 跳过强化
          </div>
          <div className="mt-1 font-display text-[13px] font-bold text-[#181A1F]">
            HP {run.hp} → {run.maxHp}（+{missingHp}）
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[#64748B]">
            恢复至生命上限，但跳过本层 3 选 1 先驱强化。
          </div>
        </button>
        <button
          type="button"
          data-degraded-choice="partial_heal_keep"
          onClick={() => onResolveDegradedChoice?.('partial_heal_keep')}
          className="touch-safe-button cursor-pointer border-[2px] border-[#181A1F] bg-[#181A1F] p-4 text-left text-[#FFFDF8] transition-transform hover:-translate-y-0.5"
        >
          <div className="text-[15px] font-black text-[#F0BE00]">
            局部回血 · 照常强化
          </div>
          <div className="mt-1 font-display text-[13px] font-bold text-[#FFFDF8]">
            HP {run.hp} → {Math.min(run.maxHp, run.hp + partialHealAmt)}（+{partialHealAmt}，35%已损）
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[#CBD5E1]">
            保留本层 3 选 1 先驱强化，继续冲刺构筑上限。
          </div>
        </button>
      </div>
    </div>
  );

  if (isCompact) {
    return (
      <div
        data-screen="checkpoint"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />

        <RunTopBar
          run={run}
          title={ui.checkpoint.topTitle}
          enTitle="MODEL CHECKPOINT"
          accentColor={pioneer.accentColor}
        />

        <main className="relative z-20 flex min-h-0 w-full flex-1 flex-col overflow-y-auto overscroll-contain px-3.5 py-3">
          {resolvedOutcome ? (
            <CompactCheckpointResolved
              resolvedDef={resolvedDef}
              resolvedOutcome={resolvedOutcome}
              onLeave={onLeave}
            />
          ) : (
            <div className="my-auto flex w-full flex-col gap-3">
              {/* Crisp chamfered Pioneer Banner */}
              <div
                data-intro-block
                className="relative shrink-0 overflow-hidden border-[2px] border-[#181A1F] bg-[#181A1F]"
                style={{
                  height: 136,
                  clipPath:
                    'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
                }}
              >
                <div className="flex h-full w-full">
                  <div className="relative h-full w-[41%] shrink-0 overflow-hidden">
                    <img
                      data-screen-bg="true"
                      src={assetUrl(pioneer.backdrop)}
                      alt={pioneer.name}
                      draggable={false}
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <div
                    className="flex min-w-0 flex-1 flex-col justify-center border-l-[3px] bg-[#181A1F] px-3.5 py-2.5 text-[#FFFDF8]"
                    style={{ borderLeftColor: pioneer.accentColor }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 bg-[#F0BE00] px-1.5 py-[1.5px] font-mono-ui text-[8.5px] font-black tracking-[0.1em] text-[#181A1F]">
                        {pioneer.code}
                      </span>
                    </div>
                    <h1 className="m-0 mt-1.5 text-[20px] font-black leading-tight tracking-[0.04em]">
                      {pioneer.name}
                    </h1>
                    <p
                      data-intro-body
                      className="m-0 mt-1.5 line-clamp-2 text-[10.5px] leading-[1.4] text-[#CBD5E1]"
                    >
                      {pioneer.quote}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section Header */}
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
                  {isEn ? 'SELECT 1 PROTOCOL' : 'SELECT 1 PROTOCOL // 轻点装配'}
                </span>
                <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
              </div>

              {/* 3 Spacious 2-Row Touch Option Cards (or Lv.7 Heal Choice first) */}
              {cp.degradedChoicePending ? (
                renderDegradedChoicePanel(true)
              ) : (
                <div className="flex w-full shrink-0 flex-col gap-3 pb-1">
                  {cp.options.map((opt, idx) => (
                    <CheckpointChoiceCard
                      key={opt.id}
                      roll={opt}
                      index={idx}
                      onChoose={handleOptionSelect}
                      onInspectMobile={setInspectRoll}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {inspectRoll && (
          <MobileCheckpointInspectModal
            roll={inspectRoll}
            onClose={() => setInspectRoll(null)}
            onChoose={handleOptionSelect}
          />
        )}
      </div>
    );
  }

  return (
    <div
      data-screen="checkpoint"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
    >
      <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />

      <RunTopBar
        run={run}
        title={ui.checkpoint.topTitle}
        enTitle="MODEL CHECKPOINT"
        accentColor={pioneer.accentColor}
      />

      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-4 py-3 md:px-8">
        <FitStage enabled minWidth={1160} maxWidth={1320} className="h-full min-h-0 w-full">
        <div className="grid w-full grid-cols-12 items-center gap-8 px-2 py-2">
          {/* LEFT ~36%: Crisp Chamfered Pioneer Dossier Poster */}
          <div className="ark-enter-left relative col-span-4 h-[620px]">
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
                    src={assetUrl(pioneer.backdrop)}
                    alt={pioneer.name}
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    className="pointer-events-none absolute left-0 top-0 z-10 flex h-[28px] items-center border-b-2 border-r-2 border-[#F0BE00] bg-[#181A1F] pl-4 pr-5 font-mono-ui text-[10.5px] font-black tracking-[0.14em] text-[#F0BE00]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
                  >
                    {pioneer.code}
                  </div>
                </div>

                {/* Solid matte obsidian caption plate */}
                <div
                  className="shrink-0 bg-[#181A1F] px-5 pb-6 pt-4 text-[#FFFDF8]"
                  style={{ borderTop: `3px solid ${pioneer.accentColor}` }}
                >
                  <div className="font-mono-ui text-[9px] font-extrabold tracking-[0.16em] text-[#F0BE00]">
                    /// {pioneer.eraTag}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <h2 className="text-[26px] font-black tracking-[0.04em]">{pioneer.name}</h2>
                    <span className="font-mono-ui text-[11px] font-bold text-[#94A3B8]">
                      {pioneer.enName}
                    </span>
                  </div>
                  <p className="mt-2.5 border-l-[3px] border-[#F0BE00] pl-3 text-[12px] leading-[1.58] text-[#E2E8F0]">
                    {pioneer.quote}
                  </p>
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* RIGHT ~64%: Open Hairline Grid + 3 Bold Architectural Option Cards */}
          <div className="ark-enter-right ark-delay-1 col-span-8 flex flex-col justify-center gap-4">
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
              <h1 className="font-display text-[17px] font-black tracking-[0.08em] text-[#181A1F]">
                MODEL CHECKPOINT <span className="text-[#5C6D82]">//</span>{' '}
                {isEn ? 'SELECT 1 PROTOCOL' : '三选一初始方案'}
              </h1>
              <span className="h-[1.5px] flex-1 bg-[#181A1F]/22" />
              <div className="hidden items-center gap-1 sm:flex">
                {[0, 1, 2, 3].map((i) => (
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

            {cp.degradedChoicePending ? (
              renderDegradedChoicePanel(false)
            ) : !resolvedOutcome ? (
              <>
                <div className="-mt-1.5 flex items-center gap-2 font-mono-ui text-[10.5px] font-bold tracking-[0.08em] text-[#5C6D82]">
                  <span className="inline-block h-[7px] w-[7px] bg-[#F0BE00]" />
                  <span>{ui.checkpoint.hoverInspectHint}</span>
                </div>

                <div className="flex flex-col gap-5 py-2 pr-2.5">
                  {cp.options.map((opt, idx) => (
                    <CheckpointChoiceCard
                      key={opt.id}
                      roll={opt}
                      index={idx}
                      onChoose={handleOptionSelect}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between border-t-[1.5px] border-[#181A1F]/14 pt-2 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#5C6D82]">
                  <span>PROTOCOL // UNIFIED PLUGIN ARCHITECTURE (OVERCLOCK + VIRUS)</span>
                  <span>HOVER TO INSPECT ▸</span>
                </div>
              </>
            ) : (
              <div className="mt-2">
                <ArkFrame
                  chamfer={{ tl: 0, tr: 16, br: 0, bl: 16 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={2}
                  className="w-full"
                >
                  <div className="flex flex-col gap-5 p-7 md:p-8">
                    <div className="inline-flex w-fit items-center gap-2 border-[1.5px] border-[#0D9488] bg-[#EAF7F5] px-3.5 py-1.5 text-xs font-black text-[#0F766E]">
                      <CheckCircle2 size={15} />
                      <span>{ui.checkpoint.resolvedNotice}</span>
                    </div>

                    {resolvedDef && (
                      <div>
                        <div className="font-mono-ui text-[10.5px] font-bold tracking-[0.16em] text-[#5C6D82]">
                          PROTOCOL INSTALLED // {resolvedDef.enName}
                        </div>
                        <h3 className="mt-1 text-[26px] font-black tracking-[0.04em] text-[#181A1F]">
                          {resolvedDef.name}
                        </h3>
                      </div>
                    )}

                    <div className="border-l-[4px] border-[#F0BE00] bg-[#FAF6EC] px-4 py-3.5 text-[14.5px] font-semibold leading-[1.7] text-[#2B2F38]">
                      {resolvedOutcome}
                    </div>

                    {resolvedRoll?.cardIds && resolvedRoll.cardIds.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-5 border-y border-[#181A1F]/14 py-4">
                        {resolvedRoll.cardIds.map((cid) => (
                          <CardView key={cid} defId={cid} scale={0.76} playable={false} />
                        ))}
                      </div>
                    )}

                    <div className="flex justify-end pt-1">
                      <OrnatePlaqueButton
                        variant="primary"
                        onClick={onLeave}
                        className="h-[48px] px-9"
                        icon={<ArrowRight size={17} />}
                      >
                        {ui.checkpoint.departBtn}
                      </OrnatePlaqueButton>
                    </div>
                  </div>
                </ArkFrame>
              </div>
            )}
          </div>
        </div>
        </FitStage>
      </main>
    </div>
  );
}

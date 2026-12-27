import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle2, Eye, X } from 'lucide-react';
import { CARDS, extractReferencedCards, resolveCard } from '../engine/data/cards';
import { extractCardKeywords, tokenizeDescription } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { EventChoice, EventDef, RunState } from '../engine/types';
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
  const { ui, tCardDef, tRelic } = useI18n();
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
      bg: isBad ? '#2A1228' : '#FAF6EC',
      border: isBad ? '#BE123C' : '#181A1F',
      color: isBad ? '#FDA4AF' : '#181A1F',
      down: isBad,
    });
  }
  if (choice.upgradeRandomCard) {
    chips.push({
      key: 'up',
      label: ui.event.upgradeRandom,
      bg: '#181A1F',
      border: '#181A1F',
      color: '#FFFDF8',
    });
  }
  if (choice.removeRandomBasicCard) {
    chips.push({
      key: 'rm',
      label: ui.event.removeBasic,
      bg: '#5C6D82',
      border: '#181A1F',
      color: '#FFFDF8',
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
      choice.addCardId ||
      choice.upgradeRandomCard ||
      choice.removeRandomBasicCard
  );
}

function EventChoicePlaque({
  choice,
  index,
  cantAfford,
  onChoose,
  onInspectMobile,
  compact = false,
}: {
  choice: EventChoice;
  index: number;
  cantAfford: boolean;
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
      (choice.goldDelta && choice.goldDelta < 0)
  );
  const chipCount = [
    choice.goldDelta,
    choice.hpDelta,
    choice.maxHpDelta,
    choice.addRelicId,
    choice.addRandomRelic,
    choice.addCardId,
    choice.upgradeRandomCard,
    choice.removeRandomBasicCard,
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
                <div className="px-3 pb-2 pt-2.5">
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
                    {cantAfford ? ui.event.insufficientGold : renderDetailText(choice.detail)}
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

              {/* Title + concise description */}
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-5 py-4">
                <div className="text-[18.5px] font-black tracking-[0.02em] text-[#181A1F] transition-colors group-hover:text-[#BE123C]">
                  {choice.label}
                </div>
                <div className="text-[12.5px] font-semibold leading-[1.45] text-[#4A4F5A]">
                  {cantAfford ? ui.event.insufficientGold : renderDetailText(choice.detail)}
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
  const resolvedOutcome = run.activeEvent.resolvedChoiceId
    ? ev.choices.find((c) => c.id === run.activeEvent!.resolvedChoiceId)?.outcomeText ??
      run.activeEvent.resolvedText
    : run.activeEvent.resolvedText;
  const hasInspectableChoices = ev.choices.some((ch) => Boolean(ch.addCardId || ch.addRelicId));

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
                    <h1 className="m-0 text-[18px] font-black tracking-[0.03em]">{ev.title}</h1>
                    <span className="shrink-0 font-mono-ui text-[8.5px] font-bold text-[#F0BE00]">
                      {ev.subtitle.replace(/^EVENT\s*\/\/\s*/i, '')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean narrative briefing directly on open #F5EFE0 grid */}
              <p
                data-intro-body
                className="m-0 shrink-0 border-l-[3.5px] pl-3 text-[12.5px] font-semibold leading-[1.54] text-[#2B2F38]"
                style={{ borderLeftColor: accent }}
              >
                {ev.body}
              </p>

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
                {ev.choices.map((ch, idx) => {
                  const cantAfford = Boolean(
                    ch.goldDelta && ch.goldDelta < 0 && run.gold < Math.abs(ch.goldDelta)
                  );
                  return (
                    <EventChoicePlaque
                      key={ch.id}
                      choice={ch}
                      index={idx}
                      cantAfford={cantAfford}
                      onChoose={onChoose}
                      onInspectMobile={setInspectChoice}
                      compact
                    />
                  );
                })}
              </div>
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
              <div
                className="font-mono-ui text-[11px] font-extrabold tracking-[0.16em]"
                style={{ color: accent }}
              >
                /// {ev.subtitle}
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
              {resolvedOutcome ?? ev.body}
            </p>

            {!resolvedOutcome ? (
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

                <div className="flex flex-col gap-4 py-1 pr-2.5">
                  {ev.choices.map((ch, idx) => {
                    const cantAfford = Boolean(
                      ch.goldDelta && ch.goldDelta < 0 && run.gold < Math.abs(ch.goldDelta)
                    );
                    return (
                      <EventChoicePlaque
                        key={ch.id}
                        choice={ch}
                        index={idx}
                        cantAfford={cantAfford}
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

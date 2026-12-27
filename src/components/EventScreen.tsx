import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Package,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CARDS, extractReferencedCards, resolveCard } from '../engine/data/cards';
import { extractCardKeywords, tokenizeDescription } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { EventChoice, EventDef, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { isFinePointer } from '../ui/pointerEnv';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { ShardIcon } from './EditorialDecor';
import { OrnatePlaqueButton, RelicVectorGlyph } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

const NUM_ACCENTS = ['#F0BE00', '#E04832', '#181A1F'];
const NUM_TEXT = ['#181A1F', '#FFFFFF', '#FFFFFF'];

function ChoiceEffectPills({
  choice,
  compact = false,
  maxPills,
}: {
  choice: EventChoice;
  compact?: boolean;
  maxPills?: number;
}) {
  const { ui, tCardDef, tRelic } = useI18n();
  const pills: Array<{
    key: string;
    label: string;
    bg: string;
    border: string;
    color: string;
    icon: React.ReactNode;
  }> = [];

  if (choice.goldDelta) {
    const pos = choice.goldDelta > 0;
    pills.push({
      key: 'gold',
      label: ui.event.goldDelta(choice.goldDelta),
      bg: pos ? '#FEF9C3' : '#FFF1F2',
      border: pos ? '#D97706' : '#E04832',
      color: pos ? '#92400E' : '#B91C1C',
      icon: <ShardIcon size={compact ? 10 : 13} />,
    });
  }
  if (choice.hpDelta) {
    const pos = choice.hpDelta > 0;
    pills.push({
      key: 'hp',
      label: ui.event.hpDelta(choice.hpDelta),
      bg: pos ? '#ECFDF5' : '#FFF1F2',
      border: pos ? '#059669' : '#E04832',
      color: pos ? '#065F46' : '#B91C1C',
      icon: (
        <Heart
          size={compact ? 10 : 12}
          className={
            pos ? 'fill-[#059669] text-[#059669]' : 'fill-[#E04832] text-[#E04832]'
          }
        />
      ),
    });
  }
  if (choice.maxHpDelta) {
    const pos = choice.maxHpDelta > 0;
    pills.push({
      key: 'maxhp',
      label: ui.event.maxHpDelta(choice.maxHpDelta),
      bg: pos ? '#ECFDF5' : '#FFF1F2',
      border: pos ? '#059669' : '#E04832',
      color: pos ? '#065F46' : '#B91C1C',
      icon: <Heart size={compact ? 10 : 12} />,
    });
  }
  if (choice.addRelicId) {
    const rDef = tRelic(choice.addRelicId);
    pills.push({
      key: 'event_relic',
      label: ui.event.addRelic(rDef.name),
      bg: '#F3E8FF',
      border: '#7C3AED',
      color: '#5B21B6',
      icon: <Package size={compact ? 10 : 12} />,
    });
  }
  if (choice.addRandomRelic) {
    pills.push({
      key: 'relic',
      label: ui.event.randomPlugin,
      bg: '#E0F2FE',
      border: '#0284C7',
      color: '#075985',
      icon: <Package size={compact ? 10 : 12} />,
    });
  }
  if (choice.addCardId) {
    const def = tCardDef(choice.addCardId);
    const isBad = def.kind === 'status';
    pills.push({
      key: 'card',
      label: ui.event.addCard(def.name),
      bg: isBad ? '#FFF1F2' : '#EEF2FF',
      border: isBad ? '#E04832' : '#4F46E5',
      color: isBad ? '#991B1B' : '#312E81',
      icon: <Sparkles size={compact ? 10 : 12} />,
    });
  }
  if (choice.upgradeRandomCard) {
    pills.push({
      key: 'up',
      label: ui.event.upgradeRandom,
      bg: '#FEF9C3',
      border: '#CA8A04',
      color: '#854D0E',
      icon: <Sparkles size={compact ? 10 : 12} />,
    });
  }
  if (choice.removeRandomBasicCard) {
    pills.push({
      key: 'rm',
      label: ui.event.removeBasic,
      bg: '#F1F5F9',
      border: '#475569',
      color: '#1E293B',
      icon: <Trash2 size={compact ? 10 : 12} />,
    });
  }

  const shownPills = maxPills ? pills.slice(0, maxPills) : pills;

  return (
    <div
      className={
        compact
          ? 'flex flex-wrap items-center justify-center gap-1'
          : 'flex flex-wrap items-center justify-end gap-1.5'
      }
    >
      {shownPills.map((p) => (
        <span
          key={p.key}
          className={
            compact
              ? 'inline-flex max-w-full items-center gap-0.5 rounded-sm border px-1.5 py-0 font-mono-ui text-[8.5px] font-bold leading-[1.45]'
              : 'inline-flex items-center gap-1 border px-2 py-0.5 font-mono-ui text-[10.5px] font-bold'
          }
          style={{ backgroundColor: p.bg, borderColor: p.border, color: p.color }}
        >
          {compact ? (
            <>
              <span className="flex shrink-0 items-center">{p.icon}</span>
              <span className="min-w-0 truncate">{p.label}</span>
            </>
          ) : (
            <>
              {p.icon}
              {p.label}
            </>
          )}
        </span>
      ))}
    </div>
  );
}

/**
 * Numbered Event choice button with instant 100% opaque vertical Portal tooltips
 * showing any associated Card preview, its Keywords, and any Derivative Cards referenced.
 */
function useEventChoiceInspection(choice: EventChoice) {
  const { locale, cardNameToId, tCard, tKeywords, tRelic } = useI18n();
  const isEn = locale === 'en';
  const localizedKeywords = tKeywords();
  const eventRelic = choice.addRelicId ? tRelic(choice.addRelicId) : null;

  // Collect associated primary card (from addCardId OR 「卡牌名」/"Card Name" mentions in choice text!)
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
    for (const kw of extractCardKeywords(primaryCard, localizedKeywords, isEn)) {
      addKw(kw);
    }
  }
  const detailTokens = tokenizeDescription(choice.detail, localizedKeywords, isEn);
  for (const seg of detailTokens) {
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
            className="font-bold text-[#312E81]"
            style={{ borderBottom: '1.5px dotted rgba(79,70,229,0.55)' }}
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
    localizedKeywords,
    eventRelic,
    primaryCard,
    keywords,
    derivativeCardIds,
    hasTooltip,
    renderDetailText,
  };
}

function EventChoicePlaque({
  choice,
  index,
  cantAfford,
  onChoose,
  compact = false,
}: {
  choice: EventChoice;
  index: number;
  cantAfford: boolean;
  onChoose: (choiceId: string) => void;
  compact?: boolean;
}) {
  const { ui } = useI18n();
  const { isCompactLandscape, height } = useViewportSize();
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [tipPos, setTipPos] = useState<{
    left: number;
    top: number;
    side: 'left' | 'right';
  } | null>(null);
  const {
    isEn,
    localizedKeywords,
    eventRelic,
    primaryCard,
    keywords,
    derivativeCardIds,
    hasTooltip,
    renderDetailText,
  } =
    useEventChoiceInspection(choice);

  const numBg = NUM_ACCENTS[index % NUM_ACCENTS.length];
  const numFg = NUM_TEXT[index % NUM_TEXT.length];
  const compactBarH = isCompactLandscape ? 70 : height < 640 ? 76 : 80;

  const hasTallStack = Boolean(primaryCard && derivativeCardIds.length > 0 && keywords.length >= 2);
  const compactViewport =
    typeof window !== 'undefined' &&
    (hasTallStack || (Boolean(primaryCard && derivativeCardIds.length > 0) && window.innerHeight < 860));
  const primaryScale = compactViewport ? 0.6 : 0.68;
  const derivScale = compactViewport ? 0.48 : 0.54;

  const openTip = () => {
    if (!isFinePointer()) return;
    const el = btnRef.current;
    if (!el || !hasTooltip) return;
    const rect = el.getBoundingClientRect();
    const tipW = 248;
    const primaryH = primaryCard ? Math.round(356 * primaryScale) + 56 : 0;
    const kwH = keywords.length * 86;
    const derivH =
      derivativeCardIds.length > 0 ? Math.round(356 * derivScale) + 56 : 0;
    const estH = primaryH + kwH + derivH + 36;

    // Prefer left side (hovering over the spacious Event scene panel) so tooltip never clips right edge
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

  useEffect(() => () => setTipPos(null), []);

  return (
    <>
      <button
        ref={btnRef}
        disabled={cantAfford}
        onClick={() => {
          setTipPos(null);
          if (!cantAfford) onChoose(choice.id);
        }}
        onMouseEnter={openTip}
        onMouseLeave={() => setTipPos(null)}
        onFocus={openTip}
        onBlur={() => setTipPos(null)}
        data-event-choice={choice.id}
        style={compact ? { height: compactBarH } : undefined}
        className={
          compact
            ? 'touch-safe-button group block w-full shrink-0 cursor-pointer text-left transition-transform duration-150 active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-45'
            : 'group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-x-0'
        }
      >
        <ArkFrame
          chamfer={{ tl: 0, tr: 12, br: 0, bl: 12 }}
          fill="#FAF6EC"
          stroke={tipPos ? '#181A1F' : 'rgba(24,26,31,0.34)'}
          strokeWidth={tipPos ? 1.8 : 1.4}
          cornerAccent="yellow-br"
          className={
            compact
              ? 'h-full w-full transition-colors'
              : 'w-full transition-colors group-hover:brightness-[1.01]'
          }
        >
          {compact ? (
            <div className="flex h-full w-full flex-row items-stretch overflow-hidden">
              {/* Numbered slanted index ribbon (01 / 02 / 03) */}
              <div
                className={`flex shrink-0 items-center justify-center font-display text-[17px] font-black tracking-tight ${
                  isCompactLandscape ? 'w-[42px]' : 'w-[38px]'
                }`}
                style={{
                  backgroundColor: numBg,
                  color: numFg,
                  clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)',
                }}
              >
                {String(index + 1).padStart(2, '0')}
              </div>

              {/* Title + detail */}
              <div className="flex min-w-0 flex-1 flex-col justify-center px-2 py-1">
                <div className="line-clamp-2 text-[12.5px] font-black leading-[1.2] tracking-[0.02em] text-[#181A1F] group-hover:text-[#E04832]">
                  {choice.label}
                </div>
                <div className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-[1.28] text-[#4A4F5A]">
                  {cantAfford ? ui.event.insufficientGold : renderDetailText(choice.detail)}
                </div>
              </div>

              {/* Compact structured effect pills on right */}
              {hasChoicePills(choice) && (
                <div
                  className={`flex shrink-0 items-center justify-center overflow-hidden border-l border-[#181A1F]/14 px-1.5 py-1 ${
                    isCompactLandscape ? 'w-[136px]' : 'w-[96px]'
                  }`}
                >
                  <div className="flex w-full flex-col items-stretch justify-center">
                    <ChoiceEffectPills choice={choice} compact maxPills={2} />
                  </div>
                </div>
              )}
            </div>
          ) : (
          <div className="flex w-full items-stretch">
            {/* Numbered slanted index ribbon (01 / 02 / 03) */}
            <div
              className="flex w-[54px] shrink-0 items-center justify-center font-display text-[22px] font-black tracking-tight"
              style={{
                backgroundColor: numBg,
                color: numFg,
                clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)',
              }}
            >
              {String(index + 1).padStart(2, '0')}
            </div>

            {/* Title + detail on left, structured effect pills on right */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="text-[15.5px] font-black tracking-[0.03em] text-[#181A1F] group-hover:text-[#E04832]">
                  {choice.label}
                </div>
                <div className="mt-0.5 text-[12px] font-medium text-[#4A4F5A]">
                  {cantAfford ? (
                    ui.event.insufficientGold
                  ) : (
                    <>
                      {choice.detail.split(/(「[^」]+」|"[^"]+")/g).map((chunk, ci) => {
                        if (!chunk) return null;
                        if (
                          (chunk.startsWith('「') && chunk.endsWith('」')) ||
                          (chunk.startsWith('"') && chunk.endsWith('"'))
                        ) {
                          return (
                            <strong
                              key={ci}
                              className="font-bold text-[#312E81]"
                              style={{ borderBottom: '1.5px dotted rgba(79,70,229,0.55)' }}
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
                    </>
                  )}
                </div>
              </div>

              <div className="shrink-0 sm:max-w-[240px] sm:border-l sm:border-[#181A1F]/14 sm:pl-3.5">
                <ChoiceEffectPills choice={choice} />
              </div>
            </div>
          </div>
          )}
        </ArkFrame>
      </button>

      {/* Instant 100% opaque Vertical Tooltip Stack: Associated Card -> Keywords -> Derivative Card */}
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

function CompactEventUnresolved({
  ev,
  accent,
  gold,
  onChoose,
  isCompactLandscape,
}: {
  ev: EventDef;
  accent: string;
  gold: number;
  onChoose: (choiceId: string) => void;
  isCompactLandscape: boolean;
}) {
  const { locale } = useI18n();
  const hintText = locale === 'en' ? 'Tap a bar to choose' : '轻点横条直接选择';
  const cantAffordFor = (ch: EventChoice) =>
    Boolean(ch.goldDelta && ch.goldDelta < 0 && gold < Math.abs(ch.goldDelta));
  const shortSubtitle = ev.subtitle.replace(/^EVENT\s*\/\/\s*/i, '');

  if (isCompactLandscape) {
    return (
      <div className="flex w-full flex-col items-center justify-center">
        {/* Top compact horizontal intro strip over full-bleed event art */}
        <div
          data-intro-block
          className="flex w-full shrink-0 items-center gap-3 border-l-[3px] bg-[#FAF6EC]/90 px-3 py-1.5 shadow-sm backdrop-blur-[2px]"
          style={{ borderLeftColor: accent }}
        >
          <div className="w-[236px] shrink-0">
            <h1 className="m-0 line-clamp-1 text-[18px] font-black leading-tight text-[#181A1F]">
              {ev.title}
            </h1>
            <div
              className="mt-0.5 line-clamp-1 font-mono-ui text-[9.5px] font-bold leading-tight"
              style={{ color: accent }}
            >
              {ev.code ?? '01'} // {shortSubtitle}
            </div>
          </div>
          <p
            data-intro-body
            className="m-0 min-w-0 flex-1 line-clamp-2 border-l border-[#181A1F]/15 pl-3 text-[11.5px] font-medium leading-[1.35] text-[#2B2F38]"
          >
            {ev.body}
          </p>
        </div>

        {/* Below: vertical stack of horizontal choice plaques */}
        <div className="mt-2 flex w-full flex-col items-stretch gap-2">
          {ev.choices.map((ch, idx) => (
            <EventChoicePlaque
              key={ch.id}
              choice={ch}
              index={idx}
              cantAfford={cantAffordFor(ch)}
              onChoose={onChoose}
              compact
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center justify-center">
      {/* Compact readable cream scrim intro over full-bleed event art */}
      <div
        data-intro-block
        className="w-full shrink-0 border-l-[3px] bg-[#FAF6EC]/90 px-3 py-2 shadow-sm backdrop-blur-[2px]"
        style={{ borderLeftColor: accent }}
      >
        <div className="flex items-center justify-between gap-2 font-mono-ui text-[9.5px] font-bold leading-tight">
          <span className="shrink-0 bg-[#181A1F] px-1.5 py-0.5 text-[#F0BE00]">
            {ev.code ?? 'EVENT'}
          </span>
          <span className="min-w-0 truncate tracking-[0.04em]" style={{ color: accent }}>
            {shortSubtitle}
          </span>
        </div>
        <h1 className="m-0 mt-1 line-clamp-1 text-[20px] font-black leading-[1.2] tracking-[0.03em] text-[#181A1F]">
          {ev.title}
        </h1>
        <p
          data-intro-body
          className="m-0 mt-1.5 line-clamp-3 text-[13px] font-medium leading-[1.42] text-[#2B2F38]"
        >
          {ev.body}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5 font-mono-ui text-[9px] font-bold leading-tight text-[#5B606B]">
          <span className="inline-block h-1.5 w-1.5 shrink-0 bg-[#F0BE00]" />
          <span className="truncate">{hintText}</span>
        </div>
      </div>

      <div className="mt-2.5 flex w-full shrink-0 flex-col items-stretch gap-2">
        {ev.choices.map((ch, idx) => (
          <EventChoicePlaque
            key={ch.id}
            choice={ch}
            index={idx}
            cantAfford={cantAffordFor(ch)}
            onChoose={onChoose}
            compact
          />
        ))}
      </div>
    </div>
  );
}

function CompactEventResolved({
  ev,
  accent,
  resolvedOutcome,
  resolvedChoice,
  onLeave,
  isCompactLandscape,
}: {
  ev: EventDef;
  accent: string;
  resolvedOutcome: string;
  resolvedChoice?: EventChoice;
  onLeave: () => void;
  isCompactLandscape: boolean;
}) {
  const { ui } = useI18n();

  return (
    <div className="flex min-h-0 w-full flex-1 items-center justify-center py-1">
      <ArkFrame
        chamfer={{ tl: 14, tr: 0, br: 14, bl: 0 }}
        fill="#FFFDF8"
        stroke="#181A1F"
        strokeWidth={1.8}
        shadow="drop-shadow(0 16px 32px rgba(24,26,31,0.16))"
        className={`w-full ${isCompactLandscape ? 'max-w-[620px]' : 'max-w-[380px]'}`}
      >
        <div className="flex w-full flex-col gap-2.5 p-3.5">
          <div
            className="line-clamp-1 font-mono-ui text-[9.5px] font-black tracking-[0.16em]"
            style={{ color: accent }}
          >
            /// {ev.subtitle}
          </div>
          <h1 className="m-0 line-clamp-2 text-[18px] font-black leading-tight text-[#181A1F]">
            {ev.title}
          </h1>
          <div className="inline-flex w-fit max-w-full items-center gap-1.5 border border-[#0D9488] bg-[#E8FBF5] px-2.5 py-1 text-[10.5px] font-black leading-tight text-[#0F766E]">
            <CheckCircle2 size={13} className="shrink-0" />
            <span className="line-clamp-2">{ui.event.resolvedNotice}</span>
          </div>
          <div className="border-l-[3px] border-[#F0BE00] bg-[#FAF6EC] px-3 py-2 text-[12.5px] font-medium leading-[1.55] text-[#2B2F38]">
            <p className={`m-0 ${isCompactLandscape ? 'line-clamp-3' : 'line-clamp-5'}`}>
              {resolvedOutcome}
            </p>
          </div>
          {!isCompactLandscape && resolvedChoice && hasChoicePills(resolvedChoice) && (
            <div className="w-full shrink-0 border border-[#181A1F]/12 bg-[#FAF6EC]/70 px-2 py-1.5">
              <ChoiceEffectPills choice={resolvedChoice} compact />
            </div>
          )}
          <div data-primary-cta className="w-full flex justify-center">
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
 * Redesigned Arknights two-column Event Dossier screen matching v4_01_event_screen.png:
 * Left: sunlit framed architectural scene + diagonal yellow/black event code ribbon.
 * Right: crisp chamfered editorial dossier with numbered 01/02/03 choice plaques & structured reward/risk badges.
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
  const { ui, tEvent } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  if (!run.activeEvent) return null;
  const ev = tEvent(run.activeEvent.defId);
  const accent = ev.accentColor ?? '#E04832';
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
        className="ark-surface relative h-full min-h-0 w-full flex-1 overflow-hidden select-none flex flex-col"
      >
        <img
          data-screen-bg="true"
          src={sceneBg}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isCompactLandscape
              ? 'linear-gradient(to bottom, rgba(245,239,224,0.62) 0%, rgba(245,239,224,0.22) 38%, rgba(245,239,224,0.34) 100%)'
              : 'linear-gradient(to bottom, rgba(245,239,224,0.72) 0%, rgba(245,239,224,0.44) 25%, rgba(245,239,224,0.16) 52%, rgba(245,239,224,0.32) 100%)',
          }}
        />

        <RunTopBar run={run} title={ui.event.topTitle} enTitle="RANDOM EVENT" accentColor={accent} />

        <main
          className={`relative z-20 flex min-h-0 w-full flex-1 flex-col justify-center overflow-hidden pb-2 pt-2 ${
            isCompactLandscape ? 'px-4' : 'px-2.5'
          }`}
        >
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
              isCompactLandscape={isCompactLandscape}
            />
          ) : (
            <CompactEventUnresolved
              ev={ev}
              accent={accent}
              gold={run.gold}
              onChoose={onChoose}
              isCompactLandscape={isCompactLandscape}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <div data-screen="event" className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none">
      {/* Subtle sunlit architectural corridor backdrop */}
      <img
        src="/assets/bg/room_hub_corridor.webp"
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(245,239,224,0.88) 0%, rgba(250,246,236,0.72) 50%, rgba(245,239,224,0.92) 100%)',
        }}
      />

      <RunTopBar run={run} title={ui.event.topTitle} enTitle="RANDOM EVENT" accentColor={accent} />

      <main className="relative z-20 mx-auto flex min-h-0 w-full max-w-[1260px] flex-1 items-center justify-center overflow-y-auto overscroll-contain px-4 py-6 md:px-8">
        <div className="grid w-full grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* LEFT 5 COLS: Full-Bleed Sunlit Architectural Event Scene (100% fills entire container!) */}
          <div className="ark-enter-left relative min-h-[300px] lg:col-span-5 lg:min-h-[540px]">
            <ArkFrame
              chamfer={{ tl: 0, tr: 18, br: 0, bl: 18 }}
              fill="#EDE7D9"
              stroke="#181A1F"
              strokeWidth={1.8}
              shadow="drop-shadow(0 18px 36px rgba(24,26,31,0.16))"
              className="absolute inset-0 h-full w-full"
            >
              <div
                className="absolute inset-[2px] overflow-hidden bg-[#EDE7D9]"
                style={{
                  clipPath:
                    'polygon(0 0, calc(100% - 17px) 0, 100% 17px, 100% 100%, 17px 100%, 0 calc(100% - 17px))',
                }}
              >
                <img
                  src={sceneBg}
                  alt={ev.title}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
                {/* Subtle sunlit tactical gradient for caption legibility */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(24,26,31,0.68) 0%, transparent 44%, rgba(245,239,224,0.18) 100%)',
                  }}
                />

                {/* Top-left Arknights hazard-striped event code ribbon */}
                <div className="absolute left-0 top-3.5 z-10 flex items-center shadow-md">
                  <span
                    className="h-[28px] w-4"
                    style={{
                      background:
                        'repeating-linear-gradient(-45deg, #F0BE00 0 4px, #181A1F 4px 8px)',
                    }}
                  />
                  <span
                    className="flex h-[28px] items-center bg-[#181A1F] px-3.5 font-mono-ui text-[11px] font-black tracking-[0.16em] text-[#F0BE00]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
                  >
                    EVENT // {ev.code ?? '01'}
                  </span>
                </div>

                {/* Subtle architectural crosshair registration marks */}
                <div className="pointer-events-none absolute right-5 top-3.5 z-10 bg-[#FAF6EC]/90 px-2 py-0.5 font-mono-ui text-[9px] font-bold tracking-[0.18em] text-[#181A1F]">
                  SECTOR // EVAL ∞
                </div>

                {/* Bottom telemetry caption */}
                <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-5 text-[#FFFDF8]">
                  <div>
                    <div className="font-mono-ui text-[9.5px] font-bold tracking-[0.2em] text-[#F0BE00]">
                      {ev.subtitle}
                    </div>
                    <div className="mt-0.5 text-lg font-black tracking-[0.06em]">{ev.title}</div>
                  </div>
                  <span
                    className="h-2.5 w-10"
                    style={{ backgroundColor: accent, transform: 'skewX(-22deg)' }}
                  />
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* RIGHT 7 COLS: Editorial Dossier Panel + Numbered 01/02/03 Choice Plaques */}
          <div className="ark-enter-right ark-delay-1 lg:col-span-7">
            <ArkFrame
              chamfer={{ tl: 16, tr: 0, br: 16, bl: 0 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.8}
              shadow="drop-shadow(0 18px 36px rgba(24,26,31,0.16))"
              className="h-full"
            >
              <div className="relative flex h-full w-full flex-col justify-between p-6 md:p-9">
                <div>
                  {/* Subtitle & corner code */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div
                        className="flex items-center gap-2 font-mono-ui text-[11px] font-black tracking-[0.2em]"
                        style={{ color: accent }}
                      >
                        <span>///</span>
                        <span>{ev.subtitle}</span>
                      </div>
                      <h1 className="mt-2 text-[32px] font-black leading-tight tracking-[0.05em] text-[#181A1F] md:text-[36px]">
                        {ev.title}
                      </h1>
                    </div>
                    <div className="hidden text-right font-mono-ui text-[9.5px] font-bold tracking-[0.14em] text-[#5B606B] sm:block">
                      <div>RANDOM EVENT</div>
                      <div>// BLIND EVAL DOSSIER</div>
                    </div>
                  </div>

                  {/* Signature yellow-black slanted rule */}
                  <div className="mt-3.5 flex items-center gap-1.5">
                    <span
                      className="h-[5px] w-14 bg-[#F0BE00]"
                      style={{ transform: 'skewX(-24deg)' }}
                    />
                    <span
                      className="h-[5px] w-3 bg-[#181A1F]"
                      style={{ transform: 'skewX(-24deg)' }}
                    />
                    <span
                      className="h-[5px] w-2 bg-[#E04832]"
                      style={{ transform: 'skewX(-24deg)' }}
                    />
                    <span className="ml-1 h-[1.5px] flex-1 bg-[#181A1F]/16" />
                  </div>

                  {/* Story body / outcome text */}
                  <div className="mt-5 border-l-[3px] border-[#181A1F]/20 bg-[#FAF6EC]/75 px-4 py-3.5">
                    <p className="m-0 text-[14.5px] font-medium leading-[1.82] text-[#2B2F38]">
                      {resolvedOutcome ?? ev.body}
                    </p>
                  </div>
                </div>

                {/* Numbered Choice Plaques (01 / 02 / 03) OR Resolved Outcome Button */}
                {!resolvedOutcome ? (
                  <div className="mt-6 flex flex-col gap-3">
                    {hasInspectableChoices && (
                      <div className="flex items-center gap-2 font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#5B606B]">
                        <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                        <span>{ui.event.hoverInspectHint}</span>
                      </div>
                    )}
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
                ) : (
                  <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#181A1F]/16 pt-5">
                    <div className="inline-flex items-center gap-2 border border-[#0D9488] bg-[#E8FBF5] px-3.5 py-1.5 text-xs font-black text-[#0F766E]">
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
            </ArkFrame>
          </div>
        </div>
      </main>
    </div>
  );
}

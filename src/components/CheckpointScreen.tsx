import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  GitBranch,
  Scissors,
  ShieldAlert,
  Sparkles,
  Utensils,
  Zap,
} from 'lucide-react';
import { CARDS, extractReferencedCards, resolveCard } from '../engine/data/cards';
import { formatCheckpointText } from '../engine/data/checkpoints';
import type {
  AncientPioneerDef,
  CheckpointIconKind,
  CheckpointOptionDef,
} from '../engine/data/checkpoints';
import { extractCardKeywords, tokenizeDescription } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { CheckpointOptionRoll, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { isFinePointer } from '../ui/pointerEnv';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { OrnatePlaqueButton, RelicVectorGlyph } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

function OptionVisualShowcase({
  tier,
  iconKind,
  roll,
}: {
  tier: 'safe' | 'overclock' | 'mythic';
  iconKind: CheckpointIconKind;
  roll: CheckpointOptionRoll;
}) {
  // Slot 3 Mythic Card Miniature — tilted crimson-gold prismatic card matching v5_01_checkpoint_ui_proto.png!
  if (tier === 'mythic' && roll.cardIds && roll.cardIds.length > 0) {
    const isDual = roll.cardIds.length >= 2;
    return (
      <div
        className="relative flex h-[78px] w-[78px] shrink-0 items-center justify-center overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #2A1215 0%, #171219 60%, #3F1510 100%)',
          clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
        }}
      >
        {/* Corner golden L-brackets */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l-2 border-t-2 border-[#F59E0B]" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r-2 border-t-2 border-[#F59E0B]" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b-2 border-l-2 border-[#F59E0B]" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b-2 border-r-2 border-[#F59E0B]" />

        {/* Radiant warm aura behind miniature card */}
        <span
          className="pointer-events-none absolute h-14 w-14 rounded-full opacity-75 blur-[8px]"
          style={{ background: 'radial-gradient(circle, #F59E0B 0%, #BE123C 65%, transparent 100%)' }}
        />

        {/* Back ghost card for Dual Mythic */}
        {isDual && (
          <div
            className="absolute h-[50px] w-[36px] border-[1.6px] border-[#FBBF24] bg-gradient-to-br from-[#881337] to-[#4C0519]"
            style={{ transform: 'translate(-8px, -2px) rotate(-14deg)' }}
          />
        )}

        {/* Front Crimson-Gold Prismatic Mythic Miniature Card */}
        <div
          className="relative flex h-[54px] w-[39px] flex-col items-center justify-center border-[2px] border-[#FDE047] shadow-[0_0_14px_rgba(251,191,36,0.75)]"
          style={{
            background: 'linear-gradient(155deg, #BE123C 0%, #881337 52%, #B45309 100%)',
            transform: isDual ? 'translate(6px, 2px) rotate(10deg)' : 'rotate(8deg)',
          }}
        >
          <span className="absolute inset-[2px] border border-[#FDE047]/45" />
          <Crown size={18} strokeWidth={2.3} className="text-[#FDE047] drop-shadow" />
          <span className="mt-0.5 font-mono-ui text-[6.5px] font-black tracking-[0.12em] text-[#FEF08A]">
            MYTHIC
          </span>
        </div>
      </div>
    );
  }

  // Slot 1 / 2 with concrete Plugin preview -> show hardware plugin inside dark golden-bracket bay!
  if (roll.relicIds && roll.relicIds.length > 0) {
    const isOverclock = tier === 'overclock';
    return (
      <div
        className="relative flex h-[78px] w-[78px] shrink-0 items-center justify-center overflow-hidden"
        style={{
          background: isOverclock
            ? 'linear-gradient(145deg, #271E12 0%, #181A1F 60%, #3A2208 100%)'
            : 'linear-gradient(145deg, #1E242E 0%, #15181F 100%)',
          clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
        }}
      >
        <span
          className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l-2 border-t-2"
          style={{ borderColor: isOverclock ? '#F59E0B' : '#F0BE00' }}
        />
        <span
          className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r-2 border-t-2"
          style={{ borderColor: isOverclock ? '#F59E0B' : '#F0BE00' }}
        />
        <span
          className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b-2 border-l-2"
          style={{ borderColor: isOverclock ? '#F59E0B' : '#F0BE00' }}
        />
        <span
          className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b-2 border-r-2"
          style={{ borderColor: isOverclock ? '#F59E0B' : '#F0BE00' }}
        />
        <span
          className="pointer-events-none absolute h-12 w-12 rounded-full opacity-55 blur-[8px]"
          style={{ background: isOverclock ? '#F59E0B' : '#38BDF8' }}
        />
        <div className="relative z-10 flex items-center justify-center gap-0.5">
          {roll.relicIds.slice(0, 2).map((rid) => (
            <div key={rid} className="rounded bg-[#FFFDF8]/95 p-1 shadow-md">
              <RelicVectorGlyph relicId={rid} size={roll.relicIds!.length > 1 ? 22 : 34} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Stylized protocol emblem inside dark obsidian golden-bracket showcase bay
  const accent =
    tier === 'mythic' ? '#F43F5E' : tier === 'overclock' ? '#F59E0B' : '#F0BE00';

  const renderGlyph = () => {
    const props = { size: 32, strokeWidth: 2.2, color: '#FFFDF8' };
    switch (iconKind) {
      case 'upgrade':
      case 'sft':
        return <Sparkles {...props} />;
      case 'prune':
        return <Scissors {...props} />;
      case 'gold':
        return <Coins {...props} />;
      case 'rice':
        return <Utensils {...props} />;
      case 'open':
      case 'rewrite':
        return <GitBranch {...props} />;
      case 'skull':
        return <ShieldAlert {...props} />;
      case 'turbo':
        return <Zap {...props} />;
      case 'overheat':
        return <Flame {...props} />;
      default:
        return <Crown {...props} />;
    }
  };

  return (
    <div
      className="relative flex h-[78px] w-[78px] shrink-0 items-center justify-center overflow-hidden"
      style={{
        background:
          tier === 'mythic'
            ? 'linear-gradient(145deg, #2D1219 0%, #181A1F 65%, #3B1219 100%)'
            : tier === 'overclock'
              ? 'linear-gradient(145deg, #2C1E0E 0%, #181A1F 65%, #3A2008 100%)'
              : 'linear-gradient(145deg, #232018 0%, #181A1F 65%, #2D2614 100%)',
        clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
      }}
    >
      <span
        className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l-2 border-t-2"
        style={{ borderColor: accent }}
      />
      <span
        className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r-2 border-t-2"
        style={{ borderColor: accent }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b-2 border-l-2"
        style={{ borderColor: accent }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b-2 border-r-2"
        style={{ borderColor: accent }}
      />
      <span
        className="pointer-events-none absolute h-12 w-12 rounded-full opacity-45 blur-[9px]"
        style={{ backgroundColor: accent }}
      />
      <div className="relative z-10">{renderGlyph()}</div>
    </div>
  );
}

function useCheckpointOptionInspection(roll: CheckpointOptionRoll) {
  const { locale, cardNameToId, tCard, tCardDef, tRelic, tBlessing, tCheckpointOption, tKeywords } =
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
  const previewBlessing = roll.blessingId ? tBlessing(roll.blessingId) : null;
  const penaltyCardIds = def.penaltyCardIds ?? [];
  const penaltyCards = penaltyCardIds.map((id) =>
    tCard(resolveCard({ uid: `cp_pen_${id}`, defId: id, upgraded: false }))
  );

  // Gather referenced cards from mentions in copy + extractReferencedCards on preview & penalty cards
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
  scanCardMentions(previewBlessing?.description);
  for (const r of previewRelics) scanCardMentions(r.description);

  for (const c of [...previewCards, ...penaltyCards]) {
    for (const refDef of extractReferencedCards(c, cardNameToId)) {
      pushRefCardId(refDef.id);
    }
  }

  // Gather all universal & class shortcuts (快捷指令) across every text layer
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
    for (const seg of tokenizeDescription(text, localizedKeywords, isEn)) {
      if (seg.keyword) addKw(seg.keyword);
    }
  };
  scanKwText(benefitText);
  scanKwText(def.tradeoffText);
  scanKwText(previewBlessing?.description);
  for (const r of previewRelics) scanKwText(r.description);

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
    Boolean(previewBlessing) ||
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
    previewBlessing,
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

function CheckpointChoiceCard({
  roll,
  index,
  onChoose,
  compact = false,
}: {
  roll: CheckpointOptionRoll;
  index: number;
  onChoose: (optionId: string) => void;
  compact?: boolean;
}) {
  const { ui } = useI18n();
  const { isCompactLandscape, height } = useViewportSize();
  const btnRef = useRef<HTMLButtonElement | null>(null);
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
    previewBlessing,
    penaltyCards,
    shownKeywords,
    shownRefCards,
    isDualCards,
    cardScale,
    subCardScale,
    hasTooltip,
    renderHighlightedCopy,
  } = useCheckpointOptionInspection(roll);

  const openTip = () => {
    if (!isFinePointer()) return;
    const el = btnRef.current;
    if (!el || !hasTooltip) return;
    const rect = el.getBoundingClientRect();
    const tipW = isDualCards ? 304 : 268;
    const cardH = previewCards.length > 0 ? Math.round(356 * cardScale) + 52 : 0;
    const relicH = previewRelics.length * 98;
    const blessH = previewBlessing ? 96 : 0;
    const penH = penaltyCards.length > 0 ? Math.round(356 * subCardScale) + 46 : 0;
    const refH = shownRefCards.length > 0 ? Math.round(356 * subCardScale) + 46 : 0;
    const kwH = shownKeywords.length * 64;
    const estH = Math.min(window.innerHeight - 84, cardH + relicH + blessH + penH + refH + kwH + 28);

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

  useEffect(() => () => setTipPos(null), []);

  const tierStroke =
    def.tier === 'mythic'
      ? tipPos
        ? '#BE123C'
        : 'rgba(190,18,60,0.48)'
      : def.tier === 'overclock'
        ? tipPos
          ? '#D97706'
          : 'rgba(217,119,6,0.45)'
        : tipPos
          ? '#181A1F'
          : 'rgba(24,26,31,0.34)';

  const compactBarH = isCompactLandscape ? 70 : height < 640 ? 76 : 80;

  return (
    <>
      <button
        ref={btnRef}
        data-checkpoint-option={roll.id}
        data-checkpoint-slot={roll.slot}
        onClick={() => {
          setTipPos(null);
          onChoose(roll.id);
        }}
        onMouseEnter={openTip}
        onMouseLeave={() => setTipPos(null)}
        onFocus={openTip}
        onBlur={() => setTipPos(null)}
        style={compact ? { height: compactBarH } : undefined}
        className={
          compact
            ? 'touch-safe-button group relative block w-full shrink-0 cursor-pointer text-left transition-transform duration-150 active:scale-[0.995]'
            : 'group relative w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1'
        }
      >
        <ArkFrame
          chamfer={{ tl: 10, tr: 18, br: 16, bl: 10 }}
          fill="#FFFDF8"
          stroke={tierStroke}
          strokeWidth={tipPos ? 2 : 1.5}
          shadow={
            def.tier === 'mythic'
              ? 'drop-shadow(0 8px 18px rgba(190,18,60,0.14))'
              : 'drop-shadow(0 6px 14px rgba(24,26,31,0.08))'
          }
          className={compact ? 'h-full w-full' : 'w-full'}
        >
          {compact ? (
            <div className="relative flex h-full w-full flex-row items-stretch overflow-hidden">
              <span
                className="pointer-events-none absolute bottom-0 right-0 h-full w-28 opacity-45"
                style={{
                  background:
                    def.tier === 'mythic'
                      ? 'linear-gradient(125deg, transparent 48%, rgba(254,226,226,0.9) 100%)'
                      : def.tier === 'overclock'
                        ? 'linear-gradient(125deg, transparent 48%, rgba(254,243,199,0.85) 100%)'
                        : 'linear-gradient(125deg, transparent 48%, rgba(236,253,245,0.85) 100%)',
                }}
              />

              {/* LEFT: Yellow slanted 01 corner tab (absolute) + truly centered OptionVisualShowcase */}
              <div className="relative z-10 h-full w-[52px] shrink-0 border-r border-dashed border-[#181A1F]/18">
                <div className="pointer-events-none absolute left-0 top-0 z-20 flex items-center">
                  <span
                    className="flex h-[15px] w-[32px] items-center justify-center bg-[#F0BE00] pr-1 font-display text-[10px] font-black leading-none text-[#181A1F]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)' }}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className="ml-0.5 inline-block h-[15px] w-[3px] bg-[#F0BE00]/65"
                    style={{ transform: 'skewX(-18deg)' }}
                  />
                </div>
                <div data-option-icon className="absolute inset-0 flex items-center justify-center">
                  <CompactOptionVisual
                    tier={def.tier}
                    iconKind={def.iconKind}
                    roll={roll}
                    size={isCompactLandscape ? 38 : 42}
                  />
                </div>
              </div>

              {/* CENTER: Bold Title + Benefit Copy */}
              <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center px-2 py-1">
                <div className="line-clamp-1 text-[13px] font-black leading-[1.25] tracking-[0.02em] text-[#181A1F] transition-colors group-hover:text-[#BE123C]">
                  {def.name}
                </div>
                <p className="m-0 mt-1 line-clamp-2 text-[10px] font-semibold leading-[1.32] text-[#2B2F38]">
                  {benefitText}
                </p>
              </div>

              {/* RIGHT: Tier Ribbon Badge + Red Tradeoff / Penalty Callout */}
              <div
                className={`relative z-10 flex shrink-0 flex-col justify-center gap-1 border-l border-[#181A1F]/12 px-1.5 py-1 ${
                  isCompactLandscape ? 'w-[124px]' : 'w-[94px]'
                }`}
              >
                <div className="flex h-[14px] shrink-0 items-center overflow-hidden">
                  {def.tier === 'safe' && (
                    <span
                      className="inline-flex items-center gap-0.5 whitespace-nowrap bg-[#4D7C0F] px-1.5 font-mono-ui text-[8.5px] font-black leading-[14px] text-[#FFFFFF]"
                      style={{ clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)' }}
                    >
                      <Sparkles size={9} />
                      <span>{ui.checkpoint.tierSafe}</span>
                    </span>
                  )}
                  {def.tier === 'overclock' && (
                    <span
                      className="inline-flex items-center gap-0.5 whitespace-nowrap bg-[#EA580C] px-1.5 font-mono-ui text-[8.5px] font-black leading-[14px] text-[#FFFFFF]"
                      style={{ clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)' }}
                    >
                      <Zap size={9} />
                      <span>{ui.checkpoint.tierOverclock}</span>
                    </span>
                  )}
                  {def.tier === 'mythic' && (
                    <span
                      className="inline-flex items-center gap-0.5 whitespace-nowrap px-1.5 font-mono-ui text-[8.5px] font-black leading-[14px] text-[#FDE047]"
                      style={{
                        background: 'linear-gradient(120deg, #9F1239 0%, #BE123C 75%, #B45309 100%)',
                        clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)',
                      }}
                    >
                      <Crown size={9} />
                      <span>{ui.checkpoint.tierMythic}</span>
                    </span>
                  )}
                </div>

                {def.tradeoffText ? (
                  <span className="line-clamp-3 text-[9px] font-bold leading-[1.25] text-[#991B1B]">
                    {renderHighlightedCopy(def.tradeoffText)}
                  </span>
                ) : (
                  <span className="line-clamp-2 font-mono-ui text-[8.5px] font-bold leading-[1.3] text-[#3F6212]">
                    {isEn ? 'NO PENALTY' : '无额外代价'}
                  </span>
                )}
              </div>
            </div>
          ) : (
          <div className="relative flex w-full flex-col overflow-hidden sm:flex-row sm:items-stretch">
            {/* Subtle warm diagonal right-edge shading matching v5_01_checkpoint_ui_proto.png */}
            <span
              className="pointer-events-none absolute bottom-0 right-0 h-full w-28 opacity-45"
              style={{
                background:
                  def.tier === 'mythic'
                    ? 'linear-gradient(125deg, transparent 48%, rgba(254,226,226,0.9) 100%)'
                    : def.tier === 'overclock'
                      ? 'linear-gradient(125deg, transparent 48%, rgba(254,243,199,0.85) 100%)'
                      : 'linear-gradient(125deg, transparent 48%, rgba(236,253,245,0.85) 100%)',
              }}
            />

            {/* Top-left slanted golden index tab (01 / 02 / 03) */}
            <div className="absolute left-0 top-0 z-20 flex items-center">
              <span
                className="flex h-[24px] w-[48px] items-center justify-center bg-[#F0BE00] pr-1.5 font-display text-[15px] font-black text-[#181A1F]"
                style={{ clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)' }}
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <span
                className="ml-0.5 inline-block h-[24px] w-[5px] bg-[#F0BE00]/65"
                style={{ transform: 'skewX(-18deg)' }}
              />
            </div>

            {/* LEFT: Showcase square + Dotted Vertical Divider */}
            <div className="relative z-10 flex items-center gap-3.5 pl-4 pr-3 pt-7 pb-3.5 sm:py-4 sm:pl-6">
              <OptionVisualShowcase tier={def.tier} iconKind={def.iconKind} roll={roll} />
              <span className="hidden h-[66px] border-r-[1.5px] border-dashed border-[#181A1F]/22 sm:inline-block" />
            </div>

            {/* CENTER: Bold Title + Benefit Copy */}
            <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center px-4 pb-3 sm:px-2 sm:py-4">
              <div className="flex flex-wrap items-baseline gap-2">
                <span
                  className="text-[18px] font-black tracking-[0.04em] text-[#181A1F] transition-colors group-hover:text-[#BE123C]"
                >
                  {def.name}
                </span>
                <span className="font-mono-ui text-[9.5px] font-bold tracking-[0.14em] text-[#5B606B]">
                  // {def.enName}
                </span>
              </div>
              <p className="mt-1.5 text-[13px] font-semibold leading-[1.52] text-[#2B2F38]">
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
                          color: def.tier === 'mythic' ? '#BE123C' : '#1D4ED8',
                          borderBottom:
                            def.tier === 'mythic'
                              ? '1.5px solid rgba(190,18,60,0.45)'
                              : '1.5px dotted rgba(29,78,216,0.45)',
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

            {/* RIGHT: Tier Ribbon Badge + Explicit Red Tradeoff / Penalty Callout */}
            <div className="relative z-10 flex shrink-0 flex-col justify-center gap-2 border-t border-[#181A1F]/12 px-4 py-3 sm:w-[218px] sm:border-l sm:border-t-0 sm:px-4 sm:py-3.5">
              {/* Slanted Tier Ribbon matching prototype's POSITIVE / OVERCLOCK / MYTHIC tags */}
              <div className="flex items-center gap-1">
                {def.tier === 'safe' && (
                  <>
                    <span
                      className="inline-flex items-center gap-1.5 bg-[#4D7C0F] px-3 py-1 text-[11px] font-black tracking-[0.08em] text-[#FFFFFF]"
                      style={{ clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)' }}
                    >
                      <Sparkles size={12} />
                      <span>{ui.checkpoint.tierSafe}</span>
                    </span>
                    <span className="h-[18px] w-[4px] bg-[#4D7C0F]" style={{ transform: 'skewX(-18deg)' }} />
                    <span className="h-[18px] w-[3px] bg-[#4D7C0F]/60" style={{ transform: 'skewX(-18deg)' }} />
                  </>
                )}
                {def.tier === 'overclock' && (
                  <>
                    <span
                      className="inline-flex items-center gap-1.5 bg-[#EA580C] px-3 py-1 text-[11px] font-black tracking-[0.08em] text-[#FFFFFF]"
                      style={{ clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)' }}
                    >
                      <Zap size={12} />
                      <span>{ui.checkpoint.tierOverclock}</span>
                    </span>
                    <span className="h-[18px] w-[4px] bg-[#EA580C]" style={{ transform: 'skewX(-18deg)' }} />
                    <span className="h-[18px] w-[3px] bg-[#EA580C]/60" style={{ transform: 'skewX(-18deg)' }} />
                  </>
                )}
                {def.tier === 'mythic' && (
                  <>
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-black tracking-[0.08em] text-[#FDE047]"
                      style={{
                        background: 'linear-gradient(120deg, #9F1239 0%, #BE123C 75%, #B45309 100%)',
                        clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
                      }}
                    >
                      <Crown size={12} />
                      <span>{ui.checkpoint.tierMythic}</span>
                    </span>
                    <span className="h-[18px] w-[4px] bg-[#BE123C]" style={{ transform: 'skewX(-18deg)' }} />
                    <span className="h-[18px] w-[3px] bg-[#F59E0B]" style={{ transform: 'skewX(-18deg)' }} />
                  </>
                )}
              </div>

              {/* Explicit Tradeoff / Penalty Pill */}
              {def.tradeoffText ? (
                <div className="flex flex-col gap-1">
                  <span
                    className="inline-flex w-fit items-center gap-1 bg-[#B91C1C] px-2 py-0.5 font-mono-ui text-[9.5px] font-black tracking-[0.1em] text-[#FFFFFF]"
                    style={{ clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)' }}
                  >
                    {def.tier === 'mythic' ? (
                      <ArrowDown size={11} strokeWidth={2.6} />
                    ) : (
                      <AlertTriangle size={11} strokeWidth={2.6} />
                    )}
                    <span>
                      {def.tier === 'mythic'
                        ? ui.checkpoint.penaltyBadge
                        : ui.checkpoint.tradeoffBadge}
                    </span>
                  </span>
                  <span className="text-[11.5px] font-bold leading-[1.38] text-[#991B1B]">
                    {renderHighlightedCopy(def.tradeoffText)}
                  </span>
                </div>
              ) : (
                <span className="font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#3F6212]">
                  ZERO PENALTY // SAFE
                </span>
              )}
            </div>
          </div>
          )}
        </ArkFrame>
      </button>

      {/* Instant 100% Opaque Vertical Portal Preview: Mythic Card(s) + Plugin(s) + Blessing + Penalty + Keywords */}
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
                    <Crown size={13} />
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

            {previewBlessing && (
              <div
                className="relative overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]"
                style={{ filter: 'drop-shadow(0 14px 26px rgba(24,26,31,0.26))' }}
              >
                <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
                  <span className="flex items-center gap-1.5 text-[12px] font-bold text-[#FFFDF8]">
                    <span
                      className="inline-block h-2.5 w-2.5"
                      style={{ backgroundColor: previewBlessing.accentColor }}
                    />
                    {previewBlessing.name}
                  </span>
                  <span className="font-mono-ui text-[8.5px] font-bold text-[#F0BE00]">
                    {ui.checkpoint.blessingPreviewTitle}
                  </span>
                </div>
                <p className="m-0 px-3 py-2 text-[11.5px] leading-[1.48] text-[#2B2F38]">
                  {renderHighlightedCopy(previewBlessing.description)}
                </p>
              </div>
            )}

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

function CompactOptionVisual({
  tier,
  iconKind,
  roll,
  size,
}: {
  tier: 'safe' | 'overclock' | 'mythic';
  iconKind: CheckpointIconKind;
  roll: CheckpointOptionRoll;
  size: number;
}) {
  return (
    <div
      className="relative flex shrink-0 items-center justify-center overflow-hidden"
      style={{ width: size, height: size }}
    >
      <div
        className="shrink-0"
        style={{ transform: `scale(${size / 78})`, transformOrigin: 'center center' }}
      >
        <OptionVisualShowcase tier={tier} iconKind={iconKind} roll={roll} />
      </div>
    </div>
  );
}

function CompactCheckpointUnresolved({
  options,
  pioneer,
  onChoose,
  isCompactLandscape,
}: {
  options: CheckpointOptionRoll[];
  pioneer: AncientPioneerDef;
  onChoose: (optionId: string) => void;
  isCompactLandscape: boolean;
}) {
  const { locale, ui } = useI18n();
  const hintText =
    locale === 'en' ? 'Tap a bar to choose' : '轻点横条直接选择';

  if (isCompactLandscape) {
    return (
      <div className="flex w-full flex-col items-center justify-center">
        {/* Top compact horizontal intro strip over full-bleed pioneer artwork */}
        <div
          data-intro-block
          className="flex w-full shrink-0 items-center gap-3 border-l-[3px] border-[#F0BE00] bg-[#FAF6EC]/90 px-3 py-1.5 shadow-sm backdrop-blur-[2px]"
        >
          <div className="w-[236px] shrink-0">
            <h1 className="m-0 line-clamp-1 font-display text-[18px] font-black leading-tight tracking-[0.04em] text-[#181A1F]">
              {ui.checkpoint.headerCode}
            </h1>
            <div className="mt-0.5 line-clamp-1 text-[10.5px] font-bold leading-tight text-[#4A4F5A]">
              {pioneer.name}{' '}
              <span className="font-mono-ui text-[9px] font-medium text-[#5B606B]">
                // {pioneer.code}
              </span>
            </div>
          </div>
          <p
            data-intro-body
            className="m-0 min-w-0 flex-1 line-clamp-2 border-l border-[#181A1F]/15 pl-3 text-[11.5px] font-medium leading-[1.35] text-[#2B2F38]"
          >
            {pioneer.quote}
          </p>
        </div>

        {/* Below: 3 vertical-stacked horizontal bars */}
        <div className="mt-2 flex w-full flex-col items-stretch gap-2">
          {options.map((opt, idx) => (
            <CheckpointChoiceCard
              key={opt.id}
              roll={opt}
              index={idx}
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
      {/* Compact readable cream scrim intro over full-bleed pioneer artwork */}
      <div
        data-intro-block
        className="w-full shrink-0 border-l-[3px] border-[#F0BE00] bg-[#FAF6EC]/90 px-3 py-2 shadow-sm backdrop-blur-[2px]"
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="m-0 shrink-0 font-display text-[20px] font-black leading-[1.2] tracking-[0.04em] text-[#181A1F]">
            {ui.checkpoint.headerCode}
          </h1>
          <span className="truncate font-mono-ui text-[9.5px] font-bold text-[#5B606B]">
            {pioneer.code}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-bold leading-tight">
          <span className="min-w-0 truncate text-[#181A1F]">{pioneer.name}</span>
          <span className="flex shrink-0 items-center gap-1 font-mono-ui text-[9px] font-bold text-[#5B606B]">
            <span className="inline-block h-1.5 w-1.5 shrink-0 bg-[#F0BE00]" />
            <span>{hintText}</span>
          </span>
        </div>
        <p
          data-intro-body
          className="m-0 mt-1.5 line-clamp-3 text-[13px] font-medium leading-[1.42] text-[#2B2F38]"
        >
          {pioneer.quote}
        </p>
      </div>

      <div className="mt-2.5 flex w-full shrink-0 flex-col items-stretch gap-2">
        {options.map((opt, idx) => (
          <CheckpointChoiceCard
            key={opt.id}
            roll={opt}
            index={idx}
            onChoose={onChoose}
            compact
          />
        ))}
      </div>
    </div>
  );
}

function CompactCheckpointResolved({
  resolvedDef,
  resolvedOutcome,
  onLeave,
  isCompactLandscape,
}: {
  resolvedDef?: CheckpointOptionDef;
  resolvedOutcome: string;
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
          <div className="inline-flex w-fit max-w-full items-center gap-1.5 border border-[#0D9488] bg-[#E8FBF5] px-2.5 py-1 text-[10.5px] font-black leading-tight text-[#0F766E]">
            <CheckCircle2 size={13} className="shrink-0" />
            <span className="line-clamp-2">{ui.checkpoint.resolvedNotice}</span>
          </div>
          <h1 className="m-0 line-clamp-2 text-[18px] font-black leading-tight text-[#181A1F]">
            {resolvedDef ? resolvedDef.name : ui.checkpoint.topTitle}
          </h1>
          {resolvedDef && (
            <div className="line-clamp-1 font-mono-ui text-[9.5px] font-bold tracking-[0.14em] text-[#D97706]">
              CONTRACT SEALED // {resolvedDef.enName}
            </div>
          )}
          <div className="border-l-[3px] border-[#F0BE00] bg-[#FAF6EC] px-3 py-2 text-[12.5px] font-semibold leading-[1.55] text-[#2B2F38]">
            <p className={`m-0 ${isCompactLandscape ? 'line-clamp-3' : 'line-clamp-5'}`}>
              {resolvedOutcome}
            </p>
          </div>
          <div data-primary-cta className="w-full flex justify-center">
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
 * Floor 00 Model Checkpoint (Ancient Pioneer 3-Choice Starting Blessing Screen)
 * Faithfully implements v5_01_checkpoint_ui_proto.png in sunlit warm-ivory Arknights design.
 */
export function CheckpointScreen({
  run,
  onChoose,
  onLeave,
}: {
  run: RunState;
  onChoose: (optionId: string) => void;
  onLeave: () => void;
}) {
  const { ui, tPioneer, tCheckpointOption, tCardDef, tRelic } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  if (!run.activeCheckpoint) return null;

  const cp = run.activeCheckpoint;
  const pioneer = tPioneer(cp.pioneerId);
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

  if (isCompact) {
    return (
      <div
        data-screen="checkpoint"
        className="ark-surface relative h-full min-h-0 w-full flex-1 overflow-hidden select-none flex flex-col"
      >
        <img
          data-screen-bg="true"
          src={pioneer.backdrop}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isCompactLandscape
              ? 'linear-gradient(to bottom, rgba(245,239,224,0.62) 0%, rgba(245,239,224,0.24) 38%, rgba(245,239,224,0.34) 100%)'
              : 'linear-gradient(to bottom, rgba(245,239,224,0.74) 0%, rgba(245,239,224,0.44) 25%, rgba(245,239,224,0.16) 52%, rgba(245,239,224,0.32) 100%)',
          }}
        />

        <RunTopBar
          run={run}
          title={ui.checkpoint.topTitle}
          enTitle="MODEL CHECKPOINT"
          accentColor={pioneer.accentColor}
        />

        <main
          className={`relative z-20 flex min-h-0 w-full flex-1 flex-col justify-center overflow-hidden pb-2 pt-2 ${
            isCompactLandscape ? 'px-4' : 'px-2.5'
          }`}
        >
          {resolvedOutcome ? (
            <CompactCheckpointResolved
              resolvedDef={resolvedDef}
              resolvedOutcome={resolvedOutcome}
              onLeave={onLeave}
              isCompactLandscape={isCompactLandscape}
            />
          ) : (
            <CompactCheckpointUnresolved
              options={cp.options}
              pioneer={pioneer}
              onChoose={onChoose}
              isCompactLandscape={isCompactLandscape}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <div data-screen="checkpoint" className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none">
      {/* Subtle sunlit architectural ambiance */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 22% 32%, rgba(240,190,0,0.12) 0%, transparent 48%), linear-gradient(125deg, #FAF6EC 0%, #F3ECDC 54%, #FAF6EC 100%)',
        }}
      />

      <RunTopBar
        run={run}
        title={ui.checkpoint.topTitle}
        enTitle="MODEL CHECKPOINT"
        accentColor={pioneer.accentColor}
      />

      <main className="relative z-20 mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 items-center justify-center overflow-y-auto overscroll-contain px-4 py-5 md:px-8">
        <div className="grid w-full grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* LEFT 5 COLS (~41%): Tall Sunlit Chamfered Ancient Pioneer Monolith Showcase */}
          <div className="ark-enter-left relative min-h-[320px] lg:col-span-5 lg:min-h-[580px]">
            <ArkFrame
              chamfer={{ tl: 0, tr: 22, br: 0, bl: 22 }}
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
                    'polygon(0 0, calc(100% - 21px) 0, 100% 21px, 100% 100%, 21px 100%, 0 calc(100% - 21px))',
                }}
              >
                <img
                  src={pioneer.backdrop}
                  alt={pioneer.name}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />

                {/* Top-left yellow corner triangle matching prototype */}
                <span
                  className="pointer-events-none absolute left-0 top-0 z-10 h-[44px] w-[44px] bg-[#F0BE00]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
                />

                {/* Origin badge ribbon */}
                <div className="absolute left-6 top-4 z-10 flex items-center shadow-md">
                  <span
                    className="flex h-[26px] items-center bg-[#181A1F] px-3.5 font-mono-ui text-[10.5px] font-black tracking-[0.18em] text-[#F0BE00]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
                  >
                    {pioneer.code}
                  </span>
                </div>

                {/* Bottom atmospheric scrim with Pioneer Name + Quote */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(20,22,28,0.88) 0%, rgba(20,22,28,0.52) 55%, transparent 100%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-[#FFFDF8]">
                  <div className="flex items-center gap-2 font-mono-ui text-[9.5px] font-bold tracking-[0.2em] text-[#F0BE00]">
                    <span>///</span>
                    <span>{pioneer.eraTag}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <h2 className="text-[26px] font-black tracking-[0.06em]">{pioneer.name}</h2>
                    <span className="font-mono-ui text-[12px] font-bold tracking-[0.16em] text-[#FFFDF8]/72">
                      {pioneer.enName}
                    </span>
                  </div>
                  <p className="mt-2 border-l-[2.5px] border-[#F0BE00] pl-3 text-[12.5px] font-medium leading-[1.68] text-[#FFFDF8]/92">
                    {pioneer.quote}
                  </p>
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* RIGHT 7 COLS (~59%): ANCIENT PIONEER // SELECT 1 BLESSING 3-Choice Dossier */}
          <div className="ark-enter-right ark-delay-1 flex flex-col justify-between gap-4 lg:col-span-7">
            <div>
              {/* Prototype Header Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-[2px] border-[#181A1F]/16 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-5 w-[5px] bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
                    <span className="inline-block h-5 w-[5px] bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
                    <span className="inline-block h-5 w-[5px] bg-[#F0BE00]/65" style={{ transform: 'skewX(-22deg)' }} />
                  </span>
                  <h1 className="font-display text-[22px] font-black tracking-[0.06em] text-[#181A1F] md:text-[26px]">
                    {ui.checkpoint.headerCode}
                  </h1>
                  <span className="font-mono-ui text-[12px] font-bold tracking-[0.12em] text-[#4A4F5A]">
                    // {ui.checkpoint.headerPrompt}
                  </span>
                </div>

                {/* Right decorative obsidian diagonal micro-stripes */}
                <div className="hidden items-center gap-1 sm:flex">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span
                      key={i}
                      className="h-[10px] w-[4px] bg-[#181A1F]/70"
                      style={{ transform: 'skewX(-26deg)' }}
                    />
                  ))}
                </div>
              </div>

              {!resolvedOutcome ? (
                <div className="mt-3 flex flex-col gap-3.5">
                  <div className="flex items-center gap-2 font-mono-ui text-[10.5px] font-bold tracking-[0.1em] text-[#5B606B]">
                    <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                    <span>{ui.checkpoint.hoverInspectHint}</span>
                  </div>

                  {cp.options.map((opt, idx) => (
                    <CheckpointChoiceCard
                      key={opt.id}
                      roll={opt}
                      index={idx}
                      onChoose={onChoose}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-5">
                  <ArkFrame
                    chamfer={{ tl: 14, tr: 0, br: 14, bl: 0 }}
                    fill="#FFFDF8"
                    stroke="#181A1F"
                    strokeWidth={1.8}
                    shadow="drop-shadow(0 16px 32px rgba(24,26,31,0.14))"
                    className="w-full"
                  >
                    <div className="flex flex-col gap-5 p-6 md:p-8">
                      <div className="inline-flex w-fit items-center gap-2 border border-[#0D9488] bg-[#E8FBF5] px-3.5 py-1.5 text-xs font-black text-[#0F766E]">
                        <CheckCircle2 size={15} />
                        <span>{ui.checkpoint.resolvedNotice}</span>
                      </div>

                      {resolvedDef && (
                        <div>
                          <div className="font-mono-ui text-[10.5px] font-bold tracking-[0.18em] text-[#D97706]">
                            CONTRACT SEALED // {resolvedDef.enName}
                          </div>
                          <h3 className="mt-1 text-[26px] font-black tracking-[0.04em] text-[#181A1F]">
                            {resolvedDef.name}
                          </h3>
                        </div>
                      )}

                      <div className="border-l-[3.5px] border-[#F0BE00] bg-[#FAF6EC] px-4 py-3.5 text-[14.5px] font-semibold leading-[1.76] text-[#2B2F38]">
                        {resolvedOutcome}
                      </div>

                      {/* If Mythic card(s) were granted, showcase them gloriously! */}
                      {resolvedRoll?.cardIds && resolvedRoll.cardIds.length > 0 && (
                        <div className="flex flex-wrap items-center justify-center gap-5 border-y border-[#181A1F]/12 py-4">
                          {resolvedRoll.cardIds.map((cid) => (
                            <CardView key={cid} defId={cid} scale={0.76} playable={false} />
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end pt-2">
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

            {/* Bottom-right architectural hazard stripe accent matching v5_01_checkpoint_ui_proto.png */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <span className="h-[2px] flex-1 bg-[#181A1F]/14" />
              <div className="flex items-center gap-1.5">
                {Array.from({ length: 7 }).map((_, i) => (
                  <span
                    key={i}
                    className="h-[14px] w-[7px]"
                    style={{
                      transform: 'skewX(-24deg)',
                      backgroundColor: i % 2 === 0 ? '#F0BE00' : '#181A1F',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

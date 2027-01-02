import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Info, RefreshCw, Sparkles, X } from 'lucide-react';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { extractReferencedCards, resolveCard } from '../engine/data/cards';
import { extractCardKeywords } from '../engine/data/keywords';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { RewardState } from '../engine/types';
import { useI18n } from '../i18n';
import { computeBalancedCardLayout, splitIntoBalancedRows } from '../ui/cardSelection';
import { isFinePointer } from '../ui/pointerEnv';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import {
  buildCardStatusBadges,
  canPreviewCardUpgrade,
  CARD_BASE_H,
  CARD_BASE_W,
  CARD_STICKER_RIGHT_BLEED_SIDE,
  CARD_STICKER_RIGHT_BLEED_TOP,
  CARD_STICKER_TOP_BLEED,
  CardDetailPanels,
  CardView,
  RefinePreviewToggle,
} from './CardView';
import { ShardIcon } from './EditorialDecor';
import { FitStage } from './FitStage';
import { RelicBadge } from './GameArtUI';
import { SettingsButton } from './SettingsButton';

function FocusCornerTriangles({ active, size = 14 }: { active: boolean; size?: number }) {
  if (!active) return null;
  const s = `${size}px`;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-2 z-20">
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

function FlatRewardButton({
  fill,
  textColor,
  onClick,
  disabled = false,
  icon,
  children,
  className = '',
  contentClassName,
}: {
  fill: string;
  textColor: string;
  onClick?: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`touch-safe-button inline-flex min-w-0 cursor-pointer items-center justify-center transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0 ${className}`}
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill={disabled ? '#D6D3C9' : fill}
        stroke={disabled ? '#8B8E94' : '#181A1F'}
        strokeWidth={1.8}
        className="h-full w-full"
      >
        <span
          className={
            contentClassName ??
            'flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-5 text-[12.5px] font-black tracking-[0.06em]'
          }
          style={{ color: disabled ? '#6B7280' : textColor }}
        >
          {icon}
          <span>{children}</span>
        </span>
      </ArkFrame>
    </button>
  );
}

export function RewardModal({
  reward,
  gold,
  freeReroll = false,
  noSkipGold = false,
  disableSkip = false,
  onPickCard,
  onSkipCards,
  onReroll,
  onClaimRelic,
  onPickBossRelic,
  onContinue,
}: {
  reward: RewardState;
  gold: number;
  freeReroll?: boolean;
  noSkipGold?: boolean;
  disableSkip?: boolean;
  onPickCard: (defId: string) => void;
  onSkipCards: () => void;
  onReroll: () => void;
  onClaimRelic: () => void;
  onPickBossRelic?: (relicId: string) => void;
  onContinue: () => void;
}) {
  const { locale, ui, cardNameToId, tRelic, tCard, tKeywords } = useI18n();
  const { isCompact, width, height } = useViewportSize();
  const isShortDesktop = !isCompact && (width < 1024 || height < 520);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [inspectCardId, setInspectCardId] = useState<string | null>(null);
  const [inspectPreviewUpgraded, setInspectPreviewUpgraded] = useState(false);
  const [inspectRelicId, setInspectRelicId] = useState<string | null>(null);
  useEffect(() => {
    setHoveredCardId(null);
  }, [reward.cardChoices]);
  useEffect(() => {
    setInspectPreviewUpgraded(
      Boolean(inspectCardId && reward.upgradedChoiceIds?.includes(inspectCardId))
    );
  }, [inspectCardId, reward.upgradedChoiceIds]);
  const isEn = locale === 'en';
  const relic = reward.relicId ? tRelic(reward.relicId) : null;
  const relicPal = relic ? RELIC_RARITY_COLOR[relic.rarity] : null;
  const rerollsLeft = reward.rerollsRemaining ?? (reward.rerollUsed ? 0 : 1);
  const isBoss = Boolean(reward.isBossReward);
  const hasEliteRelic = Boolean(relic && relicPal && !isBoss);
  const isUnclaimedEliteRelic = hasEliteRelic && !reward.relicClaimed;
  const isVoluntaryBossRarityElite = isUnclaimedEliteRelic && relic?.rarity === 'boss';
  const bossChoices = reward.bossRelicChoices ?? [];
  const nextAct = reward.nextActNumber ?? 2;
  const nextActDef = getActDef(nextAct);

  const compactTitle = isBoss
    ? isEn
      ? `Act ${Math.max(1, nextAct - 1)} Boss Spoils`
      : `第 ${Math.max(1, nextAct - 1)} 章首领战利品`
    : hasEliteRelic
      ? isEn
        ? 'Red Team Spoils'
        : '红队战利品'
      : ui.reward.title;
  const bossBadgeText = isEn
    ? `ACT ${Math.max(1, nextAct - 1)} / ${TOTAL_ACTS} CLEARED`
    : `第 ${Math.max(1, nextAct - 1)} / ${TOTAL_ACTS} 章首领已击败`;
  const bossLabelText = reward.relicClaimed
    ? isEn
      ? 'OVERCLOCK PLUGIN CLAIMED'
      : '已装配过载插件'
    : isEn
      ? 'OPTIONAL: PICK 1 OVERCLOCK PLUGIN'
      : '自愿三选一 · 过载插件（可跳过）';
  const continueLabel = isBoss
    ? isEn
      ? `Advance to Act ${nextAct} (Full HP Restore) →`
      : `进入${nextActDef.name}（补满生命值）→`
    : isUnclaimedEliteRelic && relic && !isVoluntaryBossRarityElite
      ? isEn
        ? `Collect "${relic.name}" & Return →`
        : `收取「${relic.name}」并返回路线 →`
      : `${ui.common.returnToRoute} →`;
  const directReturnLabel = isBoss
    ? isEn
      ? `Skip cards & enter Act ${nextAct} (Full HP Restore) →`
      : `直接进入${nextActDef.name}（补满生命值）→`
    : isVoluntaryBossRarityElite
      ? isEn
        ? 'Skip All & Return →'
        : '跳过全部奖励返回 →'
      : isUnclaimedEliteRelic
        ? isEn
          ? 'Skip Cards & Collect Plugin →'
          : '跳过选牌并收取插件 →'
        : ui.reward.returnDirect;
  const skipLabel = disableSkip
    ? isEn
      ? 'Cannot Skip (Tithe)'
      : '什一税不可跳过'
    : noSkipGold
      ? isEn
        ? 'Skip (+0 Gold)'
        : '跳过 (+0 金币)'
      : ui.reward.skipBtn;
  const rerollLabel = freeReroll
    ? `${ui.reward.rerollFreeBtn}${rerollsLeft > 1 ? ` (${rerollsLeft})` : ''}`
    : ui.reward.rerollBtn;

  const isCardFocused = (defId: string) => hoveredCardId === defId;

  // Flat geometric corner planes + crosshair registration ticks (1:1 matching proto_v2_reward_desktop.png)
  const backgroundDecor = (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Top-left obsidian/slate right triangle (obsidian black pairs with bottom-right yellow for elite spoils) */}
      <div
        className={`absolute left-0 top-0 h-[110px] w-[110px] lg:h-[180px] lg:w-[180px] ${
          hasEliteRelic ? 'bg-[#181A1F]/88' : 'bg-[#64748B]/78'
        }`}
        style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
      {hasEliteRelic && (
        <div
          className="absolute left-0 top-0 h-[132px] w-[132px] bg-[#F0BE00]/90 lg:h-[214px] lg:w-[214px]"
          style={{ clipPath: 'polygon(100% 0, 0 100%, 0 calc(100% - 10px), calc(100% - 10px) 0)' }}
        />
      )}
      {/* Bottom-right tactical yellow right triangle */}
      <div
        className="absolute bottom-0 right-0 h-[120px] w-[120px] bg-[#F0BE00] lg:h-[210px] lg:w-[210px]"
        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
      {/* Corner crosshair registration ticks */}
      {[
        'left-4 top-[72px] lg:left-7 lg:top-[82px]',
        'right-4 top-[72px] lg:right-7 lg:top-[82px]',
        'left-4 bottom-5 lg:left-7 lg:bottom-8',
        'right-4 bottom-5 lg:right-7 lg:bottom-8',
      ].map((pos, idx) => (
        <svg
          key={idx}
          viewBox="0 0 16 16"
          width={14}
          height={14}
          className={`absolute ${pos}`}
          stroke="#181A1F"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        >
          <path d="M8 0v16M0 8h16" />
        </svg>
      ))}
    </div>
  );

  const renderLootChips = (chipHeight: string, compactMode = false) => (
    <ArkFrame
      chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
      fill={reward.goldClaimed ? '#E5DFD0' : '#F0BE00'}
      stroke="#181A1F"
      strokeWidth={1.8}
      className={`${chipHeight} shrink-0`}
    >
      <span
        className={`flex h-full items-center gap-1.5 whitespace-nowrap font-display font-black text-[#181A1F] ${
          compactMode ? 'px-2.5 text-[11px]' : 'px-4 text-[13px]'
        }`}
      >
        <ShardIcon size={compactMode ? 13 : 15} />
        <span>{ui.reward.goldLoot(reward.gold)}</span>
        {reward.goldClaimed && (
          <span className="font-sans text-[9.5px] font-bold text-[#4A4F5A]">
            {ui.reward.claimedTag}
          </span>
        )}
      </span>
    </ArkFrame>
  );

  const renderEliteRelicBanner = (mode: 'desktop' | 'short' | 'compact') => {
    if (!relic || !relicPal || isBoss) return null;
    const isShort = mode === 'short';
    const isMobile = mode === 'compact';
    const isOverclock = relic.rarity === 'boss';

    if (reward.relicClaimed) {
      return (
        <div
          data-elite-relic-banner="true"
          data-elite-relic-state="claimed"
          className={`w-full ${isMobile ? '' : 'max-w-[920px]'}`}
        >
          <ArkFrame
            chamfer={{ tl: 12, tr: 4, br: 12, bl: 4 }}
            fill="#FAF6EC"
            stroke="#181A1F"
            strokeWidth={1.7}
            cornerAccent="yellow-bottom"
            strokeOnTop
            className="w-full"
          >
            <div
              className={`flex w-full items-center justify-between ${
                isMobile
                  ? 'gap-2 px-3 py-1.5 pb-2'
                  : isShort
                    ? 'gap-2.5 px-3.5 py-1.5 pb-2'
                    : 'gap-3.5 px-4 py-2.5 pb-3'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex shrink-0 items-center gap-1"
                >
                  <span
                    className="inline-block h-4 w-[5px] bg-[#F0BE00]"
                    style={{ transform: 'skewX(-22deg)' }}
                  />
                  <span
                    className="inline-block h-4 w-[3px] bg-[#181A1F]"
                    style={{ transform: 'skewX(-22deg)' }}
                  />
                </span>
                <RelicBadge
                  relicId={relic.id}
                  size={isMobile ? 24 : isShort ? 26 : 36}
                  showTooltip={false}
                />
                <div className="min-w-0 flex-1 text-left">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`truncate font-black text-[#181A1F] ${
                        isMobile ? 'text-[11.5px]' : isShort ? 'text-[11.5px]' : 'text-[14px]'
                      }`}
                    >
                      {relic.name}
                    </span>
                    <span
                      className="shrink-0 px-2 py-[1px] font-mono-ui text-[8px] font-black"
                      style={{
                        backgroundColor: relicPal.bg,
                        color: relicPal.text,
                        border: `1px solid ${relicPal.border}`,
                        clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)',
                      }}
                    >
                      {ui.relicRarities[relic.rarity]}
                    </span>
                  </div>
                  {!isMobile && (
                    <p
                      className={`m-0 mt-0.5 text-[#3F4450] ${
                        isShort ? 'line-clamp-1 text-[10px]' : 'line-clamp-1 text-[11.5px]'
                      }`}
                    >
                      {relic.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 bg-[#181A1F] font-mono-ui font-black tracking-[0.06em] text-[#F0BE00] ${
                    isMobile ? 'px-2.5 py-1 text-[9.5px]' : 'px-3.5 py-1 text-[10.5px]'
                  }`}
                  style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
                >
                  <Check size={isMobile ? 11 : 13} strokeWidth={3} />
                  <span>{isEn ? 'EQUIPPED' : '已装配插件'}</span>
                </span>
                {isMobile && (
                  <button
                    type="button"
                    data-reward-relic-info={relic.id}
                    onClick={() => setInspectRelicId(relic.id)}
                    aria-label={isEn ? 'Plugin details' : '查看插件详情'}
                    className="touch-safe-button ark-chamfer-sm flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F]"
                  >
                    <Info size={13} strokeWidth={2.4} />
                  </button>
                )}
              </div>
            </div>
          </ArkFrame>
        </div>
      );
    }

    if (isMobile) {
      return (
        <div
          data-elite-relic-banner="true"
          data-elite-relic-state="unclaimed"
          className="w-full"
        >
          <ArkFrame
            chamfer={{ tl: 12, tr: 4, br: 12, bl: 4 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={1.8}
            cornerAccent="yellow-tl-stripes"
            strokeOnTop
            shadow="drop-shadow(0 6px 14px rgba(24,26,31,0.16))"
            className="w-full"
          >
            <div className="flex w-full items-center gap-1.5 py-1.5 pl-4 pr-2 text-left">
              <RelicBadge relicId={relic.id} size={30} showTooltip={false} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <svg viewBox="0 0 10 12" width={7} height={9} className="shrink-0">
                    <polygon points="0,0 10,6 0,12" fill="#F0BE00" stroke="#181A1F" strokeWidth="1" />
                  </svg>
                  <span className="truncate text-[11.5px] font-black text-[#181A1F]">
                    {relic.name}
                  </span>
                  <span
                    className="shrink-0 px-1.5 font-mono-ui text-[7.5px] font-black"
                    style={{
                      backgroundColor: relicPal.bg,
                      color: relicPal.text,
                      border: `1px solid ${relicPal.border}`,
                      clipPath: 'polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%)',
                    }}
                  >
                    {ui.relicRarities[relic.rarity]}
                  </span>
                </div>
                <p className="m-0 mt-0.5 truncate text-[9.5px] text-[#3F4450]">
                  {relic.description}
                </p>
              </div>
              <button
                type="button"
                data-elite-relic-claim={relic.id}
                onClick={onClaimRelic}
                className="touch-safe-button flex h-8 shrink-0 cursor-pointer items-center gap-1 bg-[#181A1F] px-3 font-mono-ui text-[10.5px] font-black tracking-[0.04em] text-[#F0BE00]"
                style={{ clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)' }}
              >
                <svg viewBox="0 0 10 12" width={7} height={8} className="shrink-0">
                  <polygon points="0,0 10,6 0,12" fill="#F0BE00" />
                </svg>
                <span>{isEn ? 'CLAIM' : '拾取'}</span>
              </button>
              <button
                type="button"
                data-reward-relic-info={relic.id}
                onClick={() => setInspectRelicId(relic.id)}
                aria-label={isEn ? 'Plugin details' : '查看插件详情'}
                className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center bg-[#FAF6EC] text-[#181A1F]"
                style={{
                  clipPath: 'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
                  boxShadow: 'inset 0 0 0 1.5px #181A1F',
                }}
              >
                <Info size={14} strokeWidth={2.4} />
              </button>
            </div>
          </ArkFrame>
        </div>
      );
    }

    return (
      <button
        type="button"
        data-elite-relic-banner="true"
        data-elite-relic-state="unclaimed"
        data-elite-relic-claim={relic.id}
        onClick={onClaimRelic}
        className="group relative w-full max-w-[920px] shrink-0 cursor-pointer text-left transition-transform duration-150 hover:-translate-y-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 16, tr: 6, br: 16, bl: 6 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={2}
          cornerAccent="yellow-tl-stripes"
          strokeOnTop
          shadow="drop-shadow(0 10px 22px rgba(24,26,31,0.18))"
          className="w-full"
        >
          <div
            className={`relative flex w-full flex-col ${
              isShort ? 'py-1.5 pl-7 pr-4' : 'py-3 pl-8 pr-5'
            }`}
          >
            {/* Subtle yellow triangle wedge accent anchored at bottom-right inside frame */}
            <svg
              aria-hidden="true"
              viewBox="0 0 22 22"
              width={isShort ? 16 : 22}
              height={isShort ? 16 : 22}
              className="pointer-events-none absolute bottom-0 right-0"
            >
              <polygon points="22,0 22,22 0,22" fill="#F0BE00" />
            </svg>

            <div
              className={`flex flex-wrap items-center gap-2 ${
                isShort ? 'mb-1' : 'mb-2'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 bg-[#181A1F] font-mono-ui font-black tracking-[0.12em] text-[#F0BE00] ${
                  isShort ? 'py-0.5 pl-2.5 pr-3.5 text-[9px]' : 'py-0.5 pl-3 pr-4 text-[10px]'
                }`}
                style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
              >
                <svg viewBox="0 0 10 12" width={7} height={9} className="shrink-0">
                  <polygon points="0,0 10,6 0,12" fill="#F0BE00" />
                </svg>
                <span>
                  {isEn
                    ? 'STEP 01 // UNCLAIMED PLUGIN'
                    : 'STEP 01 // 红队插件待拾取'}
                </span>
              </span>
              <span aria-hidden="true" className="flex items-center gap-1">
                <span
                  className="inline-block h-[4px] w-6 bg-[#F0BE00]"
                  style={{ transform: 'skewX(-24deg)' }}
                />
                <span
                  className="inline-block h-[4px] w-2.5 bg-[#181A1F]"
                  style={{ transform: 'skewX(-24deg)' }}
                />
                <span
                  className="inline-block h-[4px] w-1.5 bg-[#181A1F]/40"
                  style={{ transform: 'skewX(-24deg)' }}
                />
              </span>
              {isOverclock && (
                <span
                  className="bg-[#F0BE00] px-2.5 py-[1px] font-mono-ui text-[8.5px] font-black tracking-[0.08em] text-[#181A1F]"
                  style={{ clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)' }}
                >
                  {ui.reward.bossRelicWarning}
                </span>
              )}
            </div>

            <div className={`flex items-center ${isShort ? 'gap-2.5' : 'gap-4'}`}>
              <span className="pointer-events-none shrink-0">
                <RelicBadge
                  relicId={relic.id}
                  size={isShort ? 32 : 50}
                  showTooltip={false}
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-black text-[#181A1F] ${
                      isShort ? 'text-[12.5px]' : 'text-[16.5px]'
                    }`}
                  >
                    {relic.name}
                  </span>
                  <span
                    className="shrink-0 px-2 py-[1px] font-mono-ui text-[8.5px] font-black"
                    style={{
                      backgroundColor: relicPal.bg,
                      color: relicPal.text,
                      border: `1px solid ${relicPal.border}`,
                      clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)',
                    }}
                  >
                    {ui.relicRarities[relic.rarity]}
                  </span>
                </div>
                <p
                  className={`m-0 mt-0.5 text-[#2B2F38] ${
                    isShort
                      ? 'line-clamp-1 text-[10px]'
                      : 'text-[12.5px] leading-snug'
                  }`}
                >
                  {relic.description}
                </p>
              </div>
              <div
                className={`shrink-0 transition-transform duration-150 group-hover:scale-[1.03] ${
                  isShort ? 'h-[36px] min-w-[132px]' : 'h-[48px] min-w-[172px]'
                }`}
              >
                <ArkFrame
                  shape="bevel-nav"
                  fill="#181A1F"
                  stroke="#181A1F"
                  strokeWidth={1.8}
                  cornerAccent="bevel-nav-yellow"
                  className="h-full w-full"
                >
                  <span
                    className={`flex h-full w-full items-center justify-between gap-2 whitespace-nowrap font-black tracking-[0.06em] text-[#F0BE00] ${
                      isShort ? 'pl-5 pr-2 text-[11px]' : 'pl-7 pr-2.5 text-[13.5px]'
                    }`}
                  >
                    <span>{isEn ? 'CLAIM PLUGIN' : '拾取插件'}</span>
                    <span
                      className={`flex shrink-0 items-center justify-center bg-[#F0BE00] text-[#181A1F] ${
                        isShort ? 'h-5 w-5' : 'h-6 w-6'
                      }`}
                    >
                      <svg viewBox="0 0 10 12" width={isShort ? 7 : 8} height={isShort ? 9 : 10}>
                        <polygon points="1,1 9,6 1,11" fill="#181A1F" />
                      </svg>
                    </span>
                  </span>
                </ArkFrame>
              </div>
            </div>
          </div>
        </ArkFrame>
      </button>
    );
  };

  const hasAnyChoiceAffix = reward.cardChoices.some(
    (id) => (reward.cardChoiceAffixes?.[id]?.length ?? 0) > 0
  );
  const hasSideChoiceAffix = reward.cardChoices.some(
    (id) => (reward.cardChoiceAffixes?.[id]?.length ?? 0) > 3
  );

  const renderRewardGrid = (extraClass = '') => {
    const n = Math.max(1, reward.cardChoices.length);
    const bossReserve =
      isBoss && bossChoices.length > 0 ? (reward.relicClaimed ? 36 : 156) : 0;
    const eliteReserve = hasEliteRelic ? (reward.relicClaimed ? 46 : 78) : 0;
    const availW = Math.min(520, width - 20) - 12 - (hasSideChoiceAffix ? 18 : hasAnyChoiceAffix ? 8 : 0);
    const availH = Math.max(180, height - 224 - bossReserve - eliteReserve);
    const layout = computeBalancedCardLayout({
      count: n,
      availableWidth: availW,
      availableHeight: availH,
      isPortrait: true,
      maxColsPortrait: 3,
      colGap: n <= 3 ? 6 : 10,
      rowGap: 10,
      extraRowHeight: 38 + (hasAnyChoiceAffix ? 22 : 0),
      minScale: 0.28,
      maxScale: n === 4 ? 0.56 : 0.48,
    });
    const cardRows = splitIntoBalancedRows(reward.cardChoices, layout.rowCounts);
    const pickLabel = isEn ? 'PICK' : '选择';
    const hintText = isEn
      ? 'Tap card to zoom · Tap button below to pick'
      : '轻点卡牌放大查看 · 点下方选择按钮拿取';

    return (
      <div className={`flex flex-col items-center gap-1.5 ${extraClass}`}>
        <div
          className="flex w-full flex-col items-center px-1 pb-1 pt-2"
          style={{ gap: `${layout.rowGap}px` }}
        >
          {cardRows.map((rowIds, rowIdx) => (
            <div
              key={rowIdx}
              data-reward-card-row
              className="flex w-full flex-nowrap items-end justify-center"
              style={{ gap: `${layout.colGap}px` }}
            >
              {rowIds.map((defId) => {
                const focused = isCardFocused(defId);
                const upgraded = Boolean(reward.upgradedChoiceIds?.includes(defId));
                const affixes = reward.cardChoiceAffixes?.[defId];
                return (
                  <div
                    key={defId}
                    data-reward-card
                    className={`relative flex min-w-0 flex-col items-start gap-1.5 transition-transform duration-150 ${
                      focused ? '-translate-y-0.5' : ''
                    }`}
                  >
                    <div className="relative">
                      <FocusCornerTriangles active={focused} size={9} />
                      <CardView
                        instance={{ uid: 'rew_' + defId, defId, upgraded, affixes }}
                        scale={layout.scale}
                        nativeTitle={false}
                        playable
                        showKeywords
                        onClick={() => setInspectCardId(defId)}
                      />
                    </div>
                    <button
                      type="button"
                      data-reward-pick={defId}
                      onClick={() => onPickCard(defId)}
                      style={{ width: `${Math.round(CARD_BASE_W * layout.scale)}px` }}
                      className="touch-safe-button cursor-pointer transition-transform active:scale-[0.97]"
                    >
                      <ArkFrame
                        chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
                        fill="#181A1F"
                        stroke="#181A1F"
                        strokeWidth={1.6}
                        cornerAccent="yellow-br"
                        className="h-8 w-full"
                      >
                        <span className="flex h-full w-full items-center justify-center font-mono-ui text-[11px] font-black tracking-[0.08em] text-[#F0BE00]">
                          ▸ {pickLabel}
                        </span>
                      </ArkFrame>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="font-mono-ui text-[9px] font-bold tracking-[0.06em] text-[#5C6D82]">
          {hintText}
        </div>
      </div>
    );
  };

  const inspectModal =
    inspectCardId &&
    typeof document !== 'undefined' &&
    (() => {
      const canToggleUpgrade = canPreviewCardUpgrade({ defId: inspectCardId });
      const upgraded = canToggleUpgrade
        ? inspectPreviewUpgraded
        : Boolean(reward.upgradedChoiceIds?.includes(inspectCardId));
      const affixes = reward.cardChoiceAffixes?.[inspectCardId];
      const rawCard = resolveCard({
        uid: `rew_insp_${inspectCardId}`,
        defId: inspectCardId,
        upgraded,
        affixes,
      });
      const resolved = tCard(rawCard);
      const cardStatuses = buildCardStatusBadges({
        resolved,
        displayCost: resolved.cost,
        thinkReady: false,
        isEn,
        uiCard: ui.card,
      });
      const keywords = extractCardKeywords(resolved, tKeywords(), isEn);
      const referencedCards = extractReferencedCards(resolved, cardNameToId);
      const hasDetails = cardStatuses.length > 0 || keywords.length > 0 || referencedCards.length > 0;
      const isLandscapeModal = width > height;
      const inspectAffixCount = affixes?.length ?? 0;
      const effW =
        CARD_BASE_W +
        (inspectAffixCount > 3
          ? CARD_STICKER_RIGHT_BLEED_SIDE
          : inspectAffixCount > 0
            ? CARD_STICKER_RIGHT_BLEED_TOP
            : 0);
      const effH = CARD_BASE_H + (inspectAffixCount > 0 ? CARD_STICKER_TOP_BLEED : 0);
      const toggleReserve = canToggleUpgrade ? 34 : 0;
      const modalScale = isLandscapeModal
        ? Math.min(0.84, (height - 56 - toggleReserve) / effH, (width * 0.42) / effW)
        : Math.min(0.9, (height * 0.44 - toggleReserve * 0.4) / effH, (width - 56) / effW);
      const refineToggleNode = canToggleUpgrade ? (
        <RefinePreviewToggle
          compact
          checked={upgraded}
          onToggle={() => setInspectPreviewUpgraded((v) => !v)}
          dataAttr={{ 'data-reward-refine-toggle': 'true' }}
        />
      ) : null;

      const actionButtons = (
        <div className="flex w-full shrink-0 items-center gap-2">
          <button
            type="button"
            data-reward-inspect-pick={inspectCardId}
            onClick={() => {
              const id = inspectCardId;
              setInspectCardId(null);
              onPickCard(id);
            }}
            className="touch-safe-button flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] px-3 text-xs font-black tracking-[0.06em] text-[#F0BE00]"
          >
            <span>▸ {isEn ? 'SELECT CARD' : '选择此卡'}</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectCardId(null)}
            className="touch-safe-button h-10 shrink-0 cursor-pointer border border-[#181A1F]/40 bg-[#FFFDF8] px-3 text-xs font-bold text-[#181A1F]"
          >
            {ui.common.close}
          </button>
        </div>
      );

      return createPortal(
        <div
          data-reward-inspect-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[#181A1F]/58 p-3 backdrop-blur-xs"
          onClick={() => setInspectCardId(null)}
        >
          {isLandscapeModal ? (
            <div
              className="flex max-h-[calc(100dvh-20px)] w-full max-w-[680px] flex-row items-stretch gap-3 border-2 border-[#181A1F] bg-[#FAF6EC] p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 flex-col items-center justify-center gap-2">
                <CardView
                  instance={{ uid: `rew_insp_${inspectCardId}`, defId: inspectCardId, upgraded, affixes }}
                  scale={modalScale}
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
                    {isEn ? 'CARD PREVIEW' : '卡牌详情预览'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectCardId(null)}
                    aria-label={ui.common.close}
                    className="touch-safe-button flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FFFDF8] text-[#181A1F]"
                  >
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>
                <div className="game-scroll min-h-0 flex-1 overflow-y-auto pr-1">
                  {hasDetails ? (
                    <CardDetailPanels
                      cardStatuses={cardStatuses}
                      keywords={keywords}
                      referencedCards={referencedCards}
                      compact
                    />
                  ) : (
                    <p className="m-0 py-6 text-center text-[11.5px] font-medium text-[#5B606B]">
                      {isEn ? 'No extra affixes or keywords.' : '无附加词条或关键词说明。'}
                    </p>
                  )}
                </div>
                {actionButtons}
              </div>
            </div>
          ) : (
            <div
              className="flex max-h-[calc(100dvh-24px)] w-full max-w-[340px] flex-col items-center gap-2 overflow-hidden border-2 border-[#181A1F] bg-[#FAF6EC] p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex w-full shrink-0 items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono-ui text-[10px] font-black tracking-[0.12em] text-[#181A1F]">
                  <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                  {isEn ? 'CARD PREVIEW' : '卡牌详情预览'}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectCardId(null)}
                  aria-label={ui.common.close}
                  className="touch-safe-button flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FFFDF8] text-[#181A1F]"
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1.5">
                <CardView
                  instance={{ uid: `rew_insp_${inspectCardId}`, defId: inspectCardId, upgraded, affixes }}
                  scale={modalScale}
                  playable
                  disabled={false}
                  showKeywords={false}
                  nativeTitle={false}
                />
                {refineToggleNode}
              </div>
              {hasDetails && (
                <div className="game-scroll min-h-0 w-full flex-1 overflow-y-auto pr-0.5">
                  <CardDetailPanels
                    cardStatuses={cardStatuses}
                    keywords={keywords}
                    referencedCards={referencedCards}
                    compact
                  />
                </div>
              )}
              <div className="mt-1 w-full shrink-0">{actionButtons}</div>
            </div>
          )}
        </div>,
        document.body
      );
    })();

  const renderDoneHint = (inline = false) => {
    if (isUnclaimedEliteRelic && relic) {
      const msg = isVoluntaryBossRarityElite
        ? isEn
          ? `Overclock plugin "${relic.name}" unclaimed — leaving now will forfeit it!`
          : `过载插件「${relic.name}」尚未拾取 — 直接返回路线将放弃该插件！`
        : isEn
          ? `Red Team plugin "${relic.name}" unclaimed — click above to equip, or collect & return below.`
          : `红队插件「${relic.name}」尚未拾取 — 点击上方卡片装配，或点击下方按钮一并收取并返回。`;
      return (
        <div data-elite-unclaimed-alert="true" className={inline ? 'min-w-0 flex-1' : 'w-full'}>
          <ArkFrame
            chamfer={{ tl: 10, tr: 4, br: 10, bl: 4 }}
            fill="#181A1F"
            stroke="#F0BE00"
            strokeWidth={1.6}
            cornerAccent="yellow-tl-stripes"
            strokeOnTop
            className="w-full"
          >
            <div
              className={`flex w-full items-center justify-center gap-2 ${
                inline ? 'px-3 py-1' : 'px-3.5 py-2'
              }`}
            >
              <svg viewBox="0 0 12 12" width={11} height={11} className="shrink-0">
                <polygon points="6,1 11.5,11 0.5,11" fill="#F0BE00" />
              </svg>
              <p
                className={`m-0 font-bold text-[#FFFDF8] ${
                  inline
                    ? 'truncate text-[10.5px] leading-tight'
                    : 'line-clamp-2 text-center text-[11px] leading-snug'
                }`}
              >
                {msg}
              </p>
            </div>
          </ArkFrame>
        </div>
      );
    }
    return (
      <div
        className={`flex min-w-0 items-center justify-center gap-1.5 ${
          inline ? 'flex-1 px-1' : 'w-full px-1 py-0.5'
        }`}
      >
        <Sparkles size={14} className="shrink-0 text-[#D8A300]" />
        <p
          className={`m-0 font-semibold text-[#181A1F] ${
            inline
              ? 'truncate text-[10.5px] leading-tight'
              : 'line-clamp-2 text-center text-[11.5px] leading-snug'
          }`}
        >
          {ui.reward.doneText}
        </p>
      </div>
    );
  };

  // ==================== DESKTOP & LANDSCAPE ====================
  if (!isCompact) {
    const useTapInspectAndPickBtn = isShortDesktop || !isFinePointer();
    const pickBtnReserve = useTapInspectAndPickBtn ? (isShortDesktop ? 34 : 38) : 0;
    const headerH = isShortDesktop ? 44 : 64;
    const bossSectionReserve =
      isBoss && bossChoices.length > 0 ? (isShortDesktop ? 86 : 148) : 0;
    const eliteSectionReserve = hasEliteRelic
      ? isShortDesktop
        ? reward.relicClaimed
          ? 44
          : 62
        : reward.relicClaimed
          ? 68
          : 118
      : 0;
    const actionsReserve = isShortDesktop ? 44 : 64;
    const verticalChrome = isShortDesktop ? 32 : 76;
    const desktopAvailW = Math.max(
      320,
      Math.min(width - (isShortDesktop ? 28 : 64), 1560) -
        (hasSideChoiceAffix ? 84 : hasAnyChoiceAffix ? 36 : 0)
    );
    const desktopAvailH = Math.max(
      140,
      height - headerH - bossSectionReserve - eliteSectionReserve - actionsReserve - verticalChrome
    );
    const desktopColGap = isShortDesktop
      ? 16
      : Math.min(34, Math.max(18, Math.round(desktopAvailW * 0.022)));
    const desktopRowGap = isShortDesktop ? 10 : 20;
    const desktopLayout = computeBalancedCardLayout({
      count: reward.cardChoices.length,
      availableWidth: desktopAvailW,
      availableHeight: desktopAvailH,
      isPortrait: false,
      isShortLandscape: isShortDesktop,
      maxColsWide: 5,
      extraRowHeight: pickBtnReserve + (hasAnyChoiceAffix ? 28 : 0),
      minScale: 0.3,
      maxScale: isShortDesktop ? 0.84 : 0.96,
      colGap: desktopColGap,
      rowGap: desktopRowGap,
    });
    const desktopCardRows = splitIntoBalancedRows(reward.cardChoices, desktopLayout.rowCounts);

    return (
      <div
        data-screen="reward"
        className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(24,26,31,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.045) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      >
        {backgroundDecor}

        {/* Top open header bar with solid yellow triangle + flat loot chips */}
        <header className={`relative z-10 flex w-full shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC]/95 ${isShortDesktop ? 'h-[44px] px-4' : 'h-[64px] px-8'}`}>
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 18 22" width={isShortDesktop ? 12 : 16} height={isShortDesktop ? 15 : 20} className="shrink-0">
              <polygon points="1,1 17,11 1,21" fill="#F0BE00" />
            </svg>
            <h2 className={`font-black tracking-[0.06em] text-[#181A1F] ${isShortDesktop ? 'text-[17px]' : 'text-[24px]'}`}>
              {compactTitle}
            </h2>
            {width >= 900 && (
              <span className="font-mono-ui text-[13px] font-bold tracking-[0.16em] text-[#5B606B]">
                // {isBoss ? 'BOSS SPOILS' : hasEliteRelic ? 'RED TEAM SPOILS' : 'REWARD'}
              </span>
            )}
            {isBoss && (
              <span
                className="ml-1 px-2 py-0.5 font-mono-ui text-[10px] font-black tracking-[0.14em] text-[#FFFDF8]"
                style={{ backgroundColor: getActDef(Math.max(1, nextAct - 1)).accentColor }}
              >
                {bossBadgeText}
              </span>
            )}
            {hasEliteRelic && (
              <span
                className="ml-1 inline-flex items-center gap-1.5 bg-[#181A1F] px-3 py-0.5 font-mono-ui text-[10px] font-black tracking-[0.14em] text-[#F0BE00]"
                style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-[3px] bg-[#F0BE00]"
                  style={{ transform: 'skewX(-18deg)' }}
                />
                <span>{isEn ? 'ELITE // BREAKTHROUGH' : '红队突破 // ELITE'}</span>
              </span>
            )}
          </div>

          <div data-reward-loot-row className="flex items-center gap-2">
            {renderLootChips(isShortDesktop ? 'h-[30px]' : 'h-[40px]', false)}
            <SettingsButton
              className={isShortDesktop ? 'h-[28px] w-[28px]' : 'h-[32px] w-[32px]'}
              iconSize={isShortDesktop ? 14 : 16}
            />
          </div>
        </header>

        {/* Open Center Stage (full-width responsive; zero cramped 1040px wrap!) */}
        <main
          className={`relative z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden ${
            isShortDesktop ? 'px-3 py-1.5' : 'px-8 py-4'
          }`}
        >
          <div
            className={`animate-fade-in-up flex w-full max-w-[1560px] flex-col items-center ${
              isShortDesktop ? 'gap-2' : 'gap-4'
            }`}
          >
            {/* Prominent Center-Stage Elite ("Red Team") Plugin Loot Banner */}
            {hasEliteRelic && renderEliteRelicBanner(isShortDesktop ? 'short' : 'desktop')}

            {/* Boss 3-Choice Overclock Plugin Selector */}
            {isBoss && bossChoices.length > 0 && (
              <div className="w-full max-w-[1080px] shrink-0">
                <div
                  className={`flex items-center justify-center gap-2 font-mono-ui font-black tracking-[0.14em] text-[#181A1F] ${
                    isShortDesktop ? 'mb-1 text-[9.5px]' : 'mb-2.5 text-[11px]'
                  }`}
                >
                  <span className="h-[4px] w-6 bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
                  <svg viewBox="0 0 10 12" width={8} height={9} className="shrink-0">
                    <polygon points="0,0 10,6 0,12" fill="#F0BE00" stroke="#181A1F" strokeWidth="1" />
                  </svg>
                  <span>{bossLabelText}</span>
                  <span className="h-[4px] w-6 bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
                </div>
                <div className={`grid grid-cols-3 ${isShortDesktop ? 'gap-2' : 'gap-3'}`}>
                  {bossChoices.map((rid) => {
                    const br = tRelic(rid);
                    const bp = RELIC_RARITY_COLOR[br.rarity];
                    const picked = reward.relicClaimed && reward.relicId === rid;
                    return (
                      <button
                        key={rid}
                        type="button"
                        data-boss-relic-option={rid}
                        disabled={reward.relicClaimed}
                        onClick={() => onPickBossRelic?.(rid)}
                        className={`flex h-full w-full cursor-pointer text-left transition-transform duration-150 ${
                          picked
                            ? ''
                            : reward.relicClaimed
                              ? 'cursor-default opacity-50'
                              : 'hover:-translate-y-0.5'
                        }`}
                      >
                        <ArkFrame
                          chamfer={{ tl: 10, tr: 4, br: 10, bl: 4 }}
                          fill={picked ? '#FEF3C7' : '#FFFDF8'}
                          stroke="#181A1F"
                          strokeWidth={1.8}
                          cornerAccent={picked ? 'yellow-bottom' : 'yellow-br'}
                          strokeOnTop
                          className="h-full w-full"
                        >
                          <div
                            className={`flex h-full w-full items-start ${
                              isShortDesktop ? 'gap-2 p-2' : 'gap-3 p-3'
                            }`}
                          >
                            <RelicBadge relicId={br.id} size={isShortDesktop ? 26 : 40} showTooltip={false} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="inline-block h-3 w-[3px] shrink-0 bg-[#F0BE00]"
                                  style={{ transform: 'skewX(-22deg)' }}
                                />
                                <span className={`${isShortDesktop ? 'text-[10.5px]' : 'text-[13px]'} font-black text-[#181A1F]`}>
                                  {br.name}
                                </span>
                                <span
                                  className="px-1.5 py-[0.5px] font-mono-ui text-[8px] font-black"
                                  style={{
                                    backgroundColor: picked ? '#181A1F' : bp.bg,
                                    color: picked ? '#F0BE00' : bp.text,
                                    border: `1px solid ${picked ? '#181A1F' : bp.border}`,
                                    clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)',
                                  }}
                                >
                                  {picked ? (isEn ? 'PICKED' : '已选') : ui.relicRarities[br.rarity]}
                                </span>
                              </div>
                              <p
                                className={`mt-1 text-[#3F4450] ${
                                  isShortDesktop ? 'line-clamp-2 text-[9px] leading-tight' : 'text-[11px] leading-snug'
                                }`}
                              >
                                {br.description}
                              </p>
                            </div>
                          </div>
                        </ArkFrame>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Balanced Card Rows (4 cards stay on 1 wide row on desktop & landscape!) */}
            {!reward.cardClaimed ? (
              <div className="flex w-full flex-col items-center">
                {hasEliteRelic && !isShortDesktop && (
                  <div className="mb-1.5 flex items-center gap-2 font-mono-ui text-[10.5px] font-black tracking-[0.14em] text-[#181A1F]">
                    <span className="flex items-center gap-1">
                      <span
                        className="inline-block h-[4px] w-7 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                      <span
                        className="inline-block h-[4px] w-2.5 bg-[#181A1F]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                    </span>
                    <svg viewBox="0 0 10 12" width={8} height={9} className="shrink-0">
                      <polygon points="0,0 10,6 0,12" fill="#F0BE00" stroke="#181A1F" strokeWidth="1" />
                    </svg>
                    <span>{isEn ? 'STEP 02 // DRAFT A PROMPT CARD' : 'STEP 02 // 选取一张提示词'}</span>
                    <span className="flex items-center gap-1">
                      <span
                        className="inline-block h-[4px] w-2.5 bg-[#181A1F]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                      <span
                        className="inline-block h-[4px] w-7 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                    </span>
                  </div>
                )}
                <div
                  className={`flex w-full flex-col items-center ${
                    isShortDesktop ? 'pb-1 pt-2' : 'pb-2 pt-3'
                  }`}
                  style={{ gap: `${desktopLayout.rowGap}px` }}
                  onMouseLeave={() => setHoveredCardId(null)}
                >
                {desktopCardRows.map((rowIds, rowIdx) => (
                  <div
                    key={rowIdx}
                    data-reward-card-row
                    className="flex flex-nowrap items-end justify-center"
                    style={{ gap: `${desktopLayout.colGap}px` }}
                  >
                    {rowIds.map((defId) => {
                      const focused = isCardFocused(defId);
                      const pickLabel = isEn ? 'PICK' : '选择';
                      return (
                        <div
                          key={defId}
                          data-reward-card
                          onMouseEnter={() => setHoveredCardId(defId)}
                          onMouseLeave={() => setHoveredCardId(null)}
                          className={`relative flex shrink-0 flex-col items-start gap-1 transition-transform duration-150 ${
                            focused ? (isShortDesktop ? '-translate-y-1' : '-translate-y-3') : 'hover:-translate-y-1.5'
                          }`}
                        >
                          <div className="relative">
                            <FocusCornerTriangles active={focused} size={isShortDesktop ? 10 : 15} />
                            <CardView
                              instance={{
                                uid: `rew_${defId}`,
                                defId,
                                upgraded: Boolean(reward.upgradedChoiceIds?.includes(defId)),
                                affixes: reward.cardChoiceAffixes?.[defId],
                              }}
                              scale={desktopLayout.scale}
                              playable
                              showKeywords
                              nativeTitle={false}
                              onClick={() =>
                                useTapInspectAndPickBtn
                                  ? setInspectCardId(defId)
                                  : onPickCard(defId)
                              }
                            />
                          </div>
                          {useTapInspectAndPickBtn && (
                            <button
                              type="button"
                              data-reward-pick={defId}
                              onClick={() => onPickCard(defId)}
                              style={{ width: `${Math.round(CARD_BASE_W * desktopLayout.scale)}px` }}
                              className="touch-safe-button cursor-pointer transition-transform active:scale-[0.97]"
                            >
                              <ArkFrame
                                chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
                                fill="#181A1F"
                                stroke="#181A1F"
                                strokeWidth={1.6}
                                cornerAccent="yellow-br"
                                className={isShortDesktop ? 'h-7 w-full' : 'h-8 w-full'}
                              >
                                <span className="flex h-full w-full items-center justify-center font-mono-ui text-[10.5px] font-black tracking-[0.08em] text-[#F0BE00]">
                                  ▸ {pickLabel}
                                </span>
                              </ArkFrame>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
                </div>
              </div>
            ) : isUnclaimedEliteRelic && relic ? (
              <div
                data-elite-unclaimed-alert="true"
                className={`w-full max-w-[760px] ${isShortDesktop ? 'my-2' : 'my-5'}`}
              >
                <ArkFrame
                  chamfer={{ tl: 14, tr: 4, br: 14, bl: 4 }}
                  fill="#181A1F"
                  stroke="#F0BE00"
                  strokeWidth={1.8}
                  cornerAccent="yellow-tl-stripes"
                  strokeOnTop
                  shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.22))"
                  className="w-full"
                >
                  <div
                    className={`flex w-full flex-col items-center text-center ${
                      isShortDesktop ? 'gap-1 px-6 py-2.5' : 'gap-2 px-8 py-4'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-mono-ui text-[10.5px] font-black tracking-[0.14em] text-[#F0BE00]">
                      <span
                        className="inline-block h-[4px] w-5 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                      <svg viewBox="0 0 12 12" width={12} height={12} className="shrink-0">
                        <polygon points="6,1 11.5,11 0.5,11" fill="#F0BE00" />
                      </svg>
                      <span>
                        {isEn ? 'WARNING // PLUGIN UNCLAIMED' : 'WARNING // 插件尚未拾取'}
                      </span>
                      <span
                        className="inline-block h-[4px] w-5 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                    </div>
                    <p
                      className={`${
                        isShortDesktop ? 'text-xs' : 'text-[14.5px]'
                      } m-0 font-bold tracking-[0.03em] text-[#FFFDF8]`}
                    >
                      {isVoluntaryBossRarityElite
                        ? isEn
                          ? `Overclock plugin "${relic.name}" unclaimed — leaving now will forfeit it!`
                          : `过载插件「${relic.name}」尚未拾取 — 直接返回路线将放弃该插件！`
                        : isEn
                          ? `Red Team plugin "${relic.name}" unclaimed — click above to equip, or collect & return below.`
                          : `红队插件「${relic.name}」尚未拾取 — 点击上方卡片装配，或点击下方按钮一并收取并返回。`}
                    </p>
                  </div>
                </ArkFrame>
              </div>
            ) : (
              <div className={`flex flex-col items-center text-center ${isShortDesktop ? 'my-3 gap-2' : 'my-8 gap-4'}`}>
                <div
                  className={`flex items-center justify-center border-[2px] border-[#181A1F] bg-[#181A1F] text-[#F0BE00] ${
                    isShortDesktop ? 'h-12 w-12' : 'h-16 w-16'
                  }`}
                  style={{ transform: 'rotate(45deg)' }}
                >
                  <Sparkles size={isShortDesktop ? 20 : 26} style={{ transform: 'rotate(-45deg)' }} />
                </div>
                <p className={`${isShortDesktop ? 'text-sm' : 'text-base'} mt-1 font-bold tracking-[0.06em] text-[#181A1F]`}>
                  {ui.reward.doneText}
                </p>
              </div>
            )}

            {/* Bottom 3 flat chamfered buttons: Yellow Skip | Slate Resample | Teal Return */}
            <div
              data-reward-actions
              className={`flex shrink-0 flex-wrap items-center justify-center ${
                isShortDesktop ? 'gap-3 pt-0.5' : 'gap-5 pt-1'
              }`}
            >
              {!reward.cardClaimed ? (
                <>
                  <FlatRewardButton
                    fill="#F0BE00"
                    textColor="#181A1F"
                    icon={<ShardIcon size={isShortDesktop ? 13 : 15} />}
                    onClick={onSkipCards}
                    disabled={disableSkip}
                    className={isShortDesktop ? 'h-[36px] min-w-[148px]' : 'h-[46px] min-w-[196px]'}
                    contentClassName={
                      isShortDesktop
                        ? 'flex h-full w-full items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[11px] font-black tracking-[0.04em]'
                        : undefined
                    }
                  >
                    {skipLabel}
                  </FlatRewardButton>
                  <FlatRewardButton
                    fill="#5C6D82"
                    textColor="#FFFDF8"
                    icon={<RefreshCw size={isShortDesktop ? 12 : 14} />}
                    onClick={onReroll}
                    disabled={rerollsLeft <= 0 || (!freeReroll && gold < 20)}
                    className={isShortDesktop ? 'h-[36px] min-w-[148px]' : 'h-[46px] min-w-[196px]'}
                    contentClassName={
                      isShortDesktop
                        ? 'flex h-full w-full items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[11px] font-black tracking-[0.04em]'
                        : undefined
                    }
                  >
                    {rerollLabel}
                  </FlatRewardButton>
                  <FlatRewardButton
                    fill="#0D9488"
                    textColor="#FFFDF8"
                    onClick={onContinue}
                    className={isShortDesktop ? 'h-[36px] min-w-[156px]' : 'h-[46px] min-w-[206px]'}
                    contentClassName={
                      isShortDesktop
                        ? 'flex h-full w-full items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[11px] font-black tracking-[0.04em]'
                        : undefined
                    }
                  >
                    {directReturnLabel}
                  </FlatRewardButton>
                </>
              ) : isVoluntaryBossRarityElite && relic ? (
                <div data-primary-cta className="flex flex-wrap items-center justify-center gap-3">
                  <FlatRewardButton
                    fill="#F0BE00"
                    textColor="#181A1F"
                    onClick={onClaimRelic}
                    className={isShortDesktop ? 'h-[38px] min-w-[180px]' : 'h-[48px] min-w-[220px]'}
                  >
                    {isEn ? `▸ Claim "${relic.name}"` : `▸ 拾取「${relic.name}」`}
                  </FlatRewardButton>
                  <FlatRewardButton
                    fill="#5C6D82"
                    textColor="#FFFDF8"
                    icon={<ArrowRight size={isShortDesktop ? 14 : 16} />}
                    onClick={onContinue}
                    className={isShortDesktop ? 'h-[38px] min-w-[170px]' : 'h-[48px] min-w-[210px]'}
                  >
                    {isEn ? 'Forfeit Plugin & Return →' : '放弃插件并返回路线 →'}
                  </FlatRewardButton>
                </div>
              ) : (
                <div data-primary-cta>
                  <FlatRewardButton
                    fill={isUnclaimedEliteRelic ? '#F0BE00' : '#0D9488'}
                    textColor={isUnclaimedEliteRelic ? '#181A1F' : '#FFFDF8'}
                    icon={<ArrowRight size={isShortDesktop ? 14 : 16} />}
                    onClick={onContinue}
                    className={isShortDesktop ? 'h-[38px] min-w-[200px]' : 'h-[48px] min-w-[240px]'}
                  >
                    {continueLabel}
                  </FlatRewardButton>
                </div>
              )}
            </div>
          </div>
        </main>
        {inspectModal}
      </div>
    );
  }

  // ==================== COMPACT PORTRAIT ====================
  return (
    <div
      data-screen="reward"
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F] select-none"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(24,26,31,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.045) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      {backgroundDecor}
      <SettingsButton className="absolute right-2.5 top-2.5 z-30 h-8 w-8" iconSize={15} />

      <main className="relative z-10 min-h-0 w-full flex-1 overflow-hidden p-2.5">
        <FitStage enabled maxWidth={520} className="min-h-0 flex-1">
          <div className="flex w-full flex-col gap-3">
            <header className="shrink-0 border-b-[1.5px] border-[#181A1F] pb-2 text-center">
              {isBoss && (
                <div
                  className="mx-auto mb-1 inline-block px-2 py-[1px] font-mono-ui text-[9px] font-black tracking-[0.16em] text-[#FFFFFF]"
                  style={{ backgroundColor: getActDef(Math.max(1, nextAct - 1)).accentColor }}
                >
                  {bossBadgeText}
                </div>
              )}
              <div className="flex items-center justify-center gap-2">
                <svg viewBox="0 0 14 16" width={12} height={14}>
                  <polygon points="1,1 13,8 1,15" fill="#F0BE00" />
                </svg>
                <h2 className="text-[21px] font-black leading-tight tracking-[0.05em] text-[#181A1F]">
                  {compactTitle}
                </h2>
                {hasEliteRelic && (
                  <span
                    className="inline-flex items-center bg-[#181A1F] px-2 py-0.5 font-mono-ui text-[8.5px] font-black tracking-[0.1em] text-[#F0BE00]"
                    style={{ clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)' }}
                  >
                    ELITE
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono-ui text-[9px] font-bold tracking-[0.16em] text-[#5B606B]">
                // {isBoss ? 'BOSS SPOILS' : hasEliteRelic ? 'RED TEAM SPOILS' : 'REWARD'}
              </p>
            </header>

            <div
              data-reward-loot-row
              className={`flex w-full shrink-0 items-center justify-center ${
                hasEliteRelic ? 'flex-col gap-1.5' : 'h-10 gap-2'
              }`}
            >
              {renderLootChips(hasEliteRelic ? 'h-8' : 'h-10', true)}
              {hasEliteRelic && renderEliteRelicBanner('compact')}
            </div>

            {isBoss && bossChoices.length > 0 && (
              <div className="w-full shrink-0">
                {!reward.relicClaimed ? (
                  <>
                    <div className="mb-1.5 flex items-center justify-center gap-1.5 font-mono-ui text-[10px] font-black tracking-[0.1em] text-[#181A1F]">
                      <span className="h-[3px] w-4 bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
                      <svg viewBox="0 0 10 12" width={7} height={8} className="shrink-0">
                        <polygon points="0,0 10,6 0,12" fill="#F0BE00" stroke="#181A1F" strokeWidth="1" />
                      </svg>
                      <span>{bossLabelText}</span>
                      <span className="h-[3px] w-4 bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
                    </div>
                    <div className="grid grid-cols-3 items-stretch gap-1.5">
                      {bossChoices.map((rid) => {
                        const br = tRelic(rid);
                        const bp = RELIC_RARITY_COLOR[br.rarity];
                        return (
                          <button
                            key={rid}
                            type="button"
                            data-boss-relic-option={rid}
                            onClick={() => onPickBossRelic?.(rid)}
                            className="flex min-h-[118px] min-w-0 cursor-pointer text-left"
                          >
                            <ArkFrame
                              chamfer={{ tl: 8, tr: 3, br: 8, bl: 3 }}
                              fill="#FFFDF8"
                              stroke="#181A1F"
                              strokeWidth={1.6}
                              cornerAccent="yellow-br"
                              strokeOnTop
                              className="h-full w-full"
                            >
                              <div className="flex h-full w-full flex-col items-start p-1.5">
                                <div className="flex w-full items-center justify-between gap-1">
                                  <RelicBadge relicId={br.id} size={22} showTooltip={false} />
                                  <span
                                    className="shrink-0 px-1.5 font-mono-ui text-[7px] font-black"
                                    style={{
                                      backgroundColor: bp.bg,
                                      color: bp.text,
                                      border: `1px solid ${bp.border}`,
                                      clipPath: 'polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%)',
                                    }}
                                  >
                                    {ui.relicRarities[br.rarity]}
                                  </span>
                                </div>
                                <div className="mt-1 text-[10.5px] font-black leading-[1.15] text-[#181A1F]">
                                  {br.name}
                                </div>
                                <p className="mt-1 text-[9.5px] leading-[1.28] text-[#3F4450]">
                                  {br.description}
                                </p>
                              </div>
                            </ArkFrame>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div
                    className="flex h-7 items-center justify-center gap-1.5 bg-[#181A1F] px-3 text-[10px] font-bold text-[#F0BE00]"
                    style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
                  >
                    <Check size={11} strokeWidth={3} />
                    <span>{bossLabelText}</span>
                  </div>
                )}
              </div>
            )}

            {!reward.cardClaimed ? (
              <div className="w-full shrink-0 pt-1">{renderRewardGrid('w-full')}</div>
            ) : (
              <div className="flex w-full shrink-0 items-center justify-center py-4">
                <div
                  className="flex h-14 w-14 items-center justify-center border-[2px] border-[#181A1F] bg-[#181A1F] text-[#F0BE00]"
                  style={{ transform: 'rotate(45deg)' }}
                >
                  <Sparkles size={22} style={{ transform: 'rotate(-45deg)' }} />
                </div>
              </div>
            )}

            <div data-reward-actions className="w-full shrink-0">
              {!reward.cardClaimed ? (
                <div className="flex w-full flex-col gap-2">
                  <div className="flex flex-nowrap gap-2">
                    <FlatRewardButton
                      fill="#F0BE00"
                      textColor="#181A1F"
                      icon={<ShardIcon size={13} />}
                      onClick={onSkipCards}
                      disabled={disableSkip}
                      className="h-10 flex-1"
                      contentClassName="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-black"
                    >
                      {skipLabel}
                    </FlatRewardButton>
                    <FlatRewardButton
                      fill="#5C6D82"
                      textColor="#FFFDF8"
                      icon={<RefreshCw size={12} />}
                      onClick={onReroll}
                      disabled={rerollsLeft <= 0 || (!freeReroll && gold < 20)}
                      className="h-10 flex-1"
                      contentClassName="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-black"
                    >
                      {rerollLabel}
                    </FlatRewardButton>
                  </div>
                  <FlatRewardButton
                    fill="#0D9488"
                    textColor="#FFFDF8"
                    onClick={onContinue}
                    className="h-10 w-full"
                    contentClassName="flex h-full w-full items-center justify-center whitespace-nowrap px-3 text-[11.5px] font-black"
                  >
                    {directReturnLabel}
                  </FlatRewardButton>
                </div>
              ) : isVoluntaryBossRarityElite && relic ? (
                <div className="flex w-full flex-col items-center gap-2">
                  {renderDoneHint()}
                  <div data-primary-cta className="flex w-full flex-col gap-2">
                    <FlatRewardButton
                      fill="#F0BE00"
                      textColor="#181A1F"
                      onClick={onClaimRelic}
                      className="h-11 w-full"
                      contentClassName="flex h-full w-full items-center justify-center whitespace-normal px-3 text-center text-xs font-black"
                    >
                      {isEn ? `▸ Claim "${relic.name}"` : `▸ 拾取「${relic.name}」`}
                    </FlatRewardButton>
                    <FlatRewardButton
                      fill="#5C6D82"
                      textColor="#FFFDF8"
                      onClick={onContinue}
                      className="h-10 w-full"
                      contentClassName="flex h-full w-full items-center justify-center whitespace-normal px-3 text-center text-[11.5px] font-black"
                    >
                      {isEn ? 'Forfeit Plugin & Return →' : '放弃插件并返回路线 →'}
                    </FlatRewardButton>
                  </div>
                </div>
              ) : (
                <div className="flex w-full flex-col items-center gap-2">
                  {renderDoneHint()}
                  <div data-primary-cta className="w-full">
                    <FlatRewardButton
                      fill={isUnclaimedEliteRelic ? '#F0BE00' : '#0D9488'}
                      textColor={isUnclaimedEliteRelic ? '#181A1F' : '#FFFDF8'}
                      onClick={onContinue}
                      className="h-11 w-full"
                      contentClassName="flex h-full w-full items-center justify-center whitespace-normal px-3 text-center text-xs font-black"
                    >
                      {continueLabel}
                    </FlatRewardButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        </FitStage>
      </main>
      {inspectModal}
      {inspectRelicId &&
        typeof document !== 'undefined' &&
        (() => {
          const ir = tRelic(inspectRelicId);
          const ipal = RELIC_RARITY_COLOR[ir.rarity];
          const isCur = relic?.id === inspectRelicId;
          return createPortal(
            <div
              data-reward-relic-modal="true"
              className="fixed inset-0 z-[95] flex items-center justify-center bg-[#181A1F]/60 p-4 backdrop-blur-xs"
              onClick={() => setInspectRelicId(null)}
            >
              <div
                className="w-full max-w-[340px] border-[2px] border-[#181A1F] bg-[#FFFDF8] p-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start gap-3">
                  <RelicBadge relicId={ir.id} size={48} showTooltip={false} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[15px] font-black text-[#181A1F]">{ir.name}</span>
                      <span
                        className="border px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black"
                        style={{ backgroundColor: ipal.bg, color: ipal.text, borderColor: ipal.border }}
                      >
                        {ui.relicRarities[ir.rarity]}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-[1.5] text-[#2B2F38]">{ir.description}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  {isCur && !reward.relicClaimed && (
                    <button
                      type="button"
                      onClick={() => {
                        onClaimRelic();
                        setInspectRelicId(null);
                      }}
                      className="touch-safe-button h-9 flex-1 cursor-pointer bg-[#181A1F] text-xs font-black text-[#F0BE00]"
                    >
                      ▸ {isEn ? 'CLAIM PLUGIN' : '领取插件'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectRelicId(null)}
                    className="touch-safe-button h-9 shrink-0 cursor-pointer border border-[#181A1F]/40 bg-[#FAF6EC] px-4 text-xs font-bold text-[#181A1F]"
                  >
                    {ui.common.close}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
}

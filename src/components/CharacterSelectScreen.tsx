import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Construction,
  Copy,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import { CHARACTER_ORDER } from '../engine/data/characters';
import {
  clampStressLevel,
  getStressTierDef,
  MAX_STRESS_LEVEL,
  STRESS_TIERS,
  type StressLevel,
} from '../engine/data/stress';
import type { CharacterId, PlayableCharacterId } from '../engine/types';
import { useI18n } from '../i18n';
import {
  COOP_SLOT_COLORS,
  type CoopRoomState,
} from '../shared/coopTypes';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { CardView } from './CardView';
import { CropMarks, V2FloorRings, V2GeometricBackdrop } from './EditorialDecor';
import { FitStage } from './FitStage';
import { RelicBadge } from './GameArtUI';
import { SettingsButton } from './SettingsButton';

export interface CoopSelectConfig {
  room: CoopRoomState;
  myPlayerId: string;
  copied: boolean;
  onCopyInvite: () => void;
  onToggleReady: () => void;
  onStartGame: () => void;
}

/** Circular window helper so the roster carousel always yields 7 items centered on `centerIndex` (5 full + 2 half-ghost peeks). */
function getLoopedWindow(
  items: readonly CharacterId[],
  centerIndex: number,
  windowSize = 7
): CharacterId[] {
  const n = items.length;
  const half = Math.floor(windowSize / 2);
  const out: CharacterId[] = [];
  for (let offset = -half; offset < windowSize - half; offset++) {
    out.push(items[((centerIndex + offset) % n + n) % n]);
  }
  return out;
}

export function CharacterSelectScreen({
  selectedId,
  mode = 'standard',
  stressLevel = 0,
  onChangeStress,
  coop,
  onSelect,
  onBack,
  onStartRun,
}: {
  selectedId: CharacterId;
  mode?: 'standard' | 'endless';
  stressLevel?: number;
  maxUnlockedStress?: number;
  onChangeStress?: (lv: StressLevel) => void;
  coop?: CoopSelectConfig;
  onSelect: (id: CharacterId) => void;
  onBack: () => void;
  onStartRun: (id: PlayableCharacterId) => void;
}) {
  const { locale, ui, tCharacter, tRelic } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const [showRelicInfo, setShowRelicInfo] = useState(false);
  const [showStressList, setShowStressList] = useState(false);
  const activeStress = clampStressLevel(stressLevel);
  const activeStressDef = getStressTierDef(activeStress);
  const showStressPicker = !coop && mode === 'standard' && Boolean(onChangeStress);

  const char = tCharacter(selectedId);
  const relic = tRelic(char.startingRelicId);
  const centerIdx = Math.max(0, CHARACTER_ORDER.indexOf(selectedId));
  const idx = centerIdx + 1;
  const previewCardIds = Array.from(new Set(char.startingDeck)).slice(0, 4);

  const stepSelect = (delta: number) => {
    const n = CHARACTER_ORDER.length;
    onSelect(CHARACTER_ORDER[(centerIdx + delta + n) % n]);
  };

  const myMember = coop?.room.members.find((m) => m.playerId === coop.myPlayerId);
  const isHost = Boolean(coop && coop.room.hostPlayerId === coop.myPlayerId);
  const readyCount = coop ? coop.room.members.filter((m) => m.ready).length : 0;
  const totalCount = coop ? coop.room.members.length : 0;
  const allReady = Boolean(coop && totalCount > 0 && readyCount === totalCount);

  const renderTeammateStrip = (compactStrip: boolean) => {
    if (!coop) return null;
    const { room } = coop;
    const maxSlots = room.maxPlayers;
    const emptyCount = Math.max(0, maxSlots - room.members.length);

    return (
      <div
        data-coop-squad-strip="true"
        className={`flex items-center gap-2 overflow-x-auto no-scrollbar ${
          compactStrip ? 'px-2.5 py-1.5' : ''
        }`}
      >
        <ArkFrame
          chamfer={compactStrip ? { tl: 6, tr: 2, br: 6, bl: 2 } : { tl: 8, tr: 3, br: 8, bl: 3 }}
          fill="#1D2026"
          stroke="#181A1F"
          strokeWidth={1.2}
          cornerAccent="yellow-br"
          className="shrink-0"
        >
          <span
            className={`font-mono-ui block whitespace-nowrap font-black text-[#F0BE00] ${
              compactStrip ? 'px-2 py-1 text-[8.5px]' : 'px-3 py-2 text-[10px]'
            }`}
          >
            {ui.coop.squadLabel(room.members.length, maxSlots)}
          </span>
        </ArkFrame>

        {room.members.map((m) => {
          const color = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
          const cDef = tCharacter(m.selectedCharacterId);
          const crop = PORTRAIT_CROP[m.selectedCharacterId];
          const memberIsHost = m.playerId === room.hostPlayerId;
          const isMe = m.playerId === coop.myPlayerId;
          return (
            <ArkFrame
              key={m.playerId}
              chamfer={compactStrip ? { tl: 7, tr: 3, br: 7, bl: 3 } : { tl: 10, tr: 3, br: 10, bl: 3 }}
              fill="#FFFDF8"
              stroke={color}
              strokeWidth={compactStrip ? 1.5 : 1.8}
              strokeOnTop
              shadow="drop-shadow(0 3px 8px rgba(24,26,31,0.09))"
              className="shrink-0"
            >
              <div
                className={`flex items-center ${
                  compactStrip ? 'gap-1.5 px-2 py-1' : 'gap-2.5 px-3 py-1.5'
                }`}
              >
                <div
                  className={`shrink-0 overflow-hidden bg-[#1D2026] ${
                    compactStrip ? 'h-5 w-5' : 'h-7 w-7'
                  }`}
                  style={{
                    border: `1.5px solid ${color}`,
                    clipPath: 'polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px)',
                  }}
                >
                  <img
                    src={assetUrl(cDef.sprites?.portrait ?? cDef.sprite)}
                    alt={cDef.name}
                    className="h-full w-full object-cover"
                    style={{ objectPosition: crop.chipOrigin }}
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className={`flex items-center gap-1 font-black ${compactStrip ? 'text-[9px]' : 'text-[10.5px]'}`}>
                    <span
                      className="font-mono-ui"
                      style={{ color: color === '#F0BE00' ? '#B45309' : color }}
                    >
                      P{m.slot + 1}
                      {memberIsHost && !compactStrip ? '·HOST' : ''}
                    </span>
                    <span className={compactStrip ? 'max-w-[74px] truncate' : 'max-w-[82px] truncate'}>
                      {isMe ? '我' : m.displayName.replace(/\s*#\d+$/, '')}
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-1 font-bold ${compactStrip ? 'text-[8px]' : 'text-[9.5px]'} ${
                      m.ready ? 'text-[#0D9488]' : 'text-[#B45309]'
                    }`}
                  >
                    {compactStrip
                      ? `${cDef.name.replace(' 娘', '')} · ${m.ready ? '✓' : '选角中'}`
                      : `${cDef.name.replace(' 娘', '')} · ${
                          m.ready ? ui.coop.statusReady : ui.coop.statusSelecting
                        }`}
                  </div>
                </div>
              </div>
            </ArkFrame>
          );
        })}

        {!compactStrip &&
          Array.from({ length: emptyCount }).map((_, i) => (
            <ArkFrame
              key={`empty_${i}`}
              chamfer={{ tl: 10, tr: 3, br: 10, bl: 3 }}
              fill="rgba(245,239,224,0.82)"
              stroke="rgba(100,116,139,0.7)"
              strokeWidth={1.3}
              className="h-[44px] shrink-0"
            >
              <span className="px-4 text-[10px] font-bold text-[#64748B]">
                {ui.coop.statusEmpty}
              </span>
            </ArkFrame>
          ))}
      </div>
    );
  };

  const renderLoopingCarousel = (compactCarousel: boolean) => {
    const visibleIds = getLoopedWindow(CHARACTER_ORDER, centerIdx, 7);
    const viewportW = compactCarousel ? 288 : 416;
    const tileGap = compactCarousel ? 5 : 8;
    const arrowW = compactCarousel ? 28 : 34;
    const arrowH = compactCarousel ? 48 : 66;
    const maskGrad =
      'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.42) 6%, black 13%, black 87%, rgba(0,0,0,0.42) 94%, transparent 100%)';

    const inner = (
      <div
        data-select-carousel="true"
        className={`relative z-30 flex items-center justify-center ${
          compactCarousel ? 'gap-1.5 px-2 py-1.5' : 'gap-2.5 px-3 py-2'
        }`}
      >
        <button
          type="button"
          aria-label="Previous model"
          onClick={() => stepSelect(-1)}
          className="group shrink-0 cursor-pointer transition-transform active:scale-95"
        >
          <ArkFrame
            chamfer={
              compactCarousel
                ? { tl: 7, tr: 2, br: 2, bl: 7 }
                : { tl: 10, tr: 3, br: 3, bl: 10 }
            }
            fill="#1D2026"
            stroke="#181A1F"
            strokeWidth={1.5}
            strokeOnTop
            className="transition-opacity group-hover:opacity-90"
            style={{ width: `${arrowW}px`, height: `${arrowH}px` }}
          >
            <ChevronLeft
              size={compactCarousel ? 15 : 19}
              strokeWidth={2.6}
              className="text-[#F0BE00] transition-transform group-hover:-translate-x-0.5"
            />
          </ArkFrame>
        </button>

        <div
          className="relative overflow-hidden py-1"
          style={{
            width: `${viewportW}px`,
            maskImage: maskGrad,
            WebkitMaskImage: maskGrad,
          }}
        >
          <div
            className="flex w-max items-center justify-center"
            style={{
              gap: `${tileGap}px`,
              marginLeft: '50%',
              transform: 'translateX(-50%)',
            }}
          >
            {visibleIds.map((id, i) => {
              const c = tCharacter(id);
              const crop = PORTRAIT_CROP[id];
              const isCenter = i === 3;
              const isPeek = i === 0 || i === 6;
              const active = id === selectedId;
              const tileW = compactCarousel
                ? isCenter
                  ? 48
                  : 42
                : isCenter
                  ? 68
                  : 60;
              const tileH = compactCarousel
                ? isCenter
                  ? 52
                  : 46
                : isCenter
                  ? 72
                  : 64;
              const strokeColor = active
                ? compactCarousel
                  ? '#F0BE00'
                  : '#2563EB'
                : 'rgba(24,26,31,0.55)';
              const tileFill = active
                ? compactCarousel
                  ? '#FFF9E6'
                  : '#EFF6FF'
                : compactCarousel
                  ? '#EFE9DA'
                  : '#FFFDF8';

              return (
                <button
                  key={`${id}_${i}`}
                  type="button"
                  data-model-chip={id}
                  data-carousel-peek={isPeek ? 'true' : undefined}
                  aria-pressed={active}
                  onClick={() => onSelect(id)}
                  title={`${c.name}${c.playable ? ui.select.tooltipPlayable : ui.select.tooltipWip}`}
                  className={`relative shrink-0 cursor-pointer transition-all duration-150 ${
                    isPeek
                      ? 'scale-[0.94] opacity-55 hover:opacity-85'
                      : active
                        ? '-translate-y-0.5'
                        : 'hover:-translate-y-0.5'
                  }`}
                  style={{ width: `${tileW}px`, height: `${tileH}px` }}
                >
                  <ArkFrame
                    chamfer={
                      compactCarousel
                        ? { tl: 6, tr: 2, br: 6, bl: 2 }
                        : { tl: 9, tr: 3, br: 9, bl: 3 }
                    }
                    fill={tileFill}
                    stroke={strokeColor}
                    strokeWidth={active ? 2.2 : 1.4}
                    strokeOnTop
                    shadow={
                      active
                        ? 'drop-shadow(0 6px 12px rgba(24,26,31,0.2))'
                        : undefined
                    }
                    className="h-full w-full"
                  >
                    <div className="relative h-full w-full overflow-hidden">
                      <img
                        src={assetUrl(c.sprite)}
                        alt={c.name}
                        draggable={false}
                        decoding="async"
                        className={`pointer-events-none h-full w-full object-cover ${
                          c.playable ? '' : 'opacity-70 saturate-[0.72]'
                        }`}
                        style={{
                          objectPosition: crop.chipOrigin,
                          transform: `scale(${crop.chipScale})`,
                          transformOrigin: crop.chipOrigin,
                        }}
                      />
                      {!c.playable && (
                        <span className="pointer-events-none absolute right-0 top-0 bg-[#181A1F]/85 px-1 font-mono-ui text-[6.5px] font-bold text-[#F0BE00]">
                          {ui.common.wip}
                        </span>
                      )}
                      <div
                        className={`pointer-events-none absolute inset-x-0 bottom-0 truncate px-0.5 py-[1px] text-center font-mono-ui font-extrabold leading-tight ${
                          compactCarousel ? 'text-[6.5px]' : 'text-[8px]'
                        } ${
                          active && !compactCarousel
                            ? 'bg-[#2563EB] text-[#FFFDF8]'
                            : 'bg-[#FFFDF8]/92 text-[#181A1F]'
                        }`}
                      >
                        {c.watermark}
                      </div>
                    </div>
                  </ArkFrame>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          aria-label="Next model"
          onClick={() => stepSelect(1)}
          className="group shrink-0 cursor-pointer transition-transform active:scale-95"
        >
          <ArkFrame
            chamfer={
              compactCarousel
                ? { tl: 2, tr: 7, br: 7, bl: 2 }
                : { tl: 3, tr: 10, br: 10, bl: 3 }
            }
            fill="#1D2026"
            stroke="#181A1F"
            strokeWidth={1.5}
            strokeOnTop
            className="transition-opacity group-hover:opacity-90"
            style={{ width: `${arrowW}px`, height: `${arrowH}px` }}
          >
            <ChevronRight
              size={compactCarousel ? 15 : 19}
              strokeWidth={2.6}
              className="text-[#F0BE00] transition-transform group-hover:translate-x-0.5"
            />
          </ArkFrame>
        </button>
      </div>
    );

    return (
      <ArkFrame
        chamfer={
          compactCarousel
            ? { tl: 10, tr: 4, br: 10, bl: 4 }
            : { tl: 14, tr: 6, br: 14, bl: 6 }
        }
        fill="rgba(245,239,224,0.94)"
        stroke="#181A1F"
        strokeWidth={1.6}
        strokeOnTop
        shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.16))"
        className="mx-auto w-fit max-w-full"
      >
        {inner}
      </ArkFrame>
    );
  };

  const renderActionButtons = (compactMode: boolean) => {
    if (coop) {
      return (
        <div className="grid w-full grid-cols-[1fr_1.45fr] gap-2.5">
          <button
            type="button"
            data-coop-ready-btn=""
            disabled={!char.playable}
            onClick={coop.onToggleReady}
            className="touch-safe-button cursor-pointer disabled:opacity-50"
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
              fill={myMember?.ready ? '#F0BE00' : '#FFFDF8'}
              stroke="#181A1F"
              strokeWidth={1.6}
              className={compactMode ? 'h-[42px] w-full' : 'h-[48px] w-full'}
            >
              <span className="whitespace-nowrap px-3 text-[12px] font-black text-[#181A1F] sm:text-[13px]">
                {myMember?.ready ? ui.coop.unreadyBtn : ui.coop.readyBtn}
              </span>
            </ArkFrame>
          </button>

          <button
            type="button"
            data-coop-start-btn=""
            disabled={!isHost || !allReady}
            onClick={coop.onStartGame}
            className="touch-safe-button cursor-pointer disabled:opacity-50"
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
              fill="#1D2026"
              stroke="#181A1F"
              strokeWidth={1.6}
              cornerAccent="yellow-br"
              className={compactMode ? 'h-[42px] w-full' : 'h-[48px] w-full'}
            >
              <span className="whitespace-nowrap px-3 text-[12px] font-black tracking-[0.06em] text-[#FFFDF8] sm:text-[13px]">
                {isHost
                  ? ui.coop.hostStartBtn(readyCount, totalCount)
                  : ui.coop.waitingHost}
              </span>
            </ArkFrame>
          </button>
        </div>
      );
    }

    if (char.playable) {
      return (
        <button
          type="button"
          data-select-start=""
          onClick={() => onStartRun(char.id as PlayableCharacterId)}
          className={`group cursor-pointer touch-safe-button transition-transform duration-150 hover:-translate-y-0.5 ${
            compactMode ? 'w-full' : ''
          }`}
        >
          <ArkFrame
            chamfer={{ tl: 12, tr: 6, br: 18, bl: 6 }}
            fill="#1D2026"
            stroke="#1D2026"
            strokeWidth={1.5}
            cornerAccent="yellow-br"
            shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.24))"
            className={compactMode ? 'h-[46px] w-full' : 'h-[50px]'}
          >
            <span className="flex items-center justify-center gap-3 px-8 text-sm font-black tracking-[0.12em] text-[#FFFFFF]">
              <span>{ui.select.startRunCta}</span>
              <ArrowRight
                size={16}
                className="text-[#F0BE00] transition-transform group-hover:translate-x-1"
              />
            </span>
          </ArkFrame>
        </button>
      );
    }

    return (
      <button
        type="button"
        data-select-start=""
        onClick={() => onSelect('deepseek')}
        className={`cursor-pointer touch-safe-button transition-transform hover:-translate-y-0.5 ${
          compactMode ? 'w-full' : ''
        }`}
      >
        <ArkFrame
          chamfer={{ tl: 10, tr: 6, br: 14, bl: 6 }}
          fill="#1D2026"
          stroke="#1D2026"
          strokeWidth={1.4}
          cornerAccent="yellow-br"
          className={compactMode ? 'h-[46px] w-full' : 'h-[46px]'}
        >
          <span className="flex items-center justify-center gap-2 px-6 text-xs font-black tracking-[0.1em] text-[#FFFFFF]">
            <span>{ui.select.switchToDeepSeekCta}</span>
            <ArrowRight size={15} className="text-[#F0BE00]" />
          </span>
        </ArkFrame>
      </button>
    );
  };

  const renderStressPicker = (compactPicker: boolean) => {
    if (!showStressPicker) return null;
    return (
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill="rgba(245,239,224,0.88)"
        stroke="rgba(24,26,31,0.35)"
        strokeWidth={1.4}
        className="w-full"
      >
        <div
          data-stress-selector="true"
          className={`flex w-full items-center justify-between gap-2 ${
            compactPicker ? 'px-2.5 py-1.5' : 'px-3 py-2'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#F0BE00]">
                压测 Lv.{activeStress}
              </span>
              <span className={`truncate font-black text-[#181A1F] ${compactPicker ? 'text-[11px]' : 'text-[12.5px]'}`}>
                {activeStressDef.nameZh}
              </span>
              <button
                type="button"
                data-stress-rules-btn="true"
                onClick={() => setShowStressList(true)}
                className="touch-safe-button shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <ArkFrame
                  chamfer={{ tl: 5, tr: 3, br: 7, bl: 3 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={1.4}
                  shadow="drop-shadow(0 2px 4px rgba(24,26,31,0.12))"
                  className={compactPicker ? 'h-[22px]' : 'h-[26px]'}
                >
                  <span
                    className={
                      compactPicker
                        ? 'flex items-center gap-1 whitespace-nowrap px-2 text-[9.5px] font-black tracking-[0.06em] text-[#181A1F]'
                        : 'flex items-center gap-1 whitespace-nowrap px-2.5 text-[10.5px] font-black tracking-[0.06em] text-[#181A1F]'
                    }
                  >
                    <BookOpen size={compactPicker ? 10 : 12} strokeWidth={2.4} className="text-[#181A1F]" />
                    <span>{locale === 'en' ? 'Rules' : '规则'}</span>
                  </span>
                </ArkFrame>
              </button>
            </div>
            {!compactPicker && (
              <p className="mt-0.5 truncate text-[10.5px] font-semibold text-[#475569]">
                {activeStressDef.descZh}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              data-stress-dec="true"
              disabled={activeStress <= 0}
              onClick={() => onChangeStress?.(clampStressLevel(activeStress - 1))}
              className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
            >
              <ArkFrame
                chamfer={{ tl: 4, tr: 4, br: 4, bl: 4 }}
                fill={activeStress <= 0 ? '#E5DFD0' : '#FFFDF8'}
                stroke={activeStress <= 0 ? 'rgba(24,26,31,0.22)' : '#181A1F'}
                strokeWidth={1.4}
                className="h-7 w-7"
              >
                <span
                  className="text-sm font-black leading-none"
                  style={{ color: activeStress <= 0 ? '#7D828C' : '#181A1F' }}
                >
                  -
                </span>
              </ArkFrame>
            </button>
            <span className="min-w-[38px] text-center font-mono-ui text-[10.5px] font-black text-[#181A1F]">
              {activeStress}/{MAX_STRESS_LEVEL}
            </span>
            <button
              type="button"
              data-stress-inc="true"
              disabled={activeStress >= MAX_STRESS_LEVEL}
              onClick={() => onChangeStress?.(clampStressLevel(activeStress + 1))}
              className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
            >
              <ArkFrame
                chamfer={{ tl: 4, tr: 4, br: 4, bl: 4 }}
                fill={activeStress >= MAX_STRESS_LEVEL ? '#E5DFD0' : '#181A1F'}
                stroke={activeStress >= MAX_STRESS_LEVEL ? 'rgba(24,26,31,0.22)' : '#181A1F'}
                strokeWidth={1.4}
                className="h-7 w-7"
              >
                <span
                  className="text-sm font-black leading-none"
                  style={{ color: activeStress >= MAX_STRESS_LEVEL ? '#7D828C' : '#F0BE00' }}
                >
                  +
                </span>
              </ArkFrame>
            </button>
          </div>
        </div>
      </ArkFrame>
    );
  };

  const stressListModal =
    showStressList && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-stress-list-modal="true"
            onClick={() => setShowStressList(false)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#181A1F]/55 p-4 backdrop-blur-[2px]"
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[460px]">
              <ArkFrame
                chamfer={{ tl: 14, tr: 6, br: 20, bl: 6 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={2}
                strokeOnTop
              >
                <div className="flex max-h-[82vh] w-full flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b-[2px] border-[#181A1F] bg-[#181A1F] px-4 py-3 text-[#F0BE00]">
                    <span className="font-mono-ui text-[12px] font-black tracking-[0.1em]">
                      压测难度规则 · Lv.0 ~ Lv.{MAX_STRESS_LEVEL}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowStressList(false)}
                      aria-label={ui.common.close}
                      className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <ArkFrame
                        chamfer={{ tl: 4, tr: 4, br: 4, bl: 4 }}
                        fill="#272A32"
                        stroke="#F0BE00"
                        strokeWidth={1.3}
                        className="h-7 w-7"
                      >
                        <X size={14} strokeWidth={2.6} className="text-[#F0BE00]" />
                      </ArkFrame>
                    </button>
                  </div>
                  <div className="flex flex-col gap-1.5 overflow-y-auto p-3.5">
                    {STRESS_TIERS.map((tier) => {
                      const selected = tier.level === activeStress;
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          onClick={() => {
                            onChangeStress?.(tier.level);
                            setShowStressList(false);
                          }}
                          className={`cursor-pointer border-[1.4px] p-2.5 text-left transition-colors ${
                            selected
                              ? 'border-[#181A1F] bg-[#FEF3C7]'
                              : 'border-[#CBD5E1] bg-[#FAF6EC] hover:border-[#181A1F]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#F0BE00]">
                                Lv.{tier.level}
                              </span>
                              <span className="text-[12.5px] font-black text-[#181A1F]">
                                {tier.nameZh}
                              </span>
                            </div>
                            <span className="font-mono-ui text-[9px] font-bold text-[#64748B]">
                              {selected ? '当前选择' : '点击选择'}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] font-semibold leading-snug text-[#475569]">
                            {tier.descZh}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </ArkFrame>
            </div>
          </div>,
          document.body
        )
      : null;

  const relicModal =
    showRelicInfo && char.playable && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-select-relic-modal=""
            onClick={() => setShowRelicInfo(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#181A1F]/45 p-4 backdrop-blur-[2px]"
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[340px]">
              <ArkFrame
                chamfer={{ tl: 14, tr: 6, br: 20, bl: 6 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={2}
                shadow="drop-shadow(0 18px 36px rgba(24,26,31,0.34))"
              >
                <div className="flex w-full flex-col gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <RelicBadge relicId={relic.id} size={46} showTooltip={false} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-base font-black text-[#181A1F]">{relic.name}</span>
                        <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold tracking-[0.1em] text-[#F0BE00]">
                          {ui.select.startingPluginBadge}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#2C3038]">{relic.description}</p>
                  <button
                    type="button"
                    onClick={() => setShowRelicInfo(false)}
                    className="touch-safe-button mt-1 flex h-10 w-full cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#1D2026] text-xs font-black tracking-[0.1em] text-[#F0BE00]"
                  >
                    {ui.common.close}
                  </button>
                </div>
              </ArkFrame>
            </div>
          </div>,
          document.body
        )
      : null;

  const topHeader = (
    <header
      className={`ark-enter-top relative z-30 flex shrink-0 items-center justify-between gap-2 border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] px-3 sm:px-6 md:px-10 ${
        isCompact ? 'h-12 pt-[env(safe-area-inset-top,0px)]' : 'h-[54px]'
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-3.5 w-3.5 bg-[#F0BE00]"
        style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="touch-safe-button shrink-0 cursor-pointer transition-transform hover:-translate-x-0.5"
        >
          <ArkFrame
            shape="bevel-tab"
            fill="#1D2026"
            stroke="#1D2026"
            strokeWidth={1.2}
            className={isCompact ? 'h-[30px]' : 'h-[34px]'}
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap px-3.5 text-xs font-bold tracking-[0.06em] text-[#FFFFFF] sm:px-4">
              <ArrowLeft size={13} strokeWidth={2.5} className="text-[#F0BE00]" />
              <span>{coop ? ui.coop.exitRoom : ui.common.back}</span>
            </span>
          </ArkFrame>
        </button>

        {coop && (
          <button
            type="button"
            onClick={coop.onCopyInvite}
            className="flex cursor-pointer items-center gap-1.5 bg-[#1D2026] px-2.5 py-1 text-[#FFFDF8] transition-colors hover:bg-[#2563EB]"
          >
            {!isCompact && (
              <span className="font-mono-ui text-[9.5px] text-[#94A3B8]">
                {ui.coop.roomCodeLabel}
              </span>
            )}
            <span className="font-mono-ui text-[12px] font-black text-[#F0BE00] sm:text-[13.5px]">
              #{coop.room.roomCode}
            </span>
            <span className="flex items-center gap-1 border-l border-white/25 pl-1.5 text-[10px] font-bold">
              <Copy size={10} />
              {!isCompact && <span>{coop.copied ? ui.coop.copied : ui.coop.copyInvite}</span>}
            </span>
          </button>
        )}
      </div>

      <div className="flex min-w-0 items-center justify-end gap-2 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#181A1F] sm:text-xs">
        {coop && !isCompact && (
          <span className="shrink-0 bg-[#2563EB] px-2 py-0.5 text-[10px] font-black text-[#FFFDF8]">
            {ui.coop.allowSameChar}
          </span>
        )}
        {!coop && mode === 'endless' && (
          <span className="shrink-0 bg-[#E04832] px-2 py-0.5 text-[9.5px] font-black text-[#FFFDF8]">
            ENDLESS // LOOP ∞
          </span>
        )}
        <span className="inline-block h-3 w-[4px] bg-[#F0BE00]" />
        <span className="whitespace-nowrap">
          {String(idx).padStart(2, '0')} / {String(CHARACTER_ORDER.length).padStart(2, '0')}
        </span>
        <SettingsButton
          className={isCompact ? 'h-[30px] w-[30px]' : 'h-[32px] w-[32px]'}
          iconSize={isCompact ? 15 : 16}
        />
      </div>
    </header>
  );

  // Mobile Portrait Layout: Top-left teammates | Enlarged half-body splash | Overlapping horizontal carousel | Dossier + CTAs
  if (isCompact && !isCompactLandscape) {
    return (
      <div
        data-screen="select"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
      >
        <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />
        {topHeader}
        {coop && <div className="relative z-20 shrink-0">{renderTeammateStrip(true)}</div>}

        {/* Enlarged half-body character splash tucked behind bottom carousel */}
        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-end overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 select-none font-display text-[64px] font-black tracking-[0.06em] text-[#181A1F]/[0.06]"
          >
            {char.watermark}
          </div>
          <img
            src={assetUrl(char.sprite)}
            alt={char.name}
            draggable={false}
            className={`pointer-events-none absolute left-1/2 top-0 z-10 h-[79dvh] w-auto max-w-none -translate-x-1/2 select-none object-contain object-top ${
              char.playable ? '' : 'opacity-90 saturate-[0.82]'
            }`}
          />
          <div className="relative z-20 -mt-12 w-full pb-2">{renderLoopingCarousel(true)}</div>
        </div>

        {/* Bottom compact dossier */}
        <div className="relative z-30 shrink-0 px-2.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))]">
          <ArkFrame
            chamfer={{ tl: 12, tr: 4, br: 16, bl: 4 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={1.8}
            shadow="drop-shadow(0 -6px 18px rgba(24,26,31,0.12))"
          >
            <div className="flex w-full flex-col gap-2.5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-5 w-1 shrink-0" style={{ backgroundColor: char.accentColor }} />
                  <h2 className="truncate text-[20px] font-black text-[#181A1F]">{char.name}</h2>
                </div>
                <span className="shrink-0 bg-[#2563EB] px-2 py-0.5 font-mono-ui text-[9px] font-black text-[#FFFDF8]">
                  HP {char.maxHp} · {char.baseEnergy}
                </span>
              </div>

              {char.playable ? (
                <button
                  type="button"
                  onClick={() => setShowRelicInfo(true)}
                  className="flex items-center justify-between border border-[#CBD5E1] bg-[#F5EFE0] px-2.5 py-1.5 text-left"
                >
                  <span className="flex items-center gap-2 text-[11px] font-black text-[#181A1F]">
                    <RelicBadge relicId={relic.id} size={24} showTooltip={false} />
                    <span>{relic.name}</span>
                  </span>
                  <Info size={13} className="text-[#64748B]" />
                </button>
              ) : (
                <div className="flex items-center gap-2 bg-[#FEF3C7] px-2.5 py-1.5 text-[11px] font-bold text-[#92400E]">
                  <Construction size={13} />
                  <span>{ui.select.wipNoticeTitle}</span>
                </div>
              )}

              {renderStressPicker(true)}
              {renderActionButtons(true)}
            </div>
          </ArkFrame>
        </div>

        {relicModal}
        {stressListModal}
      </div>
    );
  }

  // Desktop & Mobile Landscape Unified Layout
  return (
    <div
      data-screen="select"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />
      <CropMarks showSlashes={false} />
      {topHeader}

      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-4 py-2 md:px-8">
        <FitStage enabled minWidth={1120} maxWidth={1360} className="h-full min-h-0 w-full">
          <div className="relative flex h-full w-full flex-col justify-center gap-3 px-2 py-2">
            {/* Top-left squad strip (Co-op staging only) */}
            {coop && (
              <div className="relative z-30 flex items-center justify-start">
                {renderTeammateStrip(false)}
              </div>
            )}

            {/* Main 2-column stage: Enlarged Half-Body + Bottom Looping Carousel | Right Dossier */}
            <div className="grid w-full grid-cols-12 items-center gap-6">
              {/* Left 5 cols: Enlarged Half-Body Character overlapping Bottom Looping Carousel */}
              <div className="relative col-span-6 flex h-[540px] flex-col items-center justify-end overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 select-none font-display text-[118px] font-black leading-none tracking-[0.06em] text-[#181A1F]/[0.055]"
                >
                  {char.watermark}
                </div>
                <V2FloorRings className="pointer-events-none absolute bottom-[62px] z-0 h-[108px] w-[380px] opacity-85" />
                <img
                  src={assetUrl(char.sprite)}
                  alt={char.name}
                  draggable={false}
                  decoding="async"
                  className={`relative z-10 h-[520px] w-auto max-w-none translate-y-[38px] object-contain object-top ${
                    char.playable ? '' : 'opacity-92 saturate-[0.82]'
                  }`}
                  style={{ filter: 'drop-shadow(0 16px 22px rgba(24,26,31,0.16))' }}
                />
                {/* Looping horizontal carousel overlapping the bottom edge of the enlarged splash */}
                <div className="relative z-30 -mt-[46px] flex w-full justify-center">
                  {renderLoopingCarousel(false)}
                </div>
              </div>

              {/* Right 6 cols: Character Dossier */}
              <section className="ark-enter-right col-span-6">
                <ArkFrame
                  chamfer={{ tl: 18, tr: 6, br: 28, bl: 6 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={2}
                  shadow="drop-shadow(0 16px 32px rgba(24,26,31,0.14))"
                  className="w-full"
                >
                  <div className="flex w-full flex-col gap-3.5 p-7">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-8 w-1.5 shrink-0"
                          style={{ backgroundColor: char.accentColor }}
                        />
                        <h2 className="text-[34px] font-black leading-none tracking-[0.04em] text-[#181A1F]">
                          {char.name}
                        </h2>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1 font-mono-ui text-[10.5px] font-black tracking-[0.12em] ${
                          char.playable
                            ? 'bg-[#2563EB] text-[#FFFDF8]'
                            : 'bg-[#1D2026] text-[#F0BE00]'
                        }`}
                      >
                        {char.playable ? <Sparkles size={12} /> : <Construction size={12} />}
                        <span>{char.playable ? ui.select.statusPlayable : ui.select.statusWip}</span>
                      </span>
                    </div>

                    <div className="font-mono-ui text-[11px] font-bold tracking-[0.14em] text-[#64748B]">
                      {char.enName} // {char.roleTitle} · {char.appearanceTag}
                    </div>

                    <p className="text-[13px] leading-relaxed text-[#334155]">
                      {char.bio.join(' ')}
                    </p>

                    <div className="grid grid-cols-[72px_1fr] gap-y-2 border-y border-[#E2E8F0] py-3 text-[12.5px]">
                      <span className="font-bold text-[#64748B]">{ui.select.labelPositioning}</span>
                      <span className="font-bold text-[#181A1F]">{char.positioning}</span>
                      <span className="font-bold text-[#64748B]">{ui.select.labelArchetypes}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {char.archetypes.map((kw) => (
                          <span
                            key={kw}
                            className="bg-[#2563EB] px-2 py-0.5 text-[10.5px] font-bold text-[#FFFDF8]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                      <span className="font-bold text-[#64748B]">{ui.select.labelStats}</span>
                      <span className="font-display font-bold text-[#181A1F]">
                        {ui.select.statsFormat(char.maxHp, char.baseEnergy)}
                      </span>
                    </div>

                    {char.playable ? (
                      <>
                        <ArkFrame
                          chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
                          fill="rgba(245,239,224,0.85)"
                          stroke="rgba(24,26,31,0.24)"
                          strokeWidth={1.2}
                        >
                          <div className="flex w-full items-center gap-3 p-2.5">
                            <RelicBadge relicId={relic.id} size={42} showTooltip={false} />
                            <div className="text-left">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-black text-[#181A1F]">
                                  {relic.name}
                                </span>
                                <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold text-[#F0BE00]">
                                  {ui.select.startingPluginBadge}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs leading-relaxed text-[#4A4F5A]">
                                {relic.description}
                              </p>
                            </div>
                          </div>
                        </ArkFrame>

                        {previewCardIds.length > 0 && (
                          <div className="flex flex-nowrap gap-2.5 overflow-x-auto pb-0.5">
                            {previewCardIds.map((defId) => (
                              <div key={defId} className="shrink-0">
                                <CardView defId={defId} scale={0.39} playable={false} />
                              </div>
                            ))}
                          </div>
                        )}

                        {renderStressPicker(false)}

                        <div className="mt-1 flex items-center justify-end">
                          {renderActionButtons(false)}
                        </div>
                      </>
                    ) : (
                      <>
                        <ArkFrame
                          chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                          fill="#F7F1E2"
                          stroke="#181A1F"
                          strokeWidth={1.4}
                          cornerAccent="hazard-boss"
                        >
                          <div className="flex w-full flex-col gap-2 px-5 py-4">
                            <div className="flex items-center gap-2 text-sm font-black text-[#181A1F]">
                              <Construction size={17} className="text-[#D97706]" />
                              <span>{ui.select.wipNoticeTitle}</span>
                            </div>
                            <p className="text-xs leading-relaxed text-[#4A4F5A]">
                              「{char.quote}」
                            </p>
                            <p className="font-mono-ui text-[10.5px] font-semibold text-[#5B606B]">
                              {ui.select.wipNoticeBody(CHARACTER_ORDER.length - 1)}
                            </p>
                          </div>
                        </ArkFrame>
                        <div className="mt-1 flex items-center justify-end">
                          {renderActionButtons(false)}
                        </div>
                      </>
                    )}
                  </div>
                </ArkFrame>
              </section>
            </div>
          </div>
        </FitStage>
      </main>
      {relicModal}
      {stressListModal}
    </div>
  );
}

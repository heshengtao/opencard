import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Construction, Info, Sparkles } from 'lucide-react';
import { CHARACTER_ORDER } from '../engine/data/characters';
import type { CharacterId, PlayableCharacterId } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { CardView } from './CardView';
import { CropMarks, V2FloorRings, V2GeometricBackdrop } from './EditorialDecor';
import { FitStage } from './FitStage';
import { RelicBadge } from './GameArtUI';

export function CharacterSelectScreen({
  selectedId,
  mode = 'standard',
  onSelect,
  onBack,
  onStartRun,
}: {
  selectedId: CharacterId;
  mode?: 'standard' | 'endless';
  onSelect: (id: CharacterId) => void;
  onBack: () => void;
  onStartRun: (id: PlayableCharacterId) => void;
}) {
  const { ui, tCharacter, tRelic } = useI18n();
  const { height, isCompact, isCompactLandscape } = useViewportSize();
  const [showRelicInfo, setShowRelicInfo] = useState(false);
  const isShortDesktop = !isCompact && height < 520;
  const char = tCharacter(selectedId);
  const relic = tRelic(char.startingRelicId);
  const idx = CHARACTER_ORDER.indexOf(selectedId) + 1;
  const previewCardIds = Array.from(new Set(char.startingDeck)).slice(0, 4);

  const renderStartCta = (mode: 'desktop' | 'compact') => {
    const compact = mode === 'compact';
    return (
      <button
        type="button"
        data-select-start={compact ? '' : undefined}
        onClick={() => onStartRun(char.id as PlayableCharacterId)}
        className={
          compact
            ? 'group w-full cursor-pointer touch-safe-button'
            : 'group cursor-pointer transition-transform duration-150 hover:-translate-y-0.5'
        }
      >
        <ArkFrame
          chamfer={{ tl: 12, tr: 6, br: 18, bl: 6 }}
          fill="#1D2026"
          stroke="#1D2026"
          strokeWidth={1.5}
          cornerAccent="yellow-br"
          shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.24))"
          className={compact ? 'h-[50px] w-full' : 'h-[50px]'}
        >
          <span
            className={
              compact
                ? 'flex items-center justify-center gap-3 px-8 text-sm font-black tracking-[0.12em] text-[#FFFFFF]'
                : 'flex items-center gap-3 px-8 text-sm font-black tracking-[0.12em] text-[#FFFFFF]'
            }
          >
            <span>{ui.select.startRunCta}</span>
            <ArrowRight
              size={16}
              className="text-[#F0BE00] transition-transform group-hover:translate-x-1"
            />
          </span>
        </ArkFrame>
      </button>
    );
  };

  const renderSwitchCta = (mode: 'desktop' | 'compact') => {
    const compact = mode === 'compact';
    return (
      <button
        type="button"
        data-select-start={compact ? '' : undefined}
        onClick={() => onSelect('deepseek')}
        className={
          compact
            ? 'group w-full cursor-pointer touch-safe-button'
            : 'cursor-pointer transition-transform hover:-translate-y-0.5'
        }
      >
        <ArkFrame
          chamfer={{ tl: 10, tr: 6, br: 14, bl: 6 }}
          fill="#1D2026"
          stroke="#1D2026"
          strokeWidth={1.4}
          cornerAccent="yellow-br"
          shadow={compact ? 'drop-shadow(0 8px 18px rgba(24,26,31,0.24))' : undefined}
          className={compact ? 'h-[50px] w-full' : 'h-[46px]'}
        >
          <span
            className={
              compact
                ? 'flex items-center justify-center gap-2 px-6 text-xs font-black tracking-[0.1em] text-[#FFFFFF]'
                : 'flex items-center gap-2 px-6 text-xs font-black tracking-[0.1em] text-[#FFFFFF]'
            }
          >
            <span>{ui.select.switchToDeepSeekCta}</span>
            <ArrowRight size={15} className="text-[#F0BE00]" />
          </span>
        </ArkFrame>
      </button>
    );
  };

  if (isCompact) {
    const renderChip = (id: CharacterId) => {
      const c = tCharacter(id);
      const crop = PORTRAIT_CROP[id];
      const active = id === selectedId;
      return (
        <button
          key={id}
          type="button"
          data-model-chip={id}
          aria-pressed={active}
          onClick={() => onSelect(id)}
          title={`${c.name}${c.playable ? ui.select.tooltipPlayable : ui.select.tooltipWip}`}
          className={`touch-safe-button relative w-full min-w-0 overflow-hidden border-2 transition-colors ${
            isCompactLandscape ? 'h-[36px]' : 'h-[44px]'
          } ${active ? 'border-[#F0BE00] bg-[#F0BE00]' : 'border-transparent'}`}
        >
          <ArkFrame
            chamfer={{ tl: 5, tr: 5, br: 5, bl: 5 }}
            fill={active ? '#FFF9E6' : c.playable ? '#EFE9DA' : '#E7E1D3'}
            stroke={active ? '#181A1F' : 'rgba(24,26,31,0.32)'}
            strokeWidth={active ? 2 : 1.15}
            className="h-full w-full"
          >
            <div className="relative h-full w-full overflow-hidden">
              <img
                src={assetUrl(c.sprite)}
                alt={c.name}
                draggable={false}
                decoding="async"
                className={`pointer-events-none h-full w-full object-cover ${
                  c.playable ? '' : 'saturate-[0.72]'
                }`}
                style={{
                  objectPosition: crop.chipOrigin,
                  transform: `scale(${crop.chipScale})`,
                  transformOrigin: crop.chipOrigin,
                }}
              />
              {c.playable ? (
                <span
                  className={`pointer-events-none absolute right-0.5 top-0.5 border border-[#FFFDF8] bg-[#2563EB] ${
                    isCompactLandscape ? 'h-1.5 w-1.5' : 'h-2 w-2'
                  }`}
                />
              ) : (
                <span className="pointer-events-none absolute right-0 top-0 bg-[#181A1F]/80 px-[2px] font-mono-ui text-[6.5px] font-bold leading-tight text-[#F0BE00]">
                  {ui.common.wip}
                </span>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#FFFDF8]/94 px-[1px] py-[1px]">
                <span
                  className={`block truncate text-center font-mono-ui font-bold leading-tight tracking-tight text-[#181A1F] ${
                    isCompactLandscape ? 'text-[7px]' : 'text-[7.5px]'
                  }`}
                >
                  {c.watermark}
                </span>
              </div>
            </div>
          </ArkFrame>
        </button>
      );
    };

    const header = (
      <header className="relative z-20 flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] px-3 pt-[env(safe-area-inset-top,0px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-3 w-3 bg-[#F0BE00]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
        <div className={`flex w-full items-center justify-between ${isCompactLandscape ? 'h-[38px]' : 'h-11'}`}>
          <button
            type="button"
            onClick={onBack}
            className="touch-safe-button shrink-0 cursor-pointer"
          >
            <ArkFrame
              shape="bevel-tab"
              fill="#1D2026"
              stroke="#1D2026"
              strokeWidth={1.2}
              className={isCompactLandscape ? 'h-[28px]' : 'h-[34px]'}
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap px-3.5 text-xs font-bold tracking-[0.08em] text-[#FFFFFF]">
                <ArrowLeft size={14} strokeWidth={2.5} />
                <span>{ui.common.back}</span>
              </span>
            </ArkFrame>
          </button>

          <div className="flex min-w-0 items-center justify-end gap-2 font-mono-ui text-[10.5px] font-bold tracking-[0.1em] text-[#181A1F]">
            <span className="inline-block h-3 w-[4px] shrink-0 bg-[#F0BE00]" />
            <span className="whitespace-nowrap">
              ARCHIVE // {String(idx).padStart(2, '0')} / {String(CHARACTER_ORDER.length).padStart(2, '0')}
            </span>
          </div>
        </div>
      </header>
    );

    const rosterGrid = (
      <div data-model-roster className={`grid grid-cols-7 ${isCompactLandscape ? 'gap-1' : 'gap-1.5'}`}>
        {CHARACTER_ORDER.map(renderChip)}
      </div>
    );

    const statusBadge = char.playable ? (
      <span className="inline-flex shrink-0 items-center gap-1 bg-[#2563EB] px-1.5 py-[3px] font-mono-ui text-[8.5px] font-bold leading-none tracking-[0.04em] text-[#FFFFFF]">
        <Sparkles size={10} />
        <span>{ui.select.statusPlayable}</span>
      </span>
    ) : (
      <span className="inline-flex shrink-0 items-center gap-1 border border-[#181A1F] bg-[#F0BE00] px-1.5 py-[3px] font-mono-ui text-[8.5px] font-black leading-none tracking-[0.04em] text-[#181A1F]">
        <Construction size={10} />
        <span>{ui.select.statusWip}</span>
      </span>
    );

    const bioBlock = (landscape: boolean) => (
      <div
        className={`flex min-w-0 shrink-0 flex-col gap-1 ${
          landscape ? 'justify-center p-2.5' : 'justify-start px-3.5 py-2.5'
        }`}
      >
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <span
            className="inline-block h-5 w-[4px] shrink-0"
            style={{ backgroundColor: char.accentColor }}
          />
          <h2
            className={`min-w-0 flex-1 truncate font-black leading-tight tracking-[0.03em] text-[#181A1F] ${
              landscape ? 'text-[19px]' : 'text-[20px]'
            }`}
          >
            {char.name}
          </h2>
          {statusBadge}
        </div>
        <p className="shrink-0 truncate text-[11px] font-medium leading-snug text-[#3A3F49]">
          {char.positioning}
        </p>
        <p className="line-clamp-2 shrink-0 text-xs leading-snug text-[#2B2F38]">
          {char.bio[0] ?? char.bio.join(' ')}
        </p>
        {char.playable && (
          <button
            type="button"
            data-select-relic-info={relic.id}
            onClick={() => setShowRelicInfo(true)}
            className="touch-safe-button mt-0.5 flex w-fit max-w-full cursor-pointer items-center gap-1.5 border border-[#181A1F]/35 bg-[#FAF6EC] px-2 py-1 text-left"
          >
            <span className="pointer-events-none shrink-0">
              <RelicBadge relicId={relic.id} size={20} showTooltip={false} />
            </span>
            <span className="truncate text-[10.5px] font-black text-[#181A1F]">{relic.name}</span>
            <Info size={11} className="shrink-0 text-[#5B606B]" />
          </button>
        )}
        {!char.playable && (
          <p className="shrink-0 truncate font-mono-ui text-[9.5px] font-semibold leading-tight text-[#B45309]">
            {ui.select.wipNoticeTitle}
          </p>
        )}
      </div>
    );

    const bustStage = (landscape: boolean) => {
      const crop = PORTRAIT_CROP[selectedId];
      const bustX = Number.parseFloat(crop.bustOrigin.split(' ')[0] ?? '50') || 50;
      return (
        <div
          className={`relative min-h-0 overflow-hidden ${
            landscape ? 'h-full w-[54%] shrink-0' : 'w-full flex-1'
          }`}
        >
          <div
            className={`pointer-events-none absolute select-none whitespace-nowrap font-display font-bold leading-none tracking-[0.03em] ${
              landscape ? 'left-2 top-1 text-[34px]' : 'left-3 top-2 text-[52px]'
            }`}
            style={{ color: 'rgba(24, 26, 31, 0.08)' }}
          >
            {char.watermark}
          </div>
          <img
            key={char.id}
            src={assetUrl(char.sprite)}
            alt={char.name}
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute max-w-none select-none"
            style={{
              height: `${Math.round(crop.bustScale * 104)}%`,
              left: landscape ? '47%' : '50%',
              top: '1.5%',
              transform: `translateX(-${bustX}%)`,
            }}
          />
        </div>
      );
    };

    const footer = (
      <footer
        className={`relative z-20 shrink-0 border-t-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/96 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] ${
          isCompactLandscape ? 'pt-1' : 'pt-2'
        }`}
      >
        {char.playable ? renderStartCta('compact') : renderSwitchCta('compact')}
      </footer>
    );

    return (
      <div
        data-screen="select"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />
        <CropMarks showSlashes={false} className="opacity-50" />

        {header}

        <main className="relative z-20 flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Top roster: all 14 models in a 7x2 grid directly under the header */}
          <div className={`relative z-20 shrink-0 ${isCompactLandscape ? 'px-2.5 pt-1.5' : 'px-3 pt-2'}`}>
            {rosterGrid}
          </div>

          {/* Center-lower half-body portrait + concise background info */}
          <div
            data-select-portrait
            className={`relative z-20 min-h-0 flex-1 ${
              isCompactLandscape ? 'mx-2.5 mt-1 mb-1.5' : 'mx-3 mt-2 mb-2'
            }`}
          >
            <ArkFrame
              chamfer={{ tl: 0, tr: 20, br: 0, bl: 20 }}
              fill="rgba(255,253,248,0.9)"
              stroke="#181A1F"
              strokeWidth={1.5}
              shadow="drop-shadow(0 10px 24px rgba(24,26,31,0.08))"
              className="h-full w-full"
            >
              <div className="flex h-full w-full flex-col overflow-hidden">
                <div className="flex h-[4px] w-full shrink-0">
                  <div className="w-20 bg-[#F0BE00]" />
                  <div className="flex-1 bg-[#181A1F]" />
                </div>
                {isCompactLandscape ? (
                  <div className="flex min-h-0 flex-1 flex-row overflow-hidden">
                    {bustStage(true)}
                    <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden border-l border-[#181A1F]/12">
                      {bioBlock(true)}
                    </div>
                  </div>
                ) : (
                  <>
                    {bustStage(false)}
                    <div className="h-px w-full shrink-0 bg-[#181A1F]/12" />
                    {bioBlock(false)}
                  </>
                )}
              </div>
            </ArkFrame>
          </div>
        </main>

        {footer}
        {showRelicInfo &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              data-select-relic-modal="true"
              className="fixed inset-0 z-[95] flex items-center justify-center bg-[#181A1F]/55 p-4 backdrop-blur-xs"
              onClick={() => setShowRelicInfo(false)}
            >
              <div
                className="w-full max-w-[330px] border-[2px] border-[#181A1F] bg-[#FFFDF8] p-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start gap-3">
                  <RelicBadge relicId={relic.id} size={46} showTooltip={false} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[14.5px] font-black text-[#181A1F]">{relic.name}</span>
                      <span className="bg-[#181A1F] px-1.5 py-[1px] font-mono-ui text-[8.5px] font-bold text-[#F0BE00]">
                        {ui.select.startingPluginBadge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-[1.5] text-[#2B2F38]">{relic.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRelicInfo(false)}
                  className="touch-safe-button mt-4 h-9 w-full cursor-pointer border border-[#181A1F] bg-[#181A1F] text-xs font-black text-[#F0BE00]"
                >
                  {ui.common.close}
                </button>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  return (
    <div
      data-screen="select"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />
      <CropMarks showSlashes={false} />

      {/* Top flat matte v2 bar */}
      <header className={`ark-enter-top relative z-20 flex shrink-0 items-center justify-between gap-2 border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] px-6 ${isShortDesktop ? 'py-1.5' : 'py-3'} md:px-12`}>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 bg-[#F0BE00] ${isShortDesktop ? 'h-3 w-3' : 'h-4 w-4'}`}
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 cursor-pointer transition-transform hover:-translate-x-0.5"
        >
          <ArkFrame
            shape="bevel-tab"
            fill="#1D2026"
            stroke="#1D2026"
            strokeWidth={1.2}
            className={isShortDesktop ? 'h-[30px]' : 'h-[36px] xl:h-[34px]'}
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap px-4 text-xs font-bold tracking-[0.08em] text-[#FFFFFF] sm:px-5">
              <ArrowLeft size={14} strokeWidth={2.5} />
              <span>{ui.common.back}</span>
            </span>
          </ArkFrame>
        </button>

        <div className="flex min-w-0 items-center justify-end gap-2 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#181A1F] sm:gap-3 sm:text-xs sm:tracking-[0.18em]">
          {mode === 'endless' && (
            <span className="shrink-0 bg-[#E04832] px-2 py-0.5 text-[9.5px] font-black tracking-[0.1em] text-[#FFFDF8]">
              ENDLESS // LOOP ∞
            </span>
          )}
          <span className="inline-block h-3.5 w-[5px] bg-[#F0BE00]" />
          <span className="whitespace-nowrap">
            <span className="hidden sm:inline">AI GIJINKA </span>ARCHIVE // {String(idx).padStart(2, '0')} / {String(CHARACTER_ORDER.length).padStart(2, '0')}
          </span>
          <span className="hidden bg-[#2563EB] px-2 py-0.5 text-[10px] tracking-[0.1em] text-[#FFFFFF] sm:inline">
            {ui.select.readyBadge(CHARACTER_ORDER.length - 1)}
          </span>
        </div>
      </header>

      {/* Main spread: 14-character selector rail | Full-body splash | Dossier */}
      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-4 py-2 md:px-8">
        <FitStage enabled minWidth={1160} maxWidth={1380} className="h-full min-h-0 w-full">
        <div className="grid w-full grid-cols-12 items-center gap-4 px-2 py-2">
        {/* Left Character Selector Grid */}
        <aside className="ark-enter-left z-20 col-span-2 border-r border-[#181A1F]/14 pr-3.5">
          <div className="mb-2 flex items-center justify-between gap-1 whitespace-nowrap font-mono-ui text-[9.5px] font-bold tracking-[0.1em] text-[#5B606B]">
            <span>{ui.select.rosterHeader(CHARACTER_ORDER.length)}</span>
            <span className="text-[#2563EB]">{ui.select.rosterPlayableLegend}</span>
          </div>
          <div className="grid max-h-[600px] grid-cols-2 gap-2 overflow-y-auto overflow-x-hidden p-1.5">
            {CHARACTER_ORDER.map((id) => {
              const c = tCharacter(id);
              const crop = PORTRAIT_CROP[id];
              const active = id === selectedId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelect(id)}
                  title={`${c.name}${c.playable ? ui.select.tooltipPlayable : ui.select.tooltipWip}`}
                  className={`shrink-0 cursor-pointer overflow-hidden transition-transform duration-150 ${
                    active ? 'scale-[1.04]' : 'opacity-82 hover:opacity-100'
                  }`}
                >
                  <ArkFrame
                    chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
                    fill={c.playable ? '#EFE9DA' : '#E7E1D3'}
                    stroke={active ? '#181A1F' : 'rgba(24,26,31,0.28)'}
                    strokeWidth={active ? 2 : 1.15}
                    shadow={active ? 'drop-shadow(0 5px 10px rgba(24,26,31,0.2))' : undefined}
                    className="h-[68px] w-[72px] overflow-hidden md:h-[70px] md:w-full"
                  >
                    <div className="relative h-full w-full overflow-hidden">
                      <img
                        src={c.sprite}
                        alt={c.name}
                        draggable={false}
                        className={`pointer-events-none h-full w-full object-cover ${c.playable ? '' : 'saturate-[0.72]'}`}
                        style={{
                          objectPosition: crop.chipOrigin,
                          transform: `scale(${crop.chipScale})`,
                          transformOrigin: crop.chipOrigin,
                        }}
                      />
                      {/* Status corner badge */}
                      {c.playable ? (
                        <span className="absolute right-1 top-1 h-2.5 w-2.5 border border-[#FFFDF8] bg-[#2563EB] shadow-xs" />
                      ) : (
                        <span className="absolute right-0 top-0 bg-[#181A1F]/80 px-1 py-[1px] font-mono-ui text-[7.5px] font-bold text-[#F0BE00]">
                          {ui.common.wip}
                        </span>
                      )}
                      {/* Crisp bottom nameplate */}
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-[#FFFDF8]/94 px-1 py-[2px]">
                        <span
                          className="inline-block h-[3px] w-1.5 shrink-0"
                          style={{ backgroundColor: c.accentColor }}
                        />
                        <span className="truncate font-mono-ui text-[9px] font-bold text-[#181A1F]">
                          {c.watermark}
                        </span>
                      </div>
                    </div>
                  </ArkFrame>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Full-body Splash on flat v2 concentric rings + triangle */}
        <section className="relative col-span-4 flex h-[600px] flex-col items-center justify-end overflow-hidden pb-3">
          <div
            className="pointer-events-none absolute left-1 top-[8%] select-none font-display text-[86px] font-bold leading-none tracking-[0.04em]"
            style={{ color: 'rgba(24, 26, 31, 0.08)' }}
          >
            {char.watermark}
          </div>

          <img
            key={char.id}
            src={assetUrl(char.sprite)}
            alt={char.name}
            draggable={false}
            decoding="async"
            className="animate-fade-in-up relative z-10 max-h-[82%] w-auto select-none object-contain"
          />
          <V2FloorRings accent={char.playable ? '#F0BE00' : '#64748B'} className="relative z-0 -mt-6 w-[260px] max-w-[92%]" />
        </section>

        {/* Right Closed-Outline Architectural Dossier */}
        <section className="col-span-6">
          <ArkFrame
            chamfer={{ tl: 0, tr: 18, br: 0, bl: 18 }}
            fill="#FAF6EC"
            stroke="#181A1F"
            strokeWidth={1.8}
            shadow="drop-shadow(0 6px 14px rgba(24,26,31,0.08))"
          >
            <div className="flex w-full flex-col gap-2.5 p-3.5 sm:p-5 md:p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-block h-7 w-[5px]"
                      style={{ backgroundColor: char.accentColor }}
                    />
                    <h2 className="text-[24px] font-black leading-tight tracking-[0.04em] text-[#181A1F] md:text-[32px] xl:text-[36px]">
                      {char.name}
                    </h2>
                  </div>

                  {char.playable ? (
                    <span className="flex items-center gap-1.5 bg-[#2563EB] px-3 py-1 font-mono-ui text-[11px] font-bold tracking-[0.12em] text-[#FFFFFF]">
                      <Sparkles size={13} />
                      {ui.select.statusPlayable}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 border border-[#181A1F] bg-[#F0BE00] px-3 py-1 font-mono-ui text-[11px] font-black tracking-[0.12em] text-[#181A1F]">
                      <Construction size={13} />
                      {ui.select.statusWip}
                    </span>
                  )}
                </div>

                <p className="mt-1 font-mono-ui text-[11px] font-semibold tracking-[0.18em] text-[#5B606B]">
                  {char.enName} // {char.roleTitle} · {char.appearanceTag}
                </p>
                <div className="mt-3 flex items-center gap-1.5">
                  <span
                    className="h-[4px] w-16"
                    style={{ backgroundColor: char.playable ? '#F0BE00' : '#94A3B8' }}
                  />
                  <span className="h-[1px] flex-1 bg-[#181A1F]/16" />
                </div>
              </div>

              <div className="space-y-0.5 text-[13.5px] leading-relaxed text-[#2B2F38]">
                {char.bio.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              <div className="grid grid-cols-[72px_1fr] gap-y-2 border-y border-[#181A1F]/14 py-3 text-[13px]">
                <span className="font-bold text-[#5B606B]">{ui.select.labelPositioning}</span>
                <span className="font-medium text-[#181A1F]">{char.positioning}</span>
                <span className="font-bold text-[#5B606B]">{ui.select.labelArchetypes}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {char.archetypes.map((kw) => {
                    const isWipTag = kw === '施工中' || kw === 'WIP';
                    return (
                      <span
                        key={kw}
                        className="px-2 py-0.5 text-[11.5px] font-black tracking-[0.04em]"
                        style={{
                          backgroundColor: isWipTag ? '#E5DFD0' : char.accentColor,
                          color: isWipTag ? '#4A4F5A' : '#FFFFFF',
                        }}
                      >
                        {kw}
                      </span>
                    );
                  })}
                </div>
                <span className="font-bold text-[#5B606B]">{ui.select.labelStats}</span>
                <span className="font-display font-bold text-[#181A1F]">
                  {ui.select.statsFormat(char.maxHp, char.baseEnergy)}
                </span>
                <span className="font-bold text-[#5B606B]">{ui.select.labelSymbol}</span>
                <span className="font-medium text-[#181A1F]">{char.symbolName}</span>
              </div>

              {char.playable ? (
                <>
                  <ArkFrame
                    chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
                    fill="rgba(245,239,224,0.8)"
                    stroke="rgba(24,26,31,0.24)"
                    strokeWidth={1.2}
                  >
                    <div className="flex w-full items-center gap-3 p-2.5">
                      <RelicBadge relicId={relic.id} size={42} showTooltip={false} />
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black tracking-wider text-[#181A1F]">
                            {relic.name}
                          </span>
                          <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#F0BE00]">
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
                    <div>
                      <div className="mb-1.5 font-mono-ui text-[10px] font-bold tracking-[0.16em] text-[#5B606B]">
                        {ui.select.startingDeckHeader(char.startingDeck.length)}
                      </div>
                      <div className="flex flex-nowrap gap-2.5 overflow-x-auto pb-1 pt-0.5">
                        {previewCardIds.map((defId) => (
                          <div key={defId} className="shrink-0">
                            <CardView defId={defId} scale={0.39} playable={false} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-1 hidden items-center justify-end md:flex">
                    {renderStartCta('desktop')}
                  </div>
                </>
              ) : (
                <>
                  {/* Under Construction Architectural Notice */}
                  <ArkFrame
                    chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                    fill="#F7F1E2"
                    stroke="#181A1F"
                    strokeWidth={1.4}
                    cornerAccent="hazard-boss"
                  >
                    <div className="flex w-full flex-col gap-2 px-5 py-5">
                      <div className="flex items-center gap-2 text-sm font-black tracking-[0.08em] text-[#181A1F]">
                        <Construction size={17} className="text-[#D97706]" />
                        <span>{ui.select.wipNoticeTitle}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#4A4F5A]">
                        「{char.quote}」
                      </p>
                      <p className="font-mono-ui text-[10.5px] font-semibold tracking-[0.06em] text-[#5B606B]">
                        {ui.select.wipNoticeBody(CHARACTER_ORDER.length - 1)}
                      </p>
                    </div>
                  </ArkFrame>

                  <div className="mt-1 hidden flex-wrap items-center justify-end gap-3 md:flex">
                    {renderSwitchCta('desktop')}
                  </div>
                </>
              )}
            </div>
          </ArkFrame>
        </section>
        </div>
        </FitStage>
      </main>
    </div>
  );
}

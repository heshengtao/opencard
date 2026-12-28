import { useState } from 'react';
import { ChevronsRight, RotateCcw, Users, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CropMarks, V2FloorRings, V2GeometricBackdrop, V2TowerWireframe } from './EditorialDecor';
import { FitStage } from './FitStage';
import { OrnatePlaqueButton } from './GameArtUI';

export function HomeScreen({
  hasSave,
  onStartNew,
  onOpenCoop,
  onContinue,
  onOpenKnowledge,
  onOpenSettings,
}: {
  hasSave: boolean;
  onStartNew: () => void;
  onOpenCoop?: () => void;
  onContinue: () => void;
  onOpenKnowledge: () => void;
  onOpenSettings: () => void;
}) {
  const [showCoop, setShowCoop] = useState(false);
  const { ui, tCharacter } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const deepseek = tCharacter('deepseek');

  const renderSoloButton = (mode: 'desktop' | 'compact', frameClassName?: string) => {
    const compact = mode === 'compact';
    return (
      <button
        type="button"
        onClick={onStartNew}
        aria-label={compact ? ui.home.navSoloTitle : undefined}
        className={
          compact
            ? 'touch-safe-button group block w-full cursor-pointer text-left'
            : 'group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5'
        }
      >
        <ArkFrame
          shape="bevel-nav"
          fill="#1D2026"
          stroke="#1D2026"
          strokeWidth={1.5}
          cornerAccent="bevel-nav-yellow"
          shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.22))"
          className={frameClassName ?? (compact ? 'h-[62px] w-full' : 'h-[62px] w-full md:h-[80px]')}
        >
          <div
            className={
              compact
                ? 'flex h-full w-full items-center justify-between pl-5 pr-4'
                : 'flex w-full items-center justify-between pl-5 pr-4 sm:pl-6 sm:pr-5 md:pl-8 md:pr-6 lg:pl-10 lg:pr-8'
            }
          >
            <div className={compact ? 'flex min-w-0 items-center gap-3' : 'flex items-center gap-3 md:gap-4 lg:gap-5'}>
              <span
                className={
                  compact
                    ? 'font-display text-[24px] font-bold leading-none text-[#F0BE00]'
                    : 'font-display text-[24px] font-bold leading-none text-[#F0BE00] md:text-[30px]'
                }
              >
                01
              </span>
              <span className={compact ? 'h-6 w-[1px] shrink-0 bg-[#FFFDF8]/30' : 'h-6 w-[1px] bg-[#FFFDF8]/30 md:h-8'} />
              <div className={compact ? 'min-w-0' : undefined}>
                <div
                  className={
                    compact
                      ? 'whitespace-nowrap text-[18px] font-black leading-tight tracking-[0.08em] text-[#FFFDF8]'
                      : 'whitespace-nowrap text-[18px] font-black leading-tight tracking-[0.08em] text-[#FFFDF8] sm:text-[19px] md:text-[20px] lg:text-[22px]'
                  }
                >
                  {ui.home.navSoloTitle}
                </div>
                <div
                  className={
                    compact
                      ? 'mt-0.5 whitespace-nowrap font-mono-ui text-[9px] font-medium leading-tight tracking-[0.22em] text-[#FFFDF8]/70'
                      : 'whitespace-nowrap font-mono-ui mt-0.5 text-[8.5px] font-medium tracking-[0.22em] text-[#FFFDF8]/70 md:text-[10px] md:tracking-[0.32em]'
                  }
                >
                  {ui.home.navSoloSub}
                </div>
              </div>
            </div>
            <ChevronsRight
              size={22}
              className={
                compact
                  ? 'shrink-0 text-[#FFFDF8]/85'
                  : 'text-[#FFFDF8]/85 transition-transform group-hover:translate-x-1 group-hover:text-[#F0BE00]'
              }
            />
          </div>
        </ArkFrame>
      </button>
    );
  };

  const renderResumeButton = (mode: 'desktop' | 'compact', frameClassName?: string) => {
    const compact = mode === 'compact';
    return (
      <button
        type="button"
        onClick={onContinue}
        className={
          compact
            ? 'touch-safe-button group block w-full cursor-pointer text-left'
            : 'group mt-2 w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5'
        }
      >
        <ArkFrame
          chamfer={{ tl: 10, tr: 10, br: 10, bl: 0 }}
          fill="rgba(255,253,248,0.88)"
          stroke="#2563EB"
          strokeWidth={1.4}
          className={frameClassName ?? 'h-[44px] w-full'}
        >
          <div className={compact ? 'flex h-full w-full items-center justify-between px-4' : 'flex w-full items-center justify-between px-6'}>
            <div className={compact ? 'flex min-w-0 items-center gap-2.5' : 'flex items-center gap-3'}>
              <RotateCcw size={15} className={compact ? 'shrink-0 text-[#2563EB]' : 'text-[#2563EB]'} />
              <span
                className={
                  compact
                    ? 'whitespace-nowrap text-[13px] font-bold tracking-[0.06em] text-[#1D4ED8]'
                    : 'text-[14px] font-bold tracking-[0.08em] text-[#1D4ED8]'
                }
              >
                {ui.home.resumeRun}
              </span>
              <span className={compact ? 'font-mono-ui text-[9px] tracking-[0.14em] text-[#5B606B]' : 'font-mono-ui text-[9.5px] tracking-[0.18em] text-[#5B606B]'}>
                // RESUME
              </span>
            </div>
            <ChevronsRight
              size={16}
              className={compact ? 'shrink-0 text-[#2563EB]' : 'text-[#2563EB] transition-transform group-hover:translate-x-1'}
            />
          </div>
        </ArkFrame>
      </button>
    );
  };

  const renderPlaqueButton = ({
    mode,
    num,
    title,
    sub,
    onClick,
    frameClassName,
    desktopSubClass,
  }: {
    mode: 'desktop' | 'compact';
    num: string;
    title: string;
    sub: string;
    onClick: () => void;
    frameClassName?: string;
    desktopSubClass?: string;
  }) => {
    const compact = mode === 'compact';
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={compact ? title : undefined}
        className={
          compact
            ? 'touch-safe-button group block w-full cursor-pointer text-left'
            : 'group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5'
        }
      >
        <ArkFrame
          chamfer={{ tl: 16, tr: 16, br: 16, bl: 0 }}
          fill={compact ? 'rgba(255,253,248,0.9)' : 'rgba(255,253,248,0.84)'}
          stroke="#181A1F"
          strokeWidth={1.5}
          shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.06))"
          className={frameClassName ?? (compact ? 'h-[52px] w-full' : 'h-[54px] w-full md:h-[64px] lg:h-[72px]')}
        >
          <div
            className={
              compact
                ? 'flex h-full w-full items-center justify-between pl-5 pr-4'
                : 'flex w-full items-center justify-between pl-5 pr-4 sm:pl-6 sm:pr-5 md:pl-8 md:pr-8'
            }
          >
            <div className={compact ? 'flex min-w-0 items-center gap-3' : 'flex items-center gap-3 md:gap-4 lg:gap-5'}>
              <span
                className={
                  compact
                    ? 'font-display text-[22px] font-bold leading-none text-[#181A1F]'
                    : 'font-display text-[22px] font-bold leading-none text-[#181A1F] md:text-[26px] lg:text-[28px]'
                }
              >
                {num}
              </span>
              <span className={compact ? 'h-6 w-[1px] shrink-0 bg-[#181A1F]/28' : 'h-6 w-[1px] bg-[#181A1F]/28 md:h-8'} />
              <div className={compact ? 'min-w-0' : undefined}>
                <div
                  className={
                    compact
                      ? 'whitespace-nowrap text-[16px] font-black leading-tight tracking-[0.08em] text-[#181A1F]'
                      : 'whitespace-nowrap text-[17px] font-black leading-tight tracking-[0.08em] text-[#181A1F] sm:text-[18px] md:text-[18px] lg:text-[20px]'
                  }
                >
                  {title}
                </div>
                <div
                  className={
                    compact
                      ? 'mt-0.5 whitespace-nowrap font-mono-ui text-[8.5px] font-medium leading-tight tracking-[0.18em] text-[#4A4F5A]'
                      : desktopSubClass ??
                        'whitespace-nowrap font-mono-ui mt-0.5 text-[8.5px] font-medium tracking-[0.18em] text-[#4A4F5A] md:text-[9px] md:tracking-[0.2em] lg:text-[10px] lg:tracking-[0.26em]'
                  }
                >
                  {sub}
                </div>
              </div>
            </div>
            <ChevronsRight
              size={20}
              className={
                compact
                  ? 'shrink-0 text-[#181A1F]/65'
                  : 'text-[#181A1F]/65 transition-transform group-hover:translate-x-1 group-hover:text-[#181A1F]'
              }
            />
          </div>
        </ArkFrame>
      </button>
    );
  };

  const coopModal = showCoop ? (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#181A1F]/45 p-3"
      onClick={(e) => {
        e.stopPropagation();
        setShowCoop(false);
      }}
    >
      <div
        className="h-[calc(100dvh-24px)] max-h-[560px] w-full max-w-[520px]"
        onClick={(e) => e.stopPropagation()}
      >
        <FitStage enabled maxWidth={isCompactLandscape ? 680 : 480} className="h-full w-full">
          <ArkFrame
            chamfer={{ tl: 0, tr: 18, br: 0, bl: 18 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
            shadow="drop-shadow(0 24px 48px rgba(24,26,31,0.22))"
            className="w-full"
          >
            <div className="relative flex w-full flex-col text-[#181A1F]">
              <div className="flex h-[5px] w-full shrink-0">
                <div className="w-24 bg-[#F0BE00]" />
                <div className="flex-1 bg-[#181A1F]" />
              </div>
              <div className="relative p-4 pt-5 sm:p-7">
                <button
                  type="button"
                  onClick={() => setShowCoop(false)}
                  aria-label={ui.common.close}
                  className="touch-safe-button absolute right-3 top-4 flex h-9 w-9 cursor-pointer items-center justify-center border border-[#181A1F]/30 bg-[#F5EFE0] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#FFFDF8]"
                >
                  <X size={16} />
                </button>

                <div className="flex items-center gap-2 text-[#2563EB]">
                  <Users size={17} />
                  <span className="font-mono-ui text-[10px] font-semibold tracking-[0.18em] sm:text-[11px] sm:tracking-[0.2em]">
                    MULTIPLAYER // ROADMAP
                  </span>
                </div>
                <h2 className="mt-1.5 pr-10 text-[19px] font-black leading-tight tracking-[0.05em] text-[#181A1F] sm:mt-2 sm:text-2xl sm:tracking-[0.06em]">
                  {ui.home.coopModalTitle}
                </h2>
                <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3">
                  <span className="h-[4px] w-12 bg-[#F0BE00]" />
                  <span className="h-[1px] flex-1 bg-[#181A1F]/16" />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#2B2F38] sm:mt-4 sm:text-sm">
                  {ui.home.coopModalBodyBeforeCode}
                  <code className="font-mono-ui bg-[#F5EFE0] px-1.5 py-0.5 text-xs font-semibold text-[#181A1F]">
                    players[]
                  </code>
                  {ui.home.coopModalBodyMid}
                  <strong>Cloudflare Workers + Durable Objects</strong>
                  {ui.home.coopModalBodyAfterBold}
                </p>
                <div className="mt-4 flex justify-end sm:mt-6">
                  <OrnatePlaqueButton
                    variant="primary"
                    onClick={() => setShowCoop(false)}
                    className="max-xl:min-h-[36px]"
                  >
                    {ui.home.coopModalCta}
                  </OrnatePlaqueButton>
                </div>
              </div>
            </div>
          </ArkFrame>
        </FitStage>
      </div>
    </div>
  ) : null;

  if (isCompact) {
    const titleLockup = (compactLandscape: boolean) => (
      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span
            className={`font-mono-ui font-bold tracking-[0.18em] text-[#181A1F]/80 ${
              compactLandscape ? 'text-[9.5px]' : 'text-[10px]'
            }`}
          >
            BENCHMARK ARENA
          </span>
          <span className={`h-[1.5px] bg-[#181A1F]/60 ${compactLandscape ? 'w-8' : 'w-10'}`} />
        </div>
        <h1
          className={
            compactLandscape
              ? 'mt-1 text-[28px] font-black leading-none tracking-[0.05em] text-[#181A1F]'
              : 'mt-1.5 text-[34px] font-black leading-none tracking-[0.06em] text-[#181A1F]'
          }
        >
          {ui.home.title}
        </h1>
        <div className={compactLandscape ? 'mt-1.5 flex items-center gap-3' : 'mt-2 flex items-center gap-3.5'}>
          <span
            className={`font-mono-ui font-semibold tracking-[0.26em] text-[#2B2F38] ${
              compactLandscape ? 'text-[9.5px]' : 'text-[10px]'
            }`}
          >
            / EVAL ∞
          </span>
          <span
            className={`inline-block bg-[#F0BE00] ${compactLandscape ? 'h-[6px] w-16' : 'h-[7px] w-20'}`}
            style={{ transform: 'skewX(-30deg)' }}
          />
        </div>
        <p
          className={
            compactLandscape
              ? 'mt-1 line-clamp-1 font-mono-ui text-[9.5px] font-semibold tracking-[0.03em] text-[#4A4F5A]'
              : 'mt-1.5 line-clamp-2 font-mono-ui text-[10.5px] font-semibold leading-snug tracking-[0.03em] text-[#4A4F5A]'
          }
        >
          {ui.home.tagline}
        </p>
      </div>
    );

    const plaques = (frameClassName: string) => (
      <>
        {renderPlaqueButton({
          mode: 'compact',
          num: '02',
          title: ui.home.navCoopTitle,
          sub: ui.home.navCoopSub,
          onClick: () => (onOpenCoop ? onOpenCoop() : setShowCoop(true)),
          frameClassName,
        })}
        {renderPlaqueButton({
          mode: 'compact',
          num: '03',
          title: ui.home.navKnowledgeTitle,
          sub: ui.home.navKnowledgeSub,
          onClick: onOpenKnowledge,
          frameClassName,
        })}
        {renderPlaqueButton({
          mode: 'compact',
          num: '04',
          title: ui.home.navSettingsTitle,
          sub: ui.home.navSettingsSub,
          onClick: onOpenSettings,
          frameClassName,
        })}
      </>
    );

    return (
      <div
        data-screen="home"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        <V2GeometricBackdrop topLeftColor="#181A1F" topLeftSubColor="#F0BE00" bottomRightColor="#F0BE00" />
        <CropMarks showSlashes={false} className="opacity-60" />

        {/* Giant understated warm-taupe watermark */}
        <div
          className="pointer-events-none absolute left-[6%] top-[22%] z-0 select-none font-display text-[22vw] font-bold leading-none tracking-[0.03em]"
          style={{ color: 'rgba(130, 120, 102, 0.18)' }}
        >
          EVAL ∞
        </div>

        {/* Top-right version badge */}
        <div className="pointer-events-none absolute right-3 top-2.5 z-20">
          <ArkFrame
            chamfer={{ tl: 0, tr: 0, br: 7, bl: 0 }}
            fill="rgba(255,253,248,0.9)"
            stroke="#181A1F"
            strokeWidth={1.2}
          >
            <span className="px-2 py-[3px] font-mono-ui text-[8.5px] font-bold tracking-[0.1em] text-[#181A1F]">
              EVAL ∞ // LOCAL
            </span>
          </ArkFrame>
        </div>

        {isCompactLandscape ? (
          <div className="relative z-20 flex min-h-0 w-full flex-1 flex-row">
            {/* Left command rail */}
            <div className="relative flex h-full min-h-0 w-[53%] shrink-0 flex-col justify-center py-2 pl-9 pr-3">
              <div className="pointer-events-none absolute inset-y-3 left-6 w-px bg-[#181A1F]/14" />
              {titleLockup(true)}

              <nav className="mt-2 flex w-full flex-col gap-1.5">
                {renderSoloButton('compact', 'h-[48px] w-full')}
                {hasSave && renderResumeButton('compact', 'h-[34px] w-full')}
                {plaques('h-[40px] w-full')}
              </nav>
            </div>

            {/* Right full-height cover splash */}
            <div className="relative h-full min-h-0 min-w-0 flex-1 overflow-hidden">
              <V2TowerWireframe className="absolute bottom-0 right-2 h-[88%] w-auto" />

              <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-end overflow-hidden pr-3 pt-1">
                <img
                  data-home-hero
                  src={assetUrl(deepseek.sprite)}
                  alt={deepseek.name}
                  draggable={false}
                  decoding="async"
                  className="relative z-10 max-h-[86%] w-auto max-w-full select-none object-contain object-bottom"
                />
                <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-5 w-[180px]" />
              </div>

              <div className="pointer-events-none absolute left-3 top-3 z-20 font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#181A1F]/70">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 bg-[#2563EB]" />
                  DEEPSEEK-CHAN
                </div>
                <div className="mt-0.5 pl-3.5 font-medium text-[#4A4F5A]">// DS-01</div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Compact portrait title block */}
            <div className="relative z-20 shrink-0 px-6 pt-8 pb-1">{titleLockup(false)}</div>

            {/* Large centerpiece cover illustration + v2 tower wireframe */}
            <div className="relative z-10 min-h-0 w-full flex-1 overflow-hidden">
              <V2TowerWireframe className="absolute bottom-0 right-[-2%] h-[92%] w-auto" />

              <div className="pointer-events-none absolute left-6 top-2 z-20 font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#181A1F]/70">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                  DEEPSEEK-CHAN
                </div>
                <div className="mt-0.5 pl-3.5 font-medium text-[#4A4F5A]">// UNIT DS-01</div>
              </div>

              <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-end overflow-hidden pb-1">
                <img
                  data-home-hero
                  src={assetUrl(deepseek.sprite)}
                  alt={deepseek.name}
                  draggable={false}
                  decoding="async"
                  className="relative z-10 max-h-[88%] w-auto max-w-full select-none object-contain object-bottom"
                />
                <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-6 w-[210px]" />
              </div>
            </div>

            {/* Bottom stacked desktop-style numbered action dock */}
            <div className="relative z-30 shrink-0 px-5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
              <nav className="relative mx-auto flex w-full max-w-[400px] flex-col gap-2 pl-3">
                <div className="pointer-events-none absolute inset-y-1 left-0 w-px bg-[#181A1F]/14" />
                {renderSoloButton('compact', 'h-[62px] w-full')}
                {hasSave && renderResumeButton('compact', 'h-[38px] w-full')}
                {plaques('h-[52px] w-full')}
              </nav>
            </div>
          </>
        )}

        {coopModal}
      </div>
    );
  }

  return (
    <div
      data-screen="home"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 items-center justify-center overflow-hidden"
    >
      <V2GeometricBackdrop topLeftColor="#181A1F" topLeftSubColor="#F0BE00" bottomRightColor="#F0BE00" />
      <CropMarks showSlashes={false} />

      {/* Top-right clean version badge + 3x3 dot matrix */}
      <div className="pointer-events-none fixed right-3 top-3 z-20 flex flex-col items-end gap-2 md:right-6 md:top-5 md:gap-4">
        <ArkFrame
          chamfer={{ tl: 0, tr: 0, br: 10, bl: 0 }}
          fill="rgba(255,253,248,0.88)"
          stroke="#181A1F"
          strokeWidth={1.3}
        >
          <span className="px-2 py-1 font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#181A1F] md:px-3.5 md:py-1.5 md:text-[10.5px] md:tracking-[0.14em]">
            EVAL ∞ // LOCAL
          </span>
        </ArkFrame>
        <div className="mr-1 hidden grid-cols-3 gap-1.5 opacity-35 sm:grid">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className="h-[3px] w-[3px] rounded-full bg-[#181A1F]" />
          ))}
        </div>
      </div>

      {/* Giant understated warm-taupe watermark behind DeepSeek-chan */}
      <div
        className="pointer-events-none absolute left-[24%] top-[2%] select-none font-display text-[13.5vw] font-bold leading-none tracking-[0.03em]"
        style={{ color: 'rgba(130, 120, 102, 0.22)' }}
      >
        EVAL ∞
      </div>

      {/* Minimalist monochrome v2 stepped-tower wireframe behind DeepSeek-chan */}
      <V2TowerWireframe className="fixed bottom-0 right-[2%] z-0 h-[46vh] w-auto md:right-[5%] md:h-[90vh]" />

      {/* Main Layout */}
      <FitStage enabled minWidth={1160} maxWidth={1380} className="z-20 h-full min-h-0 w-full flex-1">
      <div className="grid w-full grid-cols-12 items-center gap-6 px-12 py-6">
        {/* Left architectural vertical guide rail with + crosshairs */}
        <div className="relative col-span-5 flex flex-col justify-between gap-6 pl-7">
          <div className="pointer-events-none absolute inset-y-4 left-0 w-px bg-[#181A1F]/16" />

          {/* Title Block */}
          <div className="ark-enter-left relative">
            <span className="pointer-events-none absolute -left-[33px] top-1 font-mono-ui text-xs text-[#181A1F]/55">
              +
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono-ui text-[11px] font-bold tracking-[0.2em] text-[#181A1F]/80">
                BENCHMARK ARENA // ∞
              </span>
              <span className="ark-bar-reveal h-[1.5px] w-16 bg-[#181A1F]/70" />
            </div>
            <h1 className="mt-2 text-[58px] font-black leading-none tracking-[0.06em] text-[#181A1F]">
              {ui.home.title}
            </h1>
            <div className="mt-3 flex items-center gap-5">
              <span className="font-mono-ui text-[13px] font-semibold tracking-[0.32em] text-[#2B2F38]">
                / EVAL ∞
              </span>
              <span
                className="ark-bar-reveal ark-delay-2 inline-block h-[9px] w-28 bg-[#F0BE00]"
                style={{ transform: 'skewX(-30deg)' }}
              />
            </div>
            <p className="mt-2 font-mono-ui text-[11px] font-semibold tracking-[0.08em] text-[#4A4F5A]">
              {ui.home.tagline}
            </p>
          </div>

          {/* Stacked Closed-Outline Arknights Option Cards (01 Solo / 02 Co-op / 03 Compendium / 04 Settings) */}
          <nav className="flex w-full max-w-[440px] flex-col gap-2 py-1 pr-3 md:gap-3">
            {/* 01 进入盲测 */}
            <div className="ark-enter-left ark-delay-1 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              {renderSoloButton('desktop')}
              {hasSave && renderResumeButton('desktop')}
            </div>

            {/* 02 联合盲测 */}
            <div className="ark-enter-left ark-delay-2 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              {renderPlaqueButton({
                mode: 'desktop',
                num: '02',
                title: ui.home.navCoopTitle,
                sub: ui.home.navCoopSub,
                onClick: () => (onOpenCoop ? onOpenCoop() : setShowCoop(true)),
              })}
            </div>

            {/* 03 知识库 */}
            <div className="ark-enter-left ark-delay-3 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              {renderPlaqueButton({
                mode: 'desktop',
                num: '03',
                title: ui.home.navKnowledgeTitle,
                sub: ui.home.navKnowledgeSub,
                onClick: onOpenKnowledge,
                desktopSubClass:
                  'whitespace-nowrap font-mono-ui mt-0.5 text-[8.5px] font-medium tracking-[0.18em] text-[#4A4F5A] md:text-[9px] md:tracking-[0.2em] lg:text-[10px] lg:tracking-[0.28em]',
              })}
            </div>

            {/* 04 系统设置 */}
            <div className="ark-enter-left ark-delay-4 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              {renderPlaqueButton({
                mode: 'desktop',
                num: '04',
                title: ui.home.navSettingsTitle,
                sub: ui.home.navSettingsSub,
                onClick: onOpenSettings,
                desktopSubClass:
                  'whitespace-nowrap font-mono-ui mt-0.5 text-[8.5px] font-medium tracking-[0.18em] text-[#4A4F5A] md:text-[9px] md:tracking-[0.2em] lg:text-[10px] lg:tracking-[0.28em]',
              })}
            </div>
          </nav>

          {/* Bottom-left closed chamfered quote card */}
          <div className="ark-enter-up ark-delay-5 w-full max-w-[490px] pl-1 md:mt-0">
            <ArkFrame
              chamfer={{ tl: 16, tr: 16, br: 16, bl: 0 }}
              fill="rgba(255,253,248,0.88)"
              stroke="rgba(24,26,31,0.62)"
              strokeWidth={1.3}
              cornerAccent="blue-ticks-br"
              shadow="drop-shadow(0 6px 16px rgba(24,26,31,0.06))"
              className="min-h-[64px] w-full"
            >
              <div className="flex w-full items-center gap-2.5 px-3 py-2.5 md:gap-4 md:px-6 md:py-3.5">
                <span className="h-3.5 w-3.5 shrink-0 bg-[#F0BE00]" />
                <span className="h-6 w-[1px] shrink-0 bg-[#181A1F]/22" />
                <p className="pr-3 text-[12.5px] font-medium leading-snug text-[#181A1F] md:pr-8 md:text-[14px] md:leading-relaxed">
                  「{deepseek.quote}」
                </p>
              </div>
            </ArkFrame>
          </div>
        </div>

        {/* Right centerpiece character illustration on v2 concentric rings + triangle */}
        <div className="ark-enter-right ark-delay-2 relative col-span-7 flex h-[640px] flex-col items-center justify-end pb-4">
          <div className="pointer-events-none absolute left-[4%] top-[20%] block px-4 py-3 font-mono-ui text-[10px] leading-relaxed tracking-[0.12em] text-[#181A1F]/75">
            <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l-[1.5px] border-t-[1.5px] border-[#181A1F]/65" />
            <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-[1.5px] border-l-[1.5px] border-[#181A1F]/65" />
            <div className="flex items-center gap-2 font-bold text-[#181A1F]">
              <span
                className="inline-block h-2.5 w-2.5 bg-[#F0BE00]"
                style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
              />
              DEEPSEEK-CHAN
            </div>
            <div className="mt-1 pl-4 text-[#4A4F5A]">// BENCHMARK UNIT</div>
            <div className="pl-4 text-[#4A4F5A]">// EVAL ∞</div>
            <div className="pl-4 text-[#4A4F5A]">// MODEL: DS-01</div>
          </div>

          <img
            src={assetUrl(deepseek.sprite)}
            alt={deepseek.name}
            draggable={false}
            decoding="async"
            className="animate-float relative z-10 max-h-[84%] w-auto select-none object-contain"
          />
          <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-8 w-[340px] max-w-[78%]" />
        </div>
      </div>
      </FitStage>

      {coopModal}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronsRight,
  Download,
  Globe,
  Home,
  Maximize,
  Minimize,
  Play,
  Settings,
  Share,
  X,
} from 'lucide-react';
import { TOTAL_FLOORS } from '../engine/map';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import {
  getFullscreenElement,
  isStandaloneDisplay,
  supportsFullscreenApi,
  toggleFullscreen,
} from '../ui/fullscreen';
import {
  detectClientPlatform,
  promptPwaInstall,
  usePwaInstallPrompt,
} from '../ui/pwa';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { FitStage } from './FitStage';

export function SettingsModal({
  run,
  hasSave = false,
  onClose,
  onReturnHome,
  onRestartRun,
}: {
  run?: RunState;
  hasSave?: boolean;
  onClose: () => void;
  onReturnHome?: () => void;
  onRestartRun?: () => void;
}) {
  const { locale, setLocale, locales, ui, tCharacter } = useI18n();
  const { height: viewportH } = useViewportSize();
  const char = run ? tCharacter(run.characterId) : null;
  const crop = char ? PORTRAIT_CROP[char.id] : null;
  const installPrompt = usePwaInstallPrompt();

  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(getFullscreenElement(document)) : false
  );
  const [standalone, setStandalone] = useState(() =>
    typeof window !== 'undefined' && typeof navigator !== 'undefined'
      ? isStandaloneDisplay(window, navigator)
      : false
  );
  const [fullscreenError, setFullscreenError] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const sync = () => {
      setIsFullscreen(Boolean(getFullscreenElement(document)));
      setStandalone(isStandaloneDisplay(window, navigator));
    };
    window.addEventListener('fullscreenchange', sync);
    window.addEventListener('webkitfullscreenchange', sync);
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('fullscreenchange', sync);
      window.removeEventListener('webkitfullscreenchange', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  if (typeof document === 'undefined') return null;

  const isIos = detectClientPlatform(navigator.userAgent, navigator.maxTouchPoints || 0) === 'ios';
  const platform = detectClientPlatform(navigator.userAgent, navigator.maxTouchPoints || 0);
  const fullscreenSupported = supportsFullscreenApi(document);
  const panelHeight = Math.min(720, Math.max(260, Math.round(viewportH - 24)));
  const compactActions = viewportH < 560;

  const handleToggleFullscreen = async () => {
    setFullscreenError(false);
    try {
      await toggleFullscreen(document);
      setIsFullscreen(Boolean(getFullscreenElement(document)));
    } catch {
      setFullscreenError(true);
    }
  };

  const handleInstall = async () => {
    setInstallDismissed(false);
    const outcome = await promptPwaInstall();
    if (outcome === 'dismissed') setInstallDismissed(true);
    if (outcome === 'accepted') {
      setStandalone(
        typeof window !== 'undefined' ? isStandaloneDisplay(window, navigator) : false
      );
    }
  };

  const resumeBtn = run ? (
    <button
      type="button"
      onClick={onClose}
      className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
    >
      <ArkFrame
        chamfer={{ tl: 12, tr: 5, br: 12, bl: 0 }}
        fill="#1D2026"
        stroke="#181A1F"
        strokeWidth={1.5}
        cornerAccent="yellow-br"
        className={compactActions ? 'h-[42px] w-full' : 'h-[50px] w-full'}
      >
        {compactActions ? (
          <div className="flex h-full w-full items-center justify-center gap-1.5 px-1.5">
            <Play size={12} className="shrink-0 fill-[#F0BE00] text-[#F0BE00]" />
            <span className="truncate text-[12px] font-black text-[#FFFDF8]">
              {ui.settings.resumeTitle}
            </span>
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-between px-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-display text-[19px] font-bold text-[#F0BE00]">01</span>
              <span className="h-6 w-[1px] shrink-0 bg-[#FFFDF8]/28" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 truncate text-[13px] font-black text-[#FFFDF8]">
                  <Play size={13} className="shrink-0 fill-[#F0BE00] text-[#F0BE00]" />
                  <span className="truncate">{ui.settings.resumeTitle}</span>
                </div>
                <div className="truncate font-mono-ui text-[9px] tracking-[0.08em] text-[#FFFDF8]/60">
                  {ui.settings.resumeSub}
                </div>
              </div>
            </div>
            <ChevronsRight size={17} className="shrink-0 text-[#FFFDF8]/80" />
          </div>
        )}
      </ArkFrame>
    </button>
  ) : null;

  const homeBtn =
    run && onReturnHome ? (
      <button
        type="button"
        onClick={onReturnHome}
        className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 12, tr: 5, br: 12, bl: 0 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={1.5}
          className={compactActions ? 'h-[42px] w-full' : 'h-[52px] w-full'}
        >
          {compactActions ? (
            <div className="flex h-full w-full items-center justify-center gap-1 px-1.5">
              <Home size={12} className="shrink-0 text-[#2563EB]" />
              <span className="truncate text-[12px] font-black text-[#181A1F]">
                {ui.settings.saveExitTitle}
              </span>
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-between px-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="font-display text-[19px] font-bold text-[#181A1F]">02</span>
                <span className="h-6 w-[1px] shrink-0 bg-[#181A1F]/22" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[13px] font-black text-[#181A1F]">
                    <Home size={13} className="shrink-0 text-[#2563EB]" />
                    <span className="truncate">{ui.settings.saveExitTitle}</span>
                  </div>
                  <div className="truncate font-mono-ui text-[9px] tracking-[0.06em] text-[#5B606B]">
                    {ui.settings.saveExitSub}
                  </div>
                </div>
              </div>
              <ChevronsRight size={17} className="shrink-0 text-[#181A1F]/55" />
            </div>
          )}
        </ArkFrame>
      </button>
    ) : null;

  const abortBtn =
    run && onRestartRun ? (
      <button
        type="button"
        onClick={onRestartRun}
        className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 12, tr: 5, br: 12, bl: 0 }}
          fill="#FFF5F3"
          stroke="#E04832"
          strokeWidth={1.4}
          className={compactActions ? 'h-[42px] w-full' : 'h-[50px] w-full'}
        >
          {compactActions ? (
            <div className="flex h-full w-full items-center justify-center gap-1 px-1.5">
              <X size={13} strokeWidth={2.6} className="shrink-0 text-[#E04832]" />
              <span className="truncate text-[12px] font-black text-[#B91C1C]">
                {locale === 'en' ? 'Abort Run' : '放弃盲测'}
              </span>
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-between px-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="font-display text-[19px] font-bold text-[#E04832]">03</span>
                <span className="h-6 w-[1px] shrink-0 bg-[#E04832]/30" />
                <div className="min-w-0">
                  <div className="text-[13px] font-black text-[#B91C1C]">{ui.settings.abortTitle}</div>
                  <div className="truncate font-mono-ui text-[8.5px] tracking-[0.04em] text-[#B91C1C]/70">
                    {ui.settings.abortSub}
                  </div>
                </div>
              </div>
              <ChevronsRight size={17} className="shrink-0 text-[#E04832]/70" />
            </div>
          )}
        </ArkFrame>
      </button>
    ) : null;

  const actionRows = run ? (
    compactActions ? (
      <div className={`grid gap-1.5 ${onRestartRun || onReturnHome ? 'grid-cols-3' : 'grid-cols-1'}`}>
        {resumeBtn}
        {homeBtn}
        {abortBtn}
      </div>
    ) : (
      <div className="flex flex-col gap-2">
        {resumeBtn}
        {homeBtn}
        {abortBtn}
      </div>
    )
  ) : (
    <button
      type="button"
      onClick={onClose}
      className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
    >
      <ArkFrame
        chamfer={{ tl: 12, tr: 5, br: 12, bl: 0 }}
        fill="#1D2026"
        stroke="#181A1F"
        strokeWidth={1.5}
        cornerAccent="yellow-br"
        className="h-[50px] w-full"
      >
        <div className="flex h-full w-full items-center justify-between px-3.5">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-black tracking-[0.05em] text-[#FFFDF8]">
              {ui.settings.closeTerminal}
            </div>
            <div className="truncate font-mono-ui text-[9px] tracking-[0.06em] text-[#FFFDF8]/60">
              {ui.settings.closeTerminalSub}
            </div>
          </div>
          <ChevronsRight size={18} className="shrink-0 text-[#F0BE00]" />
        </div>
      </ArkFrame>
    </button>
  );

  const languageBlock = (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[12px] font-black text-[#181A1F]">
          <Globe size={14} strokeWidth={2.3} className="text-[#2563EB]" />
          {ui.settings.languageSectionTitle}
        </span>
        <span className="font-mono-ui text-[9px] font-bold text-[#5B606B]">
          {ui.settings.languageSectionHint}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {locales.map((item) => {
          const active = item.id === locale;
          return (
            <button
              key={item.id}
              type="button"
              data-locale-option={item.id}
              onClick={() => setLocale(item.id)}
              className="touch-safe-button group cursor-pointer text-left"
            >
              <ArkFrame
                chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
                fill={active ? '#1D2026' : '#F5EFE0'}
                stroke={active ? '#181A1F' : 'rgba(24,26,31,0.3)'}
                strokeWidth={active ? 1.6 : 1.2}
                cornerAccent={active ? 'yellow-br' : 'none'}
                className="h-[44px] w-full"
              >
                <div className="flex h-full w-full items-center justify-between px-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-1.5 py-0.5 font-mono-ui text-[9px] font-black"
                      style={{
                        backgroundColor: active ? '#F0BE00' : '#181A1F',
                        color: active ? '#181A1F' : '#FFFDF8',
                      }}
                    >
                      {item.shortCode}
                    </span>
                    <span
                      className="text-[13px] font-black"
                      style={{ color: active ? '#FFFDF8' : '#181A1F' }}
                    >
                      {item.nativeName}
                    </span>
                  </div>
                  {active && <Check size={15} strokeWidth={2.8} className="text-[#F0BE00]" />}
                </div>
              </ArkFrame>
            </button>
          );
        })}
      </div>
    </div>
  );

  const displayAndPwaBlock = (
    <div
      data-pwa-install-section="true"
      className="border-t border-[#181A1F]/12 pt-2.5"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[12px] font-black text-[#181A1F]">
          <Maximize size={14} strokeWidth={2.3} className="text-[#2563EB]" />
          {ui.settings.displaySectionTitle}
        </span>
        <span className="font-mono-ui text-[9px] font-bold text-[#5B606B]">
          {ui.settings.displaySectionHint}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          data-fullscreen-toggle="true"
          disabled={standalone}
          onClick={handleToggleFullscreen}
          className="touch-safe-button group cursor-pointer text-left disabled:cursor-default"
        >
          <ArkFrame
            chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
            fill={isFullscreen || standalone ? '#1D2026' : '#F5EFE0'}
            stroke={isFullscreen || standalone ? '#181A1F' : 'rgba(24,26,31,0.3)'}
            strokeWidth={1.4}
            cornerAccent={isFullscreen || standalone ? 'yellow-br' : 'none'}
            className="h-[44px] w-full"
          >
            <div className="flex h-full w-full items-center gap-2 px-2.5">
              {isFullscreen || standalone ? (
                <Minimize
                  size={14}
                  strokeWidth={2.4}
                  className="shrink-0 text-[#F0BE00]"
                />
              ) : (
                <Maximize size={14} strokeWidth={2.4} className="shrink-0 text-[#181A1F]" />
              )}
              <span
                className="truncate text-[12px] font-black"
                style={{ color: isFullscreen || standalone ? '#FFFDF8' : '#181A1F' }}
              >
                {standalone
                  ? ui.settings.fullscreenStandalone
                  : isFullscreen
                    ? ui.settings.fullscreenOn
                    : ui.settings.fullscreenOff}
              </span>
            </div>
          </ArkFrame>
        </button>

        <button
          type="button"
          data-pwa-install-btn="true"
          onClick={() => {
            if (installPrompt && !standalone) {
              void handleInstall();
            } else {
              // Guide toggle: brief highlight feedback that guide text below explains steps
              setInstallDismissed(false);
            }
          }}
          className="touch-safe-button group cursor-pointer text-left"
        >
          <ArkFrame
            chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
            fill={installPrompt && !standalone ? '#F0BE00' : '#F5EFE0'}
            stroke="#181A1F"
            strokeWidth={1.4}
            className="h-[44px] w-full"
          >
            <div className="flex h-full w-full items-center gap-1.5 px-2.5">
              {standalone ? (
                <Check size={14} strokeWidth={2.8} className="shrink-0 text-[#0D9488]" />
              ) : isIos ? (
                <Share size={14} strokeWidth={2.4} className="shrink-0 text-[#2563EB]" />
              ) : (
                <Download size={14} strokeWidth={2.4} className="shrink-0 text-[#181A1F]" />
              )}
              <span className="truncate text-[11.5px] font-black text-[#181A1F]">
                {ui.settings.pwaInstallBtn}
              </span>
            </div>
          </ArkFrame>
        </button>
      </div>

      <div className="mt-1.5 space-y-1 text-[10.5px] font-medium leading-snug text-[#4A4F5A]">
        {standalone ? (
          <p className="m-0 font-bold text-[#0F766E]">{ui.settings.pwaInstalledLabel}</p>
        ) : (
          <p className="m-0">
            {isIos
              ? ui.settings.pwaIosGuide
              : platform === 'android'
                ? ui.settings.pwaAndroidGuide
                : ui.settings.pwaDesktopGuide}
          </p>
        )}
        {(!fullscreenSupported || fullscreenError) && !standalone && (
          <p className="m-0 font-bold text-[#B45309]" data-fullscreen-hint="true">
            {fullscreenError
              ? ui.settings.fullscreenErrorHint
              : isIos
                ? ui.settings.fullscreenIosHint
                : ui.settings.fullscreenHint}
          </p>
        )}
        {installDismissed && (
          <p className="m-0 font-bold text-[#5B606B]">{ui.settings.pwaInstallDismissed}</p>
        )}
      </div>
    </div>
  );

  const snapshotBlock =
    run && char && crop ? (
      <ArkFrame
        chamfer={{ tl: 9, tr: 9, br: 9, bl: 9 }}
        fill="#F5EFE0"
        stroke="rgba(24,26,31,0.25)"
        strokeWidth={1.2}
      >
        <div className="flex w-full items-center gap-2.5 p-2">
          <div className="h-11 w-11 shrink-0 overflow-hidden border border-[#181A1F] bg-[#EAE3D2]">
            <img
              src={char.sprite}
              alt={char.name}
              draggable={false}
              className="h-full w-full object-cover"
              style={{
                objectPosition: crop.chipOrigin,
                transform: `scale(${crop.chipScale})`,
                transformOrigin: crop.chipOrigin,
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-black text-[#181A1F]">{char.name}</span>
              <span className="shrink-0 bg-[#1D2026] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-bold text-[#F0BE00]">
                {ui.common.round} {String(run.floor).padStart(2, '0')}/{TOTAL_FLOORS}
              </span>
            </div>
            <div className="mt-1 grid grid-cols-3 gap-1 font-mono-ui text-[9.5px] font-bold text-[#2B2F38]">
              <div className="bg-[#FFFDF8] px-1 py-0.5 text-center">
                <span className="text-[#5B606B]">HP </span>
                <span className="text-[#E04832]">{run.hp}/{run.maxHp}</span>
              </div>
              <div className="bg-[#FFFDF8] px-1 py-0.5 text-center">
                <span className="text-[#5B606B]">{ui.common.deck} </span>
                {run.deck.length}
              </div>
              <div className="bg-[#FFFDF8] px-1 py-0.5 text-center">
                <span className="text-[#5B606B]">{ui.common.plugins} </span>
                {run.relics.length}
              </div>
            </div>
          </div>
        </div>
      </ArkFrame>
    ) : (
      <div className="border-l-[3px] border-[#F0BE00] bg-[#F5EFE0] px-3 py-2 text-[11px] font-medium text-[#2B2F38]">
        {hasSave ? ui.settings.homeSaveActive : ui.settings.homeSaveNone}
      </div>
    );

  return createPortal(
    <div
      data-modal-backdrop="settings"
      style={{ height: '100dvh' }}
      className="ark-backdrop-enter fixed inset-0 z-[95] flex items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/48 p-2 backdrop-blur-xs"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        style={{ height: 'calc(100dvh - 16px)' }}
        className="pointer-events-none flex max-h-[720px] w-full max-w-[680px] items-center justify-center"
      >
        <FitStage
          enabled
          maxWidth={460}
          className="pointer-events-none h-full w-full"
          contentClassName="pointer-events-none flex justify-center"
        >
          <div
            data-modal="settings"
            style={{ height: `${panelHeight}px`, maxHeight: `${panelHeight}px` }}
            className="pointer-events-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <ArkFrame
              chamfer={{ tl: 0, tr: 16, br: 0, bl: 16 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              shadow="drop-shadow(0 24px 48px rgba(24,26,31,0.26))"
              style={{ height: `${panelHeight}px` }}
              className="w-full"
            >
              <div
                className="relative flex w-full flex-col text-[#181A1F]"
                style={{ height: `${panelHeight}px` }}
              >
                <div className="flex h-[4px] w-full shrink-0">
                  <div className="w-24 bg-[#F0BE00]" />
                  <div className="flex-1 bg-[#181A1F]" />
                </div>

                <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-3.5">
                  <div className="flex shrink-0 items-center justify-between border-b border-[#181A1F]/14 pb-2">
                    <div className="flex items-center gap-2.5">
                      <ArkFrame
                        chamfer={{ tl: 5, tr: 5, br: 5, bl: 5 }}
                        fill="#1D2026"
                        stroke="#181A1F"
                        strokeWidth={1.2}
                        className="h-9 w-9 shrink-0"
                      >
                        <Settings size={17} className="text-[#F0BE00]" />
                      </ArkFrame>
                      <div>
                        <h3 className="text-[19px] font-black leading-none tracking-[0.06em]">
                          {ui.settings.title}
                        </h3>
                        <p className="mt-1 font-mono-ui text-[8.5px] font-bold tracking-[0.12em] text-[#5B606B]">
                          {run ? ui.settings.subtitlePaused : ui.settings.subtitleHome}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      className="touch-safe-button flex h-9 w-9 items-center justify-center border-[1.5px] border-[#181A1F]/32 bg-[#F5EFE0] text-[#181A1F]"
                      aria-label={ui.common.close}
                    >
                      <X size={16} strokeWidth={2.4} />
                    </button>
                  </div>

                  <div className="mt-2.5 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
                    {languageBlock}
                    {displayAndPwaBlock}
                    {snapshotBlock}
                  </div>

                  <div className="mt-2.5 shrink-0 border-t border-[#181A1F]/12 pt-2.5">
                    {actionRows}
                  </div>
                </div>
              </div>
            </ArkFrame>
          </div>
        </FitStage>
      </div>
    </div>,
    document.body
  );
}

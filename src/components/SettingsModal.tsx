import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronsRight,
  Download,
  ExternalLink,
  Globe,
  Home,
  LogOut,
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
  attemptQuitGame,
  getFullscreenElement,
  isStandaloneDisplay,
  supportsFullscreenApi,
  toggleFullscreen,
} from '../ui/fullscreen';
import { assetUrl } from '../ui/assetUrl';
import {
  detectClientPlatform,
  launchInstalledPwa,
  promptPwaInstall,
  usePwaInstalled,
  usePwaInstallPrompt,
} from '../ui/pwa';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';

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
  const { width: viewportW, height: viewportH } = useViewportSize();
  const char = run ? tCharacter(run.characterId) : null;
  const crop = char ? PORTRAIT_CROP[char.id] : null;
  const installPrompt = usePwaInstallPrompt();
  const pwaInstalled = usePwaInstalled();

  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(getFullscreenElement(document)) : false
  );
  const [standalone, setStandalone] = useState(() =>
    typeof window !== 'undefined' && typeof navigator !== 'undefined' && typeof document !== 'undefined'
      ? isStandaloneDisplay(window, navigator, document)
      : false
  );
  const [fullscreenError, setFullscreenError] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [launchHintVisible, setLaunchHintVisible] = useState(false);
  const [quitHint, setQuitHint] = useState<'blocked' | 'exited_fs_blocked' | null>(null);
  const quitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const sync = () => {
      setIsFullscreen(Boolean(getFullscreenElement(document)));
      setStandalone(isStandaloneDisplay(window, navigator, document));
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    window.addEventListener('resize', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
      window.removeEventListener('resize', sync);
      if (quitTimerRef.current !== null) {
        window.clearTimeout(quitTimerRef.current);
        quitTimerRef.current = null;
      }
    };
  }, []);

  if (typeof document === 'undefined') return null;

  const isIos = detectClientPlatform(navigator.userAgent, navigator.maxTouchPoints || 0) === 'ios';
  const platform = detectClientPlatform(navigator.userAgent, navigator.maxTouchPoints || 0);
  const fullscreenSupported = supportsFullscreenApi(document);
  const installedInBrowser = !standalone && pwaInstalled && !installPrompt;
  const canLaunchDesktopApp = installedInBrowser && platform === 'desktop';

  // Auto-sized modal: hugs content, caps to viewport with a small outer margin, and only
  // scrolls the middle section when an extreme short screen cannot fit everything.
  const wideLayout = viewportW >= 600;
  const shortLayout = viewportH < 480;
  const modalMaxWidth = shortLayout && wideLayout ? 780 : wideLayout ? 680 : 440;
  const btnH = shortLayout ? 'h-[36px]' : 'h-[40px]';
  const actionBtnH = shortLayout ? 'h-[36px]' : 'h-[42px]';

  const handleToggleFullscreen = async () => {
    setFullscreenError(false);
    setQuitHint(null);
    try {
      await toggleFullscreen(document);
      setIsFullscreen(Boolean(getFullscreenElement(document)));
      setStandalone(isStandaloneDisplay(window, navigator, document));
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
        typeof window !== 'undefined' ? isStandaloneDisplay(window, navigator, document) : false
      );
    }
  };

  const handleQuitGame = async () => {
    if (quitTimerRef.current !== null) {
      window.clearTimeout(quitTimerRef.current);
      quitTimerRef.current = null;
    }
    const result = await attemptQuitGame(window, document);
    if (result.exitedFullscreen) {
      setIsFullscreen(Boolean(getFullscreenElement(document)));
      setStandalone(isStandaloneDisplay(window, navigator, document));
    }
    quitTimerRef.current = window.setTimeout(() => {
      quitTimerRef.current = null;
      if (!window.closed) {
        setQuitHint(result.exitedFullscreen ? 'exited_fs_blocked' : 'blocked');
      }
    }, 150);
  };

  const resumeBtn = run ? (
    <button
      type="button"
      onClick={onClose}
      title={ui.settings.resumeTitle}
      className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
    >
      <ArkFrame
        chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
        fill="#1D2026"
        stroke="#181A1F"
        strokeWidth={1.5}
        cornerAccent="yellow-br"
        className={`${actionBtnH} w-full`}
      >
        <div className="flex h-full w-full items-center justify-center gap-1.5 px-1.5">
          <Play size={12} className="shrink-0 fill-[#F0BE00] text-[#F0BE00]" />
          <span className="truncate text-[12px] font-black text-[#FFFDF8]">
            {ui.settings.resumeShort}
          </span>
        </div>
      </ArkFrame>
    </button>
  ) : null;

  const homeBtn =
    run && onReturnHome ? (
      <button
        type="button"
        onClick={onReturnHome}
        title={ui.settings.saveExitTitle}
        className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={1.5}
          className={`${actionBtnH} w-full`}
        >
          <div className="flex h-full w-full items-center justify-center gap-1.5 px-1.5">
            <Home size={12} className="shrink-0 text-[#2563EB]" />
            <span className="truncate text-[12px] font-black text-[#181A1F]">
              {ui.settings.saveExitShort}
            </span>
          </div>
        </ArkFrame>
      </button>
    ) : null;

  const abortBtn =
    run && onRestartRun ? (
      <button
        type="button"
        onClick={onRestartRun}
        title={ui.settings.abortTitle}
        className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
          fill="#FFF5F3"
          stroke="#E04832"
          strokeWidth={1.4}
          className={`${actionBtnH} w-full`}
        >
          <div className="flex h-full w-full items-center justify-center gap-1.5 px-1.5">
            <X size={13} strokeWidth={2.6} className="shrink-0 text-[#E04832]" />
            <span className="truncate text-[12px] font-black text-[#B91C1C]">
              {ui.settings.abortShort}
            </span>
          </div>
        </ArkFrame>
      </button>
    ) : null;

  const actionRows = run ? (
    <div
      className={`grid gap-2 ${
        onRestartRun && onReturnHome
          ? 'grid-cols-3'
          : onReturnHome || onRestartRun
            ? 'grid-cols-2'
            : 'grid-cols-1'
      }`}
    >
      {resumeBtn}
      {homeBtn}
      {abortBtn}
    </div>
  ) : (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        data-settings-close="true"
        onClick={onClose}
        className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
          fill="#1D2026"
          stroke="#181A1F"
          strokeWidth={1.5}
          cornerAccent="yellow-br"
          className={`${actionBtnH} w-full`}
        >
          <div className="flex h-full w-full items-center justify-center gap-1.5 px-2.5">
            <span className="truncate text-[12px] font-black tracking-[0.04em] text-[#FFFDF8]">
              {ui.settings.closeTerminal}
            </span>
            <ChevronsRight size={14} className="shrink-0 text-[#F0BE00]" />
          </div>
        </ArkFrame>
      </button>

      <button
        type="button"
        data-quit-game="true"
        onClick={handleQuitGame}
        title={ui.settings.quitGameTitle}
        className="touch-safe-button group w-full cursor-pointer text-left transition-transform hover:translate-x-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
          fill="#FFF5F3"
          stroke="#E04832"
          strokeWidth={1.4}
          className={`${actionBtnH} w-full`}
        >
          <div className="flex h-full w-full items-center justify-center gap-1.5 px-2.5">
            <LogOut size={13} strokeWidth={2.5} className="shrink-0 text-[#E04832]" />
            <span className="truncate text-[12px] font-black tracking-[0.04em] text-[#B91C1C]">
              {ui.settings.quitGame}
            </span>
          </div>
        </ArkFrame>
      </button>
    </div>
  );

  const languageBlock = (
    <div className={wideLayout ? 'flex items-center justify-between gap-3' : ''}>
      <div className={`flex items-center justify-between gap-2 ${wideLayout ? '' : 'mb-1.5'}`}>
        <span className="flex items-center gap-1.5 text-[12px] font-black text-[#181A1F]">
          <Globe size={14} strokeWidth={2.3} className="text-[#2563EB]" />
          {ui.settings.languageSectionTitle}
        </span>
        {!wideLayout && (
          <span className="font-mono-ui text-[9px] font-bold text-[#5B606B]">
            {ui.settings.languageSectionHint}
          </span>
        )}
      </div>
      <div
        className={`grid grid-cols-2 gap-2 ${
          wideLayout ? `${shortLayout ? 'w-[264px]' : 'w-[296px]'} shrink-0` : ''
        }`}
      >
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
                className={`${btnH} w-full`}
              >
                <div className="flex h-full w-full items-center justify-between px-2.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="shrink-0 px-1.5 py-0.5 font-mono-ui text-[9px] font-black"
                      style={{
                        backgroundColor: active ? '#F0BE00' : '#181A1F',
                        color: active ? '#181A1F' : '#FFFDF8',
                      }}
                    >
                      {item.shortCode}
                    </span>
                    <span
                      className="truncate text-[12px] font-black"
                      style={{ color: active ? '#FFFDF8' : '#181A1F' }}
                    >
                      {item.nativeName}
                    </span>
                  </div>
                  {active && <Check size={14} strokeWidth={2.8} className="shrink-0 text-[#F0BE00]" />}
                </div>
              </ArkFrame>
            </button>
          );
        })}
      </div>
    </div>
  );

  const displayAndPwaBlock = (
    <div data-pwa-install-section="true">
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
          disabled={standalone && !isFullscreen}
          onClick={handleToggleFullscreen}
          title={
            isFullscreen
              ? ui.settings.fullscreenOn
              : standalone
                ? ui.settings.fullscreenStandalone
                : ui.settings.fullscreenOff
          }
          className="touch-safe-button group cursor-pointer text-left disabled:cursor-default"
        >
          <ArkFrame
            chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
            fill={isFullscreen || standalone ? '#1D2026' : '#F5EFE0'}
            stroke={isFullscreen || standalone ? '#181A1F' : 'rgba(24,26,31,0.3)'}
            strokeWidth={1.4}
            cornerAccent={isFullscreen || standalone ? 'yellow-br' : 'none'}
            className={`${btnH} w-full`}
          >
            <div className="flex h-full w-full items-center justify-center gap-1.5 px-2">
              {isFullscreen || standalone ? (
                <Minimize size={13} strokeWidth={2.4} className="shrink-0 text-[#F0BE00]" />
              ) : (
                <Maximize size={13} strokeWidth={2.4} className="shrink-0 text-[#181A1F]" />
              )}
              <span
                className="truncate text-[11.5px] font-black"
                style={{ color: isFullscreen || standalone ? '#FFFDF8' : '#181A1F' }}
              >
                {isFullscreen
                  ? ui.settings.fullscreenOn
                  : standalone
                    ? ui.settings.fullscreenStandalone
                    : ui.settings.fullscreenOff}
              </span>
            </div>
          </ArkFrame>
        </button>

        <button
          type="button"
          data-pwa-install-btn="true"
          disabled={standalone}
          onClick={() => {
            if (standalone) return;
            if (canLaunchDesktopApp) {
              setInstallDismissed(false);
              setLaunchHintVisible(true);
              launchInstalledPwa();
            } else if (installPrompt) {
              setLaunchHintVisible(false);
              void handleInstall();
            } else {
              setInstallDismissed(false);
            }
          }}
          className="touch-safe-button group cursor-pointer text-left disabled:cursor-default"
        >
          <ArkFrame
            chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
            fill={(installPrompt && !standalone) || canLaunchDesktopApp ? '#F0BE00' : '#F5EFE0'}
            stroke="#181A1F"
            strokeWidth={1.4}
            className={`${btnH} w-full`}
          >
            <div className="flex h-full w-full items-center justify-center gap-1.5 px-2">
              {standalone || (installedInBrowser && !canLaunchDesktopApp) ? (
                <Check size={13} strokeWidth={2.8} className="shrink-0 text-[#0D9488]" />
              ) : canLaunchDesktopApp ? (
                <ExternalLink size={13} strokeWidth={2.4} className="shrink-0 text-[#181A1F]" />
              ) : isIos ? (
                <Share size={13} strokeWidth={2.4} className="shrink-0 text-[#2563EB]" />
              ) : (
                <Download size={13} strokeWidth={2.4} className="shrink-0 text-[#181A1F]" />
              )}
              <span className="truncate text-[11.5px] font-black text-[#181A1F]">
                {standalone
                  ? ui.settings.pwaRunningInApp
                  : canLaunchDesktopApp
                    ? wideLayout
                      ? ui.settings.pwaOpenDesktopBtn
                      : ui.settings.pwaOpenDesktopCompact
                    : installedInBrowser
                      ? ui.settings.pwaInstalledBtn
                      : wideLayout
                        ? ui.settings.pwaInstallBtn
                        : ui.settings.pwaInstallCompact}
              </span>
            </div>
          </ArkFrame>
        </button>
      </div>

      <div
        className={`mt-1.5 space-y-0.5 border-l-[3px] border-[#2563EB]/55 bg-[#F5EFE0] px-2.5 font-medium leading-snug text-[#4A4F5A] ${
          shortLayout ? 'py-1 text-[10px]' : 'py-1.5 text-[10.5px]'
        }`}
      >
        {standalone ? (
          <p className="m-0 font-bold text-[#0F766E]">{ui.settings.pwaInstalledLabel}</p>
        ) : canLaunchDesktopApp ? (
          <p className="m-0 font-bold text-[#181A1F]">
            {launchHintVisible
              ? ui.settings.pwaOpenDesktopLaunchedHint
              : ui.settings.pwaOpenDesktopGuide}
          </p>
        ) : installedInBrowser && platform === 'android' ? (
          <p className="m-0 font-bold text-[#0F766E]">{ui.settings.pwaAndroidInstalledGuide}</p>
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
      <div className="flex w-full items-center gap-2.5 border border-[#181A1F]/22 bg-[#F5EFE0] px-2.5 py-1.5">
        <div
          className={`${shortLayout ? 'h-8 w-8' : 'h-10 w-10'} relative shrink-0 overflow-hidden border border-[#181A1F] bg-[#FFFDF8]`}
        >
          <img
            src={assetUrl(char.sprites?.portrait ?? char.sprite)}
            alt={char.name}
            draggable={false}
            className="h-full w-full object-cover"
            style={
              char.sprites?.portrait
                ? { objectPosition: '50% 40%', transform: 'scale(2.1)', transformOrigin: '53% 40%' }
                : {
                    objectPosition: crop.chipOrigin,
                    transform: `scale(${crop.chipScale})`,
                    transformOrigin: crop.chipOrigin,
                  }
            }
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[12px] font-black text-[#181A1F]">{char.name}</span>
            <span className="shrink-0 bg-[#1D2026] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-bold text-[#F0BE00]">
              {ui.common.round} {String(run.floor).padStart(2, '0')}/{TOTAL_FLOORS}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono-ui text-[9.5px] font-bold text-[#2B2F38]">
            <div className="bg-[#FFFDF8] px-1.5 py-0.5">
              <span className="text-[#5B606B]">HP </span>
              <span className="text-[#E04832]">
                {run.hp}/{run.maxHp}
              </span>
            </div>
            <div className="bg-[#FFFDF8] px-1.5 py-0.5">
              <span className="text-[#5B606B]">{ui.common.deck} </span>
              {run.deck.length}
            </div>
            <div className="bg-[#FFFDF8] px-1.5 py-0.5">
              <span className="text-[#5B606B]">{ui.common.plugins} </span>
              {run.relics.length}
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div
        className={`border-l-[3px] border-[#F0BE00] bg-[#F5EFE0] px-2.5 font-medium leading-snug text-[#2B2F38] ${
          shortLayout ? 'py-1 text-[10px]' : 'py-1.5 text-[11px]'
        }`}
      >
        {hasSave ? ui.settings.homeSaveActive : ui.settings.homeSaveNone}
      </div>
    );

  return createPortal(
    <div
      data-modal-backdrop="settings"
      style={{ height: '100dvh' }}
      className="ark-backdrop-enter fixed inset-0 z-[95] flex items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/48 p-2.5 backdrop-blur-xs"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        style={{ maxHeight: 'calc(100dvh - 20px)', maxWidth: `${modalMaxWidth}px` }}
        className="pointer-events-none flex w-full items-center justify-center"
      >
        <div
          data-modal="settings"
          style={{ maxHeight: 'calc(100dvh - 20px)' }}
          className="pointer-events-auto flex w-full flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <ArkFrame
            chamfer={{ tl: 0, tr: 14, br: 0, bl: 14 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
            shadow="drop-shadow(0 20px 40px rgba(24,26,31,0.26))"
            className="w-full"
          >
            <div
              className="relative flex w-full flex-col text-[#181A1F]"
              style={{ maxHeight: 'calc(100dvh - 20px)' }}
            >
              <div className="flex h-[4px] w-full shrink-0">
                <div className="w-24 bg-[#F0BE00]" />
                <div className="flex-1 bg-[#181A1F]" />
              </div>

              <div className={`flex min-h-0 flex-1 flex-col ${shortLayout ? 'p-2.5' : 'p-3.5'}`}>
                <div
                  className={`flex shrink-0 items-center justify-between border-b border-[#181A1F]/14 ${
                    shortLayout ? 'pb-1.5' : 'pb-2'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ArkFrame
                      chamfer={{ tl: 5, tr: 5, br: 5, bl: 5 }}
                      fill="#1D2026"
                      stroke="#181A1F"
                      strokeWidth={1.2}
                      className={`${shortLayout ? 'h-8 w-8' : 'h-9 w-9'} shrink-0`}
                    >
                      <Settings size={16} className="text-[#F0BE00]" />
                    </ArkFrame>
                    <div>
                      <h3
                        className={`${
                          shortLayout ? 'text-[16px]' : 'text-[18px]'
                        } font-black leading-none tracking-[0.06em]`}
                      >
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
                    className={`touch-safe-button flex items-center justify-center border-[1.5px] border-[#181A1F]/32 bg-[#F5EFE0] text-[#181A1F] ${
                      shortLayout ? 'h-8 w-8' : 'h-9 w-9'
                    }`}
                    aria-label={ui.common.close}
                  >
                    <X size={15} strokeWidth={2.4} />
                  </button>
                </div>

                <div
                  data-settings-body="true"
                  className={`flex min-h-0 flex-1 flex-col overflow-y-auto ${
                    shortLayout ? 'mt-2 gap-2' : 'mt-2.5 gap-2.5'
                  }`}
                >
                  {languageBlock}
                  {displayAndPwaBlock}
                  {snapshotBlock}
                  {quitHint && (
                    <div
                      data-quit-game-hint="true"
                      className={`border-l-[3px] border-[#E04832] bg-[#FFF5F3] px-2.5 font-bold leading-snug text-[#B91C1C] ${
                        shortLayout ? 'py-1 text-[10px]' : 'py-1.5 text-[10.5px]'
                      }`}
                    >
                      {quitHint === 'exited_fs_blocked'
                        ? ui.settings.quitGameExitedFullscreenHint
                        : ui.settings.quitGameBlockedHint}
                    </div>
                  )}
                </div>

                <div
                  className={`shrink-0 border-t border-[#181A1F]/12 ${
                    shortLayout ? 'mt-2 pt-2' : 'mt-2.5 pt-2.5'
                  }`}
                >
                  {actionRows}
                </div>
              </div>
            </div>
          </ArkFrame>
        </div>
      </div>
    </div>,
    document.body
  );
}

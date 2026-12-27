import { createPortal } from 'react-dom';
import { Check, ChevronsRight, Globe, Home, Play, Settings, X } from 'lucide-react';
import { TOTAL_FLOORS } from '../engine/map';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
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
  const { isCompactLandscape } = useViewportSize();
  const char = run ? tCharacter(run.characterId) : null;
  const crop = char ? PORTRAIT_CROP[char.id] : null;

  if (typeof document === 'undefined') return null;

  const actionRows = run ? (
    <div className="flex flex-col gap-2">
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
          className="h-[52px] w-full"
        >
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
        </ArkFrame>
      </button>

      {onReturnHome && (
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
            className="h-[52px] w-full"
          >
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
          </ArkFrame>
        </button>
      )}

      {onRestartRun && (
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
            className="h-[50px] w-full"
          >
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
          </ArkFrame>
        </button>
      )}
    </div>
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
        className="h-[52px] w-full"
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
      <p className="mt-1.5 line-clamp-1 font-mono-ui text-[9.5px] text-[#5B606B]">
        {ui.settings.moreLanguagesNote}
      </p>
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
      className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/48 p-2 backdrop-blur-xs"
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <div className="pointer-events-none flex h-[calc(100dvh-16px)] max-h-[680px] w-full max-w-[680px] items-center justify-center">
        <FitStage
          enabled
          maxWidth={isCompactLandscape ? 680 : 460}
          className="pointer-events-none h-full w-full"
          contentClassName="pointer-events-none flex justify-center"
        >
          <div
            data-modal="settings"
            className="pointer-events-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
          <ArkFrame
            chamfer={{ tl: 0, tr: 16, br: 0, bl: 16 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
            shadow="drop-shadow(0 24px 48px rgba(24,26,31,0.26))"
            className="w-full"
          >
            <div className="relative flex w-full flex-col text-[#181A1F]">
              <div className="flex h-[4px] w-full shrink-0">
                <div className="w-24 bg-[#F0BE00]" />
                <div className="flex-1 bg-[#181A1F]" />
              </div>

              <div className="p-3.5 sm:p-4">
                <div className="flex items-center justify-between border-b border-[#181A1F]/14 pb-2.5">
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

                {isCompactLandscape ? (
                  <div className="mt-3 grid grid-cols-[44%_1fr] items-start gap-3">
                    <div className="flex flex-col gap-2.5">
                      {languageBlock}
                      {snapshotBlock}
                    </div>
                    {actionRows}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col gap-3">
                    {languageBlock}
                    {snapshotBlock}
                    {actionRows}
                  </div>
                )}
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

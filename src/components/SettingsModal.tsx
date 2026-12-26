import { Check, ChevronsRight, Globe, Home, Play, RotateCcw, Settings, X } from 'lucide-react';
import { TOTAL_FLOORS } from '../engine/map';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { OrnateModalShell } from './GameArtUI';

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
  const char = run ? tCharacter(run.characterId) : null;
  const crop = char ? PORTRAIT_CROP[char.id] : null;

  return (
    <div
      className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-[#181A1F]/48 p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-[500px]"
        onClick={(e) => e.stopPropagation()}
      >
        <OrnateModalShell className="p-7 md:p-8">
          {/* Top Industrial Header */}
          <div className="flex items-center justify-between border-b border-[#181A1F]/16 pb-4 pt-1">
            <div className="flex items-center gap-3">
              <ArkFrame
                chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
                fill="#1D2026"
                stroke="#181A1F"
                strokeWidth={1.2}
                className="h-10 w-10 shrink-0"
              >
                <Settings size={18} className="text-[#F0BE00]" />
              </ArkFrame>
              <div>
                <h3 className="text-[22px] font-black leading-none tracking-[0.08em] text-[#181A1F]">
                  {ui.settings.title}
                </h3>
                <p className="mt-1 font-mono-ui text-[9.5px] font-bold tracking-[0.2em] text-[#5B606B]">
                  {run ? ui.settings.subtitlePaused : ui.settings.subtitleHome}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex h-9 w-9 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F]/32 bg-[#F5EFE0] text-[#181A1F] transition-colors hover:border-[#181A1F] hover:bg-[#1D2026] hover:text-[#F0BE00]"
              aria-label={ui.common.close}
            >
              <X size={17} strokeWidth={2.4} />
            </button>
          </div>

          {/* Extensible Language Selector Module (driven dynamically by SUPPORTED_LOCALES) */}
          <div className="mt-5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[13px] font-black tracking-[0.06em] text-[#181A1F]">
                <Globe size={15} strokeWidth={2.3} className="text-[#2563EB]" />
                <span>{ui.settings.languageSectionTitle}</span>
              </span>
              <span className="font-mono-ui text-[9.5px] font-bold tracking-[0.16em] text-[#5B606B]">
                {ui.settings.languageSectionHint}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {locales.map((item) => {
                const active = item.id === locale;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-locale-option={item.id}
                    onClick={() => setLocale(item.id)}
                    className="group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    <ArkFrame
                      chamfer={{ tl: 10, tr: 4, br: 10, bl: 4 }}
                      fill={active ? '#1D2026' : '#F5EFE0'}
                      stroke={active ? '#181A1F' : 'rgba(24,26,31,0.3)'}
                      strokeWidth={active ? 1.6 : 1.25}
                      cornerAccent={active ? 'yellow-br' : 'none'}
                      className="h-[52px] w-full"
                    >
                      <div className="flex w-full items-center justify-between px-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black tracking-[0.08em]"
                            style={{
                              backgroundColor: active ? '#F0BE00' : '#181A1F',
                              color: active ? '#181A1F' : '#FFFDF8',
                            }}
                          >
                            {item.shortCode}
                          </span>
                          <span
                            className="text-[14px] font-black tracking-[0.04em]"
                            style={{ color: active ? '#FFFDF8' : '#181A1F' }}
                          >
                            {item.nativeName}
                          </span>
                        </div>
                        {active && <Check size={16} strokeWidth={2.8} className="text-[#F0BE00]" />}
                      </div>
                    </ArkFrame>
                  </button>
                );
              })}
            </div>

            <p className="mt-2 font-mono-ui text-[10px] font-medium leading-relaxed text-[#5B606B]">
              {ui.settings.moreLanguagesNote}
            </p>
          </div>

          {/* Live Run Dossier Snapshot (mid-run) OR Save Status (Home) */}
          {run && char && crop ? (
            <div className="my-5">
              <ArkFrame
                chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                fill="#F5EFE0"
                stroke="rgba(24,26,31,0.28)"
                strokeWidth={1.25}
              >
                <div className="flex w-full items-center gap-4 p-3.5">
                  <div className="h-[60px] w-[60px] shrink-0 overflow-hidden border-[1.5px] border-[#181A1F] bg-[#EAE3D2]">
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
                      <span className="truncate text-sm font-black tracking-[0.06em] text-[#181A1F]">
                        {char.name}
                      </span>
                      <span className="shrink-0 bg-[#1D2026] px-2 py-0.5 font-mono-ui text-[9.5px] font-bold text-[#F0BE00]">
                        {ui.common.round} {String(run.floor).padStart(2, '0')} / {TOTAL_FLOORS}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 font-mono-ui text-[10.5px] font-bold text-[#2B2F38]">
                      <div className="bg-[#FFFDF8] px-2 py-1 text-center">
                        <span className="text-[#5B606B]">{ui.common.hp} </span>
                        <span className="text-[#E04832]">
                          {run.hp}/{run.maxHp}
                        </span>
                      </div>
                      <div className="bg-[#FFFDF8] px-2 py-1 text-center">
                        <span className="text-[#5B606B]">{ui.common.deck} </span>
                        <span>{run.deck.length}</span>
                      </div>
                      <div className="bg-[#FFFDF8] px-2 py-1 text-center">
                        <span className="text-[#5B606B]">{ui.common.plugins} </span>
                        <span>{run.relics.length}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </ArkFrame>
            </div>
          ) : (
            <div className="my-5 border-l-[3px] border-[#F0BE00] bg-[#F5EFE0] px-4 py-3 text-xs font-medium leading-relaxed text-[#2B2F38]">
              {hasSave ? ui.settings.homeSaveActive : ui.settings.homeSaveNone}
            </div>
          )}

          {/* Sleek Numbered Arknights Action Rows */}
          {run ? (
            <div className="flex flex-col gap-3">
              {/* 01 Resume */}
              <button
                onClick={onClose}
                className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1"
              >
                <ArkFrame
                  chamfer={{ tl: 14, tr: 6, br: 14, bl: 0 }}
                  fill="#1D2026"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  cornerAccent="yellow-br"
                  shadow="drop-shadow(0 6px 14px rgba(24,26,31,0.2))"
                  className="h-[62px] w-full"
                >
                  <div className="flex w-full items-center justify-between px-5">
                    <div className="flex items-center gap-4">
                      <span className="font-display text-[22px] font-bold text-[#F0BE00]">01</span>
                      <span className="h-7 w-[1px] bg-[#FFFDF8]/28" />
                      <div>
                        <div className="flex items-center gap-2 text-[15px] font-black tracking-[0.08em] text-[#FFFDF8]">
                          <Play size={14} className="fill-[#F0BE00] text-[#F0BE00]" />
                          {ui.settings.resumeTitle}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[9.5px] tracking-[0.22em] text-[#FFFDF8]/60">
                          {ui.settings.resumeSub}
                        </div>
                      </div>
                    </div>
                    <ChevronsRight
                      size={19}
                      className="text-[#FFFDF8]/80 transition-transform group-hover:translate-x-1 group-hover:text-[#F0BE00]"
                    />
                  </div>
                </ArkFrame>
              </button>

              {/* 02 Save & Return Home */}
              {onReturnHome && (
                <button
                  onClick={onReturnHome}
                  className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1"
                >
                  <ArkFrame
                    chamfer={{ tl: 14, tr: 6, br: 14, bl: 0 }}
                    fill="#FFFDF8"
                    stroke="#181A1F"
                    strokeWidth={1.5}
                    shadow="drop-shadow(0 3px 8px rgba(24,26,31,0.06))"
                    className="h-[62px] w-full"
                  >
                    <div className="flex w-full items-center justify-between px-5">
                      <div className="flex items-center gap-4">
                        <span className="font-display text-[22px] font-bold text-[#181A1F]">02</span>
                        <span className="h-7 w-[1px] bg-[#181A1F]/22" />
                        <div>
                          <div className="flex items-center gap-2 text-[15px] font-black tracking-[0.06em] text-[#181A1F]">
                            <Home size={14} strokeWidth={2.4} className="text-[#2563EB]" />
                            {ui.settings.saveExitTitle}
                          </div>
                          <div className="font-mono-ui mt-0.5 text-[9.5px] tracking-[0.18em] text-[#5B606B]">
                            {ui.settings.saveExitSub}
                          </div>
                        </div>
                      </div>
                      <ChevronsRight
                        size={18}
                        className="text-[#181A1F]/55 transition-transform group-hover:translate-x-1 group-hover:text-[#181A1F]"
                      />
                    </div>
                  </ArkFrame>
                </button>
              )}

              {/* 03 Abort & Restart */}
              {onRestartRun && (
                <button
                  onClick={onRestartRun}
                  className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1"
                >
                  <ArkFrame
                    chamfer={{ tl: 14, tr: 6, br: 14, bl: 0 }}
                    fill="#FFF5F3"
                    stroke="#E04832"
                    strokeWidth={1.4}
                    className="h-[58px] w-full"
                  >
                    <div className="flex w-full items-center justify-between px-5">
                      <div className="flex items-center gap-4">
                        <span className="font-display text-[20px] font-bold text-[#E04832]">03</span>
                        <span className="h-6 w-[1px] bg-[#E04832]/30" />
                        <div>
                          <div className="flex items-center gap-2 text-[14px] font-black tracking-[0.06em] text-[#B91C1C]">
                            <RotateCcw size={14} strokeWidth={2.4} />
                            {ui.settings.abortTitle}
                          </div>
                          <div className="font-mono-ui mt-0.5 text-[9px] tracking-[0.18em] text-[#B91C1C]/70">
                            {ui.settings.abortSub}
                          </div>
                        </div>
                      </div>
                      <ChevronsRight
                        size={17}
                        className="text-[#E04832]/75 transition-transform group-hover:translate-x-1 group-hover:text-[#E04832]"
                      />
                    </div>
                  </ArkFrame>
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={onClose}
              className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1"
            >
              <ArkFrame
                chamfer={{ tl: 14, tr: 6, br: 14, bl: 0 }}
                fill="#1D2026"
                stroke="#181A1F"
                strokeWidth={1.5}
                cornerAccent="yellow-br"
                shadow="drop-shadow(0 6px 14px rgba(24,26,31,0.2))"
                className="h-[60px] w-full"
              >
                <div className="flex w-full items-center justify-between px-5">
                  <div className="flex items-center gap-4">
                    <span className="font-display text-[22px] font-bold text-[#F0BE00]">01</span>
                    <span className="h-7 w-[1px] bg-[#FFFDF8]/28" />
                    <div>
                      <div className="text-[15px] font-black tracking-[0.08em] text-[#FFFDF8]">
                        {ui.settings.closeTerminal}
                      </div>
                      <div className="font-mono-ui mt-0.5 text-[9.5px] tracking-[0.22em] text-[#FFFDF8]/60">
                        {ui.settings.closeTerminalSub}
                      </div>
                    </div>
                  </div>
                  <ChevronsRight
                    size={19}
                    className="text-[#FFFDF8]/80 transition-transform group-hover:translate-x-1 group-hover:text-[#F0BE00]"
                  />
                </div>
              </ArkFrame>
            </button>
          )}
        </OrnateModalShell>
      </div>
    </div>
  );
}

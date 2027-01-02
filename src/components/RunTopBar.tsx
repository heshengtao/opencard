import { useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Map as MapIcon, Package, ScrollText, X } from 'lucide-react';
import { getActDef, getGlobalActNumber, TOTAL_ACTS } from '../engine/data/acts';
import { getActiveStressTiers, getStressTierDef } from '../engine/data/stress';
import type { RunQuest, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { DeckModal } from './DeckModal';
import { ShardIcon } from './EditorialDecor';
import { RelicBadge } from './GameArtUI';
import { MapScreen } from './MapScreen';
import { RelicsModal } from './RelicsModal';
import { SettingsButton } from './SettingsButton';

export function ActiveQuestsBadge({
  quests,
  compact = false,
}: {
  quests: RunQuest[];
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [open, setOpen] = useState(false);
  if (!quests || quests.length === 0) return null;
  const first = quests[0];
  return (
    <>
      <button
        type="button"
        data-active-quests-btn="true"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`touch-safe-button inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-[1.5px] border-[#181A1F] bg-[#181A1F] font-mono-ui font-black text-[#F0BE00] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#272A32] ${
          compact ? 'h-7 px-1.5 text-[9px]' : 'h-[30px] px-2.5 text-[10.5px]'
        }`}
      >
        <span
          aria-hidden="true"
          className="inline-block h-0 w-0 shrink-0"
          style={{
            borderTop: '4px solid transparent',
            borderBottom: '4px solid transparent',
            borderLeft: '6px solid #F0BE00',
          }}
        />
        <span>
          {isEn ? 'PACT' : '契约'} {first.progress}/{first.target}
          {quests.length > 1 ? ` +${quests.length - 1}` : ''}
        </span>
      </button>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-active-quests-modal="true"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#181A1F]/60 p-4 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          >
            <div className="relative w-full max-w-[400px]" onClick={(e) => e.stopPropagation()}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#181A1F]"
                style={{
                  transform: 'translate(5px, 5px)',
                  clipPath:
                    'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
                }}
              />
              <ArkFrame
                chamfer={{ tr: 16, bl: 16 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={2}
                strokeOnTop
                className="relative z-10 w-full"
              >
                <div className="flex w-full flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b-[2px] border-[#181A1F] bg-[#181A1F] px-4 py-3 text-[#F0BE00]">
                    <span className="flex items-center gap-2 font-mono-ui text-[11.5px] font-black tracking-[0.12em]">
                      <ScrollText size={14} strokeWidth={2.5} />
                      {isEn ? 'CONTRACT // ACTIVE PACTS' : 'CONTRACT // 进行中的契约'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="touch-safe-button flex h-7 w-7 cursor-pointer items-center justify-center border border-[#F0BE00]/60 bg-[#272A32] text-[#F0BE00] hover:bg-[#F0BE00] hover:text-[#181A1F]"
                    >
                      <X size={14} strokeWidth={2.6} />
                    </button>
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    {quests.map((q) => {
                      const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                      return (
                        <ArkFrame
                          key={q.id}
                          chamfer={{ tr: 8, bl: 8 }}
                          fill="#FAF6EC"
                          stroke="#181A1F"
                          strokeWidth={1.6}
                          strokeOnTop
                          className="w-full"
                        >
                          <div className="flex w-full items-stretch overflow-hidden">
                            <div className="w-[6px] shrink-0 bg-[#F0BE00]" />
                            <div className="flex min-w-0 flex-1 flex-col p-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-[13.5px] font-black text-[#181A1F]">
                                  {isEn ? q.titleEn ?? q.title : q.title}
                                </span>
                                <span className="shrink-0 bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black text-[#F0BE00]">
                                  {q.progress} / {q.target}
                                </span>
                              </div>
                              <p className="mt-1 text-[11.5px] font-semibold leading-snug text-[#4A4F5A]">
                                {isEn ? q.descriptionEn ?? q.description : q.description}
                              </p>
                              <div className="mt-2 h-2 w-full overflow-hidden border-[1.2px] border-[#181A1F] bg-[#FFFDF8]">
                                <div
                                  className="h-full bg-[#0D9488] transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </ArkFrame>
                      );
                    })}
                  </div>
                </div>
              </ArkFrame>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/**
 * Unified run HUD: one compact single-row icon bar on compact screens (48px + safe area),
 * full matte v2 tactical bar on desktop.
 */
export function RunTopBar({
  run,
  title,
  enTitle,
  accentColor = '#E04832',
  rightSlot,
}: {
  run: RunState;
  title: string;
  enTitle: string;
  accentColor?: string;
  rightSlot?: React.ReactNode;
}) {
  const { ui } = useI18n();
  const { width, height, isCompact } = useViewportSize();
  const isShortDesktop = !isCompact && (width < 1024 || height < 520);
  const actDef = getActDef(run.act ?? 1);
  const [showDeck, setShowDeck] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showRelics, setShowRelics] = useState(false);
  const [showStressModal, setShowStressModal] = useState(false);
  const stressLevel = run.mode === 'standard' ? (run.stressLevel ?? 0) : 0;

  return (
    <>
      {/* Compact icon HUD: portrait only */}
      {isCompact ? (
      <header
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
        className="mobile-run-topbar relative z-30 flex h-[calc(48px+env(safe-area-inset-top,0px))] shrink-0 flex-nowrap items-center justify-between gap-1.5 overflow-hidden border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] px-2"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-3 w-3 bg-[#F0BE00]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span
            className="shrink-0 px-1 py-[2px] font-mono-ui text-[8px] font-black tracking-[0.04em] text-[#FFFFFF]"
            style={{
              backgroundColor:
                (run.mode ?? 'standard') === 'endless' && (run.loop ?? 1) >= 2
                  ? '#E04832'
                  : run.mode === 'daily'
                    ? '#2563EB'
                    : actDef.accentColor,
            }}
          >
            {run.mode === 'endless'
              ? `L${run.loop ?? 1}·A${getGlobalActNumber(run.act, run.loop ?? 1)}`
              : `${actDef.shortLabel.replace('ACT ', '')}/${TOTAL_ACTS}`}
          </span>
          <span className="min-w-0 flex-1 truncate font-display text-[12px] font-black tracking-[0.02em] text-[#181A1F]">
            {String(Math.max(0, run.floor)).padStart(2, '0')}·{title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <ActiveQuestsBadge quests={run.quests ?? []} compact />
          <span
            data-hp-hud="true"
            className="flex h-7 items-center gap-1 border border-[#181A1F]/28 bg-[#FFFDF8] px-1.5 font-display text-[11px] font-bold text-[#181A1F]"
            title={ui.common.hp}
          >
            <span
              className="inline-block h-2 w-2 shrink-0 bg-[#E04832]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            {run.hp}
            <span className="text-[9px] font-medium text-[#5B606B]">/{run.maxHp}</span>
          </span>
          <span
            data-gold-hud="true"
            className="flex h-7 items-center gap-1 border border-[#181A1F]/28 bg-[#FFFDF8] px-1.5 font-display text-[11px] font-bold text-[#181A1F]"
            title={ui.common.gold}
          >
            <span
              className="inline-block h-2 w-2 shrink-0 bg-[#F0BE00]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            {run.gold}
          </span>
          <button
            type="button"
            data-relics-btn="true"
            onClick={() => setShowRelics(true)}
            aria-label={ui.common.plugins}
            title={`${ui.common.plugins} (${run.relics.length})`}
            className="touch-safe-button flex cursor-pointer items-center justify-center"
          >
            <ArkFrame chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.4} className="h-[30px]">
              <span className="flex items-center gap-1 px-2 text-[#181A1F]">
                <Package size={13} strokeWidth={2.3} />
                <span className="font-display text-[11px] font-black text-[#B45309]">{run.relics.length}</span>
              </span>
            </ArkFrame>
          </button>
          <button
            type="button"
            onClick={() => setShowMap(true)}
            aria-label={ui.common.route}
            title={ui.common.route}
            className="touch-safe-button flex cursor-pointer items-center justify-center"
          >
            <ArkFrame chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.4} className="h-[30px] w-[32px]">
              <MapIcon size={14} strokeWidth={2.3} className="text-[#181A1F]" />
            </ArkFrame>
          </button>
          <button
            type="button"
            data-deck-btn="true"
            onClick={() => setShowDeck(true)}
            aria-label={ui.common.deck}
            title={ui.common.deck}
            className="touch-safe-button flex cursor-pointer items-center justify-center"
          >
            <ArkFrame chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.4} className="h-[30px]">
              <span className="flex items-center gap-1 px-2 text-[#181A1F]">
                <BookOpen size={13} strokeWidth={2.3} />
                <span className="font-display text-[11px] font-black text-[#E04832]">{run.deck.length}</span>
              </span>
            </ArkFrame>
          </button>
          {rightSlot}
          <SettingsButton className="h-[30px] w-[30px]" iconSize={15} />
        </div>
      </header>
      ) : (
      <header
        className={`ark-enter-top relative z-30 flex w-full shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] ${
          isShortDesktop ? 'h-[42px] pr-3' : 'h-[56px] pr-6'
        }`}
      >
        <div className={`flex min-w-0 flex-1 items-center ${isShortDesktop ? 'gap-2.5' : 'gap-3.5'}`}>
          <div className={`flex shrink-0 items-center ${isShortDesktop ? 'h-[42px]' : 'h-[56px]'}`}>
            <div
              className={`flex h-full items-center gap-2 bg-[#181A1F] ${isShortDesktop ? 'pl-3 pr-5' : 'pl-5 pr-7'}`}
              style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%)' }}
            >
              <span
                className="px-1.5 py-[1px] font-mono-ui text-[9px] font-black tracking-[0.08em] text-[#FFFFFF]"
                style={{
                  backgroundColor:
                    (run.mode ?? 'standard') === 'endless' && (run.loop ?? 1) >= 2
                      ? '#E04832'
                      : run.mode === 'daily'
                        ? '#2563EB'
                        : actDef.accentColor,
                }}
              >
                {run.mode === 'endless'
                  ? `LOOP ${run.loop ?? 1} · ACT ${getGlobalActNumber(run.act, run.loop ?? 1)}`
                  : run.mode === 'daily'
                    ? `DAILY ${run.dailySeedLabel ?? ''} · ${actDef.shortLabel}`
                    : `${actDef.shortLabel}/${TOTAL_ACTS}`}
              </span>
              <span className={`font-display font-black tracking-[0.06em] text-[#F0BE00] ${isShortDesktop ? 'text-[13.5px]' : 'text-[16px]'}`}>
                {String(Math.max(0, run.floor)).padStart(2, '0')}
              </span>
            </div>
            <span
              aria-hidden="true"
              className={`-ml-2.5 h-full bg-[#F0BE00] ${isShortDesktop ? 'w-3' : 'w-3.5'}`}
              style={{ clipPath: 'polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)' }}
            />
            <span className={`ml-2.5 flex items-center whitespace-nowrap font-display font-black tracking-[0.04em] text-[#181A1F] ${isShortDesktop ? 'text-[14px]' : 'text-[17px] lg:text-[18px]'}`}>
              <span>{title}</span>
              {width >= 900 && (
                <>
                  <span className="mx-2 text-[#5B606B]">//</span>
                  <span className="font-mono-ui text-[13px] font-bold tracking-[0.12em]" style={{ color: accentColor }}>
                    {enTitle}
                  </span>
                </>
              )}
            </span>
          </div>

          <span className="hidden h-5 w-[1.5px] shrink-0 bg-[#181A1F]/28 xl:inline-block" />

          <div data-relics-btn="true" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
            {run.relics.slice(0, 12).map((rid) => (
              <RelicBadge
                key={rid}
                relicId={rid}
                size={isShortDesktop ? 26 : 34}
                exhausted={(run.exhaustedRelics ?? []).includes(rid)}
                charges={run.relicCharges?.[rid]}
                onClick={() => setShowRelics(true)}
              />
            ))}
            {run.relics.length > 12 && (
              <button
                onClick={() => setShowRelics(true)}
                className="shrink-0 cursor-pointer border-[1.5px] border-[#181A1F] bg-[#FFFDF8] px-2 py-1 font-mono-ui text-[10px] font-bold text-[#181A1F]"
              >
                +{run.relics.length - 12}
              </button>
            )}
          </div>
        </div>

        <div className={`flex shrink-0 items-center ${isShortDesktop ? 'gap-1.5' : 'gap-2.5'}`}>
          {stressLevel > 0 && (
            <button
              type="button"
              data-stress-badge-btn="true"
              onClick={() => setShowStressModal(true)}
              className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              <ArkFrame
                chamfer={{ tl: 6, tr: 3, br: 8, bl: 3 }}
                fill="#181A1F"
                stroke="#181A1F"
                strokeWidth={1.5}
                cornerAccent="yellow-br"
                shadow="drop-shadow(0 2px 5px rgba(24,26,31,0.18))"
                className={isShortDesktop ? 'h-[28px]' : 'h-[34px]'}
              >
                <span
                  className={`flex items-center gap-1.5 whitespace-nowrap font-mono-ui font-black tracking-[0.06em] text-[#FFFDF8] ${
                    isShortDesktop ? 'pl-2.5 pr-3 text-[9.5px]' : 'pl-3 pr-4 text-[10.5px]'
                  }`}
                >
                  <ScrollText size={isShortDesktop ? 12 : 14} strokeWidth={2.3} className="text-[#F0BE00]" />
                  <span>压测 Lv.{stressLevel}</span>
                </span>
              </ArkFrame>
            </button>
          )}
          <ActiveQuestsBadge quests={run.quests ?? []} compact={isShortDesktop} />
          <div data-hp-hud="true" className={`flex items-center gap-1.5 border-[1.5px] border-[#181A1F] bg-[#FFFDF8] font-display font-bold text-[#181A1F] ${isShortDesktop ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12.5px]'}`}>
            <span
              className="inline-block h-2.5 w-2.5 bg-[#E04832]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span>
              HP {run.hp}/{run.maxHp}
            </span>
          </div>

          <div data-gold-hud="true" className={`flex items-center gap-1 border-[1.5px] border-[#181A1F] bg-[#FFFDF8] ${isShortDesktop ? 'px-2 py-0.5' : 'px-2.5 py-1'}`} title={ui.common.gold}>
            <ShardIcon size={isShortDesktop ? 13 : 16} />
            <span className={`font-display font-black leading-none text-[#181A1F] ${isShortDesktop ? 'text-[12px]' : 'text-[15px]'}`}>{run.gold}</span>
          </div>

          <span className={`w-[1.5px] bg-[#181A1F]/28 ${isShortDesktop ? 'h-4' : 'h-5'}`} />

          <button
            onClick={() => setShowMap(true)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.5}
              className={isShortDesktop ? 'h-[28px]' : 'h-[34px]'}
            >
              <span className={`flex items-center gap-1.5 whitespace-nowrap font-black tracking-[0.06em] text-[#181A1F] ${isShortDesktop ? 'px-2.5 text-[11px]' : 'px-3.5 text-[12px]'}`}>
                <MapIcon size={isShortDesktop ? 12 : 14} strokeWidth={2.3} />
                <span>{ui.common.route}</span>
              </span>
            </ArkFrame>
          </button>

          <button
            data-deck-btn="true"
            onClick={() => setShowDeck(true)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.5}
              className={isShortDesktop ? 'h-[28px]' : 'h-[34px]'}
            >
              <span className={`flex items-center gap-1.5 whitespace-nowrap font-black tracking-[0.06em] text-[#181A1F] ${isShortDesktop ? 'px-2.5 text-[11px]' : 'px-3.5 text-[12px]'}`}>
                <BookOpen size={isShortDesktop ? 12 : 14} strokeWidth={2.3} />
                <span>{ui.common.deck}</span>
                <span className={`font-display font-bold text-[#E04832] ${isShortDesktop ? 'text-[12px]' : 'text-[14px]'}`}>
                  {run.deck.length}
                </span>
              </span>
            </ArkFrame>
          </button>

          {rightSlot}
          <SettingsButton
            className={isShortDesktop ? 'h-7 w-7' : 'h-8 w-8'}
            iconSize={isShortDesktop ? 14 : 16}
          />
        </div>
      </header>
      )}

      {/* Map preview sits at z-60 below collection modals (z-70) and locks to internal map scrolling. */}
      {showMap && (
        <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#F5EFE0]">
          <MapScreen
            run={run}
            previewMode
            onEnterNode={() => {}}
            onOpenDeck={() => setShowDeck(true)}
            onGoHome={() => setShowMap(false)}
            onClosePreview={() => setShowMap(false)}
          />
        </div>
      )}
      {showDeck && (
        <DeckModal title={ui.battle.fullDeckModalTitle} cards={run.deck} onClose={() => setShowDeck(false)} />
      )}
      {showRelics && (
        <RelicsModal
          relicIds={run.relics}
          exhaustedRelics={run.exhaustedRelics}
          relicCharges={run.relicCharges}
          onClose={() => setShowRelics(false)}
        />
      )}
      {showStressModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-stress-info-modal="true"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#181A1F]/60 p-4 backdrop-blur-xs"
            onClick={() => setShowStressModal(false)}
          >
            <div className="relative w-full max-w-[440px]" onClick={(e) => e.stopPropagation()}>
              <ArkFrame
                chamfer={{ tr: 16, bl: 16 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={2}
                strokeOnTop
                className="w-full"
              >
                <div className="flex max-h-[80vh] w-full flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b-[2px] border-[#181A1F] bg-[#181A1F] px-4 py-3 text-[#F0BE00]">
                    <span className="font-mono-ui text-[12px] font-black tracking-[0.1em]">
                      压测难度 Lv.{stressLevel} · {getStressTierDef(stressLevel).nameZh}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowStressModal(false)}
                      className="touch-safe-button flex h-7 w-7 cursor-pointer items-center justify-center border border-[#F0BE00]/60 bg-[#272A32] text-[#F0BE00] hover:bg-[#F0BE00] hover:text-[#181A1F]"
                    >
                      <X size={14} strokeWidth={2.6} />
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 overflow-y-auto p-4">
                    {getActiveStressTiers(stressLevel).map((tier) => (
                      <div
                        key={tier.level}
                        className="border-[1.5px] border-[#181A1F] bg-[#FAF6EC] px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black text-[#F0BE00]">
                            Lv.{tier.level}
                          </span>
                          <span className="text-[12.5px] font-black text-[#181A1F]">
                            {tier.nameZh}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-semibold leading-snug text-[#475569]">
                          {tier.descZh}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </ArkFrame>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

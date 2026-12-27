import { useState } from 'react';
import { BookOpen, Map as MapIcon, Package } from 'lucide-react';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
import { DeckModal } from './DeckModal';
import { ShardIcon } from './EditorialDecor';
import { BlessingBadge, RelicBadge } from './GameArtUI';
import { MapScreen } from './MapScreen';
import { RelicsModal } from './RelicsModal';

/**
 * Unified run HUD: one compact single-row icon bar on compact screens (48px + safe area),
 * full frosted tactical bar on desktop. Blessings get their own slim non-wrapping strip.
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
  const actDef = getActDef(run.act ?? 1);
  const [showDeck, setShowDeck] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showRelics, setShowRelics] = useState(false);
  const blessings = run.blessings ?? [];

  return (
    <>
      {/* Compact icon HUD: never wraps, fixed height, safe-area aware */}
      <header
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
        className="mobile-run-topbar relative z-30 flex h-[calc(48px+env(safe-area-inset-top,0px))] shrink-0 flex-nowrap items-center justify-between gap-1.5 overflow-hidden border-b border-[#181A1F]/16 bg-[#FAF6EC]/90 px-2 backdrop-blur-md lg:hidden"
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span
            className="shrink-0 px-1 py-[2px] font-mono-ui text-[8px] font-black tracking-[0.04em] text-[#FFFFFF]"
            style={{ backgroundColor: actDef.accentColor }}
          >
            {actDef.shortLabel.replace('ACT ', '')}/{TOTAL_ACTS}
          </span>
          <span className="min-w-0 flex-1 truncate font-display text-[12px] font-black tracking-[0.02em] text-[#181A1F]">
            {String(Math.max(0, run.floor)).padStart(2, '0')}·{title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span
            className="flex h-8 items-center gap-1 px-1 font-display text-[11px] font-bold text-[#181A1F]"
            title={ui.common.hp}
          >
            <span className="h-2 w-2 rounded-full bg-[#E04832]" />
            {run.hp}
            <span className="text-[9px] font-medium text-[#5B606B]">/{run.maxHp}</span>
          </span>
          <span className="flex h-8 items-center gap-0.5 px-1 font-display text-[12px] font-bold text-[#181A1F]" title={ui.common.gold}>
            <ShardIcon size={14} />
            {run.gold}
          </span>
          <button
            type="button"
            onClick={() => setShowRelics(true)}
            aria-label={ui.common.plugins}
            title={`${ui.common.plugins} (${run.relics.length})`}
            className="touch-safe-button flex cursor-pointer items-center justify-center"
          >
            <ArkFrame chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }} fill="#FFFDF8" stroke="rgba(24,26,31,0.42)" strokeWidth={1.3} className="h-[32px]">
              <span className="flex items-center gap-1 px-2 text-[#181A1F]">
                <Package size={13} strokeWidth={2.2} />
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
            <ArkFrame chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }} fill="#FFFDF8" stroke="rgba(24,26,31,0.42)" strokeWidth={1.3} className="h-[32px] w-[34px]">
              <MapIcon size={14} strokeWidth={2.2} className="text-[#181A1F]" />
            </ArkFrame>
          </button>
          <button
            type="button"
            onClick={() => setShowDeck(true)}
            aria-label={ui.common.deck}
            title={ui.common.deck}
            className="touch-safe-button flex cursor-pointer items-center justify-center"
          >
            <ArkFrame chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }} fill="#FFFDF8" stroke="rgba(24,26,31,0.42)" strokeWidth={1.3} className="h-[32px]">
              <span className="flex items-center gap-1 px-2 text-[#181A1F]">
                <BookOpen size={13} strokeWidth={2.2} />
                <span className="font-display text-[11px] font-black text-[#E04832]">{run.deck.length}</span>
              </span>
            </ArkFrame>
          </button>
          {rightSlot}
        </div>
      </header>

      {blessings.length > 0 && (
        <div className="mobile-blessing-strip relative z-30 flex h-7 shrink-0 items-center gap-1 overflow-x-auto border-b border-[#181A1F]/12 bg-[#FAF6EC]/88 px-2 no-scrollbar lg:hidden">
          {blessings.map((b) => (
            <BlessingBadge key={b.id} blessing={b} className="h-5 px-2 text-[9px]" />
          ))}
        </div>
      )}

      {/* Desktop header */}
      <header className="ark-enter-top relative z-30 hidden h-[56px] w-full shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/94 pl-0 pr-5 backdrop-blur-sm lg:flex lg:pr-7">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div className="flex h-[56px] shrink-0 items-center pl-7 pr-2">
            <span className="relative flex items-center whitespace-nowrap font-display text-[17px] font-bold tracking-[0.04em] text-[#181A1F] lg:text-[19px]">
              <span
                className="mr-2 inline-block px-1.5 py-[1px] align-middle font-mono-ui text-[9.5px] font-black tracking-[0.12em] text-[#FFFFFF]"
                style={{ backgroundColor: actDef.accentColor }}
              >
                {actDef.shortLabel}/{TOTAL_ACTS}
              </span>
              {String(Math.max(0, run.floor)).padStart(2, '0')}{' '}
              <span className="text-[#5B606B]">//</span> {title}
              <span className="mx-2 text-[#181A1F]/35">·</span>
              <span style={{ color: accentColor }}>{enTitle}</span>
            </span>
          </div>

          <span className="hidden h-6 w-[1.5px] shrink-0 bg-[#181A1F]/18 xl:inline-block" />

          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
            {run.relics.slice(0, 10).map((rid) => (
              <RelicBadge
                key={rid}
                relicId={rid}
                size={34}
                exhausted={(run.exhaustedRelics ?? []).includes(rid)}
                onClick={() => setShowRelics(true)}
              />
            ))}
            {run.relics.length > 10 && (
              <button
                onClick={() => setShowRelics(true)}
                className="shrink-0 cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] px-2 py-1 font-mono-ui text-[10px] font-bold text-[#181A1F]"
              >
                +{run.relics.length - 10}
              </button>
            )}
            {blessings.map((b) => (
              <BlessingBadge key={b.id} blessing={b} />
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-1.5 border border-[#181A1F]/22 bg-[#FFFDF8] px-2.5 py-1 font-display text-[13px] font-bold text-[#181A1F] sm:flex">
            <span className="inline-block h-2 w-2 bg-[#E04832]" />
            <span>
              HP {run.hp}/{run.maxHp}
            </span>
          </div>

          <div className="flex items-center gap-1.5" title={ui.common.gold}>
            <ShardIcon size={20} />
            <span className="font-display text-[20px] font-bold text-[#181A1F]">{run.gold}</span>
          </div>

          <span className="h-6 w-[1.5px] bg-[#181A1F]/18" />

          <button
            onClick={() => setShowMap(true)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
              fill="#FFFDF8"
              stroke="rgba(24,26,31,0.42)"
              strokeWidth={1.3}
              className="h-[36px]"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap px-3.5 text-[12.5px] font-black tracking-[0.06em] text-[#181A1F]">
                <MapIcon size={15} strokeWidth={2.2} />
                <span>{ui.common.route}</span>
              </span>
            </ArkFrame>
          </button>

          <button
            onClick={() => setShowDeck(true)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
              fill="#FFFDF8"
              stroke="rgba(24,26,31,0.42)"
              strokeWidth={1.3}
              className="h-[36px]"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap px-3.5 text-[12.5px] font-black tracking-[0.06em] text-[#181A1F]">
                <BookOpen size={15} strokeWidth={2.2} />
                <span>{ui.common.deck}</span>
                <span className="font-display text-[15px] font-bold text-[#E04832]">
                  {run.deck.length}
                </span>
              </span>
            </ArkFrame>
          </button>

          {rightSlot}
        </div>
      </header>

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
          onClose={() => setShowRelics(false)}
        />
      )}
    </>
  );
}

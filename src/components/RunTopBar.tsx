import { useState } from 'react';
import { BookOpen, Map as MapIcon } from 'lucide-react';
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
 * Unified frosted warm-cream Arknights top HUD bar shared across Event, Shop, Treasure, and Camp screens
 * to preserve 100% visual continuity with the BattleScreen header (per v4 prototypes).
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

  return (
    <>
      <header className="ark-enter-top relative z-30 flex h-[56px] w-full shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/94 pl-0 pr-5 backdrop-blur-sm md:pr-7">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative flex h-[56px] shrink-0 items-center pl-7 pr-2">
            <span
              className="pointer-events-none absolute left-0 top-0 h-[34px] w-[34px] bg-[#F0BE00]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
            />
            <span className="whitespace-nowrap font-display text-[17px] font-bold tracking-[0.04em] text-[#181A1F] lg:text-[19px]">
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

          <span className="hidden h-6 w-[1.5px] bg-[#181A1F]/18 lg:inline-block" />

          <div className="hidden items-center gap-1.5 lg:flex">
            {run.relics.slice(0, 10).map((rid) => (
              <RelicBadge
                key={rid}
                relicId={rid}
                size={36}
                exhausted={(run.exhaustedRelics ?? []).includes(rid)}
                onClick={() => setShowRelics(true)}
              />
            ))}
            {run.relics.length > 10 && (
              <button
                onClick={() => setShowRelics(true)}
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] px-2 py-1 font-mono-ui text-[10px] font-bold text-[#181A1F]"
              >
                +{run.relics.length - 10}
              </button>
            )}
            {(run.blessings ?? []).map((b) => (
              <BlessingBadge key={b.id} blessing={b} />
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {/* Player HP pill */}
          <div className="hidden items-center gap-1.5 border border-[#181A1F]/22 bg-[#FFFDF8] px-2.5 py-1 font-display text-[13px] font-bold text-[#181A1F] sm:flex">
            <span className="inline-block h-2 w-2 bg-[#E04832]" />
            <span>
              HP {run.hp}/{run.maxHp}
            </span>
          </div>

          {/* Gold counter */}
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
                <span className="font-display text-[14px] font-bold text-[#E04832]">
                  {run.deck.length}
                </span>
              </span>
            </ArkFrame>
          </button>

          {rightSlot}
        </div>
      </header>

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
      {showMap && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#F5EFE0]">
          <MapScreen
            run={run}
            previewMode
            onEnterNode={() => {}}
            onOpenDeck={() => setShowDeck(true)}
            onGoHome={() => setShowMap(false)}
            onOpenSettings={() => setShowMap(false)}
            onClosePreview={() => setShowMap(false)}
          />
        </div>
      )}
    </>
  );
}

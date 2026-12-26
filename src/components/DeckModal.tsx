import { useState } from 'react';
import { X } from 'lucide-react';
import { getCardDef } from '../engine/data/cards';
import type { CardInstance, CardKind } from '../engine/types';
import { useI18n } from '../i18n';
import { CardView } from './CardView';
import { OrnateModalShell } from './GameArtUI';

const FILTER_IDS: Array<'all' | CardKind> = ['all', 'attack', 'skill', 'power', 'status'];

export function DeckModal({
  title,
  subtitle,
  cards,
  onClose,
  onSelectCard,
  filterFn,
  shuffleNotice = false,
}: {
  title?: string;
  subtitle?: string;
  cards: CardInstance[];
  onClose: () => void;
  onSelectCard?: (cardUid: string) => void;
  filterFn?: (c: CardInstance) => boolean;
  shuffleNotice?: boolean;
}) {
  const { ui } = useI18n();
  const [kindFilter, setKindFilter] = useState<'all' | CardKind>('all');
  const baseList = filterFn ? cards.filter(filterFn) : cards;
  const list = baseList.filter((c) =>
    kindFilter === 'all' ? true : getCardDef(c.defId).kind === kindFilter
  );

  const displayList = shuffleNotice
    ? [...list].sort((a, b) => a.defId.localeCompare(b.defId))
    : list;

  return (
    <div
      className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-[#181A1F]/48 p-4 backdrop-blur-xs md:p-8"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up flex w-full max-w-5xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <OrnateModalShell className="h-[82vh] max-h-[760px] p-6 md:p-9">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-[#181A1F]/16 pb-4 pt-1">
            <div className="min-w-0">
              <h3 className="flex items-center gap-2.5 text-2xl font-black tracking-[0.08em] text-[#181A1F]">
                <span className="inline-block h-6 w-[4px] bg-[#F0BE00]" />
                <span>{title ?? ui.deckModal.defaultTitle}</span>
                <span className="font-display text-lg font-bold text-[#5B606B]">
                  ({baseList.length})
                </span>
              </h3>
              {subtitle && <p className="mt-1 pl-3.5 text-xs text-[#5B606B]">{subtitle}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {FILTER_IDS.map((fid) => {
                const count =
                  fid === 'all'
                    ? baseList.length
                    : baseList.filter((c) => getCardDef(c.defId).kind === fid).length;
                if (fid !== 'all' && count === 0) return null;
                const active = kindFilter === fid;
                const label = fid === 'all' ? ui.common.all : ui.kinds[fid];
                return (
                  <button
                    key={fid}
                    onClick={() => setKindFilter(fid)}
                    className={`ark-chamfer-sm cursor-pointer border-[1.5px] px-3 py-1 text-xs font-bold tracking-[0.06em] transition-colors ${
                      active
                        ? 'border-[#181A1F] bg-[#181A1F] text-[#FFFDF8]'
                        : 'border-[#181A1F]/24 bg-[#F5EFE0] text-[#181A1F] hover:border-[#181A1F]'
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}

              <button
                onClick={onClose}
                className="ark-chamfer-sm ml-1 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F]/35 bg-[#F5EFE0] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#F0BE00]"
                aria-label={ui.common.close}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-2 py-2">
            {displayList.length === 0 ? (
              <div className="py-16 text-center text-sm font-medium text-[#5B606B]">
                {ui.deckModal.emptyPile}
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-5 pb-4">
                {displayList.map((c) => (
                  <div
                    key={c.uid}
                    className={
                      onSelectCard ? 'transition-transform duration-150 hover:-translate-y-1.5' : ''
                    }
                  >
                    <CardView
                      instance={c}
                      scale={0.7}
                      playable={Boolean(onSelectCard)}
                      onClick={onSelectCard ? () => onSelectCard(c.uid) : undefined}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </OrnateModalShell>
      </div>
    </div>
  );
}

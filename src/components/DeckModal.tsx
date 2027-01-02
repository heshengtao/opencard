import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { getEffectiveCardAffixes } from '../engine/data/affixes';
import { getCardDef } from '../engine/data/cards';
import type { CardInstance, CardKind } from '../engine/types';
import { useI18n } from '../i18n';
import { CardZoomModal } from './CardZoomModal';
import {
  canPreviewCardUpgrade,
  CARD_BASE_W,
  CARD_STICKER_RIGHT_BLEED_SIDE,
  CARD_STICKER_RIGHT_BLEED_TOP,
  CardView,
  RefinePreviewToggle,
  resolveCardForRefinePreview,
} from './CardView';
import { OrnateModalShell } from './GameArtUI';

const FILTER_IDS: Array<'all' | CardKind> = ['all', 'attack', 'skill', 'power', 'status', 'gift'];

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
  const [previewAllUpgraded, setPreviewAllUpgraded] = useState(false);
  const [zoomCard, setZoomCard] = useState<CardInstance | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [gridWidth, setGridWidth] = useState(720);

  const baseList = filterFn ? cards.filter(filterFn) : cards;
  const hasAnyUpgradable = baseList.some((c) => canPreviewCardUpgrade(c));
  const list = baseList.filter((c) =>
    kindFilter === 'all' ? true : getCardDef(c.defId).kind === kindFilter
  );
  const displayList = shuffleNotice
    ? [...list].sort((a, b) => a.defId.localeCompare(b.defId))
    : list;

  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const update = () => {
      const cs = window.getComputedStyle(el);
      const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      setGridWidth(el.clientWidth - padX || el.clientWidth || 320);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Narrow viewports always show 3 cards per row; scale fits exact inner grid width (including sticker bleed) without overflow.
  const hasSideStickers = displayList.some((c) => getEffectiveCardAffixes(c).length > 3);
  const hasAnyStickers =
    hasSideStickers || displayList.some((c) => getEffectiveCardAffixes(c).length > 0);
  const slotCardW =
    CARD_BASE_W +
    (hasSideStickers
      ? CARD_STICKER_RIGHT_BLEED_SIDE
      : hasAnyStickers
        ? CARD_STICKER_RIGHT_BLEED_TOP
        : 0);
  const compactGrid = gridWidth < 640;
  const cols = gridWidth < 820 ? 3 : 4;
  const gap = compactGrid ? 8 : 10;
  const scale = Math.min(
    compactGrid ? 0.72 : 0.78,
    Math.floor(((gridWidth - gap * (cols - 1)) / (cols * slotCardW)) * 100) / 100
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div
        data-modal-backdrop="deck"
        className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/48 p-2 backdrop-blur-xs sm:p-4 md:p-6"
        onClick={(e) => { e.stopPropagation(); onClose(); }}
      >
        <div
          className="flex h-full max-h-[820px] w-full max-w-5xl flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <OrnateModalShell className="h-full max-h-full w-full flex-1 p-3 sm:p-5 md:p-7">
            <div data-modal="deck" className="flex h-full min-h-0 w-full flex-col">
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#181A1F]/16 pb-2.5 pt-1">
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-2 text-base font-black tracking-[0.06em] text-[#181A1F] sm:text-xl">
                    <span className="inline-block h-5 w-[4px] shrink-0 bg-[#F0BE00]" />
                    <span className="truncate">{title ?? ui.deckModal.defaultTitle}</span>
                    <span className="shrink-0 font-display text-sm font-bold text-[#5B606B] sm:text-base">
                      ({baseList.length})
                    </span>
                  </h3>
                  {subtitle && <p className="mt-1 line-clamp-1 pl-3 text-[11px] text-[#5B606B]">{subtitle}</p>}
                </div>

                <button
                  type="button"
                  data-modal-close="true"
                  onClick={onClose}
                  className="touch-safe-button ark-chamfer-sm flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F]/35 bg-[#F5EFE0] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#F0BE00]"
                  aria-label={ui.common.close}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mt-2 flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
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
                      type="button"
                      key={fid}
                      onClick={() => setKindFilter(fid)}
                      className={`touch-safe-button ark-chamfer-sm shrink-0 cursor-pointer border-[1.4px] px-2.5 py-1 text-[11px] font-bold tracking-[0.03em] transition-colors ${
                        active
                          ? 'border-[#181A1F] bg-[#181A1F] text-[#FFFDF8]'
                          : 'border-[#181A1F]/24 bg-[#F5EFE0] text-[#181A1F] hover:border-[#181A1F]'
                      }`}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
                {hasAnyUpgradable && (
                  <RefinePreviewToggle
                    compact
                    checked={previewAllUpgraded}
                    onToggle={() => setPreviewAllUpgraded((v) => !v)}
                    dataAttr={{ 'data-deck-refine-toggle': 'true' }}
                    className="ml-auto"
                  />
                )}
              </div>

              <div
                ref={gridRef}
                data-scroll-region="deck-modal"
                className="game-scroll mt-2 min-h-0 flex-1 px-4 py-3"
              >
                {displayList.length === 0 ? (
                  <div className="py-16 text-center text-sm font-medium text-[#5B606B]">
                    {ui.deckModal.emptyPile}
                  </div>
                ) : (
                  <div
                    className="grid items-end justify-items-center pb-4 pt-1.5"
                    style={{
                      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                      gap: `${gap}px`,
                    }}
                  >
                    {displayList.map((c) => {
                      const canUpgrade = canPreviewCardUpgrade(c);
                      const displayCard =
                        canUpgrade && previewAllUpgraded
                          ? resolveCardForRefinePreview(c, true)
                          : c;
                      return (
                      <div
                        key={c.uid}
                        data-deck-card={c.uid}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (onSelectCard) onSelectCard(c.uid);
                          else setZoomCard(displayCard);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (onSelectCard) onSelectCard(c.uid);
                            else setZoomCard(displayCard);
                          }
                        }}
                        className="flex w-full min-w-0 cursor-pointer touch-manipulation justify-center transition-transform duration-150 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E04832]"
                      >
                        <CardView
                          instance={displayCard}
                          scale={scale}
                          playable
                          showKeywords
                          nativeTitle={false}
                        />
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </OrnateModalShell>
        </div>
      </div>
      {zoomCard && (
        <CardZoomModal card={zoomCard} onClose={() => setZoomCard(null)} />
      )}
    </>,
    document.body
  );
}

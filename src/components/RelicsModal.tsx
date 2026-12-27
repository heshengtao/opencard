import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { useI18n } from '../i18n';
import { OrnateModalShell, RelicBadge } from './GameArtUI';

export function RelicsModal({
  relicIds,
  exhaustedRelics = [],
  relicCharges = {},
  highlightRelicId = null,
  onClose,
}: {
  relicIds: string[];
  exhaustedRelics?: string[];
  relicCharges?: Record<string, number>;
  highlightRelicId?: string | null;
  onClose: () => void;
}) {
  const { locale, ui, tRelic } = useI18n();
  if (typeof document === 'undefined') return null;
  const orderedIds =
    highlightRelicId && relicIds.includes(highlightRelicId)
      ? [highlightRelicId, ...relicIds.filter((id) => id !== highlightRelicId)]
      : relicIds;

  return createPortal(
    <div
      data-modal-backdrop="relics"
      className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/48 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <div
        className="flex h-full max-h-[700px] w-full max-w-4xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <OrnateModalShell className="h-full max-h-full w-full flex-1 p-3 sm:p-5">
          <div data-modal="relics" className="flex h-full min-h-0 w-full flex-col">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#181A1F]/16 pb-2.5 pt-1">
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 text-base font-black tracking-[0.06em] text-[#181A1F] sm:text-xl">
                  <span className="inline-block h-5 w-[4px] shrink-0 bg-[#F0BE00]" />
                  <span className="truncate">{ui.relicsModal.title}</span>
                  <span className="font-display text-sm font-bold text-[#5B606B]">({relicIds.length})</span>
                </h3>
                <p className="mt-0.5 pl-3 font-mono-ui text-[9px] font-semibold tracking-[0.16em] text-[#5B606B]">
                  EQUIPPED PLUGINS
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="touch-safe-button ark-chamfer-sm flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F]/35 bg-[#F5EFE0] text-[#181A1F] hover:bg-[#181A1F] hover:text-[#F0BE00]"
                aria-label={ui.common.close}
              >
                <X size={16} />
              </button>
            </div>

            <div
              data-scroll-region="relics-modal"
              className="game-scroll mt-2 min-h-0 flex-1 pr-1"
            >
              {orderedIds.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#5B606B]">{ui.relicsModal.empty}</div>
              ) : (
                <div className="grid grid-cols-1 gap-2 pb-2 min-[560px]:grid-cols-2">
                  {orderedIds.map((rid) => {
                    const r = tRelic(rid);
                    const pal = RELIC_RARITY_COLOR[r.rarity];
                    const isVirus = r.rarity === 'virus';
                    const isHighlighted = highlightRelicId === rid;
                    const charges = relicCharges[rid];
                    return (
                      <div
                        key={rid}
                        data-relic-modal-item={rid}
                        data-relic-highlighted={isHighlighted ? 'true' : undefined}
                        className={`ark-chamfer-sm relative flex items-start gap-2.5 border-[1.6px] p-2.5 ${
                          isHighlighted ? 'ring-2 ring-[#F0BE00] ring-offset-1 ring-offset-[#FFFDF8]' : ''
                        }`}
                        style={{
                          borderColor: isHighlighted
                            ? '#181A1F'
                            : isVirus
                              ? '#BE123C'
                              : 'rgba(24,26,31,0.2)',
                          backgroundColor: isHighlighted
                            ? isVirus
                              ? '#FFE4E6'
                              : '#FEF9C3'
                            : isVirus
                              ? '#FFF5F7'
                              : 'rgba(245,239,224,0.7)',
                        }}
                      >
                        <span
                          className="absolute inset-y-0 left-0 w-[3.5px]"
                          style={{ backgroundColor: pal.border }}
                        />
                        <RelicBadge
                          relicId={rid}
                          size={40}
                          showTooltip={false}
                          exhausted={exhaustedRelics.includes(rid)}
                          charges={charges}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[12.5px] font-bold tracking-wide text-[#181A1F]">
                              {r.name}
                            </span>
                            {isHighlighted && (
                              <span className="bg-[#181A1F] px-1.5 py-[0.5px] font-mono-ui text-[8.5px] font-black text-[#F0BE00]">
                                {locale === 'en' ? 'FOCUSED' : '当前查看'}
                              </span>
                            )}
                            <span
                              className="border px-1.5 py-[0.5px] font-mono-ui text-[8.5px] font-black"
                              style={{
                                backgroundColor: pal.bg,
                                color: pal.text,
                                borderColor: pal.border,
                              }}
                            >
                              {ui.relicRarities[r.rarity]}
                            </span>
                            {charges !== undefined && charges > 0 && (
                              <span className="bg-[#F0BE00] px-1.5 py-[0.5px] font-mono-ui text-[8.5px] font-black text-[#181A1F]">
                                {ui.checkpoint.chargesLeft(charges)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-[1.42] text-[#4A4F5A]">
                            {r.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </OrnateModalShell>
      </div>
    </div>,
    document.body
  );
}

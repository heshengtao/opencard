import { X } from 'lucide-react';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { useI18n } from '../i18n';
import { OrnateModalShell, RelicBadge } from './GameArtUI';

export function RelicsModal({
  relicIds,
  exhaustedRelics = [],
  onClose,
}: {
  relicIds: string[];
  exhaustedRelics?: string[];
  onClose: () => void;
}) {
  const { ui, tRelic } = useI18n();

  return (
    <div
      className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-[#181A1F]/48 p-4 backdrop-blur-xs md:p-8"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <OrnateModalShell className="h-[72vh] max-h-[620px] p-6 md:p-9">
          <div className="flex shrink-0 items-center justify-between border-b border-[#181A1F]/16 pb-4 pt-1">
            <div>
              <h3 className="flex items-center gap-2.5 text-2xl font-black tracking-[0.08em] text-[#181A1F]">
                <span className="inline-block h-6 w-[4px] bg-[#F0BE00]" />
                <span>{ui.relicsModal.title}</span>
                <span className="font-display text-lg font-bold text-[#5B606B]">
                  ({relicIds.length})
                </span>
              </h3>
              <p className="mt-0.5 pl-3.5 font-mono-ui text-[10px] font-semibold tracking-[0.2em] text-[#5B606B]">
                EQUIPPED PLUGINS
              </p>
            </div>
            <button
              onClick={onClose}
              className="ark-chamfer-sm flex h-8 w-8 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F]/35 bg-[#F5EFE0] text-[#181A1F] hover:bg-[#181A1F] hover:text-[#F0BE00]"
              aria-label={ui.common.close}
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-2">
            {relicIds.length === 0 ? (
              <div className="py-16 text-center text-sm text-[#5B606B]">{ui.relicsModal.empty}</div>
            ) : (
              <div className="grid grid-cols-1 gap-4 pb-2 sm:grid-cols-2">
                {relicIds.map((rid) => {
                  const r = tRelic(rid);
                  const pal = RELIC_RARITY_COLOR[r.rarity];
                  return (
                    <div
                      key={rid}
                      className="ark-chamfer-sm relative flex items-center gap-4 border-[1.5px] border-[#181A1F]/22 bg-[#F5EFE0]/70 p-4"
                    >
                      <span
                        className="absolute inset-y-0 left-0 w-[4px]"
                        style={{ backgroundColor: pal.border }}
                      />
                      <RelicBadge
                        relicId={rid}
                        size={52}
                        showTooltip={false}
                        exhausted={exhaustedRelics.includes(rid)}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-bold tracking-wider text-[#181A1F]">
                            {r.name}
                          </span>
                          <span
                            className="border px-1.5 py-[0.5px] font-mono-ui text-[9px] font-black"
                            style={{
                              backgroundColor: pal.bg,
                              color: pal.text,
                              borderColor: pal.border,
                            }}
                          >
                            {ui.relicRarities[r.rarity]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#4A4F5A]">
                          {r.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </OrnateModalShell>
      </div>
    </div>
  );
}

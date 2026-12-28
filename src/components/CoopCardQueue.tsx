import { useI18n } from '../i18n';
import { COOP_SLOT_COLORS, type CoopQueueEntry } from '../shared/coopTypes';
import { assetUrl } from '../ui/assetUrl';

/**
 * Slay-the-Spire-2 style FIFO perspective card play queue.
 * Earliest / currently-triggering card is largest in front overlapping subsequent queued cards
 * which progressively shrink behind it so the queue never fills the screen.
 */
export function CoopCardQueue({
  entries,
  compact = false,
}: {
  entries: CoopQueueEntry[];
  compact?: boolean;
}) {
  const { ui } = useI18n();
  if (entries.length === 0) return null;

  // Show up to the 4 most recent/active cards in FIFO order (oldest = front)
  const visible = entries.slice(-4);
  const cardW = compact ? 92 : 134;
  const cardH = compact ? 126 : 182;
  const stepX = compact ? 54 : 84;
  const stepY = compact ? -3 : -5;
  const scales = [1.0, 0.85, 0.72, 0.6];
  const hiddenCount = Math.max(0, entries.length - visible.length);

  return (
    <div
      data-coop-queue="true"
      className="pointer-events-none flex flex-col items-center select-none"
    >
      <div
        className={`font-mono-ui mb-2 flex items-center gap-1.5 whitespace-nowrap border border-[#181A1F] bg-[#FFFDF8]/96 px-2.5 py-0.5 font-black text-[#181A1F] shadow-sm ${
          compact ? 'text-[8.5px]' : 'text-[10px]'
        }`}
      >
        <span className="inline-block h-1.5 w-1.5 shrink-0 bg-[#E04832]" />
        <span>{ui.coop.queueHeader(entries.length)}</span>
        {hiddenCount > 0 && <span className="text-[#64748B]">+{hiddenCount}</span>}
      </div>

      <div
        className="relative"
        style={{
          width: `${cardW + (Math.max(1, visible.length) - 1) * stepX}px`,
          height: `${cardH + 10}px`,
        }}
      >
        {visible.map((entry, idx) => {
          const sc = scales[idx] ?? 0.58;
          const slotColor = COOP_SLOT_COLORS[entry.slot % COOP_SLOT_COLORS.length];
          const isFirst = idx === 0;
          const artUrl = assetUrl(`/assets/cards/art/${entry.defId}.webp`);
          const textFg = slotColor === '#F0BE00' ? '#181A1F' : '#FFFDF8';

          return (
            <div
              key={entry.seq}
              style={{
                position: 'absolute',
                left: `${idx * stepX}px`,
                top: `${idx * stepY + 6}px`,
                width: `${cardW}px`,
                height: `${cardH}px`,
                zIndex: 50 - idx * 10,
                transform: `scale(${sc})`,
                transformOrigin: '0 50%',
                opacity: isFirst ? 1 : Math.max(0.76, 1 - idx * 0.08),
                border: isFirst ? '2.5px solid #F0BE00' : '2px solid #181A1F',
                outline: isFirst ? '1.5px solid #181A1F' : 'none',
                boxShadow: isFirst
                  ? '0 14px 26px rgba(24,26,31,0.34)'
                  : '0 8px 16px rgba(24,26,31,0.2)',
                clipPath: 'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 4px 100%, 0 calc(100% - 4px), 0 8px)',
              }}
              className="flex flex-col overflow-hidden bg-[#FFFDF8] transition-all duration-200"
            >
              {/* Slot owner ribbon */}
              <div
                className={`flex items-center justify-between ${compact ? 'px-1.5 py-0.5' : 'px-2 py-1'}`}
                style={{ backgroundColor: slotColor, color: textFg }}
              >
                <span className={`font-mono-ui truncate font-black ${compact ? 'text-[8px]' : 'text-[9.5px]'}`}>
                  P{entry.slot + 1}
                </span>
                <span
                  className={`font-mono-ui bg-[#181A1F]/88 px-1 font-black ${
                    compact ? 'text-[7px]' : 'text-[8.5px]'
                  }`}
                  style={{ color: isFirst ? '#F0BE00' : '#FFFDF8' }}
                >
                  {isFirst ? ui.coop.triggeringTag : `#${idx + 1}`}
                </span>
              </div>

              {/* Card cost + title */}
              <div className={`flex items-center gap-1 bg-[#1D2026] text-[#FFFDF8] ${compact ? 'px-1.5 py-0.5' : 'px-2 py-1'}`}>
                <span
                  className={`font-mono-ui inline-flex shrink-0 items-center justify-center bg-[#F0BE00] font-black text-[#181A1F] ${
                    compact ? 'h-3.5 w-3.5 text-[8.5px]' : 'h-[18px] w-[18px] text-[10.5px]'
                  }`}
                >
                  {entry.cost}
                </span>
                <span className={`truncate font-black ${compact ? 'text-[8.5px]' : 'text-[10.5px]'}`}>
                  {entry.cardName}
                  {entry.upgraded ? '+' : ''}
                </span>
              </div>

              {/* Card art */}
              <div
                className="w-full shrink-0 overflow-hidden bg-[#1D2026]"
                style={{ height: `${Math.round(cardH * 0.44)}px` }}
              >
                <img
                  src={artUrl}
                  alt={entry.cardName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = '1';
                      img.src = assetUrl('/assets/cards/whale_tail.webp');
                    }
                  }}
                />
              </div>

              {/* Concise text */}
              <div
                className={`flex-1 overflow-hidden font-bold leading-snug text-[#1E293B] ${
                  compact ? 'p-1 text-[7.5px]' : 'p-1.5 text-[9px]'
                }`}
              >
                {entry.summary}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

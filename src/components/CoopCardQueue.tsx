import { useI18n } from '../i18n';
import { COOP_SLOT_COLORS, type CoopQueueEntry } from '../shared/coopTypes';
import { CARD_BASE_H, CARD_BASE_W, CardView } from './CardView';

/**
 * Slay-the-Spire-2 style FIFO perspective card play queue using the REAL `CardView`
 * component so every queued card matches the Knowledge Base and Hand 1:1.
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
  const baseScale = compact ? 0.30 : 0.52;
  const cardW = Math.round(CARD_BASE_W * baseScale);
  const cardH = Math.round(CARD_BASE_H * baseScale);
  const stepX = compact ? 38 : 78;
  const stepY = compact ? 4 : 7;
  const scales = [1.0, 0.85, 0.72, 0.61];

  const lastIdx = visible.length - 1;
  const totalW = lastIdx * stepX + Math.round(cardW * (scales[lastIdx] ?? 0.61));
  const tagH = compact ? 15 : 20;

  return (
    <div
      data-coop-queue="true"
      className="pointer-events-none flex flex-col items-start select-none"
    >
      <div
        className="relative"
        style={{
          width: `${Math.max(cardW, totalW)}px`,
          height: `${cardH + tagH + 8}px`,
        }}
      >
        {visible.map((entry, idx) => {
          const sc = scales[idx] ?? 0.61;
          const slotColor = COOP_SLOT_COLORS[entry.slot % COOP_SLOT_COLORS.length];
          const isFirst = idx === 0;
          const textFg = slotColor === '#F0BE00' ? '#181A1F' : '#FFFDF8';

          return (
            <div
              key={entry.seq}
              style={{
                position: 'absolute',
                right: `${idx * stepX}px`,
                top: `${idx * stepY}px`,
                zIndex: 50 - idx * 10,
                transform: `scale(${sc})`,
                transformOrigin: '100% 0',
                opacity: isFirst ? 1 : Math.max(0.84, 1 - idx * 0.05),
              }}
              className="flex flex-col items-start transition-all duration-200"
            >
              {/* Angled slot ribbon tag matching proto_v6_ai_coop_battle */}
              <div
                className={`font-mono-ui mb-[2px] flex items-center gap-1 whitespace-nowrap font-black shadow-xs ${
                  compact ? 'px-1.5 py-[1px] text-[8px]' : 'px-2.5 py-0.5 text-[10px]'
                }`}
                style={{
                  backgroundColor: slotColor,
                  color: textFg,
                  clipPath: 'polygon(0 0, calc(100% - 7px) 0, 100% 100%, 0 100%)',
                }}
              >
                <span>P{entry.slot + 1}</span>
                <span className="opacity-95">
                  {isFirst ? ui.coop.triggeringTag : `#${idx + 1}`}
                </span>
              </div>

              {/* REAL CardView identical to Knowledge Base & Hand */}
              <div
                className="relative"
                style={{
                  filter: isFirst
                    ? 'drop-shadow(0 0 0 #F0BE00) drop-shadow(0 12px 24px rgba(24,26,31,0.34))'
                    : 'drop-shadow(0 8px 16px rgba(24,26,31,0.22))',
                }}
              >
                <CardView
                  instance={{
                    uid: `q_${entry.seq}`,
                    defId: entry.defId,
                    upgraded: entry.upgraded,
                  }}
                  scale={baseScale}
                  playable={false}
                  selected={isFirst}
                  showKeywords={false}
                  nativeTitle={false}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

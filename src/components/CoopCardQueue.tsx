import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useI18n } from '../i18n';
import { COOP_SLOT_COLORS, type CoopQueueEntry } from '../shared/coopTypes';
import { CARD_BASE_H, CARD_BASE_W, CardView } from './CardView';

const INITIAL_FRESH_MS = 3000;
const RESOLVE_ANIM_MS = 260;

/**
 * Slay-the-Spire-2 style temporary FIFO card staging queue using the REAL `CardView`.
 * Cards enter from the back (left), slide to the front (right), trigger/resolve once,
 * and then flash & vanish automatically so the queue clears itself.
 */
export function CoopCardQueue({
  entries,
  battleKey,
  compact = false,
  className = '',
  style,
}: {
  entries: CoopQueueEntry[];
  battleKey?: string | number;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { ui } = useI18n();
  const [queue, setQueue] = useState<CoopQueueEntry[]>(() => {
    const now = Date.now();
    return [...entries]
      .filter((e) => now - e.timestamp <= INITIAL_FRESH_MS)
      .sort((a, b) => a.seq - b.seq)
      .slice(-8);
  });
  const [resolvingSeq, setResolvingSeq] = useState<number | null>(null);
  const lastSeenSeqRef = useRef<number>(
    entries.reduce((max, e) => (e.seq > max ? e.seq : max), 0)
  );
  const queueLenRef = useRef<number>(queue.length);
  queueLenRef.current = queue.length;
  const prevBattleKeyRef = useRef<string | number | undefined>(battleKey);

  // Reset queue cleanly when entering a brand-new battle
  useEffect(() => {
    if (prevBattleKeyRef.current !== battleKey) {
      prevBattleKeyRef.current = battleKey;
      const now = Date.now();
      const fresh = [...entries]
        .filter((e) => now - e.timestamp <= INITIAL_FRESH_MS)
        .sort((a, b) => a.seq - b.seq)
        .slice(-8);
      lastSeenSeqRef.current = entries.reduce((max, e) => (e.seq > max ? e.seq : max), 0);
      setResolvingSeq(null);
      setQueue(fresh);
    }
  }, [battleKey, entries]);

  // Enqueue only newly arrived cards (seq > lastSeenSeqRef)
  useEffect(() => {
    const freshIncoming = entries
      .filter((e) => e.seq > lastSeenSeqRef.current)
      .sort((a, b) => a.seq - b.seq);
    if (freshIncoming.length === 0) return;
    lastSeenSeqRef.current = freshIncoming[freshIncoming.length - 1].seq;
    setQueue((prev) => {
      const existingSeqs = new Set(prev.map((e) => e.seq));
      const additions = freshIncoming.filter((e) => !existingSeqs.has(e.seq));
      if (additions.length === 0) return prev;
      return [...prev, ...additions].slice(-8);
    });
  }, [entries]);

  // Sequentially resolve & pop the front card (depends ONLY on frontSeq so incoming cards never reset it!)
  const frontSeq = queue[0]?.seq ?? null;
  useEffect(() => {
    if (frontSeq === null) return;
    const len = queueLenRef.current;
    const holdMs = len >= 4 ? 280 : len >= 2 ? 480 : 680;
    const tResolve = window.setTimeout(() => {
      setResolvingSeq(frontSeq);
    }, holdMs);
    const tPop = window.setTimeout(() => {
      setQueue((prev) => prev.filter((e) => e.seq !== frontSeq));
      setResolvingSeq((curr) => (curr === frontSeq ? null : curr));
    }, holdMs + RESOLVE_ANIM_MS);
    return () => {
      window.clearTimeout(tResolve);
      window.clearTimeout(tPop);
    };
  }, [frontSeq]);

  if (queue.length === 0) return null;

  // Show up to 4 active cards in FIFO order (index 0 = oldest front card currently resolving on far right)
  const visible = queue.slice(0, 4);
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
      data-coop-queue-count={queue.length}
      style={style}
      className={`pointer-events-none flex flex-col items-start select-none ${className}`}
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
          const isResolving = resolvingSeq === entry.seq;
          const textFg = slotColor === '#F0BE00' ? '#181A1F' : '#FFFDF8';

          return (
            <div
              key={entry.seq}
              data-coop-queue-card={entry.seq}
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
              <div
                className={`flex flex-col items-start ${
                  isResolving ? 'animate-coop-queue-resolve' : 'animate-coop-queue-in'
                }`}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}

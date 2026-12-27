import { createPortal } from 'react-dom';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { CardInstance } from '../engine/types';
import { resolveCard } from '../engine/data/cards';
import { useI18n } from '../i18n';
import { CardView } from './CardView';
import { RelicBadge } from './GameArtUI';

export interface RunChangeEvent {
  id: number;
  kind: 'card_gain' | 'card_remove' | 'relic_gain' | 'relic_remove';
  card?: CardInstance;
  relicId?: string;
}

export interface RunChangeBatch {
  id: number;
  items: RunChangeEvent[];
  durationMs: number;
  leaving?: boolean;
}

function resolveBatchHeader(items: RunChangeEvent[], isEn: boolean, isVirusRelic: (id?: string) => boolean) {
  const kinds = new Set(items.map((it) => it.kind));
  if (kinds.size === 1) {
    const only = items[0];
    if (only.kind === 'card_gain') {
      return {
        label: isEn ? (items.length > 1 ? `CARDS ADDED (+${items.length})` : 'CARD ADDED') : items.length > 1 ? `获得卡牌 ×${items.length}` : '获得卡牌',
        code: 'DECK +',
        bg: '#181A1F',
        accent: '#0D9488',
        text: '#F0BE00',
        tri: 'up' as const,
      };
    }
    if (only.kind === 'card_remove') {
      return {
        label: isEn ? (items.length > 1 ? `CARDS REMOVED (-${items.length})` : 'CARD REMOVED') : items.length > 1 ? `移除卡牌 ×${items.length}` : '移除卡牌',
        code: 'DECK −',
        bg: '#181A1F',
        accent: '#E04832',
        text: '#FCA5A5',
        tri: 'down' as const,
      };
    }
    if (only.kind === 'relic_gain') {
      const hasVirus = items.some((it) => isVirusRelic(it.relicId));
      const allVirus = items.every((it) => isVirusRelic(it.relicId));
      if (allVirus) {
        return {
          label: isEn ? 'VIRUS INFECTED' : '感染病毒插件',
          code: 'VIRUS !',
          bg: '#2A1228',
          accent: '#BE123C',
          text: '#FDA4AF',
          tri: 'down' as const,
        };
      }
      return {
        label: hasVirus
          ? isEn
            ? 'PLUGINS EQUIPPED'
            : '装配插件 / 病毒警示'
          : isEn
            ? items.length > 1
              ? `PLUGINS EQUIPPED (+${items.length})`
              : 'PLUGIN EQUIPPED'
            : items.length > 1
              ? `获得插件 ×${items.length}`
              : '获得插件',
        code: 'PLUGIN +',
        bg: '#181A1F',
        accent: hasVirus ? '#BE123C' : '#F0BE00',
        text: '#F0BE00',
        tri: 'up' as const,
      };
    }
    return {
      label: isEn ? (items.length > 1 ? `PLUGINS REMOVED (-${items.length})` : 'PLUGIN REMOVED') : items.length > 1 ? `移除插件 ×${items.length}` : '移除插件',
      code: 'PLUGIN −',
      bg: '#181A1F',
      accent: '#E04832',
      text: '#FCA5A5',
      tri: 'down' as const,
    };
  }
  return {
    label: isEn ? 'RUN UPDATE' : '战局变更',
    code: 'LOG',
    bg: '#181A1F',
    accent: '#F0BE00',
    text: '#F0BE00',
    tri: 'up' as const,
  };
}

export function RunChangeToastOverlay({
  batch,
  onDismiss,
}: {
  batch: RunChangeBatch;
  onDismiss: () => void;
}) {
  const { locale, ui, tCard, tRelic } = useI18n();
  const isEn = locale === 'en';
  if (typeof document === 'undefined' || batch.items.length === 0) return null;

  const isVirusRelic = (id?: string) => Boolean(id && tRelic(id).rarity === 'virus');
  const header = resolveBatchHeader(batch.items, isEn, isVirusRelic);
  const shown = batch.items.slice(0, 4);
  const overflow = Math.max(0, batch.items.length - shown.length);

  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 top-[56px] z-[130] flex justify-center px-3 sm:top-[68px]"
      aria-live="polite"
    >
      <div
        key={batch.id}
        data-run-change-toast="true"
        data-toast-kinds={Array.from(new Set(batch.items.map((it) => it.kind))).join(',')}
        onClick={onDismiss}
        style={{
          clipPath:
            'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
        }}
        className={`pointer-events-auto relative w-full max-w-[460px] cursor-pointer overflow-hidden border-[2px] border-[#181A1F] bg-[#FFFDF8] shadow-[0_18px_36px_rgba(24,26,31,0.34)] ${
          batch.leaving ? 'animate-run-toast-out' : 'animate-run-toast-in'
        }`}
      >
        {/* Header Bar */}
        <div
          className="flex items-center justify-between gap-2 px-3 py-1.5"
          style={{
            backgroundColor: header.bg,
            borderBottom: `2px solid ${header.accent}`,
          }}
        >
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-0 w-0 shrink-0"
              style={
                header.tri === 'up'
                  ? {
                      borderLeft: '4.5px solid transparent',
                      borderRight: '4.5px solid transparent',
                      borderBottom: `7px solid ${header.accent}`,
                    }
                  : {
                      borderLeft: '4.5px solid transparent',
                      borderRight: '4.5px solid transparent',
                      borderTop: `7px solid ${header.accent}`,
                    }
              }
            />
            <span
              className="text-[12.5px] font-black tracking-[0.06em]"
              style={{ color: header.text }}
            >
              {header.label}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-ui text-[9px] font-bold tracking-[0.14em] text-[#FFFDF8]/70">
              {header.code}
            </span>
            <span className="font-mono-ui text-[8.5px] font-bold text-[#FFFDF8]/50">
              {isEn ? 'TAP' : '轻点关闭'}
            </span>
          </div>
        </div>

        {/* Items Body */}
        <div className="flex flex-col gap-2 px-3 py-2.5">
          {shown.map((item) => {
            if (item.kind === 'card_gain' || item.kind === 'card_remove') {
              if (!item.card) return null;
              const isRemove = item.kind === 'card_remove';
              const resolved = tCard(resolveCard(item.card));
              return (
                <div
                  key={item.id}
                  data-toast-item={item.kind}
                  className="flex items-center gap-3 border-[1.4px] p-2"
                  style={{
                    borderColor: isRemove ? '#E04832' : '#0D9488',
                    backgroundColor: isRemove ? '#FEF2F2' : '#F0FDFA',
                  }}
                >
                  <div className="relative shrink-0">
                    <div className={isRemove ? 'opacity-70 grayscale-[45%]' : ''}>
                      <CardView
                        instance={item.card}
                        scale={0.34}
                        playable={false}
                        showKeywords={false}
                        nativeTitle={false}
                      />
                    </div>
                    {isRemove && (
                      <svg
                        viewBox="0 0 80 120"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        aria-hidden="true"
                      >
                        <line x1="10" y1="14" x2="70" y2="106" stroke="#E04832" strokeWidth="7" strokeLinecap="round" />
                        <line x1="70" y1="14" x2="10" y2="106" stroke="#E04832" strokeWidth="7" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center font-display text-[13px] font-black text-[#FFFDF8]"
                        style={{ backgroundColor: isRemove ? '#E04832' : '#0D9488' }}
                      >
                        {isRemove ? '−' : '+'}
                      </span>
                      <span className="truncate text-[14px] font-black text-[#181A1F]">
                        {resolved.name}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-[1.4] text-[#374151]">
                      {resolved.description}
                    </p>
                  </div>
                </div>
              );
            }

            if (!item.relicId) return null;
            const r = tRelic(item.relicId);
            const pal = RELIC_RARITY_COLOR[r.rarity];
            const isRemove = item.kind === 'relic_remove';
            const isVirus = r.rarity === 'virus';
            return (
              <div
                key={item.id}
                data-toast-item={item.kind}
                data-toast-relic={item.relicId}
                className="flex items-center gap-3 border-[1.4px] p-2"
                style={{
                  borderColor: isRemove ? '#E04832' : isVirus ? '#BE123C' : '#181A1F',
                  backgroundColor: isRemove ? '#FEF2F2' : isVirus ? '#2A1228' : '#FAF6EC',
                }}
              >
                <div className="relative shrink-0">
                  <RelicBadge
                    relicId={item.relicId}
                    size={44}
                    showTooltip={false}
                    exhausted={isRemove}
                  />
                  {isRemove && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center bg-[#E04832] text-[11px] font-black text-white"
                    >
                      −
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-[13.5px] font-black"
                      style={{ color: isVirus && !isRemove ? '#FFE4E6' : '#181A1F' }}
                    >
                      {r.name}
                    </span>
                    <span
                      className="border px-1.5 py-[0.5px] font-mono-ui text-[8.5px] font-black"
                      style={{ backgroundColor: pal.bg, color: pal.text, borderColor: pal.border }}
                    >
                      {ui.relicRarities[r.rarity]}
                    </span>
                  </div>
                  <p
                    className="mt-1 line-clamp-2 text-[11px] leading-[1.4]"
                    style={{ color: isVirus && !isRemove ? '#FECDD3' : '#4A4F5A' }}
                  >
                    {r.description}
                  </p>
                </div>
              </div>
            );
          })}
          {overflow > 0 && (
            <div className="text-right font-mono-ui text-[10px] font-black text-[#5B606B]">
              +{overflow} {isEn ? 'MORE' : '项变更'}
            </div>
          )}
        </div>

        {/* Animated Drain Progress Bar */}
        <div className="h-[3px] w-full bg-[#181A1F]/12">
          <div
            className="animate-run-toast-drain h-full origin-left"
            style={{
              backgroundColor: header.accent,
              animationDuration: `${batch.durationMs}ms`,
            }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}

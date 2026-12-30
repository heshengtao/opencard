import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { extractReferencedCards, resolveCard } from '../engine/data/cards';
import { extractCardKeywords } from '../engine/data/keywords';
import type { CardInstance } from '../engine/types';
import { useI18n } from '../i18n';
import { buildCardStatusBadges, CardView } from './CardView';

function escapeCss(value: string) {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(value) : value;
}

interface TooltipLayout {
  left: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  width: number;
  side: 'above' | 'below' | 'left' | 'right';
}

export function BattleCardTooltip({
  card,
  effectiveCost,
  thinkReady,
  isCompact,
  isShortDesktop,
  viewportW,
  viewportH,
}: {
  card: CardInstance;
  effectiveCost: number;
  thinkReady: boolean;
  isCompact: boolean;
  isShortDesktop: boolean;
  viewportW: number;
  viewportH: number;
}) {
  const { locale, ui, cardNameToId, tCard, tKeywords } = useI18n();
  const isEn = locale === 'en';
  const resolved = tCard(resolveCard(card));
  const cardStatuses = buildCardStatusBadges({
    resolved,
    displayCost: effectiveCost,
    thinkReady,
    isEn,
    uiCard: ui.card,
  });
  const keywords = extractCardKeywords(resolved, tKeywords(), isEn);
  const referencedCards = extractReferencedCards(resolved, cardNameToId);
  const hasContent =
    cardStatuses.length > 0 || keywords.length > 0 || referencedCards.length > 0;

  const tipRef = useRef<HTMLDivElement | null>(null);
  const [layout, setLayout] = useState<TooltipLayout | null>(null);

  useLayoutEffect(() => {
    if (!hasContent) {
      setLayout(null);
      return;
    }

    const measure = () => {
      const cardEl = document.querySelector(
        `[data-hand-card="${escapeCss(card.uid)}"]`
      ) as HTMLElement | null;
      if (!cardEl) {
        setLayout(null);
        return;
      }
      const cardRect = cardEl.getBoundingClientRect();
      const topBarEl = document.querySelector('[data-battle-topbar]') as HTMLElement | null;
      const topBarBottom =
        topBarEl?.getBoundingClientRect().bottom ?? (isCompact ? 52 : isShortDesktop ? 42 : 64);
      const measuredTipH = tipRef.current?.offsetHeight ?? 0;

      if (isCompact) {
        const topGap = cardStatuses.length > 0 ? 30 : 12;
        const availAbove = Math.max(0, cardRect.top - topBarBottom - topGap - 4);
        const availBelow = Math.max(0, viewportH - cardRect.bottom - 14);
        const tipW = Math.min(352, viewportW - 20);
        const left = Math.max(
          10,
          Math.min(viewportW - tipW - 10, cardRect.left + cardRect.width / 2 - tipW / 2)
        );
        if (availAbove >= 72 || availAbove >= availBelow) {
          setLayout({
            left,
            bottom: Math.max(8, viewportH - cardRect.top + topGap),
            maxHeight: Math.max(60, availAbove),
            width: tipW,
            side: 'above',
          });
        } else {
          setLayout({
            left,
            top: Math.min(viewportH - 68, cardRect.bottom + 10),
            maxHeight: Math.max(60, availBelow),
            width: tipW,
            side: 'below',
          });
        }
        return;
      }

      if (isShortDesktop) {
        const tipW = Math.min(252, Math.max(200, Math.floor(viewportW * 0.34)));
        const rightGap = cardStatuses.length > 3 ? 28 : 12;
        const leftGap = 12;
        const side: 'right' | 'left' =
          viewportW - cardRect.right >= tipW + rightGap + 8 ? 'right' : 'left';
        const left =
          side === 'right'
            ? cardRect.right + rightGap
            : Math.max(8, cardRect.left - tipW - leftGap);
        const maxHeight = Math.max(120, viewportH - topBarBottom - 14);
        const tipH = Math.min(measuredTipH || 180, maxHeight);
        const top = Math.max(topBarBottom + 6, Math.min(cardRect.top, viewportH - tipH - 8));
        setLayout({ left, top, maxHeight, width: tipW, side });
        return;
      }

      const tipW = 252;
      const rightGap = cardStatuses.length > 3 ? 34 : 14;
      const leftGap = 14;
      const side: 'right' | 'left' =
        viewportW - cardRect.right >= tipW + rightGap + 8 ? 'right' : 'left';
      const left =
        side === 'right'
          ? cardRect.right + rightGap
          : Math.max(12, cardRect.left - tipW - leftGap);
      const minTop = Math.max(68, topBarBottom + 8);
      const maxHeight = Math.max(200, viewportH - minTop - 14);
      const tipH = Math.min(measuredTipH || 240, maxHeight);
      const top = Math.max(minTop, Math.min(cardRect.top + 4, viewportH - tipH - 14));
      setLayout({ left, top, maxHeight, width: tipW, side });
    };

    measure();
    const raf1 = window.requestAnimationFrame(measure);
    const raf2 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(measure);
    });
    const timer = window.setTimeout(measure, 220);

    const cardEl = document.querySelector(
      `[data-hand-card="${escapeCss(card.uid)}"]`
    ) as HTMLElement | null;
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === 'transform' || e.propertyName === 'bottom') {
        measure();
      }
    };
    cardEl?.addEventListener('transitionend', onTransitionEnd);
    window.addEventListener('resize', measure);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
      cardEl?.removeEventListener('transitionend', onTransitionEnd);
      window.removeEventListener('resize', measure);
    };
  }, [
    card.uid,
    cardStatuses.length,
    keywords.length,
    referencedCards.length,
    hasContent,
    isCompact,
    isShortDesktop,
    viewportW,
    viewportH,
  ]);

  if (!hasContent || typeof document === 'undefined') return null;

  const isTight = isCompact || isShortDesktop;
  const mode = isCompact ? 'portrait' : isShortDesktop ? 'landscape' : 'desktop';
  const showFullDerivatives =
    !isTight && (layout?.maxHeight ?? 0) >= 340 && referencedCards.length > 0;

  return createPortal(
    <div
      ref={tipRef}
      data-battle-card-tooltip="true"
      data-battle-tooltip-mode={mode}
      className={`pointer-events-none fixed z-[150] flex flex-col overflow-hidden ${
        isTight ? 'gap-1.5' : 'gap-2.5'
      }`}
      style={{
        left: layout?.left ?? -9999,
        top: layout?.top,
        bottom: layout?.bottom,
        width: layout?.width ?? (isCompact ? Math.min(352, viewportW - 20) : 252),
        maxHeight: layout?.maxHeight,
        visibility: layout ? 'visible' : 'hidden',
      }}
    >
      {cardStatuses.length > 0 && (
        <div
          className={`flex w-full flex-col ${isTight ? 'gap-1.5' : 'gap-2'}`}
          style={{ filter: 'drop-shadow(0 10px 20px rgba(24,26,31,0.26))' }}
        >
          {cardStatuses.map((st, idx) => (
            <div key={st.id} className="relative overflow-visible">
              {idx === 0 && !isCompact && layout && (
                <span
                  className="absolute top-3 h-[2px] w-3 bg-[#181A1F]"
                  style={layout.side === 'right' ? { left: '-12px' } : { right: '-12px' }}
                />
              )}
              <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
                <div
                  className={`flex items-center justify-between gap-2 bg-[#181A1F] ${
                    isTight ? 'px-2.5 py-1' : 'px-3.5 py-1.5'
                  }`}
                >
                  <span
                    className={`flex items-center gap-1.5 font-black tracking-[0.05em] text-[#FFFDF8] ${
                      isTight ? 'text-[11px]' : 'text-[12.5px]'
                    }`}
                  >
                    <span
                      className="inline-block h-3 w-[3.5px] shrink-0"
                      style={{ backgroundColor: st.accent }}
                    />
                    {st.title}
                  </span>
                  <span className="shrink-0 bg-[#FAF6EC] px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black tracking-[0.08em] text-[#181A1F]">
                    {ui.card.statusTag}
                  </span>
                </div>
                <p
                  className={`m-0 bg-[#FFFDF8] font-medium text-[#181A1F] ${
                    isTight
                      ? 'px-2.5 py-1 text-[10.5px] leading-[1.36]'
                      : 'px-3.5 py-2 text-[11.5px] leading-[1.48]'
                  }`}
                >
                  {st.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {keywords.length > 0 && (
        <div
          className={`flex w-full flex-col ${isTight ? 'gap-1.5' : 'gap-2'}`}
          style={{ filter: 'drop-shadow(0 10px 20px rgba(24,26,31,0.24))' }}
        >
          {keywords.map((kw, idx) => (
            <div key={kw.id} className="relative overflow-visible">
              {idx === 0 && cardStatuses.length === 0 && !isCompact && layout && (
                <span
                  className="absolute top-3 h-[2px] w-3 bg-[#181A1F]"
                  style={layout.side === 'right' ? { left: '-12px' } : { right: '-12px' }}
                />
              )}
              <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
                <div
                  className={`flex items-center justify-between gap-2 bg-[#181A1F] ${
                    isTight ? 'px-2.5 py-1' : 'px-3.5 py-1.5'
                  }`}
                >
                  <span
                    className={`flex items-center gap-1.5 font-bold tracking-[0.06em] text-[#FFFDF8] ${
                      isTight ? 'text-[11px]' : 'text-[12.5px]'
                    }`}
                  >
                    <span className="inline-block h-2 w-2 shrink-0 bg-[#F0BE00]" />
                    {kw.term}
                  </span>
                  <span className="shrink-0 font-mono-ui text-[8.5px] font-semibold tracking-[0.14em] text-[#FFFDF8]/65">
                    {kw.en}
                  </span>
                </div>
                <p
                  className={`m-0 bg-[#FFFDF8] font-medium text-[#181A1F] ${
                    isTight
                      ? 'px-2.5 py-1 text-[10.5px] leading-[1.36]'
                      : 'px-3.5 py-2 text-[11.5px] leading-[1.48]'
                  }`}
                >
                  {kw.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {referencedCards.length > 0 && (
        <div
          className={`flex flex-col border-[1.6px] border-[#181A1F] bg-[#FAF6EC]/96 ${
            isTight ? 'gap-1 p-2' : 'items-center gap-2 p-2.5'
          }`}
          style={{ filter: 'drop-shadow(0 10px 20px rgba(24,26,31,0.24))' }}
        >
          <div className="flex w-full items-center justify-between border-b border-[#181A1F]/16 pb-1">
            <span
              className={`flex items-center gap-1.5 font-black tracking-[0.08em] text-[#181A1F] ${
                isTight ? 'text-[10px]' : 'text-[11px]'
              }`}
            >
              <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
              {ui.card.derivativeTitle}
            </span>
            <span className="font-mono-ui text-[8.5px] font-bold tracking-[0.12em] text-[#5B606B]">
              DERIVATIVE
            </span>
          </div>
          {showFullDerivatives ? (
            <div className="flex flex-col items-center gap-2">
              {referencedCards.slice(0, 2).map((refDef) => (
                <CardView
                  key={refDef.id}
                  defId={refDef.id}
                  scale={0.58}
                  playable={false}
                  showKeywords={false}
                  nativeTitle={false}
                />
              ))}
            </div>
          ) : (
            <div className="flex w-full flex-col gap-1">
              {referencedCards.slice(0, 2).map((refDef) => {
                const refResolved = tCard(
                  resolveCard({ uid: `ref_${refDef.id}`, defId: refDef.id, upgraded: false })
                );
                return (
                  <div
                    key={refDef.id}
                    className="flex items-start gap-2 border border-[#181A1F]/22 bg-[#FFFDF8] px-2 py-1"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center bg-[#181A1F] font-display text-[10px] font-bold text-[#F0BE00]">
                      {refResolved.cost}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[10.5px] font-black text-[#181A1F]">
                        {refResolved.name}
                      </div>
                      <p className="m-0 line-clamp-2 text-[9.5px] leading-[1.3] text-[#3F4450]">
                        {refResolved.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>,
    document.body
  );
}

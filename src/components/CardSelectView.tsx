import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { getCardDef } from '../engine/data/cards';
import type { CardInstance, CardKind } from '../engine/types';
import { useI18n } from '../i18n';
import {
  canConfirmSelection,
  normalizeSelectionBounds,
  pruneSelectionToAvailable,
  toggleSelectionId,
} from '../ui/cardSelection';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CARD_BASE_H, CARD_BASE_W, CardView } from './CardView';
import { SettingsButton } from './SettingsButton';

export interface CardSelectItem {
  /** Selection key (deck card uid, or a stable per-candidate option id for draft offers). */
  id: string;
  /** Card instance used for rendering with the game's native CardView. */
  card: CardInstance;
}

export interface CardSelectViewProps {
  variant: 'page' | 'overlay';
  title: string;
  enTag?: string;
  subtitle: string;
  items: CardSelectItem[];
  min?: number;
  max: number;
  cancelLabel?: string;
  clearLabel?: string;
  confirmLabel?: string;
  footerNote?: string;
  showFilterBar?: boolean;
  getEffectiveCost?: (card: CardInstance) => number;
  /** Changing this token resets selection and filters (e.g. a new pending battle choice). */
  resetToken?: unknown;
  onConfirm: (selectedIds: string[]) => void;
  onCancel: () => void;
}

function FocusCornerTriangles({ active, size = 15 }: { active: boolean; size?: number }) {
  if (!active) return null;
  const s = `${size}px`;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-2 z-20">
      <span className="absolute left-0 top-0 bg-[#F0BE00]" style={{ width: s, height: s, clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} />
      <span className="absolute right-0 top-0 bg-[#F0BE00]" style={{ width: s, height: s, clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />
      <span className="absolute bottom-0 left-0 bg-[#F0BE00]" style={{ width: s, height: s, clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }} />
      <span className="absolute bottom-0 right-0 bg-[#F0BE00]" style={{ width: s, height: s, clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }} />
    </span>
  );
}

function FlatRewardButton({
  fill,
  textColor,
  onClick,
  disabled = false,
  icon,
  children,
  className = '',
  contentClassName,
  dataAttr,
}: {
  fill: string;
  textColor: string;
  onClick?: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  dataAttr?: Record<string, string>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...dataAttr}
      className={`touch-safe-button inline-flex min-w-0 cursor-pointer items-center justify-center transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0 ${className}`}
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill={disabled ? '#D6D3C9' : fill}
        stroke={disabled ? '#8B8E94' : '#181A1F'}
        strokeWidth={1.8}
        className="h-full w-full"
      >
        <span
          className={
            contentClassName ??
            'flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-5 text-[12.5px] font-black tracking-[0.06em]'
          }
          style={{ color: disabled ? '#6B7280' : textColor }}
        >
          {icon}
          <span className="truncate">{children}</span>
        </span>
      </ArkFrame>
    </button>
  );
}

const FILTER_IDS: Array<'all' | CardKind> = ['all', 'attack', 'skill', 'power', 'status', 'gift'];

export function CardSelectView({
  variant,
  title,
  enTag,
  subtitle,
  items,
  min,
  max,
  cancelLabel,
  clearLabel,
  confirmLabel,
  footerNote,
  showFilterBar,
  getEffectiveCost,
  resetToken,
  onConfirm,
  onCancel,
}: CardSelectViewProps) {
  const { locale, ui } = useI18n();
  const { isCompact, height: viewportHeight } = useViewportSize();
  const isPage = variant === 'page';
  const showFilters = showFilterBar ?? isPage;
  const bounds = useMemo(() => normalizeSelectionBounds({ min, max }), [min, max]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [kindFilter, setKindFilter] = useState<'all' | CardKind>('all');
  const [regionSize, setRegionSize] = useState({ w: 900, h: 420 });
  const regionRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedIds([]);
    setKindFilter('all');
  }, [resetToken]);

  // Escape acts as Cancel unless the global Settings modal is currently open on top.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[data-modal="settings"]')) return;
      e.preventDefault();
      onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  useLayoutEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    const measure = () => {
      const cs = window.getComputedStyle(el);
      const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const w = Math.max(120, el.clientWidth - padX || el.clientWidth || 360);
      // Overlay panel height is content-driven (max-height only): deriving available card
      // height from viewport minus measured header/footer avoids a flex-1 height collapse loop.
      const panelBudgetH = Math.min(viewportHeight * (isCompact ? 0.86 : 0.76), viewportHeight - 32);
      const chromeH = (headerRef.current?.offsetHeight ?? 0) + (footerRef.current?.offsetHeight ?? 0) + 5;
      const overlayAvailH = Math.max(120, panelBudgetH - chromeH - 58);
      setRegionSize({
        w,
        h: isPage ? Math.max(120, el.clientHeight - padY || el.clientHeight || 360) : overlayAvailH,
      });
    };
    measure();
    const hdr = headerRef.current;
    const ftr = footerRef.current;
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (hdr) ro.observe(hdr);
    if (ftr) ro.observe(ftr);
    return () => ro.disconnect();
  }, [isPage, isCompact, viewportHeight, locale]);

  const allIds = useMemo(() => items.map((it) => it.id), [items]);
  const effectiveSelected = useMemo(
    () => pruneSelectionToAvailable(selectedIds, allIds, bounds),
    [selectedIds, allIds, bounds]
  );

  const presentKinds = useMemo(() => {
    const set = new Set<CardKind>(items.map((it) => getCardDef(it.card.defId).kind));
    return FILTER_IDS.filter((fid) => fid === 'all' || set.has(fid));
  }, [items]);

  const displayItems =
    kindFilter === 'all' ? items : items.filter((it) => getCardDef(it.card.defId).kind === kindFilter);

  // Column & card scale geometry. Page scrolls vertically for large decks; overlay constrains
  // both width and height so the whole hand choice fits inside the floating panel over battle.
  const isHeroOffer = isPage && items.length > 0 && items.length <= 4;
  const cols = isPage
    ? isHeroOffer && regionSize.w >= 480
      ? Math.max(1, items.length)
      : regionSize.w < 480
        ? 3
        : 4
    : isCompact
      ? 3
      : Math.min(Math.max(1, displayItems.length), 6);

  const gap = isPage ? (regionSize.w < 480 ? 10 : 18) : isCompact ? 10 : 20;
  const rows = Math.max(1, Math.ceil(Math.max(1, displayItems.length) / cols));
  const maxScale = isHeroOffer && cols >= items.length ? 0.96 : 0.84;
  const scaleFromW = (regionSize.w - 4 - gap * (cols - 1)) / (cols * CARD_BASE_W);
  const scaleFromH = isPage
    ? maxScale
    : (regionSize.h - gap * (rows - 1)) / (rows * CARD_BASE_H);
  const scale = Math.max(0.24, Math.min(maxScale, scaleFromW, scaleFromH));
  const cardW = Math.round(CARD_BASE_W * scale);
  const cardH = Math.round(CARD_BASE_H * scale);
  const gridMaxW = Math.min(regionSize.w, cols * cardW + (cols - 1) * gap + 16);

  const handleToggle = (id: string) => {
    setSelectedIds(toggleSelectionId(effectiveSelected, id, bounds));
  };

  const canConfirm = canConfirmSelection(effectiveSelected.length, bounds);

  const backgroundDecor = (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div
        className="absolute left-0 top-0 h-[90px] w-[90px] bg-[#64748B]/78 lg:h-[150px] lg:w-[150px]"
        style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
      <div
        className="absolute bottom-0 right-0 h-[110px] w-[110px] bg-[#F0BE00] lg:h-[180px] lg:w-[180px]"
        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
    </div>
  );

  const headerInner = (
    <div className="flex w-full items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 18 22" width={isCompact ? 12 : 16} height={isCompact ? 15 : 20} className="shrink-0">
            <polygon points="1,1 17,11 1,21" fill="#F0BE00" />
          </svg>
          <h2 title={title} className={`truncate font-black tracking-[0.05em] text-[#181A1F] ${isCompact ? 'text-[16px]' : 'text-[22px]'}`}>
            {title}
          </h2>
          {enTag && !isCompact && (
            <span className="shrink-0 font-mono-ui text-[12px] font-bold tracking-[0.14em] text-[#5B606B]">
              {enTag.startsWith('//') ? enTag : `// ${enTag}`}
            </span>
          )}
        </div>
        <p className={`mt-0.5 truncate pl-5 text-[#5B606B] ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}>
          {subtitle}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ArkFrame
          chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
          fill="#F0BE00"
          stroke="#181A1F"
          strokeWidth={1.8}
          className="h-[32px] shrink-0 sm:h-[38px]"
        >
          <span
            data-card-select-counter="true"
            className={`flex h-full items-center whitespace-nowrap font-display font-black text-[#181A1F] ${isCompact ? 'px-2.5 text-[11px]' : 'px-3.5 text-[13px]'}`}
          >
            {ui.cardSelect.counter(effectiveSelected.length, bounds.max)}
          </span>
        </ArkFrame>
        {isPage && (
          <SettingsButton
            className={isCompact ? 'h-[32px] w-[32px]' : 'h-[38px] w-[38px]'}
            iconSize={16}
          />
        )}
      </div>
    </div>
  );

  const filterBar = showFilters && items.length > 0 && (
    <div className="relative z-10 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#181A1F]/12 bg-[#FAF6EC]/90 px-3 py-2 no-scrollbar sm:px-8">
      {presentKinds.map((fid) => {
        const count =
          fid === 'all'
            ? items.length
            : items.filter((it) => getCardDef(it.card.defId).kind === fid).length;
        if (fid !== 'all' && count === 0) return null;
        const active = kindFilter === fid;
        const label = fid === 'all' ? ui.common.all : ui.kinds[fid];
        return (
          <button
            type="button"
            key={fid}
            data-card-select-filter={fid}
            onClick={() => setKindFilter(fid)}
            className={`touch-safe-button ark-chamfer-sm shrink-0 cursor-pointer border-[1.4px] px-2.5 py-1 text-[11px] font-bold transition-colors ${
              active
                ? 'border-[#181A1F] bg-[#181A1F] text-[#FFFDF8]'
                : 'border-[#181A1F]/25 bg-[#F5EFE0] text-[#181A1F] hover:border-[#181A1F]'
            }`}
          >
            {label} ({count})
          </button>
        );
      })}
    </div>
  );

  const cardGrid = (
    <div
      ref={regionRef}
      data-scroll-region="card-select"
      className={`game-scroll relative z-10 ${isPage ? 'min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-8 sm:py-6' : 'flex-none overflow-hidden px-3 py-4 sm:px-6'}`}
    >
      {displayItems.length === 0 ? (
        <div className="flex min-h-[160px] items-center justify-center text-sm font-bold text-[#5B606B]">
          {ui.deckModal.emptyPile}
        </div>
      ) : (
        <div className={`flex w-full flex-col ${isPage ? 'min-h-full' : ''}`}>
          <div className="m-auto w-full" style={{ maxWidth: `${gridMaxW}px` }}>
            {/* Exact per-row track width (+6px anti-rounding slack, < 1 extra card) keeps full rows
                at exactly `cols` items while flex-wrap centers a partial last row. */}
            <div
              className="flex flex-wrap items-start justify-center"
              style={{
                width: `${cols * cardW + (cols - 1) * gap + 6}px`,
                margin: '0 auto',
                columnGap: `${gap}px`,
                rowGap: `${gap + 10}px`,
              }}
            >
              {displayItems.map((item) => {
                const isSelected = effectiveSelected.includes(item.id);
                return (
                  <button
                    type="button"
                    key={item.id}
                    data-card-select-item={item.id}
                    data-card-def-id={item.card.defId}
                    data-selected={isSelected ? 'true' : 'false'}
                    aria-pressed={isSelected}
                    onClick={() => handleToggle(item.id)}
                    className="touch-safe-button relative flex shrink-0 cursor-pointer justify-center touch-manipulation focus:outline-none"
                    style={{ width: cardW, height: cardH }}
                  >
                    <div
                      className="relative transition-transform duration-150"
                      style={{
                        width: cardW,
                        height: cardH,
                        transform: isSelected ? 'translateY(-8px)' : 'translateY(0px)',
                      }}
                    >
                      <FocusCornerTriangles active={isSelected} size={15} />
                      <CardView
                        instance={item.card}
                        scale={scale}
                        effectiveCost={getEffectiveCost ? getEffectiveCost(item.card) : undefined}
                        playable
                        selected={isSelected}
                        showKeywords={false}
                        nativeTitle={false}
                      />
                      {isSelected && (
                        <span
                          data-card-select-check="true"
                          className="pointer-events-none absolute -right-2 -top-2 z-30 flex h-6 w-6 items-center justify-center border-2 border-[#181A1F] bg-[#1D2026] shadow-md"
                        >
                          <Check size={14} strokeWidth={3} className="text-[#F0BE00]" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const actionButtons = (
    <div className={`flex items-center justify-center ${isPage ? 'gap-2 sm:gap-5' : 'gap-2 sm:gap-4'}`}>
      <FlatRewardButton
        fill="#5C6D82"
        textColor="#FFFDF8"
        onClick={onCancel}
        className={`${isCompact ? 'h-[40px] flex-1' : 'h-[46px] min-w-[180px]'}`}
        contentClassName="flex h-full w-full items-center justify-center whitespace-nowrap px-2 text-[12px] font-black sm:px-5 sm:text-[12.5px]"
        dataAttr={{ 'data-card-select-cancel': 'true' }}
      >
        {cancelLabel ?? ui.cardSelect.cancel}
      </FlatRewardButton>

      {bounds.max > 1 && (
        <FlatRewardButton
          fill="#E5DFD0"
          textColor="#181A1F"
          disabled={effectiveSelected.length === 0}
          onClick={() => setSelectedIds([])}
          className={isCompact ? 'h-[40px] w-[58px] shrink-0' : 'h-[46px] min-w-[120px]'}
          contentClassName="flex h-full w-full items-center justify-center whitespace-nowrap px-2 text-[11.5px] font-black sm:text-[12px]"
          dataAttr={{ 'data-card-select-clear': 'true' }}
        >
          {clearLabel ?? ui.cardSelect.clear}
        </FlatRewardButton>
      )}

      <FlatRewardButton
        fill="#0D9488"
        textColor="#FFFDF8"
        icon={<Check size={15} className="shrink-0" />}
        disabled={!canConfirm}
        onClick={() => {
          if (canConfirm) onConfirm(effectiveSelected);
        }}
        className={isCompact ? 'h-[40px] flex-[1.45]' : 'h-[46px] min-w-[200px]'}
        contentClassName="flex h-full w-full items-center justify-center gap-1.5 whitespace-nowrap px-2 text-[12px] font-black sm:px-5 sm:text-[12.5px]"
        dataAttr={{ 'data-card-select-confirm': 'true' }}
      >
        {confirmLabel ?? ui.cardSelect.confirm}
      </FlatRewardButton>
    </div>
  );

  if (isPage) {
    return (
      <div
        data-screen="card-select"
        data-variant="page"
        className="animate-fade-in-up relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F] select-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(24,26,31,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.045) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        {backgroundDecor}
        <header
          className={`relative z-10 flex w-full shrink-0 items-center border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC]/95 ${
            isCompact ? 'min-h-[58px] px-3 py-1.5' : 'h-[72px] px-8'
          }`}
        >
          {headerInner}
        </header>
        {filterBar}
        {cardGrid}
        <footer className="relative z-10 w-full shrink-0 border-t border-[#181A1F]/15 bg-[#FAF6EC]/95 px-3 py-2.5 sm:px-8 sm:py-3">
          {actionButtons}
          <p className="mt-1.5 text-center text-[10px] font-medium text-[#5B606B] sm:text-[11px]">
            {ui.cardSelect.pageFooterHint}
          </p>
        </footer>
      </div>
    );
  }

  return (
    <div
      data-screen="card-select"
      data-variant="overlay"
      className="fixed inset-0 z-[72] flex items-center justify-center overflow-hidden bg-[#181A1F]/42 p-3 backdrop-blur-[1px] sm:p-5"
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        data-panel="card-select-overlay"
        className="pointer-events-auto flex w-full max-w-[1180px] flex-col overflow-hidden border-2 border-[#181A1F] shadow-[0_24px_60px_rgba(0,0,0,0.42)]"
        style={{
          backgroundColor: 'rgba(250,246,236,0.92)',
          maxHeight: isCompact ? '86dvh' : '76dvh',
        }}
      >
        <div className="flex h-[5px] w-full shrink-0">
          <div className="w-28 bg-[#F0BE00]" />
          <div className="flex-1 bg-[#181A1F]" />
        </div>
        <div ref={headerRef} className={`w-full shrink-0 border-b border-[#181A1F]/15 ${isCompact ? 'px-3 py-2' : 'px-6 py-3'}`}>
          {headerInner}
        </div>
        {cardGrid}
        <div ref={footerRef} className={`w-full shrink-0 border-t border-[#181A1F]/15 bg-[#FFFDF8]/80 ${isCompact ? 'px-3 py-2.5' : 'px-6 py-3.5'}`}>
          {actionButtons}
          {footerNote && (
            <p className="mt-1.5 text-center text-[10px] font-medium text-[#5B606B] sm:text-[11px]">
              {footerNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

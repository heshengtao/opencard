import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { getEffectiveCardAffixes } from '../engine/data/affixes';
import { getCardDef } from '../engine/data/cards';
import type { CardInstance, CardKind } from '../engine/types';
import { useI18n } from '../i18n';
import {
  canConfirmSelection,
  computeBalancedCardLayout,
  normalizeSelectionBounds,
  pruneSelectionToAvailable,
  splitIntoBalancedRows,
  toggleSelectionId,
} from '../ui/cardSelection';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import {
  canPreviewCardUpgrade,
  CARD_BASE_W,
  CARD_STICKER_RIGHT_BLEED_SIDE,
  CARD_STICKER_RIGHT_BLEED_TOP,
  CardView,
  RefinePreviewToggle,
  resolveCardForRefinePreview,
} from './CardView';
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
  const { ui } = useI18n();
  const { isCompact, height: viewportHeight } = useViewportSize();
  const isPage = variant === 'page';
  const isShortLandscape = !isCompact && viewportHeight < 520;
  const showFilters = showFilterBar ?? isPage;
  const bounds = useMemo(() => normalizeSelectionBounds({ min, max }), [min, max]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [kindFilter, setKindFilter] = useState<'all' | CardKind>('all');
  const [globalRefinePreview, setGlobalRefinePreview] = useState(false);
  const [cardRefineOverrides, setCardRefineOverrides] = useState<Record<string, boolean>>({});
  const [regionSize, setRegionSize] = useState({ w: 960, h: 460 });
  const regionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedIds([]);
    setKindFilter('all');
    setGlobalRefinePreview(false);
    setCardRefineOverrides({});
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
      setRegionSize({
        w: Math.max(120, el.clientWidth - padX || el.clientWidth || 360),
        h: Math.max(120, el.clientHeight - padY || el.clientHeight || 360),
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isPage, isCompact, viewportHeight]);

  const allIds = useMemo(() => items.map((it) => it.id), [items]);
  const effectiveSelected = useMemo(
    () => pruneSelectionToAvailable(selectedIds, allIds, bounds),
    [selectedIds, allIds, bounds]
  );

  const presentKinds = useMemo(() => {
    const set = new Set<CardKind>(items.map((it) => getCardDef(it.card.defId).kind));
    return FILTER_IDS.filter((fid) => fid === 'all' || set.has(fid));
  }, [items]);

  const hasAnyUpgradable = useMemo(
    () => items.some((it) => canPreviewCardUpgrade(it.card)),
    [items]
  );

  const displayItems =
    kindFilter === 'all' ? items : items.filter((it) => getCardDef(it.card.defId).kind === kindFilter);

  const toggleGlobalRefine = () => {
    setGlobalRefinePreview((prev) => !prev);
    setCardRefineOverrides({});
  };

  // Balanced explicit card rows: zero accidental CSS wrapping, clean 2x2 / 3+2 / 3+3 / 3+2+2 / 3+3+2
  // on portrait phones and wide single/balanced rows on desktop and mobile landscape.
  const hasSideStickers = displayItems.some((it) => getEffectiveCardAffixes(it.card).length > 3);
  const hasAnyStickers =
    hasSideStickers || displayItems.some((it) => getEffectiveCardAffixes(it.card).length > 0);
  const slotBleedW = hasSideStickers
    ? CARD_STICKER_RIGHT_BLEED_SIDE
    : hasAnyStickers
      ? CARD_STICKER_RIGHT_BLEED_TOP
      : 0;
  const isHeroOffer = isPage && items.length > 0 && items.length <= 4;
  const rawAvailW = Math.min(regionSize.w, isPage ? 1560 : 1640);
  const layout = computeBalancedCardLayout({
    count: displayItems.length,
    availableWidth: slotBleedW > 0 ? Math.max(120, (rawAvailW * CARD_BASE_W) / (CARD_BASE_W + slotBleedW)) : rawAvailW,
    availableHeight: isPage ? Infinity : regionSize.h,
    isPortrait: isCompact,
    isShortLandscape,
    maxColsPortrait: 3,
    maxColsWide: isPage ? 5 : 6,
    extraRowHeight: (hasAnyStickers ? 24 : 0) + (isPage && hasAnyUpgradable ? 30 : 0),
    minScale: 0.24,
    maxScale: isPage
      ? isHeroOffer
        ? 0.96
        : 0.84
      : isCompact
        ? displayItems.length === 4
          ? 0.64
          : 0.56
        : 0.94,
    colGap: isCompact ? 10 : isShortLandscape ? 14 : 22,
    rowGap: isCompact ? 16 : isShortLandscape ? 12 : 22,
  });
  const cardRows = splitIntoBalancedRows(displayItems, layout.rowCounts);
  const { cardW, scale } = layout;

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
          <svg viewBox="0 0 18 22" width={isCompact || isShortLandscape ? 12 : 16} height={isCompact || isShortLandscape ? 15 : 20} className="shrink-0">
            <polygon points="1,1 17,11 1,21" fill="#F0BE00" />
          </svg>
          <h2
            title={title}
            className={`truncate font-black tracking-[0.05em] ${isPage ? 'text-[#181A1F]' : 'text-[#FFFDF8] drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]'} ${
              isCompact || isShortLandscape ? 'text-[15.5px]' : 'text-[22px]'
            }`}
          >
            {title}
          </h2>
          {enTag && !isCompact && !isShortLandscape && (
            <span className={`shrink-0 font-mono-ui text-[12px] font-bold tracking-[0.14em] ${isPage ? 'text-[#5B606B]' : 'text-[#E2E8F0]/75'}`}>
              {enTag.startsWith('//') ? enTag : `// ${enTag}`}
            </span>
          )}
        </div>
        <p
          className={`mt-0.5 pl-5 ${
            isPage
              ? 'truncate text-[#5B606B]'
              : 'leading-[1.3] text-[#E2E8F0]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]'
          } ${isCompact || isShortLandscape ? 'text-[10px]' : 'text-[12px]'}`}
        >
          {subtitle}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {!showFilters && hasAnyUpgradable && (
          <RefinePreviewToggle
            dark={!isPage}
            compact
            checked={globalRefinePreview}
            onToggle={toggleGlobalRefine}
            dataAttr={{ 'data-card-select-refine-all': 'true' }}
          />
        )}
        <ArkFrame
          chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
          fill="#F0BE00"
          stroke="#181A1F"
          strokeWidth={1.8}
          className={`${isShortLandscape ? 'h-[30px]' : 'h-[32px] sm:h-[38px]'} shrink-0`}
        >
          <span
            data-card-select-counter="true"
            className={`flex h-full items-center whitespace-nowrap font-display font-black text-[#181A1F] ${
              isCompact || isShortLandscape ? 'px-2.5 text-[11px]' : 'px-3.5 text-[13px]'
            }`}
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
      {hasAnyUpgradable && (
        <RefinePreviewToggle
          compact={isCompact}
          checked={globalRefinePreview}
          onToggle={toggleGlobalRefine}
          dataAttr={{ 'data-card-select-refine-all': 'true' }}
          className="ml-auto"
        />
      )}
    </div>
  );

  const cardGrid = (
    <div
      ref={regionRef}
      data-scroll-region="card-select"
      className={`game-scroll relative z-10 min-h-0 flex-1 overflow-y-auto ${
        isPage
          ? 'flex flex-col px-3 py-5 sm:px-8 sm:py-6'
          : isShortLandscape
            ? 'flex flex-col px-3 pb-2 pt-3'
            : 'flex flex-col px-3 py-3 sm:px-8 sm:py-4'
      }`}
    >
      {displayItems.length === 0 ? (
        <div
          className={`m-auto flex min-h-[160px] items-center justify-center text-sm font-bold ${
            isPage ? 'text-[#5B606B]' : 'text-[#E2E8F0]'
          }`}
        >
          {ui.deckModal.emptyPile}
        </div>
      ) : (
        <div
          className="m-auto flex w-full flex-col items-center px-4 pb-3 pt-4"
          style={{ gap: `${layout.rowGap}px` }}
        >
          {cardRows.map((rowItems, rowIdx) => (
            <div
              key={rowIdx}
              data-card-select-row
              className="flex flex-nowrap items-end justify-center"
              style={{ gap: `${layout.colGap}px` }}
            >
              {rowItems.map((item) => {
                const isSelected = effectiveSelected.includes(item.id);
                const canUpgrade = canPreviewCardUpgrade(item.card);
                const isPreviewUpgraded = canUpgrade
                  ? (cardRefineOverrides[item.id] ??
                    (globalRefinePreview ? true : Boolean(item.card.upgraded)))
                  : Boolean(item.card.upgraded);
                const displayCard = canUpgrade
                  ? resolveCardForRefinePreview(item.card, isPreviewUpgraded)
                  : item.card;
                const effectiveCostVal =
                  getEffectiveCost && isPreviewUpgraded === Boolean(item.card.upgraded)
                    ? getEffectiveCost(item.card)
                    : undefined;
                return (
                  <div
                    key={item.id}
                    className="flex shrink-0 flex-col items-center gap-1.5"
                    style={{ minWidth: cardW }}
                  >
                    <button
                      type="button"
                      data-card-select-item={item.id}
                      data-card-def-id={item.card.defId}
                      data-selected={isSelected ? 'true' : 'false'}
                      aria-pressed={isSelected}
                      onClick={() => handleToggle(item.id)}
                      className="touch-safe-button relative flex shrink-0 cursor-pointer items-end justify-center touch-manipulation focus:outline-none"
                    >
                      <div
                        className="relative transition-transform duration-150"
                        style={{
                          transform: isSelected ? 'translateY(-8px)' : 'translateY(0px)',
                        }}
                      >
                        <FocusCornerTriangles active={isSelected} size={isShortLandscape ? 11 : 15} />
                        <CardView
                          instance={displayCard}
                          scale={scale}
                          effectiveCost={effectiveCostVal}
                          playable
                          selected={isSelected}
                          showKeywords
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
                    {isPage && canUpgrade && (
                      <RefinePreviewToggle
                        compact
                        label={ui.card.refinePreviewShort}
                        checked={isPreviewUpgraded}
                        onToggle={() =>
                          setCardRefineOverrides((prev) => ({
                            ...prev,
                            [item.id]: !isPreviewUpgraded,
                          }))
                        }
                        dataAttr={{ 'data-card-refine-toggle': item.id }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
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
        className={`${
          isCompact
            ? 'h-[40px] flex-1'
            : isShortLandscape
              ? 'h-[36px] min-w-[140px]'
              : 'h-[46px] min-w-[180px]'
        }`}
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
          className={
            isCompact
              ? 'h-[40px] w-[58px] shrink-0'
              : isShortLandscape
                ? 'h-[36px] min-w-[96px]'
                : 'h-[46px] min-w-[120px]'
          }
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
        className={
          isCompact
            ? 'h-[40px] flex-[1.45]'
            : isShortLandscape
              ? 'h-[36px] min-w-[160px]'
              : 'h-[46px] min-w-[200px]'
        }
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
      data-overlay-frameless="true"
      className="fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#0E1117]/74 backdrop-blur-[3px] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className={`relative z-20 w-full shrink-0 bg-gradient-to-b from-[#0E1117]/70 via-[#0E1117]/35 to-transparent ${
          isShortLandscape ? 'px-4 pb-1 pt-2' : isCompact ? 'px-3.5 pb-1.5 pt-3.5' : 'px-8 pb-2 pt-5'
        }`}
      >
        <div className="mx-auto w-full max-w-[1640px]">{headerInner}</div>
      </div>
      {cardGrid}
      <div
        className={`relative z-20 w-full shrink-0 bg-gradient-to-t from-[#0E1117]/75 via-[#0E1117]/40 to-transparent ${
          isShortLandscape ? 'px-4 pb-2 pt-1.5' : isCompact ? 'px-3.5 pb-3.5 pt-2' : 'px-8 pb-5 pt-3'
        }`}
      >
        <div className="mx-auto w-full max-w-[1640px]">
          {actionButtons}
          {footerNote && !isShortLandscape && (
            <p className="mt-1.5 text-center text-[10px] font-medium text-[#CBD5E1]/85 sm:text-[11px]">
              {footerNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

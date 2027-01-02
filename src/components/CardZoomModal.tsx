import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { getEffectiveCardAffixes } from '../engine/data/affixes';
import { extractReferencedCards, resolveCard } from '../engine/data/cards';
import { extractCardKeywords } from '../engine/data/keywords';
import type { CardInstance } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import {
  buildCardStatusBadges,
  canPreviewCardUpgrade,
  CARD_BASE_H,
  CARD_BASE_W,
  CARD_STICKER_RIGHT_BLEED_SIDE,
  CARD_STICKER_RIGHT_BLEED_TOP,
  CARD_STICKER_TOP_BLEED,
  CardDetailPanels,
  CardView,
  RefinePreviewToggle,
  resolveCardForRefinePreview,
} from './CardView';

export function CardZoomModal({
  card,
  onClose,
}: {
  card: CardInstance;
  onClose: () => void;
}) {
  const { locale, ui, cardNameToId, tCard, tKeywords } = useI18n();
  const isEn = locale === 'en';
  const { width: viewportW, height: viewportH } = useViewportSize();
  const [previewUpgraded, setPreviewUpgraded] = useState(Boolean(card.upgraded));

  useEffect(() => {
    setPreviewUpgraded(Boolean(card.upgraded));
  }, [card.uid, card.defId, card.upgraded]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const canToggleUpgrade = canPreviewCardUpgrade(card);
  const displayCard = canToggleUpgrade
    ? resolveCardForRefinePreview(card, previewUpgraded)
    : card;

  const resolved = tCard(resolveCard(displayCard));
  const cardStatuses = buildCardStatusBadges({
    resolved,
    displayCost: resolved.cost,
    thinkReady: false,
    isEn,
    uiCard: ui.card,
  });
  const keywords = extractCardKeywords(resolved, tKeywords(), isEn);
  const referencedCards = extractReferencedCards(resolved, cardNameToId);
  const hasDetails = cardStatuses.length > 0 || keywords.length > 0 || referencedCards.length > 0;
  const isWide = viewportW >= 640;

  if (typeof document === 'undefined') return null;

  const affixCount = getEffectiveCardAffixes(displayCard).length;
  const effW =
    CARD_BASE_W +
    (affixCount > 3
      ? CARD_STICKER_RIGHT_BLEED_SIDE
      : affixCount > 0
        ? CARD_STICKER_RIGHT_BLEED_TOP
        : 0);
  const effH = CARD_BASE_H + (affixCount > 0 ? CARD_STICKER_TOP_BLEED : 0);
  const toggleReserve = canToggleUpgrade ? 48 : 0;
  const scale = hasDetails
    ? isWide
      ? Math.min(0.94, (viewportW * 0.48) / effW, (viewportH - 120 - toggleReserve) / effH)
      : Math.min(0.84, (viewportW - 64) / effW, (viewportH * 0.44 - toggleReserve * 0.5) / effH)
    : Math.min(0.96, (viewportW * 0.72) / effW, (viewportH * 0.62 - toggleReserve * 0.6) / effH);

  const refineToggle = canToggleUpgrade ? (
    <RefinePreviewToggle
      dark
      checked={previewUpgraded}
      onToggle={() => setPreviewUpgraded((v) => !v)}
      dataAttr={{ 'data-card-zoom-refine-toggle': 'true' }}
    />
  ) : null;

  const closeButton = (
    <button
      type="button"
      data-card-zoom-close="true"
      aria-label={ui.common.close}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="touch-safe-button shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5"
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill="#181A1F"
        stroke="#F0BE00"
        strokeWidth={1.6}
        cornerAccent="yellow-br"
        shadow="drop-shadow(0 8px 20px rgba(0,0,0,0.32))"
        className="h-[44px]"
      >
        <span className="flex items-center justify-center gap-2 whitespace-nowrap px-6 text-xs font-black tracking-[0.1em] text-[#FFFDF8]">
          <X size={14} strokeWidth={2.6} />
          <span>{ui.common.close}</span>
        </span>
      </ArkFrame>
    </button>
  );

  return createPortal(
    <div
      data-card-zoom-modal="true"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex touch-none flex-col items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/62 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      {hasDetails && isWide ? (
        <div
          className="flex max-h-full max-w-full flex-row items-center justify-center gap-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex shrink-0 flex-col items-center gap-3">
            <CardView
              instance={displayCard}
              scale={scale}
              playable
              showKeywords={false}
              nativeTitle={false}
            />
            {refineToggle}
            {closeButton}
          </div>
          <div
            className="game-scroll max-h-[calc(100dvh-48px)] w-[260px] shrink-0 overflow-y-auto pr-1 sm:w-[290px]"
            style={{ touchAction: 'pan-y' }}
          >
            <CardDetailPanels
              cardStatuses={cardStatuses}
              keywords={keywords}
              referencedCards={referencedCards}
              compact={viewportH < 520}
            />
          </div>
        </div>
      ) : (
        <div
          className="flex max-h-full max-w-full flex-col items-center gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <CardView
            instance={displayCard}
            scale={scale}
            playable
            showKeywords={false}
            nativeTitle={false}
          />
          {refineToggle}
          {hasDetails && (
            <div
              className="game-scroll max-h-[34dvh] w-full max-w-[330px] overflow-y-auto pr-0.5"
              style={{ touchAction: 'pan-y' }}
            >
              <CardDetailPanels
                cardStatuses={cardStatuses}
                keywords={keywords}
                referencedCards={referencedCards}
                compact
              />
            </div>
          )}
          {closeButton}
        </div>
      )}
    </div>,
    document.body
  );
}

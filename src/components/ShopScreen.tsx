import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, RefreshCw, Trash2, X } from 'lucide-react';
import { AFFIXES, canAttachAffixToCard } from '../engine/data/affixes';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { getShopItemPrice, isShopNextItemFree } from '../engine/run';
import { extractReferencedCards, resolveCard } from '../engine/data/cards';
import { extractCardKeywords, tokenizeDescription, type KeywordDef } from '../engine/data/keywords';
import type { ResolvedCard, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { isFinePointer } from '../ui/pointerEnv';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import {
  buildCardStatusBadges,
  canPreviewCardUpgrade,
  CardDetailPanels,
  CardView,
  RefinePreviewToggle,
  VinylHoloSticker,
} from './CardView';
import { CardSelectView } from './CardSelectView';
import { ShardIcon, V2FloorRings, V2GeometricBackdrop } from './EditorialDecor';
import { FitStage } from './FitStage';
import { RelicBadge } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

type Inspect = { kind: 'card' | 'gift' | 'relic'; id: string } | null;

/** Slanted price plaque; clicking buys immediately. */
function PriceTag({
  price,
  sold,
  affordable,
  onClick,
  width,
  height = 28,
  fontSize = 13,
  soldLabel,
  freeLabel,
  dataAttr,
}: {
  price: number;
  sold: boolean;
  affordable: boolean;
  onClick: () => void;
  width: number;
  height?: number;
  fontSize?: number;
  soldLabel: string;
  freeLabel?: string;
  dataAttr?: Record<string, string | boolean>;
}) {
  return (
    <button
      type="button"
      {...dataAttr}
      onClick={(e) => {
        e.stopPropagation();
        if (affordable) onClick();
      }}
      disabled={!affordable}
      aria-label={sold ? soldLabel : String(price)}
      className="touch-safe-button relative flex shrink-0 cursor-pointer items-center justify-center transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100"
      style={{
        width,
        height,
        backgroundColor: sold ? '#94A3B8' : affordable ? '#181A1F' : '#525866',
        clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)',
      }}
    >
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: sold ? '#CBD5E1' : '#F0BE00' }} />
      <span
        className="flex items-center gap-1 whitespace-nowrap font-display font-bold text-[#FFFDF8]"
        style={{ fontSize }}
      >
        {!sold && price > 0 && <ShardIcon size={Math.round(fontSize)} />}
        <span>{sold ? soldLabel : price === 0 ? (freeLabel ?? 'FREE') : price}</span>
      </span>
    </button>
  );
}

function cardFilter(sold: boolean, affordable: boolean) {
  return sold ? 'grayscale(1)' : !affordable ? 'saturate(0.62) brightness(0.97)' : undefined;
}

export function ShopScreen({
  run,
  onBuyCard,
  onBuyGift,
  onBuyRelic,
  onPurgeCard,
  onApplyAffix,
  onRefreshShop,
  onLeave,
}: {
  run: RunState;
  onBuyCard: (itemId: string) => void;
  onBuyGift: (itemId: string) => void;
  onBuyRelic: (itemId: string) => void;
  onPurgeCard: (cardUid: string) => void;
  onApplyAffix?: (cardUid: string) => void;
  onRefreshShop?: () => void;
  onLeave: () => void;
}) {
  const { locale, ui, tCard, tRelic, tKeywords, cardNameToId, tCharacter } = useI18n();
  const { width, height, isCompact, isCompactLandscape } = useViewportSize();
  const useTapInspect = isCompact || height < 520 || !isFinePointer();
  const [purging, setPurging] = useState(false);
  const [affixing, setAffixing] = useState(false);
  const [inspect, setInspect] = useState<Inspect>(null);
  const [inspectPreviewUpgraded, setInspectPreviewUpgraded] = useState(false);
  const [tip, setTip] = useState<{ relicId: string; left: number; top: number } | null>(null);

  useEffect(() => {
    setInspectPreviewUpgraded(false);
  }, [inspect]);

  if (!run.shop) return null;
  const shop = run.shop;

  // Weight Purge opens the full-screen Reward-styled selection page instead of a DeckModal.
  // Hooks are all above this early return; `run` is untouched until Confirm.
  if (purging) {
    const price = run.freeShopPurgeAvailable ? 0 : shop.purgePrice;
    return (
      <CardSelectView
        variant="page"
        title={ui.shop.purgeModalTitle}
        enTag="// WEIGHT PURGE"
        subtitle={`${ui.shop.purgeDesc} · ${ui.shop.priceGold(price)}`}
        items={run.deck.map((c) => ({ id: c.uid, card: c }))}
        min={1}
        max={1}
        onCancel={() => setPurging(false)}
        onConfirm={(ids) => {
          const uid = ids[0];
          if (uid) onPurgeCard(uid);
          setPurging(false);
        }}
      />
    );
  }

  if (affixing && shop.affixOffer && onApplyAffix) {
    const offer = shop.affixOffer;
    const afDef = AFFIXES[offer.affixId];
    const displayAffixPrice = getShopItemPrice(run, offer.price);
    const eligible = run.deck.filter((c) => canAttachAffixToCard(c, offer.affixId));
    const afName = locale === 'en' ? afDef.nameEn : afDef.name;
    const afDesc = locale === 'en' ? afDef.descriptionEn : afDef.description;
    return (
      <CardSelectView
        variant="page"
        title={ui.shop.affixModalTitle(afName)}
        enTag="// AFFIX STICKER"
        subtitle={`${ui.shop.affixModalSub(afDesc)} · ${displayAffixPrice === 0 ? ui.shop.freeTag : ui.shop.priceGold(displayAffixPrice)}`}
        items={eligible.map((c) => ({ id: c.uid, card: c }))}
        min={1}
        max={1}
        onCancel={() => setAffixing(false)}
        onConfirm={(ids) => {
          const uid = ids[0];
          if (uid) onApplyAffix(uid);
          setAffixing(false);
        }}
      />
    );
  }

  const isEn = locale === 'en';
  const affixOffer = shop.affixOffer;
  const affixDef = affixOffer ? AFFIXES[affixOffer.affixId] : null;
  const displayAffixPrice = affixOffer ? getShopItemPrice(run, affixOffer.price) : 0;
  const affixEligibleCount = affixOffer
    ? run.deck.filter((c) => canAttachAffixToCard(c, affixOffer.affixId)).length
    : 0;
  const affixDisabled =
    !affixOffer ||
    !onApplyAffix ||
    affixOffer.used ||
    run.gold < displayAffixPrice ||
    affixEligibleCount === 0;
  const cardsLockedByAxiom = run.relics.includes('virus_market_ban');
  const displayPurgePrice = run.freeShopPurgeAvailable ? 0 : shop.purgePrice;
  const giftItems = shop.giftCards ?? [];
  const purgeLockedByVirus = run.relics.includes('virus_purge_ban');
  const purgeDisabled =
    shop.purgeUsed ||
    purgeLockedByVirus ||
    run.gold < displayPurgePrice ||
    run.deck.length <= 4;
  const purgeSub = purgeLockedByVirus
    ? ui.shop.purgeLockedByVirus
    : shop.purgeUsed
      ? ui.shop.purgeUsedSub
      : run.freeShopPurgeAvailable
        ? isEn
          ? 'FREE!'
          : '免费！'
        : ui.shop.purgeDeckSub(run.deck.length);

  const TAG_W = isCompact
    ? isCompactLandscape
      ? 52
      : Math.min(62, Math.floor((Math.min(Math.max(240, width - 16), 820) - 32) / 5) - 2)
    : 92;
  const TAG_H = isCompact ? 22 : 30;
  const TAG_F = isCompact ? 11 : 14;

  const relicInfo = (relicId: string) => {
    const r = tRelic(relicId);
    const kws: KeywordDef[] = [];
    for (const seg of tokenizeDescription(r.description, tKeywords(), isEn)) {
      if (seg.keyword && !kws.some((k) => k.id === seg.keyword!.id)) kws.push(seg.keyword);
    }
    const refs = extractReferencedCards(
      { defId: '', description: r.description, effects: [] } as unknown as ResolvedCard,
      cardNameToId
    );
    return { r, kws, refs };
  };

  const RelicDetail = ({ relicId, compact }: { relicId: string; compact?: boolean }) => {
    const { r, kws, refs } = relicInfo(relicId);
    const pal = RELIC_RARITY_COLOR[r.rarity];
    return (
      <div className="flex flex-col gap-1.5 text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] font-black text-[#181A1F]">{r.name}</span>
          <span
            className="border px-1.5 py-[1px] font-mono-ui text-[9px] font-black"
            style={{ backgroundColor: pal.bg, color: pal.text, borderColor: pal.border }}
          >
            {ui.relicRarities[r.rarity]}
          </span>
        </div>
        <p className="m-0 text-[12px] leading-[1.45] text-[#3F444D]">{r.description}</p>
        {kws.map((k) => (
          <p key={k.id} className="m-0 text-[11px] leading-[1.4] text-[#4A4F5A]">
            <b style={{ color: k.colorLight }}>{k.term}</b> · {k.description}
          </p>
        ))}
        {refs.length > 0 && (
          <div className="mt-1 flex gap-2">
            {refs.slice(0, 3).map((c) => (
              <CardView
                key={c.id}
                defId={c.id}
                scale={compact ? 0.3 : 0.4}
                showKeywords={false}
                nativeTitle={false}
                disabled={false}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const relicTile = (item: NonNullable<RunState['shop']>['relics'][number], iconSize: number, mobile: boolean) => {
    const r = tRelic(item.relicId);
    const displayPrice = getShopItemPrice(run, item.price);
    const affordable = run.gold >= displayPrice && !item.sold;
    return (
      <div key={item.id} className="flex flex-col items-center gap-1">
        <button
          type="button"
          data-shop-relic-option={item.id}
          aria-label={r.name}
          onClick={() => (useTapInspect ? setInspect({ kind: 'relic', id: item.id }) : affordable && onBuyRelic(item.id))}
          onMouseEnter={(e) => {
            if (mobile) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const tipW = 280;
            setTip({
              relicId: item.relicId,
              left: Math.max(8, Math.min(rect.left + rect.width / 2 - tipW / 2, window.innerWidth - tipW - 8)),
              top: rect.bottom + 8,
            });
          }}
          onMouseLeave={() => setTip(null)}
          className={`touch-safe-button flex cursor-pointer items-center justify-center transition-transform hover:-translate-y-0.5 ${
            item.sold ? 'opacity-30 grayscale' : affordable ? '' : 'opacity-70'
          }`}
        >
          <RelicBadge relicId={r.id} size={iconSize} showTooltip={false} />
        </button>
        <PriceTag
          price={displayPrice}
          sold={item.sold}
          affordable={affordable}
          onClick={() => onBuyRelic(item.id)}
          width={TAG_W}
          height={TAG_H}
          fontSize={TAG_F}
          soldLabel={ui.shop.equipped}
          freeLabel={ui.shop.freeTag}
        />
      </div>
    );
  };

  const giftTile = (item: NonNullable<typeof giftItems>[number], scale: number, mobile: boolean) => {
    const displayPrice = getShopItemPrice(run, item.price);
    const affordable = !cardsLockedByAxiom && run.gold >= displayPrice && !item.sold;
    return (
      <div key={item.id} className="flex flex-col items-center gap-1.5">
        <div
          onClick={() => (useTapInspect ? setInspect({ kind: 'gift', id: item.id }) : affordable && onBuyGift(item.id))}
          className={`cursor-pointer transition-transform duration-150 ${mobile ? '' : 'hover:-translate-y-1'}`}
          style={{ filter: cardFilter(item.sold, affordable) }}
        >
          <CardView
            defId={item.defId}
            scale={scale}
            playable={affordable}
            disabled={false}
            showKeywords
            nativeTitle={false}
          />
        </div>
        <PriceTag
          price={displayPrice}
          sold={item.sold}
          affordable={affordable}
          onClick={() => onBuyGift(item.id)}
          width={TAG_W}
          height={TAG_H}
          fontSize={TAG_F}
          soldLabel={ui.shop.soldOut}
          freeLabel={ui.shop.freeTag}
          dataAttr={{ 'data-shop-buy-gift': item.id }}
        />
      </div>
    );
  };

  const cardTile = (item: (typeof shop.cards)[number], scale: number, mobile: boolean) => {
    const displayPrice = getShopItemPrice(run, item.price);
    const affordable = !cardsLockedByAxiom && run.gold >= displayPrice && !item.sold;
    return (
      <div key={item.id} className="flex flex-col items-center gap-1.5">
        <div
          onClick={() => (useTapInspect ? setInspect({ kind: 'card', id: item.id }) : affordable && onBuyCard(item.id))}
          className={`cursor-pointer transition-transform duration-150 ${mobile ? '' : 'hover:-translate-y-1.5'}`}
          style={{ filter: cardFilter(item.sold, affordable) }}
        >
          <CardView
            defId={item.defId}
            scale={scale}
            playable={affordable}
            disabled={false}
            showKeywords
            nativeTitle={false}
          />
        </div>
        <PriceTag
          price={displayPrice}
          sold={item.sold}
          affordable={affordable}
          onClick={() => onBuyCard(item.id)}
          width={TAG_W}
          height={TAG_H}
          fontSize={TAG_F}
          soldLabel={ui.shop.soldOut}
          freeLabel={ui.shop.freeTag}
          dataAttr={{ 'data-shop-buy-price': true }}
        />
      </div>
    );
  };

  const hasVip = run.relics.includes('vip_api_key') && !(run.exhaustedRelics ?? []).includes('vip_api_key');
  const vipFreeNow = isShopNextItemFree(run);
  const vipBanner = hasVip ? (
    <div
      data-vip-banner="true"
      className={`mb-1 border px-2 py-0.5 text-center text-[10px] font-black ${
        vipFreeNow
          ? 'border-[#047857] bg-[#D1FAE5] text-[#065F46]'
          : 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
      }`}
    >
      {vipFreeNow ? ui.shop.vipFreeBanner : ui.shop.vipProgress((shop.purchasesThisVisit ?? 0) % 3)}
    </div>
  ) : null;

  const axiomWarning = (
    <>
      {vipBanner}
      {cardsLockedByAxiom ? (
        <div className="mb-1 border border-[#B45309] bg-[#FEF3C7] px-2 py-0.5 text-center text-[10px] font-bold text-[#92400E]">
          {isEn ? 'Card purchases locked (Market Ban Worm).' : '病毒插件「集市封禁木马」：卡牌采购已锁定'}
        </div>
      ) : null}
    </>
  );

  const affixButton = (mobile: boolean) =>
    affixOffer && affixDef ? (
      <button
        type="button"
        data-shop-affix="true"
        onClick={() => setAffixing(true)}
        disabled={affixDisabled}
        title={isEn ? affixDef.descriptionEn : affixDef.description}
        className={`touch-safe-button group flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
          mobile
            ? 'min-h-[56px] w-full flex-row items-center justify-between gap-3 px-3 py-2'
            : 'w-full flex-col items-center justify-center gap-1.5 px-3 py-3'
        }`}
      >
        <span className={`flex items-center ${mobile ? 'gap-2 min-w-0' : 'flex-col gap-1.5'}`}>
          <VinylHoloSticker
            statusId={affixDef.id}
            badge={isEn ? affixDef.badgeEn : affixDef.badge}
            gradient={affixDef.gradient}
            borderColor={affixDef.borderColor}
            textColor={affixDef.textColor}
            barcodeColor={affixDef.barcodeColor}
            rotate={0}
          />
          <span className={`flex min-w-0 flex-col ${mobile ? 'items-start' : 'items-center'}`}>
            <span className={`${mobile ? 'text-[13px]' : 'text-[12.5px]'} truncate font-black text-[#181A1F]`}>
              {isEn ? affixDef.nameEn : affixDef.name}
            </span>
            <span className="whitespace-nowrap font-mono-ui text-[10px] font-bold text-[#5B606B]">
              {affixOffer.used ? ui.shop.affixUsedSub : ui.shop.affixBtnTitle}
            </span>
          </span>
        </span>
        <span
          className="relative flex shrink-0 items-center justify-center"
          style={{
            width: TAG_W,
            height: TAG_H,
            backgroundColor: affixOffer.used ? '#94A3B8' : affixDisabled ? '#525866' : '#181A1F',
            clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)',
          }}
        >
          <span className="absolute inset-y-0 left-0 w-1.5 bg-[#7C3AED]" />
          <span
            className="flex items-center gap-1 whitespace-nowrap font-display font-bold text-[#FFFDF8]"
            style={{ fontSize: TAG_F }}
          >
            {!affixOffer.used && displayAffixPrice > 0 && <ShardIcon size={Math.round(TAG_F)} />}
            <span>
              {affixOffer.used
                ? ui.shop.purgeUsedBadge
                : displayAffixPrice === 0
                  ? ui.shop.freeTag
                  : displayAffixPrice}
            </span>
          </span>
        </span>
      </button>
    ) : null;

  const purgeButton = (mobile: boolean) => (
    <button
      type="button"
      data-shop-purge="true"
      onClick={() => setPurging(true)}
      disabled={purgeDisabled}
      title={ui.shop.purgeDesc}
      className={`touch-safe-button group flex cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
        mobile
          ? 'min-h-[56px] w-full flex-row items-center justify-between gap-3 px-3 py-2'
          : 'h-full w-full flex-col items-center justify-center gap-2 px-3 py-3'
      }`}
    >
      <span className={`flex items-center ${mobile ? 'gap-2.5' : 'flex-col gap-2'}`}>
        <span
          className="flex shrink-0 items-center justify-center rounded-full border-2 border-[#E04832]/60 bg-[#FFF1F0] text-[#E04832] transition-transform group-hover:scale-105"
          style={{ width: mobile ? 34 : 48, height: mobile ? 34 : 48 }}
        >
          <Trash2 size={mobile ? 17 : 22} strokeWidth={2.2} />
        </span>
        <span className={`flex min-w-0 flex-col ${mobile ? 'items-start' : 'items-center'}`}>
          <span className={`${mobile ? 'text-[13px]' : 'text-[14px]'} whitespace-nowrap font-black text-[#181A1F]`}>
            {ui.shop.purgeBtnTitle}
          </span>
          <span className="whitespace-nowrap font-mono-ui text-[10px] font-bold text-[#5B606B]">{purgeSub}</span>
        </span>
      </span>
      <span
        className="relative flex shrink-0 items-center justify-center"
        style={{
          width: TAG_W,
          height: TAG_H,
          backgroundColor: shop.purgeUsed ? '#94A3B8' : purgeDisabled ? '#525866' : '#181A1F',
          clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)',
        }}
      >
        <span className="absolute inset-y-0 left-0 w-1.5 bg-[#F0BE00]" />
        <span
          className="flex items-center gap-1 whitespace-nowrap font-display font-bold text-[#FFFDF8]"
          style={{ fontSize: TAG_F }}
        >
          {!shop.purgeUsed && <ShardIcon size={TAG_F} />}
          <span>{shop.purgeUsed ? ui.shop.purgeUsedBadge : displayPurgePrice}</span>
        </span>
      </span>
    </button>
  );

  const panel = (children: ReactNode, opts: { stroke?: string; className?: string } = {}) => (
    <ArkFrame
      chamfer={{ tl: 10, tr: 0, br: 10, bl: 0 }}
      fill="rgba(255,253,248,0.94)"
      stroke={opts.stroke ?? '#181A1F'}
      strokeWidth={1.5}
      className={opts.className ?? 'w-full'}
    >
      {children}
    </ArkFrame>
  );

  const isShortDesktop = !isCompact && (width < 1024 || height < 520);
  const refreshBtn =
    shop.freeRefreshAvailable && onRefreshShop ? (
      <button
        type="button"
        onClick={onRefreshShop}
        aria-label={ui.shop.freeRefreshBtn}
        className="touch-safe-button flex shrink-0 cursor-pointer items-center justify-center transition-transform hover:-translate-y-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 8, tr: 4, br: 8, bl: 4 }}
          fill="#7C3AED"
          stroke="#181A1F"
          strokeWidth={1.5}
          cornerAccent="yellow-br"
          className={isCompact ? 'h-[32px]' : isShortDesktop ? 'h-[28px]' : 'h-[36px]'}
        >
          <span
            className={`flex items-center gap-1 whitespace-nowrap font-black text-[#FFFDF8] ${
              isCompact || isShortDesktop ? 'px-2 text-[10.5px]' : 'px-3 text-[12px]'
            }`}
          >
            <RefreshCw size={isCompact || isShortDesktop ? 11 : 13} />
            <span>{ui.shop.freeRefreshBtn}</span>
          </span>
        </ArkFrame>
      </button>
    ) : null;
  const leaveBtn = (
    <button
      type="button"
      onClick={onLeave}
      aria-label={ui.shop.leaveBtn}
      className="touch-safe-button flex shrink-0 cursor-pointer items-center justify-center transition-transform hover:-translate-y-0.5"
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 4, br: 8, bl: 4 }}
        fill="#181A1F"
        stroke="#181A1F"
        strokeWidth={1.5}
        cornerAccent="yellow-br"
        className={isCompact ? 'h-[32px]' : isShortDesktop ? 'h-[28px]' : 'h-[36px]'}
      >
        <span
          className={`flex items-center gap-1.5 whitespace-nowrap font-black text-[#F0BE00] ${
            isCompact || isShortDesktop ? 'px-2.5 text-[11px]' : 'px-4 text-[12.5px] tracking-[0.06em]'
          }`}
        >
          <span>{ui.shop.leaveBtn}</span>
          <ArrowRight size={isCompact || isShortDesktop ? 12 : 14} />
        </span>
      </ArkFrame>
    </button>
  );

  const background = (
    <V2GeometricBackdrop topLeftColor="#5C6D82" bottomRightColor="#F0BE00" />
  );

  // ---------- inspect modal (mobile portrait & landscape / touch) ----------
  let modal: ReactNode = null;
  if (inspect) {
    const close = () => setInspect(null);
    const isLandscapeModal = width > height;
    let body: ReactNode = null;
    let buy: { price: number; sold: boolean; affordable: boolean; fn: () => void } | null = null;
    let inspectDetails: {
      cardStatuses: ReturnType<typeof buildCardStatusBadges>;
      keywords: KeywordDef[];
      referencedCards: ReturnType<typeof extractReferencedCards>;
    } | null = null;
    let inspectRefineToggle: ReactNode = null;
    const modalScale = isLandscapeModal
      ? Math.min(0.8, (height - 108) / 356, (width * 0.4) / 240)
      : Math.min(0.78, (height * 0.42 - 14) / 356, (width - 64) / 240);
    if (inspect.kind === 'relic') {
      const item = shop.relics.find((x) => x.id === inspect.id);
      if (item) {
        body = (
          <div className="flex w-[min(300px,calc(100vw-64px))] flex-col items-center gap-2">
            <RelicBadge relicId={item.relicId} size={56} showTooltip={false} />
            <RelicDetail relicId={item.relicId} />
          </div>
        );
        const displayPrice = getShopItemPrice(run, item.price);
        buy = {
          price: displayPrice,
          sold: item.sold,
          affordable: run.gold >= displayPrice && !item.sold,
          fn: () => onBuyRelic(item.id),
        };
      }
    } else {
      const item =
        inspect.kind === 'card'
          ? shop.cards.find((x) => x.id === inspect.id)
          : giftItems.find((x) => x.id === inspect.id);
      if (item) {
        const displayPrice = getShopItemPrice(run, item.price);
        const affordable = !cardsLockedByAxiom && run.gold >= displayPrice && !item.sold;
        const canToggleUpgrade =
          inspect.kind === 'card' && canPreviewCardUpgrade({ defId: item.defId });
        const displayUpgraded = canToggleUpgrade ? inspectPreviewUpgraded : false;
        const resolved = tCard(
          resolveCard({
            uid: `shop_insp_${item.id}`,
            defId: item.defId,
            upgraded: displayUpgraded,
          })
        );
        const cardStatuses = buildCardStatusBadges({
          resolved,
          displayCost: resolved.cost,
          thinkReady: false,
          isEn: locale === 'en',
          uiCard: ui.card,
        });
        const keywords = extractCardKeywords(resolved, tKeywords(), locale === 'en');
        const referencedCards = extractReferencedCards(resolved, cardNameToId);
        if (cardStatuses.length > 0 || keywords.length > 0 || referencedCards.length > 0) {
          inspectDetails = { cardStatuses, keywords, referencedCards };
        }
        if (canToggleUpgrade) {
          inspectRefineToggle = (
            <RefinePreviewToggle
              compact
              checked={displayUpgraded}
              onToggle={() => setInspectPreviewUpgraded((v) => !v)}
              dataAttr={{ 'data-shop-refine-toggle': 'true' }}
            />
          );
        }
        body = (
          <CardView
            card={resolved}
            scale={modalScale}
            playable={affordable}
            disabled={false}
            showKeywords={false}
            nativeTitle={false}
          />
        );
        buy = {
          price: displayPrice,
          sold: item.sold,
          affordable,
          fn: () => (inspect.kind === 'card' ? onBuyCard(item.id) : onBuyGift(item.id)),
        };
      }
    }
    if (body && buy) {
      const b = buy;
      const buyActions = (
        <div className="flex w-full shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (b.affordable) {
                b.fn();
                close();
              }
            }}
            disabled={!b.affordable}
            className="touch-safe-button flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] px-3 text-xs font-black text-[#F0BE00] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {b.sold ? (
              <span>{ui.shop.soldOut}</span>
            ) : b.price === 0 ? (
              <span>{ui.shop.freeTag}</span>
            ) : (
              <>
                <ShardIcon size={13} />
                <span>{ui.shop.priceGold(b.price)}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={close}
            className="touch-safe-button h-10 shrink-0 cursor-pointer border border-[#181A1F]/40 bg-[#FFFDF8] px-3 text-xs font-bold text-[#181A1F]"
          >
            {ui.common.close}
          </button>
        </div>
      );
      modal = (
        <div
          data-shop-inspect-modal="true"
          className="fixed inset-0 z-[65] flex items-center justify-center overflow-hidden bg-[#181A1F]/55 p-3 backdrop-blur-xs"
          onClick={close}
        >
          {isLandscapeModal && inspect.kind !== 'relic' ? (
            <div
              className="flex max-h-[calc(100dvh-24px)] w-full max-w-[660px] flex-row items-stretch gap-3 border-2 border-[#181A1F] bg-[#FAF6EC] p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 flex-col items-center justify-center gap-2">
                {body}
                {inspectRefineToggle}
              </div>
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
                <div className="flex shrink-0 items-center justify-between border-b border-[#181A1F]/16 pb-1.5">
                  <span className="flex items-center gap-1.5 font-mono-ui text-[10px] font-black tracking-[0.12em] text-[#181A1F]">
                    <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
                    {locale === 'en' ? 'CARD PREVIEW' : '卡牌详情与词条'}
                  </span>
                  <button
                    type="button"
                    onClick={close}
                    aria-label={ui.common.close}
                    className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#181A1F]/30 bg-[#FFFDF8] text-[#181A1F]"
                  >
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>
                <div className="game-scroll min-h-0 flex-1 overflow-y-auto pr-1">
                  {inspectDetails ? (
                    <CardDetailPanels {...inspectDetails} compact />
                  ) : (
                    <p className="m-0 py-6 text-center text-[11.5px] font-medium text-[#5B606B]">
                      {locale === 'en' ? 'No extra affixes or keywords.' : '无附加词条或关键词说明。'}
                    </p>
                  )}
                </div>
                {buyActions}
              </div>
            </div>
          ) : (
            <div
              className="flex max-h-[calc(100dvh-24px)] w-full max-w-[340px] flex-col items-center gap-2 overflow-hidden border-2 border-[#181A1F] bg-[#FAF6EC] p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={close}
                aria-label={ui.common.close}
                className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center self-end border border-[#181A1F]/30 bg-[#FFFDF8] text-[#181A1F]"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
              <div className="flex shrink-0 flex-col items-center gap-1.5">
                {body}
                {inspectRefineToggle}
              </div>
              {inspectDetails && (
                <div className="game-scroll min-h-0 w-full flex-1 overflow-y-auto pr-0.5">
                  <CardDetailPanels {...inspectDetails} compact />
                </div>
              )}
              <div className="mt-1 w-full shrink-0">{buyActions}</div>
            </div>
          )}
        </div>
      );
    }
  }

  const tooltip =
    tip &&
    createPortal(
      <div
        className="pointer-events-none fixed z-[80] w-[280px] border-2 border-[#181A1F] bg-[#FAF6EC] p-3 shadow-2xl"
        style={{ left: tip.left, top: Math.min(tip.top, window.innerHeight - 220) }}
      >
        <RelicDetail relicId={tip.relicId} />
      </div>,
      document.body
    );

  // ---------- mobile / compact ----------
  if (isCompact) {
    const stageW = Math.min(Math.max(240, width - 16), 820);
    const n = shop.cards.length;
    const row1AvailW = isCompactLandscape ? Math.floor(stageW * 0.54) : stageW;
    const fanScale = isCompactLandscape ? 0.34 : width < 370 ? 0.38 : width >= 420 ? 0.44 : 0.4;
    const rowPadH = isCompactLandscape ? 16 : 20;
    const cardGap = 3;
    const cellW = Math.floor((row1AvailW - rowPadH - (n - 1) * cardGap) / Math.max(1, n));
    const cScale = Math.min(fanScale, cellW / 240);
    const gScale = cScale;
    const compactCardH = Math.round(356 * cScale);
    const rIcon = isCompactLandscape
      ? 34
      : Math.max(28, Math.min(34, Math.floor((compactCardH - 18) / 2)));

    const cardsRow = (
      <div className="flex w-full items-end justify-center gap-[3px]">
        {shop.cards.map((item) => cardTile(item, cScale, true))}
      </div>
    );
    const lowerRow = (
      <div className="flex w-full items-stretch gap-2">
        {panel(
          <div className="flex h-full w-full items-center justify-center gap-2 px-2 py-2">
            {giftItems.map((g) => giftTile(g, gScale, true))}
          </div>,
          { stroke: '#0F766E', className: 'shrink-0' }
        )}
        {panel(
          <div className="grid h-full w-full grid-cols-2 content-center justify-items-center gap-x-1 gap-y-1.5 p-2">
            {shop.relics.map((it) => relicTile(it, rIcon, true))}
          </div>,
          { className: 'min-w-0 flex-1' }
        )}
      </div>
    );

    return (
      <div
        data-screen="shop"
        data-gold={run.gold}
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        {background}
        <RunTopBar run={run} title={ui.shop.topTitle} enTitle="PLUGIN MARKET" accentColor="#D97706" rightSlot={<div className="flex items-center gap-1.5">{refreshBtn}{leaveBtn}</div>} />
        <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden p-2">
          <FitStage enabled maxWidth={820} className="h-full min-h-0">
            {isCompactLandscape ? (
              <div className="flex w-full items-stretch gap-2">
                <div className="flex w-[54%] shrink-0 flex-col gap-1.5">
                  {panel(
                    <div className="flex w-full flex-col items-center justify-center px-2 py-1.5">
                      {axiomWarning}
                      {cardsRow}
                    </div>
                  )}
                  {panel(
                    <div className="flex h-full w-full items-center justify-center gap-4 px-2 py-1.5">
                      {giftItems.map((g) => giftTile(g, gScale, true))}
                    </div>,
                    { stroke: '#0F766E' }
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  {panel(
                    <div className="grid h-full w-full grid-cols-2 content-center justify-items-center gap-1.5 p-2">
                      {shop.relics.map((it) => relicTile(it, rIcon, true))}
                    </div>,
                    { className: 'w-full flex-1' }
                  )}
                  <div className="flex w-full flex-col gap-1.5">
                    {affixOffer && <div className="w-full">{panel(affixButton(true), { stroke: '#7C3AED' })}</div>}
                    <div className="w-full">{panel(purgeButton(true), { stroke: '#E04832' })}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col gap-2">
                {panel(
                  <div className="flex w-full flex-col items-center justify-center px-2.5 py-2">
                    {axiomWarning}
                    {cardsRow}
                  </div>
                )}
                {lowerRow}
                <div className="flex w-full flex-col gap-2">
                  {affixOffer && <div className="w-full">{panel(affixButton(true), { stroke: '#7C3AED' })}</div>}
                  <div className="w-full">{panel(purgeButton(true), { stroke: '#E04832' })}</div>
                </div>
              </div>
            )}
          </FitStage>
        </main>
        {modal}
      </div>
    );
  }

  // ---------- desktop: single non-scrolling page ----------
  const showPortrait = true;
  const stageW = Math.min(Math.max(1160, width - 48), 1280);
  const portraitW = stageW >= 1240 ? 340 : 300;
  const rightW = stageW - portraitW - 20;
  const desktopCardGap = 16;
  const maxRow1Scale =
    (rightW - 40 - Math.max(0, shop.cards.length - 1) * desktopCardGap) /
    Math.max(1, shop.cards.length) /
    240;
  const desktopCardScale = Math.min(0.6, Math.max(0.46, maxRow1Scale));

  return (
    <div
      data-screen="shop"
      data-gold={run.gold}
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
    >
      {background}
      <RunTopBar run={run} title={ui.shop.topTitle} enTitle="PLUGIN MARKET" accentColor="#D97706" rightSlot={<div className="flex items-center gap-1.5">{refreshBtn}{leaveBtn}</div>} />
      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-4 py-2 md:px-6 md:py-3">
        <FitStage enabled minWidth={1160} maxWidth={1280} className="h-full min-h-0">
          <div className="flex w-full items-end gap-5 px-1 py-2">
            {showPortrait && (
              <div
                className="relative flex h-[640px] shrink-0 flex-col items-center justify-end pb-4"
                style={{ width: portraitW }}
              >
                <img
                  src={assetUrl(tCharacter(run.characterId).sprites?.shop ?? tCharacter(run.characterId).sprite)}
                  alt={tCharacter(run.characterId).name}
                  draggable={false}
                  decoding="async"
                  className="animate-float relative z-10 max-h-[90%] w-auto max-w-none object-contain object-bottom"
                />
                <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-7 w-full" />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              {panel(
                <div className="flex w-full flex-col items-center justify-center px-5 pb-4 pt-5">
                  {axiomWarning}
                  <div className="flex items-end justify-center" style={{ gap: desktopCardGap }}>
                    {shop.cards.map((item) => cardTile(item, desktopCardScale, false))}
                  </div>
                </div>
              )}
              <div className="flex w-full items-stretch gap-4">
                {giftItems.length > 0 &&
                  panel(
                    <div className="flex h-full w-full items-center justify-center gap-4 px-5 pb-4 pt-5">
                      {giftItems.map((g) => giftTile(g, desktopCardScale, false))}
                    </div>,
                    { stroke: '#0F766E', className: 'shrink-0' }
                  )}
                {panel(
                  <div className="grid h-full w-full grid-cols-[auto_auto] content-center justify-center justify-items-center gap-x-8 gap-y-3 px-5 py-4">
                    {shop.relics.map((it) => relicTile(it, 48, false))}
                  </div>,
                  { className: 'min-w-0 flex-1' }
                )}
                <div className="flex w-[168px] shrink-0 flex-col gap-2.5">
                  {affixOffer && panel(affixButton(false), { stroke: '#7C3AED', className: 'w-full' })}
                  {panel(purgeButton(false), { stroke: '#E04832', className: 'w-full flex-1' })}
                </div>
              </div>
            </div>
          </div>
        </FitStage>
      </main>
      {modal}
      {tooltip}
    </div>
  );
}

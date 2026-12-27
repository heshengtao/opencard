import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Trash2, X } from 'lucide-react';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { extractReferencedCards } from '../engine/data/cards';
import { tokenizeDescription, type KeywordDef } from '../engine/data/keywords';
import type { ResolvedCard, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { DeckModal } from './DeckModal';
import { ShardIcon } from './EditorialDecor';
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
        {!sold && <ShardIcon size={Math.round(fontSize)} />}
        <span>{sold ? soldLabel : price}</span>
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
  onLeave,
}: {
  run: RunState;
  onBuyCard: (itemId: string) => void;
  onBuyGift: (itemId: string) => void;
  onBuyRelic: (itemId: string) => void;
  onPurgeCard: (cardUid: string) => void;
  onLeave: () => void;
}) {
  const { locale, ui, tRelic, tKeywords, cardNameToId, tCharacter } = useI18n();
  const { width, height, isCompact, isCompactLandscape } = useViewportSize();
  const [purging, setPurging] = useState(false);
  const [inspect, setInspect] = useState<Inspect>(null);
  const [tip, setTip] = useState<{ relicId: string; left: number; top: number } | null>(null);

  if (!run.shop) return null;
  const shop = run.shop;
  const isEn = locale === 'en';
  const cardsLockedByAxiom = (run.blessings ?? []).some((b) => b.id === 'turing_axiom_draft');
  const displayPurgePrice = run.freeShopPurgeAvailable ? 0 : shop.purgePrice;
  const giftItems = shop.giftCards ?? [];
  const purgeDisabled =
    shop.purgeUsed || run.relics.includes('async_context_box') || run.gold < displayPurgePrice || run.deck.length <= 4;
  const purgeSub = run.relics.includes('async_context_box')
    ? ui.shop.purgeLockedByBox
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
    const affordable = run.gold >= item.price && !item.sold;
    return (
      <div key={item.id} className="flex flex-col items-center gap-1">
        <button
          type="button"
          data-shop-relic-option={item.id}
          aria-label={r.name}
          onClick={() => (mobile ? setInspect({ kind: 'relic', id: item.id }) : affordable && onBuyRelic(item.id))}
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
          price={item.price}
          sold={item.sold}
          affordable={affordable}
          onClick={() => onBuyRelic(item.id)}
          width={TAG_W}
          height={TAG_H}
          fontSize={TAG_F}
          soldLabel={ui.shop.equipped}
        />
      </div>
    );
  };

  const giftTile = (item: NonNullable<typeof giftItems>[number], scale: number, mobile: boolean) => {
    const affordable = !cardsLockedByAxiom && run.gold >= item.price && !item.sold;
    return (
      <div key={item.id} className="flex flex-col items-center gap-1.5">
        <div
          onClick={() => (mobile ? setInspect({ kind: 'gift', id: item.id }) : affordable && onBuyGift(item.id))}
          className={`cursor-pointer transition-transform duration-150 ${mobile ? '' : 'hover:-translate-y-1'}`}
          style={{ filter: cardFilter(item.sold, affordable) }}
        >
          <CardView
            defId={item.defId}
            scale={scale}
            playable={affordable}
            disabled={false}
            showKeywords={!mobile}
            nativeTitle={false}
          />
        </div>
        <PriceTag
          price={item.price}
          sold={item.sold}
          affordable={affordable}
          onClick={() => onBuyGift(item.id)}
          width={TAG_W}
          height={TAG_H}
          fontSize={TAG_F}
          soldLabel={ui.shop.soldOut}
          dataAttr={{ 'data-shop-buy-gift': item.id }}
        />
      </div>
    );
  };

  const cardTile = (item: (typeof shop.cards)[number], scale: number, mobile: boolean) => {
    const affordable = !cardsLockedByAxiom && run.gold >= item.price && !item.sold;
    return (
      <div key={item.id} className="flex flex-col items-center gap-1.5">
        <div
          onClick={() => (mobile ? setInspect({ kind: 'card', id: item.id }) : affordable && onBuyCard(item.id))}
          className={`cursor-pointer transition-transform duration-150 ${mobile ? '' : 'hover:-translate-y-1.5'}`}
          style={{ filter: cardFilter(item.sold, affordable) }}
        >
          <CardView
            defId={item.defId}
            scale={scale}
            playable={affordable}
            disabled={false}
            showKeywords={!mobile}
            nativeTitle={false}
          />
        </div>
        <PriceTag
          price={item.price}
          sold={item.sold}
          affordable={affordable}
          onClick={() => onBuyCard(item.id)}
          width={TAG_W}
          height={TAG_H}
          fontSize={TAG_F}
          soldLabel={ui.shop.soldOut}
          dataAttr={{ 'data-shop-buy-price': true }}
        />
      </div>
    );
  };

  const axiomWarning = cardsLockedByAxiom ? (
    <div className="mb-1 border border-[#B45309] bg-[#FEF3C7] px-2 py-0.5 text-center text-[10px] font-bold text-[#92400E]">
      {isEn ? 'Card purchases locked (Axiom Draft).' : '公理契约：卡牌采购已锁定'}
    </div>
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
          ? 'h-12 w-full flex-row items-center justify-between gap-3 px-3'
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
        <span className={`flex flex-col ${mobile ? 'items-start' : 'items-center'}`}>
          <span className={`${mobile ? 'text-[12px]' : 'text-[14px]'} font-black text-[#181A1F]`}>
            {ui.shop.purgeBtnTitle}
          </span>
          <span className="font-mono-ui text-[10px] font-bold text-[#5B606B]">{purgeSub}</span>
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
        className={isCompact ? 'h-[32px]' : 'h-[36px]'}
      >
        <span
          className={`flex items-center gap-1.5 whitespace-nowrap font-black text-[#F0BE00] ${
            isCompact ? 'px-2.5 text-[11px]' : 'px-4 text-[12.5px] tracking-[0.06em]'
          }`}
        >
          <span>{ui.shop.leaveBtn}</span>
          <ArrowRight size={isCompact ? 12 : 14} />
        </span>
      </ArkFrame>
    </button>
  );

  const background = (
    <>
      <img
        src="/assets/bg/room_hub_corridor.webp"
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(245,239,224,0.82) 0%, rgba(250,246,236,0.72) 50%, rgba(245,239,224,0.92) 100%)',
        }}
      />
    </>
  );

  // ---------- inspect modal (mobile) ----------
  let modal: ReactNode = null;
  if (inspect) {
    const close = () => setInspect(null);
    let body: ReactNode = null;
    let buy: { price: number; sold: boolean; affordable: boolean; fn: () => void } | null = null;
    const modalScale = Math.min(0.78, (height * 0.55) / 356, (width - 64) / 240);
    if (inspect.kind === 'relic') {
      const item = shop.relics.find((x) => x.id === inspect.id);
      if (item) {
        body = (
          <div className="flex w-[min(300px,calc(100vw-64px))] flex-col items-center gap-2">
            <RelicBadge relicId={item.relicId} size={56} showTooltip={false} />
            <RelicDetail relicId={item.relicId} />
          </div>
        );
        buy = {
          price: item.price,
          sold: item.sold,
          affordable: run.gold >= item.price && !item.sold,
          fn: () => onBuyRelic(item.id),
        };
      }
    } else {
      const item =
        inspect.kind === 'card'
          ? shop.cards.find((x) => x.id === inspect.id)
          : giftItems.find((x) => x.id === inspect.id);
      if (item) {
        const affordable = !cardsLockedByAxiom && run.gold >= item.price && !item.sold;
        body = (
          <CardView
            defId={item.defId}
            scale={modalScale}
            playable={affordable}
            disabled={false}
            showKeywords={false}
            nativeTitle={false}
          />
        );
        buy = {
          price: item.price,
          sold: item.sold,
          affordable,
          fn: () => (inspect.kind === 'card' ? onBuyCard(item.id) : onBuyGift(item.id)),
        };
      }
    }
    if (body && buy) {
      const b = buy;
      modal = (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center overflow-hidden bg-[#181A1F]/45 p-4 backdrop-blur-xs"
          onClick={close}
        >
          <div
            className="flex max-h-full max-w-full flex-col items-center overflow-auto border-2 border-[#181A1F] bg-[#FAF6EC] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={close}
              aria-label={ui.common.close}
              className="touch-safe-button mb-1 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center self-end border border-[#181A1F]/30 bg-[#FFFDF8] text-[#181A1F]"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
            {body}
            <div className="mt-3 flex w-full items-center gap-2">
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
          </div>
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

  const purgeModal = purging && (
    <DeckModal
      title={ui.shop.purgeModalTitle}
      cards={run.deck}
      onSelectCard={(uid) => {
        onPurgeCard(uid);
        setPurging(false);
      }}
      onClose={() => setPurging(false)}
    />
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
      <div className="flex w-full items-start justify-center gap-[3px]">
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
        <RunTopBar run={run} title={ui.shop.topTitle} enTitle="PLUGIN MARKET" accentColor="#D97706" rightSlot={leaveBtn} />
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
                  {panel(purgeButton(true), { stroke: '#E04832' })}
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
                {panel(purgeButton(true), { stroke: '#E04832' })}
              </div>
            )}
          </FitStage>
        </main>
        {modal}
        {purgeModal}
      </div>
    );
  }

  // ---------- desktop: single non-scrolling page ----------
  const showPortrait = width >= 1100;
  const stageW = Math.min(Math.max(960, width - 48), 1280);
  const portraitW = width >= 1320 ? 360 : 300;
  const rightW = showPortrait ? stageW - portraitW - 20 : stageW;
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
      <RunTopBar run={run} title={ui.shop.topTitle} enTitle="PLUGIN MARKET" accentColor="#D97706" rightSlot={leaveBtn} />
      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-6 py-3">
        <FitStage enabled maxWidth={1280} className="h-full min-h-0">
          <div className="flex w-full items-end gap-5">
            {showPortrait && (
              <div
                className="relative flex h-[640px] shrink-0 items-end justify-center"
                style={{ width: portraitW }}
              >
                <svg
                  viewBox="0 0 320 100"
                  className="pointer-events-none absolute -bottom-2 w-[100%] opacity-90"
                  fill="none"
                >
                  <ellipse cx="160" cy="52" rx="146" ry="36" stroke="#2B303A" strokeWidth="3.2" strokeOpacity="0.45" />
                  <ellipse cx="160" cy="52" rx="116" ry="28" stroke="#F0BE00" strokeWidth="6" strokeDasharray="48 22 30 18" />
                  <ellipse cx="160" cy="52" rx="76" ry="18" stroke="#181A1F" strokeWidth="1.5" strokeDasharray="6 6" strokeOpacity="0.35" />
                </svg>
                <img
                  src={tCharacter(run.characterId).sprite}
                  alt={tCharacter(run.characterId).name}
                  draggable={false}
                  className="animate-float relative z-10 h-full w-auto max-w-none object-contain object-bottom drop-shadow-[0_18px_24px_rgba(24,26,31,0.2)]"
                />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              {panel(
                <div className="flex w-full flex-col items-center justify-center px-5 py-4">
                  {axiomWarning}
                  <div className="flex items-start justify-center" style={{ gap: desktopCardGap }}>
                    {shop.cards.map((item) => cardTile(item, desktopCardScale, false))}
                  </div>
                </div>
              )}
              <div className="flex w-full items-stretch gap-4">
                {giftItems.length > 0 &&
                  panel(
                    <div className="flex h-full w-full items-center justify-center gap-4 px-5 py-4">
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
                {panel(purgeButton(false), { stroke: '#E04832', className: 'w-[162px] shrink-0' })}
              </div>
            </div>
          </div>
        </FitStage>
      </main>
      {tooltip}
      {purgeModal}
    </div>
  );
}

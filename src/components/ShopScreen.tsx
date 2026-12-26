import { useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { DeckModal } from './DeckModal';
import { ShardIcon } from './EditorialDecor';
import { RelicBadge } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

/**
 * Redesigned Sunlit Arknights Shop Screen matching v4_02_shop_screen.png:
 * - Unified frosted cream top bar + yellow-obsidian "离开集市 ->" button.
 * - Left operator standing on sunlit floor reticle welcoming the player.
 * - Upper architectural card showcase rail with slanted matte-black & yellow price plaques.
 * - Lower split deck: Plugin Modules on left + Vermilion Purge Service Terminal on right.
 */
export function ShopScreen({
  run,
  onBuyCard,
  onBuyRelic,
  onPurgeCard,
  onLeave,
}: {
  run: RunState;
  onBuyCard: (itemId: string) => void;
  onBuyRelic: (itemId: string) => void;
  onPurgeCard: (cardUid: string) => void;
  onLeave: () => void;
}) {
  const { locale, ui, tCharacter, tRelic } = useI18n();
  const [purging, setPurging] = useState(false);
  if (!run.shop) return null;
  const char = tCharacter(run.characterId);
  const cardsLockedByAxiom = (run.blessings ?? []).some((b) => b.id === 'turing_axiom_draft');
  const displayPurgePrice = run.freeShopPurgeAvailable ? 0 : run.shop.purgePrice;

  return (
    <div className="ark-surface relative flex min-h-screen w-full flex-col overflow-hidden select-none">
      {/* Sunlit architectural supply gallery background */}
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

      <RunTopBar
        run={run}
        title={ui.shop.topTitle}
        enTitle="PLUGIN MARKET"
        accentColor="#D97706"
        rightSlot={
          <button
            onClick={onLeave}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 8, bl: 4 }}
              fill="#181A1F"
              stroke="#181A1F"
              strokeWidth={1.5}
              cornerAccent="yellow-br"
              className="h-[36px]"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap px-4 text-[12.5px] font-black tracking-[0.06em] text-[#F0BE00]">
                <span>{ui.shop.leaveBtn}</span>
                <ArrowRight size={14} />
              </span>
            </ArkFrame>
          </button>
        }
      />

      <main className="relative z-20 mx-auto flex w-full max-w-[1380px] flex-1 items-center px-4 py-5 md:px-7">
        <div className="grid w-full grid-cols-1 items-end gap-5 xl:grid-cols-12">
          {/* LEFT 3 COLS: Operator Portrait + Supply Gallery Stencil */}
          <div className="ark-enter-left hidden flex-col items-center justify-end xl:col-span-3 xl:flex">
            <div className="mb-2 self-start pl-2">
              <div className="flex items-center gap-1.5">
                <span className="h-[5px] w-10 bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[5px] w-3 bg-[#181A1F]" style={{ transform: 'skewX(-24deg)' }} />
              </div>
              <div className="mt-1.5 text-[26px] font-black tracking-[0.08em] text-[#181A1F]">
                {ui.shop.topTitle}
              </div>
              <div className="font-mono-ui text-[10px] font-bold tracking-[0.2em] text-[#5B606B]">
                IN-RUN SUPPLY TERMINAL
              </div>
            </div>

            <div className="relative flex h-[430px] w-full items-end justify-center">
              <svg
                viewBox="0 0 320 100"
                className="pointer-events-none absolute -bottom-3 w-[95%] opacity-90"
                fill="none"
              >
                <ellipse cx="160" cy="52" rx="146" ry="36" stroke="#2B303A" strokeWidth="3.2" strokeOpacity="0.45" />
                <ellipse cx="160" cy="52" rx="116" ry="28" stroke="#F0BE00" strokeWidth="6" strokeDasharray="48 22 30 18" />
                <ellipse cx="160" cy="52" rx="76" ry="18" stroke="#181A1F" strokeWidth="1.5" strokeDasharray="6 6" strokeOpacity="0.35" />
              </svg>
              <img
                src={char.sprite}
                alt={char.name}
                draggable={false}
                className="animate-float relative z-10 h-full w-auto object-contain object-bottom drop-shadow-[0_18px_24px_rgba(24,26,31,0.2)]"
              />
            </div>
          </div>

          {/* RIGHT 9 COLS: Card Showcase Shelf + Split Plugin Modules & Purge Station */}
          <div className="ark-enter-up ark-delay-1 flex flex-col gap-5 xl:col-span-9">
            {/* UPPER SHELF: 5 Prompt Cards with Slanted Obsidian/Gold Price Tags */}
            <ArkFrame
              chamfer={{ tl: 14, tr: 0, br: 14, bl: 0 }}
              fill="rgba(255,253,248,0.94)"
              stroke="#181A1F"
              strokeWidth={1.6}
              shadow="drop-shadow(0 14px 28px rgba(24,26,31,0.12))"
              className="w-full"
            >
              <div className="w-full px-5 pb-5 pt-4">
                <div className="mb-3.5 flex items-center justify-between border-b border-[#181A1F]/14 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-1.5 bg-[#F0BE00]" style={{ transform: 'skewX(-18deg)' }} />
                    <span className="text-sm font-black tracking-[0.08em] text-[#181A1F]">
                      {ui.shop.cardsShelfTitle}
                    </span>
                    <span className="font-mono-ui text-[10px] font-bold tracking-[0.18em] text-[#5B606B]">
                      // PROMPT CARDS
                    </span>
                  </div>
                  <span className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B]">
                    {ui.shop.clickToBuy}
                  </span>
                </div>

                <div className="flex flex-wrap items-end justify-center gap-4 lg:justify-between">
                  {cardsLockedByAxiom && (
                    <div className="w-full border border-[#B45309] bg-[#FEF3C7] px-3.5 py-2 text-xs font-bold text-[#92400E]">
                      {locale === 'en'
                        ? 'Axiom Draft Contract active: Card purchases are locked in Open Market.'
                        : '已签「极简公理契约」：开源集市卡牌采购已锁定，请通过战后选牌获取精炼卡牌。'}
                    </div>
                  )}
                  {run.shop.cards.map((item) => {
                    const affordable = !cardsLockedByAxiom && run.gold >= item.price && !item.sold;
                    return (
                      <div key={item.id} className="flex flex-col items-center gap-2.5">
                        <div
                          className={`transition-transform duration-150 ${
                            item.sold
                              ? 'opacity-25 grayscale'
                              : affordable
                                ? 'hover:-translate-y-1.5'
                                : 'opacity-70'
                          }`}
                        >
                          <CardView
                            defId={item.defId}
                            scale={0.65}
                            playable={affordable}
                            disabled={item.sold || !affordable}
                            onClick={() => affordable && onBuyCard(item.id)}
                          />
                        </div>

                        {/* Signature slanted matte-obsidian gold price bar (matches v4_02 prototype!) */}
                        <button
                          onClick={() => affordable && onBuyCard(item.id)}
                          disabled={!affordable}
                          className="group relative flex h-[30px] w-[122px] cursor-pointer items-center justify-center transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
                          style={{
                            backgroundColor: item.sold ? '#94A3B8' : affordable ? '#181A1F' : '#525866',
                            clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)',
                          }}
                        >
                          <span
                            className="absolute inset-y-0 left-0 w-2"
                            style={{ backgroundColor: item.sold ? '#CBD5E1' : '#F0BE00' }}
                          />
                          <span className="flex items-center gap-1.5 font-display text-[15px] font-bold text-[#FFFDF8]">
                            {!item.sold && <ShardIcon size={14} />}
                            <span>{item.sold ? ui.shop.soldOut : item.price}</span>
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ArkFrame>

            {/* LOWER SPLIT DECK: Plugin Modules (Left 8) + Purge Service Terminal (Right 4) */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              <ArkFrame
                chamfer={{ tl: 12, tr: 0, br: 12, bl: 0 }}
                fill="rgba(255,253,248,0.94)"
                stroke="#181A1F"
                strokeWidth={1.6}
                shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.11))"
                className="md:col-span-8"
              >
                <div className="w-full p-4">
                  <div className="mb-3 flex items-center gap-2 border-b border-[#181A1F]/14 pb-2">
                    <span className="h-3.5 w-1.5 bg-[#F0BE00]" style={{ transform: 'skewX(-18deg)' }} />
                    <span className="text-sm font-black tracking-[0.08em] text-[#181A1F]">
                      {ui.shop.pluginsShelfTitle}
                    </span>
                    <span className="font-mono-ui text-[10px] font-bold tracking-[0.18em] text-[#5B606B]">
                      // PLUGIN MODULES
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {run.shop.relics.map((item) => {
                      const r = tRelic(item.relicId);
                      const pal = RELIC_RARITY_COLOR[r.rarity];
                      const affordable = run.gold >= item.price && !item.sold;
                      return (
                        <button
                          key={item.id}
                          onClick={() => affordable && onBuyRelic(item.id)}
                          disabled={!affordable}
                          className="group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
                        >
                          <ArkFrame
                            chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                            fill={item.sold ? '#ECE7DA' : '#FAF6EC'}
                            stroke={r.rarity === 'boss' && !item.sold ? '#E04832' : 'rgba(24,26,31,0.34)'}
                            strokeWidth={r.rarity === 'boss' && !item.sold ? 1.6 : 1.3}
                            className="h-full w-full"
                          >
                            <div className="flex h-full w-full flex-col justify-between gap-2.5 p-3">
                              <div className="flex items-start gap-2.5">
                                <RelicBadge relicId={r.id} size={46} showTooltip={false} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <span className="truncate text-[13.5px] font-black text-[#181A1F]">
                                      {r.name}
                                    </span>
                                    <span
                                      className="border px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black"
                                      style={{
                                        backgroundColor: pal.bg,
                                        color: pal.text,
                                        borderColor: pal.border,
                                      }}
                                    >
                                      {ui.relicRarities[r.rarity]}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-[11px] leading-[1.45] text-[#4A4F5A]">
                                    {r.description}
                                  </p>
                                </div>
                              </div>

                              <div className="flex justify-end">
                                <span
                                  className="inline-flex h-[26px] items-center gap-1.5 px-4 font-display text-[14px] font-bold"
                                  style={{
                                    backgroundColor: item.sold ? '#94A3B8' : '#F0BE00',
                                    color: '#181A1F',
                                    clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
                                  }}
                                >
                                  {!item.sold && <ShardIcon size={13} />}
                                  <span>{item.sold ? ui.shop.equipped : ui.shop.priceGold(item.price)}</span>
                                </span>
                              </div>
                            </div>
                          </ArkFrame>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </ArkFrame>

              {/* RIGHT 4 COLS: Vermilion Weight Purge Service Station */}
              <ArkFrame
                chamfer={{ tl: 0, tr: 12, br: 0, bl: 12 }}
                fill="rgba(255,253,248,0.94)"
                stroke="#E04832"
                strokeWidth={1.7}
                shadow="drop-shadow(0 12px 24px rgba(224,72,50,0.14))"
                className="md:col-span-4"
              >
                <div className="flex h-full w-full flex-col justify-between p-4">
                  <div>
                    <div className="mb-3 flex items-center gap-2 border-b border-[#E04832]/20 pb-2">
                      <span className="h-3.5 w-1.5 bg-[#E04832]" style={{ transform: 'skewX(-18deg)' }} />
                      <span className="text-sm font-black tracking-[0.08em] text-[#181A1F]">
                        {ui.shop.purgeTitle}
                      </span>
                      <span className="font-mono-ui text-[10px] font-bold tracking-[0.16em] text-[#E04832]">
                        // PURGE
                      </span>
                    </div>
                    <p className="text-[12px] leading-relaxed text-[#4A4F5A]">
                      {ui.shop.purgeDesc}
                    </p>
                  </div>

                  <button
                    onClick={() => setPurging(true)}
                    disabled={
                      run.shop.purgeUsed ||
                      run.relics.includes('async_context_box') ||
                      run.gold < displayPurgePrice ||
                      run.deck.length <= 4
                    }
                    className="mt-4 flex w-full cursor-pointer items-center justify-between border-[1.6px] border-[#181A1F] bg-[#FFF1F0] px-4 py-3 text-left transition-all hover:bg-[#E04832] hover:text-[#FFFDF8] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <div className="flex items-center gap-2.5">
                      <Trash2 size={18} strokeWidth={2.3} />
                      <div>
                        <div className="text-[13.5px] font-black">{ui.shop.purgeBtnTitle}</div>
                        <div className="font-mono-ui text-[10px] font-bold opacity-75">
                          {run.relics.includes('async_context_box')
                            ? ui.shop.purgeLockedByBox
                            : run.shop.purgeUsed
                              ? ui.shop.purgeUsedSub
                              : run.freeShopPurgeAvailable
                                ? locale === 'en'
                                  ? 'FREE purge token ready!'
                                  : '天使轮特权：本次清理免费！'
                                : ui.shop.purgeDeckSub(run.deck.length)}
                        </div>
                      </div>
                    </div>
                    <span
                      className="flex items-center gap-1 bg-[#181A1F] px-3 py-1 font-display text-[14px] font-bold text-[#F0BE00]"
                      style={{ clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)' }}
                    >
                      <ShardIcon size={13} />
                      {run.shop.purgeUsed ? ui.shop.purgeUsedBadge : displayPurgePrice}
                    </span>
                  </button>
                </div>
              </ArkFrame>
            </div>
          </div>
        </div>
      </main>

      {purging && (
        <DeckModal
          title={ui.shop.purgeModalTitle}
          cards={run.deck}
          onSelectCard={(uid) => {
            onPurgeCard(uid);
            setPurging(false);
          }}
          onClose={() => setPurging(false)}
        />
      )}
    </div>
  );
}

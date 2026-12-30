import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getMaxHandSize } from '../battle';
import { AFFIXES } from '../data/affixes';
import { CARDS, getRewardPoolForCharacter, GIFT_CARD_IDS, resolveCard } from '../data/cards';
import { CUSTOM_CARD_ART_IDS } from '../data/customCardArt';
import { RELICS } from '../data/relics';
import {
  buildRewardForCoopPlayer,
  buyShopCard,
  buyShopGiftCard,
  CAMP_PRUNE_HP_COST,
  campDraftCard,
  campPruneCard,
  createInitialRun,
  enterMapNode,
  finalizeBattleIfEnded,
  getCampDraftChoices,
  loadRun,
  purgeShopCard,
  runBeginEndTurn,
  runPlayCard,
  saveRun,
} from '../run';
import type { RunState } from '../types';

function enterSpecificNode(seed: number, type: 'shop' | 'camp' | 'battle'): RunState {
  const base = createInitialRun('deepseek', seed);
  const origin = base.map.find((n) => n.floor === 0)!;
  const target = base.map.find((n) => n.floor === 1)!;
  const map = base.map.map((n) =>
    n.id === origin.id
      ? { ...n, nextIds: [target.id] }
      : n.id === target.id
        ? { ...n, type, bossId: type === 'battle' ? n.bossId : undefined }
        : n
  );
  const positioned: RunState = { ...base, currentNodeId: origin.id, map };
  return enterMapNode(positioned, target.id);
}

describe('Gift cards (kind=gift) — catalog, shop shelf & permanent consumable rules', () => {
  it('defines exactly 20 distinct gift-card consumables excluded from normal card rewards', () => {
    expect(GIFT_CARD_IDS).toHaveLength(20);
    expect(new Set(GIFT_CARD_IDS).size).toBe(20);
    const pool = getRewardPoolForCharacter('deepseek');

    for (const id of GIFT_CARD_IDS) {
      const def = CARDS[id];
      expect(def, `gift def ${id} in CARDS`).toBeDefined();
      expect(def.kind).toBe('gift');
      expect(def.rarity).toBe('special');
      expect(def.giftCard).toBe(true);
      expect(def.isToken).toBe(true);
      expect(def.owner).toBe('neutral');
      expect(typeof def.shopPrice).toBe('number');
      expect(def.shopPrice!).toBeGreaterThanOrEqual(10);
      expect(def.shopPrice!).toBeLessThanOrEqual(30);
      expect(def.upgrade).toBeUndefined();
      expect(def.effects.length).toBeGreaterThan(0);
      expect(pool.includes(id)).toBe(false);

      const resolved = resolveCard({ uid: `r_${id}`, defId: id, upgraded: false });
      expect(resolved.giftCard).toBe(true);
      expect(resolved.kind).toBe('gift');
    }

    expect(CARDS.gift_game_topup.cost).toBe(0);
    expect(CARDS.gift_supermarket.cost).toBe(1);
  });

  it('shop generates exactly 2 distinct unsold gift items in its own shelf without touching the 5 prompt cards', () => {
    for (const seed of [11, 22, 33, 44]) {
      const s = enterSpecificNode(seed, 'shop');
      expect(s.phase).toBe('shop');
      expect(s.shop).not.toBeNull();
      expect(s.shop!.cards).toHaveLength(5);
      const gifts = s.shop!.giftCards ?? [];
      expect(gifts).toHaveLength(2);
      expect(new Set(gifts.map((g) => g.defId)).size).toBe(2);
      for (const g of gifts) {
        expect(GIFT_CARD_IDS).toContain(g.defId);
        expect(g.sold).toBe(false);
        expect(g.price).toBeGreaterThan(0);
      }
    }
  });

  it('buyShopGiftCard spends gold, adds card to run deck, marks sold, and obeys locks/VIP discount', () => {
    const base = enterSpecificNode(101, 'shop');
    const rich: RunState = { ...base, gold: 500 };
    const target = rich.shop!.giftCards![0];
    const bought = buyShopGiftCard(rich, target.id);
    expect(bought.gold).toBe(500 - target.price);
    expect(bought.deck.length).toBe(rich.deck.length + 1);
    expect(bought.deck.some((c) => c.defId === target.defId)).toBe(true);
    expect(bought.shop!.giftCards!.find((g) => g.id === target.id)!.sold).toBe(true);

    const boughtTwice = buyShopGiftCard(bought, target.id);
    expect(boughtTwice.gold).toBe(bought.gold);
    expect(boughtTwice.deck.length).toBe(bought.deck.length);

    // Market Ban Worm virus plugin locks shop card purchases including gift cards
    const axiom: RunState = {
      ...rich,
      relics: [...rich.relics, 'turing_axiom_draft', 'virus_market_ban'],
    };
    const locked = buyShopGiftCard(axiom, axiom.shop!.giftCards![0].id);
    expect(locked.deck.length).toBe(axiom.deck.length);
    expect(locked.gold).toBe(axiom.gold);

    // VIP key grants 15% cashback (capped at +35G) when entering shop, camp, or event nodes
    const baseVipRun = createInitialRun('deepseek', 202);
    const origin = baseVipRun.map.find((n) => n.floor === 0)!;
    const targetNode = baseVipRun.map.find((n) => n.floor === 1)!;
    const mapped = baseVipRun.map.map((n) =>
      n.id === origin.id
        ? { ...n, nextIds: [targetNode.id] }
        : n.id === targetNode.id
          ? { ...n, type: 'shop' as const }
          : n
    );
    const vipShop = enterMapNode(
      { ...baseVipRun, gold: 100, relics: ['vip_api_key'], currentNodeId: origin.id, map: mapped },
      targetNode.id
    );
    expect(vipShop.gold).toBe(100);
    for (const g of vipShop.shop!.giftCards!) {
      expect(g.price).toBeGreaterThanOrEqual(10);
      expect(g.price).toBeLessThanOrEqual(30);
      expect(Math.abs(g.price - CARDS[g.defId].shopPrice!)).toBeLessThanOrEqual(2);
    }

    // Every 3rd item purchased per Market visit while owning VIP key is free
    let shopWithVipOwned: RunState = {
      ...rich,
      gold: 1000,
      relics: [...rich.relics, 'vip_api_key'],
      shop: { ...rich.shop!, purchasesThisVisit: 0 },
    };
    const gift0 = shopWithVipOwned.shop!.giftCards![0];
    const gift1 = shopWithVipOwned.shop!.giftCards![1];
    const card0 = shopWithVipOwned.shop!.cards[0];
    shopWithVipOwned = buyShopGiftCard(shopWithVipOwned, gift0.id); // 1st paid
    shopWithVipOwned = buyShopGiftCard(shopWithVipOwned, gift1.id); // 2nd paid
    const goldBefore3rd = shopWithVipOwned.gold;
    shopWithVipOwned = buyShopCard(shopWithVipOwned, card0.id); // 3rd FREE!
    expect(shopWithVipOwned.gold).toBe(goldBefore3rd);
    expect(shopWithVipOwned.shop?.purchasesThisVisit).toBe(3);
  });

  it('shop pricing matches new ranges with seeded variance, escalating purge cost, and zero mythics in shop/loot pools', () => {
    const giftPricesByDef = new Map<string, Set<number>>();
    const cardPricesByRarity = new Map<string, Set<number>>();
    const relicPricesByRarity = new Map<string, Set<number>>();
    const affixPrices = new Set<number>();

    const pool = getRewardPoolForCharacter('deepseek');
    expect(pool.some((id) => CARDS[id].rarity === 'mythic')).toBe(false);

    for (let seed = 1; seed <= 30; seed++) {
      const s = enterSpecificNode(seed * 97, 'shop');
      const shop = s.shop!;
      expect(shop.purgePrice).toBe(50);

      for (const c of shop.cards) {
        const rarity = CARDS[c.defId].rarity;
        expect(rarity).not.toBe('mythic');
        expect(c.price).toBeGreaterThanOrEqual(50);
        expect(c.price).toBeLessThanOrEqual(100);
        if (rarity === 'common') expect(c.price).toBeLessThanOrEqual(58);
        else if (rarity === 'rare') {
          expect(c.price).toBeGreaterThanOrEqual(62);
          expect(c.price).toBeLessThanOrEqual(72);
        } else if (rarity === 'epic') {
          expect(c.price).toBeGreaterThanOrEqual(76);
          expect(c.price).toBeLessThanOrEqual(86);
        } else if (rarity === 'legendary') {
          expect(c.price).toBeGreaterThanOrEqual(90);
          expect(c.price).toBeLessThanOrEqual(100);
        }
        if (!cardPricesByRarity.has(rarity)) cardPricesByRarity.set(rarity, new Set());
        cardPricesByRarity.get(rarity)!.add(c.price);
      }

      for (const g of shop.giftCards ?? []) {
        const base = CARDS[g.defId].shopPrice!;
        expect(g.price).toBeGreaterThanOrEqual(10);
        expect(g.price).toBeLessThanOrEqual(30);
        expect(Math.abs(g.price - base)).toBeLessThanOrEqual(2);
        if (!giftPricesByDef.has(g.defId)) giftPricesByDef.set(g.defId, new Set());
        giftPricesByDef.get(g.defId)!.add(g.price);
      }

      for (const r of shop.relics) {
        const rarity = RELICS[r.relicId].rarity;
        expect(r.price).toBeGreaterThanOrEqual(150);
        expect(r.price).toBeLessThanOrEqual(350);
        if (rarity === 'common') expect(r.price).toBeLessThanOrEqual(185);
        else if (rarity === 'shop') {
          expect(r.price).toBeGreaterThanOrEqual(190);
          expect(r.price).toBeLessThanOrEqual(230);
        } else if (rarity === 'rare') {
          expect(r.price).toBeGreaterThanOrEqual(235);
          expect(r.price).toBeLessThanOrEqual(285);
        } else if (rarity === 'boss') {
          expect(r.price).toBeGreaterThanOrEqual(300);
          expect(r.price).toBeLessThanOrEqual(350);
        }
        if (!relicPricesByRarity.has(rarity)) relicPricesByRarity.set(rarity, new Set());
        relicPricesByRarity.get(rarity)!.add(r.price);
      }

      if (shop.affixOffer) {
        const af = AFFIXES[shop.affixOffer.affixId];
        expect(shop.affixOffer.price).toBeGreaterThanOrEqual(50);
        expect(shop.affixOffer.price).toBeLessThanOrEqual(150);
        expect(Math.abs(shop.affixOffer.price - af.shopPrice)).toBeLessThanOrEqual(5);
        affixPrices.add(shop.affixOffer.price);
      }

      // Check post-battle rewards (normal / elite / boss / co-op) never roll mythic cards
      const base = createInitialRun('deepseek', seed * 131);
      for (const nodeType of ['battle', 'elite', 'boss'] as const) {
        const rw = buildRewardForCoopPlayer(base, nodeType, 2);
        for (const cid of rw.reward.cardChoices) {
          expect(CARDS[cid].rarity).not.toBe('mythic');
        }
      }
    }

    // Confirm seeded variance actually fluctuates prices across seeds
    expect([...cardPricesByRarity.values()].some((set) => set.size > 1)).toBe(true);
    expect([...relicPricesByRarity.values()].some((set) => set.size > 1)).toBe(true);
    expect(affixPrices.size).toBeGreaterThan(1);

    // Escalating purge price across shops: 50 -> 75 -> 100, persisted via saveRun/loadRun
    const visitShop = (r: RunState): RunState => {
      const origin = r.map.find((n) => n.floor === 0)!;
      const target = r.map.find((n) => n.floor === 1)!;
      const map = r.map.map((n) =>
        n.id === origin.id
          ? { ...n, nextIds: [target.id] }
          : n.id === target.id
            ? { ...n, type: 'shop' as const, bossId: undefined }
            : n
      );
      return enterMapNode({ ...r, currentNodeId: origin.id, map }, target.id);
    };

    let run = { ...createInitialRun('deepseek', 777), gold: 500 };
    run = visitShop(run);
    expect(run.shop!.purgePrice).toBe(50);
    run = purgeShopCard(run, run.deck[0].uid);
    expect(run.shopPurgeCount).toBe(1);
    expect(run.gold).toBe(450);

    saveRun(run);
    const reloaded = loadRun();
    expect(reloaded?.shopPurgeCount).toBe(1);

    run = visitShop(reloaded ?? run);
    expect(run.shop!.purgePrice).toBe(75);
    run = purgeShopCard(run, run.deck[0].uid);
    expect(run.shopPurgeCount).toBe(2);
    expect(run.gold).toBe(375);

    run = visitShop(run);
    expect(run.shop!.purgePrice).toBe(100);
  });

  it('playing a gift card consumes it from run.deck immediately, bypasses open-source keep & enemy thorns', () => {
    const giftInst = { uid: 'gift_play_1', defId: 'gift_game_topup', upgraded: false };
    let cleanBase = createInitialRun('deepseek', 303);
    cleanBase = { ...cleanBase, deck: [...cleanBase.deck, giftInst] };
    const origin = cleanBase.map.find((n) => n.floor === 0)!;
    const bNode = cleanBase.map.find((n) => n.floor === 1)!;
    const map = cleanBase.map.map((n) =>
      n.id === origin.id
        ? { ...n, nextIds: [bNode.id] }
        : n.id === bNode.id
          ? { ...n, type: 'battle' as const }
          : n
    );
    cleanBase = enterMapNode({ ...cleanBase, currentNodeId: origin.id, map }, bNode.id);

    const b = cleanBase.battle!;
    const p0 = b.players[0];
    const giftInBattle = [...p0.drawPile, ...p0.hand].find((c) => c.uid === 'gift_play_1')!;
    expect(giftInBattle).toBeDefined();

    const hand = [giftInBattle, ...p0.hand.filter((c) => c.uid !== 'gift_play_1')].slice(0, 6);
    const drawPile = [
      ...p0.drawPile.filter((c) => c.uid !== 'gift_play_1'),
      ...p0.hand.filter((c) => c.uid !== 'gift_play_1' && !hand.some((h) => h.uid === c.uid)),
    ];
    const enemies = b.enemies.map((e, idx) =>
      idx === 0
        ? { ...e, hp: 60, maxHp: 60, block: 0, thorns: 5, traits: [], alive: true }
        : e
    );
    const targetEnemy = enemies[0];
    const prepared: RunState = {
      ...cleanBase,
      battle: {
        ...b,
        enemies,
        players: [
          {
            ...p0,
            energy: 3,
            hand,
            drawPile,
            powers: { ...p0.powers, allCardsOpenSourced: true },
          },
        ],
      },
    };
    const pHpBefore = prepared.battle!.players[0].hp;

    // deferEndScreen = true matches App.tsx live battle flow
    const after = runPlayCard(prepared, 'gift_play_1', targetEnemy.uid, true);
    const ap = after.battle!.players[0];
    const afterEnemy = after.battle!.enemies.find((e) => e.uid === targetEnemy.uid)!;

    expect(after.phase).toBe('battle');
    expect(afterEnemy.hp).toBe(30); // 60 - 30
    expect(ap.hp).toBe(pHpBefore); // gift kind does not trigger enemy thorns counterattack

    // Immediately removed from run deck, placed in exhaustPile marked consumed
    expect(after.deck.some((c) => c.uid === 'gift_play_1')).toBe(false);
    const exhausted = ap.exhaustPile.find((c) => c.uid === 'gift_play_1');
    expect(exhausted).toBeDefined();
    expect(exhausted!.consumed).toBe(true);
    expect(exhausted!.openSourced).toBe(false);
    expect(ap.discardPile.some((c) => c.uid === 'gift_play_1')).toBe(false);
    expect(ap.hand.some((c) => c.uid === 'gift_play_1')).toBe(false);

    // Survives battle-end finalization still absent from run.deck
    const won: RunState = {
      ...after,
      battle: { ...after.battle!, status: 'victory', enemies: after.battle!.enemies.map((e) => ({ ...e, alive: false, hp: 0 })) },
    };
    const finalized = finalizeBattleIfEnded(won);
    expect(finalized.deck.some((c) => c.uid === 'gift_play_1')).toBe(false);
  });

  it('unplayed gift cards (discarded at end of turn) remain in run.deck after battle victory', () => {
    let base = createInitialRun('deepseek', 404);
    const giftInst = { uid: 'gift_keep_1', defId: 'gift_gym_pass', upgraded: false };
    base = { ...base, deck: [...base.deck, giftInst] };
    const origin = base.map.find((n) => n.floor === 0)!;
    const bNode = base.map.find((n) => n.floor === 1)!;
    const map = base.map.map((n) =>
      n.id === origin.id
        ? { ...n, nextIds: [bNode.id] }
        : n.id === bNode.id
          ? { ...n, type: 'battle' as const }
          : n
    );
    base = enterMapNode({ ...base, currentNodeId: origin.id, map }, bNode.id);
    const b = base.battle!;
    const giftInBattle = [...b.players[0].drawPile, ...b.players[0].hand].find((c) => c.uid === 'gift_keep_1')!;
    const inHandRun: RunState = {
      ...base,
      battle: {
        ...b,
        players: [
          {
            ...b.players[0],
            hand: [giftInBattle, ...b.players[0].hand.filter((c) => c.uid !== 'gift_keep_1')],
            drawPile: b.players[0].drawPile.filter((c) => c.uid !== 'gift_keep_1'),
          },
        ],
      },
    };
    const ended = runBeginEndTurn(inHandRun, true);
    expect(ended.battle!.players[0].exhaustPile.some((c) => c.uid === 'gift_keep_1')).toBe(false);
    const won = finalizeBattleIfEnded({
      ...ended,
      battle: {
        ...ended.battle!,
        status: 'victory',
        enemies: ended.battle!.enemies.map((e) => ({ ...e, alive: false, hp: 0 })),
      },
    });
    expect(won.deck.some((c) => c.uid === 'gift_keep_1')).toBe(true);
  });

  it('signature gift effects refill hand to limit and energy to max, and remove themselves', () => {
    let base = createInitialRun('deepseek', 505);
    const refill = { uid: 'g_refill', defId: 'gift_supermarket', upgraded: false };
    base = { ...base, deck: [...base.deck, refill] };
    const origin = base.map.find((n) => n.floor === 0)!;
    const bNode = base.map.find((n) => n.floor === 1)!;
    const map = base.map.map((n) =>
      n.id === origin.id
        ? { ...n, nextIds: [bNode.id] }
        : n.id === bNode.id
          ? { ...n, type: 'battle' as const }
          : n
    );
    const battleRun = enterMapNode({ ...base, currentNodeId: origin.id, map }, bNode.id);
    const b = battleRun.battle!;
    const p = b.players[0];
    const refCard = [...p.drawPile, ...p.hand].find((c) => c.uid === 'g_refill')!;

    const refillRun: RunState = {
      ...battleRun,
      battle: {
        ...b,
        players: [
          {
            ...p,
            energy: 3,
            hand: [refCard],
            drawPile: [...p.drawPile.filter((c) => c.uid !== 'g_refill'), ...p.hand.filter((c) => c.uid !== 'g_refill'), ...Array.from({ length: 8 }, (_, i) => ({ uid: `extra_${i}`, defId: 'ds_whale_leap', upgraded: false }))],
          },
        ],
      },
    };
    const maxHand = getMaxHandSize(refillRun.battle!.players[0]);
    const afterRefill = runPlayCard(refillRun, 'g_refill', undefined, true);
    expect(afterRefill.battle!.players[0].hand.length).toBe(maxHand);
    expect(afterRefill.battle!.players[0].hand.some((c) => c.uid === 'g_refill')).toBe(false);
    expect(afterRefill.deck.some((c) => c.uid === 'g_refill')).toBe(false);

    const quota = { uid: 'g_quota', defId: 'gift_quota_reset', upgraded: false };
    const quotaSetup: RunState = {
      ...battleRun,
      deck: [...battleRun.deck, quota],
      battle: {
        ...b,
        players: [
          {
            ...p,
            energy: 0,
            maxEnergy: 4,
            hand: [quota],
            drawPile: [],
          },
        ],
      },
    };
    const afterQuota = runPlayCard(quotaSetup, 'g_quota', undefined, true);
    expect(afterQuota.battle!.players[0].energy).toBe(4);
    expect(afterQuota.deck.some((c) => c.uid === 'g_quota')).toBe(false);
  });

  it('verifies all 20 gift card bespoke art files, opened crate art, and camp art exist and executes revised gift card effects cleanly', () => {
    const artDir = path.resolve(process.cwd(), 'public/assets/cards/art');
    expect(GIFT_CARD_IDS.length).toBe(20);
    for (const id of GIFT_CARD_IDS) {
      expect(CUSTOM_CARD_ART_IDS.has(id), `missing ${id} in CUSTOM_CARD_ART_IDS`).toBe(true);
      const filePath = path.join(artDir, `${id}.webp`);
      expect(fs.existsSync(filePath), `missing bespoke art file ${filePath}`).toBe(true);
    }
    for (const crateFile of [
      'supply_crate.webp',
      'supply_crate_open.webp',
      'supply_crate_vault.webp',
      'supply_crate_vault_open.webp',
      'supply_crate_obsidian.webp',
      'supply_crate_obsidian_open.webp',
      'supply_crate_archive.webp',
      'supply_crate_archive_open.webp',
    ]) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/decor', crateFile)),
        `missing treasure chest art ${crateFile}`
      ).toBe(true);
    }
    for (const campFile of ['camp_rest.webp', 'camp_upgrade.webp', 'camp_prune.webp', 'camp_draft.webp']) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/camp', campFile)),
        `missing camp art ${campFile}`
      ).toBe(true);
    }
    for (const cpFile of [
      'cp_prune.webp',
      'cp_upgrade.webp',
      'cp_gold.webp',
      'cp_open.webp',
      'cp_protocol.webp',
      'cp_overclock.webp',
      'cp_overheat.webp',
      'cp_mythic.webp',
      'cp_relic.webp',
    ]) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/checkpoint', cpFile)),
        `missing checkpoint art ${cpFile}`
      ).toBe(true);
    }
    for (const dsPose of [
      'deepseek_victory.webp',
      'deepseek_defeat.webp',
      'deepseek_battle.webp',
      'deepseek_shop.webp',
      'deepseek_camp.webp',
      'deepseek_portrait.webp',
    ]) {
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/characters', dsPose)),
        `missing DeepSeek pose sprite ${dsPose}`
      ).toBe(true);
    }

    const setupWithGift = (defId: string, uid: string, hp = 50, maxHp = 76) => {
      let base = createInitialRun('deepseek', 909);
      const gift = { uid, defId, upgraded: false };
      base = { ...base, hp, maxHp, deck: [...base.deck, gift] };
      const origin = base.map.find((n) => n.floor === 0)!;
      const bNode = base.map.find((n) => n.floor === 1)!;
      const map = base.map.map((n) =>
        n.id === origin.id
          ? { ...n, nextIds: [bNode.id] }
          : n.id === bNode.id
            ? { ...n, type: 'battle' as const }
            : n
      );
      const run = enterMapNode({ ...base, currentNodeId: origin.id, map }, bNode.id);
      const b = run.battle!;
      const p = b.players[0];
      const inBattle = [...p.drawPile, ...p.hand].find((c) => c.uid === uid)!;
      const rest = [...p.drawPile, ...p.hand].filter((c) => c.uid !== uid);
      return {
        ...run,
        battle: {
          ...b,
          players: [
            {
              ...p,
              hp,
              maxHp,
              energy: 3,
              block: 0,
              hand: [inBattle],
              drawPile: rest,
            },
          ],
        },
      };
    };

    // Bookstore Gift Card: draw cost reduction -1 this turn + draw 3
    const bookRun = setupWithGift('gift_closure_order', 'g_book');
    const afterBook = runPlayCard(bookRun, 'g_book', undefined, true);
    expect(afterBook.battle!.players[0].drawCostReduceThisTurn).toBeGreaterThanOrEqual(1);
    expect(afterBook.battle!.players[0].hand.length).toBe(3);
    expect(afterBook.deck.some((c) => c.uid === 'g_book')).toBe(false);

    // Milk Tea Gift Card: heal 16 + block 16
    const teaRun = setupWithGift('gift_self_defense', 'g_tea', 50, 76);
    const afterTea = runPlayCard(teaRun, 'g_tea', undefined, true);
    expect(afterTea.battle!.players[0].hp).toBe(66);
    expect(afterTea.battle!.players[0].block).toBe(16);
    expect(afterTea.deck.some((c) => c.uid === 'g_tea')).toBe(false);

    // VIP Trial Pass: base 1-cost cards cost 0 this turn + draw 2
    const vipRun = setupWithGift('gift_repost_like', 'g_vip');
    const afterVip = runPlayCard(vipRun, 'g_vip', undefined, true);
    expect(afterVip.battle!.players[0].zeroCostOnesThisTurn).toBe(true);
    expect(afterVip.battle!.players[0].hand.length).toBe(2);
    expect(afterVip.deck.some((c) => c.uid === 'g_vip')).toBe(false);
  });
});

describe('Camp 微调 4-option tradeoffs', () => {
  it('campPruneCard removes a chosen card for 8 HP, requires HP > 8, and locks campDone', () => {
    const base = createInitialRun('deepseek', 606);
    const camp: RunState = { ...base, phase: 'camp', hp: 40, campDone: false };
    const uid = camp.deck[2].uid;
    expect(CAMP_PRUNE_HP_COST).toBe(8);

    const pruned = campPruneCard(camp, uid);
    expect(pruned.hp).toBe(32);
    expect(pruned.deck.length).toBe(camp.deck.length - 1);
    expect(pruned.deck.some((c) => c.uid === uid)).toBe(false);
    expect(pruned.campDone).toBe(true);

    // Cannot perform a second camp operation after done
    const afterSecond = campPruneCard(pruned, pruned.deck[0].uid);
    expect(afterSecond.deck.length).toBe(pruned.deck.length);

    // Guard at HP <= 8 (never lethal)
    const lowHp = campPruneCard({ ...camp, hp: 8 }, uid);
    expect(lowHp.hp).toBe(8);
    expect(lowHp.deck.length).toBe(camp.deck.length);
    expect(lowHp.campDone).toBe(false);

    // HP 9 -> drops to 1, survives
    const tight = campPruneCard({ ...camp, hp: 9 }, uid);
    expect(tight.hp).toBe(1);
    expect(tight.campDone).toBe(true);
  });

  it('camp pre-rolls 3 draft choices on entry and campDraftCard adds 1 chosen card once', () => {
    const entered = enterSpecificNode(707, 'camp');
    expect(entered.phase).toBe('camp');
    const choices = getCampDraftChoices(entered);
    expect(choices).toHaveLength(3);
    expect(new Set(choices).size).toBe(3);
    expect(entered.campCardChoices).toEqual(choices);
    for (const id of choices) {
      expect(GIFT_CARD_IDS).not.toContain(id);
    }

    const invalid = campDraftCard(entered, 'not_a_real_card');
    expect(invalid.deck.length).toBe(entered.deck.length);
    expect(invalid.campDone).toBe(false);

    const pickedId = choices[1];
    const drafted = campDraftCard(entered, pickedId);
    expect(drafted.deck.length).toBe(entered.deck.length + 1);
    expect(drafted.deck.filter((c) => c.defId === pickedId).length).toBe(
      entered.deck.filter((c) => c.defId === pickedId).length + 1
    );
    expect(drafted.campDone).toBe(true);

    const after = campDraftCard(drafted, choices[0]);
    expect(after.deck.length).toBe(drafted.deck.length);
  });

  it('legacy camp saves without pre-rolled campCardChoices get a deterministic 3-card draft fallback', () => {
    const base = createInitialRun('deepseek', 808);
    const legacyCamp: RunState = { ...base, phase: 'camp', campCardChoices: undefined };
    const c1 = getCampDraftChoices(legacyCamp);
    const c2 = getCampDraftChoices(legacyCamp);
    expect(c1).toHaveLength(3);
    expect(c1).toEqual(c2);
    const picked = campDraftCard(legacyCamp, c1[0]);
    expect(picked.campDone).toBe(true);
    expect(picked.deck.some((c) => c.defId === c1[0])).toBe(true);
  });
});

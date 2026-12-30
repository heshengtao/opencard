import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildCardStatusBadges, CardDetailPanels, CardView } from '../../components/CardView';
import { extractCardKeywords } from '../data/keywords';
import { localizeResolvedCard } from '../../i18n';
import {
  endPlayerTurn,
  getCardEffectiveCost,
  playCard,
  previewCardDamage,
  startBattle,
} from '../battle';
import {
  AFFIXES,
  ALL_AFFIX_IDS,
  attachAffixToCard,
  canAttachAffixToCard,
  getEffectiveCardAffixes,
  hasUnlimitedAffixSlots,
  MAX_DEFAULT_CARD_AFFIXES,
} from '../data/affixes';
import { resolveCard } from '../data/cards';
import { CHECKPOINT_OPTIONS } from '../data/checkpoints';
import { KEYWORDS } from '../data/keywords';
import {
  applyEventOutcomePayload,
  applyShopAffixToCard,
  buyShopCard,
  chooseCheckpointOption,
  createInitialRun,
  enterMapNode,
  pickRewardCard,
  resolvePendingRelicDeckPicker,
} from '../run';
import type { CardInstance, RunState } from '../types';

describe('Neutral keyword 词条 (Affix) — 31-sticker system', () => {
  it('defines exact 1/2/4/8/16 rarity pyramid (31 total) with full ZH/EN copy and keyword entry', () => {
    expect(ALL_AFFIX_IDS.length).toBe(31);
    const byRarity = (r: string) => ALL_AFFIX_IDS.filter((id) => AFFIXES[id].rarity === r);
    expect(byRarity('mythic')).toHaveLength(1);
    expect(byRarity('legendary')).toHaveLength(2);
    expect(byRarity('epic')).toHaveLength(4);
    expect(byRarity('rare')).toHaveLength(8);
    expect(byRarity('common')).toHaveLength(16);
    expect(AFFIXES.affix_overclock_limit.name).toBe('极限超频');
    for (const id of ALL_AFFIX_IDS) {
      const a = AFFIXES[id];
      expect(a.badge && a.badgeEn && a.name && a.nameEn && a.description && a.descriptionEn).toBeTruthy();
    }
    expect(KEYWORDS.some((k) => k.id === 'affix' && k.term === '词条' && k.owner === 'neutral')).toBe(true);
  });

  it('enforces default 2-affix cap, rejects duplicates/status/gift, and M1 unlocks unlimited unique affixes even when full', () => {
    expect(MAX_DEFAULT_CARD_AFFIXES).toBe(2);
    const statusCard: CardInstance = { uid: 's1', defId: 'ds_busy_token', upgraded: false };
    expect(canAttachAffixToCard(statusCard, 'affix_fortify')).toBe(false);
    const giftCard: CardInstance = { uid: 'g1', defId: 'gift_game_topup', upgraded: false };
    expect(canAttachAffixToCard(giftCard, 'affix_fortify')).toBe(false);

    let card: CardInstance = { uid: 'c1', defId: 'ds_whale_leap', upgraded: false };
    card = attachAffixToCard(card, 'affix_fortify');
    expect(canAttachAffixToCard(card, 'affix_fortify')).toBe(false); // duplicate rejected
    card = attachAffixToCard(card, 'affix_sharp');
    expect(canAttachAffixToCard(card, 'affix_splash')).toBe(false); // capped at 2!
    // M1 Limitless Overclock can still be attached even when full!
    expect(canAttachAffixToCard(card, 'affix_overclock_limit')).toBe(true);
    card = attachAffixToCard(card, 'affix_overclock_limit');
    expect(hasUnlimitedAffixSlots(card)).toBe(true);

    // Now stack 8 more unique affixes onto the same card!
    const extras = [
      'affix_double',
      'affix_zero_cost',
      'affix_mirror',
      'affix_guardrail',
      'affix_quick_draw',
      'affix_recharge',
      'affix_thermal',
      'affix_system',
    ] as const;
    for (const id of extras) {
      expect(canAttachAffixToCard(card, id)).toBe(true);
      card = attachAffixToCard(card, id);
    }
    expect(getEffectiveCardAffixes(card).length).toBe(11);
    expect(resolveCard(card).cost).toBe(0);
    expect(resolveCard(card).innate).toBe(true);
    expect(resolveCard(card).doubleEffect).toBe(true);
  });

  it('executes Legendary (double, 0-cost), Epic (mirror, guardrail, top_deck, stun), Rare & Common affixes with anti-loop caps', () => {
    let mega: CardInstance = {
      uid: 'm1',
      defId: 'ds_whale_leap',
      upgraded: false,
      affixes: [
        'affix_overclock_limit',
        'affix_double',
        'affix_zero_cost',
        'affix_mirror',
        'affix_guardrail',
        'affix_top_deck',
        'affix_stun',
        'affix_quick_draw',
        'affix_recharge',
        'affix_pierce',
        'affix_vampire',
        'affix_gold_rush',
        'affix_grow',
        'affix_sharp',
        'affix_fortify',
        'affix_splash',
        'affix_thorns',
        'affix_thermal',
        'affix_expose',
        'affix_focus',
        'affix_prefetch',
        'affix_smooth',
      ],
    };

    let b = startBattle({
      seed: 501,
      rngState: 501,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 50,
      maxHp: 76,
      baseEnergy: 3,
      deck: [mega, { uid: 'd1', defId: 'ds_deep_dive', upgraded: false }, { uid: 'd2', defId: 'ds_deep_dive', upgraded: false }],
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], hp: 100, maxHp: 100, block: 10, traits: [] }] };
    // N4 prefetch triggered on Turn 1 draw (+3 Armor)
    expect(b.players[0].block).toBe(3);
    expect(getCardEffectiveCost(b.players[0], resolveCard(mega))).toBe(0);
    // N5 sharp (+3) adds to preview damage
    expect(previewCardDamage(b.players[0], resolveCard(mega))).toBe(9);

    b = playCard(b, 'm1', b.enemies[0].uid).battle;
    expect(b.players[0].negateHits).toBe(1); // E2 guardrail
    expect(b.enemies[0].stunned).toBe(true); // E4 stun
    expect(b.bonusGoldEarned).toBe(8); // R7 gold rush
    expect(b.players[0].hp).toBe(53); // R6 vampire (+3 HP)
    expect(b.players[0].energy).toBe(4); // L2 0-cost + R3 recharge (+1E)
    expect(b.players[0].thornsThisTurn).toBe(3); // N8 thorns
    expect(b.players[0].block).toBe(6); // N4 prefetch 3 + N6 fortify 3
    expect(b.players[0].drawPile[0]?.uid).toBe('m1'); // E3 top_deck
    expect(b.players[0].hand.some((c) => c.tempExhaust && c.defId === 'ds_whale_leap')).toBe(true); // E1 mirror
    expect(b.players[0].affixGrowthByUid?.['m1']).toBe(2); // R8 growth
    expect(b.enemies[0].exposeBonus).toBe(1); // N13 expose
    expect(b.enemies[0].attentionStacks).toBe(1); // N14 focus
    expect(b.enemies[0].elements?.thermal).toBeGreaterThanOrEqual(1); // N9 thermal
    expect(b.enemies[0].block).toBe(8); // R4 pierce ignored block on direct hits; N7 splash 2 hit block

    // Replay m1: once-per-battle triggers do NOT re-trigger, E3 top_deck capped at 1/turn
    b = { ...b, players: [{ ...b.players[0], hand: [b.players[0].drawPile.shift()!, ...b.players[0].hand] }] };
    b = playCard(b, 'm1', b.enemies[0].uid).battle;
    expect(b.bonusGoldEarned).toBe(8); // still 8 (not 16)
    expect(b.players[0].hp).toBe(53); // still 53
    expect(b.players[0].affixGrowthByUid?.['m1']).toBe(4); // grew +2 again!
    expect(b.players[0].discardPile.some((c) => c.uid === 'm1')).toBe(true); // E3 capped 1/turn!
  });

  it('executes N3 Turn-1 light cost & N15 cleanse (with 2 Armor fallback)', () => {
    let b = startBattle({
      seed: 502,
      rngState: 502,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: [
        { uid: 'lt1', defId: 'ds_whale_leap', upgraded: false, affixes: ['affix_light_t1', 'affix_cleanse'] },
      ],
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = { ...b, enemies: [{ ...b.enemies[0], traits: [], currentIntent: { type: 'defend', value: 0, label: 'idle' } }] };
    expect(getCardEffectiveCost(b.players[0], resolveCard(b.players[0].hand[0]))).toBe(0); // Turn 1 light
    b = playCard(b, 'lt1', b.enemies[0].uid).battle;
    expect(b.players[0].block).toBe(2); // N15 no element -> +2 Armor fallback
    b = endPlayerTurn(b);
    expect(getCardEffectiveCost(b.players[0], resolveCard(b.players[0].hand[0]))).toBe(1); // Turn 2 normal cost!
  });

  it('wires Shop affix machine (with VIP 3rd-free), Reward affixes, Event grantRandomAffix, and P6/C10/F1 consolidation', () => {
    // Shop affix machine + VIP 3rd item free
    let shopRun: RunState = {
      ...createInitialRun('deepseek', 503),
      phase: 'shop',
      gold: 300,
      relics: ['vip_api_key'],
      shop: {
        cards: [
          { id: 'c1', defId: 'ds_whale_leap', price: 50, sold: false },
          { id: 'c2', defId: 'ds_deep_dive', price: 50, sold: false },
        ],
        relics: [],
        purgePrice: 60,
        purgeUsed: false,
        purchasesThisVisit: 0,
        affixOffer: { affixId: 'affix_fortify', price: 55, used: false },
      },
    };
    shopRun = buyShopCard(shopRun, 'c1');
    shopRun = buyShopCard(shopRun, 'c2');
    const targetUid = shopRun.deck[0].uid;
    shopRun = applyShopAffixToCard(shopRun, targetUid); // 3rd item -> FREE!
    expect(shopRun.gold).toBe(200);
    expect(shopRun.shop?.affixOffer?.used).toBe(true);
    expect(shopRun.deck.find((c) => c.uid === targetUid)?.affixes).toContain('affix_fortify');

    // Reward card choice affixes transfer on pickRewardCard
    const rewRun: RunState = {
      ...createInitialRun('deepseek', 504),
      phase: 'reward',
      reward: {
        gold: 30,
        goldClaimed: false,
        cardChoices: ['ds_deep_dive'],
        cardChoiceAffixes: { ds_deep_dive: ['affix_quick_draw'] },
        cardClaimed: false,
        relicClaimed: true,
        rerollUsed: false,
      },
    };
    const picked = pickRewardCard(rewRun, 'ds_deep_dive');
    expect(picked.deck[picked.deck.length - 1].affixes).toContain('affix_quick_draw');

    // Event grantRandomAffix
    const evRun = applyEventOutcomePayload(createInitialRun('deepseek', 505), {
      grantRandomAffix: { rarities: ['rare', 'epic', 'legendary', 'mythic'], count: 1 },
    });
    expect(evRun.deck.some((c) => (c.affixes?.length ?? 0) === 1)).toBe(true);

    // P6 -> affix_system, C10 -> affix_double, F1 -> affix_energy_save
    const p6 = resolvePendingRelicDeckPicker(
      {
        ...createInitialRun('deepseek', 506),
        pendingRelicDeckPicker: { relicId: 'context_bookmark', kind: 'grant_innate' },
      },
      createInitialRun('deepseek', 506).deck[0].uid
    );
    expect(p6.deck[0].affixes).toContain('affix_system');

    const cpBase = enterMapNode(createInitialRun('deepseek', 507), 'f0_c0');
    const c10 = chooseCheckpointOption(
      {
        ...cpBase,
        activeCheckpoint: {
          ...cpBase.activeCheckpoint!,
          pioneerId: CHECKPOINT_OPTIONS.g1_spirit_stone.pioneerId,
          options: [{ id: 'g1_spirit_stone', slot: 1 }],
        },
      },
      'g1_spirit_stone'
    );
    expect(c10.deck[0].affixes).toContain('affix_double');

    const f1 = chooseCheckpointOption(
      {
        ...cpBase,
        activeCheckpoint: {
          ...cpBase.activeCheckpoint!,
          pioneerId: CHECKPOINT_OPTIONS.f1_git_fork.pioneerId,
          options: [{ id: 'f1_git_fork', slot: 1 }],
        },
      },
      'f1_git_fork'
    );
    expect(f1.deck[f1.deck.length - 1].affixes).toContain('affix_energy_save');
  });

  it('renders top + right cascading stickers on CardView when a Limitless Overclock card has 5 affixes', () => {
    const html = renderToStaticMarkup(
      createElement(CardView, {
        instance: {
          uid: 'mega_ui',
          defId: 'ds_whale_leap',
          upgraded: false,
          affixes: [
            'affix_overclock_limit',
            'affix_double',
            'affix_mirror',
            'affix_quick_draw',
            'affix_fortify',
          ],
        },
        scale: 1,
        playable: true,
        showKeywords: false,
      })
    );
    expect(html).toContain('data-card-status-zone="true"');
    expect(html).toContain('data-card-side-status-zone="true"');
    expect(html).toContain('∞槽');
    expect(html).toContain('×2');
    expect(html).toContain('加厚');

    const compactHtml = renderToStaticMarkup(
      createElement(CardView, {
        instance: {
          uid: 'mega_ui_c',
          defId: 'ds_whale_leap',
          upgraded: false,
          affixes: ['affix_overclock_limit', 'affix_double', 'affix_fortify'],
        },
        compact: true,
        playable: true,
      })
    );
    expect(compactHtml).toContain('∞·3');
  });

  it('updates card descriptions accurately for all 31 affixes in both zh-CN and en without double-appending', () => {
    const damageBaseZh = resolveCard({ uid: 'b_d', defId: 'ds_whale_leap', upgraded: false });
    const damageBaseEn = localizeResolvedCard(damageBaseZh, 'en');
    const skillBaseZh = resolveCard({ uid: 'b_s', defId: 'ds_deep_dive', upgraded: false });
    const skillBaseEn = localizeResolvedCard(skillBaseZh, 'en');

    // Every single one of the 31 affixes produces a meaningful description update in ZH & EN
    for (const affixId of ALL_AFFIX_IDS) {
      const zh = resolveCard({
        uid: `t_${affixId}`,
        defId: 'ds_whale_leap',
        upgraded: false,
        affixes: [affixId],
      });
      const en = localizeResolvedCard(zh, 'en');
      expect(zh.description, `ZH description changed for ${affixId}`).not.toBe(damageBaseZh.description);
      expect(en.description, `EN description changed for ${affixId}`).not.toBe(damageBaseEn.description);
      // Calling localizeResolvedCard a second time must not double-append clauses
      const enAgain = localizeResolvedCard(en, 'en');
      expect(enAgain.description).toBe(en.description);
    }

    // affix_sharp: inline +3 on single direct-damage card, extra clause on non-damage card
    const sharpDmgZh = resolveCard({
      uid: 'sh_d',
      defId: 'ds_whale_leap',
      upgraded: false,
      affixes: ['affix_sharp'],
    });
    const sharpDmgEn = localizeResolvedCard(sharpDmgZh, 'en');
    expect(sharpDmgZh.description).toContain('造成 9 点伤害');
    expect(sharpDmgEn.description).toMatch(/deal 9 damage/i);

    const sharpSkillZh = resolveCard({
      uid: 'sh_s',
      defId: 'ds_deep_dive',
      upgraded: false,
      affixes: ['affix_sharp'],
    });
    const sharpSkillEn = localizeResolvedCard(sharpSkillZh, 'en');
    expect(sharpSkillZh.description).not.toBe(skillBaseZh.description);
    expect(sharpSkillZh.description).toContain('对随机敌人造成 3 点伤害');
    expect(sharpSkillEn.description).not.toBe(skillBaseEn.description);
    expect(sharpSkillEn.description).toContain('Deal 3 damage to a random enemy');

    // affix_pierce: ignores armor on damage card vs 6 piercing dmg on non-damage card
    const pierceDmgZh = resolveCard({
      uid: 'pi_d',
      defId: 'ds_whale_leap',
      upgraded: false,
      affixes: ['affix_pierce'],
    });
    const pierceDmgEn = localizeResolvedCard(pierceDmgZh, 'en');
    expect(pierceDmgZh.description).toContain('伤害无视护甲');
    expect(pierceDmgEn.description).toContain('Ignores Armor');

    const pierceSkillZh = resolveCard({
      uid: 'pi_s',
      defId: 'ds_deep_dive',
      upgraded: false,
      affixes: ['affix_pierce'],
    });
    const pierceSkillEn = localizeResolvedCard(pierceSkillZh, 'en');
    expect(pierceSkillZh.description).toContain('对随机敌人造成 6 点穿甲伤害');
    expect(pierceSkillEn.description).toContain('Deal 6 piercing damage to a random enemy');

    // affix_system and affix_retain deduplicate when already present
    const sysTwice = resolveCard({
      uid: 'sys_dup',
      defId: 'ds_whale_leap',
      upgraded: false,
      affixes: ['affix_system', 'affix_retain'],
      forceInnate: true,
    });
    expect(sysTwice.description.match(/系统。/g)?.length).toBe(1);
    expect(sysTwice.description.match(/常驻/g)?.length).toBe(1);
    const sysTwiceEn = localizeResolvedCard(sysTwice, 'en');
    expect(sysTwiceEn.description.match(/System\./g)?.length).toBe(1);
    expect(sysTwiceEn.description.match(/Pinned/g)?.length).toBe(1);
  });

  it('reserves outer box space for protruding stickers by default and preserves canonical box in bleed mode', () => {
    const reserveHtml = renderToStaticMarkup(
      createElement(CardView, {
        instance: {
          uid: 'res_1',
          defId: 'ds_whale_leap',
          upgraded: false,
          affixes: ['affix_overclock_limit', 'affix_double', 'affix_mirror', 'affix_fortify'],
        },
        scale: 1,
        playable: true,
        showKeywords: false,
      })
    );
    expect(reserveHtml).toContain('data-sticker-space="reserve"');
    expect(reserveHtml).toContain('width:286px');
    expect(reserveHtml).toContain('height:382px');

    const bleedHtml = renderToStaticMarkup(
      createElement(CardView, {
        instance: {
          uid: 'bl_1',
          defId: 'ds_whale_leap',
          upgraded: false,
          affixes: ['affix_overclock_limit', 'affix_double', 'affix_mirror', 'affix_fortify'],
        },
        scale: 1,
        stickerSpace: 'bleed',
        playable: true,
        showKeywords: false,
      })
    );
    expect(bleedHtml).toContain('data-sticker-space="bleed"');
    expect(bleedHtml).toContain('width:240px');
    expect(bleedHtml).toContain('height:356px');
  });

  it('renders CardDetailPanels with affixed status, keyword, and derivative card sections', () => {
    const resolved = resolveCard({
      uid: 'dp_1',
      defId: 'ds_r1_think',
      upgraded: false,
      affixes: ['affix_double', 'affix_thermal'],
    });
    const statuses = buildCardStatusBadges({
      resolved,
      displayCost: resolved.cost,
      thinkReady: false,
      isEn: false,
      uiCard: {
        stickerDouble: '×2',
        stickerDoubleTitle: '双倍触发',
        stickerDoubleDesc: '打出此牌时，其全部效果触发两次。',
        stickerLiveMirror: '镜像',
        stickerLiveMirrorTitle: '镜像',
        stickerLiveMirrorDesc: '镜像',
        stickerTempArchive: '临时归档',
        stickerTempArchiveTitle: '临时归档',
        stickerTempArchiveDesc: '临时归档',
        stickerInnate: '系统',
        stickerInnateTitle: '系统',
        stickerInnateDesc: '系统',
        stickerGplFinisher: '终结',
        stickerGplFinisherTitle: '终结',
        stickerGplFinisherDesc: '终结',
        stickerPermOpen: '永久开源',
        stickerPermOpenTitle: '永久开源',
        stickerPermOpenDesc: '永久开源',
        stickerOpen: '开源',
        stickerOpenTitle: '开源',
        stickerOpenDesc: '开源',
        stickerThinkReady: '深思就绪',
        stickerThinkReadyTitle: '深思就绪',
        stickerThinkReadyDesc: '深思就绪',
        stickerDiscount: (n) => `-${n}费`,
        stickerDiscountTitle: '减费',
        stickerDiscountDesc: (b, n) => `${b}->${n}`,
        stickerSurcharge: (n) => `+${n}费`,
        stickerSurchargeTitle: '加费',
        stickerSurchargeDesc: (b, n) => `${b}->${n}`,
      },
    });
    const kws = extractCardKeywords(resolved, KEYWORDS, false);
    const html = renderToStaticMarkup(
      createElement(CardDetailPanels, {
        cardStatuses: statuses,
        keywords: kws,
        referencedCards: [],
        compact: true,
      })
    );
    expect(html).toContain('data-card-detail-panels="true"');
    expect(html).toContain('双倍触发');
    expect(html).toContain('过热附着');
    expect(html).toContain('深思');
    expect(html).toContain('过热');
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  beginEndPlayerTurnPhase,
  canPlayCard,
  endPlayerTurn,
  getCardEffectiveCost,
  getEffectiveThinkPlayCount,
  getHandLimitInfo,
  isCardThinkReady,
  playCard,
  previewCardDamage,
  resolvePendingHandChoice,
  resolveSingleEnemyTurn,
  startBattle,
  startNextPlayerTurn,
} from '../battle';
import {
  CARDS,
  extractReferencedCards,
  getRewardPoolForCharacter,
  MYTHIC_CARD_IDS,
  resolveCard,
  RICE_TOKEN_IDS,
} from '../data/cards';
import { CHARACTER_ORDER, CHARACTERS } from '../data/characters';
import {
  ANCIENT_PIONEERS,
  CHECKPOINT_OPTIONS,
} from '../data/checkpoints';
import { BOSS_IDS, ELITE_ENCOUNTERS, ENEMIES, NORMAL_ENCOUNTERS, SUMMON_ENEMIES } from '../data/enemies';
import { EVENTS } from '../data/events';
import { extractCardKeywords, KEYWORDS, tokenizeDescription } from '../data/keywords';
import { getEligibleRelicsForRun, RELICS } from '../data/relics';
import { CONTENT_EN } from '../../i18n/contentEn';
import {
  getLocalizedCardNameToIdMap,
  getLocalizedKeywords,
  localizeCombatPopup,
  localizeResolvedCard,
  SUPPORTED_LOCALES,
} from '../../i18n';
import { getActivePlayerPowers } from '../../components/GameArtUI';
import {
  generateActMap,
  getSelectableNodeIds,
  hasUnavoidableMidNode,
  TOTAL_FLOORS,
} from '../map';
import {
  buyShopCard,
  buyShopRelic,
  campRest,
  checkEventChoiceCondition,
  chooseCheckpointOption,
  chooseEventOption,
  claimRewardGold,
  createInitialRun,
  enterMapNode,
  finalizeBattleIfEnded,
  finishRewardToMap,
  getRunForPersistence,
  loadRun,
  openTreasureChest,
  pickBossRewardRelic,
  pickRewardCard,
  purgeShopCard,
  rerollRewardCards,
  returnToMap,
  runEndTurn,
  runPlayCard,
  saveRun,
} from '../run';
import type { CardInstance } from '../types';

function makeDeck(ids: string[]): CardInstance[] {
  return ids.map((defId, i) => ({ uid: `c_${i + 1}`, defId, upgraded: false }));
}

describe('OpenCard v4 — 慢思考(X) · 开源 · 繁忙 · 0费联动 Engine', () => {
  it('maintains 14 AI gijinka roster (1 playable + 13 WIP), clean concise keywords, and strict terminology', () => {
    expect(CHARACTER_ORDER.length).toBe(14);
    expect(CHARACTERS.deepseek.playable).toBe(true);
    expect(CHARACTERS.gpt.playable).toBe(true);
    expect(CHARACTERS.claude.playable).toBe(true);
    expect(CHARACTERS.gemini.playable).toBe(true);
    expect(CHARACTER_ORDER.indexOf('gemini')).toBeLessThan(CHARACTER_ORDER.indexOf('grok'));
    expect(CHARACTER_ORDER.filter((id) => !CHARACTERS[id].playable).length).toBe(10);
    expect(RELICS.deep_weights.name).toBe('开源权重');
    expect(Object.values(RELICS).some((r) => r.name.includes('幻方') || r.description.includes('幻方'))).toBe(false);
    expect(Object.values(CHARACTERS).some((c) => c.name.includes('文心') || c.bio.join('').includes('幻方'))).toBe(false);

    const dsCards = Object.values(CARDS).filter((c) => c.owner === 'deepseek' && !c.isToken);
    const neutralCards = Object.values(CARDS).filter((c) => c.owner === 'neutral' && !c.isToken);
    expect(dsCards.length).toBe(75);
    expect(dsCards.filter((c) => c.rarity === 'basic').length).toBe(4);
    expect(dsCards.filter((c) => c.rarity === 'common').length).toBe(22);
    expect(dsCards.filter((c) => c.rarity === 'rare').length).toBe(22);
    expect(dsCards.filter((c) => c.rarity === 'epic').length).toBe(16);
    expect(dsCards.filter((c) => c.rarity === 'legendary').length).toBe(11);
    expect(dsCards.filter((c) => c.starter).every((c) => c.rarity === 'basic')).toBe(true);
    expect(neutralCards.length).toBeGreaterThanOrEqual(12);

    // Concise pure-mechanic keyword definitions (深思 / 开源 / 繁忙 / 护栏 / 反击 / 归档 / 常驻 / 禁用);
    // `element` on card annotations is a concise pointer to the Knowledge Base.
    for (const kw of KEYWORDS) {
      expect(kw.description.length).toBeLessThanOrEqual(52);
    }
    const terms = KEYWORDS.map((k) => k.term);
    for (const required of ['深思', '开源', '繁忙', '白饭', '护栏', '反击', '归档', '常驻', '禁用', '系统', '手牌上限', '过载', '暴露', '眩晕', '注意力', '梯度', '镜像', '元素']) {
      expect(terms).toContain(required);
    }
    expect(KEYWORDS.length).toBe(43);
    expect(terms).toContain('词条');
    for (const forbidden of ['力量', '虚弱', '易伤', '能力', '算力', '护甲', '消耗', '保留', '慢思考', '不可执行']) {
      expect(terms).not.toContain(forbidden);
    }

    // Verify 8 balanced 0-cost Archive 白饭 derivative tokens (not counted in 75 class cards or reward pool)
    expect(RICE_TOKEN_IDS.length).toBe(8);
    for (const rid of RICE_TOKEN_IDS) {
      const rDef = CARDS[rid];
      expect(rDef).toBeDefined();
      expect(rDef.cost).toBe(0);
      expect(rDef.exhaust).toBe(true);
      expect(rDef.isToken).toBe(true);
      expect(rDef.owner).toBe('deepseek');
    }
    expect(CARDS.ds_r1_think.name).toBe('深度思考');
    expect(CARDS.ds_token_stream.name).toBe('狂炫白饭');
    expect(CARDS.ds_overclock_sandbox.name).toBe('大铁盆防御');
    expect(CARDS.ds_retry_burst.name).toBe('请重试');

    // All 44 main compendium enemies + 9 summons have unique existing sprite files,
    // 8N+4E+2B per-Act structure, and strictly zero overlapping trait IDs across the main compendium!
    const allEnemies = Object.values(ENEMIES);
    const allSummons = Object.values(SUMMON_ENEMIES);
    expect(allEnemies.length).toBe(44);
    expect(allSummons.length).toBe(9);
    const seenTraits = new Map<string, string>();
    const seenSprites = new Map<string, string>();
    for (const e of [...allEnemies, ...allSummons]) {
      expect(e.sprite, `Missing sprite for ${e.id}`).toBeTruthy();
      expect(
        fs.existsSync(path.join(process.cwd(), 'public', e.sprite!.replace(/^\/+/, ''))),
        `Sprite file missing on disk for ${e.id}: ${e.sprite}`
      ).toBe(true);
      expect(
        seenSprites.has(e.sprite!),
        `Duplicate sprite "${e.sprite}" shared by ${seenSprites.get(e.sprite!)} and ${e.id}`
      ).toBe(false);
      seenSprites.set(e.sprite!, e.id);
    }
    for (const e of allEnemies) {
      expect((e.traits ?? []).length, `Enemy ${e.id} must have >=1 unique trait`).toBeGreaterThanOrEqual(1);
      for (const tr of e.traits ?? []) {
        expect(
          seenTraits.has(tr.id),
          `Duplicate trait "${tr.id}" shared by ${seenTraits.get(tr.id)} and ${e.id}`
        ).toBe(false);
        seenTraits.set(tr.id, e.id);
      }
    }
    for (const act of [1, 2, 3] as const) {
      expect(allEnemies.filter((e) => e.act === act && e.tier === 'normal').length).toBe(8);
      expect(allEnemies.filter((e) => e.act === act && e.tier === 'elite').length).toBe(4);
      expect(allEnemies.filter((e) => e.act === act && e.tier === 'boss').length).toBe(2);
    }
    expect(allEnemies.filter((e) => e.act === 'special').length).toBe(2);

    // Strict naming & description hygiene
    expect(
      Object.values(CARDS).some(
        (c) => c.name.includes('护甲') || c.upgrade?.name?.includes('护甲')
      )
    ).toBe(false);
    expect(
      Object.values(CARDS).some(
        (c) =>
          c.description.includes('沙箱') ||
          c.description.includes('防壁') ||
          c.description.includes('碎晶')
      )
    ).toBe(false);

    const pool = getRewardPoolForCharacter('deepseek');
    expect(pool.some((id) => CARDS[id].owner === 'deepseek')).toBe(true);
    expect(pool.some((id) => CARDS[id].owner === 'neutral')).toBe(true);
    expect(pool.some((id) => CARDS[id].isToken || CARDS[id].starter || CARDS[id].rarity === 'basic')).toBe(false);
  });

  it('慢思考(X) triggers strictly after X cards played this turn, lights up preview, and pairs with 开源 + 繁忙', () => {
    let b = startBattle({
      seed: 42,
      rngState: 42,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck([
        'ds_cheap_api',
        'ds_mla_compress',
        'ds_token_stream',
        'ds_r1_think',
        'ds_whale_leap',
      ]),
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    const hand = makeDeck([
      'ds_cheap_api',
      'ds_mla_compress',
      'ds_token_stream',
      'ds_r1_think',
      'ds_whale_leap',
    ]);
    const draw = makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']);
    b = { ...b, players: [{ ...b.players[0], hand, drawPile: draw, energy: 3 }] };

    // Before 2 cards played: 词元流冲击 (慢思考(2)) is NOT ready, preview = 6
    const streamInst = b.players[0].hand.find((c) => c.defId === 'ds_token_stream')!;
    expect(isCardThinkReady(b.players[0], resolveCard(streamInst))).toBe(false);
    expect(previewCardDamage(b.players[0], resolveCard(streamInst))).toBe(6);

    // Card #1: 0-cost 极致性价比 (deals 5, gains 2 block, places 0-cost 服务器繁忙 on top of drawPile)
    b = playCard(b, hand[0].uid, b.enemies[0].uid).battle;
    expect(b.players[0].cardsPlayedThisTurn).toBe(1);
    expect(b.players[0].block).toBe(2);
    expect(b.players[0].drawPile[0].defId).toBe('ds_busy_token');
    expect(isCardThinkReady(b.players[0], resolveCard(streamInst))).toBe(false);

    // Card #2: 0-cost 白嫖大法 (draws 服务器繁忙, marks all 0-cost cards 开源!)
    b = playCard(b, hand[1].uid).battle;
    expect(b.players[0].cardsPlayedThisTurn).toBe(2);
    const busyInHand = b.players[0].hand.find((c) => c.defId === 'ds_busy_token')!;
    expect(busyInHand).toBeDefined();
    expect(busyInHand.openSourced).toBe(true);

    // Now >= 2 cards have been played! 狂炫白饭 & 深度思考 BOTH light up!
    expect(isCardThinkReady(b.players[0], resolveCard(streamInst))).toBe(true);
    expect(previewCardDamage(b.players[0], resolveCard(streamInst))).toBe(6);

    // Card #3: 狂炫白饭 deals 6 damage AND Deep Thought(2) adds 1 White Rice token to hand!
    const enemyHpBefore = b.enemies[0].hp;
    const riceBefore = b.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length;
    b = playCard(b, streamInst.uid, b.enemies[0].uid).battle;
    expect(b.enemies[0].hp).toBe(enemyHpBefore - 6);
    expect(b.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(riceBefore + 1);
    expect(b.players[0].thinkTriggersBattle).toBe(1);

    // Card #4: 深度思考 triggers 深思(2) -> draws 1 card, gains 4 block (2+4=6), AND deals 4 damage!
    const r1 = b.players[0].hand.find((c) => c.defId === 'ds_r1_think')!;
    const handCountBeforeR1 = b.players[0].hand.length;
    const enemyHpBeforeR1 = b.enemies[0].hp;
    b = playCard(b, r1.uid, b.enemies[0].uid).battle;
    expect(b.players[0].hand.length).toBe(handCountBeforeR1 - 1 + 1);
    expect(b.players[0].block).toBe(6);
    expect(b.enemies[0].hp).toBe(enemyHpBeforeR1 - 4);
    expect(b.players[0].thinkTriggersBattle).toBe(2);
  });

  it('0-cost Synergy Engine: 零成本推理, 免费额度壁垒, 极速零费流, 零费电容, and 开源-discounted 0-cost plays', () => {
    let b = startBattle({
      seed: 12,
      rngState: 12,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: ['zero_capacitor'],
      enemyDefIds: ['overfit_sentinel'],
    });

    const hand = makeDeck([
      'ds_zero_ping_power', // 1费: 每打 0 费随机打 3
      'ds_zero_shield_power', // 1费: 每打 0 费获 2 甲
      'ds_zero_stream_power', // 1费: 每打 3 张 0 费抽 1
      'ds_busy_token', // 0费 #1 (开源!)
      'ds_cot_step', // 0费 #2
      'ds_cheap_api', // 0费 #3
      'ds_zero_collapse', // 1费 -> 被开源减成 0 费！
    ]);
    hand[3].openSourced = true;
    const draw = makeDeck(['ds_whale_leap', 'ds_whale_leap']);
    b = {
      ...b,
      enemies: b.enemies.map((e) => ({ ...e, traits: [] })),
      players: [{ ...b.players[0], hand, drawPile: draw, energy: 4 }],
    };

    // Activate all 3 zero-cost powers
    b = playCard(b, hand[0].uid).battle;
    b = playCard(b, hand[1].uid).battle;
    b = playCard(b, hand[2].uid).battle;
    const enemyHpStart = b.enemies[0].hp;

    // 0-cost #1: 开源 服务器繁忙 -> +2 block, +3 dmg, discounts 归零坍缩 (2 -> 1 cost!)
    b = playCard(b, hand[3].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(1);
    expect(b.players[0].block).toBe(2);
    expect(b.enemies[0].hp).toBe(enemyHpStart - 3);
    const collapse = b.players[0].hand.find((c) => c.defId === 'ds_zero_collapse')!;
    expect(resolveCard(collapse).cost).toBe(1);

    // 0-cost #2: 单步验算 (4 dmg + 慢思考(2) draws 1) + 3 ping dmg + 2 block (永动机 2/3, no draw yet)
    const handBeforeCot = b.players[0].hand.length;
    b = playCard(b, hand[4].uid, b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(2);
    expect(b.players[0].hand.length).toBe(handBeforeCot - 1 + 1); // +1 慢思考(2) draw only

    // 0-cost #3: 极致性价比 -> triggers 零费电容 relic (+8 block, 6 AoE) + powers (+2 block, +3 ping) + 永动机 (3/3 → draw 1) + card (+5 dmg, +2 block)
    b = playCard(b, hand[5].uid, b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(3);
    expect(b.players[0].block).toBe(2 + 2 + 2 + 8 + 2); // 16 block!
  });

  it('无限白嫖永动机 counts every 3rd 0-cost card across the whole battle, not per turn', () => {
    let b = startBattle({
      seed: 121,
      rngState: 121,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_zero_stream_power', 'ds_rice_bowl', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = {
      ...b,
      enemies: b.enemies.map((e) => ({ ...e, traits: [] })),
      players: [{
        ...b.players[0],
        hand: [
          { uid: 'zs_power', defId: 'ds_zero_stream_power', upgraded: false },
          { uid: 'zs_rice_1', defId: 'ds_rice_bowl', upgraded: false },
        ],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
        energy: 5,
      }],
    };

    b = playCard(b, 'zs_power').battle;
    expect(b.players[0].powers.zeroCostDrawEvery3).toBe(1);

    const handBeforeFirstZero = b.players[0].hand.length;
    b = playCard(b, 'zs_rice_1', b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedBattle).toBe(1);
    expect(b.players[0].hand.length).toBe(handBeforeFirstZero - 1); // 1/3 — no draw yet

    // New turn: the per-turn counter resets, the battle counter must not.
    b = startNextPlayerTurn(b);
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(0);
    expect(b.players[0].zeroCostPlayedBattle).toBe(1);
    b = {
      ...b,
      players: [{
        ...b.players[0],
        hand: [{ uid: 'zs_rice_2', defId: 'ds_rice_bowl', upgraded: false }],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
        energy: 5,
      }],
    };

    const handBeforeSecondZero = b.players[0].hand.length;
    b = playCard(b, 'zs_rice_2', b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(1);
    expect(b.players[0].zeroCostPlayedBattle).toBe(2);
    expect(b.players[0].hand.length).toBe(handBeforeSecondZero - 1); // 2/3 across turns — still no draw

    b = startNextPlayerTurn(b);
    b = {
      ...b,
      players: [{
        ...b.players[0],
        hand: [{ uid: 'zs_rice_3', defId: 'ds_rice_bowl', upgraded: false }],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
        energy: 5,
      }],
    };

    const handBeforeThirdZero = b.players[0].hand.length;
    b = playCard(b, 'zs_rice_3', b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(1);
    expect(b.players[0].zeroCostPlayedBattle).toBe(3);
    expect(b.players[0].hand.length).toBe(handBeforeThirdZero - 1 + 1); // 3/3 across turns → draw 1
  });

  it('哥德尔不完备定理 compares cost against the last card played across turns', () => {
    let b = startBattle({
      seed: 122,
      rngState: 122,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_param_awakening', 'ds_rice_bowl', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...b.players[0],
        powers: { ...b.players[0].powers, godelAlternatingDouble: true },
        hand: [{ uid: 'godel_zero', defId: 'ds_rice_bowl', upgraded: false }],
        drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
        energy: 5,
      }],
    };

    b = playCard(b, 'godel_zero', b.enemies[0].uid).battle; // 0-cost
    expect(b.enemies[0].hp).toBe(80 - 4);

    b = startNextPlayerTurn(b);
    b = {
      ...b,
      players: [{
        ...b.players[0],
        hand: [{ uid: 'godel_one', defId: 'ds_whale_leap', upgraded: false }],
        energy: 5,
      }],
    };
    b = playCard(b, 'godel_one', b.enemies[0].uid).battle; // 1-cost ≠ last turn's 0-cost
    expect(b.enemies[0].hp).toBe(80 - 4 - 12);
  });

  it('买一送一券 keeps its next-card double across turns until it is consumed', () => {
    let b = startBattle({
      seed: 123,
      rngState: 123,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['gift_double_cashback', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...b.players[0],
        hand: [{ uid: 'gift_double', defId: 'gift_double_cashback', upgraded: false }],
        drawPile: makeDeck(['ds_deep_dive', 'ds_deep_dive']),
        energy: 5,
      }],
    };

    b = playCard(b, 'gift_double').battle;
    expect(b.players[0].nextCardDouble).toBe(1);

    b = startNextPlayerTurn(b);
    expect(b.players[0].nextCardDouble).toBe(1); // no "this turn" wording → survives the turn boundary
    b = {
      ...b,
      players: [{
        ...b.players[0],
        hand: [{ uid: 'gift_next', defId: 'ds_whale_leap', upgraded: false }],
        energy: 5,
      }],
    };
    b = playCard(b, 'gift_next', b.enemies[0].uid).battle;
    expect(b.enemies[0].hp).toBe(80 - 12);
    expect(b.players[0].nextCardDouble).toBe(0);
  });

  it('自注意力回路 treats same-name cards as consecutive across turns', () => {
    let b = startBattle({
      seed: 124,
      rngState: 124,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
      relics: ['cp_self_attention'],
      enemyDefIds: ['semantic_grimoire'],
    });
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...b.players[0],
        hand: [{ uid: 'attn_a', defId: 'ds_whale_leap', upgraded: false }],
        drawPile: makeDeck(['ds_deep_dive', 'ds_deep_dive']),
        energy: 5,
      }],
    };

    b = playCard(b, 'attn_a', b.enemies[0].uid).battle;
    expect(b.enemies[0].hp).toBe(80 - 6);

    b = startNextPlayerTurn(b);
    b = {
      ...b,
      players: [{
        ...b.players[0],
        hand: [{ uid: 'attn_b', defId: 'ds_whale_leap', upgraded: false }],
        energy: 5,
      }],
    };
    b = playCard(b, 'attn_b', b.enemies[0].uid).battle;
    expect(b.enemies[0].hp).toBe(80 - 6 - 12); // same name as last turn's last card → doubled
  });

  it('过拟合学习 treats same-kind cards as consecutive across turns', () => {
    let b = startBattle({
      seed: 125,
      rngState: 125,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], hp: 80, block: 0, traits: [{ id: 'overfit_memory', value: 4 }] }],
      players: [{
        ...b.players[0],
        hand: [{ uid: 'of_a', defId: 'ds_whale_leap', upgraded: false }],
        drawPile: makeDeck(['ds_deep_dive', 'ds_deep_dive']),
        energy: 5,
      }],
    };

    b = playCard(b, 'of_a', b.enemies[0].uid).battle;
    expect(b.enemies[0].block).toBe(0);

    b = startNextPlayerTurn(b);
    b = {
      ...b,
      players: [{
        ...b.players[0],
        hand: [{ uid: 'of_b', defId: 'ds_whale_leap', upgraded: false }],
        energy: 5,
      }],
    };
    b = playCard(b, 'of_b', b.enemies[0].uid).battle;
    expect(b.enemies[0].block).toBe(4);
  });

  it('T-1000 tail-card mimic remembers the last card kind across turns', () => {
    let b = startBattle({
      seed: 126,
      rngState: 126,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_t1000'],
    });
    b = {
      ...b,
      enemies: [{
        ...b.enemies[0],
        phase: 1,
        hpBarsRemaining: 3,
        hp: 80,
        maxHp: 80,
        block: 0,
        traits: b.enemies[0].traits.map((t) => ({ ...t })),
      }],
      players: [{
        ...b.players[0],
        hand: [{ uid: 'mimic_atk', defId: 'ds_whale_leap', upgraded: false }],
        drawPile: makeDeck(['ds_deep_dive', 'ds_deep_dive']),
        energy: 5,
      }],
    };

    b = playCard(b, 'mimic_atk', b.enemies[0].uid).battle;
    b = startNextPlayerTurn(b);
    b = beginEndPlayerTurnPhase(b);
    expect(b.enemies[0].mimicAtkBonus).toBe(4);
  });

  it('R1-Zero 涌现态 reduces 慢思考(X) thresholds by 1 & 后台推理集群 deals sustained AoE per 慢思考 trigger', () => {
    let b = startBattle({
      seed: 33,
      rngState: 33,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 6,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: ['think_crystal'],
      enemyDefIds: ['context_page', 'context_page'],
    });
    const hand = makeDeck([
      'ds_r1_zero_mode', // 2费: 慢思考门槛 -1, 每次触发 +4 甲 / 随机 6 伤
      'ds_background_cluster', // 2费: 回合末每触发1次慢思考全体 5 伤
      'ds_token_stream', // 1费: 慢思考(2) -> 现在只要 1 张即触发！(cardsPlayedBefore=2 >= 1)
    ]);
    const draw = makeDeck(['ds_whale_leap', 'ds_whale_leap']);
    b = { ...b, players: [{ ...b.players[0], hand, drawPile: draw, energy: 6 }] };

    b = playCard(b, hand[0].uid).battle; // card #1
    // Even with only 1 card played, 词元流冲击 (慢思考(2) - 1 = 1) is ALREADY ready!
    expect(isCardThinkReady(b.players[0], resolveCard(hand[2]))).toBe(true);

    b = playCard(b, hand[1].uid).battle; // card #2
    b = playCard(b, hand[2].uid, b.enemies[0].uid).battle; // triggers 慢思考!
    expect(b.players[0].thinkTriggersTurn).toBe(1);
    // R1-Zero now costs 1 (pure threshold -1, no bonus block/dmg)
    expect(b.players[0].block).toBe(0);
    // Relic think_crystal reduces req -1 (min 1) & draws 1 on first trigger (NO +1 energy anymore!)
    expect(b.players[0].energy).toBe(2);

    // End turn: 后台推理集群 deals 1 * 5 = 5 AoE to both enemies!
    const hp0 = b.enemies[0].hp;
    const hp1 = b.enemies[1].hp;
    b = endPlayerTurn(b);
    expect(b.enemies[0].hp).toBe(Math.max(0, hp0 - 5));
    expect(b.enemies[1].hp).toBe(Math.max(0, hp1 - 5));
  });

  it('Creative Defense: 拦截免伤, 单次伤害上限, 伤害减半, 护甲留存, and 量化反制', () => {
    let b = startBattle({
      seed: 19,
      rngState: 19,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck([
        'ds_fuse_breaker',
        'ds_sandbox_cap',
        'ds_denoise_sandbox',
        'ds_snapshot_persist',
        'ds_quant_reflex',
      ]),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b = {
      ...b,
      enemies: [
        {
          ...b.enemies[0],
          currentIntent: { type: 'attack', value: 20, label: '测试重击' },
        },
      ],
    };

    // Negate hit + interactive archive up to 2 cards for +4 block each
    const fuse = b.players[0].hand.find((c) => c.defId === 'ds_fuse_breaker')!;
    let bNegate = playCard(b, fuse.uid).battle;
    expect(bNegate.pendingHandChoice?.reward).toBe('block_per_archived');
    expect(bNegate.pendingHandChoice?.max).toBe(2);
    const toArchFuse = bNegate.players[0].hand.slice(0, 2).map((c) => c.uid);
    bNegate = resolvePendingHandChoice(bNegate, toArchFuse).battle;
    expect(bNegate.players[0].block).toBe(8);
    bNegate = endPlayerTurn(bNegate);
    expect(bNegate.players[0].hp).toBe(76);

    // Cap single hit to 5 (gains 4 block + draws 1 -> 5 - 4 = 1 hp loss -> 75 hp)
    const cap = b.players[0].hand.find((c) => c.defId === 'ds_sandbox_cap')!;
    let bCap = {
      ...b,
      players: [{ ...b.players[0], drawPile: makeDeck(['ds_whale_leap']) }],
    };
    const handBeforeCap = bCap.players[0].hand.length;
    bCap = playCard(bCap, cap.uid).battle;
    expect(bCap.players[0].block).toBe(4);
    expect(bCap.players[0].hand.length).toBe(handBeforeCap); // -1 played + 1 drawn
    bCap = endPlayerTurn(bCap);
    expect(bCap.players[0].hp).toBe(75);

    // Halve damage (20 -> 10) + transform Server Busy in draw pile into White Rice (hand busy stays)
    const half = b.players[0].hand.find((c) => c.defId === 'ds_denoise_sandbox')!;
    let bHalf = {
      ...b,
      players: [
        {
          ...b.players[0],
          hand: [...b.players[0].hand, { uid: 'busy_x', defId: 'ds_busy_token', upgraded: false }],
          drawPile: [
            { uid: 'busy_draw_x', defId: 'ds_busy_token', upgraded: false },
            { uid: 'keep_draw_x', defId: 'ds_whale_leap', upgraded: false },
          ],
        },
      ],
    };
    bHalf = playCard(bHalf, half.uid).battle;
    expect(bHalf.players[0].hand.some((c) => c.uid === 'busy_x')).toBe(true);
    expect(bHalf.players[0].hand.some((c) => RICE_TOKEN_IDS.includes(c.defId))).toBe(false);
    expect(bHalf.players[0].drawPile).toHaveLength(2);
    expect(RICE_TOKEN_IDS.includes(bHalf.players[0].drawPile[0].defId)).toBe(true);
    expect(bHalf.players[0].drawPile[1].uid).toBe('keep_draw_x');
    bHalf = endPlayerTurn(bHalf);
    expect(bHalf.players[0].hp).toBe(66);

    // Retain half block (持久化快照) + half-armor counter (量化反制壁垒: +10 block -> +5 thorns!)
    const snap = b.players[0].hand.find((c) => c.defId === 'ds_snapshot_persist')!;
    const reflex = b.players[0].hand.find((c) => c.defId === 'ds_quant_reflex')!;
    let bRef = playCard(b, snap.uid).battle;
    bRef = { ...bRef, players: [{ ...bRef.players[0], block: 20 }] };
    bRef = playCard(bRef, reflex.uid).battle; // 20 + 10 = 30 block -> thorns = floor(30 / 2) = 15!
    expect(bRef.players[0].thornsThisTurn).toBe(15);
    const bossHp = bRef.enemies[0].hp;
    bRef = endPlayerTurn(bRef); // 20 dmg taken against 30 block -> 10 block remains -> 50% kept = 5 block!
    expect(bRef.enemies[0].hp).toBe(bossHp - 15);
    expect(bRef.players[0].block).toBe(5);
  });

  it('procedural 15-floor map generator varies by seed and guarantees ZERO unavoidable mid-run bottleneck nodes across 50 seeds', () => {
    const signatures = new Set<string>();
    const seenBosses = new Set<string>();
    let totalMid = 0;
    let totalEvents = 0;
    let totalBattles = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const map = generateActMap(seed * 7919, (((seed - 1) % 3) + 1) as 1 | 2 | 3);
      const boss = map.find((n) => n.type === 'boss');
      expect(boss?.floor).toBe(TOTAL_FLOORS);
      if (boss?.bossId) seenBosses.add(boss.bossId);

      // Every floor 1..14 has >= 2 distinct nodes and ZERO unavoidable intermediate bottlenecks!
      for (let f = 1; f < TOTAL_FLOORS; f++) {
        const floorNodes = map.filter((n) => n.floor === f);
        expect(floorNodes.length).toBeGreaterThanOrEqual(2);
        if (f >= 2 && f <= 13 && f !== 8) {
          totalMid += floorNodes.length;
          totalEvents += floorNodes.filter((n) => n.type === 'event').length;
          totalBattles += floorNodes.filter((n) => n.type === 'battle').length;
        }
      }
      expect(hasUnavoidableMidNode(map)).toBe(false);

      // Floor 8 is guaranteed multi-column free-plugin Supply Chest (treasure) row!
      const f8 = map.filter((n) => n.floor === 8);
      expect(f8.length).toBeGreaterThanOrEqual(2);
      expect(f8.every((n) => n.type === 'treasure')).toBe(true);

      // No consecutive elite->elite or camp->camp
      const byId = new Map(map.map((n) => [n.id, n]));
      for (const n of map) {
        for (const nid of n.nextIds) {
          const child = byId.get(nid)!;
          if (n.type === 'elite') expect(child.type).not.toBe('elite');
          if (n.type === 'camp') expect(child.type).not.toBe('camp');
        }
      }

      signatures.add(map.map((n) => `${n.id}:${n.type}`).join('|'));
    }
    // 50 distinct seeds yield high structural variety, all 3 bosses appear, and Event:Battle ratio stays near 1:1!
    expect(signatures.size).toBeGreaterThanOrEqual(45);
    expect(seenBosses.size).toBeGreaterThanOrEqual(3);
    const eventToBattleRatio = totalEvents / Math.max(1, totalBattles);
    expect(totalMid).toBeGreaterThan(0);
    expect(eventToBattleRatio).toBeGreaterThanOrEqual(0.82);
    expect(eventToBattleRatio).toBeLessThanOrEqual(1.22);

    // Verify expanded enemy/elite/boss/event roster
    expect(NORMAL_ENCOUNTERS.length).toBeGreaterThanOrEqual(7);
    expect(ELITE_ENCOUNTERS.length).toBeGreaterThanOrEqual(3);
    expect(BOSS_IDS.length).toBeGreaterThanOrEqual(3);
    for (const bid of BOSS_IDS) {
      expect(ENEMIES[bid].arenaBg).toBeTruthy();
      expect(ENEMIES[bid].sprite).toBeTruthy();
    }
    expect(EVENTS.length).toBeGreaterThanOrEqual(14);
  });

  it('completes battle -> weighted reward draft -> v4 save/load roundtrip and 1-cost->0-cost burst', () => {
    let run = createInitialRun('deepseek', 99);
    saveRun(run);
    expect(loadRun()?.version).toBe(4);

    const originNode = getSelectableNodeIds(run.map, null)[0];
    expect(originNode).toBe('f0_c0');
    run = enterMapNode(run, originNode);
    expect(run.phase).toBe('checkpoint');
    expect(run.activeCheckpoint?.options.length).toBe(3);
    run = chooseCheckpointOption(run, run.activeCheckpoint!.options[0].id);
    run = returnToMap(run);

    const firstNode = getSelectableNodeIds(run.map, run.currentNodeId)[0];
    run = enterMapNode(run, firstNode);
    expect(run.phase).toBe('battle');
    expect(canPlayCard(run.battle!, run.battle!.players[0].hand[0].uid)).toBe(true);

    // Confirm 深思(2) + 白饭 keywords highlight accurately & referenced cards resolve for hover preview
    const stream = resolveCard({ uid: 't1', defId: 'ds_token_stream', upgraded: false });
    expect(extractCardKeywords(stream).map((k) => k.term)).toEqual(['深思', '白饭']);

    const reflex = resolveCard({ uid: 't_ref', defId: 'ds_quant_reflex', upgraded: false });
    expect(extractCardKeywords(reflex).map((k) => k.term)).toEqual(['反击']);

    const watchdog = resolveCard({ uid: 't_wd', defId: 'neu_circuit_shield', upgraded: false });
    expect(extractCardKeywords(watchdog).map((k) => k.term)).toEqual(['护栏', '归档']);

    expect(CARDS.ds_deep_dive.name).toBe('深潜');
    expect(CARDS.ds_local_deploy.cost).toBe(3);
    expect(CARDS.ds_local_deploy.upgrade?.cost).toBe(2);

    // Verify 万字长文输出 (深思(4): replays all cards played this turn randomly!)
    let cotB = startBattle({
      seed: 101,
      rngState: 101,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 8,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    const cotHand: CardInstance[] = [
      { uid: 'c1', defId: 'ds_whale_leap', upgraded: false }, // 6 dmg
      { uid: 'c2', defId: 'ds_deep_dive', upgraded: false }, // 5 block
      { uid: 'c3', defId: 'ds_whale_leap', upgraded: false }, // 6 dmg
      { uid: 'c4', defId: 'ds_deep_dive', upgraded: false }, // 5 block
      { uid: 'c5', defId: 'ds_long_cot_beam', upgraded: false }, // replays all 4! (+12 dmg, +10 block)
    ];
    cotB = { ...cotB, players: [{ ...cotB.players[0], hand: cotHand, energy: 8 }] };
    cotB = playCard(cotB, 'c1', cotB.enemies[0].uid).battle;
    cotB = playCard(cotB, 'c2').battle;
    cotB = playCard(cotB, 'c3', cotB.enemies[0].uid).battle;
    cotB = playCard(cotB, 'c4').battle;
    const hpBeforeCot = cotB.enemies[0].hp;
    const blkBeforeCot = cotB.players[0].block;
    cotB = playCard(cotB, 'c5').battle;
    expect(cotB.enemies[0].hp).toBe(hpBeforeCot - 12);
    expect(cotB.players[0].block).toBe(blkBeforeCot + 10);

    // Verify 系统提示常驻 (Attack, retain, random 4×3 / 4×4 hits) & 刷榜终结 (16 / 22+ AoE kill refund)
    let pinB = startBattle({
      seed: 102,
      rngState: 102,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 6,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['context_page', 'context_page'],
    });
    pinB = {
      ...pinB,
      enemies: pinB.enemies.map((e, i) => (i === 0 ? { ...e, hp: 14 } : e)),
      players: [
        {
          ...pinB.players[0],
          energy: 6,
          drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
          hand: [
            { uid: 'p1', defId: 'neu_system_pin', upgraded: true }, // 4 × 4 = 16 random dmg
            { uid: 'p3', defId: 'neu_benchmark_spike', upgraded: true }, // 22 AoE -> kills enemy -> +2E / +2D
          ],
        },
      ],
    };
    expect(previewCardDamage(pinB.players[0], resolveCard(pinB.players[0].hand[0]))).toBe(16);
    expect(previewCardDamage(pinB.players[0], resolveCard(pinB.players[0].hand[1]))).toBe(22);

    const totalHpBeforePin = pinB.enemies.reduce((s, e) => s + e.hp, 0);
    pinB = playCard(pinB, 'p1').battle;
    const totalHpAfterPin = pinB.enemies.reduce((s, e) => s + e.hp, 0);
    expect(totalHpBeforePin - totalHpAfterPin).toBeGreaterThanOrEqual(12);
    expect(pinB.players[0].discardPile.some((c) => c.uid === 'p1')).toBe(true);

    // Verify 刷榜终结+ (kills low-HP enemy -> refunds +2 energy & draws 2 cards!)
    const energyBeforeSpike = pinB.players[0].energy;
    const handBeforeSpike = pinB.players[0].hand.length;
    pinB = playCard(pinB, 'p3').battle;
    expect(pinB.players[0].energy).toBe(energyBeforeSpike - 2 + 2);
    expect(pinB.players[0].hand.length).toBe(handBeforeSpike - 1 + 2);

    const lora = resolveCard({ uid: 't2', defId: 'ds_lora_fork', upgraded: false });
    expect(extractCardKeywords(lora).map((k) => k.term)).toEqual(['白饭']);

    const cheap = resolveCard({ uid: 't3', defId: 'ds_cheap_api', upgraded: false });
    expect(extractReferencedCards(cheap).map((c) => c.id)).toEqual(['ds_busy_token']);

    const storm = resolveCard({ uid: 't4', defId: 'ds_busy_storm', upgraded: false });
    expect(extractReferencedCards(storm).map((c) => c.id)).toEqual(['ds_busy_token']);

    // Verify 1-cost -> 0-cost effective cost rule (本地一键部署 now costs 3)
    const deployB = startBattle({
      seed: 1,
      rngState: 1,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 4,
      deck: makeDeck(['ds_local_deploy', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    const dep = deployB.players[0].hand.find((c) => c.defId === 'ds_local_deploy')!;
    const afterDep = playCard(deployB, dep.uid).battle;
    const leap = afterDep.players[0].hand.find((c) => c.defId === 'ds_whale_leap')!;
    expect(getCardEffectiveCost(afterDep.players[0], resolveCard(leap))).toBe(0);

    // Verify 慢思考(X) + Studio-synced Legendary cards:
    // 1. 开源普罗米修斯: open-sources hand + deals 5 (7+) per open-sourced card played this turn
    // 2. 雷霆大思考: renamed + upgrade renamed
    // 3. 归零坍缩: scales off 0-cost cards played THIS turn ×4 (×6+) + 慢思考(4) second hit
    // 4. 长程思维链: base 10 dmg; 慢思考(3) draws 2 + battle think triggers ×5 (×7+)
    // 5. 开源宣言: marks deck open-source for THIS battle only (no misleading 永久) + newly generated cards open-sourced
    // 6. 全民挤爆服务器: 繁忙 1 FIRST so it ALWAYS counts itself ×8 (×10+)
    // 7. Root 最高权限: removes all 服务器繁忙 from drawPile (+hand/discard when upgraded) for +1 energy each
    expect(CARDS.ds_whale_monolith.name).toBe('雷霆大思考');
    expect(CARDS.ds_whale_monolith.upgrade?.name).toBe('雷霆大思考+');
    expect(Object.values(CARDS).some((c) => c.description.includes('永久'))).toBe(false);

    let syn = startBattle({
      seed: 77,
      rngState: 77,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 8,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    const synHand: CardInstance[] = [
      { uid: 's1', defId: 'ds_prometheus', upgraded: false },
      { uid: 's1b', defId: 'ds_open_singularity', upgraded: true },
      { uid: 's2', defId: 'ds_cheap_api', upgraded: false }, // 0-cost #1
      { uid: 's3', defId: 'ds_cot_step', upgraded: false }, // 0-cost #2
      { uid: 's4', defId: 'ds_zero_collapse', upgraded: false }, // 1-cost -> discounted to 0!
      { uid: 's5', defId: 'ds_super_busy_nova', upgraded: false },
      { uid: 's6', defId: 'ds_long_chain_scale', upgraded: false },
      { uid: 's7', defId: 'neu_root_override', upgraded: true },
    ];
    const synDraw: CardInstance[] = [
      { uid: 'd1', defId: 'ds_busy_token', upgraded: false },
      { uid: 'd2', defId: 'ds_whale_leap', upgraded: false },
      { uid: 'd3', defId: 'ds_whale_leap', upgraded: false },
    ];
    const synDiscard: CardInstance[] = [
      { uid: 'x1', defId: 'ds_busy_token', upgraded: false },
    ];
    syn = {
      ...syn,
      enemies: syn.enemies.map((e) => ({ ...e, traits: [] })),
      players: [{ ...syn.players[0], hand: synHand, drawPile: synDraw, discardPile: synDiscard, energy: 9 }],
    };

    // Cast 开源普罗米修斯 (open-sources entire hand) + 开源奇点+ (1 cost, ALSO open-sourced -> immediately discounts ALL hand -1!)
    syn = playCard(syn, 's1').battle;
    expect(syn.players[0].hand.every((c) => c.openSourced)).toBe(true);
    syn = playCard(syn, 's1b').battle;
    expect(syn.players[0].openSourceAllHandDiscountTurn).toBe(true);
    expect(syn.players[0].openSourceNoConsumeTurn).toBe(true);
    // 开源奇点+ itself was open-sourced so s4 already dropped 2 -> 1!
    expect(resolveCard(syn.players[0].hand.find((c) => c.uid === 's4')!).cost).toBe(1);

    // Play s2 (0-cost 极致性价比, open-sourced): deals 5 dmg + 2 block, KEEPS openSourced in discard, discounts ALL remaining hand cards -1 again (s4: 1 -> 0)!
    const bossHp0 = syn.enemies[0].hp;
    syn = playCard(syn, 's2', syn.enemies[0].uid).battle;
    expect(syn.enemies[0].hp).toBe(bossHp0 - 5);
    expect(syn.players[0].block).toBe(2);
    expect(syn.players[0].busyGeneratedCount).toBe(1);
    expect(syn.players[0].discardPile.find((c) => c.uid === 's2')?.openSourced).toBe(true);
    expect(resolveCard(syn.players[0].hand.find((c) => c.uid === 's5')!).cost).toBe(0);
    expect(resolveCard(syn.players[0].hand.find((c) => c.uid === 's4')!).cost).toBe(0);

    // Play s5 (全民挤爆服务器, now 0-cost & open-sourced): 繁忙 1 FIRST (busyGeneratedCount -> 2), deals 2 * 8 = 16, discounts s4 to 0!
    const bossHp1 = syn.enemies[0].hp;
    syn = playCard(syn, 's5', syn.enemies[0].uid).battle;
    expect(syn.players[0].busyGeneratedCount).toBe(2);
    expect(syn.enemies[0].hp).toBe(bossHp1 - 16);
    expect(resolveCard(syn.players[0].hand.find((c) => c.uid === 's4')!).cost).toBe(0);

    // Play s6 (等等，我再想想 — Legendary Power: Deep Thought play count persists across turns!)
    syn = playCard(syn, 's6').battle;
    expect(syn.players[0].powers.persistThinkProgress).toBe(true);

    // Play s4 (归零坍缩): Archives ALL 0-cost cards currently in hand (s3 + s7 + drawn cards if 0) for 12 dmg each!
    const zerosInHandForCollapse = syn.players[0].hand.filter((c) => {
      if (c.uid === 's4') return false;
      const r = resolveCard(c);
      return !r.unplayable && getCardEffectiveCost(syn.players[0], r) === 0;
    }).length;
    expect(zerosInHandForCollapse).toBeGreaterThanOrEqual(2);
    expect(previewCardDamage(syn.players[0], resolveCard(syn.players[0].hand.find((c) => c.uid === 's4')!))).toBe(
      zerosInHandForCollapse * 12
    );
    const bossHp3 = syn.enemies[0].hp;
    const thermalChargesOnBoss = syn.enemies[0].elements?.thermal ?? 0;
    // s5 applied 过热(2) to the boss: the next `thermalChargesOnBoss` hits of 12 damage each take +50% (+6).
    const expectedCollapseLoss =
      zerosInHandForCollapse * 12 + Math.min(zerosInHandForCollapse, thermalChargesOnBoss) * 6;
    // Re-add a fresh Root Override so we test Root Override right after!
    syn = playCard(syn, 's4').battle;
    expect(syn.enemies[0].hp).toBe(bossHp3 - expectedCollapseLoss);
    syn = {
      ...syn,
      players: [
        {
          ...syn.players[0],
          hand: [
            { uid: 'r_keep1', defId: 'ds_whale_leap', upgraded: false },
            { uid: 'r_keep2', defId: 'ds_deep_dive', upgraded: false },
            { uid: 's7', defId: 'neu_root_override', upgraded: true },
          ],
        },
      ],
    };

    // Play s7 (Root 最高权限+, 0 cost): copies ALL remaining hand cards and opens interactive archive choice!
    const handBeforeRoot = syn.players[0].hand.filter((c) => c.uid !== 's7').length;
    expect(handBeforeRoot).toBeGreaterThanOrEqual(2);
    syn = playCard(syn, 's7').battle;
    expect(syn.players[0].hand.length).toBe(handBeforeRoot * 2);
    expect(syn.pendingHandChoice?.kind).toBe('archive_any');
    // While pendingHandChoice is active, cards cannot be played & turn cannot end
    expect(canPlayCard(syn, syn.players[0].hand[0].uid)).toBe(false);
    // Archive 2 selected cards (and verify Archive Echo would trigger when active)
    syn = {
      ...syn,
      players: [
        {
          ...syn.players[0],
          powers: { ...syn.players[0].powers, archiveEchoDmg: 7, archiveEchoBlock: 3 },
        },
      ],
    };
    const toArchive = [syn.players[0].hand[0].uid, syn.players[0].hand[1].uid];
    const bossHpBeforeArch = syn.enemies[0].hp;
    const blockBeforeArch = syn.players[0].block;
    const resolvedChoice = resolvePendingHandChoice(syn, toArchive);
    syn = resolvedChoice.battle;
    expect(syn.pendingHandChoice).toBeNull();
    expect(syn.players[0].hand.length).toBe(handBeforeRoot * 2 - 2);
    expect(syn.players[0].block).toBe(blockBeforeArch + 6);
    expect(syn.enemies[0].hp).toBe(bossHpBeforeArch - 14);

    // Verify synced Studio mechanics: 简单推理 dynamic -1 cost via 深思(1), 大铁盆防御 (+6 block, Busy 1, +1 Rice),
    // 算力短缺 (spends all remaining energy for White Rice + upgrade retain), 提交 PR (draws 2 if Open),
    // 单步验算 (深思(1)), 在线热修复 (unconditional heal), and 系统 (innate opening hand)!
    let syncB = startBattle({
      seed: 126,
      rngState: 126,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 60,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    syncB = {
      ...syncB,
      players: [
        {
          ...syncB.players[0],
          energy: 5,
          hp: 60,
          hand: [
            { uid: 'sy1', defId: 'ds_think_pulse', upgraded: false }, // 简单推理: 1 cost -> 0 after 1 play!
            { uid: 'sy2', defId: 'neu_hotfix_patch', upgraded: false }, // 在线热修复: 7 block + 7 heal immediately
            { uid: 'sy3', defId: 'ds_overclock_sandbox', upgraded: false }, // 大铁盆防御: 6 block, Busy 1, +1 Rice
            { uid: 'sy4', defId: 'ds_whale_tail_slap', upgraded: true }, // 算力短缺+: retain, spends remaining energy -> Rice!
          ],
        },
      ],
    };
    expect(getCardEffectiveCost(syncB.players[0], resolveCard(syncB.players[0].hand[0]))).toBe(1);
    expect(resolveCard(syncB.players[0].hand[3]).retain).toBe(true);
    expect(CARDS.ds_whale_tail_slap.kind).toBe('skill');

    // Play 在线热修复 (card #1): heals 7 without needing Deep Thought, +7 block, costs 1 -> energy = 4
    syncB = playCard(syncB, 'sy2').battle;
    expect(syncB.players[0].hp).toBe(67);
    expect(syncB.players[0].block).toBe(7);

    // Now cardsPlayedThisTurn === 1 -> 简单推理 dynamically costs 0!
    const pulseInst = syncB.players[0].hand.find((c) => c.uid === 'sy1')!;
    expect(getCardEffectiveCost(syncB.players[0], resolveCard(pulseInst))).toBe(0);
    expect(isCardThinkReady(syncB.players[0], resolveCard(pulseInst))).toBe(true);
    syncB = playCard(syncB, 'sy1', syncB.enemies[0].uid).battle;
    expect(syncB.players[0].energy).toBe(4); // played for 0!
    expect(syncB.players[0].zeroCostPlayedThisTurn).toBe(1);
    expect(syncB.players[0].thinkTriggersTurn).toBe(1);

    // Play 大铁盆防御 (cost 1 -> energy = 3): +6 block (13), Busy 1, +1 White Rice token!
    syncB = playCard(syncB, 'sy3').battle;
    expect(syncB.players[0].block).toBe(13);
    expect(syncB.players[0].drawPile[0].defId).toBe('ds_busy_token');
    expect(syncB.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(1);

    // Play 算力短缺+ with 3 energy remaining -> spends all 3 energy, adds 3 White Rice cards (total 4)!
    syncB = playCard(syncB, 'sy4').battle;
    expect(syncB.players[0].energy).toBe(0);
    expect(syncB.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(4);

    // Verify 系统 (innate) places innate cards into opening hand deterministically
    const origInnate = CARDS.ds_whale_leap.innate;
    CARDS.ds_whale_leap.innate = true;
    try {
      const innateDeck = makeDeck([
        'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive',
        'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive',
        'ds_deep_dive', 'ds_deep_dive', 'ds_whale_leap',
      ]);
      const innateB = startBattle({
        seed: 999,
        rngState: 999,
        nodeType: 'battle',
        characterId: 'deepseek',
        hp: 76,
        maxHp: 76,
        baseEnergy: 3,
        deck: innateDeck,
        relics: [],
        enemyDefIds: ['context_page'],
      });
      expect(innateB.players[0].hand.some((c) => c.defId === 'ds_whale_leap')).toBe(true);
      expect(extractCardKeywords(resolveCard(innateB.players[0].hand.find((c) => c.defId === 'ds_whale_leap')!)).map((k) => k.id)).toContain('system_innate');
    } finally {
      CARDS.ds_whale_leap.innate = origInnate;
    }

    // Verify single-use 开源 is consumed after playing ONCE, base 开源宣言 (2费) keeps ALL status cards permanently Open-Source,
    // and upgraded 开源宣言+ (3费) keeps ALL non-status cards permanently Open-Source!
    let osTest = startBattle({
      seed: 88,
      rngState: 88,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 8,
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_open_manifesto', 'ds_lora_fork', 'ds_cheap_api']),
      relics: [],
      enemyDefIds: ['boss_alignment_core'],
    });
    osTest = {
      ...osTest,
      players: [
        {
          ...osTest.players[0],
          energy: 8,
          hand: [
            { uid: 'os1', defId: 'ds_whale_leap', upgraded: false, openSourced: true },
            { uid: 'os2', defId: 'ds_deep_dive', upgraded: false },
            { uid: 'os3', defId: 'ds_open_manifesto', upgraded: false }, // base: all STATUS cards permanently open!
            { uid: 'os4', defId: 'ds_open_manifesto', upgraded: true }, // upgrade: all NON-STATUS cards permanently open!
            { uid: 'os5', defId: 'ds_cheap_api', upgraded: false }, // adds 1 服务器繁忙
            { uid: 'os6', defId: 'ds_lora_fork', upgraded: false },
          ],
        },
      ],
    };
    osTest = playCard(osTest, 'os1', osTest.enemies[0].uid).battle;
    const settledSingle = osTest.players[0].discardPile.find((c) => c.uid === 'os1')!;
    expect(settledSingle.openSourced).toBe(false);

    // Cast base 开源宣言 (cost 2): marks all status cards (including newly pushed 服务器繁忙!) permanently Open-Source!
    osTest = playCard(osTest, 'os3').battle;
    expect(osTest.players[0].powers.allStatusCardsOpenSourced).toBe(true);
    osTest = playCard(osTest, 'os5', osTest.enemies[0].uid).battle; // pushes 1 服务器繁忙 to drawPile top
    expect(osTest.players[0].drawPile[0].defId).toBe('ds_busy_token');
    expect(osTest.players[0].drawPile[0].openSourced).toBe(true);
    expect(osTest.players[0].drawPile[0].permanentOpenSourced).toBe(true);

    // Cast upgraded 开源宣言+ (cost 3): marks hand/draw/discard & newly generated non-status cards permanently open-sourced!
    osTest = playCard(osTest, 'os4').battle;
    expect(osTest.players[0].powers.allCardsOpenSourced).toBe(true);

    const permCard = osTest.players[0].hand.find((c) => c.uid === 'os2')!;
    expect(permCard.openSourced).toBe(true);
    expect(permCard.permanentOpenSourced).toBe(true);
    osTest = playCard(osTest, permCard.uid).battle;
    const settledPerm = osTest.players[0].discardPile.find((c) => c.uid === permCard.uid)!;
    expect(settledPerm.openSourced).toBe(true);
    expect(settledPerm.permanentOpenSourced).toBe(true);

    osTest = playCard(osTest, 'os6').battle;
    const riceGen = osTest.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId));
    expect(riceGen.length).toBe(3);
    expect(riceGen.every((p) => p.openSourced && p.permanentOpenSourced)).toBe(true);

    // Verify 插队重试 (+1 energy PER 服务器繁忙 drawn), 零信任网关 (+1/2 Guardrail then double), 双路投机解码 (繁忙 2), and 雷霆大思考 execute!
    let stB = startBattle({
      seed: 91,
      rngState: 91,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 8,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: ['sandbox_fuse'], // starts with 1 Guardrail
      enemyDefIds: ['boss_429'],
    });
    stB = {
      ...stB,
      enemies: [
        ...stB.enemies,
        {
          uid: 'e_norm',
          defId: 'overfit_sentinel',
          name: '过拟合哨兵',
          title: '执念方碑',
          hp: 56,
          maxHp: 56,
          block: 20,
          overclock: 0,
          intentIndex: 0,
          currentIntent: { type: 'attack', value: 10, label: '死记硬背' },
          motif: 'sentinel',
          tier: 'normal',
          alive: true,
          traits: [],
          traitCounter: 0,
          phase: 1,
          stunned: false,
          exposeBonus: 0,
          attentionStacks: 0,
          negateHits: 0,
          thorns: 0,
          damageTakenThisTurn: 0,
          maxSingleHitThisTurn: 0,
          stolenGold: 0,
        },
      ],
      players: [
        {
          ...stB.players[0],
          energy: 8,
          cardsPlayedThisTurn: 7,
          drawPile: [
            { uid: 'qb1', defId: 'ds_busy_token', upgraded: false },
            { uid: 'qb2', defId: 'ds_busy_token', upgraded: false },
            { uid: 'qb3', defId: 'ds_whale_leap', upgraded: false },
          ],
          hand: [
            { uid: 'st1', defId: 'ds_queue_jump', upgraded: false }, // draws 2 busy -> +2 energy!
            { uid: 'st3', defId: 'ds_double_inference', upgraded: true }, // 0 cost -> Busy 2!
            { uid: 'st4', defId: 'ds_whale_monolith', upgraded: false }, // Deep Thought(7): kills non-boss even through block!
            { uid: 'st5', defId: 'ds_whale_monolith', upgraded: true }, // Deep Thought(5): kills BOSS!
          ],
        },
      ],
    };
    const eBeforeQueue = stB.players[0].energy;
    stB = playCard(stB, 'st1').battle; // cost 1, drew 2 busy -> +2 energy => net +1!
    expect(stB.players[0].energy).toBe(eBeforeQueue - 1 + 2);

    // Full Risk Lockdown (全员风控拦截): archives all playable 0-cost cards in hand, grants +1 Guardrail per 2 cards, preserves block
    let zt = startBattle({
      seed: 91,
      rngState: 91,
      characterId: 'deepseek',
      baseEnergy: 3,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: [{ uid: 'zt_d', defId: 'ds_whale_leap', upgraded: false }],
      relics: [],
      hp: 80,
      maxHp: 80,
    });
    zt = {
      ...zt,
      players: [
        {
          ...zt.players[0],
          energy: 3,
          block: 20,
          negateHits: 1,
          busyConsumedThisTurn: 0,
          hand: [
            { uid: 'zt_play', defId: 'ds_zero_trust_gate', upgraded: false },
            { uid: 'zt_b1', defId: 'ds_busy_token', upgraded: false },
            { uid: 'zt_b2', defId: 'ds_busy_token', upgraded: false },
            { uid: 'zt_disc', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 },
            { uid: 'zt_keep', defId: 'ds_whale_leap', upgraded: false },
            { uid: 'zt_noise', defId: 'hallucination_noise', upgraded: false },
          ],
        },
      ],
    };
    zt = playCard(zt, 'zt_play').battle;
    expect(zt.players[0].block).toBe(20);
    expect(zt.players[0].negateHits).toBe(2); // 1 initial + floor(3 zero cards / 2) = 2
    expect(zt.players[0].busyConsumedThisTurn).toBe(2);
    expect(zt.players[0].hand.map((c) => c.uid)).toEqual(['zt_keep', 'zt_noise']);
    expect(zt.players[0].exhaustPile.map((c) => c.uid)).toEqual(
      expect.arrayContaining(['zt_play', 'zt_b1', 'zt_b2', 'zt_disc'])
    );

    let ztUp = startBattle({
      seed: 92,
      rngState: 92,
      characterId: 'deepseek',
      baseEnergy: 3,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: [{ uid: 'zt_d2', defId: 'ds_whale_leap', upgraded: false }],
      relics: [],
      hp: 80,
      maxHp: 80,
    });
    const ztUpInst = { uid: 'zt_plus', defId: 'ds_zero_trust_gate', upgraded: true };
    const ztUpRes = resolveCard(ztUpInst);
    expect(ztUpRes.cost).toBe(0);
    expect(ztUpRes.retain).toBe(true);
    expect(ztUpRes.exhaust).toBe(true);
    ztUp = { ...ztUp, players: [{ ...ztUp.players[0], hand: [ztUpInst] }] };
    ztUp = endPlayerTurn(ztUp);
    expect(ztUp.players[0].hand.some((c) => c.uid === 'zt_plus')).toBe(true);

    const busyBeforeDouble = stB.players[0].busyGeneratedCount;
    stB = playCard(stB, 'st3').battle; // 双路投机解码+ adds 2 服务器繁忙!
    expect(stB.players[0].busyGeneratedCount).toBe(busyBeforeDouble + 2);

    // Base 雷霆大思考 executes non-boss enemy cleanly!
    stB = playCard(stB, 'st4', 'e_norm').battle;
    expect(stB.enemies.find((e) => e.uid === 'e_norm')?.alive).toBe(false);

    // Upgraded 雷霆大思考+ executes BOSS cleanly!
    stB = playCard(stB, 'st5', stB.enemies[0].uid).battle;
    expect(stB.enemies[0].alive).toBe(false);
    expect(stB.status).toBe('victory');

    // Verify new 75-card mechanics: 拥塞充能 (block per busy in hand), 开源雪崩 (AoE per open-source), 深海共鸣 (1st 0-cost triggers twice)
    let p75 = startBattle({
      seed: 75,
      rngState: 75,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 8,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['overfit_sentinel', 'overfit_sentinel'],
    });
    p75 = {
      ...p75,
      players: [
        {
          ...p75.players[0],
          energy: 8,
          openSourceCount: 3,
          drawPile: [
            { uid: 'zb1', defId: 'ds_busy_token', upgraded: false },
            { uid: 'zb2', defId: 'ds_busy_token', upgraded: false },
          ],
          hand: [
            { uid: 'n1', defId: 'ds_abyss_echo_power', upgraded: false },
            { uid: 'n2', defId: 'ds_free_poke', upgraded: false }, // 0-cost #1 -> triggers TWICE! (5+5=10 dmg, Busy 2)
            { uid: 'n3', defId: 'ds_busy_feast', upgraded: false }, // draws 2 busy -> +12 block!
            { uid: 'n4', defId: 'ds_open_avalanche', upgraded: false }, // 10 + openSourceCount*2 AoE!
          ],
        },
      ],
    };
    p75 = playCard(p75, 'n1').battle;
    expect(p75.players[0].powers.firstZeroDouble).toBe(1);
    const e0Start = p75.enemies[0].hp;
    p75 = playCard(p75, 'n2', p75.enemies[0].uid).battle;
    expect(p75.players[0].firstZeroDoubledThisTurn).toBe(true);
    expect(p75.enemies[0].hp).toBe(e0Start - 10); // triggered twice!
    p75 = playCard(p75, 'n3').battle;
    expect(p75.players[0].block).toBe(12); // 2 服务器繁忙 in hand * 6 block!
    const osNow = p75.players[0].openSourceCount;
    const p75E1Before = p75.enemies[1].hp;
    p75 = playCard(p75, 'n4').battle; // 开源雪崩: 2E, 12 + os*2 AoE!
    expect(p75.enemies[1].hp).toBe(p75E1Before - (12 + osNow * 2));

    // Verify Rule-Purified Mechanics: 无限续饭协议, 思路重置, 零费齐射, 深海记忆固化 (retain hand + max 12!),
    // 反思二连 (bounces once per turn at 0 cost!), and real 系统 innate card (公开技术报告)!
    let optA = startBattle({
      seed: 404,
      rngState: 404,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 8,
      deck: makeDeck([
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_open_readme',
      ]),
      relics: [],
      enemyDefIds: ['overfit_sentinel', 'overfit_sentinel'],
    });
    // Real 系统 card 公开技术报告 starts in opening hand!
    expect(optA.players[0].hand.some((c) => c.defId === 'ds_open_readme')).toBe(true);

    optA = {
      ...optA,
      enemies: optA.enemies.map((e) => ({ ...e, traits: [] })),
      players: [
        {
          ...optA.players[0],
          energy: 12,
          hand: [
            { uid: 'a1', defId: 'ds_zero_finisher', upgraded: false }, // 无限续饭协议 (2E)
            { uid: 'a2', defId: 'ds_infinite_context', upgraded: false }, // 深海记忆固化 (3E Power -> max hand 12 & retain!)
            { uid: 'a3', defId: 'ds_thought_reboot', upgraded: false }, // 思路重置 (1E -> archive hand -> Rice+ & Open!)
            { uid: 'a4', defId: 'ds_zero_volley', upgraded: false }, // 零费齐射 (2E -> +2 Rice+ & AoE 5×zeros)
            { uid: 'a5', defId: 'ds_whale_leap', upgraded: false },
            { uid: 'a6', defId: 'ds_double_thought_slash', upgraded: false }, // 反思二连 (1E -> 深思(2): bounces at 0 cost once!)
          ],
        },
      ],
    };
    optA = playCard(optA, 'a1').battle;
    expect(optA.players[0].powers.riceAllUpgradedOpen).toBe(true);
    expect(optA.players[0].powers.riceTurnStartCount).toBe(1);

    optA = playCard(optA, 'a2').battle;
    expect(optA.players[0].powers.infiniteContextHandMax).toBe(12);

    // 反思二连 (cardsPlayedBefore=2 -> 深思(2) triggers -> bounces back to hand at 0 cost ONCE!)
    optA = playCard(optA, 'a6', optA.enemies[0].uid).battle;
    const bounced = optA.players[0].hand.find((c) => c.uid === 'a6')!;
    expect(bounced).toBeDefined();
    expect(resolveCard(bounced).cost).toBe(0);
    // Playing bounced copy a second time does NOT bounce infinitely
    optA = playCard(optA, 'a6', optA.enemies[0].uid).battle;
    expect(optA.players[0].hand.some((c) => c.uid === 'a6')).toBe(false);

    // 思路重置: archive 'a5' -> gains 1 White Rice (auto-upgraded & Open-Source via 无限续饭协议!) + Open-Sources 1 card!
    optA = playCard(optA, 'a3').battle;
    expect(optA.pendingHandChoice?.reward).toBe('rice_and_open_per_archived');
    optA = resolvePendingHandChoice(optA, ['a5']).battle;
    const rebootRice = optA.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId));
    expect(rebootRice.length).toBe(1);
    expect(rebootRice[0].upgraded).toBe(true);
    expect(rebootRice[0].openSourced).toBe(true);

    // 零费齐射: preview should match actual damage (1 existing 0-cost rice + 2 generated rice = 3 * 5 = 15 AoE!)
    const volleyInst = optA.players[0].hand.find((c) => c.uid === 'a4')!;
    expect(previewCardDamage(optA.players[0], resolveCard(volleyInst))).toBe(15);
    const e1HpVolley = optA.enemies[1].hp;
    optA = playCard(optA, 'a4').battle;
    expect(optA.enemies[1].hp).toBe(e1HpVolley - 15);
    expect(optA.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(3);

    // End turn with 深海记忆固化 active -> all 3 White Rice stay in hand + draws 5 + 1 turn-start Rice (9+ cards kept!)
    const riceHeldBeforeEnd = optA.players[0].hand.length;
    optA = endPlayerTurn(optA);
    expect(optA.players[0].hand.length).toBeGreaterThanOrEqual(riceHeldBeforeEnd + 1);

    // Verify Supply Chest (treasure) opens cleanly and awards a free plugin + gold!
    const chestRunBase = createInitialRun('deepseek', 555);
    const f8Node = chestRunBase.map.find((n) => n.floor === 8)!;
    const f7Parent = chestRunBase.map.find((n) => n.nextIds.includes(f8Node.id))!;
    let chestRun = enterMapNode({ ...chestRunBase, currentNodeId: f7Parent.id, floor: 7 }, f8Node.id);
    expect(chestRun.phase).toBe('treasure');
    expect(chestRun.treasure?.opened).toBe(false);
    expect(chestRun.treasure?.relicId).toBeDefined();
    const relicsBefore = chestRun.relics.length;
    const goldBefore = chestRun.gold;
    chestRun = {
      ...chestRun,
      treasure: chestRun.treasure ? { ...chestRun.treasure, isMimic: false } : null,
    };
    chestRun = openTreasureChest(chestRun);
    expect(chestRun.treasure?.opened).toBe(true);
    expect(chestRun.relics.length).toBe(relicsBefore + 1);
    expect(chestRun.gold).toBeGreaterThan(goldBefore);

    run = {
      ...run,
      battle: {
        ...run.battle!,
        players: [
          {
            ...run.battle!.players[0],
            energy: 3,
            hand: [
              ...run.battle!.players[0].hand,
              { uid: 'fin_atk', defId: 'ds_whale_leap', upgraded: false },
            ],
          },
        ],
        enemies: run.battle!.enemies.map((e, i) => ({
          ...e,
          hp: i === 0 ? 5 : 0,
          block: 0,
          negateHits: 0,
          hpBarsRemaining: 1,
          damageReductionPct: 0,
          invincibleTurns: 0,
          alive: i === 0,
        })),
      },
    };
    run = runPlayCard(run, 'fin_atk', run.battle!.enemies[0].uid);
    expect(run.phase).toBe('reward');
    run = claimRewardGold(run);
    run = pickRewardCard(run, run.reward!.cardChoices[0]);
    run = finishRewardToMap(run);
    expect(run.phase).toBe('map');
  });

  it('i18n architecture covers 100% of cards, keywords, plugins, enemies, events, and characters in English with accurate keyword & derivative parsing', () => {
    expect(SUPPORTED_LOCALES.map((l) => l.id)).toContain('zh-CN');
    expect(SUPPORTED_LOCALES.map((l) => l.id)).toContain('en');

    const hasCjk = (s: string) => /[\u4e00-\u9fff]/.test(s);

    // Every single card has complete English translation and follows naming hygiene
    for (const def of Object.values(CARDS)) {
      const tr = CONTENT_EN.cards[def.id];
      expect(tr, `Missing EN card translation for ${def.id}`).toBeDefined();
      expect(tr.name.length).toBeGreaterThan(0);
      expect(tr.description.length).toBeGreaterThan(0);
      expect(hasCjk(tr.name)).toBe(false);
      expect(hasCjk(tr.description)).toBe(false);
      expect(tr.name.toLowerCase()).not.toContain('armor');
      if (def.upgrade) {
        expect(tr.upgradeDescription, `Missing EN upgradeDescription for ${def.id}`).toBeTruthy();
        expect(hasCjk(tr.upgradeDescription!)).toBe(false);
      }
    }

    // Every keyword
    for (const kw of KEYWORDS) {
      const tr = CONTENT_EN.keywords[kw.id];
      expect(tr, `Missing EN keyword translation for ${kw.id}`).toBeDefined();
      expect(hasCjk(tr.term)).toBe(false);
      expect(hasCjk(tr.description)).toBe(false);
    }

    // Every plugin
    for (const relic of Object.values(RELICS)) {
      const tr = CONTENT_EN.relics[relic.id];
      expect(tr, `Missing EN relic translation for ${relic.id}`).toBeDefined();
      expect(hasCjk(tr.name)).toBe(false);
      expect(hasCjk(tr.description)).toBe(false);
      expect(hasCjk(tr.shortTag)).toBe(false);
    }

    // Every enemy + all intent labels
    for (const enemy of Object.values(ENEMIES)) {
      const tr = CONTENT_EN.enemies[enemy.id];
      expect(tr, `Missing EN enemy translation for ${enemy.id}`).toBeDefined();
      expect(tr.intentLabels.length).toBe(enemy.intents.length);
      expect(hasCjk(tr.name)).toBe(false);
      expect(hasCjk(tr.title)).toBe(false);
      for (const lbl of tr.intentLabels) {
        expect(hasCjk(lbl)).toBe(false);
      }
    }

    // Every event + all choices + multi-step stages
    for (const ev of EVENTS) {
      const tr = CONTENT_EN.events[ev.id];
      expect(tr, `Missing EN event translation for ${ev.id}`).toBeDefined();
      expect(hasCjk(tr.title)).toBe(false);
      expect(hasCjk(tr.body)).toBe(false);
      for (const ch of ev.choices) {
        const chTr = tr.choices[ch.id];
        expect(chTr, `Missing EN event choice ${ev.id}.${ch.id}`).toBeDefined();
        expect(hasCjk(chTr.label)).toBe(false);
        expect(hasCjk(chTr.detail)).toBe(false);
        expect(hasCjk(chTr.outcomeText)).toBe(false);
        if (chTr.failOutcomeText) expect(hasCjk(chTr.failOutcomeText)).toBe(false);
        if (chTr.conditionLabel) expect(hasCjk(chTr.conditionLabel)).toBe(false);
        if (chTr.badgeTag) expect(hasCjk(chTr.badgeTag)).toBe(false);
        if (ch.addCardId) {
          const zhCardName = CARDS[ch.addCardId].name;
          const enCardName = CONTENT_EN.cards[ch.addCardId].name;
          expect(ch.detail, `Event ${ev.id}.${ch.id} ZH detail missing ${zhCardName}`).toContain(`「${zhCardName}」`);
          expect(chTr.detail, `Event ${ev.id}.${ch.id} EN detail missing ${enCardName}`).toContain(`"${enCardName}"`);
        }
      }
      if (ev.stages) {
        expect(tr.stages, `Missing EN stages for ${ev.id}`).toBeDefined();
        for (const [sid, st] of Object.entries(ev.stages)) {
          const stTr = tr.stages?.[sid];
          expect(stTr, `Missing EN stage ${ev.id}.${sid}`).toBeDefined();
          expect(hasCjk(stTr!.body)).toBe(false);
          for (const ch of st.choices) {
            const chTr = stTr!.choices[ch.id];
            expect(chTr, `Missing EN stage choice ${ev.id}.${sid}.${ch.id}`).toBeDefined();
            expect(hasCjk(chTr.label)).toBe(false);
            expect(hasCjk(chTr.detail)).toBe(false);
            expect(hasCjk(chTr.outcomeText)).toBe(false);
            if (chTr.failOutcomeText) expect(hasCjk(chTr.failOutcomeText)).toBe(false);
            if (chTr.conditionLabel) expect(hasCjk(chTr.conditionLabel)).toBe(false);
            if (chTr.badgeTag) expect(hasCjk(chTr.badgeTag)).toBe(false);
          }
        }
      }
    }

    // Every character
    for (const id of CHARACTER_ORDER) {
      const tr = CONTENT_EN.characters[id];
      expect(tr, `Missing EN character translation for ${id}`).toBeDefined();
      expect(hasCjk(tr.name)).toBe(false);
      expect(hasCjk(tr.quote)).toBe(false);
      expect(tr.bio.every((line) => !hasCjk(line))).toBe(true);
    }

    // Verify English keyword highlighting & derivative card extraction
    const enKws = getLocalizedKeywords('en');
    const enMap = getLocalizedCardNameToIdMap('en');

    const enStream = localizeResolvedCard(
      resolveCard({ uid: 'en1', defId: 'ds_token_stream', upgraded: false }),
      'en'
    );
    expect(extractCardKeywords(enStream, enKws, true).map((k) => k.id)).toEqual([
      'deep_thought',
      'white_rice',
    ]);
    expect(
      tokenizeDescription(enStream.description, enKws, true).some(
        (seg) => seg.keyword?.id === 'deep_thought' && seg.text === 'Deep Thought'
      )
    ).toBe(true);

    const enEcho = localizeResolvedCard(
      resolveCard({ uid: 'en2', defId: 'ds_archive_echo', upgraded: false }),
      'en'
    );
    expect(extractCardKeywords(enEcho, enKws, true).map((k) => k.id)).toEqual(['archive']);

    const enLora = localizeResolvedCard(
      resolveCard({ uid: 'en3', defId: 'ds_lora_fork', upgraded: false }),
      'en'
    );
    expect(extractCardKeywords(enLora, enKws, true).map((k) => k.id)).toEqual([
      'white_rice',
    ]);

    const enCheap = localizeResolvedCard(
      resolveCard({ uid: 'en4', defId: 'ds_cheap_api', upgraded: false }),
      'en'
    );
    expect(extractReferencedCards(enCheap, enMap).map((c) => c.id)).toEqual(['ds_busy_token']);

    const zhSupermarket = resolveCard({ uid: 'hl1', defId: 'gift_supermarket', upgraded: false });
    const zhInfinite = resolveCard({ uid: 'hl2', defId: 'ds_infinite_context', upgraded: false });
    expect(extractCardKeywords(zhSupermarket).map((k) => k.id)).toContain('hand_limit');
    expect(extractCardKeywords(zhInfinite).map((k) => k.id)).toContain('hand_limit');
    expect(extractCardKeywords(localizeResolvedCard(zhSupermarket, 'en'), enKws, true).map((k) => k.id)).toContain('hand_limit');
    expect(extractCardKeywords(localizeResolvedCard(zhInfinite, 'en'), enKws, true).map((k) => k.id)).toContain('hand_limit');

    const baseRun = createInitialRun('deepseek', 2026);
    const baseBattle = startBattle({
      seed: 2026,
      rngState: 2026,
      act: 1,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: baseRun.hp,
      maxHp: baseRun.maxHp,
      baseEnergy: 3,
      deck: baseRun.deck,
      relics: [],
      enemyDefIds: ['en_overheat_fan'],
    });
    const basePlayer = baseBattle.players[0];
    expect(getHandLimitInfo(basePlayer)).toMatchObject({
      current: 10,
      defaultLimit: 10,
      minLimit: 4,
      isFull: false,
      hasOverflowBurn: false,
      clampedToMin: false,
    });
    expect(
      getHandLimitInfo({ ...basePlayer, relics: ['cp_bounded_decode'] })
    ).toMatchObject({
      current: 6,
      modifiers: [{ source: 'bounded_decode', fixed: 6 }],
    });
    expect(
      getHandLimitInfo({
        ...basePlayer,
        powers: { ...basePlayer.powers, infiniteContextHandMax: 12 },
      })
    ).toMatchObject({
      current: 12,
      modifiers: [{ source: 'infinite_context', baseOverride: 12 }],
    });
    expect(
      getHandLimitInfo({
        ...basePlayer,
        relics: ['virus_oom_cap'],
        handLimitPenalty: 2,
      })
    ).toMatchObject({
      current: 8,
      modifiers: [{ source: 'virus_oom_cap', delta: -2 }],
    });
    expect(
      getHandLimitInfo({
        ...basePlayer,
        relics: ['cp_overflow_nuke'],
        handLimitPenalty: 4,
      })
    ).toMatchObject({
      current: 6,
      hasOverflowBurn: true,
      modifiers: [{ source: 'overflow_nuke', delta: -4 }],
    });
    expect(
      getHandLimitInfo({
        ...basePlayer,
        relics: ['virus_oom_cap', 'cp_overflow_nuke'],
        handLimitPenalty: 8,
      })
    ).toMatchObject({
      current: 4,
      clampedToMin: true,
      modifiers: [
        { source: 'virus_oom_cap', delta: -2 },
        { source: 'overflow_nuke', delta: -4 },
        { source: 'oom_leak', delta: -2 },
      ],
    });

    // Verify floating combat popups translate embedded Chinese card names cleanly into English
    expect(localizeCombatPopup('开源 MIT 开源协议', 'en')).toBe('Open: MIT License');
    expect(localizeCombatPopup('0费 鲸跃', 'en')).toBe('0-Cost: Whale Breach');
    expect(localizeCombatPopup('减费 深潜', 'en')).toBe('-1 Cost: Deep Dive');
    expect(localizeCombatPopup('深思进度跨回合累积！', 'en')).toBe('Deep Thought Persists!');
    expect(localizeCombatPopup('深思计数持续 2 回合！', 'en')).toBe('Deep Thought Lasts 2 Turns!');
    expect(localizeCombatPopup('宕机警告就绪', 'en')).toBe('Outage Alert Ready');
    expect(localizeCombatPopup('深思翻倍 ×4！', 'en')).toBe('Deep Thought ×4!');
    expect(localizeCombatPopup('摇人凑算力 +2算力', 'en')).toBe('Crowdsource +2E');
    expect(localizeCombatPopup('卡顿反杀 ×2！', 'en')).toBe('Lag Counter ×2!');
    expect(localizeCombatPopup('白饭翻倍 +3！', 'en')).toBe('White Rice Doubled +3!');
    expect(localizeCombatPopup('护甲留存 75%', 'en')).toBe('Keep 75% Armor');
  });

  it('4-Tier Rarity Pyramid Overhaul: verifies rarity swaps, Common two-way upgrades, Rare high-ceiling scalers, Epic 75% retain, and Legendary persistThinkProgress', () => {
    // 1. Verify exact zero-sum rarity swaps
    expect(CARDS.ds_quant_probe.rarity).toBe('rare');
    expect(CARDS.ds_lora_fork.rarity).toBe('rare');
    expect(CARDS.ds_local_weight.rarity).toBe('rare');
    expect(CARDS.ds_open_avalanche.rarity).toBe('rare');
    expect(CARDS.ds_chain_epiphany.rarity).toBe('rare');

    expect(CARDS.ds_overloaded_wall.rarity).toBe('common');
    expect(CARDS.ds_think_barrier.rarity).toBe('common');
    expect(CARDS.ds_elastic_scale.rarity).toBe('common');

    expect(CARDS.ds_fp8_quant.rarity).toBe('epic');
    expect(CARDS.ds_denoise_sandbox.rarity).toBe('epic');
    expect(CARDS.ds_prometheus.rarity).toBe('epic');
    expect(CARDS.ds_double_inference.rarity).toBe('epic');

    expect(CARDS.ds_zero_finisher.rarity).toBe('legendary');
    expect(CARDS.ds_long_cot_beam.rarity).toBe('legendary');
    expect(CARDS.ds_long_chain_scale.rarity).toBe('legendary');
    expect(CARDS.ds_long_chain_scale.kind).toBe('power');

    // 2. Verify Common two-way upgrades (429 紧急挡枪, 深海横扫, 中等推理强度)
    let cm = startBattle({
      seed: 201,
      rngState: 201,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 6,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['overfit_sentinel', 'overfit_sentinel'],
    });
    cm = {
      ...cm,
      enemies: cm.enemies.map((e) => ({ ...e, traits: [] })),
      players: [
        {
          ...cm.players[0],
          energy: 6,
          drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap']),
          hand: [
            { uid: 'cm1', defId: 'ds_busy_shield', upgraded: false }, // 0E: +7 block, Open-Source 1, Busy 1
            { uid: 'cm2', defId: 'ds_thought_shield', upgraded: false }, // 1E: +6 block, draw 1, Deep Thought(2): +6 block
            { uid: 'cm3', defId: 'ds_sweeping_wave', upgraded: false }, // 1E: 6 AoE + 4 block, Deep Thought(2): +6 AoE
            { uid: 'cm4', defId: 'ds_whale_leap', upgraded: false },
          ],
        },
      ],
    };
    cm = playCard(cm, 'cm1').battle; // +7 block, open-sources 1 hand card, Busy 1
    expect(cm.players[0].block).toBe(7);
    expect(cm.players[0].hand.some((c) => c.openSourced)).toBe(true);
    expect(cm.players[0].drawPile[0].defId).toBe('ds_busy_token');

    const handBeforeMid = cm.players[0].hand.length;
    cm = playCard(cm, 'cm2').battle; // cardsPlayedBefore=1 (<2): +6 block (13), draw 1
    expect(cm.players[0].block).toBe(13);
    expect(cm.players[0].hand.length).toBe(handBeforeMid); // -1 played + 1 drawn

    const e0HpSweep = cm.enemies[0].hp;
    const e1HpSweep = cm.enemies[1].hp;
    cm = playCard(cm, 'cm3').battle; // cardsPlayedBefore=2 (>=2): 6+6=12 AoE AND +4 block (17)!
    expect(cm.enemies[0].hp).toBe(e0HpSweep - 12);
    expect(cm.enemies[1].hp).toBe(e1HpSweep - 12);
    expect(cm.players[0].block).toBe(17);

    // 3. Verify Rare high-ceiling scalers:
    //    - 列表式结论 (8 * 2^thinkTriggersTurn)
    //    - 大铁盆加餐 (Pinned, +7 block + 1 White Rice, Deep Thought(3): duplicate ALL White Rice in hand!)
    //    - 卡顿反向输出 (8 dmg + 8 dmg & draw 1 per busyConsumedThisTurn from played OR archived Server Busy!)
    //    - 摇人凑算力 (draw 3 + 1 energy per 2 zero-cost cards in hand!)
    let rareB = startBattle({
      seed: 202,
      rngState: 202,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 10,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    rareB = {
      ...rareB,
      players: [
        {
          ...rareB.players[0],
          energy: 10,
          thinkTriggersTurn: 2, // 2 Deep Thought triggers already -> 8 * 2^2 = 32!
          cardsPlayedThisTurn: 3, // Deep Thought(3) ready!
          drawPile: makeDeck([
            'ds_rice_bowl',
            'ds_rice_refill',
            'ds_rice_crispy',
            'ds_busy_token',
            'ds_whale_leap',
            'ds_whale_leap',
          ]),
          hand: [
            { uid: 'r_conc', defId: 'ds_deep_conclusion', upgraded: false },
            { uid: 'r_rice1', defId: 'ds_rice_bowl', upgraded: false },
            { uid: 'r_rice2', defId: 'ds_rice_iron_basin', upgraded: false },
            { uid: 'r_basin', defId: 'ds_branch_verify', upgraded: false },
            { uid: 'r_busy1', defId: 'ds_busy_token', upgraded: false },
            { uid: 'r_busy2', defId: 'ds_busy_token', upgraded: false },
            { uid: 'r_prune', defId: 'ds_weight_prune', upgraded: false },
            { uid: 'r_arb', defId: 'ds_busy_arbitrage', upgraded: false },
          ],
        },
      ],
    };

    // 列表式结论: preview & actual = 8 * 2^2 = 32!
    expect(previewCardDamage(rareB.players[0], resolveCard(rareB.players[0].hand[0]))).toBe(32);
    const bossHpConc = rareB.enemies[0].hp;
    rareB = playCard(rareB, 'r_conc', rareB.enemies[0].uid).battle;
    expect(rareB.enemies[0].hp).toBe(bossHpConc - 32);

    // 大铁盆加餐: adds 1 White Rice (2 -> 3), then Deep Thought(3) duplicates ALL 3 White Rice -> 6 White Rice!
    rareB = playCard(rareB, 'r_basin').battle;
    expect(rareB.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(6);

    // 卡顿反向输出: play 1 Server Busy (+1 busyConsumedThisTurn) + prune 1 Server Busy from draw pile (+1 = 2)!
    rareB = playCard(rareB, 'r_busy1').battle;
    expect(rareB.players[0].busyConsumedThisTurn).toBe(1);
    rareB = playCard(rareB, 'r_prune').battle; // archives the draw-pile busy -> busyConsumedThisTurn = 2!
    expect(rareB.players[0].busyConsumedThisTurn).toBe(2);
    expect(rareB.players[0].hand.some((c) => c.uid === 'r_busy2')).toBe(true); // hand busy is untouched

    const arbInst = rareB.players[0].hand.find((c) => c.uid === 'r_arb')!;
    expect(previewCardDamage(rareB.players[0], resolveCard(arbInst))).toBe(8 + 2 * 6); // 20!
    const bossHpArb = rareB.enemies[0].hp;
    const handBeforeArb = rareB.players[0].hand.length;
    rareB = playCard(rareB, 'r_arb', rareB.enemies[0].uid).battle;
    // r_conc dealt 32 dmg to HTTP Gateway Golem -> 503 Expose(+2) boosts 20 -> 22 dmg!
    expect(rareB.enemies[0].hp).toBe(bossHpArb - 22);
    expect(rareB.players[0].hand.length).toBe(handBeforeArb - 1); // no draw from busy cards anymore

    // 摇人凑算力: draw 2 cards, +1 Compute per 0-cost card drawn (existing zeros in hand do NOT count)!
    let moeB = startBattle({
      seed: 203,
      rngState: 203,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    moeB = {
      ...moeB,
      players: [
        {
          ...moeB.players[0],
          energy: 3,
          drawPile: makeDeck(['ds_rice_bowl', 'ds_rice_refill', 'ds_rice_crispy']),
          hand: [
            { uid: 'm1', defId: 'ds_moe_routing', upgraded: false },
            { uid: 'm2', defId: 'ds_busy_token', upgraded: false }, // existing 0-cost in hand — does not count
          ],
        },
      ],
    };
    moeB = playCard(moeB, 'm1').battle; // costs 1 (3->2), draws 2 zero-cost cards -> +2E => 4 energy!
    expect(moeB.players[0].energy).toBe(4);
    expect(moeB.players[0].hand.some((c) => c.uid === 'm2')).toBe(true);

    // Upgraded 摇人凑算力+: draws 3 cards, +1 Compute per 0-cost card drawn -> +3E!
    let moeUp = {
      ...moeB,
      players: [
        {
          ...moeB.players[0],
          energy: 3,
          drawPile: makeDeck(['ds_rice_bowl', 'ds_rice_refill', 'ds_rice_crispy']),
          hand: [{ uid: 'm1u', defId: 'ds_moe_routing', upgraded: true }],
        },
      ],
    };
    moeUp = playCard(moeUp, 'm1u').battle; // costs 1 (3->2), draws 3 zero-cost cards -> +3E => 5 energy!
    expect(moeUp.players[0].energy).toBe(5);

    // 4. Verify 长期记忆+ (1E, retains 75% Armor) + 等等，我再想想 (2-turn sliding window for Deep Thought plays!)
    expect(CARDS.ds_double_thought_slash.name).toBe('额度重置');
    expect(CARDS.ds_silent_abyss.name).toBe('深度睡眠');
    expect(CARDS.ds_snapshot_persist.name).toBe('长期记忆');
    expect(CARDS.ds_open_ecosystem.name).toBe('GitHub 星标成就');
    expect(CARDS.ds_busy_storm.name).toBe('宕机警告');

    let legB = startBattle({
      seed: 204,
      rngState: 204,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['overfit_sentinel'],
    });
    legB = {
      ...legB,
      enemies: [
        { ...legB.enemies[0], currentIntent: { type: 'defend', value: 8, label: '防御测试' } },
      ],
      players: [
        {
          ...legB.players[0],
          energy: 5,
          block: 20,
          drawPile: makeDeck([
            'ds_token_stream', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
            'ds_token_stream', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
          ]),
          hand: [
            { uid: 'l1', defId: 'ds_snapshot_persist', upgraded: true }, // 1E: 75% Armor retain!
            { uid: 'l2', defId: 'ds_long_chain_scale', upgraded: false }, // 2E: 2-turn Deep Thought window!
            { uid: 'l3', defId: 'ds_whale_leap', upgraded: false }, // 1E
          ],
        },
      ],
    };
    legB = playCard(legB, 'l1').battle; // Turn 1 card #1
    legB = playCard(legB, 'l2').battle; // Turn 1 card #2
    legB = playCard(legB, 'l3', legB.enemies[0].uid).battle; // Turn 1 card #3
    expect(legB.players[0].cardsPlayedThisTurn).toBe(3);
    expect(legB.players[0].powers.retainBlockPercent).toBe(75);
    expect(legB.players[0].powers.persistThinkProgress).toBe(true);

    // End Turn 1 -> Turn 2 starts with 75% of 20 = 15 Armor AND carried = 3 (effective = 3)!
    legB = endPlayerTurn(legB);
    expect(legB.players[0].block).toBe(15);
    expect(legB.players[0].cardsPlayedThisTurn).toBe(0);
    expect(legB.players[0].carriedThinkPlaysFromPrevTurn).toBe(3);
    expect(getEffectiveThinkPlayCount(legB.players[0])).toBe(3);
    const streamT2 = legB.players[0].hand.find((c) => c.defId === 'ds_token_stream')!;
    expect(isCardThinkReady(legB.players[0], resolveCard(streamT2))).toBe(true);

    // Play ONLY 1 card in Turn 2 (狂炫白饭 triggers 深思(2) using Turn 1's carried 3 plays -> adds 1 White Rice!)
    const riceBeforeT2 = legB.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length;
    legB = playCard(legB, streamT2.uid, legB.enemies[0].uid).battle;
    expect(legB.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(riceBeforeT2 + 1);
    expect(legB.players[0].cardsPlayedThisTurn).toBe(1);
    expect(getEffectiveThinkPlayCount(legB.players[0])).toBe(4);

    // End Turn 2 -> Turn 1's 3 plays CLEAR! Turn 3 carries ONLY Turn 2's 1 play (effective = 1, NOT 4!)
    legB = endPlayerTurn(legB);
    expect(legB.players[0].cardsPlayedThisTurn).toBe(0);
    expect(legB.players[0].carriedThinkPlaysFromPrevTurn).toBe(1);
    expect(getEffectiveThinkPlayCount(legB.players[0])).toBe(1);
    const streamT3 = legB.players[0].hand.find((c) => c.defId === 'ds_token_stream')!;
    if (streamT3) {
      expect(isCardThinkReady(legB.players[0], resolveCard(streamT3))).toBe(false);
    }

    // Play 0 cards in Turn 3 -> End Turn 3 -> Turn 4 has carried = 0!
    legB = endPlayerTurn(legB);
    expect(legB.players[0].carriedThinkPlaysFromPrevTurn).toBe(0);
    expect(getEffectiveThinkPlayCount(legB.players[0])).toBe(0);
  });

  it('Tiered 99-Plugin Overhaul (48 standard + 43 checkpoint overclock + 8 virus): verifies rarity tiers, starter balance, deduplicated plugins, one-time UPS exhaustion, and zero forced downsides', () => {
    const allRelics = Object.values(RELICS);
    expect(allRelics.length).toBe(119);
    const standardRelics = allRelics.filter((r) => !r.checkpointOnly);
    expect(standardRelics.length).toBe(68);
    expect(standardRelics.filter((r) => r.owner === 'deepseek').length).toBe(10);
    expect(standardRelics.filter((r) => r.owner === 'gpt').length).toBe(10);
    expect(standardRelics.filter((r) => r.owner === 'claude').length).toBe(10);
    expect(standardRelics.filter((r) => r.owner === 'gemini').length).toBe(10);
    expect(standardRelics.filter((r) => !r.owner).length).toBe(28);
    expect(allRelics.filter((r) => r.rarity === 'starter').length).toBe(4);
    expect(allRelics.filter((r) => r.rarity === 'common').length).toBe(16);
    expect(allRelics.filter((r) => r.rarity === 'rare').length).toBe(24);
    expect(allRelics.filter((r) => r.rarity === 'shop').length).toBe(9);
    expect(allRelics.filter((r) => r.rarity === 'boss').length).toBe(55);
    expect(standardRelics.filter((r) => r.rarity === 'boss').length).toBe(12);
    expect(allRelics.filter((r) => r.rarity === 'event').length).toBe(3);
    expect(allRelics.filter((r) => r.rarity === 'virus').length).toBe(8);
    // Random boss pool excludes checkpointOnly Overclock plugins!
    expect(getEligibleRelicsForRun('deepseek', ['deep_weights'], ['boss']).length).toBe(6);
    expect(getEligibleRelicsForRun('gpt', ['gpt_futures_whitepaper'], ['boss']).length).toBe(6);
    expect(allRelics.some((r) => r.name.includes('护甲'))).toBe(false);
    expect(
      Object.values(CONTENT_EN.relics).some((r) => r.name.toLowerCase().includes('armor'))
    ).toBe(false);

    // 1. Starter (`开源权重`): opens 1 card + adds 1 White Rice (3/3 energy)
    const starterB = startBattle({
      seed: 301,
      rngState: 301,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck([
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_deep_dive', 'ds_deep_dive',
      ]),
      relics: ['deep_weights'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(starterB.players[0].energy).toBe(3);
    expect(starterB.players[0].openSourceCount).toBe(1);
    expect(starterB.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId)).length).toBe(1);

    // 2. Boss Starter Upgrade (`满血 R1 权重`): replaces `deep_weights`, T1 Rice+, opens 1 card EVERY turn
    let r1Run = createInitialRun('deepseek', 302);
    expect(getEligibleRelicsForRun('deepseek', r1Run.relics, ['boss'])).toContain('r1_full_weights');
    r1Run = {
      ...r1Run,
      gold: 300,
      phase: 'shop',
      shop: {
        cards: [],
        relics: [{ id: 'sr_0', relicId: 'r1_full_weights', price: 150, sold: false }],
        purgePrice: 60,
        purgeUsed: false,
      },
    };
    r1Run = buyShopRelic(r1Run, 'sr_0');
    expect(r1Run.relics).toContain('r1_full_weights');
    expect(r1Run.relics).not.toContain('deep_weights');

    let r1B = startBattle({
      seed: 303,
      rngState: 303,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck([
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
        'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive',
      ]),
      relics: ['r1_full_weights'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(r1B.players[0].hand.some((c) => RICE_TOKEN_IDS.includes(c.defId) && c.upgraded)).toBe(true);
    expect(r1B.players[0].openSourceCount).toBe(1);
    r1B = endPlayerTurn(r1B); // Turn 2 opens 1 again!
    expect(r1B.players[0].openSourceCount).toBe(2);

    // 3. Rebuilt combat plugins (non-StS originality redesign):
    //    kv_cache (3-stage warmup: T1 +5A, T2 +1D, T3 +6 Atk), archive_capacitor (every 3 archives: 9 AoE + 6A + 1D),
    //    reflect_mirror (elemental reaction refract), checkpoint_anchor (bank <=2 Skill/Power E + 3A/E),
    //    backup_battery (16+ incoming attack dmg failover), salvaged_heatsink (<50% HP save)
    let pB = startBattle({
      seed: 304,
      rngState: 304,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 50,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck([
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
        'ds_deep_dive', 'ds_deep_dive',
      ]),
      relics: [
        'kv_cache',
        'peak_hour_cluster',
        'busy_cushion',
        'warmup_script',
        'rice_ladle',
        'archive_capacitor',
        'reviewer_approval',
        'reflect_mirror',
        'checkpoint_anchor',
        'backup_battery',
        'salvaged_heatsink',
        'guardrail_pack',
        'sandbox_fuse',
        'mit_scroll',
      ],
      enemyDefIds: ['overfit_sentinel'],
    });
    // peak_hour_cluster (+1E = 6E), kv_cache no longer grants Turn 1 Armor
    expect(pB.players[0].maxEnergy).toBe(6);
    expect(pB.players[0].block).toBe(0);

    pB = {
      ...pB,
      enemies: [
        {
          ...pB.enemies[0],
          hp: 15,
          block: 10,
          traits: [],
          currentIntent: { type: 'multi_attack', value: 60, times: 2, label: '测试致死二连' },
        },
      ],
      players: [
        {
          ...pB.players[0],
          hp: 10,
          block: 12,
          energy: 6,
          negateHits: 1,
          drawPile: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
          hand: [
            { uid: 'pl_atk', defId: 'ds_whale_leap', upgraded: false }, // 6 + 10 (reviewer pierce!) = 16 total!
            { uid: 'pl_r1', defId: 'ds_rice_bowl', upgraded: false },
            { uid: 'pl_r2', defId: 'ds_rice_bowl', upgraded: false },
            { uid: 'pl_r3', defId: 'ds_rice_bowl', upgraded: false },
          ],
        },
      ],
    };
    // Test reviewer_approval piercing kill grants +2 maxHpBonus!
    expect(previewCardDamage(pB.players[0], resolveCard(pB.players[0].hand[0]))).toBe(16);
    const afterKill = playCard(pB, 'pl_atk', pB.enemies[0].uid).battle;
    expect(afterKill.players[0].counters.reviewerMaxHpBonus).toBe(2);

    // Test rice_ladle every 2nd rice + archive_capacitor (in-turn draws stay on the draw pile; GC only changes even-turn opening hands)
    let r2: typeof pB = {
      ...pB,
      enemies: [{ ...pB.enemies[0], hp: 90, block: 0, currentIntent: { type: 'attack' as const, value: 25, label: '重击' } }],
      players: [
        {
          ...pB.players[0],
          hp: 42,
          block: 0,
          negateHits: 0,
          energy: 2,
          firstAttackUsedBattle: true,
          midTurnDrawPhase: true,
          discardPile: [{ uid: 'disc_only', defId: 'ds_deep_dive', upgraded: false }],
        },
      ],
    };
    const topDrawUid = r2.players[0].drawPile[0]?.uid;
    r2 = playCard(r2, 'pl_r1', r2.enemies[0].uid).battle;
    r2 = playCard(r2, 'pl_r2', r2.enemies[0].uid).battle; // 2nd rice -> rice_ladle draws 1 from the draw pile
    expect(r2.players[0].hand.some((c) => c.uid === topDrawUid)).toBe(true);
    expect(r2.players[0].hand.some((c) => c.uid === 'disc_only')).toBe(false);
    expect(r2.players[0].discardPile.some((c) => c.uid === 'disc_only')).toBe(true);
    expect(r2.players[0].block).toBe(0);
    r2 = playCard(r2, 'pl_r3', r2.enemies[0].uid).battle;
    expect(r2.enemies[0].hp).toBe(90 - 4 - 4 - 4);

    // End turn: enemy hits for 25 (>10 HP loss!) -> sandbox_fuse removes itself & heals 50% Max HP
    r2 = endPlayerTurn(r2);
    expect(r2.players[0].counters.heatsinkTriggeredBattle).toBe(1);
    expect(r2.players[0].relics).not.toContain('sandbox_fuse');
    expect(r2.players[0].removedRelicsBattle).toContain('sandbox_fuse');
    expect(r2.players[0].hp).toBeGreaterThan(42);

    // 4. Rebuilt Boss rule-benders:
    //    - overclock_bus (Attack HP damage applies 2 random element stacks)
    let tempB = startBattle({
      seed: 315,
      rngState: 315,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck([
        'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap',
      ]),
      relics: ['overclock_bus'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(tempB.players[0].hand.length).toBe(5); // no longer +2 draw!
    tempB = { ...tempB, enemies: [{ ...tempB.enemies[0], block: 0 }] };
    tempB = playCard(tempB, tempB.players[0].hand[0].uid, tempB.enemies[0].uid).battle;
    expect(Object.values(tempB.enemies[0].elements ?? {}).reduce((a, b) => a + (b ?? 0), 0)).toBe(2);

    //    - truncated_sampler (Hand Limit fixed at 40)
    const ctxB = startBattle({
      seed: 316,
      rngState: 316,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(Array(8).fill('ds_whale_leap')),
      relics: ['truncated_sampler'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(getHandLimitInfo(ctxB.players[0]).current).toBe(40);
    expect(previewCardDamage(ctxB.players[0], resolveCard(ctxB.players[0].hand[0]))).toBe(6);

    // 5. Economy / Camp / Shop / Reward:
    //    - `quant_core` no longer locks campRest; `sft_catalyst` upgrades 1 card when Resting!
    let campRun = createInitialRun('deepseek', 305);
    campRun = { ...campRun, phase: 'camp', hp: 40, relics: ['deep_weights', 'quant_core'] };
    expect(campRest(campRun).hp).toBe(40 + Math.max(15, Math.round(76 * 0.3)));
    const sftRestRun = campRest({ ...campRun, relics: ['deep_weights', 'sft_catalyst', 'salvaged_heatsink'] });
    expect(sftRestRun.hp).toBe(40 + Math.max(15, Math.round(76 * 0.3)) + 8);
    expect(sftRestRun.deck.filter((c) => c.upgraded).length).toBe(1);

    //    - `vip_api_key`: 3rd purchase per shop visit is FREE; `async_context_box` no longer locks purge
    let shopRun = createInitialRun('deepseek', 306);
    shopRun = {
      ...shopRun,
      gold: 300,
      phase: 'shop',
      relics: ['deep_weights', 'vip_api_key'],
      shop: {
        cards: [
          { id: 'sc_0', defId: 'ds_whale_leap', price: 100, sold: false },
          { id: 'sc_1', defId: 'ds_deep_dive', price: 80, sold: false },
          { id: 'sc_2', defId: 'ds_whale_leap', price: 120, sold: false },
        ],
        relics: [{ id: 'sr_0', relicId: 'bounty_crawler', price: 95, sold: false }],
        purgePrice: 60,
        purgeUsed: false,
        purchasesThisVisit: 0,
      },
    };
    shopRun = buyShopCard(shopRun, 'sc_0'); // 1st: paid 100 -> 200
    shopRun = buyShopCard(shopRun, 'sc_1'); // 2nd: paid 80 -> 120
    shopRun = buyShopCard(shopRun, 'sc_2'); // 3rd: FREE! -> still 120
    expect(shopRun.gold).toBe(120);
    expect(shopRun.shop?.purgePrice).toBe(60);
    expect(
      purgeShopCard({ ...shopRun, relics: [...shopRun.relics, 'async_context_box'] }, shopRun.deck[0].uid)
        .deck.length
    ).toBe(shopRun.deck.length - 1);

    //    - `free_reroll_chip` allows 2 free rerolls; `arch_seal` grows +3 MaxHP when adding Epic/Legendary!
    let rewRun = createInitialRun('deepseek', 307);
    rewRun = {
      ...rewRun,
      gold: 0,
      phase: 'reward',
      relics: ['deep_weights', 'free_reroll_chip', 'arch_seal'],
      reward: {
        gold: 40,
        goldClaimed: false,
        cardChoices: ['ds_background_cluster', 'ds_deep_dive'], // Epic card!
        upgradedChoiceIds: ['ds_background_cluster'],
        cardClaimed: false,
        relicId: 'overclock_bus',
        relicClaimed: false,
        rerollUsed: false,
        rerollsRemaining: 2,
      },
    };
    const pickedEpic = pickRewardCard(rewRun, 'ds_background_cluster');
    expect(pickedEpic.maxHp).toBe(76 + 3);
    expect(pickedEpic.deck.find((c) => c.defId === 'ds_background_cluster')?.upgraded).toBe(true);
    rewRun = rerollRewardCards(rewRun);
    expect(rewRun.reward?.rerollsRemaining).toBe(1);
    expect(rewRun.reward?.rerollUsed).toBe(false);
    rewRun = rerollRewardCards(rewRun);
    expect(rewRun.reward?.rerollsRemaining).toBe(0);
    expect(rewRun.reward?.rerollUsed).toBe(true);
    expect(finishRewardToMap(rewRun).relics).not.toContain('overclock_bus');

    //    - Event-exclusive plugin awards cleanly (`paper_reviewer_2` -> `reviewer_approval`)
    let evRun = createInitialRun('deepseek', 308);
    evRun = { ...evRun, phase: 'event', activeEvent: { defId: 'paper_reviewer_2' } };
    evRun = chooseEventOption(evRun, 'write_rebuttal');
    expect(evRun.relics).toContain('reviewer_approval');
  });

  it('Sequential Enemy Turn Resolution & Card Transfer Telemetry: steps enemies one by one identically to endPlayerTurn and emits busy/status/shuffle transfer arcs', () => {
    const base = startBattle({
      seed: 405,
      rngState: 405,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_cheap_api', 'ds_whale_leap', 'ds_deep_dive']),
      relics: [],
      enemyDefIds: ['semantic_grimoire', 'token_thief'],
    });

    // Give enemy 0 a throttle intent (injects Busy to Draw Pile) & enemy 1 an inject_status intent (injects Noise to Discard Pile)
    const staged = {
      ...base,
      enemies: [
        {
          ...base.enemies[0],
          currentIntent: { type: 'throttle' as const, value: 1, secondaryValue: 5, label: '繁忙测试' },
        },
        {
          ...base.enemies[1],
          currentIntent: {
            type: 'inject_status' as const,
            value: 6,
            statusCardId: 'hallucination_noise',
            label: '注入噪点',
          },
        },
      ],
      players: [
        {
          ...base.players[0],
          drawPile: [], // empty so next-turn draw triggers Discard -> Draw reshuffle transfers!
          discardPile: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap']),
          hand: [{ uid: 'seq_1', defId: 'ds_cheap_api', upgraded: false }],
        },
      ],
    };

    // Player plays 极致性价比 -> emits player -> draw busy transfer!
    const afterPlayerCard = playCard(staged, 'seq_1', staged.enemies[0].uid).battle;
    expect(
      afterPlayerCard.cardTransfers.some(
        (t) => t.from === 'player' && t.to === 'draw' && t.style === 'busy'
      )
    ).toBe(true);

    // Compare synchronous endPlayerTurn vs 3-step sequential resolution:
    const syncEnd = endPlayerTurn(staged);

    const step1 = beginEndPlayerTurnPhase(staged);
    expect(step1.players[0].hand.length).toBe(0);
    expect(step1.players[0].hp).toBe(76); // neither enemy has hit yet!

    const step2a = resolveSingleEnemyTurn(step1, step1.enemies[0].uid);
    expect(step2a.players[0].hp).toBe(71); // ONLY enemy 0 dealt 5 dmg!
    expect(
      step2a.cardTransfers.some(
        (t) => t.from === step1.enemies[0].uid && t.to === 'draw' && t.style === 'busy'
      )
    ).toBe(true);

    const step2b = resolveSingleEnemyTurn(step2a, step2a.enemies[1].uid);
    expect(step2b.players[0].hp).toBe(65); // NOW enemy 1 dealt 6 dmg!
    expect(
      step2b.cardTransfers.some(
        (t) => t.from === step1.enemies[1].uid && t.to === 'discard' && t.style === 'status'
      )
    ).toBe(true);

    const step3 = startNextPlayerTurn(step2b);
    expect(
      step3.cardTransfers.some(
        (t) => t.from === 'discard' && t.to === 'draw' && t.style === 'shuffle'
      )
    ).toBe(true);

    // Exact deterministic parity between sequential steps & synchronous endPlayerTurn!
    expect(step3.turn).toBe(syncEnd.turn);
    expect(step3.players[0].hp).toBe(syncEnd.players[0].hp);
    expect(step3.players[0].drawPile.map((c) => c.defId)).toEqual(
      syncEnd.players[0].drawPile.map((c) => c.defId)
    );
    expect(step3.players[0].hand.map((c) => c.defId)).toEqual(
      syncEnd.players[0].hand.map((c) => c.defId)
    );
  });

  it('Floor 00 Model Checkpoint (6 Differentiated Pioneers), 14 Mythic Super-Cards, 15 Overclock + 6 Virus Plugins, 3-Act Campaign & Enemy Traits', () => {
    // 1. Verify all 14 Mythic cards exist, have rarity='mythic', excluded from standard rewards, ZERO DeepSeek leakage (繁忙/白饭), and 100% EN coverage
    expect(MYTHIC_CARD_IDS.length).toBe(14);
    const rewardPool = getRewardPoolForCharacter('deepseek');
    for (const mid of MYTHIC_CARD_IDS) {
      const def = CARDS[mid];
      expect(def).toBeDefined();
      expect(def.rarity).toBe('mythic');
      expect(rewardPool).not.toContain(mid);
      expect(def.description).not.toContain('繁忙');
      expect(def.description).not.toContain('白饭');
      expect(CONTENT_EN.cards[mid]?.name).toBeTruthy();
      expect(CONTENT_EN.cards[mid]?.description).toBeTruthy();
    }

    // 2. Verify 6 Ancient Pioneers, 43 checkpointOnly Overclock Plugins, 8 Virus Plugins, 54 Pioneer-bound options, and all enemies have EN coverage
    expect(Object.keys(ANCIENT_PIONEERS).length).toBe(6);
    const cpOverclockPlugins = Object.values(RELICS).filter((r) => r.checkpointOnly && r.rarity === 'boss');
    const virusPlugins = Object.values(RELICS).filter((r) => r.rarity === 'virus');
    expect(cpOverclockPlugins.length).toBe(43);
    expect(virusPlugins.length).toBe(8);
    expect(Object.keys(CHECKPOINT_OPTIONS).length).toBe(54);
    for (const pid of Object.keys(ANCIENT_PIONEERS)) {
      expect(CONTENT_EN.checkpointPioneers[pid]?.name).toBeTruthy();
    }
    for (const r of [...cpOverclockPlugins, ...virusPlugins]) {
      expect(CONTENT_EN.relics[r.id]?.name, `missing EN relic ${r.id}`).toBeTruthy();
    }
    for (const oid of Object.keys(CHECKPOINT_OPTIONS)) {
      expect(CONTENT_EN.checkpointOptions[oid]?.name).toBeTruthy();
    }
    for (const eid of Object.keys(ENEMIES)) {
      expect(CONTENT_EN.enemies[eid]?.name).toBeTruthy();
    }
    expect(CONTENT_EN.enemies.hallucination_shard?.name).toBeTruthy();

    // 3. Pioneer-exclusive option filtering check
    let run = createInitialRun('deepseek', 20260);
    expect(getSelectableNodeIds(run.map, null)).toEqual(['f0_c0']);
    run = enterMapNode(run, 'f0_c0');
    expect(run.phase).toBe('checkpoint');
    expect(run.activeCheckpoint!.options.map((o) => o.slot)).toEqual([1, 2, 3]);
    for (const opt of run.activeCheckpoint!.options) {
      expect(CHECKPOINT_OPTIONS[opt.id].pioneerId).toBe(run.activeCheckpoint!.pioneerId);
    }

    // 4. Test key v2.1 Checkpoint options across Pioneers
    const testOption = (
      id: string,
      override: Partial<NonNullable<typeof run.activeCheckpoint>['options'][0]> = {},
      payload?: Parameters<typeof chooseCheckpointOption>[2]
    ) => {
      const baseRun = enterMapNode(createInitialRun('deepseek', 909), 'f0_c0');
      const customRun = {
        ...baseRun,
        activeCheckpoint: {
          ...baseRun.activeCheckpoint!,
          pioneerId: CHECKPOINT_OPTIONS[id].pioneerId,
          options: [{ id, slot: CHECKPOINT_OPTIONS[id].slot, ...override }],
        },
      };
      return chooseCheckpointOption(customRun, id, payload);
    };

    const rPrune = testOption('t1_undecidable_prune');
    expect(rPrune.deck.length).toBe(9);
    expect(rPrune.deck.filter((c) => c.upgraded).length).toBe(1);

    const rTuringMythic = testOption('t3_incompleteness', {}, { selectedMythicIds: ['myth_turing_pass'] });
    expect(rTuringMythic.deck.some((c) => c.defId === 'myth_turing_pass')).toBe(true);
    expect(rTuringMythic.relics).toContain('virus_purge_ban');

    const rHackathon = testOption('f1_hackathon');
    expect(rHackathon.relics).toContain('cp_hackathon');
    expect(rHackathon.freeShopPurgeAvailable).toBe(true);

    const rOpenMythic = testOption('f3_open_mythic', {}, { selectedMythicIds: ['myth_fork_universe'] });
    expect(rOpenMythic.gold).toBe(95 + 60);
    expect(rOpenMythic.relics).toContain('virus_half_gold');
    expect(rOpenMythic.deck.some((c) => c.defId === 'myth_fork_universe' && c.upgraded)).toBe(true);

    // 5. Verify Bounded Decode (`cp_bounded_decode`) hand limit 6 & Full-Connect Attention (`cp_full_attention`) cap 3
    let bAttn = startBattle({
      seed: 512,
      rngState: 512,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_cheap_api', 'ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap', 'ds_deep_dive']),
      relics: ['cp_full_attention', 'cp_bounded_decode'],
      enemyDefIds: ['overfit_sentinel'],
    });
    expect(bAttn.players[0].hand.length).toBeLessThanOrEqual(6);
    const c1 = bAttn.players[0].hand[0];
    bAttn = playCard(bAttn, c1.uid, bAttn.enemies[0].uid).battle;
    expect(bAttn.players[0].attentionOnPlayCountThisTurn).toBe(1);

    // Check Virus Plugin equipping & finite-charge exhaustion (one_hp_opener = 3 charges)
    const rAxiom = testOption('t3_axiom_draft');
    expect(rAxiom.relics).toContain('turing_axiom_draft');
    expect(rAxiom.relics).toContain('virus_market_ban');
    let rOpener = testOption('t2_cold_start_1hp');
    expect(rOpener.relics).toContain('one_hp_opener');
    expect(rOpener.relicCharges.one_hp_opener).toBe(5);
    const f1Battle = rOpener.map.find((n) => n.floor === 1)!;
    rOpener = enterMapNode(
      {
        ...rOpener,
        currentNodeId: 'f0_c0',
        map: rOpener.map.map((n) =>
          n.id === 'f0_c0'
            ? { ...n, nextIds: [f1Battle.id] }
            : n.id === f1Battle.id
              ? { ...n, type: 'battle' as const }
              : n
        ),
      },
      f1Battle.id
    );
    expect(rOpener.relicCharges.one_hp_opener).toBe(4);
    expect(rOpener.battle!.coldStartGoldHalfActive).toBe(true);
    expect(rOpener.battle!.enemies.every((e) => e.stunned)).toBe(true);
    // Exhaust last charge -> moves to exhaustedRelics
    rOpener = { ...rOpener, relicCharges: { ...rOpener.relicCharges, one_hp_opener: 1 } };
    const f2Battle = rOpener.map.find((n) => n.floor === 2)!;
    rOpener = enterMapNode(
      {
        ...rOpener,
        map: rOpener.map.map((n) =>
          n.id === f1Battle.id
            ? { ...n, nextIds: [f2Battle.id] }
            : n.id === f2Battle.id
              ? { ...n, type: 'battle' as const }
              : n
        ),
      },
      f2Battle.id
    );
    expect(rOpener.relicCharges.one_hp_opener).toBe(0);
    expect(rOpener.exhaustedRelics).toContain('one_hp_opener');

    // 6. Verify all 8 rebuilt Mythic cards deterministically!
    let mb = startBattle({
      seed: 601,
      rngState: 601,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 50,
      maxHp: 76,
      baseEnergy: 10,
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap']),
      relics: ['deep_weights'],
      enemyDefIds: ['overfit_sentinel'],
    });
    mb = {
      ...mb,
      enemies: [{ ...mb.enemies[0], hp: 100, maxHp: 100, block: 0, traits: [], currentIntent: { type: 'attack', value: 18, label: '重击' } }],
      players: [
        {
          ...mb.players[0],
          energy: 10,
          hp: 50,
          turnStartSnapshot: {
            hp: 50,
            energy: 6,
            hand: [{ uid: 'snap_w', defId: 'ds_whale_leap', upgraded: false }],
          },
          drawPile: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap', 'ds_deep_dive']),
          discardPile: [],
          exhaustPile: [],
          hand: [
            { uid: 'm_zs', defId: 'myth_zero_shot_god', upgraded: false }, // halve HP (100 -> 50)!
            { uid: 'm_halt', defId: 'myth_turing_pass', upgraded: false }, // reflect attack damage back!
            { uid: 'm_git', defId: 'myth_time_rollback', upgraded: false }, // rewind hp/energy/hand while keeping enemy dmg!
          ],
        },
      ],
    };
    mb = playCard(mb, 'm_zs', mb.enemies[0].uid).battle;
    expect(mb.enemies[0].hp).toBe(50); // Zero-Shot halves HP!
    mb = playCard(mb, 'm_git').battle;
    expect(mb.players[0].hp).toBe(50); // rewound HP
    expect(mb.players[0].energy).toBe(6); // rewound energy
    expect(mb.enemies[0].hp).toBe(50); // enemy kept damage taken!
    // Re-add halt to test attack reflection
    mb = {
      ...mb,
      players: [{ ...mb.players[0], hand: [{ uid: 'm_halt', defId: 'myth_turing_pass', upgraded: false }] }],
    };
    mb = playCard(mb, 'm_halt').battle;
    expect(mb.players[0].turingReflectAttacksThisTurn).toBe(true);
    mb = endPlayerTurn(mb);
    expect(mb.players[0].hp).toBe(50); // player took 0!
    expect(mb.enemies[0].hp).toBe(32); // attacker reflected 18 dmg onto itself!

    // 7. Verify Commercial-Grade Enemy Traits:
    //    - Captcha Shield break -> Stun
    let capB = startBattle({
      seed: 701,
      rngState: 701,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 4,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['crawler_drone'],
    });
    expect(capB.enemies[0].block).toBe(22);
    capB = {
      ...capB,
      players: [{
        ...capB.players[0],
        energy: 5,
        hand: [
          { uid: 'k1', defId: 'ds_whale_leap', upgraded: true },
          { uid: 'k2', defId: 'ds_whale_leap', upgraded: true },
          { uid: 'k3', defId: 'ds_whale_leap', upgraded: true },
        ],
      }],
    };
    capB = playCard(capB, 'k1', capB.enemies[0].uid).battle;
    capB = playCard(capB, 'k2', capB.enemies[0].uid).battle;
    capB = playCard(capB, 'k3', capB.enemies[0].uid).battle; // 27 dmg breaks 22 Armor!
    expect(capB.enemies[0].stunned).toBe(true);
    expect(capB.bonusGoldEarned).toBeGreaterThanOrEqual(20);
    capB = endPlayerTurn(capB);
    expect(capB.players[0].hp).toBe(76); // skipped attack!

    //    - Boss HTTP Gateway Golem 503 overload (≥7 plays or ≥32 dmg -> stun, clear armor, expose 2!)
    let b429 = startBattle({
      seed: 702,
      rngState: 702,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 10,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b429 = {
      ...b429,
      enemies: [{ ...b429.enemies[0], block: 12 }],
      players: [{
        ...b429.players[0],
        energy: 10,
        hand: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      }],
    };
    for (const c of [...b429.players[0].hand]) {
      b429 = playCard(b429, c.uid, b429.enemies[0].uid).battle;
    }
    expect(b429.enemies[0].httpStatusCode).toBe(503);
    expect(b429.enemies[0].stunned).toBe(true);
    expect(b429.enemies[0].block).toBe(0);
    expect(b429.enemies[0].exposeBonus).toBeGreaterThanOrEqual(2);

    //    - Boss RLHF Refusal Core compliance -> DAN Jailbreak (clears DR, Expose 4, +1E/+1D)
    let rlhf = startBattle({
      seed: 703,
      rngState: 703,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_alignment_core'],
    });
    expect(rlhf.enemies[0].compliance).toBe(100);
    expect(rlhf.enemies[0].damageReductionPct).toBe(30);
    rlhf = {
      ...rlhf,
      enemies: [{ ...rlhf.enemies[0], compliance: 10 }],
      players: [{ ...rlhf.players[0], energy: 5, hand: [{ uid: 'rh1', defId: 'ds_whale_leap', upgraded: false }, { uid: 'rh2', defId: 'ds_deep_dive', upgraded: false }] }],
    };
    rlhf = playCard(rlhf, 'rh1', rlhf.enemies[0].uid).battle;
    rlhf = playCard(rlhf, 'rh2', rlhf.enemies[0].uid).battle; // kind switch -12 -> 0!
    expect(rlhf.enemies[0].phase).toBe(2);
    expect(rlhf.enemies[0].exposeBonus).toBe(4);
    expect(rlhf.enemies[0].damageReductionPct).toBe(0);

    //    - Boss SOTA-0 Dynamic Blind-Eval Exam (speed pass halves damage & clears Armor!)
    let sota = startBattle({
      seed: 704,
      rngState: 704,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 10,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['boss_benchmark_overlord'],
    });
    expect(sota.enemies[0].examMode).toBe('speed');
    sota = {
      ...sota,
      players: [{ ...sota.players[0], energy: 10, hand: makeDeck(['ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive']) }],
    };
    for (const c of [...sota.players[0].hand]) {
      sota = playCard(sota, c.uid).battle;
    }
    expect(sota.enemies[0].examPassed).toBe(true);
    sota = endPlayerTurn(sota);
    expect(sota.players[0].hp).toBe(76);
    expect(sota.enemies[0].examMode).toBe('burst'); // rotated to Burst exam!

    //    - Hallucination Loom summons 2 Fake Citation shards & halves damage while alive
    let loom = startBattle({
      seed: 705,
      rngState: 705,
      nodeType: 'elite',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['hallucination_weaver'],
    });
    loom = endPlayerTurn(loom);
    expect(loom.enemies.filter((e) => e.defId === 'hallucination_shard').length).toBe(2);
    const loomHpBefore = loom.enemies[0].hp;
    loom = {
      ...loom,
      players: [{ ...loom.players[0], energy: 5, hand: [{ uid: 'lm1', defId: 'ds_whale_leap', upgraded: false }] }],
    };
    loom = playCard(loom, 'lm1', loom.enemies[0].uid).battle;
    expect(loom.enemies[0].hp).toBe(loomHpBefore - 3); // 6 halved to 3!

    //    - Long-Think Cannon flat Exposed (+5 dmg per hit) & Multi-Head Preload (+1 draw, first 2 non-basic -1 cost)
    let turret = startBattle({
      seed: 706,
      rngState: 706,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck([
        'ds_whale_leap',
        'ds_whale_leap',
        'ds_whale_leap',
        'ds_whale_leap',
        'ds_whale_leap',
        'ds_whale_leap',
        'ds_whale_leap',
      ]),
      relics: ['cp_full_attention'],
      enemyDefIds: ['latency_turret'],
    });
    //    - Full-Connect Attention applies Attention(1) on first 3 cards played & flat Exposed(5)
    expect(turret.players[0].hand.length).toBe(5);
    expect(turret.enemies[0].attentionStacks).toBe(0);
    turret = {
      ...turret,
      enemies: [{ ...turret.enemies[0], block: 0, exposeBonus: 5, attentionStacks: 0 }],
      players: [
        {
          ...turret.players[0],
          energy: 3,
          hand: [{ uid: 'mh1', defId: 'ds_token_stream', upgraded: false }],
        },
      ],
    };
    const tHp0 = turret.enemies[0].hp;
    turret = playCard(turret, 'mh1', turret.enemies[0].uid).battle;
    expect(turret.enemies[0].hp).toBe(tHp0 - 11); // 6 + 5 flat Exposed

    // 9. Test ALL Redesigned Neutral Mythic Mechanisms & 3 New Shortcuts (注意力 / 梯度 / 镜像)
    //    - Attention Is All You Need: Attention(5) AoE + draw 2; follow-up cards deal +5 Attention resonance!
    let attnB = startBattle({
      seed: 800,
      rngState: 800,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_attention_origin', 'ds_deep_dive', 'ds_deep_dive', 'ds_deep_dive']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    attnB = {
      ...attnB,
      enemies: [{ ...attnB.enemies[0], hp: 60, block: 0, traits: [] }],
      players: [
        {
          ...attnB.players[0],
          energy: 5,
          hand: [
            { uid: 'ao1', defId: 'myth_attention_origin', upgraded: false },
            { uid: 'dd1', defId: 'ds_deep_dive', upgraded: false },
          ],
        },
      ],
    };
    attnB = playCard(attnB, 'ao1').battle;
    expect(attnB.enemies[0].attentionStacks).toBe(5);
    attnB = playCard(attnB, 'dd1').battle;
    expect(attnB.enemies[0].hp).toBe(55); // Attention(5) triggered by playing a Skill card!

    //    - myth_gradient_explosion: grants Gradient(6) + marks all hand cards Archive; archiving itself fires Gradient(6) random dmg!
    let gx = startBattle({
      seed: 801,
      rngState: 801,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_gradient_explosion']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    gx = {
      ...gx,
      enemies: [{ ...gx.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...gx.players[0],
        totalHpLostBattle: 12,
        hand: [
          { uid: 'gx1', defId: 'myth_gradient_explosion', upgraded: false },
          { uid: 'w1', defId: 'ds_whale_leap', upgraded: false },
        ],
      }],
    };
    gx = playCard(gx, 'gx1').battle;
    expect(gx.players[0].powers.gradientPerTrigger).toBe(6);
    expect(gx.enemies[0].hp).toBe(74); // 6 dmg triggered by archiving itself!
    const w1InHand = gx.players[0].hand.find((c) => c.uid === 'w1');
    expect(w1InHand?.tempExhaust).toBe(true); // all hand cards gain Archive!
    gx = playCard(gx, 'w1', gx.enemies[0].uid).battle;
    expect(gx.enemies[0].hp).toBe(62); // 6 base attack + 6 Gradient trigger on archiving w1 = 12 dmg!
    // Gradient does NOT trigger on HP loss anymore
    let gHp = startBattle({
      seed: 811,
      rngState: 811,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['ds_whale_leap']),
      relics: ['cp_error_backprop'],
      enemyDefIds: ['semantic_grimoire'],
    });
    gHp = {
      ...gHp,
      enemies: [{ ...gHp.enemies[0], hp: 50, block: 0, traits: [], currentIntent: { type: 'attack', value: 5, label: 'Atk' } }],
      players: [{ ...gHp.players[0], block: 0, hand: [{ uid: 'w2', defId: 'ds_whale_leap', upgraded: false }] }],
    };
    const hpBeforeEnemy = gHp.enemies[0].hp;
    gHp = endPlayerTurn(gHp);
    expect(gHp.players[0].hp).toBe(71);
    expect(gHp.enemies[0].hp).toBe(hpBeforeEnemy);
    expect(gHp.players[0].gradientBonusDmg).toBe(0);

    //    - ds_prometheus: open-sources hand AND archives itself!
    let prom = startBattle({
      seed: 812,
      rngState: 812,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_prometheus']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    prom = {
      ...prom,
      players: [{
        ...prom.players[0],
        hand: [
          { uid: 'pm1', defId: 'ds_prometheus', upgraded: false },
          { uid: 'pmw', defId: 'ds_whale_leap', upgraded: false },
        ],
      }],
    };
    prom = playCard(prom, 'pm1').battle;
    expect(prom.players[0].hand.find((c) => c.uid === 'pmw')?.openSourced).toBe(true);
    expect(prom.players[0].exhaustPile.some((c) => c.uid === 'pm1')).toBe(true);

    //    - myth_move_37: steals ALL enemy Armor + Stuns!
    let m37 = startBattle({
      seed: 802,
      rngState: 802,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_move_37']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    m37 = {
      ...m37,
      enemies: [{ ...m37.enemies[0], hp: 50, block: 18, traits: [] }],
      players: [{ ...m37.players[0], hand: [{ uid: 'm37_1', defId: 'myth_move_37', upgraded: false }] }],
    };
    m37 = playCard(m37, 'm37_1', m37.enemies[0].uid).battle;
    expect(m37.players[0].block).toBe(18);
    expect(m37.enemies[0].block).toBe(0);
    expect(m37.enemies[0].stunned).toBe(true);

    //    - myth_mcts_foresight: fires at END OF ENEMY TURN using surviving remaining Armor without clearing Armor retention!
    let mcts = startBattle({
      seed: 803,
      rngState: 803,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_mcts_foresight']),
      relics: ['checkpoint_anchor'],
      enemyDefIds: ['semantic_grimoire'],
    });
    const mctsHp0 = mcts.enemies[0].hp;
    mcts = {
      ...mcts,
      enemies: [{ ...mcts.enemies[0], block: 0, traits: [], currentIntent: { type: 'attack', value: 8, label: 'Atk' } }],
      players: [{ ...mcts.players[0], block: 20, hand: [{ uid: 'mc1', defId: 'myth_mcts_foresight', upgraded: false }] }],
    };
    mcts = playCard(mcts, 'mc1').battle;
    expect(mcts.players[0].powers.endTurnBlockToRandomDmg).toBe(true);
    mcts = endPlayerTurn(mcts);
    expect(mcts.players[0].hp).toBe(76); // 8 dmg absorbed by Armor
    expect(mcts.enemies[0].hp).toBe(mctsHp0 - 12); // remaining 12 Armor blasted enemy AFTER its attack!
    expect(mcts.players[0].hand.every((c) => c.tempExhaust)).toBe(true); // checkpoint_anchor copied Turn 1 opening hand as temp Archive!
    expect(mcts.players[0].block).toBe(0);

    //    - myth_mcts_foresight+: fires at END OF PLAYER TURN (before enemy attack strips armor)!
    let mctsPlus = startBattle({
      seed: 813,
      rngState: 813,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_mcts_foresight']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    const mctsPlusHp0 = mctsPlus.enemies[0].hp;
    mctsPlus = {
      ...mctsPlus,
      enemies: [{ ...mctsPlus.enemies[0], block: 0, traits: [], currentIntent: { type: 'attack', value: 8, label: 'Atk' } }],
      players: [{ ...mctsPlus.players[0], block: 20, hand: [{ uid: 'mcp1', defId: 'myth_mcts_foresight', upgraded: true }] }],
    };
    mctsPlus = playCard(mctsPlus, 'mcp1').battle;
    expect(mctsPlus.players[0].energy).toBe(4); // upgraded cost is still 1!
    expect(mctsPlus.players[0].powers.playerEndTurnBlockToRandomDmg).toBe(true);
    mctsPlus = endPlayerTurn(mctsPlus);
    expect(mctsPlus.enemies[0].hp).toBe(mctsPlusHp0 - 20); // full 20 Armor fired BEFORE enemy attacked!

    //    - myth_scaling_emergence: spends all Compute, then randomly plays all playable hand cards for free!
    let sc = startBattle({
      seed: 804,
      rngState: 804,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['myth_scaling_emergence', 'ds_whale_leap', 'ds_open_slash']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    sc = {
      ...sc,
      enemies: [{ ...sc.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...sc.players[0],
        energy: 3,
        drawPile: [],
        hand: [
          { uid: 'se1', defId: 'myth_scaling_emergence', upgraded: false },
          { uid: 'sw1', defId: 'ds_whale_leap', upgraded: false },
          { uid: 'so1', defId: 'ds_open_slash', upgraded: false },
        ],
      }],
    };
    sc = playCard(sc, 'se1').battle;
    expect(sc.players[0].energy).toBe(0);
    expect(sc.players[0].hand.length).toBe(0); // both cards auto-played for free!
    expect(sc.enemies[0].hp).toBeLessThan(80);
    expect(sc.players[0].exhaustPile.some((c) => c.uid === 'se1')).toBe(true);

    //    - myth_scaling_emergence+: spends all Compute, draws 1 per Compute spent, then auto-plays hand!
    let scPlus = startBattle({
      seed: 814,
      rngState: 814,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 2,
      deck: makeDeck(['myth_scaling_emergence']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    scPlus = {
      ...scPlus,
      enemies: [{ ...scPlus.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...scPlus.players[0],
        energy: 2,
        drawPile: [
          { uid: 'd1', defId: 'ds_whale_leap', upgraded: false },
          { uid: 'd2', defId: 'ds_whale_leap', upgraded: false },
        ],
        hand: [{ uid: 'sep1', defId: 'myth_scaling_emergence', upgraded: true }],
      }],
    };
    scPlus = playCard(scPlus, 'sep1').battle;
    expect(scPlus.players[0].energy).toBe(0);
    expect(scPlus.players[0].drawPile.length).toBe(0); // drew 2 cards!
    expect(scPlus.players[0].hand.length).toBe(0); // played both drawn cards!
    expect(scPlus.enemies[0].hp).toBe(80 - 12); // 2 * 6 = 12 dmg!

    //    - myth_chinchilla_law: ALL cards cost 1; myth_chinchilla_law+: only ≥2-cost cards drop to 1!
    let ch = startBattle({
      seed: 805,
      rngState: 805,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_chinchilla_law', 'ds_open_slash', 'ds_busy_token']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    ch = {
      ...ch,
      players: [{ ...ch.players[0], hand: [{ uid: 'ch1', defId: 'myth_chinchilla_law', upgraded: false }] }],
    };
    ch = playCard(ch, 'ch1').battle;
    expect(ch.players[0].powers.allCardsCostOne).toBe(true);
    expect(getCardEffectiveCost(ch.players[0], resolveCard({ uid: 'os', defId: 'ds_open_slash', upgraded: false }))).toBe(1);
    expect(getCardEffectiveCost(ch.players[0], resolveCard({ uid: 'bz', defId: 'ds_busy_token', upgraded: false }))).toBe(1);

    let chPlus = startBattle({
      seed: 815,
      rngState: 815,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_chinchilla_law', 'ds_open_slash', 'ds_busy_token']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    chPlus = {
      ...chPlus,
      players: [{ ...chPlus.players[0], hand: [{ uid: 'chp1', defId: 'myth_chinchilla_law', upgraded: true }] }],
    };
    chPlus = playCard(chPlus, 'chp1').battle;
    expect(chPlus.players[0].energy).toBe(3); // upgraded cost is still 2!
    expect(chPlus.players[0].powers.heavyCardsCostOne).toBe(true);
    expect(getCardEffectiveCost(chPlus.players[0], resolveCard({ uid: 'os', defId: 'ds_open_slash', upgraded: false }))).toBe(1);
    expect(getCardEffectiveCost(chPlus.players[0], resolveCard({ uid: 'bz', defId: 'ds_busy_token', upgraded: false }))).toBe(0);

    //    - myth_backprop_rewrite: spawns Mirrors of last 3 played cards!
    let bp = startBattle({
      seed: 806,
      rngState: 806,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_backprop_rewrite', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    bp = {
      ...bp,
      players: [{
        ...bp.players[0],
        playedCardHistoryBattle: [
          { defId: 'ds_whale_leap', upgraded: false },
          { defId: 'ds_deep_dive', upgraded: false },
        ],
        hand: [{ uid: 'bp1', defId: 'myth_backprop_rewrite', upgraded: false }],
      }],
    };
    bp = playCard(bp, 'bp1').battle;
    expect(bp.players[0].hand.length).toBe(2);
    expect(bp.players[0].hand.every((c) => c.tempCostOverride === 0 && c.tempExhaust === true)).toBe(true);

    //    - myth_free_compute_ticket: all cards 0-cost + HP bill at end of turn (NO Server Busy!)
    let ft = startBattle({
      seed: 807,
      rngState: 807,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 3,
      deck: makeDeck(['myth_free_compute_ticket', 'ds_open_slash']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    ft = {
      ...ft,
      enemies: [{ ...ft.enemies[0], hp: 80, block: 0, traits: [], currentIntent: { type: 'defend', value: 5, label: 'Def' } }],
      players: [{
        ...ft.players[0],
        energy: 0,
        drawPile: [],
        hand: [
          { uid: 'ft1', defId: 'myth_free_compute_ticket', upgraded: false },
          { uid: 'os1', defId: 'ds_open_slash', upgraded: false },
        ],
      }],
    };
    ft = playCard(ft, 'ft1').battle;
    ft = playCard(ft, 'os1', ft.enemies[0].uid).battle; // cost 0!
    ft = endPlayerTurn(ft);
    expect(ft.players[0].hp).toBe(74); // lost 2 HP (2 cards played)
    expect(ft.players[0].drawPile.concat(ft.players[0].discardPile, ft.players[0].hand).some((c) => c.defId === 'ds_busy_token')).toBe(false);

    //    - myth_agi_singularity: 1st card played spawns 2 Mirrors in hand!
    let agi = startBattle({
      seed: 808,
      rngState: 808,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_agi_singularity', 'ds_whale_leap']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    agi = {
      ...agi,
      players: [{ ...agi.players[0], powers: { ...agi.players[0].powers, agiFirstCardMirrors: 2 }, hand: [{ uid: 'w_a', defId: 'ds_whale_leap', upgraded: false }] }],
    };
    agi = playCard(agi, 'w_a', agi.enemies[0].uid).battle;
    expect(agi.players[0].hand.filter((c) => c.defId === 'ds_whale_leap' && c.tempExhaust).length).toBe(2);

    //    - myth_param_awakening (Gödel): alternating cost triggers card twice!
    let gd = startBattle({
      seed: 809,
      rngState: 809,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['myth_param_awakening', 'ds_whale_leap', 'ds_rice_bowl']),
      relics: [],
      enemyDefIds: ['semantic_grimoire'],
    });
    gd = {
      ...gd,
      enemies: [{ ...gd.enemies[0], hp: 80, block: 0, traits: [] }],
      players: [{
        ...gd.players[0],
        powers: { ...gd.players[0].powers, godelAlternatingDouble: true },
        lastCardBaseCostThisTurn: 0,
        hand: [{ uid: 'gw1', defId: 'ds_whale_leap', upgraded: false }],
      }],
    };
    gd = playCard(gd, 'gw1', gd.enemies[0].uid).battle;
    expect(gd.enemies[0].hp).toBe(80 - 12); // cost 1 != prev cost 0 -> doubled!

    //    - Act scaling check: Act 2 & Act 3 enemies have strictly higher maxHp than Act 1
    const a1B = startBattle({ seed: 901, rngState: 901, act: 1, nodeType: 'battle', characterId: 'deepseek', hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']), relics: [], enemyDefIds: ['semantic_grimoire'] });
    const a2B = startBattle({ seed: 901, rngState: 901, act: 2, nodeType: 'battle', characterId: 'deepseek', hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']), relics: [], enemyDefIds: ['semantic_grimoire'] });
    const a3B = startBattle({ seed: 901, rngState: 901, act: 3, nodeType: 'battle', characterId: 'deepseek', hp: 76, maxHp: 76, baseEnergy: 3, deck: makeDeck(['ds_whale_leap']), relics: [], enemyDefIds: ['semantic_grimoire'] });
    expect(a2B.enemies[0].maxHp).toBeGreaterThan(a1B.enemies[0].maxHp);
    expect(a3B.enemies[0].maxHp).toBeGreaterThan(a2B.enemies[0].maxHp);

    //    - Full 3-Act Campaign Progression (Act 1 Boss -> Boss Reward -> Act 2 -> Act 3 -> Victory!)
    let campRun = createInitialRun('deepseek', 202612);
    expect(campRun.act).toBe(1);
    campRun = enterMapNode(campRun, 'f0_c0');
    const p1 = campRun.activeCheckpoint!.pioneerId;
    campRun = chooseCheckpointOption(campRun, campRun.activeCheckpoint!.options[0].id);
    campRun = returnToMap(campRun);

    // Clear Act 1 Boss directly
    const act1BossBattle = startBattle({
      seed: campRun.seed,
      rngState: campRun.rngState,
      act: 1,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: 40,
      maxHp: campRun.maxHp,
      baseEnergy: 3,
      deck: campRun.deck,
      relics: campRun.relics,
      enemyDefIds: ['boss_429'],
    });
    campRun = {
      ...campRun,
      hp: 40,
      phase: 'battle',
      battle: { ...act1BossBattle, status: 'victory' },
    };
    campRun = finalizeBattleIfEnded(campRun);
    expect(campRun.phase).toBe('reward'); // NOT victory yet!
    expect(campRun.reward?.isBossReward).toBe(true);
    expect(campRun.reward?.bossRelicChoices?.length).toBeGreaterThanOrEqual(1);
    const chosenBossRelic = campRun.reward!.bossRelicChoices![0];
    campRun = pickBossRewardRelic(campRun, chosenBossRelic);
    expect(campRun.relics).toContain(chosenBossRelic);

    campRun = finishRewardToMap(campRun);
    expect(campRun.phase).toBe('map');
    expect(campRun.act).toBe(2);
    expect(campRun.hp).toBeGreaterThan(40); // healed between acts!
    expect(campRun.map.find((n) => n.type === 'boss')?.bossId).toBe('boss_alignment_core');

    // Act 2 Checkpoint picks a DIFFERENT Pioneer!
    campRun = enterMapNode(campRun, 'f0_c0');
    const p2 = campRun.activeCheckpoint!.pioneerId;
    expect(p2).not.toBe(p1);
    campRun = returnToMap(campRun);

    // Clear Act 2 Boss -> Act 3
    campRun = {
      ...campRun,
      phase: 'battle',
      battle: { ...act1BossBattle, act: 2, status: 'victory' },
    };
    campRun = finalizeBattleIfEnded(campRun);
    expect(campRun.phase).toBe('reward');
    expect(campRun.reward?.nextActNumber).toBe(3);
    campRun = finishRewardToMap(campRun);
    expect(campRun.act).toBe(3);
    expect(campRun.map.find((n) => n.type === 'boss')?.bossId).toBe('boss_benchmark_overlord');

    // Act 3 Checkpoint picks a 3rd DISTINCT Pioneer!
    campRun = enterMapNode(campRun, 'f0_c0');
    const p3 = campRun.activeCheckpoint!.pioneerId;
    expect(new Set([p1, p2, p3]).size).toBe(3);

    // Clear Act 3 Boss -> FINAL VICTORY!
    campRun = {
      ...campRun,
      phase: 'battle',
      battle: { ...act1BossBattle, act: 3, status: 'victory' },
    };
    campRun = finalizeBattleIfEnded(campRun);
    expect(campRun.phase).toBe('victory');
  });

  it('Map elite/camp invariant: across 150 seeds×acts, every elite has STRICTLY 1 adjacent camp, no camp->camp, no elite->elite, and >=1 elite', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const act of [1, 2, 3] as const) {
        const map = generateActMap(seed * 97 + act * 13, act);
        expect(hasUnavoidableMidNode(map)).toBe(false);
        const byId = new Map(map.map((n) => [n.id, n]));
        const parents = new Map<string, string[]>();
        for (const n of map) {
          for (const cid of n.nextIds) {
            const arr = parents.get(cid) ?? [];
            arr.push(n.id);
            parents.set(cid, arr);
          }
        }
        const elites = map.filter((n) => n.type === 'elite');
        expect(elites.length).toBeGreaterThanOrEqual(1);
        for (const n of map) {
          for (const cid of n.nextIds) {
            const ch = byId.get(cid);
            if (!ch) continue;
            if (n.type === 'camp') expect(ch.type).not.toBe('camp');
            if (n.type === 'elite') expect(ch.type).not.toBe('elite');
          }
        }
        for (const e of elites) {
          const adjIds = new Set<string>([...(parents.get(e.id) ?? []), ...e.nextIds]);
          const campAdjCount = Array.from(adjIds).filter((id) => byId.get(id)?.type === 'camp').length;
          expect(campAdjCount).toBe(1);
        }
      }
    }
  });

  it('Event Overhaul v3: 42 zero-duplicate events, 6 three-chapter Sultan-style chains, new deck mutators, minAct, duplicate-basic rule, multi-step, quests, and 2 mini-games', () => {
    expect(EVENTS.length).toBe(42);
    expect(EVENTS.filter((e) => e.chainOnly).length).toBe(12);
    expect(new Set(EVENTS.map((e) => e.chainSeries).filter(Boolean)).size).toBe(6);

    // Zero duplicate event choice-set fingerprints across all 42 events
    const sigs = EVENTS.map((ev) =>
      ev.choices
        .map((c) =>
          [
            c.hpDelta ?? 0,
            c.goldDelta ?? 0,
            c.maxHpDelta ?? 0,
            c.addCardId ?? '',
            c.addRelicId ?? '',
            c.addRandomRelic ? 1 : 0,
            c.addRandomRareRelic ? 1 : 0,
            c.addRandomMythicCard ? 1 : 0,
            c.addRandomRareOrEpicCard ? 1 : 0,
            c.upgradeRandomCardsCount ?? (c.upgradeRandomCard ? 1 : 0),
            c.upgradeAllBasics ? 1 : 0,
            c.duplicateRandomNonStarterCard ? 1 : 0,
            c.transformRandomBasicCard ? 1 : 0,
            c.removeRandomRareOrEpicCard ? 1 : 0,
            c.removeRandomBasicCard ? 1 : 0,
            c.gotoPhase ?? '',
            c.addQuest?.trigger ?? '',
            (c.unlockEventIds ?? []).join('+'),
            (c.setFlags ?? []).join('+'),
            c.chancePercent ?? 100,
          ].join(':')
        )
        .sort()
        .join('|')
    );
    expect(new Set(sigs).size).toBe(EVENTS.length);

    // 1. Studio duplicate-basic rule on deprecated_vault
    let dupRun = createInitialRun('deepseek', 404);
    dupRun = {
      ...dupRun,
      phase: 'event',
      activeEvent: { defId: 'deprecated_vault', stepCount: 0, historyLog: [] },
      deck: [
        { uid: 'b1', defId: 'ds_whale_leap', upgraded: false },
        { uid: 'b2', defId: 'ds_whale_leap', upgraded: false },
        { uid: 'b3', defId: 'ds_deep_dive', upgraded: false },
      ],
    };
    const pruneChoice = EVENTS.find((e) => e.id === 'deprecated_vault')!.choices.find((c) => c.id === 'prune_old')!;
    expect(checkEventChoiceCondition(dupRun, pruneChoice).allowed).toBe(true);
    const afterPrune = chooseEventOption(dupRun, 'prune_old');
    expect(afterPrune.deck.length).toBe(2);
    expect(afterPrune.deck.some((c) => c.uid === 'b3')).toBe(true); // unique starter untouched!
    // Now no duplicates remain -> choice MUST lock!
    expect(checkEventChoiceCondition({ ...afterPrune, activeEvent: { defId: 'deprecated_vault' } }, pruneChoice).allowed).toBe(false);

    // 2. Multi-step kiln + Roulette cheat with low_temp_sampler
    let kiln = createInitialRun('deepseek', 505);
    kiln = { ...kiln, phase: 'event', activeEvent: { defId: 'synthetic_distill_kiln', stepCount: 0, historyLog: [] } };
    kiln = chooseEventOption(kiln, 'ignite_1');
    expect(kiln.activeEvent?.stageId).toBe('kiln2');
    expect(kiln.deck.filter((c) => c.upgraded).length).toBe(1);
    expect(kiln.activeEvent?.resolvedText).toBeUndefined();

    let roul = createInitialRun('deepseek', 506);
    roul = {
      ...roul,
      phase: 'event',
      relics: [...roul.relics, 'low_temp_sampler'],
      activeEvent: { defId: 'temperature_roulette', stepCount: 0, historyLog: [] },
    };
    const roulGold0 = roul.gold;
    roul = chooseEventOption(roul, 'cheat_08');
    expect(roul.gold).toBe(roulGold0 + 45);
    expect(roul.activeEvent?.stageId).toBe('temp14');

    // 3. Conditional virus purge + chain unlock in distill_atelier
    let audit = createInitialRun('deepseek', 507);
    audit = {
      ...audit,
      phase: 'event',
      gold: 100,
      relics: [...audit.relics, 'virus_market_ban'],
      activeEvent: { defId: 'distill_atelier', stepCount: 0, historyLog: [] },
    };
    const purged = chooseEventOption(audit, 'frame_virus');
    expect(purged.relics.includes('virus_market_ban')).toBe(false);
    expect(purged.gold).toBe(150);
    const bribed = chooseEventOption(audit, 'bribe_auditor');
    expect(bribed.unlockedEventIds).toContain('black_hat_whistleblower');

    // 4. Direct node warp (shop with free purge + elite_battle)
    let warp = createInitialRun('deepseek', 508);
    warp = { ...warp, phase: 'event', activeEvent: { defId: 'warp_express_tunnel' } };
    const toShop = chooseEventOption(warp, 'warp_shop');
    expect(toShop.phase).toBe('shop');
    expect(toShop.freeShopPurgeAvailable).toBe(true);
    const toElite = chooseEventOption(warp, 'warp_elite');
    expect(toElite.phase).toBe('battle');
    expect(toElite.battle?.nodeType).toBe('elite');
    expect(toElite.battle?.bonusGoldEarned).toBe(60);

    // 5. Delayed gratification quest triggers on nodes_cleared
    let qRun = createInitialRun('deepseek', 509);
    qRun = { ...qRun, phase: 'event', gold: 50, activeEvent: { defId: 'context_sanctum' } };
    qRun = chooseEventOption(qRun, 'queue_grant');
    expect(qRun.quests?.length).toBe(1);
    expect(qRun.quests?.[0].target).toBe(3);
    // Simulate clearing 3 nodes (enter checkpoint -> battle -> etc.)
    const cp = qRun.map.find((n) => n.floor === 0)!;
    qRun = enterMapNode(qRun, cp.id); // floor 0 does NOT count
    expect(qRun.quests?.[0].progress).toBe(0);
    const f1 = getSelectableNodeIds(qRun.map, qRun.currentNodeId)[0];
    qRun = enterMapNode(qRun, f1); // 1/3
    expect(qRun.quests?.[0].progress).toBe(1);
    const f2 = getSelectableNodeIds(qRun.map, qRun.currentNodeId)[0];
    qRun = enterMapNode(qRun, f2); // 2/3
    expect(qRun.quests?.[0].progress).toBe(2);
    const f3 = getSelectableNodeIds(qRun.map, qRun.currentNodeId)[0];
    const relicsBefore = qRun.relics.length;
    qRun = enterMapNode(qRun, f3); // 3/3 -> completes & auto-grants +110G + 1 relic!
    expect(qRun.quests?.length).toBe(0);
    expect(qRun.gold).toBe(160);
    expect(qRun.relics.length).toBeGreaterThanOrEqual(relicsBefore + 1);

    // 6. Mini-games: Token Match & Context 21
    let mg1 = createInitialRun('deepseek', 510);
    mg1 = {
      ...mg1,
      phase: 'event',
      activeEvent: {
        defId: 'token_match_arcade',
        miniGameState: {
          kind: 'token_match',
          tiles: [
            { index: 0, pairId: 'gold', rewardKind: 'gold', label: '+60 金币', labelEn: '+60G', amount: 60, matched: false },
            { index: 1, pairId: 'gold', rewardKind: 'gold', label: '+60 金币', labelEn: '+60G', amount: 60, matched: false },
          ],
          flipped: [],
          attemptsLeft: 5,
          matchesFound: 0,
          finished: false,
        },
      },
    };
    const mg1Gold0 = mg1.gold;
    mg1 = chooseEventOption(mg1, 'mg_flip:0');
    mg1 = chooseEventOption(mg1, 'mg_flip:1');
    expect(mg1.gold).toBe(mg1Gold0 + 60);
    expect(mg1.activeEvent?.miniGameState?.kind === 'token_match' && mg1.activeEvent.miniGameState.matchesFound).toBe(1);

    let bj = createInitialRun('deepseek', 511);
    bj = {
      ...bj,
      phase: 'event',
      gold: 100,
      activeEvent: {
        defId: 'alignment_blackjack',
        miniGameState: {
          kind: 'context_21',
          wager: 30,
          started: false,
          playerCards: [],
          dealerCards: [],
          stood: false,
          settled: false,
        },
      },
    };
    bj = chooseEventOption(bj, 'bj_start');
    if (bj.activeEvent?.miniGameState?.kind === 'context_21' && !bj.activeEvent.miniGameState.settled) {
      bj = chooseEventOption(bj, 'bj_stand');
    }
    expect(bj.activeEvent?.resolvedText).toBeTruthy();

    // 7. New AI-lab 3-chapter chain flags + new deck mutators
    let sRun = createInitialRun('deepseek', 612);
    sRun = {
      ...sRun,
      phase: 'event',
      activeEvent: { defId: 'frontier_kpi_mandate' },
    };
    sRun = chooseEventOption(sRun, 'kpi_sota_push');
    expect(sRun.eventFlags).toContain('kpi_sota_push');
    expect(sRun.unlockedEventIds).toContain('kpi_milestone_review');

    // Flag-gated choice on chapter 2 unlocks properly
    const ch2 = EVENTS.find((e) => e.id === 'kpi_milestone_review')!;
    const sealChoice = ch2.choices.find((c) => c.id === 'present_sota_logs')!;
    expect(checkEventChoiceCondition(sRun, sealChoice).allowed).toBe(true);
    expect(checkEventChoiceCondition(createInitialRun('deepseek', 613), sealChoice).allowed).toBe(false);

    // Take Red Pill on ancient_isa_stele (Devil pact: Rare Plugin + 2 Refines, -12 HP / -4 Max HP)
    let stele = createInitialRun('deepseek', 614);
    stele = { ...stele, phase: 'event', activeEvent: { defId: 'ancient_isa_stele' } };
    stele = chooseEventOption(stele, 'take_red_pill');
    expect(stele.eventFlags).toContain('matrix_red_pill');
    expect(stele.maxHp).toBe(72);
    expect(stele.deck.filter((c) => c.upgraded).length).toBe(2);

    // Controlled glitch move on mirror_weight_cloner
    let clone = createInitialRun('deepseek', 615);
    clone = {
      ...clone,
      phase: 'event',
      deck: [...clone.deck, { uid: 'core1', defId: 'ds_local_deploy', upgraded: true }],
      activeEvent: { defId: 'mirror_weight_cloner' },
    };
    clone = chooseEventOption(clone, 'rest_mirror');
    expect(clone.deck.filter((c) => c.upgraded).length).toBe(2);

    // Transform random starter card into Rare/Epic + optional overheat bake stage
    let mut = createInitialRun('deepseek', 616);
    const starterBefore = mut.deck.filter((c) => CARDS[c.defId].starter).length;
    mut = { ...mut, phase: 'event', activeEvent: { defId: 'tensor_mutation_pool' } };
    mut = chooseEventOption(mut, 'mutate_starter');
    expect(mut.deck.filter((c) => CARDS[c.defId].starter).length).toBe(starterBefore - 1);
    expect(mut.activeEvent?.stageId).toBe('overheat_solder');

    // Paperclip status purge check + execution
    let sac = createInitialRun('deepseek', 617);
    const sacChoice = EVENTS.find((e) => e.id === 'weight_sacrifice_altar')!.choices.find((c) => c.id === 'paperclip_convert')!;
    expect(checkEventChoiceCondition(sac, sacChoice).allowed).toBe(false);
    sac = {
      ...sac,
      phase: 'event',
      deck: [...sac.deck, { uid: 'st1', defId: 'hallucination_noise', upgraded: false }],
      activeEvent: { defId: 'weight_sacrifice_altar' },
    };
    expect(checkEventChoiceCondition(sac, sacChoice).allowed).toBe(true);
    sac = chooseEventOption(sac, 'paperclip_convert');
    expect(sac.deck.some((c) => c.defId === 'hallucination_noise')).toBe(false);
    expect(sac.maxHp).toBe(82);

    // Verify all chainOnly events belong to a chainSeries and every unlockEventIds target exists
    const allIds = new Set(EVENTS.map((e) => e.id));
    for (const ev of EVENTS) {
      if (ev.chainOnly) expect(ev.chainSeries, ev.id).toBeTruthy();
      for (const ch of ev.choices) {
        for (const tid of ch.unlockEventIds ?? []) {
          expect(allIds.has(tid), `${ev.id}.${ch.id} unlocks missing ${tid}`).toBe(true);
        }
      }
    }
  });

  it('v5 AI Enemy Ecosystem: elemental pure debuffs & symmetric reactions, multi-HP bars, hit/dmg caps, bounty/invincible timers, and mimic chest', () => {
    // 1. Elemental stacking: Overheat(2) + Overheat(2) = Overheat(4) charges, persists across turns without burn.
    let sb = startBattle({
      seed: 403,
      rngState: 403,
      characterId: 'deepseek',
      baseEnergy: 4,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: [{ uid: 'st_d', defId: 'ds_whale_leap', upgraded: false }],
      relics: [],
      hp: 80,
      maxHp: 80,
    });
    sb = {
      ...sb,
      enemies: [{ ...sb.enemies[0], hp: 100, maxHp: 100, block: 0, currentIntent: { type: 'defend', value: 0, label: '休整' } }],
      players: [
        {
          ...sb.players[0],
          energy: 5,
          hand: [
            { uid: 'h1', defId: 'neu_gpu_overheat', upgraded: false },
            { uid: 'h2', defId: 'neu_gpu_overheat', upgraded: false },
          ],
        },
      ],
    };
    sb = playCard(sb, 'h1', sb.enemies[0].uid).battle;
    expect(sb.enemies[0].elements?.thermal).toBe(2);
    // h2's 7-damage hit consumes 1 thermal charge (damage 7 -> 11 rounded), then applies 过热(2): 2 - 1 + 2 = 3
    sb = playCard(sb, 'h2', sb.enemies[0].uid).battle;
    expect(sb.enemies[0].elements?.thermal).toBe(3);
    const hpBeforeTurn = sb.enemies[0].hp;
    sb = endPlayerTurn(sb);
    // Element charges do not decay on turn end and do not deal turn-end burn
    expect(sb.enemies[0].elements?.thermal ?? 0).toBe(3);
    expect(sb.enemies[0].hp).toBe(hpBeforeTurn);

    let eb = startBattle({
      seed: 404,
      rngState: 404,
      characterId: 'deepseek',
      baseEnergy: 4,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: [{ uid: 'el_d', defId: 'ds_whale_leap', upgraded: false }],
      relics: [],
      hp: 80,
      maxHp: 80,
    });
    eb = {
      ...eb,
      enemies: [{ ...eb.enemies[0], hp: 40, maxHp: 40, block: 15 }],
      players: [
        {
          ...eb.players[0],
          energy: 5,
          hand: [
            { uid: 'c_heat', defId: 'neu_gpu_overheat', upgraded: false },
            { uid: 'c_ice', defId: 'neu_liquid_nitrogen', upgraded: false },
          ],
        },
      ],
    };
    eb = playCard(eb, 'c_heat', eb.enemies[0].uid).battle;
    expect(eb.enemies[0].elements?.thermal).toBe(2);
    expect(eb.enemies[0].block).toBe(8);
    eb = playCard(eb, 'c_ice', eb.enemies[0].uid).battle;
    expect(eb.enemies[0].block).toBe(0);
    expect(eb.enemies[0].hp).toBe(24);
    expect(eb.enemies[0].elements?.thermal).toBeUndefined();
    expect(eb.enemies[0].elements?.cryo).toBeUndefined();

    // 2. Multi-HP bar overflow protection (boss_closeai_paywall)
    let mb = startBattle({
      seed: 405,
      rngState: 405,
      characterId: 'deepseek',
      baseEnergy: 4,
      nodeType: 'boss',
      enemyDefIds: ['boss_closeai_paywall'],
      deck: [{ uid: 'mb_d', defId: 'ds_whale_leap', upgraded: false }],
      relics: [],
      hp: 80,
      maxHp: 80,
    });
    expect(mb.enemies[0].hpBarsTotal).toBe(2);
    mb = {
      ...mb,
      enemies: [{ ...mb.enemies[0], hp: 3, block: 0, negateHits: 0 }],
      players: [
        {
          ...mb.players[0],
          energy: 3,
          hand: [{ uid: 'mb_hit', defId: 'ds_whale_monolith', upgraded: false }],
        },
      ],
    };
    mb = playCard(mb, 'mb_hit', mb.enemies[0].uid).battle;
    expect(mb.enemies[0].alive).toBe(true);
    expect(mb.enemies[0].hpBarsRemaining).toBe(1);
    expect(mb.enemies[0].hp).toBe(mb.enemies[0].maxHp);
    expect(mb.enemies[0].phase).toBe(2);

    // 3. Single-hit cap (pdd_slash: <=8) & hit-count cap (zeno_turtle: <=3 hits/turn)
    let cb = startBattle({
      seed: 406,
      rngState: 406,
      characterId: 'deepseek',
      baseEnergy: 4,
      nodeType: 'battle',
      enemyDefIds: ['pdd_slash', 'zeno_turtle'],
      deck: [{ uid: 'cb_d', defId: 'ds_whale_leap', upgraded: false }],
      relics: [],
      hp: 80,
      maxHp: 80,
    });
    cb = {
      ...cb,
      enemies: [
        { ...cb.enemies[0], hp: 40, block: 0 },
        { ...cb.enemies[1], hp: 40, block: 0 },
      ],
      players: [
        {
          ...cb.players[0],
          energy: 6,
          hand: [
            { uid: 'cb_big', defId: 'ds_whale_monolith', upgraded: false },
            { uid: 'cb_z1', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 },
            { uid: 'cb_z2', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 },
            { uid: 'cb_z3', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 },
            { uid: 'cb_z4', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 },
          ],
        },
      ],
    };
    cb = playCard(cb, 'cb_big', cb.enemies[0].uid).battle;
    expect(cb.enemies[0].hp).toBe(32);
    cb = playCard(cb, 'cb_z1', cb.enemies[1].uid).battle;
    cb = playCard(cb, 'cb_z2', cb.enemies[1].uid).battle;
    cb = playCard(cb, 'cb_z3', cb.enemies[1].uid).battle;
    const hpAfter3 = cb.enemies[1].hp;
    cb = playCard(cb, 'cb_z4', cb.enemies[1].uid).battle;
    expect(cb.enemies[1].hp).toBe(hpAfter3);

    // 4. Bounty countdown victory (bounty_airdrop: 3 turns -> +60 gold + refine flag)
    let tb = startBattle({
      seed: 407,
      rngState: 407,
      characterId: 'deepseek',
      baseEnergy: 3,
      nodeType: 'battle',
      enemyDefIds: ['bounty_airdrop'],
      deck: [{ uid: 'tb_d', defId: 'ds_deep_dive', upgraded: false }],
      relics: [],
      hp: 100,
      maxHp: 100,
    });
    for (let t = 0; t < 3 && tb.status === 'ongoing'; t++) {
      tb = endPlayerTurn(tb);
    }
    expect(tb.status).toBe('victory');
    expect(tb.bonusGoldEarned).toBeGreaterThanOrEqual(60);
    expect(tb.bountyRefineGranted).toBe(true);

    // 5. Invincible 4-turn survival victory (trisolaran_droplet)
    let ib = startBattle({
      seed: 408,
      rngState: 408,
      characterId: 'deepseek',
      baseEnergy: 3,
      nodeType: 'elite',
      enemyDefIds: ['trisolaran_droplet'],
      deck: [{ uid: 'ib_d', defId: 'ds_deep_dive', upgraded: false }],
      relics: [],
      hp: 150,
      maxHp: 150,
    });
    for (let t = 0; t < 4 && ib.status === 'ongoing'; t++) {
      ib = endPlayerTurn(ib);
    }
    expect(ib.status).toBe('victory');

    // 6. Mimic chest trigger into elite battle
    let mrun = createInitialRun('deepseek', 409);
    mrun = {
      ...mrun,
      phase: 'treasure',
      treasure: { opened: false, gold: 40, isMimic: true },
    };
    mrun = openTreasureChest(mrun);
    expect(mrun.phase).toBe('battle');
    expect(mrun.battle?.isMimicBattle).toBe(true);
    expect(mrun.battle?.enemies[0].defId).toBe('mimic_chest');
  });

  it('emits relicTriggers on battle start / card play and records counterCardSources', () => {
    let b = startBattle({
      seed: 901,
      rngState: 901,
      characterId: 'deepseek',
      baseEnergy: 4,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: makeDeck(['ds_whale_leap', 'ds_deep_dive', 'ds_whale_leap', 'ds_deep_dive']),
      relics: ['kv_cache', 'deep_weights', 'golden_citation', 'think_crystal'],
      hp: 70,
      maxHp: 70,
    });
    const startRelicIds = (b.relicTriggers ?? []).map((t) => t.relicId);
    expect(startRelicIds).toContain('deep_weights');
    // kv_cache triggers at start of Turn 2 (copies last card played on Turn 1)
    b = playCard(b, b.players[0].hand[0].uid, b.enemies[0].uid).battle;
    const t2b = endPlayerTurn(b);
    expect((t2b.relicTriggers ?? []).map((t) => t.relicId)).toContain('kv_cache');

    b = {
      ...b,
      players: [
        {
          ...b.players[0],
          energy: 6,
          hand: [
            { uid: 'rt_pwr', defId: 'ds_zero_ping_power', upgraded: false },
            { uid: 'rt_cap', defId: 'ds_sandbox_cap', upgraded: false },
          ],
        },
      ],
    };
    b = playCard(b, 'rt_pwr').battle;
    expect((b.relicTriggers ?? []).map((t) => t.relicId)).toContain('golden_citation');

    b = playCard(b, 'rt_cap').battle;
    expect(b.players[0].damageCapThisTurn).not.toBeNull();
    expect(b.players[0].counterCardSources?.cap).toBe('ds_sandbox_cap');
  });

  it('emits labeled popups for zeroCostDmg (both HP hit and armor block) and exposes ActivePowerBadge', () => {
    let b = startBattle({
      seed: 910,
      rngState: 910,
      characterId: 'deepseek',
      baseEnergy: 5,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: makeDeck(['ds_zero_ping_power', 'ds_rice_bowl']),
      relics: [],
      hp: 70,
      maxHp: 70,
    });
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], hp: 60, maxHp: 60, block: 0, traits: [] }],
      players: [
        {
          ...b.players[0],
          energy: 5,
          hand: [
            { uid: 'zp_pwr', defId: 'ds_zero_ping_power', upgraded: false },
            { uid: 'zp_rice1', defId: 'ds_rice_bowl', upgraded: false },
            { uid: 'zp_rice2', defId: 'ds_rice_bowl', upgraded: false },
          ],
        },
      ],
    };

    // Play power card -> ActivePowerBadge appears in getActivePlayerPowers
    b = playCard(b, 'zp_pwr').battle;
    expect(b.players[0].powers.zeroCostDmg).toBe(3);
    const active = getActivePlayerPowers(b.players[0]);
    expect(active.some((p) => p.id === 'ds_zero_ping_power' && p.badgeValue === '3')).toBe(true);

    // Unblocked 0-cost attack -> triggers labeled 免费狂轰 -3
    b = playCard(b, 'zp_rice1', b.enemies[0].uid).battle;
    expect(b.events.some((e) => e.target === b.enemies[0].uid && e.text === '免费狂轰 -3')).toBe(true);
    expect(b.enemies[0].hp).toBe(53); // 60 - 4 (rice) - 3 (barrage)

    // Enemy with block -> triggers labeled 免费狂轰 护甲抵消 3
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], block: 10 }],
    };
    b = playCard(b, 'zp_rice2', b.enemies[0].uid).battle;
    expect(
      b.events.some((e) => e.target === b.enemies[0].uid && e.text === '免费狂轰 护甲抵消 3')
    ).toBe(true);
    expect(b.enemies[0].block).toBe(3); // 10 - 4 (rice) - 3 (barrage)

    expect(localizeCombatPopup('免费狂轰 -3', 'en')).toBe('Free Barrage -3');
    expect(localizeCombatPopup('免费狂轰 护甲抵消 3', 'en')).toBe('Free Barrage Blocked 3');
    expect(localizeCombatPopup('高频做市 -3', 'en')).toBe('HF Ping -3');
    expect(localizeCombatPopup('归档回响 护甲抵消 5', 'en')).toBe('Archive Echo Blocked 5');
  });

  it('prevents myth_agi_singularity and myth_fork_universe from self-mirroring on cast', () => {
    let agi = startBattle({
      seed: 911,
      rngState: 911,
      characterId: 'deepseek',
      baseEnergy: 6,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: makeDeck(['myth_agi_singularity', 'ds_whale_leap']),
      relics: [],
      hp: 70,
      maxHp: 70,
    });
    agi = {
      ...agi,
      players: [
        {
          ...agi.players[0],
          energy: 6,
          hand: [
            { uid: 'agi_cast', defId: 'myth_agi_singularity', upgraded: false },
            { uid: 'agi_next', defId: 'ds_whale_leap', upgraded: false },
          ],
        },
      ],
    };
    agi = playCard(agi, 'agi_cast').battle;
    expect(agi.players[0].hand.filter((c) => c.defId === 'myth_agi_singularity')).toHaveLength(0);
    expect(agi.players[0].agiMirroredThisTurn).toBe(false);
    // Next non-status card played triggers the mirror!
    agi = playCard(agi, 'agi_next', agi.enemies[0].uid).battle;
    expect(agi.players[0].agiMirroredThisTurn).toBe(true);
    expect(agi.players[0].hand.filter((c) => c.defId === 'ds_whale_leap' && c.tempExhaust)).toHaveLength(2);

    let fk = startBattle({
      seed: 912,
      rngState: 912,
      characterId: 'deepseek',
      baseEnergy: 6,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: makeDeck(['myth_fork_universe', 'ds_whale_leap']),
      relics: [],
      hp: 70,
      maxHp: 70,
    });
    fk = {
      ...fk,
      players: [
        {
          ...fk.players[0],
          energy: 6,
          drawPile: [],
          hand: [
            { uid: 'fk_cast', defId: 'myth_fork_universe', upgraded: false },
            { uid: 'fk_next', defId: 'ds_whale_leap', upgraded: false },
          ],
        },
      ],
    };
    fk = playCard(fk, 'fk_cast').battle;
    expect(fk.players[0].drawPile.filter((c) => c.defId === 'myth_fork_universe')).toHaveLength(0);
    expect(fk.players[0].forkOpenDoubledThisTurn).toBe(false);
    // Next non-status card played shuffles a mirror into draw pile!
    fk = playCard(fk, 'fk_next', fk.enemies[0].uid).battle;
    expect(fk.players[0].forkOpenDoubledThisTurn).toBe(true);
    expect(fk.players[0].drawPile.filter((c) => c.defId === 'ds_whale_leap' && c.tempExhaust)).toHaveLength(1);
  });

  it('retrieves cards effectively discounted to 0-cost with retrieve_zero_from_discard and draw_zero_from_pile', () => {
    let b = startBattle({
      seed: 913,
      rngState: 913,
      characterId: 'deepseek',
      baseEnergy: 6,
      nodeType: 'battle',
      enemyDefIds: ['semantic_grimoire'],
      deck: makeDeck(['ds_zero_recall', 'ds_zero_search', 'ds_whale_leap']),
      relics: [],
      hp: 70,
      maxHp: 70,
    });
    b = {
      ...b,
      players: [
        {
          ...b.players[0],
          energy: 6,
          allCardsZeroThisTurn: true,
          hand: [
            { uid: 'rc1', defId: 'ds_zero_recall', upgraded: false },
            { uid: 'rs1', defId: 'ds_zero_search', upgraded: false },
          ],
          discardPile: [{ uid: 'disc_w', defId: 'ds_whale_leap', upgraded: false }],
          drawPile: [{ uid: 'draw_w', defId: 'ds_whale_leap', upgraded: false }],
        },
      ],
    };
    b = playCard(b, 'rc1').battle;
    expect(b.players[0].hand.some((c) => c.uid === 'disc_w')).toBe(true);
    b = playCard(b, 'rs1').battle;
    expect(b.players[0].hand.some((c) => c.uid === 'draw_w')).toBe(true);
  });

  it('rewinds mid-battle saves back to Turn 1 battle start across repeated reloads and strips duplicate snapshot JSON', () => {
    let run = createInitialRun('deepseek', 1357);
    // Add a consumable gift card into deck to verify deck restoration on S/L
    const giftCard: CardInstance = { uid: 'gift_sl_1', defId: 'gift_game_topup', upgraded: false };
    run = { ...run, deck: [giftCard, ...run.deck] };
    const origin = run.map.find((n) => n.floor === 0)!;
    const f1NodeId = origin.nextIds[0];
    run = enterMapNode({ ...run, currentNodeId: origin.id }, f1NodeId);
    expect(run.phase).toBe('battle');
    expect(run.battleStartSnapshot).toBeDefined();

    // Ensure gift card starts in opening hand for deterministic test
    const startHand = [giftCard, ...run.battle!.players[0].hand.slice(0, 4)];
    run = {
      ...run,
      battle: {
        ...run.battle!,
        players: [{ ...run.battle!.players[0], hand: startHand }],
      },
    };
    run = {
      ...run,
      battleStartSnapshot: {
        battle: structuredClone(run.battle!),
        deck: run.deck.map((c) => ({ ...c })),
        stats: { ...run.stats },
        rngState: run.rngState,
      },
    };

    const initialEnemyHp = run.battle!.enemies.map((e) => e.hp);
    const initialEnemyIds = run.battle!.enemies.map((e) => e.defId);
    const initialHandIds = run.battle!.players[0].hand.map((c) => c.defId);
    const initialStats = { ...run.stats };

    // Play gift card (consumes from deck + deals 30 dmg), play another card, end turn -> Turn 2
    run = runPlayCard(run, 'gift_sl_1', run.battle!.enemies[0].uid);
    expect(run.deck.some((c) => c.uid === 'gift_sl_1')).toBe(false);
    run = runEndTurn(run);
    expect(run.battle!.turn).toBe(2);

    // Persistence payload must NOT contain battleStartSnapshot
    const persisted = getRunForPersistence(run);
    expect(persisted.battleStartSnapshot).toBeUndefined();
    expect(persisted.battle!.turn).toBe(1);
    expect(persisted.deck.some((c) => c.uid === 'gift_sl_1')).toBe(true);

    // Save -> Load rewinds cleanly to Turn 1 battle start
    saveRun(run);
    const reloaded1 = loadRun()!;
    expect(reloaded1.phase).toBe('battle');
    expect(reloaded1.battle!.turn).toBe(1);
    expect(reloaded1.battle!.enemies.map((e) => e.defId)).toEqual(initialEnemyIds);
    expect(reloaded1.battle!.enemies.map((e) => e.hp)).toEqual(initialEnemyHp);
    expect(reloaded1.battle!.players[0].hand.map((c) => c.defId)).toEqual(initialHandIds);
    expect(reloaded1.deck.some((c) => c.uid === 'gift_sl_1')).toBe(true);
    expect(reloaded1.stats).toEqual(initialStats);
    expect(reloaded1.battleStartSnapshot).toBeDefined();

    // Repeated S/L cycle: play again -> end turn -> save -> load -> STILL Turn 1!
    let run2 = runPlayCard(reloaded1, 'gift_sl_1', reloaded1.battle!.enemies[0].uid);
    run2 = runEndTurn(run2);
    expect(run2.battle!.turn).toBe(2);
    saveRun(run2);
    const reloaded2 = loadRun()!;
    expect(reloaded2.battle!.turn).toBe(1);
    expect(reloaded2.battle!.enemies.map((e) => e.hp)).toEqual(initialEnemyHp);
    expect(reloaded2.deck.some((c) => c.uid === 'gift_sl_1')).toBe(true);

    // Winning battle clears battleStartSnapshot and resumes on reward screen
    const wonBattle = {
      ...reloaded2.battle!,
      status: 'victory' as const,
      enemies: reloaded2.battle!.enemies.map((e) => ({ ...e, hp: 0, alive: false })),
    };
    const afterWin = finalizeBattleIfEnded({ ...reloaded2, battle: wonBattle });
    expect(afterWin.phase).toBe('reward');
    expect(afterWin.battleStartSnapshot).toBeUndefined();
    saveRun(afterWin);
    const reloadedReward = loadRun()!;
    expect(reloadedReward.phase).toBe('reward');
    expect(reloadedReward.battle).toBeNull();
  });

  it('captures battleStartSnapshot on mimic chest battles and rewinds to Turn 1 on reload', () => {
    let mrun = createInitialRun('deepseek', 2468);
    mrun = {
      ...mrun,
      phase: 'treasure',
      treasure: { opened: false, gold: 40, isMimic: true },
    };
    mrun = openTreasureChest(mrun);
    expect(mrun.phase).toBe('battle');
    expect(mrun.battle?.isMimicBattle).toBe(true);
    expect(mrun.battleStartSnapshot).toBeDefined();

    const startHp = mrun.battle!.enemies[0].hp;
    const startHand = mrun.battle!.players[0].hand.map((c) => c.uid);
    mrun = runEndTurn(mrun);
    expect(mrun.battle!.turn).toBe(2);

    saveRun(mrun);
    const reloaded = loadRun()!;
    expect(reloaded.phase).toBe('battle');
    expect(reloaded.battle!.isMimicBattle).toBe(true);
    expect(reloaded.battle!.turn).toBe(1);
    expect(reloaded.battle!.enemies[0].hp).toBe(startHp);
    expect(reloaded.battle!.players[0].hand.map((c) => c.uid)).toEqual(startHand);
  });

  it('triggers zeroCostDmg (免费额度狂轰) across ALL 0-cost sources including every discount path and heavyCardsCostOne+zeroCostOnes', () => {
    const cases: Array<{
      name: string;
      setup: (p: ReturnType<typeof startBattle>['players'][0]) => void;
    }> = [
      {
        name: 'natural 0-cost attack',
        setup: (p) => {
          p.hand = [{ uid: 't', defId: 'ds_rice_bowl', upgraded: false }];
        },
      },
      {
        name: 'natural 0-cost skill',
        setup: (p) => {
          p.hand = [
            { uid: 't', defId: 'ds_open_readme', upgraded: false },
            { uid: 'h', defId: 'ds_whale_leap', upgraded: false },
          ];
        },
      },
      {
        name: 'natural 0-cost status',
        setup: (p) => {
          p.hand = [{ uid: 't', defId: 'ds_busy_token', upgraded: false }];
        },
      },
      {
        name: 'tempCostOverride=0 (open-source discount)',
        setup: (p) => {
          p.hand = [{ uid: 't', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 }];
        },
      },
      {
        name: 'permanent costDelta=-1',
        setup: (p) => {
          p.hand = [{ uid: 't', defId: 'ds_whale_leap', upgraded: false, costDelta: -1 }];
        },
      },
      {
        name: 'affix_zero_cost',
        setup: (p) => {
          p.hand = [
            { uid: 't', defId: 'ds_whale_leap', upgraded: false, affixes: ['affix_zero_cost'] },
          ];
        },
      },
      {
        name: 'affix_energy_save on 1-cost',
        setup: (p) => {
          p.hand = [
            { uid: 't', defId: 'ds_whale_leap', upgraded: false, affixes: ['affix_energy_save'] },
          ];
        },
      },
      {
        name: 'affix_light_t1 on Turn 1',
        setup: (p) => {
          p.hand = [
            { uid: 't', defId: 'ds_whale_leap', upgraded: false, affixes: ['affix_light_t1'] },
          ];
        },
      },
      {
        name: 'zeroCostOnesThisTurn on 1-cost',
        setup: (p) => {
          p.zeroCostOnesThisTurn = true;
          p.hand = [{ uid: 't', defId: 'ds_whale_leap', upgraded: false }];
        },
      },
      {
        name: 'allCardsZeroThisTurn on 2-cost',
        setup: (p) => {
          p.allCardsZeroThisTurn = true;
          p.hand = [{ uid: 't', defId: 'ds_zero_volley', upgraded: false }];
        },
      },
      {
        name: 'nextCardFree on 2-cost',
        setup: (p) => {
          p.nextCardFree = true;
          p.hand = [{ uid: 't', defId: 'ds_zero_volley', upgraded: false }];
        },
      },
      {
        name: 'heavyCardsCostOne + zeroCostOnesThisTurn on 2-cost',
        setup: (p) => {
          p.powers.heavyCardsCostOne = true;
          p.zeroCostOnesThisTurn = true;
          p.hand = [{ uid: 't', defId: 'ds_zero_volley', upgraded: false }];
        },
      },
      {
        name: 'think_self_discount reaching 0 (ds_think_pulse)',
        setup: (p) => {
          p.cardsPlayedThisTurn = 5;
          p.hand = [{ uid: 't', defId: 'ds_think_pulse', upgraded: false }];
        },
      },
    ];

    for (const c of cases) {
      let b = startBattle({
        seed: 777,
        rngState: 777,
        characterId: 'deepseek',
        baseEnergy: 6,
        nodeType: 'battle',
        enemyDefIds: ['semantic_grimoire'],
        deck: makeDeck(['ds_whale_leap']),
        relics: [],
        hp: 70,
        maxHp: 70,
      });
      b = {
        ...b,
        enemies: [{ ...b.enemies[0], hp: 100, maxHp: 100, block: 0, traits: [] }],
      };
      b.players[0].powers.zeroCostDmg = 4;
      c.setup(b.players[0]);
      const inst = b.players[0].hand.find((h) => h.uid === 't')!;
      expect(getCardEffectiveCost(b.players[0], resolveCard(inst)), c.name).toBe(0);
      const out = playCard(b, 't', b.enemies[0].uid);
      expect(out.played, c.name).toBe(true);
      expect(out.battle.players[0].zeroCostPlayedThisTurn, c.name).toBe(1);
      expect(
        out.battle.events.some((e) => e.text === '免费狂轰 -4'),
        `${c.name}: events=${JSON.stringify(out.battle.events.map((e) => e.text))}`
      ).toBe(true);
    }
  });

  it('Server Busy draw-pile balance: 一键清缓存 archives only draw-pile busy with rebalanced values', () => {
    let b = startBattle({
      seed: 501,
      rngState: 501,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 6,
      deck: makeDeck(['ds_weight_prune']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b = {
      ...b,
      enemies: [
        {
          ...b.enemies[0],
          hp: 200,
          maxHp: 200,
          block: 0,
          traits: [],
          currentIntent: { type: 'defend', value: 0, label: 'idle' },
        },
      ],
      players: [
        {
          ...b.players[0],
          energy: 6,
          block: 0,
          hand: [
            { uid: 'prune_base', defId: 'ds_weight_prune', upgraded: false },
            { uid: 'prune_plus', defId: 'ds_weight_prune', upgraded: true },
            { uid: 'busy_hand', defId: 'ds_busy_token', upgraded: false },
          ],
          drawPile: [
            { uid: 'busy_top', defId: 'ds_busy_token', upgraded: false },
            { uid: 'keep_middle', defId: 'ds_whale_leap', upgraded: false },
            { uid: 'busy_bottom', defId: 'ds_busy_token', upgraded: false },
          ],
          discardPile: [{ uid: 'busy_discard', defId: 'ds_busy_token', upgraded: false }],
        },
      ],
    };

    let out = playCard(b, 'prune_base');
    expect(out.played).toBe(true);
    let next = out.battle;
    expect(next.players[0].drawPile.map((c) => c.uid)).toEqual(['keep_middle']);
    expect(next.players[0].exhaustPile.filter((c) => c.defId === 'ds_busy_token')).toHaveLength(2);
    expect(next.players[0].hand.some((c) => c.uid === 'busy_hand')).toBe(true);
    expect(next.players[0].discardPile.some((c) => c.uid === 'busy_discard')).toBe(true);
    expect(next.players[0].busyConsumedThisTurn).toBe(2);
    expect(next.players[0].block).toBe(6); // 2 × 3 Armor
    expect(next.enemies[0].hp).toBe(190); // 2 × 5 AoE dmg

    // Upgraded: 7 dmg + 4 Armor per busy, still only from the draw pile.
    next = {
      ...next,
      players: [
        {
          ...next.players[0],
          energy: 5,
          block: 0,
          drawPile: [{ uid: 'busy_upgrade', defId: 'ds_busy_token', upgraded: false }],
        },
      ],
    };
    out = playCard(next, 'prune_plus');
    expect(out.played).toBe(true);
    next = out.battle;
    expect(next.players[0].drawPile).toHaveLength(0);
    expect(next.players[0].block).toBe(4);
    expect(next.enemies[0].hp).toBe(183);
    expect(next.players[0].busyConsumedThisTurn).toBe(3);
    expect(next.players[0].hand.some((c) => c.uid === 'busy_hand')).toBe(true);
  });

  it('Server Busy draw-pile balance: 摸鱼干饭 transforms draw-pile busy in place and leaves hand busy alone', () => {
    let b = startBattle({
      seed: 502,
      rngState: 502,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_denoise_sandbox']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b = {
      ...b,
      players: [
        {
          ...b.players[0],
          energy: 5,
          hand: [
            { uid: 'denoise_base', defId: 'ds_denoise_sandbox', upgraded: false },
            { uid: 'denoise_plus', defId: 'ds_denoise_sandbox', upgraded: true },
            { uid: 'busy_hand', defId: 'ds_busy_token', upgraded: false },
          ],
          drawPile: [
            { uid: 'busy_a', defId: 'ds_busy_token', upgraded: false },
            { uid: 'keep_a', defId: 'ds_whale_leap', upgraded: false },
            { uid: 'busy_b', defId: 'ds_busy_token', upgraded: false },
          ],
          discardPile: [{ uid: 'busy_discard', defId: 'ds_busy_token', upgraded: false }],
        },
      ],
    };

    let out = playCard(b, 'denoise_base');
    expect(out.played).toBe(true);
    let next = out.battle;
    expect(next.players[0].drawPile[1].uid).toBe('keep_a');
    expect(RICE_TOKEN_IDS.includes(next.players[0].drawPile[0].defId)).toBe(true);
    expect(RICE_TOKEN_IDS.includes(next.players[0].drawPile[2].defId)).toBe(true);
    expect(next.players[0].drawPile[0].upgraded).toBe(false);
    expect(next.players[0].drawPile[2].upgraded).toBe(false);
    expect(next.players[0].hand.some((c) => c.uid === 'busy_hand')).toBe(true);
    expect(next.players[0].discardPile.some((c) => c.uid === 'busy_discard')).toBe(true);

    // Upgraded version is 0-cost and turns draw-pile busy into Refined White Rice.
    next = {
      ...next,
      players: [
        {
          ...next.players[0],
          drawPile: [{ uid: 'busy_upgrade', defId: 'ds_busy_token', upgraded: false }],
        },
      ],
    };
    out = playCard(next, 'denoise_plus');
    expect(out.played).toBe(true);
    next = out.battle;
    expect(next.players[0].drawPile).toHaveLength(1);
    expect(RICE_TOKEN_IDS.includes(next.players[0].drawPile[0].defId)).toBe(true);
    expect(next.players[0].drawPile[0].upgraded).toBe(true);
    expect(next.players[0].hand.some((c) => c.uid === 'busy_hand')).toBe(true);
  });

  it('三碗白饭管饱 only generates rice (no Open-Source rider) and 满血本地部署 boosts when Open-Source OR discounted', () => {
    // --- 1. 三碗白饭管饱: 3 rice tokens, none open-sourced by the card itself ---
    let b = startBattle({
      seed: 301,
      rngState: 301,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: 76,
      maxHp: 76,
      baseEnergy: 5,
      deck: makeDeck(['ds_lora_fork', 'ds_local_weight']),
      relics: [],
      enemyDefIds: ['boss_429'],
    });
    b = {
      ...b,
      players: [
        {
          ...b.players[0],
          energy: 5,
          hand: [{ uid: 'lora', defId: 'ds_lora_fork', upgraded: false }],
        },
      ],
    };
    const loraOut = playCard(b, 'lora');
    expect(loraOut.played).toBe(true);
    const riceGen = loraOut.battle.players[0].hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId));
    expect(riceGen).toHaveLength(3);
    expect(riceGen.every((c) => !c.openSourced)).toBe(true);

    // --- 2. 满血本地部署: 14 base / 24 when open-sourced / 24 when discounted / 24 when both ---
    const buildHand = (card: { uid: string; defId: string; upgraded: boolean; openSourced?: boolean; tempCostOverride?: number }, energy = 5) => {
      const base = startBattle({
        seed: 302,
        rngState: 302,
        nodeType: 'battle',
        characterId: 'deepseek',
        hp: 76,
        maxHp: 76,
        baseEnergy: energy,
        deck: makeDeck(['ds_local_weight']),
        relics: [],
        enemyDefIds: ['boss_429'],
      });
      return {
        ...base,
        players: [{ ...base.players[0], energy, hand: [card] }],
      };
    };
    const enemyUid = (s: ReturnType<typeof startBattle>) => s.enemies[0].uid;
    const hpLossOf = (before: number, after: number) => before - after;

    // 2a. plain: 14 damage (enemy has block? boss_429 starts with 0 block presumably)
    let s = buildHand({ uid: 'plain', defId: 'ds_local_weight', upgraded: false });
    let eBefore = s.enemies[0].hp + s.enemies[0].block;
    s = playCard(s, 'plain', enemyUid(s)).battle;
    expect(hpLossOf(eBefore, s.enemies[0].hp + s.enemies[0].block)).toBe(14);

    // 2b. open-sourced: 24 damage
    s = buildHand({ uid: 'open', defId: 'ds_local_weight', upgraded: false, openSourced: true });
    eBefore = s.enemies[0].hp + s.enemies[0].block;
    s = playCard(s, 'open', enemyUid(s)).battle;
    expect(hpLossOf(eBefore, s.enemies[0].hp + s.enemies[0].block)).toBe(24);

    // 2c. discounted (tempCostOverride 1 < base 2): 24 damage
    s = buildHand({ uid: 'disc', defId: 'ds_local_weight', upgraded: false, tempCostOverride: 1 });
    eBefore = s.enemies[0].hp + s.enemies[0].block;
    expect(s.players[0].hand[0].tempCostOverride).toBe(1);
    s = playCard(s, 'disc', enemyUid(s)).battle;
    expect(hpLossOf(eBefore, s.enemies[0].hp + s.enemies[0].block)).toBe(24);

    // 2d. both open-sourced and discounted: still 24 (no double dip)
    s = buildHand({ uid: 'both', defId: 'ds_local_weight', upgraded: false, openSourced: true, tempCostOverride: 0 });
    eBefore = s.enemies[0].hp + s.enemies[0].block;
    s = playCard(s, 'both', enemyUid(s)).battle;
    expect(hpLossOf(eBefore, s.enemies[0].hp + s.enemies[0].block)).toBe(24);

    // 2e. upgraded open-sourced: 30 damage
    s = buildHand({ uid: 'up', defId: 'ds_local_weight', upgraded: true, openSourced: true });
    eBefore = s.enemies[0].hp + s.enemies[0].block;
    s = playCard(s, 'up', enemyUid(s)).battle;
    expect(hpLossOf(eBefore, s.enemies[0].hp + s.enemies[0].block)).toBe(30);

    // 2f. preview reflects the same rule
    const previewState = buildHand({ uid: 'pv', defId: 'ds_local_weight', upgraded: false, tempCostOverride: 1 });
    const pvCard = resolveCard(previewState.players[0].hand[0]);
    expect(previewCardDamage(previewState.players[0], pvCard, previewState.enemies[0], previewState.enemies)).toBe(24);
    const pvPlain = buildHand({ uid: 'pv2', defId: 'ds_local_weight', upgraded: false });
    expect(
      previewCardDamage(pvPlain.players[0], resolveCard(pvPlain.players[0].hand[0]), pvPlain.enemies[0], pvPlain.enemies)
    ).toBe(14);
  });
});

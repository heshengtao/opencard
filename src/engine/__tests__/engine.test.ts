import { describe, expect, it } from 'vitest';
import {
  canPlayCard,
  endPlayerTurn,
  getCardEffectiveCost,
  isCardThinkReady,
  playCard,
  previewCardDamage,
  startBattle,
} from '../battle';
import {
  CARDS,
  extractReferencedCards,
  getRewardPoolForCharacter,
  resolveCard,
} from '../data/cards';
import { CHARACTER_ORDER, CHARACTERS } from '../data/characters';
import { BOSS_IDS, ELITE_ENCOUNTERS, ENEMIES, NORMAL_ENCOUNTERS } from '../data/enemies';
import { EVENTS } from '../data/events';
import { extractCardKeywords, KEYWORDS, tokenizeDescription } from '../data/keywords';
import { RELICS } from '../data/relics';
import { CONTENT_EN } from '../../i18n/contentEn';
import {
  getLocalizedCardNameToIdMap,
  getLocalizedKeywords,
  localizeCombatPopup,
  localizeResolvedCard,
  SUPPORTED_LOCALES,
} from '../../i18n';
import {
  generateActMap,
  getSelectableNodeIds,
  hasUnavoidableMidNode,
  TOTAL_FLOORS,
} from '../map';
import {
  claimRewardGold,
  createInitialRun,
  enterMapNode,
  finishRewardToMap,
  loadRun,
  openTreasureChest,
  pickRewardCard,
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
    expect(CHARACTER_ORDER.filter((id) => !CHARACTERS[id].playable).length).toBe(13);
    expect(RELICS.deep_weights.name).toBe('开源权重');
    expect(Object.values(RELICS).some((r) => r.name.includes('幻方') || r.description.includes('幻方'))).toBe(false);
    expect(Object.values(CHARACTERS).some((c) => c.name.includes('文心') || c.bio.join('').includes('幻方'))).toBe(false);

    const dsCards = Object.values(CARDS).filter((c) => c.owner === 'deepseek' && !c.isToken);
    const neutralCards = Object.values(CARDS).filter((c) => c.owner === 'neutral' && !c.isToken);
    expect(dsCards.length).toBeGreaterThanOrEqual(64);
    expect(neutralCards.length).toBeGreaterThanOrEqual(12);

    // Concise pure-mechanic keyword definitions (深思 / 开源 / 繁忙 / 护栏 / 反击 / 归档 / 常驻 / 禁用)
    for (const kw of KEYWORDS) {
      expect(kw.description.length).toBeLessThanOrEqual(52);
    }
    const terms = KEYWORDS.map((k) => k.term);
    for (const required of ['深思', '开源', '繁忙', '护栏', '反击', '归档', '常驻', '禁用']) {
      expect(terms).toContain(required);
    }
    for (const forbidden of ['力量', '虚弱', '易伤', '能力', '算力', '护甲', '消耗', '保留', '慢思考', '不可执行']) {
      expect(terms).not.toContain(forbidden);
    }

    // All 13 enemies have 100% unique non-duplicate sprites!
    const allEnemies = Object.values(ENEMIES);
    const uniqueSprites = new Set(allEnemies.map((e) => e.sprite));
    expect(uniqueSprites.size).toBe(allEnemies.length);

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
    expect(pool.some((id) => CARDS[id].isToken || CARDS[id].starter)).toBe(false);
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

    // Card #1: 0-cost 极致性价比 (deals 10, places 0-cost 服务器繁忙 on top of drawPile)
    b = playCard(b, hand[0].uid, b.enemies[0].uid).battle;
    expect(b.players[0].cardsPlayedThisTurn).toBe(1);
    expect(b.players[0].drawPile[0].defId).toBe('ds_busy_token');
    expect(isCardThinkReady(b.players[0], resolveCard(streamInst))).toBe(false);

    // Card #2: 0-cost MLA 压缩缓存 (draws 服务器繁忙 + 1 card, marks all 0-cost cards 开源!)
    b = playCard(b, hand[1].uid).battle;
    expect(b.players[0].cardsPlayedThisTurn).toBe(2);
    const busyInHand = b.players[0].hand.find((c) => c.defId === 'ds_busy_token')!;
    expect(busyInHand).toBeDefined();
    expect(busyInHand.openSourced).toBe(true);

    // Now >= 2 cards have been played! 词元流冲击 & R1 慢思考 BOTH light up!
    expect(isCardThinkReady(b.players[0], resolveCard(streamInst))).toBe(true);
    expect(previewCardDamage(b.players[0], resolveCard(streamInst))).toBe(12);

    // Card #3: 词元流冲击 deals 6 + 6 = 12 damage!
    const enemyHpBefore = b.enemies[0].hp;
    b = playCard(b, streamInst.uid, b.enemies[0].uid).battle;
    expect(b.enemies[0].hp).toBe(enemyHpBefore - 12);
    expect(b.players[0].thinkTriggersBattle).toBe(1);

    // Card #4: R1 慢思考 triggers 慢思考(2) -> draws 1 card, gains 4 block, AND deals 4 damage!
    const r1 = b.players[0].hand.find((c) => c.defId === 'ds_r1_think')!;
    const handCountBeforeR1 = b.players[0].hand.length;
    const enemyHpBeforeR1 = b.enemies[0].hp;
    b = playCard(b, r1.uid, b.enemies[0].uid).battle;
    expect(b.players[0].hand.length).toBe(handCountBeforeR1 - 1 + 1);
    expect(b.players[0].block).toBe(4);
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
      'ds_zero_ping_power', // 1费: 每打 0 费随机打 4
      'ds_zero_shield_power', // 1费: 每打 0 费获 3 甲
      'ds_zero_stream_power', // 1费: 每打 2 张 0 费抽 1
      'ds_busy_token', // 0费 #1 (开源!)
      'ds_cot_step', // 0费 #2
      'ds_cheap_api', // 0费 #3
      'ds_zero_collapse', // 1费 -> 被开源减成 0 费！
    ]);
    hand[3].openSourced = true;
    const draw = makeDeck(['ds_whale_leap', 'ds_whale_leap']);
    b = { ...b, players: [{ ...b.players[0], hand, drawPile: draw, energy: 4 }] };

    // Activate all 3 zero-cost powers
    b = playCard(b, hand[0].uid).battle;
    b = playCard(b, hand[1].uid).battle;
    b = playCard(b, hand[2].uid).battle;
    const enemyHpStart = b.enemies[0].hp;

    // 0-cost #1: 开源 服务器繁忙 -> +3 block, +4 dmg, discounts 归零坍缩 (1 -> 0 cost!)
    b = playCard(b, hand[3].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(1);
    expect(b.players[0].block).toBe(3);
    expect(b.enemies[0].hp).toBe(enemyHpStart - 4);
    const collapse = b.players[0].hand.find((c) => c.defId === 'ds_zero_collapse')!;
    expect(resolveCard(collapse).cost).toBe(0);

    // 0-cost #2: 单步验算 (4 dmg + 慢思考(2) draws 1) + 极速零费流 draws 1 (2nd 0-cost!) + 4 ping dmg + 3 block
    const handBeforeCot = b.players[0].hand.length;
    b = playCard(b, hand[4].uid, b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(2);
    expect(b.players[0].hand.length).toBe(handBeforeCot - 1 + 2); // +1 慢思考(2) draw + 1 极速零费流 draw!

    // 0-cost #3: 极致性价比 -> triggers 零费电容 relic (+8 block, 6 AoE) + powers (+3 block, +4 ping, +10 card dmg)
    b = playCard(b, hand[5].uid, b.enemies[0].uid).battle;
    expect(b.players[0].zeroCostPlayedThisTurn).toBe(3);
    expect(b.players[0].block).toBe(3 + 3 + 3 + 8); // 17 block!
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
      'ds_background_cluster', // 2费: 回合末每触发1次慢思考全体 8 伤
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
    // Relic think_crystal refunded +1 energy (6 - 1 - 2 - 1 + 1 = 3) and drew 1!
    expect(b.players[0].energy).toBe(3);

    // End turn: 后台推理集群 deals 1 * 8 = 8 AoE to both enemies!
    const hp0 = b.enemies[0].hp;
    const hp1 = b.enemies[1].hp;
    b = endPlayerTurn(b);
    expect(b.enemies[0].hp).toBe(Math.max(0, hp0 - 8));
    expect(b.enemies[1].hp).toBe(Math.max(0, hp1 - 8));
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

    // Negate hit
    const fuse = b.players[0].hand.find((c) => c.defId === 'ds_fuse_breaker')!;
    let bNegate = playCard(b, fuse.uid).battle;
    bNegate = endPlayerTurn(bNegate);
    expect(bNegate.players[0].hp).toBe(76);

    // Cap single hit to 5 (-4 block => 1 dmg)
    const cap = b.players[0].hand.find((c) => c.defId === 'ds_sandbox_cap')!;
    let bCap = playCard(b, cap.uid).battle;
    bCap = endPlayerTurn(bCap);
    expect(bCap.players[0].hp).toBe(75);

    // Halve damage (20 -> 10)
    const half = b.players[0].hand.find((c) => c.defId === 'ds_denoise_sandbox')!;
    let bHalf = playCard(b, half.uid).battle;
    bHalf = endPlayerTurn(bHalf);
    expect(bHalf.players[0].hp).toBe(66);

    // Retain block + thorns
    const snap = b.players[0].hand.find((c) => c.defId === 'ds_snapshot_persist')!;
    const reflex = b.players[0].hand.find((c) => c.defId === 'ds_quant_reflex')!;
    let bRef = playCard(b, snap.uid).battle;
    bRef = playCard(bRef, reflex.uid).battle;
    bRef = { ...bRef, players: [{ ...bRef.players[0], block: 30 }] };
    const bossHp = bRef.enemies[0].hp;
    bRef = endPlayerTurn(bRef);
    expect(bRef.enemies[0].hp).toBe(bossHp - 8);
    expect(bRef.players[0].block).toBe(10);
  });

  it('procedural 15-floor map generator varies by seed and guarantees ZERO unavoidable mid-run bottleneck nodes across 50 seeds', () => {
    const signatures = new Set<string>();
    const seenBosses = new Set<string>();
    let totalMid = 0;
    let totalEvents = 0;
    let totalBattles = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const map = generateActMap(seed * 7919);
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
    expect(seenBosses.size).toBe(BOSS_IDS.length);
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

    const firstNode = getSelectableNodeIds(run.map, null)[0];
    run = enterMapNode(run, firstNode);
    expect(run.phase).toBe('battle');
    expect(canPlayCard(run.battle!, run.battle!.players[0].hand[0].uid)).toBe(true);

    // Confirm 深思(2) token highlights 深思 keyword accurately & referenced cards resolve for hover preview
    const stream = resolveCard({ uid: 't1', defId: 'ds_token_stream', upgraded: false });
    expect(extractCardKeywords(stream).map((k) => k.term)).toEqual(['深思']);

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

    // Verify 系统提示常驻 (Power, retain, 繁忙 2, pings random 2 enemies when 服务器繁忙 played!)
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
      players: [
        {
          ...pinB.players[0],
          energy: 6,
          hand: [
            { uid: 'p1', defId: 'neu_system_pin', upgraded: true },
            { uid: 'p2', defId: 'ds_busy_token', upgraded: false },
            { uid: 'p3', defId: 'neu_benchmark_spike', upgraded: false, openSourced: true },
          ],
        },
      ],
    };
    pinB = playCard(pinB, 'p1').battle;
    expect(pinB.players[0].powers.busyPingTargets).toBe(2);
    expect(pinB.players[0].drawPile[0].defId).toBe('ds_busy_token');
    const e0Before = pinB.enemies[0].hp;
    const e1Before = pinB.enemies[1].hp;
    pinB = playCard(pinB, 'p2').battle;
    expect(pinB.enemies[0].hp).toBe(e0Before - 4);
    expect(pinB.enemies[1].hp).toBe(e1Before - 4);

    // Verify 刷榜终结 (if open-sourced, refunds 1 energy and draws 1 card!)
    const energyBeforeSpike = pinB.players[0].energy;
    const handBeforeSpike = pinB.players[0].hand.length;
    pinB = playCard(pinB, 'p3').battle;
    expect(pinB.players[0].energy).toBe(energyBeforeSpike - 2 + 1);
    expect(pinB.players[0].hand.length).toBe(handBeforeSpike - 1 + 1);

    const lora = resolveCard({ uid: 't2', defId: 'ds_lora_fork', upgraded: false });
    expect(extractReferencedCards(lora).map((c) => c.id)).toEqual(['ds_lora_patch']);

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
    expect(extractReferencedCards(resolveCard({ uid: 'r1', defId: 'neu_root_override', upgraded: false })).map((c) => c.id)).toEqual(['ds_busy_token']);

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
      players: [{ ...syn.players[0], hand: synHand, drawPile: synDraw, discardPile: synDiscard, energy: 9 }],
    };

    // Cast 开源普罗米修斯 (open-sources entire hand) + 开源奇点+ (sets openSourceTurnDmg = 5)
    syn = playCard(syn, 's1').battle;
    expect(syn.players[0].hand.every((c) => c.openSourced)).toBe(true);
    syn = playCard(syn, 's1b').battle;
    expect(syn.players[0].openSourceTurnDmg).toBe(5);

    // Play s2 (0-cost 极致性价比, open-sourced): 10 dmg + 5 singularity dmg + 繁忙 1 (busyGeneratedCount = 1)
    const bossHp0 = syn.enemies[0].hp;
    syn = playCard(syn, 's2', syn.enemies[0].uid).battle;
    expect(syn.enemies[0].hp).toBe(bossHp0 - 15);
    expect(syn.players[0].busyGeneratedCount).toBe(1);

    // Play s5 (全民挤爆服务器, open-sourced): 繁忙 1 FIRST (busyGeneratedCount -> 2), deals 2 * 8 = 16 + 5 singularity = 21!
    const bossHp1 = syn.enemies[0].hp;
    syn = playCard(syn, 's5', syn.enemies[0].uid).battle;
    expect(syn.players[0].busyGeneratedCount).toBe(2);
    expect(syn.enemies[0].hp).toBe(bossHp1 - 21);

    // Play s6 (长程思维链, cardsPlayedBefore=4 -> triggers 深思(3) -> thinkTriggersBattle=1 -> 10 + 1*5 = 15 + 5 singularity = 20!)
    const bossHp2 = syn.enemies[0].hp;
    syn = playCard(syn, 's6', syn.enemies[0].uid).battle;
    expect(syn.players[0].thinkTriggersBattle).toBe(1);
    expect(syn.enemies[0].hp).toBe(bossHp2 - 20);

    // Play s4 (归零坍缩, cardsPlayedBefore=5 -> 深思(4) triggers -> hits TWICE for zeroCostPlayedThisTurn * 4!)
    const bossHp3 = syn.enemies[0].hp;
    const zExpected =
      syn.players[0].zeroCostPlayedThisTurn +
      (getCardEffectiveCost(syn.players[0], resolveCard(syn.players[0].hand.find((c) => c.uid === 's4')!)) === 0 ? 1 : 0);
    syn = playCard(syn, 's4', syn.enemies[0].uid).battle;
    expect(syn.enemies[0].hp).toBe(bossHp3 - (zExpected * 4 * 2 + 5));

    // Play s7 (Root 最高权限+): removes ALL 服务器繁忙 across draw/hand/discard & grants +1 energy each!
    const totalBusyBefore =
      syn.players[0].drawPile.filter((c) => c.defId === 'ds_busy_token').length +
      syn.players[0].hand.filter((c) => c.defId === 'ds_busy_token').length +
      syn.players[0].discardPile.filter((c) => c.defId === 'ds_busy_token').length;
    expect(totalBusyBefore).toBeGreaterThanOrEqual(3);
    const energyBeforeRoot = syn.players[0].energy;
    syn = playCard(syn, 's7').battle;
    expect(syn.players[0].energy).toBe(energyBeforeRoot + totalBusyBefore);
    expect(syn.players[0].drawPile.some((c) => c.defId === 'ds_busy_token')).toBe(false);
    expect(syn.players[0].hand.some((c) => c.defId === 'ds_busy_token')).toBe(false);
    expect(syn.players[0].discardPile.some((c) => c.defId === 'ds_busy_token')).toBe(false);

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
    const patches = osTest.players[0].hand.filter((c) => c.defId === 'ds_lora_patch');
    expect(patches.length).toBe(2);
    expect(patches.every((p) => p.openSourced && p.permanentOpenSourced)).toBe(true);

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
            { uid: 'st2', defId: 'ds_zero_trust_gate', upgraded: false }, // 1 + 1 = 2 -> doubled to 4 Guardrail!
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

    stB = playCard(stB, 'st2').battle; // 1 initial Guardrail + 1 = 2, doubled = 4!
    expect(stB.players[0].negateHits).toBe(4);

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
    chestRun = openTreasureChest(chestRun);
    expect(chestRun.treasure?.opened).toBe(true);
    expect(chestRun.relics.length).toBe(relicsBefore + 1);
    expect(chestRun.gold).toBeGreaterThan(goldBefore);

    run = {
      ...run,
      battle: {
        ...run.battle!,
        enemies: run.battle!.enemies.map((e, i) => ({
          ...e,
          hp: i === 0 ? 5 : 0,
          alive: i === 0,
        })),
      },
    };
    const atk = run.battle!.players[0].hand.find((c) => c.defId === 'ds_whale_leap');
    if (atk) {
      run = runPlayCard(run, atk.uid, run.battle!.enemies[0].uid);
    } else {
      run = runEndTurn(run);
      const atk2 = run.battle!.players[0].hand.find((c) => c.defId === 'ds_whale_leap')!;
      run = runPlayCard(run, atk2.uid, run.battle!.enemies[0].uid);
    }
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

    // Every event + all choices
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
    expect(extractCardKeywords(enStream, enKws, true).map((k) => k.id)).toEqual(['deep_thought']);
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
    expect(extractReferencedCards(enLora, enMap).map((c) => c.id)).toEqual(['ds_lora_patch']);

    const enRoot = localizeResolvedCard(
      resolveCard({ uid: 'en4', defId: 'neu_root_override', upgraded: false }),
      'en'
    );
    expect(extractReferencedCards(enRoot, enMap).map((c) => c.id)).toEqual(['ds_busy_token']);

    // Verify floating combat popups translate embedded Chinese card names cleanly into English
    expect(localizeCombatPopup('开源 MIT 开源协议', 'en')).toBe('Open: MIT License');
    expect(localizeCombatPopup('0费 鲸跃', 'en')).toBe('0-Cost: Whale Breach');
    expect(localizeCombatPopup('减费 深潜', 'en')).toBe('-1 Cost: Deep Dive');
  });
});

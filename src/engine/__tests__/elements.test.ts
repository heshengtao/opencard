import { describe, expect, it } from 'vitest';
import {
  applyElementSequenceToEnemy,
  applyElementToEnemy,
  endPlayerTurn,
  getIntentPreviewDamage,
  playCard,
  previewCardDamage,
  resolveSingleEnemyTurn,
  startBattle,
} from '../battle';
import { resolveCard } from '../data/cards';
import { KEYWORDS } from '../data/keywords';
import type { BattleState, EnemyIntent } from '../types';
import { CONTENT_EN } from '../../i18n/contentEn';

function makeBattle(seed = 1, enemyDefIds: string[] = ['semantic_grimoire']): BattleState {
  const b = startBattle({
    seed,
    rngState: seed,
    characterId: 'deepseek',
    baseEnergy: 10,
    nodeType: 'battle',
    enemyDefIds,
    deck: [],
    relics: [],
    hp: 80,
    maxHp: 80,
  });
  return {
    ...b,
    enemies: b.enemies.map((e) => ({ ...e, traits: [], overclock: 0 })),
    players: [
      {
        ...b.players[0],
        energy: 10,
        maxEnergy: 10,
        block: 0,
        negateHits: 0,
        hand: [],
        drawPile: [],
        discardPile: [],
        exhaustPile: [],
      },
      ...b.players.slice(1),
    ],
  };
}

function withPlayerHand(b: BattleState, cards: Array<{ uid: string; defId: string; upgraded?: boolean }>) {
  return {
    ...b,
    players: [
      {
        ...b.players[0],
        hand: cards.map((c) => ({ upgraded: false, ...c })),
        energy: 10,
      },
      ...b.players.slice(1),
    ],
  };
}

function withEnemyIntent(b: BattleState, intent: EnemyIntent, enemyUid = b.enemies[0].uid): BattleState {
  return {
    ...b,
    enemies: b.enemies.map((e) => (e.uid === enemyUid ? { ...e, currentIntent: intent } : e)),
  };
}

describe('Elemental base effects (charge-based, 下X次)', () => {
  it('过热(X)：下X次受到的伤害+50%，按次消耗且不随回合衰减、无回合末灼烧', () => {
    let b = makeBattle(1);
    const uid = b.enemies[0].uid;
    b = {
      ...b,
      enemies: [{ ...b.enemies[0], hp: 100, maxHp: 100, block: 0, elements: { thermal: 2 } }],
    };
    b = withPlayerHand(b, [
      { uid: 'w1', defId: 'ds_whale_leap' },
      { uid: 'w2', defId: 'ds_whale_leap' },
      { uid: 'w3', defId: 'ds_whale_leap' },
    ]);
    b = playCard(b, 'w1', uid).battle;
    expect(b.enemies[0].hp).toBe(91); // 6 * 1.5 = 9
    expect(b.enemies[0].elements?.thermal).toBe(1);

    b = playCard(b, 'w2', uid).battle;
    expect(b.enemies[0].hp).toBe(82); // 6 * 1.5 = 9
    expect(b.enemies[0].elements?.thermal ?? 0).toBe(0);

    b = playCard(b, 'w3', uid).battle;
    expect(b.enemies[0].hp).toBe(76); // back to 6
    expect(b.enemies[0].elements?.thermal ?? 0).toBe(0);

    // No turn decay and no turn-end burn: give enemy a defend intent so nothing damages it
    let b2 = makeBattle(1);
    b2 = {
      ...b2,
      enemies: [{ ...b2.enemies[0], hp: 100, maxHp: 100, block: 0, elements: { thermal: 2 } }],
    };
    b2 = withEnemyIntent(b2, { type: 'defend', value: 5, label: '防御' });
    const afterTurn = endPlayerTurn(b2);
    expect(afterTurn.enemies[0].hp).toBe(100);
    expect(afterTurn.enemies[0].elements?.thermal).toBe(2);

    // Player also benefits/suffers 过热 on incoming hits
    let pb = makeBattle(1);
    pb = {
      ...pb,
      players: [{ ...pb.players[0], elements: { thermal: 1 }, hp: 80, block: 0 }],
    };
    pb = withEnemyIntent(pb, { type: 'attack', value: 10, label: '打击' });
    pb = resolveSingleEnemyTurn(pb, pb.enemies[0].uid);
    expect(pb.players[0].hp).toBe(65); // 10 * 1.5 = 15
    expect(pb.players[0].elements?.thermal ?? 0).toBe(0);
  });

  it('冰冻(X)：下X次造成的伤害-50%，替代旧攻击-25%，预览同步', () => {
    let eb = makeBattle(1);
    eb = {
      ...eb,
      enemies: [{ ...eb.enemies[0], elements: { cryo: 2 } }],
      players: [{ ...eb.players[0], hp: 80, block: 0 }],
    };
    const intent: EnemyIntent = { type: 'attack', value: 10, label: '重击' };
    expect(getIntentPreviewDamage(eb.enemies[0], eb.players[0])).toBe(4); // 9 * 0.5 = 4
    eb = withEnemyIntent(eb, intent);
    expect(getIntentPreviewDamage(eb.enemies[0], eb.players[0])).toBe(5); // 10 - 50%

    eb = resolveSingleEnemyTurn(eb, eb.enemies[0].uid);
    expect(eb.players[0].hp).toBe(75);
    expect(eb.enemies[0].elements?.cryo).toBe(1);

    eb = withEnemyIntent(eb, intent);
    eb = resolveSingleEnemyTurn(eb, eb.enemies[0].uid);
    expect(eb.players[0].hp).toBe(70);
    expect(eb.enemies[0].elements?.cryo ?? 0).toBe(0);

    eb = withEnemyIntent(eb, intent);
    eb = resolveSingleEnemyTurn(eb, eb.enemies[0].uid);
    expect(eb.players[0].hp).toBe(60); // full 10 damage once cryo runs out

    // Player cryo reduces card damage dealt for next X hits
    let pb = makeBattle(1);
    pb = {
      ...pb,
      enemies: [{ ...pb.enemies[0], hp: 100, maxHp: 100, block: 0, elements: {} }],
      players: [{ ...pb.players[0], elements: { cryo: 2 } }],
    };
    pb = withPlayerHand(pb, [
      { uid: 'w1', defId: 'ds_whale_leap' },
      { uid: 'w2', defId: 'ds_whale_leap' },
    ]);
    pb = playCard(pb, 'w1', pb.enemies[0].uid).battle;
    expect(pb.enemies[0].hp).toBe(97); // 6 -> 3
    expect(
      previewCardDamage(
        pb.players[0],
        resolveCard({ uid: 'pv', defId: 'ds_whale_leap', upgraded: false }),
        pb.enemies[0]
      )
    ).toBe(3);
    pb = playCard(pb, 'w2', pb.enemies[0].uid).battle;
    expect(pb.enemies[0].hp).toBe(94); // 6 -> 3, cryo exhausted
    expect(pb.players[0].elements?.cryo ?? 0).toBe(0);
  });

  it('触电(X)：下X次获得的护甲-50%，不再增加受到的伤害', () => {
    let eb = makeBattle(1);
    eb = {
      ...eb,
      enemies: [{ ...eb.enemies[0], elements: { volt: 2 }, hp: 80, maxHp: 80, block: 0 }],
    };
    eb = withEnemyIntent(eb, { type: 'defend', value: 10, label: '防御' });
    eb = resolveSingleEnemyTurn(eb, eb.enemies[0].uid);
    expect(eb.enemies[0].block).toBe(5); // 10 * 0.5
    expect(eb.enemies[0].elements?.volt).toBe(1);

    // Volt no longer amplifies incoming damage
    eb = { ...eb, enemies: [{ ...eb.enemies[0], block: 0 }] };
    eb = withPlayerHand(eb, [{ uid: 'w1', defId: 'ds_whale_leap' }]);
    const hpBefore = eb.enemies[0].hp;
    eb = playCard(eb, 'w1', eb.enemies[0].uid).battle;
    expect(hpBefore - eb.enemies[0].hp).toBe(6); // no +25%
    expect(eb.enemies[0].elements?.volt).toBe(1); // volt only consumed on armor gain

    // Player volt halves armor gained from block cards
    let pb = makeBattle(1);
    pb = {
      ...pb,
      players: [{ ...pb.players[0], elements: { volt: 2 }, block: 0 }],
    };
    pb = withPlayerHand(pb, [
      { uid: 'd1', defId: 'ds_deep_dive', upgraded: true }, // 8 armor -> 4
      { uid: 'd2', defId: 'ds_deep_dive', upgraded: true }, // 8 armor -> 4
      { uid: 'd3', defId: 'ds_deep_dive', upgraded: true }, // 8 armor -> 8
    ]);
    pb = playCard(pb, 'd1').battle;
    expect(pb.players[0].block).toBe(4);
    expect(pb.players[0].elements?.volt).toBe(1);
    pb = playCard(pb, 'd2').battle;
    expect(pb.players[0].block).toBe(8);
    expect(pb.players[0].elements?.volt ?? 0).toBe(0);
    pb = playCard(pb, 'd3').battle;
    expect(pb.players[0].block).toBe(16);
  });

  it('病毒(X)：下X次造成的任意效果有50%概率丢失并消耗次数（玩家与敌方均生效）', () => {
    // Seed 7 first roll = 0.0117 (< 0.5) -> lost
    let lost = makeBattle(7);
    lost = {
      ...lost,
      rngState: 7,
      enemies: [{ ...lost.enemies[0], hp: 50, maxHp: 50, block: 0 }],
      players: [{ ...lost.players[0], elements: { entropy: 1 } }],
    };
    lost = withPlayerHand(lost, [{ uid: 'w1', defId: 'ds_whale_leap' }]);
    const resLost = playCard(lost, 'w1', lost.enemies[0].uid);
    expect(resLost.played).toBe(true); // card is played and costs energy, its effect fizzles
    expect(resLost.battle.enemies[0].hp).toBe(50); // damage effect lost
    expect(resLost.battle.players[0].energy).toBeLessThan(10);
    expect(resLost.battle.players[0].elements?.entropy ?? 0).toBe(0); // consumed 1 charge
    expect(resLost.battle.events.some((e) => e.text.includes('丢失'))).toBe(true);

    // Seed 1 first roll = 0.6271 (>= 0.5) -> not lost, still consumes 1 charge
    let kept = makeBattle(1);
    kept = {
      ...kept,
      rngState: 1,
      enemies: [{ ...kept.enemies[0], hp: 50, maxHp: 50, block: 0 }],
      players: [{ ...kept.players[0], elements: { entropy: 1 } }],
    };
    kept = withPlayerHand(kept, [{ uid: 'w1', defId: 'ds_whale_leap' }]);
    const resKept = playCard(kept, 'w1', kept.enemies[0].uid);
    expect(resKept.battle.enemies[0].hp).toBe(44); // 50 - 6
    expect(resKept.battle.players[0].elements?.entropy ?? 0).toBe(0);

    // Enemy virus: intent effect can be lost
    let eLost = makeBattle(7);
    eLost = {
      ...eLost,
      rngState: 7,
      enemies: [{ ...eLost.enemies[0], elements: { entropy: 2 } }],
      players: [{ ...eLost.players[0], hp: 80, block: 0 }],
    };
    eLost = withEnemyIntent(eLost, { type: 'attack', value: 12, label: '撕咬' });
    eLost = resolveSingleEnemyTurn(eLost, eLost.enemies[0].uid);
    expect(eLost.players[0].hp).toBe(80); // attack lost
    expect(eLost.enemies[0].elements?.entropy).toBe(1); // consumed 1 of 2

    let eKept = makeBattle(1);
    eKept = {
      ...eKept,
      rngState: 1,
      enemies: [{ ...eKept.enemies[0], elements: { entropy: 1 } }],
      players: [{ ...eKept.players[0], hp: 80, block: 0 }],
    };
    eKept = withEnemyIntent(eKept, { type: 'attack', value: 12, label: '撕咬' });
    eKept = resolveSingleEnemyTurn(eKept, eKept.enemies[0].uid);
    expect(eKept.players[0].hp).toBe(68); // attack succeeded
    expect(eKept.enemies[0].elements?.entropy ?? 0).toBe(0);
  });
});

describe('Elemental reactions & multi-element sequential pairwise settlement', () => {
  it('双元素反应保持不变（炸管融化、死机短路、机箱起火、病毒扩散）', () => {
    // thermal + cryo -> 炸管融化: clear block + 16 piercing, both consumed, no turn burn
    let b = makeBattle(1);
    b = { ...b, enemies: [{ ...b.enemies[0], hp: 40, maxHp: 40, block: 15 }] };
    b = applyElementToEnemy(b, b.enemies[0].uid, 'thermal', 2);
    expect(b.enemies[0].elements?.thermal).toBe(2);
    expect(b.enemies[0].block).toBe(15);
    b = applyElementToEnemy(b, b.enemies[0].uid, 'cryo', 2);
    expect(b.enemies[0].block).toBe(0);
    expect(b.enemies[0].hp).toBe(24); // 40 - 16
    expect(b.enemies[0].elements?.thermal ?? 0).toBe(0);
    expect(b.enemies[0].elements?.cryo ?? 0).toBe(0);

    // volt + cryo -> 死机短路: expose +4, player +1 energy
    let sc = makeBattle(1);
    sc = { ...sc, players: [{ ...sc.players[0], energy: 2 }] };
    sc = applyElementToEnemy(sc, sc.enemies[0].uid, 'volt', 2);
    sc = applyElementToEnemy(sc, sc.enemies[0].uid, 'cryo', 2);
    expect(sc.enemies[0].exposeBonus).toBe(4);
    expect(sc.players[0].energy).toBe(3);

    // thermal + volt -> 机箱起火: 12 piercing + stun, 8 piercing to others
    let cf = makeBattle(1, ['semantic_grimoire', 'context_page']);
    cf = {
      ...cf,
      enemies: cf.enemies.map((e) => ({ ...e, hp: 50, maxHp: 50, block: 0 })),
    };
    const otherUid = cf.enemies[1].uid;
    cf = applyElementToEnemy(cf, cf.enemies[0].uid, 'thermal', 2);
    cf = applyElementToEnemy(cf, cf.enemies[0].uid, 'volt', 2);
    expect(cf.enemies[0].hp).toBe(38); // 50 - 12
    expect(cf.enemies[0].stunned).toBe(true);
    expect(cf.enemies[1].hp).toBe(42); // 50 - 8 splash
    expect(cf.enemies.some((e) => e.uid === otherUid && e.hp === 42)).toBe(true);

    // virus + other -> 病毒扩散: spread 2 charges of non-entropy element to other enemies
    let vs = makeBattle(1, ['semantic_grimoire', 'context_page']);
    vs = applyElementToEnemy(vs, vs.enemies[0].uid, 'cryo', 3);
    vs = applyElementToEnemy(vs, vs.enemies[0].uid, 'entropy', 2);
    expect(vs.enemies[0].elements?.cryo ?? 0).toBe(0);
    expect(vs.enemies[0].elements?.entropy ?? 0).toBe(0);
    expect(vs.enemies[1].elements?.cryo).toBe(2);

    // Solo virus spread -> 10 piercing
    let soloVs = makeBattle(1);
    soloVs = { ...soloVs, enemies: [{ ...soloVs.enemies[0], hp: 50, maxHp: 50 }] };
    soloVs = applyElementToEnemy(soloVs, soloVs.enemies[0].uid, 'entropy', 2);
    soloVs = applyElementToEnemy(soloVs, soloVs.enemies[0].uid, 'volt', 2);
    expect(soloVs.enemies[0].hp).toBe(40); // 50 - 10
  });

  it('三元素按反应先后顺序依次两两结算，剩余未配对元素保留', () => {
    // Order [thermal, cryo, volt]: thermal+cryo react first (炸管融化), volt left attached
    let b = makeBattle(1);
    b = { ...b, enemies: [{ ...b.enemies[0], hp: 80, maxHp: 80, block: 10 }] };
    b = applyElementSequenceToEnemy(b, b.enemies[0].uid, [
      { element: 'thermal', value: 2 },
      { element: 'cryo', value: 2 },
      { element: 'volt', value: 3 },
    ]);
    expect(b.enemies[0].hp).toBe(64); // melt_shock 16 piercing fired
    expect(b.enemies[0].block).toBe(0);
    expect(b.enemies[0].elements?.thermal ?? 0).toBe(0);
    expect(b.enemies[0].elements?.cryo ?? 0).toBe(0);
    expect(b.enemies[0].elements?.volt).toBe(3); // 3rd element remains attached
    expect(b.log.some((line) => line.includes('炸管融化'))).toBe(true);
    expect(b.log.some((line) => line.includes('机箱起火'))).toBe(false);

    // Order matters: [volt, thermal, cryo] -> volt+thermal react first (机箱起火), cryo remains
    let b2 = makeBattle(1);
    b2 = { ...b2, enemies: [{ ...b2.enemies[0], hp: 80, maxHp: 80 }] };
    b2 = applyElementSequenceToEnemy(b2, b2.enemies[0].uid, [
      { element: 'volt', value: 2 },
      { element: 'thermal', value: 2 },
      { element: 'cryo', value: 2 },
    ]);
    expect(b2.enemies[0].stunned).toBe(true); // chassis_fire happened
    expect(b2.enemies[0].hp).toBe(68); // 80 - 12 (not 16)
    expect(b2.enemies[0].elements?.cryo).toBe(2);
    expect(b2.enemies[0].elements?.thermal ?? 0).toBe(0);
    expect(b2.enemies[0].elements?.volt ?? 0).toBe(0);

    // Pre-existing thermal + incoming sequence [volt, cryo]: incoming volt reacts with thermal first
    let b3 = makeBattle(1);
    b3 = applyElementToEnemy(b3, b3.enemies[0].uid, 'thermal', 2);
    b3 = applyElementSequenceToEnemy(b3, b3.enemies[0].uid, [
      { element: 'volt', value: 2 },
      { element: 'cryo', value: 2 },
    ]);
    expect(b3.enemies[0].stunned).toBe(true); // 机箱起火 fired
    expect(b3.enemies[0].elements?.cryo).toBe(2);
    expect(b3.enemies[0].elements?.thermal ?? 0).toBe(0);
    expect(b3.enemies[0].elements?.volt ?? 0).toBe(0);
  });

  it('四元素按反应先后顺序依次两两结算，完成两组两两反应', () => {
    // [thermal, cryo, volt, entropy] -> (thermal+cryo 炸管融化), then (volt+entropy 病毒扩散 spreading volt)
    let b = makeBattle(1, ['semantic_grimoire', 'context_page']);
    b = {
      ...b,
      enemies: b.enemies.map((e) => ({ ...e, hp: 80, maxHp: 80 })),
    };
    b = applyElementSequenceToEnemy(b, b.enemies[0].uid, [
      { element: 'thermal', value: 2 },
      { element: 'cryo', value: 2 },
      { element: 'volt', value: 2 },
      { element: 'entropy', value: 2 },
    ]);
    expect(b.enemies[0].elements?.thermal ?? 0).toBe(0);
    expect(b.enemies[0].elements?.cryo ?? 0).toBe(0);
    expect(b.enemies[0].elements?.volt ?? 0).toBe(0);
    expect(b.enemies[0].elements?.entropy ?? 0).toBe(0);
    // Other enemy received spread volt (non-entropy element of second pair)
    expect(b.enemies[1].elements?.volt).toBe(2);
    expect(b.enemies[1].elements?.cryo ?? 0).toBe(0);

    const meltIdx = b.log.findIndex((l) => l.includes('炸管融化'));
    const spreadIdx = b.log.findIndex((l) => l.includes('病毒扩散'));
    expect(meltIdx).toBeGreaterThanOrEqual(0);
    expect(spreadIdx).toBeGreaterThan(meltIdx); // sequential reaction order

    // Reversed grouping [thermal, volt, cryo, entropy] -> (thermal+volt 机箱起火), then (cryo+entropy 病毒扩散 spreading cryo)
    let b2 = makeBattle(1, ['semantic_grimoire', 'context_page']);
    b2 = {
      ...b2,
      enemies: b2.enemies.map((e) => ({ ...e, hp: 80, maxHp: 80, block: 0 })),
    };
    b2 = applyElementSequenceToEnemy(b2, b2.enemies[0].uid, [
      { element: 'thermal', value: 2 },
      { element: 'volt', value: 2 },
      { element: 'cryo', value: 2 },
      { element: 'entropy', value: 2 },
    ]);
    expect(b2.enemies[0].stunned).toBe(true);
    expect(b2.enemies[0].elements?.thermal ?? 0).toBe(0);
    expect(b2.enemies[0].elements?.volt ?? 0).toBe(0);
    expect(b2.enemies[0].elements?.cryo ?? 0).toBe(0);
    expect(b2.enemies[0].elements?.entropy ?? 0).toBe(0);
    expect(b2.enemies[1].elements?.cryo).toBe(2); // spread cryo, not volt
    const fireIdx = b2.log.findIndex((l) => l.includes('机箱起火'));
    const spread2Idx = b2.log.findIndex((l) => l.includes('病毒扩散'));
    expect(fireIdx).toBeGreaterThanOrEqual(0);
    expect(spread2Idx).toBeGreaterThan(fireIdx);
  });
});

describe('Keyword descriptions for elements (card annotations vs codex)', () => {
  const byId = Object.fromEntries(KEYWORDS.map((k) => [k.id, k]));

  it('四种元素词条使用下X次新描述，不带旧回合制/旧百分比', () => {
    expect(byId.el_thermal.description).toContain('下');
    expect(byId.el_thermal.description).toContain('受到的伤害');
    expect(byId.el_thermal.description).toContain('+50%');
    expect(byId.el_cryo.description).toContain('造成的伤害');
    expect(byId.el_cryo.description).toContain('-50%');
    expect(byId.el_volt.description).toContain('获得的护甲');
    expect(byId.el_volt.description).toContain('-50%');
    expect(byId.el_entropy.description).toContain('任意效果');
    expect(byId.el_entropy.description).toContain('50%');
    for (const id of ['el_thermal', 'el_cryo', 'el_volt', 'el_entropy']) {
      expect(byId[id].description).not.toContain('回合');
      expect(byId[id].description.length).toBeLessThanOrEqual(52);
    }
  });

  it('卡面注释的「元素」词条简要说明4种元素会互相反应并指向知识库', () => {
    expect(byId.element.description.length).toBeLessThanOrEqual(52);
    expect(byId.element.description).toContain('4');
    expect(byId.element.description).toContain('反应');
    expect(byId.element.description).toContain('知识库');
    expect(byId.element.description).not.toContain('炸管融化');

    const en = CONTENT_EN.keywords as Record<string, { description: string }>;
    expect(en.element.description).toContain('Knowledge Base');
    expect(en.element.description.length).toBeLessThan(140);
    expect(en.el_thermal.description).toContain('50%');
    expect(en.el_cryo.description).toContain('50%');
    expect(en.el_volt.description).toContain('50%');
    expect(en.el_entropy.description).toContain('50%');
  });
});

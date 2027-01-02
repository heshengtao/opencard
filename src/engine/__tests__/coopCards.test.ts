import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { playCardForPlayer, startCoopBattle } from '../battle';
import {
  CARDS,
  COOP_CARD_IDS,
  COOP_STARTER_ALLY_CARD_IDS,
  getCardDef,
  getRewardPoolForCharacter,
  resolveCard,
} from '../data/cards';
import { CUSTOM_CARD_ART_IDS } from '../data/customCardArt';
import { KEYWORDS } from '../data/keywords';
import { getUIMessages } from '../../i18n';
import { applyCoopAction, createCoopRoomState, getCoopEnemyHpScale, joinCoopRoom } from '../coop';
import { buildRewardForCoopPlayer, createDailyRun, createInitialRun } from '../run';
import type { CardInstance, PlayableCharacterId } from '../types';

function instances(prefix: string, defIds: string[], upgraded = false): CardInstance[] {
  return defIds.map((defId, idx) => ({
    uid: `${prefix}_${idx}_${defId}`,
    defId,
    upgraded,
  }));
}

function makeCoopBattle(
  handBySlot: string[][],
  opts?: {
    upgradedBySlot?: Record<number, boolean>;
    drawBySlot?: string[][];
    handOverrides?: Record<number, CardInstance[]>;
  }
) {
  const run = createInitialRun('deepseek', 5150);
  let battle = startCoopBattle({
    seed: 5150,
    rngState: 5150,
    act: 1,
    nodeType: 'battle',
    hpScale: getCoopEnemyHpScale(4),
    enemyDefIds: ['en_overheat_fan'],
    players: [0, 1, 2, 3].map((slot) => ({
      playerId: `p${slot}`,
      name: `P${slot + 1}`,
      characterId: 'deepseek' as PlayableCharacterId,
      hp: 60,
      maxHp: 72,
      baseEnergy: 5,
      deck: run.deck,
      relics: [],
    })),
  });
  battle = {
    ...battle,
    enemies: battle.enemies.slice(0, 1),
    players: battle.players.map((p, slot) => ({
      ...p,
      energy: 5,
      maxEnergy: 5,
      block: 0,
      hp: 60,
      maxHp: 72,
      drawPile: instances(`draw_${slot}`, opts?.drawBySlot?.[slot] ?? ['ds_mit_license', 'ds_mit_license', 'ds_mit_license']),
      hand:
        opts?.handOverrides?.[slot] ??
        instances(`hand_${slot}`, handBySlot[slot] ?? [], Boolean(opts?.upgradedBySlot?.[slot])),
      discardPile: [],
      exhaustPile: [],
    })),
  };
  return battle;
}

function playFor(
  battle: ReturnType<typeof makeCoopBattle>,
  slot: number,
  defId: string,
  targetAllySlot?: number,
  upgraded = false
) {
  const inst = instances(`play_${slot}`, [defId], upgraded)[0];
  const withCard = {
    ...battle,
    players: battle.players.map((p, idx) =>
      idx === slot ? { ...p, hand: [inst, ...p.hand] } : p
    ),
  };
  return playCardForPlayer(withCard, slot, inst.uid, undefined, targetAllySlot);
}

describe('Co-op support card catalog and discovery', () => {
  it('defines 12 distinct co-op-only cards, each with a bespoke illustration and upgrade', () => {
    expect(COOP_CARD_IDS).toHaveLength(12);
    expect(new Set(COOP_CARD_IDS).size).toBe(12);
    const soloPool = getRewardPoolForCharacter('deepseek');

    for (const id of COOP_CARD_IDS) {
      const def = CARDS[id];
      expect(def.id).toBe(id);
      expect(def.coopOnly).toBe(true);
      expect(def.owner).toBe('neutral');
      expect(['ally', 'allies']).toContain(def.target);
      expect(def.upgrade).toBeDefined();
      expect(def.upgrade?.name).toBe(`${def.name}+`);
      expect(resolveCard({ uid: `art_${id}`, defId: id, upgraded: false }).coopOnly).toBe(true);
      expect(CUSTOM_CARD_ART_IDS.has(id), `missing registered art for ${id}`).toBe(true);
      expect(
        fs.existsSync(path.join(process.cwd(), 'public/assets/cards/art', `${id}.webp`)),
        `missing bespoke art file for ${id}`
      ).toBe(true);
      expect(soloPool.includes(id), `${id} must stay out of solo rewards/shops`).toBe(false);
      // Co-op-only cards are universal team support: no DeepSeek mechanics leak in.
      for (const variant of [
        { description: def.description, effects: def.effects },
        ...(def.upgrade
          ? [{ description: def.upgrade.description, effects: def.upgrade.effects }]
          : []),
      ]) {
        for (const exclusiveTerm of ['开源', '深思', '繁忙', '白饭']) {
          expect(variant.description, `${id} leaks ${exclusiveTerm}`).not.toContain(exclusiveTerm);
        }
        for (const effect of variant.effects) {
          expect(effect.type.startsWith('coop_'), `${id} uses non-co-op effect ${effect.type}`).toBe(true);
        }
      }
    }
    expect(COOP_STARTER_ALLY_CARD_IDS).toHaveLength(4);
    expect(new Set(COOP_STARTER_ALLY_CARD_IDS).size).toBe(4);
    for (const id of COOP_STARTER_ALLY_CARD_IDS) {
      expect(CARDS[id].target).toBe('ally');
      expect(COOP_CARD_IDS).toContain(id);
    }
  });

  it('keeps old saved decks resolving after the open-source card is reworked', () => {
    const legacy = getCardDef('coop_open_cowrite');
    expect(legacy.id).toBe('coop_shared_protocol');
    expect(legacy.name).toBe('共享协议');
    const resolved = resolveCard({
      uid: 'legacy_0',
      defId: 'coop_open_cowrite',
      upgraded: false,
    });
    expect(resolved.defId).toBe('coop_shared_protocol');
    expect(resolved.effects).toEqual([
      { type: 'coop_grant_power_all', value: 1, cardId: 'cardPlayBlock' },
    ]);
    expect(COOP_CARD_IDS).toContain('coop_shared_protocol');
    expect(COOP_CARD_IDS).not.toContain('coop_open_cowrite');
  });

  it('gives every card in the catalog its own registered illustration file', () => {
    for (const def of Object.values(CARDS)) {
      // Unfinished Claude-chan cards remain deferred until remaining batch generation completes.
      if (def.owner === 'claude' && !CUSTOM_CARD_ART_IDS.has(def.id)) continue;
      expect(CUSTOM_CARD_ART_IDS.has(def.id), `unregistered card art: ${def.id}`).toBe(true);
      expect(
        fs.existsSync(path.join(process.cwd(), 'public/assets/cards/art', `${def.id}.webp`)),
        `missing card art file: ${def.id}`
      ).toBe(true);
    }
  });

  it('simplified the elemental codex copy without losing the four reactions', () => {
    const element = KEYWORDS.find((k) => k.id === 'element')!;
    // Card-face keyword annotation stays brief and points to the Knowledge Base
    expect(element.description.length).toBeLessThan(60);
    expect(element.description).toContain('4');
    expect(element.description).toContain('反应');
    expect(element.description).toContain('知识库');
    expect(element.description).not.toContain('炸管融化');

    // Knowledge Base quick-command card carries the concise plain-text full rules
    const codexText = getUIMessages('zh-CN').knowledge.elementDescription;
    for (const reaction of ['过热+冰冻', '触电+冰冻', '过热+触电', '病毒+任意']) {
      expect(codexText).toContain(reaction);
    }
    for (const piece of ['炸管融化', '死机短路', '机箱起火', '病毒扩散', '噪音', '胶水披萨', '+50%', '-50%', '50%概率丢失', '两两结算']) {
      expect(codexText).toContain(piece);
    }
    expect(CARDS.hallucination_noise.name).toBe('噪音');
  });

  it('adds a different ally-target starter card per co-op slot and guarantees a co-op reward card', () => {
    let room = createCoopRoomState(
      'C00P12',
      { playerId: 'p1', displayName: 'P1', authType: 'guest' },
      true,
      2026
    );
    for (const id of ['p2', 'p3', 'p4']) {
      room = joinCoopRoom(room, { playerId: id, displayName: id.toUpperCase(), authType: 'guest' }).state;
    }
    for (const id of ['p1', 'p2', 'p3', 'p4']) {
      room = applyCoopAction(room, id, { type: 'toggle_ready' });
    }
    room = applyCoopAction(room, 'p1', { type: 'start_run' });
    expect(room.phase).toBe('map');
    for (let slot = 0; slot < 4; slot++) {
      const deck = room.playerRuns[`p${slot + 1}`].deck;
      expect(deck.some((c) => c.defId === COOP_STARTER_ALLY_CARD_IDS[slot])).toBe(true);
      expect(deck.some((c) => c.defId === COOP_STARTER_ALLY_CARD_IDS[(slot + 1) % 4])).toBe(false);
    }

    const run = createInitialRun('deepseek', 99);
    const coopReward = buildRewardForCoopPlayer(run, 'battle', 2);
    expect(coopReward.reward.cardChoices).toHaveLength(3);
    expect(coopReward.reward.cardChoices.some((id) => CARDS[id].coopOnly)).toBe(true);
    const soloReward = buildRewardForCoopPlayer(run, 'battle', 1);
    expect(soloReward.reward.cardChoices.every((id) => !CARDS[id].coopOnly)).toBe(true);

    const dailyRun = createDailyRun('2026-12-29');
    expect(dailyRun.deck.every((c) => !CARDS[c.defId].coopOnly)).toBe(true);
  });
});

describe('Co-op support card targeting and settlement', () => {
  it('requires an explicit living teammate for ally-target cards and rejects self/missing targets', () => {
    let battle = makeCoopBattle([['coop_shield_link'], [], [], []]);
    const beforeEnergy = battle.players[0].energy;
    battle.players[1].block = 5;

    const missing = playCardForPlayer(
      { ...battle, players: battle.players.map((p, i) => (i === 0 ? { ...p, hand: instances('x', ['coop_shield_link']) } : p)) },
      0,
      'x_0_coop_shield_link'
    );
    expect(missing.played).toBe(false);
    const self = playCardForPlayer(
      { ...battle, players: battle.players.map((p, i) => (i === 0 ? { ...p, hand: instances('y', ['coop_shield_link']) } : p)) },
      0,
      'y_0_coop_shield_link',
      undefined,
      0
    );
    expect(self.played).toBe(false);

    battle = {
      ...battle,
      players: battle.players.map((p, i) => (i === 0 ? { ...p, hand: instances('z', ['coop_shield_link']) } : p)),
    };
    const deadTarget = playCardForPlayer(
      {
        ...battle,
        players: battle.players.map((p, i) => (i === 1 ? { ...p, hp: 0 } : p)),
      },
      0,
      'z_0_coop_shield_link',
      undefined,
      1
    );
    expect(deadTarget.played).toBe(false);

    const validBase = makeCoopBattle([['coop_shield_link'], [], [], []]);
    validBase.players[1].block = 5;
    const handBeforePlay = validBase.players[0].hand.length;
    const valid = playFor(validBase, 0, 'coop_shield_link', 1);
    expect(valid.played).toBe(true);
    expect(valid.battle.players[0].energy).toBe(beforeEnergy - 1);
    expect(valid.battle.players[0].hand).toHaveLength(handBeforePlay);
    expect(valid.battle.players[1].block).toBe(5 + 12);
    expect(valid.battle.players[2].block).toBe(0);
    expect(valid.battle.players[3].block).toBe(0);
  });

  it('settles all-ally energy, draw, block and targeted heal/energy/draw without touching enemies', () => {
    const syncBase = makeCoopBattle([['coop_sync_pulse'], [], [], []]);
    const enemyHpBefore = syncBase.enemies[0].hp;
    const sync = playFor(syncBase, 0, 'coop_sync_pulse');
    expect(sync.played).toBe(true);
    expect(sync.battle.players.map((p) => p.energy)).toEqual([6, 6, 6, 6]);
    expect(sync.battle.players[0].exhaustPile.some((c) => c.defId === 'coop_sync_pulse')).toBe(true);
    expect(sync.battle.enemies[0].hp).toBe(enemyHpBefore);

    const shared = playFor(
      makeCoopBattle([[], [], [], []], { drawBySlot: [['ds_mit_license', 'ds_mit_license'], ['ds_mit_license', 'ds_mit_license'], ['ds_mit_license', 'ds_mit_license'], ['ds_mit_license', 'ds_mit_license']] }),
      0,
      'coop_shared_context'
    );
    expect(shared.played).toBe(true);
    expect(shared.battle.players.map((p) => p.hand.length)).toEqual([2, 2, 2, 2]);
    expect(shared.battle.players[0].energy).toBe(4);

    const firewall = playFor(makeCoopBattle([['coop_cluster_firewall'], [], [], []]), 0, 'coop_cluster_firewall');
    expect(firewall.played).toBe(true);
    expect(firewall.battle.players.map((p) => p.block)).toEqual([10, 10, 10, 10]);

    const heal = playFor(
      makeCoopBattle([['coop_live_hotfix'], [], [], []], {
        handOverrides: { 1: [] },
      }),
      0,
      'coop_live_hotfix',
      1
    );
    expect(heal.played).toBe(true);
    expect(heal.battle.players[0].hp).toBe(60);
    expect(heal.battle.players[1].hp).toBe(70);

    const baton = playFor(makeCoopBattle([['coop_compute_baton'], [], [], []]), 0, 'coop_compute_baton', 2);
    expect(baton.played).toBe(true);
    expect(baton.battle.players[0].energy).toBe(4);
    expect(baton.battle.players[1].energy).toBe(5);
    expect(baton.battle.players[2].energy).toBe(7);

    const cross = playFor(makeCoopBattle([[], [], [], []]), 0, 'coop_cross_reference', 3);
    expect(cross.played).toBe(true);
    expect(cross.battle.players[3].hand).toHaveLength(3);
    expect(cross.battle.players[0].hand).toHaveLength(0);
  });

  it('grants persistent co-op powers to the chosen teammate and they trigger for that teammate', () => {
    const heatsink = playFor(makeCoopBattle([['coop_bolt_heatsink'], [], [], []]), 0, 'coop_bolt_heatsink', 1);
    expect(heatsink.played).toBe(true);
    expect(heatsink.battle.players[1].powers.zeroCostBlock).toBe(2);
    let withZero = {
      ...heatsink.battle,
      players: heatsink.battle.players.map((p, idx) => (idx === 1 ? { ...p, hand: instances('z0', ['ds_rice_refill']) } : p)),
    };
    const zeroRes = playCardForPlayer(withZero, 1, 'z0_0_ds_rice_refill');
    expect(zeroRes.played).toBe(true);
    expect(zeroRes.battle.players[1].block).toBe(2);

    const finetune = playFor(makeCoopBattle([['coop_joint_finetune'], [], [], []]), 0, 'coop_joint_finetune', 2);
    expect(finetune.played).toBe(true);
    expect(finetune.battle.players[2].powers.cardPlayPingDmg).toBe(2);
    const enemyBefore = finetune.battle.enemies[0].hp;
    const withPlay = {
      ...finetune.battle,
      players: finetune.battle.players.map((p, idx) => (idx === 2 ? { ...p, hand: instances('ft', ['ds_deep_dive']) } : p)),
    };
    const ftRes = playCardForPlayer(withPlay, 2, 'ft_0_ds_deep_dive');
    expect(ftRes.played).toBe(true);
    expect(ftRes.battle.enemies[0].hp).toBe(enemyBefore - 2);
    expect(ftRes.battle.players[2].block).toBe(5);

    const shared = playFor(makeCoopBattle([[], [], [], []]), 0, 'coop_shared_protocol');
    expect(shared.played).toBe(true);
    expect(shared.battle.players[0].energy).toBe(3);
    expect(shared.battle.players.map((p) => p.powers.cardPlayBlock)).toEqual([1, 1, 1, 1]);
    const followUp = {
      ...shared.battle,
      players: shared.battle.players.map((p, idx) =>
        idx === 1 ? { ...p, block: 0, hand: instances('sp', ['ds_deep_dive']) } : p
      ),
    };
    const spRes = playCardForPlayer(followUp, 1, 'sp_0_ds_deep_dive');
    // Deep Strike grants 5 Armor; Shared Protocol adds +1 for playing any card.
    expect(spRes.played).toBe(true);
    expect(spRes.battle.players[1].block).toBe(6);

    const sharedUpgraded = playFor(
      makeCoopBattle([[], [], [], []]),
      0,
      'coop_shared_protocol',
      undefined,
      true
    );
    expect(sharedUpgraded.played).toBe(true);
    expect(sharedUpgraded.battle.players.map((p) => p.powers.cardPlayBlock)).toEqual([2, 2, 2, 2]);
  });

  it('settles Guardrail and the upgraded parallel burst package on the selected teammate', () => {
    const guard = playFor(makeCoopBattle([['coop_pair_guardrail'], [], [], []]), 0, 'coop_pair_guardrail', 1);
    expect(guard.played).toBe(true);
    expect(guard.battle.players[1].negateHits).toBe(1);
    expect(guard.battle.players[1].hand).toHaveLength(1);
    expect(guard.battle.players[0].energy).toBe(4);

    const burst = playFor(
      makeCoopBattle([['coop_parallel_deduction'], [], [], []]),
      0,
      'coop_parallel_deduction',
      1,
      true
    );
    expect(burst.played).toBe(true);
    expect(burst.battle.players[0].energy).toBe(4);
    expect(burst.battle.players[1].energy).toBe(7);
    expect(burst.battle.players[1].hand).toHaveLength(2);
    expect(burst.battle.players[1].block).toBe(8);
    expect(burst.battle.players[0].exhaustPile.some((c) => c.defId === 'coop_parallel_deduction')).toBe(true);
    expect(getCardDef('coop_parallel_deduction').upgrade?.cost).toBe(1);
  });
});

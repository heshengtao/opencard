import { getCardDef, resolveCard } from './data/cards';
import { getCharacterDef } from './data/characters';
import { ENEMIES, resolveStageBackground } from './data/enemies';
import { pickOneDeterministic, shuffleDeterministic } from './rng';
import type {
  BattleState,
  CardEffect,
  CardInstance,
  CombatEvent,
  EnemyIntent,
  EnemyState,
  PlayableCharacterId,
  PlayerState,
  ResolvedCard,
} from './types';

export const MAX_HAND_SIZE = 10;
export const DEFAULT_DRAW_COUNT = 5;

function addEvent(
  battle: BattleState,
  target: 'player' | string,
  kind: CombatEvent['kind'],
  text: string
): void {
  battle.events.push({
    id: battle.nextEventId++,
    target,
    kind,
    text,
  });
}

function makeUid(battle: BattleState, prefix: string): string {
  return `${prefix}_${battle.nextUid++}`;
}

export function getCardEffectiveCost(player: PlayerState, card: ResolvedCard): number {
  if (card.unplayable) return card.cost;
  if (player.nextCardFree) return 0;
  if (player.zeroCostOnesThisTurn && card.cost === 1) return 0;
  return card.cost;
}

/**
 * Returns true if at least one `慢思考(X)` conditional effect on this card is currently ready
 * based on `player.cardsPlayedThisTurn` (after subtracting `powers.thinkThresholdReduce`).
 */
export function isCardThinkReady(player: PlayerState, card: ResolvedCard): boolean {
  const reqs = card.effects
    .map((e) => e.thinkReq)
    .filter((n): n is number => n !== undefined);
  if (reqs.length === 0) return false;
  return reqs.some(
    (req) => player.cardsPlayedThisTurn >= Math.max(0, req - player.powers.thinkThresholdReduce)
  );
}

export function getIntentPreviewDamage(enemy: EnemyState, player?: PlayerState): number {
  const intent = enemy.currentIntent;
  if (
    intent.type !== 'attack' &&
    intent.type !== 'multi_attack' &&
    intent.type !== 'attack_defend' &&
    intent.type !== 'inject_status' &&
    !(intent.type === 'throttle' && (intent.secondaryValue ?? 0) > 0)
  ) {
    return 0;
  }
  const base = intent.type === 'throttle' ? intent.secondaryValue ?? 0 : intent.value;
  let dmg = base + enemy.overclock;
  if (player) {
    if (player.halveDamageTurns > 0) {
      dmg = Math.floor(dmg * 0.5);
    }
    if (player.damageCapThisTurn !== null) {
      dmg = Math.min(dmg, player.damageCapThisTurn);
    }
  }
  return Math.max(0, dmg);
}

/**
 * Computes live total direct damage preview (including any currently-satisfied 慢思考(X) bonus hits!).
 */
export function previewCardDamage(
  player: PlayerState,
  card: ResolvedCard,
  _targetEnemy?: EnemyState
): number | null {
  let total = 0;
  let hasDmg = false;
  let pendingBusy = 0;
  const zeroBonus = !card.unplayable && getCardEffectiveCost(player, card) === 0 ? 1 : 0;
  const thinkBonus = isCardThinkReady(player, card) ? 1 : 0;

  for (const eff of card.effects) {
    if (eff.thinkReq !== undefined) {
      const needed = Math.max(0, eff.thinkReq - player.powers.thinkThresholdReduce);
      if (player.cardsPlayedThisTurn < needed) continue;
    }

    switch (eff.type) {
      case 'busy_top':
        pendingBusy += eff.value;
        break;
      case 'damage':
      case 'damage_all':
      case 'damage_all_kill_refund':
        hasDmg = true;
        total += eff.value * (eff.times ?? 1);
        break;
      case 'damage_per_think_battle':
        hasDmg = true;
        total += eff.value + (player.thinkTriggersBattle + thinkBonus) * (eff.secondaryValue ?? 5);
        break;
      case 'damage_per_cards_turn':
      case 'damage_all_per_cards_turn':
        hasDmg = true;
        total += eff.value + player.cardsPlayedThisTurn * (eff.secondaryValue ?? 3);
        break;
      case 'damage_per_zero_battle':
        hasDmg = true;
        total += eff.value + (player.zeroCostPlayedBattle + zeroBonus) * (eff.secondaryValue ?? 3);
        break;
      case 'damage_per_zero_turn':
        hasDmg = true;
        total += eff.value + (player.zeroCostPlayedThisTurn + zeroBonus) * (eff.secondaryValue ?? 2);
        break;
      case 'damage_per_zero_in_hand': {
        hasDmg = true;
        const zeros = player.hand.filter((c) => {
          if (c.uid === card.uid) return false;
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) === 0;
        }).length;
        total += eff.value + zeros * (eff.secondaryValue ?? 5);
        break;
      }
      case 'damage_if_self_open':
        hasDmg = true;
        total += card.openSourced ? eff.secondaryValue ?? eff.value : eff.value;
        break;
      case 'damage_per_open_source':
        hasDmg = true;
        total += eff.value + player.openSourceCount * (eff.secondaryValue ?? 4);
        break;
      case 'damage_per_discount_turn':
        hasDmg = true;
        total += eff.value + player.discountsThisTurn * (eff.secondaryValue ?? 6);
        break;
      case 'damage_bonus_if_busy_played':
        hasDmg = true;
        total +=
          player.busyPlayedThisTurn > 0
            ? eff.value + (eff.secondaryValue ?? 12)
            : eff.value;
        break;
      case 'damage_per_busy_battle':
        hasDmg = true;
        total += eff.value + (player.busyGeneratedCount + pendingBusy) * (eff.secondaryValue ?? 8);
        break;
    }
  }

  return hasDmg ? total : null;
}

function cloneBattle(battle: BattleState): BattleState {
  return {
    ...battle,
    players: battle.players.map((p) => ({
      ...p,
      relics: [...p.relics],
      powers: { ...p.powers },
      counters: { ...p.counters },
      drawPile: p.drawPile.map((c) => ({ ...c })),
      hand: p.hand.map((c) => ({ ...c })),
      discardPile: p.discardPile.map((c) => ({ ...c })),
      exhaustPile: p.exhaustPile.map((c) => ({ ...c })),
    })),
    enemies: battle.enemies.map((e) => ({ ...e, currentIntent: { ...e.currentIntent } })),
    log: [...battle.log],
    events: [],
  };
}

function dealDamageToEnemyMut(
  battle: BattleState,
  enemy: EnemyState,
  amount: number
): { hpLoss: number; killed: boolean } {
  if (!enemy.alive || amount <= 0) return { hpLoss: 0, killed: false };
  const absorbed = Math.min(enemy.block, amount);
  enemy.block = Math.max(0, enemy.block - absorbed);
  const hpLoss = Math.max(0, amount - absorbed);

  enemy.hp = Math.max(0, enemy.hp - hpLoss);
  if (hpLoss > 0) {
    addEvent(battle, enemy.uid, 'damage', `-${hpLoss}`);
  } else if (absorbed > 0) {
    addEvent(battle, enemy.uid, 'block', `护甲抵消 ${absorbed}`);
  }
  let killed = false;
  if (enemy.hp <= 0) {
    enemy.alive = false;
    killed = true;
    battle.log.push(`${enemy.name} 已被瓦解。`);
  }
  return { hpLoss, killed };
}

function dealDamageToRandomEnemyMut(battle: BattleState, amount: number): number {
  const alive = battle.enemies.filter((e) => e.alive);
  if (alive.length === 0 || amount <= 0) return 0;
  const pick = pickOneDeterministic(alive, battle.rngState);
  battle.rngState = pick.state;
  return dealDamageToEnemyMut(battle, pick.item, amount).hpLoss;
}

function triggerArchiveEchoMut(battle: BattleState, player: PlayerState): number {
  let dmg = 0;
  if (player.powers.archiveEchoBlock > 0) {
    player.block += player.powers.archiveEchoBlock;
    addEvent(battle, 'player', 'block', `归档回响 +${player.powers.archiveEchoBlock}`);
  }
  if (player.powers.archiveEchoDmg > 0) {
    dmg += dealDamageToRandomEnemyMut(battle, player.powers.archiveEchoDmg);
  }
  return dmg;
}

function drawCardsMut(
  battle: BattleState,
  player: PlayerState,
  count: number
): { drawn: number; drewBusy: boolean; busyCount: number } {
  let drawn = 0;
  let drewBusy = false;
  let busyCount = 0;
  let pending = count;

  while (pending > 0) {
    pending--;
    if (player.hand.length >= MAX_HAND_SIZE) break;
    if (player.drawPile.length === 0) {
      if (player.discardPile.length === 0) break;
      const shuffled = shuffleDeterministic(player.discardPile, battle.rngState);
      battle.rngState = shuffled.state;
      player.drawPile = shuffled.items;
      player.discardPile = [];
      battle.log.push('抽牌堆已耗尽，弃牌堆重新洗入。');
    }
    const top = player.drawPile.shift();
    if (!top) break;

    if (player.drawCostReduceThisTurn > 0) {
      const cur = resolveCard(top).cost;
      if (cur > 0) {
        top.tempCostOverride = Math.max(0, cur - player.drawCostReduceThisTurn);
        player.discountsThisTurn += 1;
      }
    }

    player.hand.push(top);
    drawn++;

    if (top.defId === 'ds_busy_token') {
      drewBusy = true;
      busyCount++;
      if (player.powers.busyDrawBonus > 0) {
        pending += player.powers.busyDrawBonus;
        addEvent(battle, 'player', 'system', `自动重试 +${player.powers.busyDrawBonus}抽`);
      }
    }
  }
  return { drawn, drewBusy, busyCount };
}

function addBusyToDrawTopMut(battle: BattleState, player: PlayerState, count: number): void {
  if (count <= 0) return;
  const autoOpenStatus = player.powers.allStatusCardsOpenSourced;
  for (let i = 0; i < count; i++) {
    player.drawPile.unshift({
      uid: makeUid(battle, 'busy'),
      defId: 'ds_busy_token',
      upgraded: false,
      openSourced: autoOpenStatus || undefined,
      permanentOpenSourced: autoOpenStatus || undefined,
    });
    player.busyGeneratedCount += 1;
    if (autoOpenStatus) player.openSourceCount += 1;
  }
  addEvent(battle, 'player', 'debuff', `繁忙 +${count}`);
  battle.log.push(`【繁忙】向抽牌堆顶置入 ${count} 张「服务器繁忙」。`);
}

function openSourceHandMut(battle: BattleState, player: PlayerState, count: number): number {
  const candidates = player.hand.filter((c) => !c.openSourced && !resolveCard(c).unplayable);
  let marked = 0;
  const pool = [...candidates];
  while (marked < count && pool.length > 0) {
    const picked = pickOneDeterministic(pool, battle.rngState);
    battle.rngState = picked.state;
    picked.item.openSourced = true;
    player.openSourceCount += 1;
    marked++;
    addEvent(battle, 'player', 'buff', `开源 ${getCardDef(picked.item.defId).name}`);
    const idx = pool.findIndex((c) => c.uid === picked.item.uid);
    if (idx >= 0) pool.splice(idx, 1);
  }
  return marked;
}

function dealDamageToPlayerMut(
  battle: BattleState,
  player: PlayerState,
  rawAmount: number,
  attacker?: EnemyState
): number {
  if (rawAmount <= 0) return 0;

  if (player.negateHits > 0) {
    player.negateHits -= 1;
    addEvent(battle, 'player', 'spark', '护栏抵消！');
    battle.log.push('触发【护栏】，完全抵消了本次敌方伤害！');
    if (attacker && attacker.alive && player.thornsThisTurn > 0) {
      dealDamageToEnemyMut(battle, attacker, player.thornsThisTurn);
    }
    return 0;
  }

  let amount = rawAmount;
  if (player.halveDamageTurns > 0) {
    amount = Math.floor(amount * 0.5);
  }
  if (player.damageCapThisTurn !== null && amount > player.damageCapThisTurn) {
    amount = player.damageCapThisTurn;
    addEvent(battle, 'player', 'block', `限伤 ≤${player.damageCapThisTurn}`);
  }

  const absorbed = Math.min(player.block, amount);
  player.block -= absorbed;
  const hpLoss = Math.max(0, amount - absorbed);
  player.hp = Math.max(0, player.hp - hpLoss);

  if (hpLoss > 0) {
    addEvent(battle, 'player', 'damage', `-${hpLoss}`);
  } else if (absorbed > 0) {
    addEvent(battle, 'player', 'block', `护甲抵消 ${absorbed}`);
  }

  if (attacker && attacker.alive && player.thornsThisTurn > 0) {
    dealDamageToEnemyMut(battle, attacker, player.thornsThisTurn);
    addEvent(battle, attacker.uid, 'spark', `反击 -${player.thornsThisTurn}`);
  }

  return hpLoss;
}

function checkBattleStatusMut(battle: BattleState): void {
  const player = battle.players[0];
  if (player.hp <= 0) {
    battle.status = 'defeat';
    battle.log.push('生命耗尽，本次推演中止。');
    return;
  }
  if (battle.enemies.every((e) => !e.alive)) {
    battle.status = 'victory';
    battle.log.push('战场肃清！');
  }
}

function createEnemyInstance(defId: string, uid: string): EnemyState {
  const def = ENEMIES[defId] ?? ENEMIES.semantic_grimoire;
  const firstIntent: EnemyIntent = { ...def.intents[0] };
  return {
    uid,
    defId: def.id,
    name: def.name,
    title: def.title,
    hp: def.maxHp,
    maxHp: def.maxHp,
    block: 0,
    overclock: 0,
    intentIndex: 0,
    currentIntent: firstIntent,
    sprite: def.sprite,
    motif: def.motif,
    tier: def.tier,
    alive: true,
  };
}

export interface StartBattleParams {
  seed: number;
  rngState: number;
  floor?: number;
  nodeType: 'battle' | 'elite' | 'boss';
  characterId: PlayableCharacterId;
  hp: number;
  maxHp: number;
  baseEnergy: number;
  deck: CardInstance[];
  relics: string[];
  enemyDefIds: string[];
}

export function startBattle(params: StartBattleParams): BattleState {
  const char = getCharacterDef(params.characterId);
  const maxEnergy = params.baseEnergy + (params.relics.includes('quant_core') ? 1 : 0);
  const deckCopies = params.deck.map((c) => ({
    ...c,
    tempCostOverride: undefined,
    openSourced: false,
    permanentOpenSourced: false,
  }));
  const shuffled = shuffleDeterministic(deckCopies, params.rngState);

  const player: PlayerState = {
    id: 'p1',
    characterId: params.characterId,
    name: char.name,
    hp: params.hp,
    maxHp: params.maxHp,
    block: params.relics.includes('kv_cache') ? 7 : 0,
    energy: maxEnergy,
    maxEnergy,
    relics: [...params.relics],
    powers: {
      thinkEndTurnAllDmg: 0,
      thinkThresholdReduce: 0,
      thinkTriggerBonusDmg: 0,
      thinkTriggerBonusBlock: 0,
      zeroCostDmg: 0,
      zeroCostBlock: 0,
      zeroCostDrawEvery2: 0,
      openSourceBlock: 0,
      openSourceAllDmg: 0,
      turnStartOpenSource: 0,
      allCardsOpenSourced: false,
      allStatusCardsOpenSourced: false,
      busyDrawBonus: 0,
      busyStormBlock: 0,
      busyStormDmg: 0,
      busyPingTargets: 0,
      busyPingDmg: 0,
      archiveEchoDmg: 0,
      archiveEchoBlock: 0,
      cardPlayPingDmg: 0,
      retainBlockMax: 0,
    },
    cardsPlayedThisTurn: 0,
    thinkTriggersTurn: 0,
    thinkTriggersBattle: 0,
    zeroCostPlayedThisTurn: 0,
    zeroCostPlayedBattle: 0,
    openSourceCount: 0,
    busyGeneratedCount: 0,
    negateHits: params.relics.includes('sandbox_fuse') ? 1 : 0,
    damageCapThisTurn: null,
    halveDamageTurns: 0,
    thornsThisTurn: 0,
    discountsThisTurn: 0,
    busyPlayedThisTurn: 0,
    zeroCostOnesThisTurn: false,
    drawCostReduceThisTurn: 0,
    hotReloadDrawThisTurn: 0,
    nextCardDouble: 0,
    nextCardFree: false,
    openSourceTurnDmg: 0,
    retainHandThisTurn: false,
    playedCardRecordsThisTurn: [],
    firstCardCost2ThisTurn: false,
    firstBusyThisTurn: false,
    firstThinkTriggerThisTurn: false,
    counters: {},
    drawPile: shuffled.items,
    hand: [],
    discardPile: [],
    exhaustPile: [],
  };

  let nextUid = 1;
  const enemies = params.enemyDefIds.map((id) => createEnemyInstance(id, `e_${nextUid++}`));

  const battle: BattleState = {
    seed: params.seed,
    rngState: shuffled.state,
    turn: 1,
    nodeType: params.nodeType,
    stageBg: resolveStageBackground(
      params.nodeType,
      params.enemyDefIds,
      params.floor ?? 1,
      params.seed
    ),
    players: [player],
    enemies,
    status: 'ongoing',
    log: [`遭遇 ${enemies.map((e) => e.name).join('、')}，第 1 回合开始。`],
    events: [],
    bonusGoldEarned: 0,
    nextUid,
    nextEventId: 1,
  };

  let drawCount = DEFAULT_DRAW_COUNT;
  if (player.relics.includes('deep_weights')) {
    player.energy += 1;
    battle.log.push('插件【开源权重】生效：首回合 +1 算力并开源 1 张手牌。');
    addEvent(battle, 'player', 'buff', '开源权重 +1算力');
  }
  if (player.relics.includes('batch_bus')) {
    drawCount += 2;
    battle.log.push('插件【批处理总线】生效：首回合额外抽 2 张牌。');
  }
  if (player.block > 0) {
    addEvent(battle, 'player', 'block', `护甲 +${player.block}`);
  }
  if (player.negateHits > 0) {
    addEvent(battle, 'player', 'buff', `护栏 ×${player.negateHits}`);
  }

  drawCardsMut(battle, player, drawCount);

  if (player.relics.includes('deep_weights')) {
    openSourceHandMut(battle, player, 1);
  }

  return battle;
}

export function canPlayCard(battle: BattleState, cardUid: string): boolean {
  if (battle.status !== 'ongoing') return false;
  const player = battle.players[0];
  const inst = player.hand.find((c) => c.uid === cardUid);
  if (!inst) return false;
  const card = resolveCard(inst);
  if (card.unplayable) return false;
  const effCost = getCardEffectiveCost(player, card);
  return player.energy >= effCost;
}

function executeEffectsPassMut(
  next: BattleState,
  player: PlayerState,
  card: ResolvedCard,
  effects: CardEffect[],
  cardsPlayedBefore: number,
  initialTarget?: EnemyState
): { dmgDealt: number; triggeredThink: boolean } {
  let targetEnemy = initialTarget;
  let dmgDealt = 0;
  let triggeredThink = false;

  for (const eff of effects) {
    // ===== 慢思考(X) 判定：本回合在此前已打出至少 X 张牌（减去能力阈值减免） =====
    if (eff.thinkReq !== undefined) {
      const effectiveReq = Math.max(0, eff.thinkReq - player.powers.thinkThresholdReduce);
      if (cardsPlayedBefore < effectiveReq) {
        continue;
      }
      triggeredThink = true;
    }

    switch (eff.type) {
      case 'damage': {
        const times = eff.times ?? 1;
        for (let i = 0; i < times; i++) {
          if (!targetEnemy || !targetEnemy.alive) {
            targetEnemy = next.enemies.find((e) => e.alive);
            if (!targetEnemy) break;
          }
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, eff.value).hpLoss;
        }
        break;
      }
      case 'damage_all': {
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, eff.value).hpLoss;
        }
        break;
      }
      case 'block': {
        player.block += eff.value;
        addEvent(next, 'player', 'block', `护甲 +${eff.value}`);
        break;
      }
      case 'draw': {
        drawCardsMut(next, player, eff.value);
        break;
      }
      case 'energy': {
        player.energy += eff.value;
        addEvent(next, 'player', 'buff', `算力 +${eff.value}`);
        break;
      }
      case 'heal': {
        const healed = Math.min(player.maxHp - player.hp, eff.value);
        player.hp += healed;
        if (healed > 0) addEvent(next, 'player', 'heal', `+${healed}`);
        break;
      }

      // ===== 繁忙 =====
      case 'busy_top': {
        addBusyToDrawTopMut(next, player, eff.value);
        break;
      }

      // ===== 慢思考(X) & 出牌数缩放 =====
      case 'damage_per_think_battle': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + player.thinkTriggersBattle * (eff.secondaryValue ?? 5);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_per_cards_turn': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + cardsPlayedBefore * (eff.secondaryValue ?? 3);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_all_per_cards_turn': {
        const dmg = eff.value + cardsPlayedBefore * (eff.secondaryValue ?? 3);
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, dmg).hpLoss;
        }
        break;
      }
      case 'block_per_cards_turn': {
        const blk = eff.value + cardsPlayedBefore * (eff.secondaryValue ?? 2);
        player.block += blk;
        addEvent(next, 'player', 'block', `护甲 +${blk}`);
        break;
      }

      // ===== 0 费牌特色联动 =====
      case 'damage_per_zero_battle': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + player.zeroCostPlayedBattle * (eff.secondaryValue ?? 3);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_per_zero_turn': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + player.zeroCostPlayedThisTurn * (eff.secondaryValue ?? 2);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_per_zero_in_hand': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const zeros = player.hand.filter((c) => {
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) === 0;
        }).length;
        const dmg = eff.value + zeros * (eff.secondaryValue ?? 5);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'block_per_zero_turn': {
        const blk = eff.value + player.zeroCostPlayedThisTurn * (eff.secondaryValue ?? 3);
        player.block += blk;
        addEvent(next, 'player', 'block', `护甲 +${blk}`);
        break;
      }
      case 'retrieve_zero_from_discard': {
        let pulled = 0;
        const remaining: CardInstance[] = [];
        for (const c of player.discardPile) {
          const r = resolveCard(c);
          if (
            pulled < eff.value &&
            player.hand.length < MAX_HAND_SIZE &&
            !r.unplayable &&
            r.cost === 0
          ) {
            if (eff.secondaryValue === 1 && !c.openSourced) {
              c.openSourced = true;
              player.openSourceCount += 1;
            }
            player.hand.push(c);
            pulled++;
          } else {
            remaining.push(c);
          }
        }
        player.discardPile = remaining;
        if (pulled > 0) addEvent(next, 'player', 'spark', `回收 0 费牌 ×${pulled}`);
        break;
      }
      case 'draw_zero_from_pile': {
        let pulled = 0;
        const remaining: CardInstance[] = [];
        for (const c of player.drawPile) {
          const r = resolveCard(c);
          if (
            pulled < eff.value &&
            player.hand.length < MAX_HAND_SIZE &&
            !r.unplayable &&
            r.cost === 0
          ) {
            player.hand.push(c);
            pulled++;
          } else {
            remaining.push(c);
          }
        }
        player.drawPile = remaining;
        if (pulled > 0) addEvent(next, 'player', 'buff', `检索 0 费牌 ×${pulled}`);
        break;
      }
      case 'discount_random_hand': {
        const pool = player.hand.filter((c) => {
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) > 0;
        });
        let left = eff.value;
        while (left > 0 && pool.length > 0) {
          const picked = pickOneDeterministic(pool, next.rngState);
          next.rngState = picked.state;
          const curCost = resolveCard(picked.item).cost;
          picked.item.tempCostOverride =
            eff.secondaryValue === 1 ? 0 : Math.max(0, curCost - 1);
          player.discountsThisTurn += 1;
          addEvent(
            next,
            'player',
            'spark',
            eff.secondaryValue === 1
              ? `0费 ${getCardDef(picked.item.defId).name}`
              : `减费 ${getCardDef(picked.item.defId).name}`
          );
          const idx = pool.findIndex((c) => c.uid === picked.item.uid);
          if (idx >= 0) pool.splice(idx, 1);
          left--;
        }
        break;
      }

      // ===== 开源 =====
      case 'open_source_hand': {
        openSourceHandMut(next, player, eff.value);
        break;
      }
      case 'open_source_all_hand': {
        let count = 0;
        for (const c of player.hand) {
          if (!c.openSourced && !resolveCard(c).unplayable) {
            c.openSourced = true;
            player.openSourceCount += 1;
            count++;
          }
        }
        if (count > 0) addEvent(next, 'player', 'spark', `全部手牌开源 (${count})！`);
        break;
      }
      case 'open_source_zero_cost': {
        let count = 0;
        for (const c of player.hand) {
          const r = resolveCard(c);
          if (!c.openSourced && !r.unplayable && getCardEffectiveCost(player, r) === 0) {
            c.openSourced = true;
            player.openSourceCount += 1;
            count++;
          }
        }
        if (count > 0) addEvent(next, 'player', 'buff', `0 费牌开源 ×${count}`);
        break;
      }
      case 'open_source_deck_all': {
        let count = 0;
        player.powers.allCardsOpenSourced = true;
        for (const pile of [player.hand, player.drawPile, player.discardPile]) {
          for (const c of pile) {
            if (getCardDef(c.defId).kind !== 'status') {
              if (!c.openSourced) {
                player.openSourceCount += 1;
                count++;
              }
              c.openSourced = true;
              c.permanentOpenSourced = true;
            }
          }
        }
        addEvent(next, 'player', 'spark', `全非干扰牌始终开源 (+${count})！`);
        break;
      }
      case 'open_source_status_all': {
        let count = 0;
        player.powers.allStatusCardsOpenSourced = true;
        for (const pile of [player.hand, player.drawPile, player.discardPile]) {
          for (const c of pile) {
            if (getCardDef(c.defId).kind === 'status') {
              if (!c.openSourced) {
                player.openSourceCount += 1;
                count++;
              }
              c.openSourced = true;
              c.permanentOpenSourced = true;
            }
          }
        }
        addEvent(next, 'player', 'spark', `全干扰牌始终开源 (+${count})！`);
        break;
      }
      case 'execute_enemy': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const allowBoss = eff.value >= 1;
        if (targetEnemy.tier === 'boss' && !allowBoss) {
          addEvent(next, targetEnemy.uid, 'system', 'BOSS 免疫即死');
          next.log.push(`【雷霆大思考】无法直接消灭 BOSS 级敌人「${targetEnemy.name}」。`);
          break;
        }
        const prevHp = targetEnemy.hp;
        targetEnemy.hp = 0;
        targetEnemy.alive = false;
        dmgDealt += prevHp;
        addEvent(next, targetEnemy.uid, 'spark', '雷霆消灭！');
        next.log.push(`【雷霆大思考】触发深思终结，直接消灭了「${targetEnemy.name}」！`);
        break;
      }
      case 'damage_if_self_open': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = card.openSourced ? eff.secondaryValue ?? eff.value : eff.value;
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_per_open_source': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + player.openSourceCount * (eff.secondaryValue ?? 4);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_per_discount_turn': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + player.discountsThisTurn * (eff.secondaryValue ?? 6);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'energy_per_open_hand': {
        const openInHand = player.hand.filter((c) => c.openSourced).length;
        const gain = openInHand * eff.value;
        if (gain > 0) {
          player.energy += gain;
          addEvent(next, 'player', 'spark', `众筹算力 +${gain}`);
        }
        break;
      }
      case 'draw_if_open_in_hand': {
        if (player.hand.some((c) => c.openSourced)) {
          drawCardsMut(next, player, eff.value);
        }
        break;
      }

      // ===== 繁忙联动 & 运转 =====
      case 'draw_bonus_if_busy_drawn': {
        const res = drawCardsMut(next, player, eff.value);
        if (res.busyCount > 0) {
          const eGain = res.busyCount * (eff.secondaryValue ?? 1);
          player.energy += eGain;
          addEvent(next, 'player', 'spark', `插队成功 +${eGain}算力`);
        }
        break;
      }
      case 'draw_bonus_if_zero_in_hand': {
        drawCardsMut(next, player, eff.value);
        const hasZero = player.hand.some((c) => {
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) === 0;
        });
        if (hasZero) {
          const eGain = eff.secondaryValue ?? 1;
          player.energy += eGain;
          addEvent(next, 'player', 'spark', `专家路由 +${eGain}算力`);
        }
        break;
      }
      case 'damage_bonus_if_busy_played': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const bonus = player.busyPlayedThisTurn > 0;
        const dmg = eff.value + (bonus ? eff.secondaryValue ?? 12 : 0);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        if (bonus && (eff.times ?? 0) > 0) {
          drawCardsMut(next, player, eff.times!);
          addEvent(next, 'player', 'spark', '拥堵套利爆发！');
        }
        break;
      }
      case 'prune_busy_hand': {
        const busyCards = player.hand.filter((c) => c.defId === 'ds_busy_token');
        if (busyCards.length > 0) {
          player.hand = player.hand.filter((c) => c.defId !== 'ds_busy_token');
          for (const bc of busyCards) {
            player.exhaustPile.push({ ...bc, tempCostOverride: undefined });
            dmgDealt += triggerArchiveEchoMut(next, player);
          }
          const totalDmg = busyCards.length * eff.value;
          const totalBlk = busyCards.length * (eff.secondaryValue ?? 6);
          player.block += totalBlk;
          addEvent(next, 'player', 'block', `剪枝护甲 +${totalBlk}`);
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, totalDmg).hpLoss;
          }
        } else {
          addEvent(next, 'player', 'system', '手牌无繁忙牌');
        }
        break;
      }
      case 'damage_per_busy_battle': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = eff.value + player.busyGeneratedCount * (eff.secondaryValue ?? 7);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        break;
      }
      case 'damage_all_kill_refund': {
        let anyKilled = false;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          const res = dealDamageToEnemyMut(next, e, eff.value);
          dmgDealt += res.hpLoss;
          if (res.killed) anyKilled = true;
        }
        if (anyKilled) {
          player.energy += eff.secondaryValue ?? 2;
          drawCardsMut(next, player, eff.times ?? 2);
          addEvent(next, 'player', 'spark', '刷榜斩杀回充！');
        }
        break;
      }
      case 'refund_if_self_open': {
        if (card.openSourced) {
          if (eff.value > 0) player.energy += eff.value;
          if ((eff.secondaryValue ?? 0) > 0) drawCardsMut(next, player, eff.secondaryValue!);
          addEvent(
            next,
            'player',
            'spark',
            `刷榜开源 +${eff.value}算力/+${eff.secondaryValue ?? 0}抽`
          );
        }
        break;
      }
      case 'replay_turn_cards_random': {
        const pool = player.playedCardRecordsThisTurn.filter(
          (rec) => rec.defId !== 'ds_long_cot_beam'
        );
        if (pool.length === 0) break;
        const shuffled = shuffleDeterministic(pool, next.rngState);
        next.rngState = shuffled.state;
        addEvent(next, 'player', 'spark', `万字长文重放 ×${shuffled.items.length}！`);
        for (const rec of shuffled.items) {
          const aliveNow = next.enemies.filter((e) => e.alive);
          if (aliveNow.length === 0) break;
          const repCard = resolveCard({
            uid: makeUid(next, 'rep'),
            defId: rec.defId,
            upgraded: rec.upgraded,
            openSourced: rec.openSourced,
          });
          let repTarget: EnemyState | undefined;
          if (repCard.target === 'enemy') {
            const pick = pickOneDeterministic(aliveNow, next.rngState);
            next.rngState = pick.state;
            repTarget = pick.item;
          }
          next.log.push(`【万字长文输出】随机重放「${repCard.name}」。`);
          const repRes = executeEffectsPassMut(
            next,
            player,
            repCard,
            repCard.effects,
            cardsPlayedBefore,
            repTarget
          );
          dmgDealt += repRes.dmgDealt;
        }
        break;
      }
      case 'block_if_target_attacking': {
        if (targetEnemy && getIntentPreviewDamage(targetEnemy) > 0) {
          player.block += eff.value;
          addEvent(next, 'player', 'block', `对齐护甲 +${eff.value}`);
        }
        break;
      }
      case 'purge_status_hand': {
        const statuses = player.hand.filter((c) => getCardDef(c.defId).kind === 'status');
        if (statuses.length > 0) {
          player.hand = player.hand.filter((c) => getCardDef(c.defId).kind !== 'status');
          for (const sc of statuses) {
            player.exhaustPile.push({ ...sc, tempCostOverride: undefined });
            dmgDealt += triggerArchiveEchoMut(next, player);
          }
          addEvent(next, 'player', 'buff', `清理 ${statuses.length} 张干扰`);
        }
        break;
      }
      case 'purge_busy_piles': {
        let removed = 0;
        const stripBusy = (pile: CardInstance[]) => {
          const kept: CardInstance[] = [];
          for (const c of pile) {
            if (c.defId === 'ds_busy_token') {
              removed++;
            } else {
              kept.push(c);
            }
          }
          return kept;
        };
        player.drawPile = stripBusy(player.drawPile);
        if (eff.secondaryValue === 1) {
          player.hand = stripBusy(player.hand);
          player.discardPile = stripBusy(player.discardPile);
        }
        if (removed > 0) {
          const gain = removed * eff.value;
          player.energy += gain;
          addEvent(next, 'player', 'spark', `Root 移除 ${removed} 繁忙 · +${gain}算力`);
          next.log.push(
            `【Root 最高权限】移除了 ${removed} 张「服务器繁忙」，获得 ${gain} 点算力。`
          );
        } else {
          addEvent(next, 'player', 'system', '未找到服务器繁忙');
        }
        break;
      }

      // ===== 创意防御 =====
      case 'gain_negate_hits': {
        player.negateHits += eff.value;
        addEvent(next, 'player', 'buff', `护栏 +${eff.value}`);
        break;
      }
      case 'double_negate_hits': {
        if (player.negateHits > 0) {
          player.negateHits *= 2;
          addEvent(next, 'player', 'spark', `护栏翻倍 ×${player.negateHits}`);
        }
        break;
      }
      case 'set_damage_cap_turn': {
        player.damageCapThisTurn =
          player.damageCapThisTurn === null
            ? eff.value
            : Math.min(player.damageCapThisTurn, eff.value);
        addEvent(next, 'player', 'buff', `限伤 ≤${player.damageCapThisTurn}`);
        break;
      }
      case 'gain_halve_damage_turns': {
        player.halveDamageTurns += eff.value;
        addEvent(next, 'player', 'buff', `伤害减半 ${player.halveDamageTurns}T`);
        break;
      }
      case 'gain_thorns_turn': {
        player.thornsThisTurn += eff.value;
        addEvent(next, 'player', 'buff', `反击 +${eff.value}`);
        break;
      }

      // ===== 爆发引擎开关 =====
      case 'set_ones_zero_turn': {
        player.zeroCostOnesThisTurn = true;
        addEvent(next, 'player', 'spark', '本回合 1 费牌全 0 费！');
        break;
      }
      case 'gain_draw_discount_turn': {
        player.drawCostReduceThisTurn += eff.value;
        addEvent(next, 'player', 'buff', `抽牌减费 -${eff.value}`);
        break;
      }
      case 'enable_hot_reload_turn': {
        player.hotReloadDrawThisTurn += eff.value;
        addEvent(next, 'player', 'spark', '热重载连抽就绪！');
        break;
      }
      case 'gain_next_card_double': {
        player.nextCardDouble += eff.value;
        if (eff.secondaryValue === 1) {
          player.nextCardFree = true;
          addEvent(next, 'player', 'spark', '下张牌 0 费且双发！');
        } else {
          addEvent(next, 'player', 'spark', `下 ${eff.value} 张牌双发！`);
        }
        break;
      }
      case 'gain_open_source_turn_dmg': {
        player.openSourceTurnDmg += eff.value;
        addEvent(next, 'player', 'spark', `开源奇点 +${eff.value}/开源`);
        break;
      }
      case 'retain_hand_this_turn': {
        player.retainHandThisTurn = true;
        addEvent(next, 'player', 'buff', '全手牌本回合常驻');
        break;
      }

      // ===== 能力牌持续被动 =====
      case 'power_think_end_dmg': {
        player.powers.thinkEndTurnAllDmg += eff.value;
        addEvent(next, 'player', 'buff', `后台集群 +${eff.value}`);
        break;
      }
      case 'power_think_emergent': {
        player.powers.thinkThresholdReduce += eff.value;
        player.powers.thinkTriggerBonusDmg += eff.secondaryValue ?? 0;
        player.powers.thinkTriggerBonusBlock += eff.extra ?? 0;
        addEvent(next, 'player', 'spark', 'R1-Zero 涌现激活！');
        break;
      }
      case 'power_zero_dmg': {
        player.powers.zeroCostDmg += eff.value;
        addEvent(next, 'player', 'buff', `零成本推理 +${eff.value}`);
        break;
      }
      case 'power_zero_block': {
        player.powers.zeroCostBlock += eff.value;
        addEvent(next, 'player', 'buff', `免费壁垒 +${eff.value}`);
        break;
      }
      case 'power_zero_draw': {
        player.powers.zeroCostDrawEvery2 += eff.value;
        addEvent(next, 'player', 'buff', '极速零费流就绪');
        break;
      }
      case 'power_open_block': {
        player.powers.openSourceBlock += eff.value;
        addEvent(next, 'player', 'buff', `开源护甲 +${eff.value}`);
        break;
      }
      case 'power_open_all_dmg': {
        player.powers.openSourceAllDmg += eff.value;
        player.powers.turnStartOpenSource += eff.secondaryValue ?? 1;
        addEvent(next, 'player', 'buff', `开源生态 +${eff.value}`);
        break;
      }
      case 'power_busy_draw': {
        player.powers.busyDrawBonus += eff.value;
        addEvent(next, 'player', 'buff', `自动重试 +${eff.value}`);
        break;
      }
      case 'power_busy_storm': {
        player.powers.busyStormBlock += eff.value;
        player.powers.busyStormDmg += eff.secondaryValue ?? 8;
        addEvent(next, 'player', 'buff', '高并发风暴就绪');
        break;
      }
      case 'power_busy_ping': {
        player.powers.busyPingTargets += eff.times ?? 1;
        player.powers.busyPingDmg = Math.max(player.powers.busyPingDmg, eff.value);
        addEvent(next, 'player', 'buff', `系统提示常驻 (${player.powers.busyPingTargets}目标)`);
        break;
      }
      case 'power_archive_echo': {
        player.powers.archiveEchoDmg += eff.value;
        player.powers.archiveEchoBlock += eff.secondaryValue ?? 3;
        addEvent(next, 'player', 'buff', `归档回响 +${eff.value}`);
        break;
      }
      case 'power_card_play_ping': {
        player.powers.cardPlayPingDmg += eff.value;
        addEvent(next, 'player', 'buff', `高频做市 +${eff.value}`);
        break;
      }
      case 'power_retain_block': {
        player.powers.retainBlockMax += eff.value;
        addEvent(next, 'player', 'buff', `护甲留存 ≤${player.powers.retainBlockMax}`);
        break;
      }
      case 'generate_card': {
        if (!eff.cardId) break;
        const genDef = getCardDef(eff.cardId);
        const autoOpen =
          (player.powers.allCardsOpenSourced && genDef.kind !== 'status') ||
          (player.powers.allStatusCardsOpenSourced && genDef.kind === 'status');
        for (let i = 0; i < eff.value; i++) {
          if (player.hand.length >= MAX_HAND_SIZE) break;
          player.hand.push({
            uid: makeUid(next, 'gen'),
            defId: eff.cardId,
            upgraded: false,
            openSourced: autoOpen || undefined,
            permanentOpenSourced: autoOpen || undefined,
          });
          if (autoOpen) player.openSourceCount += 1;
          if (autoOpen) player.openSourceCount += 1;
        }
        addEvent(next, 'player', 'buff', `生成 ${genDef.name} ×${eff.value}`);
        break;
      }
    }
  }

  return { dmgDealt, triggeredThink };
}

export function playCard(
  battle: BattleState,
  cardUid: string,
  targetEnemyUid?: string
): { battle: BattleState; damageDealt: number; played: boolean } {
  if (!canPlayCard(battle, cardUid)) {
    return { battle, damageDealt: 0, played: false };
  }

  const next = cloneBattle(battle);
  const player = next.players[0];
  const handIdx = player.hand.findIndex((c) => c.uid === cardUid);
  const inst = player.hand[handIdx];
  const card = resolveCard(inst);

  const livingEnemies = next.enemies.filter((e) => e.alive);
  const targetEnemy: EnemyState | undefined =
    (targetEnemyUid && livingEnemies.find((e) => e.uid === targetEnemyUid)) ||
    livingEnemies[0];

  if (card.target === 'enemy' && !targetEnemy) {
    return { battle, damageDealt: 0, played: false };
  }

  // Record how many cards were ALREADY played this turn BEFORE this card (exact 慢思考(X) threshold!)
  const cardsPlayedBefore = player.cardsPlayedThisTurn;

  // Pay effective cost
  const effCost = getCardEffectiveCost(player, card);
  const wasZeroViaOneRule = !player.nextCardFree && player.zeroCostOnesThisTurn && card.cost === 1;
  if (player.nextCardFree) {
    player.nextCardFree = false;
    player.discountsThisTurn += 1;
  } else {
    player.energy -= effCost;
    if (wasZeroViaOneRule) player.discountsThisTurn += 1;
  }

  player.hand.splice(handIdx, 1);
  player.cardsPlayedThisTurn += 1;

  // Track 0-cost card plays (includes natural 0-cost, 服务器繁忙, 微调补丁, and cards discounted to 0 via 开源/部署!)
  const playedAsZeroCost = effCost === 0;
  if (playedAsZeroCost) {
    player.zeroCostPlayedThisTurn += 1;
    player.zeroCostPlayedBattle += 1;
  }

  const shouldDouble = player.nextCardDouble > 0 && card.kind !== 'status';
  if (shouldDouble) {
    player.nextCardDouble -= 1;
  }

  let totalDamageDealt = 0;
  const willTriggerThink = card.effects.some(
    (e) =>
      e.thinkReq !== undefined &&
      cardsPlayedBefore >= Math.max(0, e.thinkReq - player.powers.thinkThresholdReduce)
  );
  if (willTriggerThink) {
    player.thinkTriggersTurn += 1;
    player.thinkTriggersBattle += 1;
  }

  let anyThinkTriggered = willTriggerThink;
  next.log.push(`打出「${card.name}」`);

  const passes = shouldDouble ? 2 : 1;
  if (shouldDouble) {
    addEvent(next, 'player', 'spark', `双发「${card.name}」！`);
  }
  for (let p = 0; p < passes; p++) {
    const res = executeEffectsPassMut(
      next,
      player,
      card,
      card.effects,
      cardsPlayedBefore,
      targetEnemy
    );
    totalDamageDealt += res.dmgDealt;
    if (res.triggeredThink) anyThinkTriggered = true;
  }

  // ===== 深思(X) 触发联动 =====
  if (anyThinkTriggered) {
    addEvent(next, 'player', 'spark', '深思触发！');

    if (player.powers.thinkTriggerBonusBlock > 0) {
      player.block += player.powers.thinkTriggerBonusBlock;
      addEvent(next, 'player', 'block', `涌现护甲 +${player.powers.thinkTriggerBonusBlock}`);
    }
    if (player.powers.thinkTriggerBonusDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.thinkTriggerBonusDmg);
    }
    if (player.relics.includes('think_crystal') && !player.firstThinkTriggerThisTurn) {
      player.firstThinkTriggerThisTurn = true;
      player.energy += 1;
      drawCardsMut(next, player, 1);
      addEvent(next, 'player', 'spark', '推演晶核 +1算力/+1抽');
    }
  }

  // ===== 0 费牌特色联动 =====
  if (playedAsZeroCost) {
    if (player.powers.zeroCostBlock > 0) {
      player.block += player.powers.zeroCostBlock;
      addEvent(next, 'player', 'block', `免费壁垒 +${player.powers.zeroCostBlock}`);
    }
    if (player.powers.zeroCostDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.zeroCostDmg);
    }
    if (player.powers.zeroCostDrawEvery2 > 0 && player.zeroCostPlayedThisTurn % 2 === 0) {
      drawCardsMut(next, player, player.powers.zeroCostDrawEvery2);
      addEvent(next, 'player', 'buff', `零费流 +${player.powers.zeroCostDrawEvery2}抽`);
    }
    if (player.relics.includes('zero_capacitor') && player.zeroCostPlayedThisTurn === 3) {
      player.block += 8;
      for (const e of next.enemies) {
        if (!e.alive) continue;
        totalDamageDealt += dealDamageToEnemyMut(next, e, 6).hpLoss;
      }
      addEvent(next, 'player', 'spark', '零费电容 +8护甲/全6伤');
    }
  }

  // ===== 「服务器繁忙」触发联动 =====
  if (card.defId === 'ds_busy_token') {
    player.busyPlayedThisTurn += 1;
    if (player.relics.includes('retry_router') && !player.firstBusyThisTurn) {
      player.firstBusyThisTurn = true;
      player.block += 4;
      drawCardsMut(next, player, 1);
      addEvent(next, 'player', 'buff', '重试网关 +4护甲/+1抽');
    }
    if (player.powers.busyStormBlock > 0) {
      player.block += player.powers.busyStormBlock;
      addEvent(next, 'player', 'block', `高并发 +${player.powers.busyStormBlock}`);
    }
    if (player.powers.busyStormDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.busyStormDmg);
    }
    if (player.powers.busyPingTargets > 0 && player.powers.busyPingDmg > 0) {
      const alive = next.enemies.filter((e) => e.alive);
      if (alive.length > 0) {
        const shuffled = shuffleDeterministic(alive, next.rngState);
        next.rngState = shuffled.state;
        const targets = shuffled.items.slice(0, Math.min(player.powers.busyPingTargets, shuffled.items.length));
        for (const t of targets) {
          totalDamageDealt += dealDamageToEnemyMut(next, t, player.powers.busyPingDmg).hpLoss;
        }
        addEvent(next, 'player', 'spark', `系统常驻 轰击×${targets.length}`);
      }
    }
  }

  // ===== 开源触发联动 =====
  if (card.openSourced) {
    const discountable = player.hand.filter((c) => {
      const r = resolveCard(c);
      return !r.unplayable && getCardEffectiveCost(player, r) > 0;
    });
    if (discountable.length > 0) {
      const picked = pickOneDeterministic(discountable, next.rngState);
      next.rngState = picked.state;
      const curCost = resolveCard(picked.item).cost;
      picked.item.tempCostOverride = Math.max(0, curCost - 1);
      player.discountsThisTurn += 1;
      addEvent(next, 'player', 'system', `开源减费 ${getCardDef(picked.item.defId).name}`);

      if (player.relics.includes('mit_scroll') && player.discountsThisTurn === 1) {
        for (const e of next.enemies) {
          if (!e.alive) continue;
          totalDamageDealt += dealDamageToEnemyMut(next, e, 5).hpLoss;
        }
        addEvent(next, 'player', 'spark', '开源卷轴 全5伤');
      }
    }
    if (player.powers.openSourceBlock > 0) {
      player.block += player.powers.openSourceBlock;
      addEvent(next, 'player', 'block', `社区回潮 +${player.powers.openSourceBlock}`);
    }
    if (player.powers.openSourceAllDmg > 0) {
      for (const e of next.enemies) {
        if (!e.alive) continue;
        totalDamageDealt += dealDamageToEnemyMut(next, e, player.powers.openSourceAllDmg).hpLoss;
      }
    }
    if (player.openSourceTurnDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.openSourceTurnDmg);
    }
  }

  // ===== 高频输出 & 热重载 & 分词羽笔 =====
  if (player.powers.cardPlayPingDmg > 0) {
    totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.cardPlayPingDmg);
  }
  if (player.hotReloadDrawThisTurn > 0 && player.cardsPlayedThisTurn >= 3) {
    drawCardsMut(next, player, player.hotReloadDrawThisTurn);
  }
  if (
    player.relics.includes('tokenizer_quill') &&
    !player.firstCardCost2ThisTurn &&
    card.cost >= 2
  ) {
    player.firstCardCost2ThisTurn = true;
    drawCardsMut(next, player, 1);
    next.log.push('插件【分词羽笔】生效：额外抽 1 张牌。');
  }

  // Record played card for 万字长文输出 random replay (excluding itself to prevent infinite loops)
  if (card.defId !== 'ds_long_cot_beam') {
    player.playedCardRecordsThisTurn.push({
      defId: card.defId,
      upgraded: card.upgraded,
      openSourced: card.openSourced,
    });
  }

  // Settle played card: single-use 开源 disappears after use UNLESS explicitly permanent for this battle (e.g. 开源宣言)
  const keepOpen = Boolean(
    inst.permanentOpenSourced ||
      (player.powers.allCardsOpenSourced && card.kind !== 'status')
  );
  const settledCard: CardInstance = {
    ...inst,
    tempCostOverride: undefined,
    openSourced: keepOpen,
    permanentOpenSourced: keepOpen ? true : undefined,
  };
  if (card.kind === 'power') {
    player.exhaustPile.push(settledCard);
  } else if (card.exhaust) {
    player.exhaustPile.push(settledCard);
    totalDamageDealt += triggerArchiveEchoMut(next, player);
  } else {
    player.discardPile.push(settledCard);
  }

  checkBattleStatusMut(next);
  return { battle: next, damageDealt: totalDamageDealt, played: true };
}

export function endPlayerTurn(battle: BattleState): BattleState {
  if (battle.status !== 'ongoing') return battle;
  const next = cloneBattle(battle);
  const player = next.players[0];

  // Power: 后台推理集群 — sustained AoE damage at end of turn per 慢思考 trigger!
  if (player.powers.thinkEndTurnAllDmg > 0 && player.thinkTriggersTurn > 0) {
    const dotDmg = player.thinkTriggersTurn * player.powers.thinkEndTurnAllDmg;
    for (const e of next.enemies) {
      if (!e.alive) continue;
      dealDamageToEnemyMut(next, e, dotDmg);
    }
    addEvent(next, 'player', 'spark', `后台集群 全-${dotDmg}！`);
    next.log.push(`【后台推理集群】持续输出：对所有敌人造成 ${dotDmg} 点伤害！`);
  }

  checkBattleStatusMut(next);
  if (next.status !== 'ongoing') return next;

  // Discard non-pinned hand cards
  const retained: CardInstance[] = [];
  for (const c of player.hand) {
    const resolved = resolveCard(c);
    if (player.retainHandThisTurn || resolved.retain) {
      retained.push({ ...c, tempCostOverride: undefined });
    } else {
      player.discardPile.push({ ...c, tempCostOverride: undefined });
    }
  }
  player.hand = retained;

  // ===== ENEMY PHASE =====
  for (const enemy of next.enemies) {
    if (!enemy.alive) continue;
    enemy.block = 0;

    const intent = enemy.currentIntent;
    const hitPlayer = (rawBase: number) => {
      dealDamageToPlayerMut(next, player, rawBase + enemy.overclock, enemy);
    };

    switch (intent.type) {
      case 'attack': {
        hitPlayer(intent.value);
        next.log.push(`${enemy.name} 施展「${intent.label}」。`);
        break;
      }
      case 'multi_attack': {
        const times = intent.times ?? 2;
        for (let i = 0; i < times; i++) {
          hitPlayer(intent.value);
          if (player.hp <= 0) break;
        }
        next.log.push(`${enemy.name} 施展「${intent.label}」（${times} 段）。`);
        break;
      }
      case 'defend': {
        enemy.block += intent.value;
        addEvent(next, enemy.uid, 'block', `护甲 +${intent.value}`);
        break;
      }
      case 'attack_defend': {
        hitPlayer(intent.value);
        if (intent.secondaryValue) {
          enemy.block += intent.secondaryValue;
          addEvent(next, enemy.uid, 'block', `护甲 +${intent.secondaryValue}`);
        }
        break;
      }
      case 'overclock': {
        enemy.overclock += intent.value;
        addEvent(next, enemy.uid, 'buff', `过载 +${intent.value}`);
        if (intent.secondaryValue) {
          enemy.block += intent.secondaryValue;
          addEvent(next, enemy.uid, 'block', `护甲 +${intent.secondaryValue}`);
        }
        break;
      }
      case 'throttle': {
        addBusyToDrawTopMut(next, player, intent.value);
        if (intent.secondaryValue) {
          hitPlayer(intent.secondaryValue);
        }
        break;
      }
      case 'inject_status': {
        hitPlayer(intent.value);
        const statusId = intent.statusCardId ?? 'hallucination_noise';
        const autoOpenStatus = player.powers.allStatusCardsOpenSourced;
        player.discardPile.push({
          uid: makeUid(next, 'st'),
          defId: statusId,
          upgraded: false,
          openSourced: autoOpenStatus || undefined,
          permanentOpenSourced: autoOpenStatus || undefined,
        });
        if (autoOpenStatus) player.openSourceCount += 1;
        addEvent(next, 'player', 'debuff', `塞入 ${getCardDef(statusId).name}`);
        break;
      }
    }

    const eDef = ENEMIES[enemy.defId] ?? ENEMIES.semantic_grimoire;
    enemy.intentIndex = (enemy.intentIndex + 1) % eDef.intents.length;
    enemy.currentIntent = { ...eDef.intents[enemy.intentIndex] };

    if (player.hp <= 0) break;
  }

  checkBattleStatusMut(next);
  if (next.status !== 'ongoing') return next;

  // ===== START OF NEXT PLAYER TURN =====
  next.turn += 1;
  player.block =
    player.powers.retainBlockMax > 0
      ? Math.min(player.block, player.powers.retainBlockMax)
      : 0;

  player.energy = player.maxEnergy;
  player.damageCapThisTurn = null;
  player.thornsThisTurn = 0;
  if (player.halveDamageTurns > 0) player.halveDamageTurns -= 1;

  player.cardsPlayedThisTurn = 0;
  player.thinkTriggersTurn = 0;
  player.zeroCostPlayedThisTurn = 0;
  player.discountsThisTurn = 0;
  player.busyPlayedThisTurn = 0;
  player.zeroCostOnesThisTurn = false;
  player.drawCostReduceThisTurn = 0;
  player.hotReloadDrawThisTurn = 0;
  player.nextCardDouble = 0;
  player.nextCardFree = false;
  player.openSourceTurnDmg = 0;
  player.retainHandThisTurn = false;
  player.playedCardRecordsThisTurn = [];
  player.firstCardCost2ThisTurn = false;
  player.firstBusyThisTurn = false;
  player.firstThinkTriggerThisTurn = false;

  drawCardsMut(next, player, DEFAULT_DRAW_COUNT);

  if (player.powers.turnStartOpenSource > 0) {
    openSourceHandMut(next, player, player.powers.turnStartOpenSource);
  }

  next.log.push(`—— 第 ${next.turn} 回合：算力恢复至 ${player.energy}/${player.maxEnergy} ——`);
  return next;
}

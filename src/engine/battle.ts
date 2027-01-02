import { getActDef, getEndlessLoopScaling } from './data/acts';
import { getEffectiveCardAffixes } from './data/affixes';
import { CARDS, getCardDef, getRewardPoolForCharacter, resolveCard, RICE_TOKEN_IDS } from './data/cards';
import { GLIMMER_TOKEN_IDS } from './data/gptCards';
import { getCharacterDef } from './data/characters';
import { getEnemyDef, resolveStageBackground } from './data/enemies';
import {
  evaluateHandAspects,
  getCardAspectMatch,
  isFuturesCardDef,
  isStarAspectCard,
  isStarAspectCardDef,
} from './gptMechanics';
import {
  ASSISTANT_ROLE_DEFS,
  BASE_ELIXIR_DEF_IDS,
  classifyEnemyIntentForDistill,
  getElixirDefIdByKind,
  getLongShelfBonus,
  getMatchingBanClauseForIntent,
  getMaxAssistantSlots,
  getShredPageValue,
  getTungstenBonus,
  isElixirDefId,
  SENIOR_ASSISTANT_ROLES,
} from './claudeMechanics';
import {
  BASE_REAGENT_DEF_IDS,
  getEffectiveChemPolarities,
  isCardEffectivelyInert,
  isReagentDefId,
  planGeminiIgnitionPairs,
  REAGENT_KIND_TO_DEF_ID,
  reorderHandForClockCalibration,
} from './geminiMechanics';
import { getRelicDef } from './data/relics';
import {
  clampStressLevel,
  getStressDmgBonus,
  getStressHpMult,
  getStressOpeningArmor,
  getStressPureAttackArmor,
} from './data/stress';
import {
  ALL_ELEMENTS,
  ELEMENT_META,
  getPairReaction,
  hasAnyElement,
  orderedActiveElements,
} from './elements';
import { nextRand, pickOneDeterministic, shuffleDeterministic } from './rng';
import type {
  ActNumber,
  AssistantRoleId,
  AssistantState,
  BanClauseType,
  BattleState,
  CardEffect,
  CardInstance,
  CardKind,
  CardRarity,
  CardTransferEvent,
  CombatEvent,
  CustomGptBaseId,
  CustomGptModuleId,
  CustomGptSpec,
  CustomGptTraitId,
  ElementType,
  ElementMap,
  ElixirKind,
  EnemyBanClause,
  EnemyExamMode,
  EnemyIntent,
  EnemyKpiTask,
  EnemyState,
  FutureAction,
  FutureContract,
  PlayableCharacterId,
  PlayerPowers,
  PlayerState,
  ReagentKind,
  RelicTriggerEvent,
  ResolvedCard,
  StressNodeAffixId,
} from './types';

function hasActiveRelic(player: PlayerState, relicId: string): boolean {
  return (
    player.relics.includes(relicId) &&
    !(player.exhaustedRelics ?? []).includes(relicId) &&
    !(player.mutedRelics ?? []).includes(relicId)
  );
}

function getCardRawBaseCost(defId: string, upgraded: boolean): number {
  const def = getCardDef(defId);
  return upgraded && def.upgrade?.cost !== undefined ? def.upgrade.cost : def.cost;
}

function mergeRelicPowersMut(player: PlayerState): void {
  for (const rid of player.relics) {
    if ((player.exhaustedRelics ?? []).includes(rid) || (player.mutedRelics ?? []).includes(rid)) {
      continue;
    }
    const rDef = getRelicDef(rid);
    if (!rDef.powers) continue;
    for (const [k, v] of Object.entries(rDef.powers)) {
      const key = k as keyof PlayerPowers;
      if (typeof v === 'number' && typeof player.powers[key] === 'number') {
        (player.powers as unknown as Record<string, number>)[key] += v;
      } else if (typeof v === 'boolean' && v) {
        (player.powers as unknown as Record<string, boolean>)[key] = true;
      }
    }
  }
}

function checkAtariMut(battle: BattleState, enemy: EnemyState): void {
  const player = battle.players[0];
  if (
    !enemy.alive ||
    enemy.atariTriggered ||
    enemy.hp >= enemy.maxHp * 0.5 ||
    !hasActiveRelic(player, 'cp_atari')
  ) {
    return;
  }
  enemy.atariTriggered = true;
  enemy.stunned = true;
  enemy.exposeBonus += 2;
  addRelicTrigger(battle, player, 'cp_atari');
  addEvent(battle, enemy.uid, 'debuff', '叫吃！眩晕+暴露(2)');
  battle.log.push(`【叫吃】${enemy.name} 生命低于 50%，陷入眩晕并获得暴露(2)！`);
}

function checkLossInversionMut(battle: BattleState, player: PlayerState): void {
  if (
    player.hp <= 0 ||
    player.counters.lossInversionTriggered ||
    !hasActiveRelic(player, 'cp_loss_inversion')
  ) {
    return;
  }
  if (player.hp <= Math.floor(player.maxHp * 0.7)) {
    player.counters.lossInversionTriggered = 1;
    for (const e of battle.enemies) {
      if (e.alive) applyElementToEnemyMut(battle, e, 'cryo', 2);
    }
    addRelicTrigger(battle, player, 'cp_loss_inversion');
    if (player.counters.inEnemyPhase) {
      player.counters.lossInversionZeroNextTurn = 1;
      addEvent(battle, 'player', 'spark', '损失反转！下回合手牌0费+全体冰冻(2)');
      battle.log.push('【损失函数反转】生命 ≤70%！下回合所有手牌变为 0 费，并对所有敌人施加冰冻(2)！');
    } else {
      player.allCardsZeroThisTurn = true;
      addEvent(battle, 'player', 'spark', '损失反转！手牌0费+全体冰冻(2)');
      battle.log.push('【损失函数反转】生命 ≤70%！本回合所有手牌变为 0 费，并对所有敌人施加冰冻(2)！');
    }
  }
}

function triggerErrorBackpropMut(battle: BattleState, player: PlayerState, hpLoss: number): void {
  if (hpLoss <= 0 || !hasActiveRelic(player, 'cp_error_backprop')) return;
  player.errorHpLossPool += hpLoss;
  while (player.errorHpLossPool >= 5 && player.errorBackpropTriggersThisTurn < 2) {
    player.errorHpLossPool -= 5;
    player.errorBackpropTriggersThisTurn += 1;
    addRelicTrigger(battle, player, 'cp_error_backprop');
    if (player.counters.inEnemyPhase) {
      player.counters.pendingErrorBackpropEnergy =
        (player.counters.pendingErrorBackpropEnergy ?? 0) + 1;
      player.pendingNextTurnDrawBonus = (player.pendingNextTurnDrawBonus ?? 0) + 1;
      addEvent(battle, 'player', 'spark', '误差回传 下回合+1算力/+1抽');
    } else {
      player.energy += 1;
      drawCardsMut(battle, player, 1);
      addEvent(battle, 'player', 'spark', '误差回传 +1算力/+1抽');
    }
  }
}

function applyRandomElementToEnemyMut(battle: BattleState, enemy: EnemyState): number {
  if (!enemy.alive) return 0;
  const pick = pickOneDeterministic(ALL_ELEMENTS, battle.rngState);
  battle.rngState = pick.state;
  return applyElementToEnemyMut(battle, enemy, pick.item, 1);
}

function cloneBattleWithoutSnapshots(battle: BattleState): BattleState {
  const c = cloneBattle(battle);
  c.koTakebackSnapshot = null;
  return c;
}

function getEffectivePlayerMaxHp(player: PlayerState): number {
  return Math.max(1, player.maxHp - (player.tempMaxHpLoss ?? 0));
}

/** Consumes 1 charge ("次") of an element; deletes the key when charges reach 0. */
function consumeElementChargeMut(
  unit: { elements?: ElementMap },
  element: ElementType
): void {
  if (!unit.elements) return;
  const cur = unit.elements[element] ?? 0;
  if (cur <= 0) return;
  if (cur <= 1) delete unit.elements[element];
  else unit.elements[element] = cur - 1;
}

/** 触电(X): next X armor gains -50%. Returns adjusted armor gain and consumes 1 charge. */
function reduceArmorGainByVoltMut(
  battle: BattleState,
  unit: { elements?: ElementMap },
  amount: number,
  eventTarget: string
): number {
  if (amount <= 0) return 0;
  if ((unit.elements?.volt ?? 0) <= 0) return amount;
  consumeElementChargeMut(unit, 'volt');
  addEvent(battle, eventTarget, 'debuff', '⚡触电 护甲-50%');
  return Math.floor(amount * 0.5);
}

function checkSandboxFuseMut(
  battle: BattleState,
  player: PlayerState,
  hpLoss: number
): void {
  if (hpLoss <= 10 || player.hp <= 0) return;
  if (!hasActiveRelic(player, 'sandbox_fuse')) return;
  player.relics = player.relics.filter((id) => id !== 'sandbox_fuse');
  if (!player.removedRelicsBattle) player.removedRelicsBattle = [];
  if (!player.removedRelicsBattle.includes('sandbox_fuse')) {
    player.removedRelicsBattle.push('sandbox_fuse');
  }
  const healAmt = Math.max(1, Math.round(player.maxHp * 0.5));
  const actual = Math.min(healAmt, player.maxHp - player.hp);
  player.hp = Math.min(player.maxHp, player.hp + healAmt);
  addRelicTrigger(battle, player, 'sandbox_fuse');
  addEvent(battle, 'player', 'heal', `断路熔断 +${actual}生命`);
  battle.log.push(`【防炸断路器】单次承受超过 10 点伤害，已永久移除并回复 ${actual} 点生命！`);
}

function checkFatalBackupBatteryMut(
  battle: BattleState,
  player: PlayerState
): void {
  if (player.hp > 0) return;
  if (!hasActiveRelic(player, 'backup_battery')) return;
  player.relics = player.relics.filter((id) => id !== 'backup_battery');
  if (!player.removedRelicsBattle) player.removedRelicsBattle = [];
  if (!player.removedRelicsBattle.includes('backup_battery')) {
    player.removedRelicsBattle.push('backup_battery');
  }
  player.hp = Math.max(1, Math.round(player.maxHp * 0.25));
  addRelicTrigger(battle, player, 'backup_battery');
  addEvent(battle, 'player', 'heal', `UPS 紧急恢复 ${player.hp}生命`);
  battle.log.push(`【UPS 备用电源】抵御致命伤害，已永久移除并将生命恢复至 ${player.hp}（25% 最大生命）！`);
}

function onStatusCardInjectedMut(
  battle: BattleState,
  player: PlayerState,
  count = 1
): void {
  if (count <= 0 || !hasActiveRelic(player, 'reflect_mirror')) return;
  for (let i = 0; i < count; i++) {
    const alive = battle.enemies.filter((e) => e.alive);
    if (alive.length === 0) break;
    dealDamageToRandomEnemyMut(battle, 3);
    addRelicTrigger(battle, player, 'reflect_mirror');
    addEvent(battle, 'player', 'spark', '对抗反射 -3');
  }
}

// =========================================================================
// =========================================================================
// Gemini 娘核心引擎助手：氧化 / 还原 / 惰性 / 引燃 / 试剂
// =========================================================================

function addGeminiReagentInHandMut(
  battle: BattleState,
  player: PlayerState,
  kind: ReagentKind | 'random_base' | 'nano_banana' | 'omni'
): CardInstance | null {
  if (player.hand.length >= getMaxHandSize(player)) return null;
  let defId: string;
  if (kind === 'random_base') {
    const pick = pickOneDeterministic([...BASE_REAGENT_DEF_IDS], battle.rngState);
    battle.rngState = pick.state;
    defId = pick.item;
  } else if (kind === 'nano_banana') {
    defId = 'gemini_nano_banana_figure';
  } else if (kind === 'omni') {
    defId = 'gemini_full_cycle_omni';
  } else {
    defId = REAGENT_KIND_TO_DEF_ID[kind];
  }
  const inst: CardInstance = {
    uid: makeUid(battle, 'gem'),
    defId,
    upgraded: false,
  };
  player.hand.push(inst);
  addCardTransfer(battle, 'player', 'hand', defId, 'normal');
  return inst;
}

function gainGeminiCatalystMut(battle: BattleState, player: PlayerState, amount: number): void {
  if (amount <= 0) return;
  const before = player.geminiCatalystStacks ?? 0;
  player.geminiCatalystStacks = Math.min(4, before + amount);
  const mult = player.geminiCatalystMult ?? 2;
  addEvent(battle, 'player', 'buff', `催化活性 ×${mult} (${player.geminiCatalystStacks})`);
}

function gainGeminiStabilizerMut(battle: BattleState, player: PlayerState, amount: number): void {
  if (amount <= 0) return;
  const before = player.geminiStabilizeStacks ?? 0;
  player.geminiStabilizeStacks = Math.min(4, before + amount);
  addEvent(battle, 'player', 'buff', `稳定护膜 (${player.geminiStabilizeStacks})`);
}

function triggerHoneyStrawMut(battle: BattleState, player: PlayerState): void {
  if (!hasActiveRelic(player, 'gemini_honey_straw')) return;
  if ((player.geminiStrawTriggersThisTurn ?? 0) >= 3) return;
  player.geminiStrawTriggersThisTurn = (player.geminiStrawTriggersThisTurn ?? 0) + 1;
  addPlayerBlockMut(battle, player, 3, '吸管 +3护甲');
  addRelicTrigger(battle, player, 'gemini_honey_straw');
}

function triggerAirplaneGogglesMut(battle: BattleState, player: PlayerState): void {
  if (!hasActiveRelic(player, 'gemini_airplane_goggles')) return;
  if (player.geminiGogglesUsedThisTurn) return;
  player.geminiGogglesUsedThisTurn = true;
  dealDamageToRandomEnemyMut(battle, 4);
  addRelicTrigger(battle, player, 'gemini_airplane_goggles');
}

function triggerInertImmuneMut(battle: BattleState, player: PlayerState): void {
  if (hasActiveRelic(player, 'gemini_willow_cryo_ring')) {
    const healed = player.geminiWillowHealedBattle ?? 0;
    if (healed < 8 && player.hp < player.maxHp) {
      const actual = Math.min(1, 8 - healed, player.maxHp - player.hp);
      if (actual > 0) {
        player.hp += actual;
        player.geminiWillowHealedBattle = healed + actual;
        addEvent(battle, 'player', 'heal', `超导环 +${actual}HP`);
      }
    }
    const blkSoFar = player.geminiWillowBlockThisTurn ?? 0;
    if (blkSoFar < 12) {
      const b = Math.min(3, 12 - blkSoFar);
      player.geminiWillowBlockThisTurn = blkSoFar + b;
      addPlayerBlockMut(battle, player, b, `超导环 +${b}护甲`);
    }
    addRelicTrigger(battle, player, 'gemini_willow_cryo_ring');
  }
  if (
    player.powers.geminiInertShieldBlock > 0 &&
    (player.geminiInertShieldTriggersThisTurn ?? 0) < 4
  ) {
    player.geminiInertShieldTriggersThisTurn =
      (player.geminiInertShieldTriggersThisTurn ?? 0) + 1;
    addPlayerBlockMut(battle, player, player.powers.geminiInertShieldBlock, '惰性护层');
  }
}

function triggerGeminiObserveMut(
  battle: BattleState,
  player: PlayerState,
  sandwichUids: Set<string>,
  countForDividend = true
): number {
  let dmgDealt = 0;
  let dividendTriggered = 0;
  const handSnapshot = [...player.hand];
  for (const inst of handSnapshot) {
    if (!isCardEffectivelyInert(inst, player)) continue;
    const def = getCardDef(inst.defId);
    const obs = def.geminiObserve;
    if (obs) {
      switch (obs.kind) {
        case 'block': {
          const val = inst.upgraded && def.id === 'gemini_neon_cat_ears' ? 5 : obs.value;
          addPlayerBlockMut(battle, player, val, `${def.name} 旁观+${val}甲`);
          break;
        }
        case 'cost_minus1': {
          const cur = getCardEffectiveCost(player, resolveCard(inst));
          if (cur > 0) {
            inst.tempCostOverride = Math.max(0, cur - obs.value);
            player.discountsThisTurn += 1;
            addEvent(battle, 'player', 'spark', `${def.name} 旁观费-1`);
          }
          break;
        }
        case 'draw_once': {
          if (!inst.geminiObserveDrawnTurn) {
            inst.geminiObserveDrawnTurn = true;
            drawCardsMut(battle, player, obs.value);
            addEvent(battle, 'player', 'spark', `${def.name} 旁观抽1`);
          }
          break;
        }
        case 'next_atk_sandwich_boost': {
          const isSandwiched = sandwichUids.has(inst.uid);
          const bonus = inst.upgraded
            ? (isSandwiched ? 12 : 7)
            : (isSandwiched ? (obs.secondaryValue ?? 9) : obs.value);
          player.geminiNextAttackBonusThisTurn =
            (player.geminiNextAttackBonusThisTurn ?? 0) + bonus;
          addEvent(battle, 'player', 'buff', `旁观增伤 +${bonus}`);
          break;
        }
        case 'random_dmg': {
          const d = inst.upgraded && def.id === 'gemini_neon_laser' ? 9 : obs.value;
          dmgDealt += dealDamageToRandomEnemyMut(battle, d);
          break;
        }
        case 'perm_block': {
          const step = inst.upgraded && def.id === 'gemini_big_sleep_theory' ? 5 : obs.value;
          const cap = inst.upgraded && def.id === 'gemini_big_sleep_theory' ? 25 : (obs.cap ?? 20);
          const cur = inst.geminiBonusBlock ?? 0;
          if (cur < cap) {
            inst.geminiBonusBlock = Math.min(cap, cur + step);
            addEvent(battle, 'player', 'buff', `大睡眠 +${step}甲`);
          }
          break;
        }
        case 'perm_hit': {
          const cap = obs.cap ?? 4;
          const cur = inst.geminiBonusHits ?? 0;
          if (cur < cap) {
            inst.geminiBonusHits = Math.min(cap, cur + obs.value);
            addEvent(battle, 'player', 'buff', `大合唱 +1段(${1 + inst.geminiBonusHits})`);
          }
          break;
        }
      }
    }
    if (
      countForDividend &&
      player.powers.geminiInertSpectatorDmg > 0 &&
      dividendTriggered < 4
    ) {
      dividendTriggered += 1;
      dmgDealt += dealDamageToRandomEnemyMut(battle, player.powers.geminiInertSpectatorDmg);
    }
  }
  return dmgDealt;
}

function recordGeminiArchivedHandCardsMut(
  battle: BattleState,
  player: PlayerState,
  count: number
): number {
  let dmgDealt = 0;
  if (count <= 0) return 0;
  if (hasActiveRelic(player, 'gemini_dont_be_evil_plaque')) {
    let total = (player.geminiNoEvilArchivedBattle ?? 0) + count;
    let triggers = player.geminiNoEvilTriggersBattle ?? 0;
    while (total >= 4 && triggers < 3) {
      total -= 4;
      triggers += 1;
      player.energy += 1;
      for (const e of battle.enemies) {
        if (e.alive) dmgDealt += dealDamageToEnemyMut(battle, e, 10).hpLoss;
      }
      addRelicTrigger(battle, player, 'gemini_dont_be_evil_plaque');
      addEvent(battle, 'player', 'spark', '不作恶 +1算力/全10伤');
    }
    player.geminiNoEvilArchivedBattle = total;
    player.geminiNoEvilTriggersBattle = triggers;
  }
  return dmgDealt;
}

function recordGeminiWasteHeatMut(
  battle: BattleState,
  player: PlayerState,
  count: number
): number {
  if (!player.powers.geminiWasteHeatRecovery || count <= 0) return 0;
  let dmgDealt = 0;
  for (let i = 0; i < count; i++) {
    for (const e of battle.enemies) {
      if (e.alive) dmgDealt += dealDamageToEnemyMut(battle, e, 4).hpLoss;
    }
    if ((player.geminiWasteHeatOverheatThisTurn ?? 0) < 3) {
      const alive = battle.enemies.filter((e) => e.alive);
      if (alive.length > 0) {
        const pick = pickOneDeterministic(alive, battle.rngState);
        battle.rngState = pick.state;
        applyElementToEnemyMut(battle, pick.item, 'thermal', 1);
        player.geminiWasteHeatOverheatThisTurn =
          (player.geminiWasteHeatOverheatThisTurn ?? 0) + 1;
      }
    }
  }
  return dmgDealt;
}

function executeGeminiIgniteMut(
  next: BattleState,
  player: PlayerState,
  targetEnemy: EnemyState | undefined,
  eff: CardEffect,
  _sourceCardName: string
): number {
  const plan = planGeminiIgnitionPairs(player.hand, player, eff.igniteMaxPairs);
  if (plan.pairs.length === 0) {
    addEvent(next, 'player', 'system', '缺少氧化/还原配对');
    return 0;
  }

  let dmgDealt = 0;
  const H = plan.totalHandCount;
  const costKind = eff.igniteCostKind ?? 'none';
  const hasHandLevelCost = costKind !== 'none' && costKind !== 'archive_pairs_only';
  const pairedUidSet = new Set(plan.pairedUids);
  const sandwichUidSet = new Set(plan.sandwichIndices.map((i) => player.hand[i].uid));

  // Precompute targeted non-paired indices for archive_left2 / discard_right1
  const nonPairedIndices: number[] = [];
  for (let i = 0; i < player.hand.length; i++) {
    if (!pairedUidSet.has(player.hand[i].uid)) nonPairedIndices.push(i);
  }
  const left2UidSet = new Set(nonPairedIndices.slice(0, 2).map((i) => player.hand[i].uid));
  const right1UidSet = new Set<string>();
  for (const p of plan.pairs) {
    const rIdx = Math.max(p.oxIdx, p.redIdx) + 1;
    if (rIdx < player.hand.length && !pairedUidSet.has(player.hand[rIdx].uid)) {
      right1UidSet.add(player.hand[rIdx].uid);
    }
  }

  // Count W (affected wave count incl. inert) & affected base cost sum for telescope
  const waveUidSet =
    costKind === 'sandwich_discard' || costKind === 'sandwich_archive'
      ? sandwichUidSet
      : costKind === 'archive_left2'
        ? left2UidSet
        : costKind === 'discard_right1'
          ? right1UidSet
          : new Set<string>();
  const W = waveUidSet.size;
  let right1WasInert = false;
  for (const uid of right1UidSet) {
    const ci = player.hand.find((c) => c.uid === uid);
    if (ci && isCardEffectivelyInert(ci, player)) right1WasInert = true;
  }
  let left2CostSum = 0;
  for (const uid of left2UidSet) {
    const ci = player.hand.find((c) => c.uid === uid);
    if (ci) left2CostSum += Math.max(0, getCardDef(ci.defId).cost);
  }

  // Collect paired substrate metadata BEFORE removing them from hand
  const pairedSnapshots: Array<{ inst: CardInstance; idx: number; isLeftmost: boolean }> =
    plan.pairedIndices.map((idx) => ({
      inst: player.hand[idx],
      idx,
      isLeftmost: idx === 0,
    }));

  // Step 2: Cost step
  const usedStabilizer = (player.geminiStabilizeStacks ?? 0) > 0;
  const discardedNonInertForGnome: CardInstance[] = [];
  let archivedHandCount = 0;
  let wastedCardCount = 0;
  let quantumAffectedCount = 0;
  let inertCountImmunized = 0;

  // Count how many cards *would* suffer a hand-level cost (for Quantum Correction Film)
  if (hasHandLevelCost) {
    if (
      costKind === 'sandwich_discard' ||
      costKind === 'sandwich_archive' ||
      costKind === 'archive_left2' ||
      costKind === 'discard_right1'
    ) {
      quantumAffectedCount = waveUidSet.size;
    } else if (costKind === 'discard_all' || costKind === 'archive_all' || costKind === 'shuffle_all') {
      quantumAffectedCount = H;
    } else {
      quantumAffectedCount = nonPairedIndices.length;
    }
  }

  if (usedStabilizer) {
    player.geminiStabilizeStacks = (player.geminiStabilizeStacks ?? 1) - 1;
    addEvent(next, 'player', 'buff', '稳定护膜：免疫代价');
  } else {
    const archivePairs =
      costKind === 'archive_all' ||
      costKind === 'archive_pairs_only' ||
      costKind === 'archive_pairs_and_surcharge';
    const domainActive = Boolean(player.powers.geminiAbsoluteInertDomain);

    const nextHand: CardInstance[] = [];
    const refluxAddedThisIgnite: string[] = [];

    for (let i = 0; i < player.hand.length; i++) {
      const c = player.hand[i];
      const def = getCardDef(c.defId);
      const isPaired = pairedUidSet.has(c.uid);
      const isInert = isCardEffectivelyInert(c, player);
      const isOmni = def.reagentKind === 'omni';
      const isBananaMorph = isPaired && def.geminiOnReact?.kind === 'nano_banana_morph';

      if (isPaired) {
        if (isOmni) {
          // Full-Cycle Omni is never consumed when pairing!
          nextHand.push(c);
          continue;
        }
        if (isBananaMorph) {
          // Nano Banana 3D Sculpt archives itself and spawns figurines in Step 3
          next.players[0].exhaustPile.push({ ...c, tempCostOverride: undefined });
          dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
          archivedHandCount += 1;
          wastedCardCount += 1;
          continue;
        }
        if (archivePairs) {
          player.exhaustPile.push({ ...c, tempCostOverride: undefined });
          dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
          archivedHandCount += 1;
          wastedCardCount += 1;
        } else {
          player.discardPile.push({ ...c, tempCostOverride: undefined });
          player.cardsDiscardedThisTurn += 1;
          wastedCardCount += 1;
          if (!isInert) discardedNonInertForGnome.push(c);
          if (
            player.powers.geminiPerpetualReflux &&
            !resolveCard(c).exhaust &&
            refluxAddedThisIgnite.length < 2
          ) {
            refluxAddedThisIgnite.push(c.uid);
          }
        }
        continue;
      }

      // Non-paired card: check whether this card is targeted by a hand-level cost
      const targetedByCost =
        costKind === 'discard_all' ||
        costKind === 'archive_all' ||
        costKind === 'discard_rest' ||
        costKind === 'archive_rest' ||
        costKind === 'surcharge_all' ||
        costKind === 'brittle_all' ||
        costKind === 'shuffle_all' ||
        costKind === 'archive_pairs_and_surcharge' ||
        ((costKind === 'sandwich_discard' || costKind === 'sandwich_archive') &&
          sandwichUidSet.has(c.uid)) ||
        (costKind === 'archive_left2' && left2UidSet.has(c.uid)) ||
        (costKind === 'discard_right1' && right1UidSet.has(c.uid));

      if (!targetedByCost) {
        nextHand.push(c);
        continue;
      }

      if (isInert) {
        inertCountImmunized += 1;
        triggerInertImmuneMut(next, player);
        nextHand.push(c);
        continue;
      }

      if (domainActive) {
        nextHand.push(c);
        continue;
      }

      // Apply the specific hand-level cost to non-inert targeted card
      if (costKind === 'discard_all' || costKind === 'discard_rest' || costKind === 'sandwich_discard' || costKind === 'discard_right1') {
        player.discardPile.push({ ...c, tempCostOverride: undefined });
        player.cardsDiscardedThisTurn += 1;
        wastedCardCount += 1;
        discardedNonInertForGnome.push(c);
      } else if (costKind === 'archive_all' || costKind === 'archive_rest' || costKind === 'sandwich_archive' || costKind === 'archive_left2') {
        player.exhaustPile.push({ ...c, tempCostOverride: undefined });
        dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
        archivedHandCount += 1;
        wastedCardCount += 1;
      } else if (costKind === 'surcharge_all' || costKind === 'archive_pairs_and_surcharge') {
        c.geminiSurcharge = Math.min(2, (c.geminiSurcharge ?? 0) + 1);
        nextHand.push(c);
      } else if (costKind === 'brittle_all') {
        c.geminiBrittleThisTurn = true;
        nextHand.push(c);
      } else if (costKind === 'shuffle_all') {
        player.drawPile.push({ ...c, tempCostOverride: undefined });
      }
    }

    if (costKind === 'shuffle_all' && player.drawPile.length > 1) {
      const sh = shuffleDeterministic(player.drawPile, next.rngState);
      player.drawPile = sh.items;
      next.rngState = sh.state;
    }

    player.hand = nextHand;
    if (refluxAddedThisIgnite.length > 0) {
      const existing = player.geminiRefluxPendingUids ?? [];
      if (existing.length < 2) {
        player.geminiRefluxPendingUids = [...existing, ...refluxAddedThisIgnite].slice(0, 2);
      }
    }

    // Relics / powers triggered by hand-level reaction costs
    dmgDealt += recordGeminiArchivedHandCardsMut(next, player, archivedHandCount);
    dmgDealt += recordGeminiWasteHeatMut(next, player, wastedCardCount);
  }

  if (plan.hasReagentInPairs) {
    triggerHoneyStrawMut(next, player);
  }

  // Step 3: Substrate onReact side effects (left-to-right)
  for (const snap of pairedSnapshots) {
    const def = getCardDef(snap.inst.defId);
    const onReact = def.geminiOnReact;
    if (!onReact) continue;
    const up = snap.inst.upgraded;
    switch (onReact.kind) {
      case 'dmg_random_left_boost': {
        const d = snap.isLeftmost
          ? (up ? 10 : (onReact.secondaryValue ?? 7))
          : (up ? 6 : onReact.value);
        dmgDealt += dealDamageToRandomEnemyMut(next, d);
        break;
      }
      case 'freeze_all_left_expose': {
        for (const e of next.enemies) {
          if (!e.alive) continue;
          applyElementToEnemyMut(next, e, 'cryo', onReact.value);
          if (snap.isLeftmost) {
            e.exposeBonus += onReact.secondaryValue ?? 1;
          }
        }
        break;
      }
      case 'block': {
        const b = up
          ? (def.id === 'gemini_daily_pebble' ? 7 : def.id === 'gemini_retro_panic' ? 11 : onReact.value)
          : onReact.value;
        addPlayerBlockMut(next, player, b, `${def.name} 副效+${b}甲`);
        break;
      }
      case 'energy_capped': {
        if ((player.geminiMungBeanEnergyThisTurn ?? 0) < 2) {
          player.geminiMungBeanEnergyThisTurn =
            (player.geminiMungBeanEnergyThisTurn ?? 0) + onReact.value;
          player.energy += onReact.value;
          addEvent(next, 'player', 'spark', `绿豆 +${onReact.value}算力`);
        }
        break;
      }
      case 'aoe_expose': {
        const d = up ? 7 : onReact.value;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, d).hpLoss;
          e.exposeBonus += onReact.secondaryValue ?? 1;
        }
        break;
      }
      case 'attention_all': {
        const stacks = up ? 3 : onReact.value;
        for (const e of next.enemies) {
          if (e.alive) e.attentionStacks += stacks;
        }
        break;
      }
      case 'nano_banana_morph': {
        const count = up ? 3 : onReact.value;
        for (let i = 0; i < count; i++) {
          addGeminiReagentInHandMut(next, player, 'nano_banana');
        }
        addEvent(next, 'player', 'spark', `纳米香蕉手办 +${count}`);
        break;
      }
    }
  }

  // Step 4: Payoff multiplier (Catalyst ×2/×3 + additive Twin Resonance)
  let payMult = 1;
  if ((player.geminiCatalystStacks ?? 0) > 0) {
    if (player.powers.geminiCatalystConservation && !player.geminiCatalystConservedThisTurn) {
      player.geminiCatalystConservedThisTurn = true;
      addEvent(next, 'player', 'spark', '催化不灭：保留 1 层');
    } else {
      player.geminiCatalystStacks = (player.geminiCatalystStacks ?? 1) - 1;
    }
    payMult = player.geminiCatalystMult ?? 2;
  }
  if (player.powers.geminiTwinResonance && !player.geminiTwinResonanceUsedThisTurn) {
    player.geminiTwinResonanceUsedThisTurn = true;
    payMult += 1;
    addEvent(next, 'player', 'spark', `双子共振 ×${payMult}`);
  }

  const pairCount = plan.pairs.length;
  const dealAoe = (dmg: number, ignoreBlock = false) => {
    for (const e of next.enemies) {
      if (e.alive) {
        dmgDealt += dealDamageToEnemyMut(next, e, dmg, ignoreBlock ? { ignoreBlock: true } : undefined).hpLoss;
      }
    }
  };

  switch (eff.igniteMode) {
    case 'twin_spark': {
      dealAoe(H * eff.value * payMult);
      break;
    }
    case 'sandwich_blast': {
      const hitTarget = targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
      if (hitTarget && W > 0) {
        dmgDealt += dealDamageToEnemyMut(next, hitTarget, W * eff.value * payMult).hpLoss;
      }
      break;
    }
    case 'peroxide_bolt': {
      const hitTarget = targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
      if (hitTarget) {
        const raw = (eff.value + H * (eff.secondaryValue ?? 3)) * payMult;
        dmgDealt += dealDamageToEnemyMut(next, hitTarget, raw).hpLoss;
      }
      break;
    }
    case 'shake_tube': {
      addPlayerBlockMut(next, player, H * eff.value * payMult, '试管护甲');
      break;
    }
    case 'rapid_redraw': {
      const drawCount = Math.min(eff.value, H) * payMult;
      drawCardsMut(next, player, drawCount);
      break;
    }
    case 'precise_balance': {
      if (right1WasInert) {
        addPlayerBlockMut(next, player, eff.value * payMult, '右邻惰性加甲');
      }
      break;
    }
    case 'wine_spill': {
      const perPair = eff.value + H * (eff.secondaryValue ?? 2);
      dealAoe(perPair * pairCount * payMult);
      break;
    }
    case 'sandwich_detonate': {
      const raw = (pairCount * eff.value + W * (eff.secondaryValue ?? 7)) * payMult;
      dealAoe(raw);
      break;
    }
    case 'graveyard_purge': {
      const cap = (eff.secondaryValue ?? 24) * payMult;
      addPlayerBlockMut(next, player, Math.min(cap, H * eff.value * payMult), '墓地清洗');
      break;
    }
    case 'emotional_collapse': {
      const totalDmg = H * eff.value * payMult;
      for (let i = 0; i < H; i++) {
        dmgDealt += dealDamageToRandomEnemyMut(next, eff.value * payMult);
      }
      const healCap = eff.secondaryValue ?? 8;
      const healedSoFar = player.geminiEmotionalHealedBattle ?? 0;
      if (healedSoFar < healCap && player.hp < player.maxHp) {
        const want = Math.min(H, healCap - healedSoFar, player.maxHp - player.hp);
        if (want > 0) {
          player.hp += want;
          player.geminiEmotionalHealedBattle = healedSoFar + want;
          addEvent(next, 'player', 'heal', `自责 +${want}HP`);
        }
      }
      void totalDmg;
      break;
    }
    case 'keynote_ai': {
      player.energy += pairCount * eff.value;
      drawCardsMut(next, player, pairCount * (eff.secondaryValue ?? 2) * payMult);
      break;
    }
    case 'context_crack': {
      drawCardsMut(next, player, H * 2 * payMult);
      dealAoe(H * eff.value * payMult);
      break;
    }
    case 'telescope_slip': {
      const hitTarget = targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
      if (hitTarget) {
        const stripped = hitTarget.block;
        hitTarget.block = 0;
        const cap = eff.secondaryValue ?? 50;
        const dmg = Math.min(cap, left2CostSum * eff.value + stripped) * payMult;
        dmgDealt += dealDamageToEnemyMut(next, hitTarget, dmg, { ignoreBlock: true }).hpLoss;
      }
      break;
    }
    case 'eight_legacy': {
      const pullCount = Math.min(eff.value, H);
      for (let i = 0; i < pullCount; i++) {
        if (player.hand.length >= getMaxHandSize(player)) break;
        if (player.drawPile.length === 0) {
          if (player.discardPile.length === 0) break;
          const sh = shuffleDeterministic(player.discardPile, next.rngState);
          player.drawPile = sh.items;
          player.discardPile = [];
          next.rngState = sh.state;
        }
        const top = player.drawPile.shift();
        if (!top) break;
        top.tempCostOverride = 0;
        top.drawnMidTurn = true;
        player.hand.push(top);
        addCardTransfer(next, 'draw', 'hand', top.defId, 'normal', top.upgraded);
      }
      break;
    }
    case 'speed_edit': {
      player.energy += eff.value;
      drawCardsMut(next, player, (eff.secondaryValue ?? 1) * payMult);
      break;
    }
    case 'periodic_finale': {
      const table = [8, 16, 24, 32];
      let pairSum = 0;
      for (let k = 0; k < Math.min(4, pairCount); k++) pairSum += table[k];
      const inertBonus = inertCountImmunized * 8;
      const cap = eff.secondaryValue ?? 90;
      dealAoe(Math.min(cap, pairSum + inertBonus) * payMult, true);
      break;
    }
    case 'twin_supernova': {
      dealAoe(pairCount * eff.value * payMult);
      if (pairCount >= 2) {
        const stunnedSet = new Set(player.geminiSupernovaStunnedEnemyUids ?? []);
        for (const e of next.enemies) {
          if (e.alive && !stunnedSet.has(e.uid)) {
            e.stunned = true;
            stunnedSet.add(e.uid);
            addEvent(next, e.uid, 'debuff', '超新星眩晕！');
          }
        }
        player.geminiSupernovaStunnedEnemyUids = Array.from(stunnedSet);
      }
      break;
    }
    case 'infinite_stomach': {
      player.powers.geminiInfiniteContextNoDiscard = true;
      drawCardsMut(next, player, eff.value * payMult);
      addEvent(next, 'player', 'spark', '无限大胃袋：永不弃牌');
      break;
    }
  }

  // Quantum Correction Film (量子纠错护膜)
  if (player.geminiQuantumSuppressThisTurn) {
    player.geminiQuantumSuppressThisTurn = false;
    const red = Math.min(18, quantumAffectedCount * 3);
    const blk = Math.min(24, quantumAffectedCount * 4);
    for (const e of next.enemies) {
      if (e.alive) {
        e.attackDamageReductionThisTurn = (e.attackDamageReductionThisTurn ?? 0) + red;
      }
    }
    if (blk > 0) addPlayerBlockMut(next, player, blk, `量子纠错 +${blk}甲`);
    if (red > 0) addEvent(next, 'player', 'debuff', `全敌攻 -${red}`);
  }

  // Step 5: Generate Reagent
  let spawnedCatalyst = false;
  if (eff.reagentKind) {
    addGeminiReagentInHandMut(next, player, eff.reagentKind);
    if (eff.reagentKind === 'catalyst') spawnedCatalyst = true;
  }
  if (eff.reagentKind2) {
    addGeminiReagentInHandMut(next, player, eff.reagentKind2);
    if (eff.reagentKind2 === 'catalyst') spawnedCatalyst = true;
  }
  if (spawnedCatalyst && hasActiveRelic(player, 'gemini_nobel_enzyme_badge')) {
    addGeminiReagentInHandMut(next, player, 'random_base');
    addRelicTrigger(next, player, 'gemini_nobel_enzyme_badge');
  }
  if (
    hasActiveRelic(player, 'gemini_twin_autoclave') &&
    (player.geminiAutoclaveTriggersThisTurn ?? 0) < 2
  ) {
    player.geminiAutoclaveTriggersThisTurn =
      (player.geminiAutoclaveTriggersThisTurn ?? 0) + 1;
    addGeminiReagentInHandMut(next, player, 'random_base');
    addRelicTrigger(battleSafe(next), player, 'gemini_twin_autoclave');
  }

  // Step 6: Counters, post-ignite hooks & Inert Observe
  player.geminiIgniteCountBattle = (player.geminiIgniteCountBattle ?? 0) + 1;
  player.geminiIgniteCountThisTurn = (player.geminiIgniteCountThisTurn ?? 0) + 1;

  if (hasActiveRelic(player, 'gemini_twin_reactor_core') && !player.geminiFirstIgniteRelicUsedThisTurn) {
    player.geminiFirstIgniteRelicUsedThisTurn = true;
    drawCardsMut(next, player, 1);
    addPlayerBlockMut(next, player, 6, '反应釜 +6护甲');
    addRelicTrigger(next, player, 'gemini_twin_reactor_core');
  } else if (hasActiveRelic(player, 'gemini_heterochromia_prism') && !player.geminiFirstIgniteRelicUsedBattle) {
    player.geminiFirstIgniteRelicUsedBattle = true;
    drawCardsMut(next, player, 1);
    addPlayerBlockMut(next, player, 4, '棱镜 +4护甲');
    addRelicTrigger(next, player, 'gemini_heterochromia_prism');
  }

  triggerAirplaneGogglesMut(next, player);

  if (hasActiveRelic(player, 'gemini_nano_banana_charm')) {
    const cnt = player.geminiIgniteCountBattle;
    const spawned = player.geminiBananaRelicCountBattle ?? 0;
    if (cnt % 2 === 0 && spawned < 3) {
      player.geminiBananaRelicCountBattle = spawned + 1;
      addGeminiReagentInHandMut(next, player, 'nano_banana');
      addRelicTrigger(next, player, 'gemini_nano_banana_charm');
    }
  }

  if (player.powers.geminiExothermicBase > 0) {
    const exo =
      player.powers.geminiExothermicBase +
      Math.max(0, pairCount - 1) * player.powers.geminiExothermicExtra;
    dealAoe(exo);
  }
  if (player.powers.geminiTpuCatalysis && pairCount >= 2 && !player.geminiTpuTriggeredThisTurn) {
    player.geminiTpuTriggeredThisTurn = true;
    gainGeminiCatalystMut(next, player, 1);
    drawCardsMut(next, player, 1);
  }
  if (
    player.powers.geminiPeroxideCatMode &&
    plan.hasOxAttackInPairs &&
    (player.geminiPeroxideOverclockThisTurn ?? 0) < 6
  ) {
    const gain = Math.min(3, 6 - (player.geminiPeroxideOverclockThisTurn ?? 0));
    player.overclock = (player.overclock ?? 0) + gain;
    player.geminiPeroxideOverclockThisTurn =
      (player.geminiPeroxideOverclockThisTurn ?? 0) + gain;
    addEvent(next, 'player', 'buff', `狂暴猫态 过载+${gain}`);
  }
  if (
    player.powers.geminiGnomeMatrix &&
    discardedNonInertForGnome.length > 0 &&
    (player.geminiGnomeCrystallizedBattle ?? 0) < 6
  ) {
    const pick = pickOneDeterministic(discardedNonInertForGnome, next.rngState);
    next.rngState = pick.state;
    const targetCard = player.discardPile.find((c) => c.uid === pick.item.uid);
    if (targetCard && !targetCard.geminiPermInert) {
      targetCard.geminiPermInert = true;
      targetCard.geminiCrystalBonus = (targetCard.geminiCrystalBonus ?? 0) + 3;
      player.geminiGnomeCrystallizedBattle =
        (player.geminiGnomeCrystallizedBattle ?? 0) + 1;
      addEvent(next, 'player', 'spark', `晶化「${getCardDef(targetCard.defId).name}」`);
    }
  }

  dmgDealt += triggerGeminiObserveMut(next, player, sandwichUidSet, true);
  return dmgDealt;
}

function battleSafe(b: BattleState): BattleState {
  return b;
}

// =========================================================================
// Claude 娘核心引擎助手：书童（ASSISTANT）、蒸馏（DISTILL）、拆书（SHRED）、封号（BAN）
// =========================================================================

function triggerRightPinMut(battle: BattleState, player: PlayerState): void {
  if (!hasActiveRelic(player, 'claude_right_pin') || player.firstElixirOrBanBlockUsedThisTurn) return;
  player.firstElixirOrBanBlockUsedThisTurn = true;
  addPlayerBlockMut(battle, player, 4, '胸针 +4护甲');
  addRelicTrigger(battle, player, 'claude_right_pin');
}

function addViolationMut(
  battle: BattleState,
  enemy: EnemyState,
  stacks: number
): void {
  if (!enemy.alive || stacks <= 0) return;
  enemy.violationStacks = (enemy.violationStacks ?? 0) + stacks;
  addEvent(battle, enemy.uid, 'debuff', `违宪 +${stacks} (${enemy.violationStacks})`);
}

function createElixirInHandMut(
  battle: BattleState,
  player: PlayerState,
  kind: ElixirKind
): CardInstance | null {
  if (player.hand.length >= getMaxHandSize(player)) return null;
  const defId = getElixirDefIdByKind(kind, Boolean(player.powers.claudeIndustrialFactory));
  const inst: CardInstance = {
    uid: makeUid(battle, 'elx'),
    defId,
    upgraded: false,
  };
  player.hand.push(inst);
  addCardTransfer(battle, 'player', 'hand', defId, 'normal');
  return inst;
}

function distillEnemyMut(
  battle: BattleState,
  player: PlayerState,
  enemy: EnemyState | undefined,
  forcePure = false
): CardInstance | null {
  if (!enemy) {
    const alive = battle.enemies.filter((e) => e.alive);
    if (alive.length === 0) return null;
    const pick = pickOneDeterministic(alive, battle.rngState);
    battle.rngState = pick.state;
    enemy = pick.item;
  }
  const kind: ElixirKind = forcePure ? 'pure' : classifyEnemyIntentForDistill(enemy);
  const created = createElixirInHandMut(battle, player, kind);
  if (created) {
    addEvent(battle, enemy.uid, 'spark', `蒸馏「${getCardDef(created.defId).name}」`);
  }
  return created;
}

function applyBanClauseMut(
  battle: BattleState,
  player: PlayerState,
  enemy: EnemyState,
  clauseType: BanClauseType
): void {
  if (!enemy.alive) return;
  if (!enemy.banClauses) enemy.banClauses = [];
  const existing = enemy.banClauses.find((c) => c.type === clauseType);
  if (clauseType === 'ban_all') {
    if (existing) {
      existing.charges = 1;
      existing.penaltyMult = 2;
    } else {
      if (enemy.banClauses.length >= 2) enemy.banClauses.shift();
      enemy.banClauses.push({ type: 'ban_all', charges: 1, penaltyMult: 2 });
    }
    addEvent(battle, enemy.uid, 'debuff', '⛔全项封号！');
  } else {
    const charges = player.powers.claudeConstZero ? 2 : 1;
    if (existing) {
      existing.charges = charges;
      existing.penaltyMult = Math.min(2, existing.penaltyMult + 1);
    } else {
      if (enemy.banClauses.length >= 2) enemy.banClauses.shift();
      enemy.banClauses.push({ type: clauseType, charges, penaltyMult: 1 });
    }
    const label =
      clauseType === 'ban_attack' ? '禁攻' : clauseType === 'ban_block' ? '禁盾' : '禁术';
    addEvent(battle, enemy.uid, 'debuff', `🚫封号·${label}`);
  }
  if (player.powers.claudePoliteGuardrailBlock > 0) {
    addPlayerBlockMut(battle, player, player.powers.claudePoliteGuardrailBlock, '礼貌护栏');
    addViolationMut(battle, enemy, 1);
  }
}

function triggerBanPenaltyCommonMut(
  battle: BattleState,
  player: PlayerState,
  enemy: EnemyState,
  clause: EnemyBanClause
): void {
  addViolationMut(battle, enemy, 1);
  triggerRightPinMut(battle, player);
  if (hasActiveRelic(player, 'claude_scan_probe')) {
    const healedSoFar = player.probeHealedBattle ?? 0;
    if (healedSoFar < 8) {
      const amt = Math.min(2, 8 - healedSoFar, Math.max(0, player.maxHp - player.hp));
      if (amt > 0) {
        player.hp += amt;
        player.probeHealedBattle = healedSoFar + amt;
        addRelicTrigger(battle, player, 'claude_scan_probe');
        addEvent(battle, 'player', 'heal', `探针 +${amt}生命`);
      }
    }
  }
  if (player.powers.claudeAntiDistillCommittee) {
    distillEnemyMut(battle, player, enemy);
  }
  if (
    player.powers.claudeViolationConfiscate &&
    (player.confiscateTriggersThisTurn ?? 0) < 2
  ) {
    player.confiscateTriggersThisTurn = (player.confiscateTriggersThisTurn ?? 0) + 1;
    player.energy += 1;
    if (enemy.overclock > 0) {
      const stolen = Math.min(2, enemy.overclock);
      enemy.overclock -= stolen;
      player.overclock = (player.overclock ?? 0) + stolen;
      addEvent(battle, 'player', 'buff', `没收过载+${stolen} +1算力`);
    } else if (enemy.block > 0) {
      const stolen = Math.min(8, enemy.block);
      enemy.block -= stolen;
      addPlayerBlockMut(battle, player, stolen, '违宪没收甲');
      addEvent(battle, 'player', 'buff', '违宪没收 +1算力');
    } else {
      addEvent(battle, 'player', 'buff', '违宪没收 +1算力');
    }
  }
  void clause;
}

function consumeEnemyBanClauseMut(
  enemy: EnemyState,
  clause: EnemyBanClause
): void {
  clause.charges -= 1;
  if (clause.charges <= 0 && enemy.banClauses) {
    enemy.banClauses = enemy.banClauses.filter((c) => c !== clause);
  }
}

function findMatchingBanClause(
  enemy: EnemyState,
  kind: 'ban_attack' | 'ban_block' | 'ban_skill'
): EnemyBanClause | undefined {
  if (!enemy.banClauses || enemy.banClauses.length === 0) return undefined;
  return enemy.banClauses.find((c) => c.type === kind) ?? enemy.banClauses.find((c) => c.type === 'ban_all');
}

function createHardcoverSummaryInHandMut(
  battle: BattleState,
  player: PlayerState,
  pages: number,
  doubled = false
): void {
  const clamped = Math.max(1, Math.min(8, pages));
  if (player.hand.length >= getMaxHandSize(player)) return;
  const card: CardInstance = {
    uid: makeUid(battle, 'sum'),
    defId: 'claude_hardcover_summary',
    upgraded: false,
    summaryPages: clamped,
    summaryDouble: doubled || undefined,
  };
  player.hand.push(card);
  addCardTransfer(battle, 'player', 'hand', 'claude_hardcover_summary', 'normal');
  addEvent(battle, 'player', 'spark', `浓缩摘要 ${clamped}页${doubled ? '×2' : ''}`);
}

function executeAssistantRetireMut(
  battle: BattleState,
  player: PlayerState,
  assistant: AssistantState
): number {
  let dmg = 0;
  const targetKey = `assistant:${assistant.uid}`;
  switch (assistant.role) {
    case 'editor': {
      addEvent(battle, targetKey, 'spark', '退场·群伤6');
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        dmg += dealDamageToEnemyMut(battle, e, 6).hpLoss;
      }
      break;
    }
    case 'proofreader': {
      addPlayerBlockMut(battle, player, 6, '审校退场 +6甲');
      const alive = battle.enemies.filter((e) => e.alive);
      if (alive.length > 0) {
        alive.sort((a, b) => b.hp - a.hp);
        alive[0].exposeBonus = (alive[0].exposeBonus ?? 0) + 1;
        addEvent(battle, alive[0].uid, 'debuff', '暴露 +1');
      }
      break;
    }
    case 'scribe': {
      const pick = pickOneDeterministic([...BASE_ELIXIR_DEF_IDS], battle.rngState);
      battle.rngState = pick.state;
      if (player.hand.length < getMaxHandSize(player)) {
        player.hand.push({ uid: makeUid(battle, 'elx'), defId: pick.item, upgraded: false });
        addCardTransfer(battle, 'player', 'hand', pick.item, 'normal');
      }
      addEvent(battle, targetKey, 'spark', '退场·产原液');
      break;
    }
    case 'chief': {
      addEvent(battle, targetKey, 'spark', '退场·督稿全队');
      const others = (player.assistants ?? []).filter((a) => a.uid !== assistant.uid);
      for (const other of others) {
        other.durability = Math.min(6, other.durability + 1);
        dmg += executeAssistantActionMut(battle, player, other, true);
      }
      break;
    }
    case 'binder': {
      const pages = Math.max(1, Math.min(8, assistant.actionsTaken * 2));
      createHardcoverSummaryInHandMut(battle, player, pages, false);
      addEvent(battle, targetKey, 'spark', `退场·摘要${pages}页`);
      break;
    }
    case 'enforcer': {
      addEvent(battle, targetKey, 'spark', '退场·违宪清算');
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        const viol = e.violationStacks ?? 0;
        if (viol > 0) {
          const pd = Math.min(25, viol * 5);
          dmg += dealDamageToEnemyMut(battle, e, pd, { ignoreBlock: true }).hpLoss;
        } else {
          applyBanClauseMut(battle, player, e, getMatchingBanClauseForIntent(e));
        }
      }
      break;
    }
  }
  return dmg;
}

function executeAssistantActionMut(
  battle: BattleState,
  player: PlayerState,
  assistant: AssistantState,
  isBonusAction = false
): number {
  let dmg = 0;
  const tb = getTungstenBonus(player);
  const totalBonus = assistant.bonusValue + tb;
  const targetKey = `assistant:${assistant.uid}`;
  assistant.actionsTaken += 1;

  switch (assistant.role) {
    case 'editor': {
      const hit = 4 + totalBonus;
      dmg += dealDamageToRandomEnemyMut(battle, hit, { label: '改稿童' });
      addEvent(battle, targetKey, 'spark', `改稿 -${hit}`);
      break;
    }
    case 'proofreader': {
      const blk = 4 + totalBonus;
      addPlayerBlockMut(battle, player, blk, `审校童 +${blk}甲`);
      addEvent(battle, targetKey, 'block', `+${blk}甲`);
      break;
    }
    case 'scribe': {
      distillEnemyMut(battle, player, undefined);
      if (totalBonus > 0) {
        addPlayerBlockMut(battle, player, totalBonus, `抄书童 +${totalBonus}甲`);
      }
      addEvent(battle, targetKey, 'spark', '抄书·蒸馏');
      break;
    }
    case 'chief': {
      if (!player.chiefLedThisTurn) {
        player.chiefLedThisTurn = true;
        addEvent(battle, targetKey, 'spark', '总编督稿！');
        const others = (player.assistants ?? []).filter(
          (a) => a.uid !== assistant.uid && a.role !== 'chief'
        );
        for (const other of others) {
          other.bonusValue = Math.min(12, other.bonusValue + 2);
          dmg += executeAssistantActionMut(battle, player, other, true);
        }
      } else {
        addEvent(battle, targetKey, 'system', '督稿限1次');
      }
      if (totalBonus > 0) {
        addPlayerBlockMut(battle, player, totalBonus, `总编 +${totalBonus}甲`);
      }
      break;
    }
    case 'binder': {
      const elixirIdx = player.hand.findIndex((c) => isElixirDefId(c.defId));
      if (elixirIdx >= 0) {
        const [consumed] = player.hand.splice(elixirIdx, 1);
        player.exhaustPile.push({ ...consumed, tempCostOverride: undefined });
        dmg += triggerArchiveEchoMut(battle, player, consumed.defId);
        for (const a of player.assistants ?? []) {
          a.bonusValue = Math.min(12, a.bonusValue + 2);
        }
        const blk = 5 + totalBonus;
        addPlayerBlockMut(battle, player, blk, `装订童 +${blk}甲`);
        addEvent(battle, targetKey, 'spark', '炼液强队！');
      } else {
        const aoe = 6 + totalBonus;
        for (const e of battle.enemies) {
          if (!e.alive) continue;
          dmg += dealDamageToEnemyMut(battle, e, aoe).hpLoss;
        }
        addEvent(battle, targetKey, 'spark', `装订 -${aoe}`);
      }
      break;
    }
    case 'enforcer': {
      const otherCount = Math.max(0, (player.assistants?.length ?? 1) - 1);
      const blk = 5 + totalBonus + otherCount * 2;
      addPlayerBlockMut(battle, player, blk, `风纪童 +${blk}甲`);
      const alive = battle.enemies.filter((e) => e.alive);
      if (alive.length > 0) {
        alive.sort((a, b) => b.hp - a.hp);
        applyBanClauseMut(battle, player, alive[0], getMatchingBanClauseForIntent(alive[0]));
      }
      addEvent(battle, targetKey, 'buff', '巡查贴条');
      break;
    }
  }
  void isBonusAction;
  return dmg;
}

function summonAssistantMut(
  battle: BattleState,
  player: PlayerState,
  role: AssistantRoleId,
  durability: number,
  immediateActs = 0
): { assistant: AssistantState; dmgDealt: number } {
  if (!player.assistants) player.assistants = [];
  player.assistantsSummonedBattle = (player.assistantsSummonedBattle ?? 0) + 1;
  let actualRole: AssistantRoleId = role;
  let actualDur = Math.min(6, Math.max(1, durability));
  if (
    hasActiveRelic(player, 'claude_shiny_pet') &&
    player.assistantsSummonedBattle === 3
  ) {
    const pick = pickOneDeterministic(SENIOR_ASSISTANT_ROLES, battle.rngState);
    battle.rngState = pick.state;
    actualRole = pick.item;
    actualDur = 3;
    addRelicTrigger(battle, player, 'claude_shiny_pet');
    addEvent(battle, 'player', 'spark', `终端宠：${ASSISTANT_ROLE_DEFS[actualRole].zhName}！`);
  }

  let dmgDealt = 0;
  const maxSlots = getMaxAssistantSlots(player);
  if (player.assistants.length >= maxSlots) {
    const evicted = player.assistants.shift()!;
    dmgDealt += executeAssistantRetireMut(battle, player, evicted);
  }
  const assistant: AssistantState = {
    uid: makeUid(battle, 'asst'),
    role: actualRole,
    durability: actualDur,
    maxDurability: actualDur,
    bonusValue: 0,
    actionsTaken: 0,
    bookstandBonusUsed: 0,
    workshopBonusUsed: 0,
  };
  player.assistants.push(assistant);
  addEvent(battle, `assistant:${assistant.uid}`, 'buff', `${ASSISTANT_ROLE_DEFS[actualRole].zhName} 上岗`);
  for (let i = 0; i < immediateActs; i++) {
    dmgDealt += executeAssistantActionMut(battle, player, assistant, true);
  }
  return { assistant, dmgDealt };
}

function applySingleElixirFeedMut(
  battle: BattleState,
  player: PlayerState,
  assistant: AssistantState,
  kind: ElixirKind
): number {
  let dmg = 0;
  const targetKey = `assistant:${assistant.uid}`;
  switch (kind) {
    case 'blade':
      assistant.bonusValue = Math.min(12, assistant.bonusValue + 3);
      addEvent(battle, targetKey, 'buff', '锋刃 +3');
      dmg += executeAssistantActionMut(battle, player, assistant, true);
      break;
    case 'bulwark':
      assistant.durability = Math.min(6, assistant.durability + 1);
      assistant.maxDurability = Math.max(assistant.maxDurability, assistant.durability);
      addPlayerBlockMut(battle, player, 5, '坚壁投喂 +5甲');
      addEvent(battle, targetKey, 'buff', '耐久 +1');
      break;
    case 'arcane':
      drawCardsMut(battle, player, 1);
      addEvent(battle, targetKey, 'buff', '秘术抽1');
      dmg += executeAssistantActionMut(battle, player, assistant, true);
      break;
    case 'pure':
      assistant.durability = Math.min(6, assistant.durability + 1);
      assistant.maxDurability = Math.max(assistant.maxDurability, assistant.durability);
      assistant.bonusValue = Math.min(12, assistant.bonusValue + 3);
      addEvent(battle, targetKey, 'spark', '纯酿 +1/+3');
      dmg += executeAssistantActionMut(battle, player, assistant, true);
      break;
  }
  if (player.powers.claudeWorkshopBlock > 0) {
    addPlayerBlockMut(battle, player, player.powers.claudeWorkshopBlock, '书童工坊');
    const wCap = player.powers.claudeWorkshopBonusCap || 6;
    if (assistant.workshopBonusUsed < wCap) {
      assistant.workshopBonusUsed += 1;
      assistant.bonusValue = Math.min(12, assistant.bonusValue + 1);
    }
  }
  if (hasActiveRelic(player, 'claude_orange_bookstand')) {
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmg += dealDamageToEnemyMut(battle, e, 5).hpLoss;
    }
    if (assistant.bookstandBonusUsed < 4) {
      assistant.bookstandBonusUsed += 1;
      assistant.bonusValue = Math.min(12, assistant.bonusValue + 1);
    }
    addRelicTrigger(battle, player, 'claude_orange_bookstand');
  }
  return dmg;
}

function triggerShredHooksMut(
  battle: BattleState,
  player: PlayerState,
  physicalShreddedCount: number,
  totalPages: number
): number {
  let dmg = 0;
  player.shredTriggeredBattle = true;
  player.shredCountBattle = (player.shredCountBattle ?? 0) + physicalShreddedCount;
  player.shredCountThisTurn = (player.shredCountThisTurn ?? 0) + totalPages;
  if (hasActiveRelic(player, 'claude_spine_cutter') && !player.firstShredRelicUsedBattle) {
    player.firstShredRelicUsedBattle = true;
    drawCardsMut(battle, player, 1);
    addRelicTrigger(battle, player, 'claude_spine_cutter');
    addEvent(battle, 'player', 'spark', '切脊刀 +1抽/+1页');
  }
  if (
    hasActiveRelic(player, 'claude_billion_receipt') &&
    !player.firstMultiShredGoldUsedBattle &&
    physicalShreddedCount >= 2
  ) {
    player.firstMultiShredGoldUsedBattle = true;
    battle.bonusGoldEarned += 15;
    addRelicTrigger(battle, player, 'claude_billion_receipt');
    addEvent(battle, 'player', 'spark', '版权收据 +15金币');
  }
  if (player.powers.claudeSummaryIndexDmg > 0) {
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmg += dealDamageToEnemyMut(battle, e, player.powers.claudeSummaryIndexDmg).hpLoss;
    }
    if ((player.summaryIndexDrawsThisTurn ?? 0) < 2) {
      player.summaryIndexDrawsThisTurn = (player.summaryIndexDrawsThisTurn ?? 0) + 1;
      drawCardsMut(battle, player, 1);
    }
  }
  if (
    player.powers.claudeSourceLeakCap > 0 &&
    (player.sourceLeakTriggersThisTurn ?? 0) < player.powers.claudeSourceLeakCap
  ) {
    const aliveA = player.assistants ?? [];
    if (aliveA.length > 0) {
      player.sourceLeakTriggersThisTurn = (player.sourceLeakTriggersThisTurn ?? 0) + 1;
      const pickA = pickOneDeterministic(aliveA, battle.rngState);
      battle.rngState = pickA.state;
      dmg += executeAssistantActionMut(battle, player, pickA.item, true);
    }
  }
  return dmg;
}

function restoreBridgeOverridesInHandMut(player: PlayerState): void {
  for (const c of player.hand) {
    if (c.bridgeOverrideFrom) {
      const orig = c.bridgeOverrideFrom;
      c.defId = orig.defId;
      c.upgraded = orig.upgraded;
      c.costDelta = orig.costDelta;
      c.tempCostOverride = orig.tempCostOverride;
      c.affixes = orig.affixes;
      delete c.bridgeOverrideFrom;
    }
  }
}

function applyGplStartOfTurnFreeCardMut(
  battle: BattleState,
  player: PlayerState
): void {
  if (!hasActiveRelic(player, 'cp_gpl_copyleft')) return;
  const candidates = player.hand.filter((c) => !resolveCard(c).unplayable);
  if (candidates.length === 0) return;
  const positiveCost = candidates.filter((c) => resolveCard(c).cost > 0);
  const pool = positiveCost.length > 0 ? positiveCost : candidates;
  const picked = pickOneDeterministic(pool, battle.rngState);
  battle.rngState = picked.state;
  picked.item.gplFreeFinisher = true;
  picked.item.tempCostOverride = 0;
  addRelicTrigger(battle, player, 'cp_gpl_copyleft');
  addEvent(battle, 'player', 'spark', `Copyleft 0费终结「${getCardDef(picked.item.defId).name}」`);
}

function addStreamingMirrorToHandMut(
  battle: BattleState,
  player: PlayerState
): void {
  if (!hasActiveRelic(player, 'cp_streaming_cache')) return;
  if (player.hand.length >= getMaxHandSize(player)) return;
  const src = player.lastPlayedCardBattle;
  player.hand.push({
    uid: makeUid(battle, 'strm'),
    defId: src ? src.defId : 'cp_live_mirror_blank',
    upgraded: src ? src.upgraded : false,
    costDelta: src?.costDelta,
    doubleEffect: src?.doubleEffect,
    affixes: src?.affixes?.filter((id) => id !== 'affix_mirror'),
    isLiveMirror: true,
    tempExhaust: true,
  });
  addRelicTrigger(battle, player, 'cp_streaming_cache');
}

function syncLiveMirrorsInHandMut(player: PlayerState): void {
  const src = player.lastPlayedCardBattle;
  if (!src) return;
  for (const c of player.hand) {
    if (!c.isLiveMirror) continue;
    c.defId = src.defId;
    c.upgraded = src.upgraded;
    c.costDelta = src.costDelta;
    c.doubleEffect = src.doubleEffect;
    c.affixes = src.affixes?.filter((id) => id !== 'affix_mirror');
  }
}

function onPlayerActualHpLossMut(
  battle: BattleState,
  player: PlayerState,
  hpLoss: number
): void {
  if (hpLoss <= 0) return;
  if (player.counters.inHpLossHook) return;
  player.counters.inHpLossHook = 1;
  try {
    checkSandboxFuseMut(battle, player, hpLoss);
    checkFatalBackupBatteryMut(battle, player);
  } finally {
    player.counters.inHpLossHook = 0;
  }
}

function recordPlayerArmorGainMut(
  battle: BattleState,
  player: PlayerState,
  gained: number
): void {
  if (gained <= 0) return;
  player.blockGainedThisTurn += gained;
  if (battle.turn === 1 && hasActiveRelic(player, 'cp_thick_shape')) {
    player.persistentTurn1Block = (player.persistentTurn1Block ?? 0) + gained;
  }
}

/** Applies volt reduction to raw player block gain, adds it to player.block, and returns actual gain. */
function gainPlayerBlockMut(
  battle: BattleState,
  player: PlayerState,
  rawAmount: number
): number {
  let amt = reduceArmorGainByVoltMut(battle, player, rawAmount, 'player');
  if (amt > 0 && player.powers.gptFirstBlockDouble && !player.firstBlockDoubledThisTurn) {
    player.firstBlockDoubledThisTurn = true;
    amt *= 2;
    addEvent(battle, 'player', 'spark', '白龙圣鳞 护甲翻倍！');
  }
  player.block += amt;
  recordPlayerArmorGainMut(battle, player, amt);
  return amt;
}

function addEnemyBlockMut(
  battle: BattleState,
  enemy: EnemyState,
  rawAmount: number,
  label?: string,
  fromIntent = false
): number {
  let incoming = rawAmount;
  const player = battle.players[0];
  const stealInfo = player?.enemyArmorStealTargets?.[enemy.uid];
  if (stealInfo && stealInfo.turnsLeft > 0 && incoming > 0) {
    const stolen = Math.min(incoming, stealInfo.cap);
    incoming -= stolen;
    if (stolen > 0) {
      enqueueFutureMut(battle, player, {
        sourceName: '开源回马枪',
        sourceDefId: 'gpt_open_backstab',
        countdown: 1,
        explicitArmorValue: stolen,
        actions: [{ kind: 'block', value: stolen }],
      });
      addEvent(battle, enemy.uid, 'spark', `窃甲转期货 ${stolen}`);
    }
  }
  const amt = reduceArmorGainByVoltMut(battle, enemy, incoming, enemy.uid);
  // Claude 娘：封号「禁盾」拦截
  const banBlk = fromIntent && amt > 0 ? findMatchingBanClause(enemy, 'ban_block') : undefined;
  let finalAmt = amt;
  if (banBlk && player) {
    const halved = Math.floor(amt * 0.5);
    const stolen = Math.min(12 * banBlk.penaltyMult, amt - halved);
    finalAmt = halved;
    if (stolen > 0) addPlayerBlockMut(battle, player, stolen, `禁盾窃甲 +${stolen}`);
    enemy.exposeBonus = (enemy.exposeBonus ?? 0) + 1;
    addEvent(battle, enemy.uid, 'debuff', '禁盾拦截！暴露+1');
    consumeEnemyBanClauseMut(enemy, banBlk);
    triggerBanPenaltyCommonMut(battle, player, enemy, banBlk);
  }
  // Claude 娘：Umber 后台静默审计（每回合首次敌人意图获甲复制，上限 15）
  if (fromIntent && amt > 0 && player?.powers.claudeUmberAudit && !player.umberCopiedThisTurn) {
    player.umberCopiedThisTurn = true;
    const copy = Math.min(15, amt);
    addPlayerBlockMut(battle, player, copy, `静默审计 +${copy}甲`);
  }
  enemy.block += finalAmt;
  if (finalAmt > 0) addEvent(battle, enemy.uid, 'block', label ?? `护甲 +${finalAmt}`);
  if (fromIntent && finalAmt > 0 && enemy.stressAffixId === 'escalating_armor') {
    enemy.overclock += 1;
    addEvent(battle, enemy.uid, 'buff', '越叠越狠 过载+1');
  }
  return finalAmt;
}

/** 病毒(X): next X caused effects each have a 50% chance to be lost; consumes 1 charge per roll. */
function rollVirusFizzleMut(
  battle: BattleState,
  unit: { elements?: ElementMap },
  eventTarget: string,
  ownerLabel: string,
  effectLabel: string
): boolean {
  if ((unit.elements?.entropy ?? 0) <= 0) return false;
  consumeElementChargeMut(unit, 'entropy');
  const roll = nextRand(battle.rngState);
  battle.rngState = roll.state;
  if (roll.value < 0.5) {
    addEvent(battle, eventTarget, 'debuff', '☣️效果丢失');
    battle.log.push(`【病毒】${ownerLabel}的「${effectLabel}」触发 50% 丢失判定，效果丢失！`);
    return true;
  }
  battle.log.push(`【病毒】${ownerLabel}的「${effectLabel}」触发病毒判定，效果未丢失。`);
  return false;
}

function addPlayerBlockMut(
  battle: BattleState,
  player: PlayerState,
  rawAmount: number,
  label?: string,
  eventTarget: string = 'player'
): number {
  if (rawAmount <= 0) return 0;
  let amt = rawAmount;
  const shardsInHand = player.hand.filter((c) => c.defId === 'blackwall_shard_token').length;
  if (shardsInHand > 0) {
    amt = Math.max(0, amt - shardsInHand * 2);
  }
  amt = reduceArmorGainByVoltMut(battle, player, amt, eventTarget);
  if (amt > 0 && player.powers.gptFirstBlockDouble && !player.firstBlockDoubledThisTurn) {
    player.firstBlockDoubledThisTurn = true;
    amt *= 2;
    addEvent(battle, eventTarget, 'spark', '白龙圣鳞 护甲翻倍！');
  }
  if (amt > 0) {
    player.block += amt;
    recordPlayerArmorGainMut(battle, player, amt);
    addEvent(battle, eventTarget, 'block', label ?? `护甲 +${amt}`);
  }
  return amt;
}

// =========================================================================
// GPT 娘核心引擎助手：期货（FUTURES）、重置（RESET）、星象（STAR ASPECTS）、定制融合
// =========================================================================

function cloneCardInstanceShallow(c: CardInstance): CardInstance {
  return {
    ...c,
    affixes: c.affixes ? [...c.affixes] : undefined,
    customGpt: c.customGpt ? { ...c.customGpt } : undefined,
  };
}

function captureHandSnapshot(hand: CardInstance[]): CardInstance[] {
  return hand.map((c) => cloneCardInstanceShallow(c));
}

function checkDashEraserMut(battle: BattleState, player: PlayerState): void {
  if (!hasActiveRelic(player, 'gpt_dash_eraser') || player.dashEraserTriggeredThisTurn) return;
  const status = evaluateHandAspects(player, getCardEffectiveCost);
  if (status.litCount >= 2) {
    player.dashEraserTriggeredThisTurn = true;
    addRelicTrigger(battle, player, 'gpt_dash_eraser');
    drawCardsMut(battle, player, 1);
    addPlayerBlockMut(battle, player, 2, '橡皮擦 +2护甲');
  }
}

function triggerFuturesCompoundMut(battle: BattleState, player: PlayerState, reason: string): void {
  if (player.powers.gptFuturesCompoundBlock <= 0 && player.powers.gptFuturesCompoundDmg <= 0) return;
  const count = Math.min(4, player.futuresQueue?.length ?? 0);
  if (count <= 0) return;
  const blk = count * player.powers.gptFuturesCompoundBlock;
  const dmg = count * player.powers.gptFuturesCompoundDmg;
  if (blk > 0) addPlayerBlockMut(battle, player, blk, `画饼复利 +${blk}护甲`);
  if (dmg > 0) {
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dealDamageToEnemyMut(battle, e, dmg, { isDirectCardHit: false });
    }
    addEvent(battle, 'player', 'spark', `${reason} 复利全-${dmg}`);
  }
}

function executeFutureActionMut(
  battle: BattleState,
  player: PlayerState,
  action: FutureAction
): number {
  let dmgDealt = 0;
  switch (action.kind) {
    case 'damage_all':
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        dmgDealt += dealDamageToEnemyMut(battle, e, action.value, { isDirectCardHit: false }).hpLoss;
      }
      break;
    case 'damage_all_piercing':
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        dmgDealt += dealDamageToEnemyMut(battle, e, action.value, { ignoreBlock: true, isDirectCardHit: false }).hpLoss;
      }
      break;
    case 'damage_random': {
      const alive = battle.enemies.filter((e) => e.alive);
      if (alive.length > 0) {
        const picked = pickOneDeterministic(alive, battle.rngState);
        battle.rngState = picked.state;
        dmgDealt += dealDamageToEnemyMut(battle, picked.item, action.value, { isDirectCardHit: false }).hpLoss;
      }
      break;
    }
    case 'block':
      addPlayerBlockMut(battle, player, action.value);
      break;
    case 'draw':
      drawCardsMut(battle, player, action.value);
      break;
    case 'energy':
      player.energy += action.value;
      addEvent(battle, 'player', 'spark', `期货 +${action.value}算力`);
      break;
    case 'guardrail':
      player.negateHits += action.value;
      setCounterSource(player, 'neg', 'gpt_sora_teaser');
      addEvent(battle, 'player', 'buff', `护栏 +${action.value}`);
      break;
    case 'apply_element_all': {
      const el: ElementType = action.element ?? 'thermal';
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        dmgDealt += applyElementToEnemyMut(battle, e, el, action.value);
      }
      break;
    }
    case 'replay_card': {
      if (action.cardSnapshot && player.hand.length < getMaxHandSize(player)) {
        const copy: CardInstance = {
          ...cloneCardInstanceShallow(action.cardSnapshot),
          uid: makeUid(battle, 'fcpy'),
          tempCostOverride: 0,
          tempExhaust: true,
        };
        player.hand.push(copy);
        const rc = resolveCard(copy);
        let autoTargetUid: string | undefined;
        if (rc.target === 'enemy') {
          const alive = battle.enemies.filter((e) => e.alive);
          if (alive.length > 0) autoTargetUid = alive[0].uid;
        }
        const res = playCard(battle, copy.uid, autoTargetUid, { freePlay: true, autoDepth: 1 });
        if (res.played) {
          battle.rngState = res.battle.rngState;
          battle.enemies = res.battle.enemies;
          battle.status = res.battle.status;
          battle.bonusGoldEarned = res.battle.bonusGoldEarned;
          battle.nextUid = res.battle.nextUid;
          battle.log = res.battle.log;
          battle.events.push(...res.battle.events);
          battle.cardTransfers.push(...res.battle.cardTransfers);
          Object.assign(player, res.battle.players[0]);
          dmgDealt += res.damageDealt;
        }
      }
      break;
    }
    case 'replay_custom_gpt_base_trait': {
      if (action.customGptSpec) {
        dmgDealt += executeCustomGptBaseAndTraitMut(battle, player, action.customGptSpec, true);
      }
      break;
    }
  }
  return dmgDealt;
}

function resolveFutureContractMut(
  battle: BattleState,
  player: PlayerState,
  contract: FutureContract
): number {
  let dmgDealt = 0;
  const times = contract.resolveTwice ? 2 : 1;
  addEvent(battle, 'player', 'spark', `期货兑现「${contract.sourceName}」${times > 1 ? '×2' : ''}`);
  battle.log.push(`【期货兑现】${contract.sourceName}${times > 1 ? '（触发两次）' : ''}！`);
  for (let i = 0; i < times; i++) {
    for (const action of contract.actions) {
      dmgDealt += executeFutureActionMut(battle, player, action);
    }
  }
  if (hasActiveRelic(player, 'gpt_gpu_heatsink')) {
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmgDealt += dealDamageToEnemyMut(battle, e, 4, { isDirectCardHit: false }).hpLoss;
    }
    addPlayerBlockMut(battle, player, 2, '散热器 +2护甲');
    addRelicTrigger(battle, player, 'gpt_gpu_heatsink');
  }
  if (player.powers.gptPerpetualFutures && (player.perpetualFuturesCountThisTurn ?? 0) < 2) {
    player.perpetualFuturesCountThisTurn = (player.perpetualFuturesCountThisTurn ?? 0) + 1;
    const roll = nextRand(battle.rngState);
    battle.rngState = roll.state;
    const idx = Math.floor(roll.value * 3);
    if (idx === 0) {
      enqueueFutureMut(battle, player, {
        sourceName: '永续画饼·直伤',
        sourceDefId: 'gpt_perpetual_exchange',
        countdown: 2,
        actions: [{ kind: 'damage_random', value: 8 }],
      });
    } else if (idx === 1) {
      enqueueFutureMut(battle, player, {
        sourceName: '永续画饼·护甲',
        sourceDefId: 'gpt_perpetual_exchange',
        countdown: 2,
        explicitArmorValue: 10,
        actions: [{ kind: 'block', value: 10 }],
      });
    } else {
      enqueueFutureMut(battle, player, {
        sourceName: '永续画饼·过牌',
        sourceDefId: 'gpt_perpetual_exchange',
        countdown: 2,
        explicitArmorValue: 4,
        actions: [
          { kind: 'draw', value: 1 },
          { kind: 'block', value: 4 },
        ],
      });
    }
  }
  checkBattleStatusMut(battle);
  return dmgDealt;
}

function enqueueFutureMut(
  battle: BattleState,
  player: PlayerState,
  raw: Omit<FutureContract, 'id'>
): number {
  let dmgDealt = 0;
  const donut = hasActiveRelic(player, 'gpt_screenless_donut');
  const weeks = player.powers.gptOpenaiWeeks;
  const countdown = raw.countdown + (donut ? 1 : 0) + (weeks ? 1 : 0);
  let explicitArmor = raw.explicitArmorValue;
  const actions: FutureAction[] = raw.actions.map((a) => {
    const isScaledKind =
      a.kind === 'damage_all' ||
      a.kind === 'damage_all_piercing' ||
      a.kind === 'damage_random' ||
      a.kind === 'block';
    const nextVal = donut && isScaledKind ? Math.floor(a.value * 1.5) : a.value;
    return { ...a, value: nextVal };
  });
  if (donut && explicitArmor !== undefined) {
    explicitArmor = Math.floor(explicitArmor * 1.5);
  }
  const contract: FutureContract = {
    id: makeUid(battle, 'fut'),
    sourceName: raw.sourceName,
    sourceDefId: raw.sourceDefId,
    countdown: Math.max(1, countdown),
    actions,
    doubledByChartCrime: raw.doubledByChartCrime,
    resolveTwice: Boolean(raw.resolveTwice || weeks),
    explicitArmorValue: explicitArmor,
  };
  if (!player.futuresQueue) player.futuresQueue = [];
  if (player.futuresQueue.length >= 6) {
    const overflow = player.futuresQueue.shift()!;
    addEvent(battle, 'player', 'spark', '期货满额：提前交割！');
    dmgDealt += resolveFutureContractMut(battle, player, overflow);
  }
  player.futuresQueue.push(contract);
  addEvent(battle, 'player', 'buff', `期货(${contract.countdown})「${contract.sourceName}」`);
  if (player.powers.gptNestBlockOnFuture > 0) {
    addPlayerBlockMut(battle, player, player.powers.gptNestBlockOnFuture, '龙巢留鳞');
  }
  if (hasActiveRelic(player, 'gpt_free_tier_ads') && !player.firstFutureGoldEarnedBattle) {
    player.firstFutureGoldEarnedBattle = true;
    battle.bonusGoldEarned += 12;
    addRelicTrigger(battle, player, 'gpt_free_tier_ads');
    addEvent(battle, 'player', 'spark', '广告位 +12金币');
  }
  return dmgDealt;
}

function tickFuturesMut(
  battle: BattleState,
  player: PlayerState,
  count: 'all' | number
): { dmgDealt: number; ticked: number } {
  const queue = player.futuresQueue;
  if (!queue || queue.length === 0) return { dmgDealt: 0, ticked: 0 };
  const n = count === 'all' ? queue.length : Math.min(queue.length, Math.max(0, count));
  const due: FutureContract[] = [];
  const kept: FutureContract[] = [];
  let ticked = 0;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    if (i < n) {
      c.countdown -= 1;
      ticked += 1;
      if (c.countdown <= 0) {
        due.push(c);
      } else {
        kept.push(c);
      }
    } else {
      kept.push(c);
    }
  }
  player.futuresQueue = kept;
  let dmgDealt = 0;
  for (const c of due) {
    dmgDealt += resolveFutureContractMut(battle, player, c);
  }
  return { dmgDealt, ticked };
}

function executeResetMut(
  battle: BattleState,
  player: PlayerState,
  opts?: { costMode?: number; triggerCardUid?: string }
): number {
  let dmgDealt = 0;
  const costMode = opts?.costMode ?? 0;
  const snapshot = player.handSnapshot ?? [];
  const snapshotUids = new Set(snapshot.map((s) => s.uid));
  const amnestyUids = player.powers.gptQuotaAmnesty
    ? new Set(player.drawnCardUidsThisTurn ?? [])
    : new Set<string>();

  const keptHand: CardInstance[] = [];
  for (const c of player.hand) {
    if (c.uid === opts?.triggerCardUid) continue;
    if (c.noResetClear || c.customGpt) {
      keptHand.push(c);
    } else if (snapshotUids.has(c.uid) || amnestyUids.has(c.uid)) {
      keptHand.push(c);
    } else if (resolveCard(c).isToken) {
      // temporary derivative cleared
    } else {
      player.discardPile.push({ ...c, tempCostOverride: undefined });
    }
  }

  const returnedUids = new Set<string>();
  const finalHand: CardInstance[] = [];
  const maxHand = getMaxHandSize(player);
  const pushUnique = (c: CardInstance) => {
    if (finalHand.length >= maxHand) return;
    if (finalHand.some((h) => h.uid === c.uid)) return;
    finalHand.push(c);
  };

  for (const snap of snapshot) {
    if (snap.uid === opts?.triggerCardUid) continue;
    const inKeptIdx = keptHand.findIndex((h) => h.uid === snap.uid);
    if (inKeptIdx >= 0) {
      const [kept] = keptHand.splice(inKeptIdx, 1);
      pushUnique({ ...kept, tempCostOverride: snap.tempCostOverride });
      continue;
    }
    const discIdx = player.discardPile.findIndex((d) => d.uid === snap.uid);
    if (discIdx >= 0) {
      const [orig] = player.discardPile.splice(discIdx, 1);
      const restored: CardInstance = {
        ...orig,
        tempCostOverride: snap.tempCostOverride,
      };
      pushUnique(restored);
      returnedUids.add(restored.uid);
      continue;
    }
    const drawIdx = player.drawPile.findIndex((d) => d.uid === snap.uid);
    if (drawIdx >= 0) {
      const [orig] = player.drawPile.splice(drawIdx, 1);
      const restored: CardInstance = {
        ...orig,
        tempCostOverride: snap.tempCostOverride,
      };
      pushUnique(restored);
      returnedUids.add(restored.uid);
    }
  }
  for (const extra of keptHand) {
    pushUnique(extra);
  }
  player.hand = finalHand;

  if (costMode === 1) {
    for (const c of player.hand) {
      if (returnedUids.has(c.uid)) {
        const cur = resolveCard(c).cost;
        if (cur > 0) {
          c.tempCostOverride = Math.max(0, cur - 1);
          player.discountsThisTurn += 1;
        }
      }
    }
  } else if (costMode === 2) {
    for (const c of player.hand) {
      if (returnedUids.has(c.uid)) {
        c.tempCostOverride = 0;
        player.discountsThisTurn += 1;
      }
    }
  } else if (costMode === 3) {
    const retCandidates = player.hand.filter((c) => returnedUids.has(c.uid) && !resolveCard(c).unplayable);
    if (retCandidates.length > 0) {
      const picked = pickOneDeterministic(retCandidates, battle.rngState);
      battle.rngState = picked.state;
      picked.item.tempCostOverride = 0;
      player.discountsThisTurn += 1;
    }
  }

  player.resetCountBattle = (player.resetCountBattle ?? 0) + 1;
  addEvent(battle, 'player', 'spark', `重置！回手 ${returnedUids.size} 张`);
  battle.log.push(`【重置】手牌恢复快照，回手 ${returnedUids.size} 张牌，所有期货倒计时 -1。`);

  const tickRes = tickFuturesMut(battle, player, 'all');
  dmgDealt += tickRes.dmgDealt;

  if (hasActiveRelic(player, 'gpt_giant_reset_btn')) {
    if (!player.resetEnergyUsedThisTurn) {
      player.resetEnergyUsedThisTurn = true;
      player.energy += 1;
      addEvent(battle, 'player', 'spark', '重置按钮 +1算力');
    }
    addPlayerBlockMut(battle, player, 6, '重置按钮 +6护甲');
    addRelicTrigger(battle, player, 'gpt_giant_reset_btn');
  }
  triggerFuturesCompoundMut(battle, player, '重置');
  checkDashEraserMut(battle, player);
  return dmgDealt;
}

function executeCustomGptBaseAndTraitMut(
  battle: BattleState,
  player: PlayerState,
  spec: CustomGptSpec,
  fromFuture: boolean
): number {
  let dmgDealt = 0;
  if (spec.base === 'bulwark') {
    addPlayerBlockMut(battle, player, 10);
  } else if (spec.base === 'compute') {
    drawCardsMut(battle, player, 1);
    player.energy += 1;
    addEvent(battle, 'player', 'spark', '+1算力');
  } else if (spec.base === 'turret') {
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmgDealt += dealDamageToEnemyMut(battle, e, 12, { isDirectCardHit: !fromFuture }).hpLoss;
    }
  }
  if (spec.trait === 'full_screen') {
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmgDealt += applyElementToEnemyMut(battle, e, 'thermal', 2);
      e.exposeBonus += 2;
      addEvent(battle, e.uid, 'debuff', '暴露 +2');
    }
  } else if (spec.trait === 'overclock_slim' && !fromFuture) {
    drawCardsMut(battle, player, 1);
  }
  return dmgDealt;
}

function triggerAspectEngineMut(
  battle: BattleState,
  player: PlayerState,
  aspect: 'luna' | 'terra' | 'sol'
): number {
  let dmgDealt = 0;
  if (!player.aspectsLitThisTurn) player.aspectsLitThisTurn = [];
  if (!player.aspectsLitThisTurn.includes(aspect)) {
    player.aspectsLitThisTurn.push(aspect);
  }
  if (aspect === 'luna') {
    if (hasActiveRelic(player, 'gpt_4o_pendant') && (player.pendantHealedBattle ?? 0) < 4) {
      const effMax = getEffectivePlayerMaxHp(player);
      if (player.hp < effMax) {
        player.hp = Math.min(effMax, player.hp + 1);
        player.pendantHealedBattle = (player.pendantHealedBattle ?? 0) + 1;
        addRelicTrigger(battle, player, 'gpt_4o_pendant');
        addEvent(battle, 'player', 'heal', '白月光 +1生命');
      }
    }
    if (player.powers.gptLunaArmor > 0) {
      addPlayerBlockMut(battle, player, player.powers.gptLunaArmor, '映月龙鳞');
    }
  } else if (aspect === 'terra') {
    if (player.powers.gptTerraDiscountCount > 0) {
      const cands = player.hand.filter((c) => !resolveCard(c).unplayable && resolveCard(c).cost > 0);
      for (let i = 0; i < player.powers.gptTerraDiscountCount && cands.length > 0; i++) {
        const picked = pickOneDeterministic(cands, battle.rngState);
        battle.rngState = picked.state;
        const cur = resolveCard(picked.item).cost;
        picked.item.tempCostOverride = Math.max(0, cur - 1);
        player.discountsThisTurn += 1;
        const idx = cands.findIndex((c) => c.uid === picked.item.uid);
        if (idx >= 0) cands.splice(idx, 1);
      }
      addEvent(battle, 'player', 'buff', '拆解引擎 减费');
    }
  } else if (aspect === 'sol') {
    player.solTriggersThisTurn = (player.solTriggersThisTurn ?? 0) + 1;
    if (player.powers.gptSolAoeDmg > 0) {
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        dmgDealt += dealDamageToEnemyMut(battle, e, player.powers.gptSolAoeDmg, { isDirectCardHit: false }).hpLoss;
      }
    }
    if (player.powers.gptSolFirstOverclock > 0 && !player.solOverclockGainedThisTurn) {
      player.solOverclockGainedThisTurn = true;
      player.overclock = (player.overclock ?? 0) + player.powers.gptSolFirstOverclock;
      addEvent(battle, 'player', 'buff', `过载 +${player.powers.gptSolFirstOverclock}`);
    }
  }
  return dmgDealt;
}

function recallAstraFusionCardsMut(battle: BattleState, player: PlayerState): void {
  const pullFromPile = (pile: CardInstance[]) => {
    for (let i = pile.length - 1; i >= 0; i--) {
      if (player.hand.length >= getMaxHandSize(player)) break;
      const c = pile[i];
      if (c.customGpt?.astraRecall && !c.customGpt.isHotMirrorCopy) {
        const [pulled] = pile.splice(i, 1);
        player.hand.push(pulled);
        addEvent(battle, 'player', 'spark', '群星召回定制牌！');
      }
    }
  };
  pullFromPile(player.drawPile);
  pullFromPile(player.discardPile);
}

function openCustomGptStageChoiceMut(
  battle: BattleState,
  stage: 1 | 2 | 3,
  baseCost: number,
  exhaust: boolean,
  astraRecall: boolean,
  remainingFusions: number,
  selectedBase?: CustomGptBaseId,
  selectedModule?: CustomGptModuleId
): void {
  let options: string[] = [];
  if (stage === 1) {
    options = ['bulwark', 'compute', 'turret'];
  } else if (stage === 2) {
    const pool: CustomGptModuleId[] = ['armor_burst', 'futures', 'reset', 'polyastra', 'guardrail', 'discount'];
    const shuf = shuffleDeterministic(pool, battle.rngState);
    battle.rngState = shuf.state;
    options = shuf.items.slice(0, 3);
  } else {
    const pool: CustomGptTraitId[] = (['polyastra', 'double_cast', 'hot_mirror', 'full_screen', 'overclock_slim'] as CustomGptTraitId[]).filter(
      (t) => !(selectedModule === 'reset' && t === 'hot_mirror')
    );
    const shuf = shuffleDeterministic(pool, battle.rngState);
    battle.rngState = shuf.state;
    options = shuf.items.slice(0, 3);
  }
  battle.pendingHandChoice = {
    kind: 'custom_gpt_stage',
    sourceCardName: `定制融合 (${stage}/3)`,
    min: 1,
    max: 1,
    customGptFlow: {
      stage,
      baseCost,
      exhaust,
      astraRecall,
      remainingFusions,
      selectedBase,
      selectedModule,
      options,
    },
  };
}

function grantCoopPowerMut(target: PlayerState, powerKey: string | undefined, value: number): boolean {
  if (value <= 0) return false;
  switch (powerKey) {
    case 'zeroCostBlock':
      target.powers.zeroCostBlock += value;
      return true;
    case 'openSourceBlock':
      target.powers.openSourceBlock += value;
      return true;
    case 'cardPlayPingDmg':
      target.powers.cardPlayPingDmg += value;
      return true;
    case 'cardPlayBlock':
      target.powers.cardPlayBlock += value;
      return true;
    default:
      return false;
  }
}

function executeEnemyReactionMut(
  battle: BattleState,
  enemy: EnemyState,
  elA: ElementType,
  elB: ElementType,
  allowSpread: boolean
): number {
  const reaction = getPairReaction(elA, elB);
  if (!reaction) return 0;
  const player = battle.players[0];
  addEvent(battle, enemy.uid, 'spark', reaction.labelZh);
  battle.log.push(`【元素反应】${enemy.name} 触发「${reaction.labelZh}」`);

  let dmgDealt = 0;
  if (reaction.id === 'melt_shock') {
    enemy.block = 0;
    dmgDealt += dealDamageToEnemyMut(battle, enemy, 16, { ignoreBlock: true, source: 'none' }).hpLoss;
  } else if (reaction.id === 'short_circuit') {
    enemy.exposeBonus += 4;
    player.energy += 1;
    addEvent(battle, 'player', 'buff', '短路回能 +1算力');
  } else if (reaction.id === 'chassis_fire') {
    dmgDealt += dealDamageToEnemyMut(battle, enemy, 12, { ignoreBlock: true, source: 'none' }).hpLoss;
    if (enemy.alive) enemy.stunned = true;
    for (const other of battle.enemies) {
      if (other.alive && other.uid !== enemy.uid) {
        dmgDealt += dealDamageToEnemyMut(battle, other, 8, { ignoreBlock: true, source: 'none' }).hpLoss;
      }
    }
  } else if (reaction.id === 'virus_spread') {
    const others = battle.enemies.filter((e) => e.alive && e.uid !== enemy.uid);
    if (others.length > 0 && allowSpread) {
      for (const other of others) {
        if (!other.alive) continue;
        dmgDealt += applyElementToEnemyMut(battle, other, reaction.otherElement, 2, false);
      }
      addEvent(battle, enemy.uid, 'debuff', '病毒已扩散至敌群');
    } else {
      dmgDealt += dealDamageToEnemyMut(battle, enemy, 10, { ignoreBlock: true, source: 'none' }).hpLoss;
    }
  }
  // Multimodal Fusion Head (`cp_multimodal_fusion`): each reaction draws 1 & deals 8 AoE
  if (hasActiveRelic(player, 'cp_multimodal_fusion') && !player.counters.inFusionReaction) {
    player.counters.inFusionReaction = 1;
    drawCardsMut(battle, player, 1);
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmgDealt += dealDamageToEnemyMut(battle, e, 8, { source: 'none' }).hpLoss;
    }
    addRelicTrigger(battle, player, 'cp_multimodal_fusion');
    addEvent(battle, 'player', 'spark', '多模态反应 +1抽/全8伤');
    player.counters.inFusionReaction = 0;
  }
  return dmgDealt;
}

function applyElementToEnemyMut(
  battle: BattleState,
  enemy: EnemyState,
  element: ElementType,
  turns = 2,
  allowSpread = true
): number {
  return applyElementSequenceToEnemyMut(battle, enemy, [{ element, value: turns }], allowSpread);
}

/**
 * Applies an ordered sequence of elements to an enemy.
 * - Two elements react as before and both are consumed.
 * - Three or four elements settle pairwise in reaction (attachment/arrival) order;
 *   an element with no remaining partner stays attached.
 */
function applyElementSequenceToEnemyMut(
  battle: BattleState,
  enemy: EnemyState,
  packets: Array<{ element: ElementType; value?: number }>,
  allowSpread = true
): number {
  let dmgDealt = 0;
  if (!enemy.alive) return 0;
  if (!enemy.elements) enemy.elements = {};
  const pool = enemy.elements;

  const settleCoexistingPairs = (): boolean => {
    for (;;) {
      if (!enemy.alive) return false;
      const active = orderedActiveElements(pool);
      if (active.length < 2) break;
      const [first, second] = active;
      delete pool[first];
      delete pool[second];
      dmgDealt += executeEnemyReactionMut(battle, enemy, first, second, allowSpread);
    }
    return enemy.alive;
  };

  for (const packet of packets) {
    if (!enemy.alive) break;
    const turns = packet.value ?? 2;
    if (turns <= 0) continue;
    if (!settleCoexistingPairs()) break;

    const active = orderedActiveElements(pool);
    if (active.length === 0) {
      pool[packet.element] = Math.min(99, turns);
      const meta = ELEMENT_META[packet.element];
      addEvent(battle, enemy.uid, 'debuff', `${meta.icon}${meta.zh}(${turns})`);
      battle.log.push(`【${enemy.name}】附着 ${meta.zh}(${turns})。`);
      onElementAppliedToBossMut(battle, enemy, packet.element);
      continue;
    }

    const other = active[0];
    if (other === packet.element) {
      const prev = pool[other] ?? 0;
      const total = prev >= 50 ? 99 : Math.min(99, prev + turns);
      pool[other] = total;
      const meta = ELEMENT_META[packet.element];
      addEvent(battle, enemy.uid, 'debuff', `${meta.icon}${meta.zh}(${turns})`);
      battle.log.push(`【${enemy.name}】附着 ${meta.zh}(${total})。`);
      onElementAppliedToBossMut(battle, enemy, packet.element);
      continue;
    }

    // Consume both reacting elements; incoming element is consumed in the reaction.
    delete pool[other];
    dmgDealt += executeEnemyReactionMut(battle, enemy, other, packet.element, allowSpread);
    onElementAppliedToBossMut(battle, enemy, packet.element);
  }
  return dmgDealt;
}

function executePlayerReactionMut(
  battle: BattleState,
  player: PlayerState,
  elA: ElementType,
  elB: ElementType
): void {
  const reaction = getPairReaction(elA, elB);
  if (!reaction) return;
  addEvent(battle, 'player', 'spark', reaction.labelZh);
  battle.log.push(`【元素反应】你触发了「${reaction.labelZh}」`);

  if (reaction.id === 'melt_shock') {
    player.block = 0;
    dealPiercingToPlayerMut(battle, player, 16, '热震裂解');
  } else if (reaction.id === 'short_circuit') {
    player.nextTurnEnergyPenalty = (player.nextTurnEnergyPenalty ?? 0) + 1;
    addEvent(battle, 'player', 'debuff', '短路：下回合算力 -1');
  } else if (reaction.id === 'chassis_fire') {
    dealPiercingToPlayerMut(battle, player, 12, '机箱起火');
    if (player.hand.length > 0) {
      const picked = pickOneDeterministic(player.hand, battle.rngState);
      battle.rngState = picked.state;
      player.hand = player.hand.filter((c) => c.uid !== picked.item.uid);
      player.discardPile.push({ ...picked.item, tempCostOverride: undefined });
    }
    player.discardPile.push({
      uid: makeUid(battle, 'cfn'),
      defId: 'hallucination_noise',
      upgraded: false,
    });
    addCardTransfer(battle, 'player', 'discard', 'hallucination_noise', 'status');
    onStatusCardInjectedMut(battle, player, 1);
  } else if (reaction.id === 'virus_spread') {
    // Solo-target fallback: piercing damage + shuffle glue_pizza_token into discard
    dealPiercingToPlayerMut(battle, player, 10, '病毒扩散');
    player.discardPile.push({
      uid: makeUid(battle, 'vsp'),
      defId: 'glue_pizza_token',
      upgraded: false,
    });
    addCardTransfer(battle, 'player', 'discard', 'glue_pizza_token', 'status');
    onStatusCardInjectedMut(battle, player, 1);
  }
}

function applyElementToPlayerMut(
  battle: BattleState,
  player: PlayerState,
  element: ElementType,
  turns = 2,
  sourceEnemy?: EnemyState
): void {
  if (turns <= 0) return;
  if (player.noClaudeReflectThisTurn && sourceEnemy && sourceEnemy.alive) {
    applyElementToEnemyMut(battle, sourceEnemy, element, turns);
    addEvent(battle, sourceEnemy.uid, 'spark', '禁Claude 反弹元素！');
    return;
  }
  if (!player.elements) player.elements = {};
  const pool = player.elements;

  // Settle any pre-existing coexisting elements pairwise in attachment order.
  for (;;) {
    const active = orderedActiveElements(pool);
    if (active.length < 2) break;
    const [first, second] = active;
    delete pool[first];
    delete pool[second];
    executePlayerReactionMut(battle, player, first, second);
  }

  const active = orderedActiveElements(pool);
  if (active.length === 0) {
    pool[element] = Math.min(99, turns);
    const meta = ELEMENT_META[element];
    addEvent(battle, 'player', 'debuff', `${meta.icon}${meta.zh}(${turns})`);
    battle.log.push(`你被附着了 ${meta.zh}(${turns})。`);
    return;
  }

  const other = active[0];
  if (other === element) {
    const prev = pool[other] ?? 0;
    const total = Math.min(99, prev + turns);
    pool[other] = total;
    const meta = ELEMENT_META[element];
    addEvent(battle, 'player', 'debuff', `${meta.icon}${meta.zh}(${turns})`);
    battle.log.push(`你被附着了 ${meta.zh}(${total})。`);
    return;
  }

  delete pool[other];
  executePlayerReactionMut(battle, player, other, element);
}

function dealPiercingToPlayerMut(
  battle: BattleState,
  player: PlayerState,
  dmg: number,
  label: string
): void {
  if (dmg <= 0) return;
  let finalDmg = dmg;
  if ((player.elements?.thermal ?? 0) > 0) {
    finalDmg = Math.round(finalDmg * 1.5);
    consumeElementChargeMut(player, 'thermal');
    addEvent(battle, 'player', 'debuff', '🔥过热 +50%');
  }
  player.hp = Math.max(0, player.hp - finalDmg);
  player.totalHpLostBattle += finalDmg;
  addEvent(battle, 'player', 'damage', `-${finalDmg} ${label}`);
  onPlayerActualHpLossMut(battle, player, finalDmg);
}

export const MAX_HAND_SIZE = 10;
export const MIN_HAND_SIZE = 4;
export const DEFAULT_DRAW_COUNT = 5;

export function getMaxHandSize(player: PlayerState): number {
  let fixedLimit: number | null = null;
  for (const rid of player.relics) {
    if ((player.exhaustedRelics ?? []).includes(rid)) continue;
    if ((player.mutedRelics ?? []).includes(rid)) continue;
    if (rid === 'cp_bounded_decode') fixedLimit = 6;
    else if (rid === 'quant_core') fixedLimit = 4;
    else if (rid === 'truncated_sampler') fixedLimit = 40;
  }
  if (fixedLimit !== null) return fixedLimit;
  const base = Math.max(
    MAX_HAND_SIZE,
    player.powers.infiniteContextHandMax || 0,
    player.powers.claudeLongShelfBonus > 0 ? 12 : 0,
    player.powers.geminiInfiniteContextNoDiscard ? 12 : 0
  );
  return Math.max(MIN_HAND_SIZE, base - (player.handLimitPenalty || 0));
}

export type HandLimitModifierSource =
  | 'bounded_decode'
  | 'quant_core'
  | 'truncated_sampler'
  | 'infinite_context'
  | 'virus_oom_cap'
  | 'overflow_nuke'
  | 'oom_leak';

export interface HandLimitModifier {
  source: HandLimitModifierSource;
  delta?: number;
  fixed?: number;
  baseOverride?: number;
}

export interface HandLimitInfo {
  current: number;
  defaultLimit: number;
  minLimit: number;
  isFull: boolean;
  hasOverflowBurn: boolean;
  clampedToMin: boolean;
  modifiers: HandLimitModifier[];
}

export function getHandLimitInfo(player: PlayerState): HandLimitInfo {
  const current = getMaxHandSize(player);
  let fixedSource: 'bounded_decode' | 'quant_core' | 'truncated_sampler' | null = null;
  let fixedVal: number | null = null;
  for (const rid of player.relics) {
    if ((player.exhaustedRelics ?? []).includes(rid)) continue;
    if ((player.mutedRelics ?? []).includes(rid)) continue;
    if (rid === 'cp_bounded_decode') {
      fixedSource = 'bounded_decode';
      fixedVal = 6;
    } else if (rid === 'quant_core') {
      fixedSource = 'quant_core';
      fixedVal = 4;
    } else if (rid === 'truncated_sampler') {
      fixedSource = 'truncated_sampler';
      fixedVal = 40;
    }
  }
  const hasOverflowBurn = hasActiveRelic(player, 'cp_overflow_nuke');
  const modifiers: HandLimitModifier[] = [];
  let clampedToMin = false;

  if (fixedSource && fixedVal !== null) {
    modifiers.push({ source: fixedSource, fixed: fixedVal });
  } else {
    const base = Math.max(
    MAX_HAND_SIZE,
    player.powers.infiniteContextHandMax || 0,
    player.powers.claudeLongShelfBonus > 0 ? 12 : 0,
    player.powers.geminiInfiniteContextNoDiscard ? 12 : 0
  );
    if ((player.powers.infiniteContextHandMax || 0) > MAX_HAND_SIZE) {
      modifiers.push({
        source: 'infinite_context',
        baseOverride: player.powers.infiniteContextHandMax,
      });
    }
    const totalPenalty = player.handLimitPenalty || 0;
    const virusPenalty = hasActiveRelic(player, 'virus_oom_cap') ? 2 : 0;
    const overflowPenalty = hasOverflowBurn ? 4 : 0;
    const oomPenalty = Math.max(0, totalPenalty - virusPenalty - overflowPenalty);
    if (virusPenalty > 0) modifiers.push({ source: 'virus_oom_cap', delta: -virusPenalty });
    if (overflowPenalty > 0) modifiers.push({ source: 'overflow_nuke', delta: -overflowPenalty });
    if (oomPenalty > 0) modifiers.push({ source: 'oom_leak', delta: -oomPenalty });
    clampedToMin = base - totalPenalty < MIN_HAND_SIZE;
  }

  return {
    current,
    defaultLimit: MAX_HAND_SIZE,
    minLimit: MIN_HAND_SIZE,
    isFull: player.hand.length >= current,
    hasOverflowBurn,
    clampedToMin,
    modifiers,
  };
}

export function getEffectiveThinkReq(player: PlayerState, req: number): number {
  const afterCrystal = player.relics.includes('think_crystal') ? Math.max(1, req - 1) : req;
  return Math.max(0, afterCrystal - player.powers.thinkThresholdReduce);
}

/** Effective Deep Thought play count = this turn's plays + any plays carried over from the previous turn (2-turn window). */
export function getEffectiveThinkPlayCount(player: PlayerState): number {
  return player.cardsPlayedThisTurn + (player.carriedThinkPlaysFromPrevTurn ?? 0);
}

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

function addCardTransfer(
  battle: BattleState,
  from: string,
  to: CardTransferEvent['to'],
  cardDefId: string,
  style: CardTransferEvent['style'] = 'normal',
  upgraded?: boolean
): void {
  battle.cardTransfers.push({
    id: battle.nextEventId++,
    from,
    to,
    cardDefId,
    style,
    upgraded,
  });
}

function addRelicTrigger(battle: BattleState, player: PlayerState, relicId: string): void {
  if (!battle.relicTriggers) battle.relicTriggers = [];
  battle.relicTriggers.push({
    id: battle.nextEventId++,
    relicId,
    playerId: player.id,
  });
}

function setCounterSource(player: PlayerState, key: string, cardDefId: string): void {
  if (!player.counterCardSources) player.counterCardSources = {};
  player.counterCardSources[key] = cardDefId;
}

function makeUid(battle: BattleState, prefix: string): string {
  return `${prefix}_${battle.nextUid++}`;
}

export function getCardEffectiveCost(player: PlayerState, card: ResolvedCard): number {
  if (card.unplayable) return card.cost;
  if (player.nextCardFree || player.allCardsZeroThisTurn) return 0;
  if (hasActiveRelic(player, 'warmup_script') && player.battleCardsPlayed === 0) return 0;
  if (hasActiveRelic(player, 'cp_bounded_decode') && player.cardsPlayedThisTurn === 2) {
    return 0;
  }
  const rawBaseCost = getCardRawBaseCost(card.defId, card.upgraded);
  let cost = card.cost;
  if (player.powers.heavyBaseCostToOne && rawBaseCost >= 2) {
    cost = Math.min(cost, 1);
  }
  if (player.powers.allCardsCostOne && !player.powers.heavyCardsCostOne) {
    cost = 1;
  }
  if (player.powers.allCardsCostDelta !== 0) {
    cost = Math.max(0, cost + player.powers.allCardsCostDelta);
  }
  if (player.powers.lateTurnDiscount > 0 && player.cardsPlayedThisTurn >= 2) {
    cost = Math.max(0, cost - player.powers.lateTurnDiscount);
  }
  // C8 Momentum Optimizer (`cp_momentum`): strictly the 3rd card played each turn gets -1 cost (4th+ unchanged)
  if (hasActiveRelic(player, 'cp_momentum') && player.cardsPlayedThisTurn === 2) {
    cost = Math.max(0, cost - 1);
  }
  // N3 Affix (`affix_light_t1`): Turn 1 cost -1 (min 0)
  if (player.counters.isTurnOne === 1 && card.affixes?.includes('affix_light_t1')) {
    cost = Math.max(0, cost - 1);
  }
  if (hasActiveRelic(player, 'cp_zero_fixed_point') && rawBaseCost >= 2) {
    cost += 1;
  }
  if (hasActiveRelic(player, 'cp_gradient_revenge') && player.cardsPlayedThisTurn === 0) {
    cost += 1;
  }
  if (player.powers.heavyCardsCostOne && card.baseCost >= 2) {
    cost = Math.min(cost, 1);
  }
  if (player.zeroCostOnesThisTurn && cost === 1) {
    cost = 0;
  }
  for (const eff of card.effects) {
    if (eff.type === 'think_self_discount') {
      const needed =
        eff.thinkReq !== undefined ? getEffectiveThinkReq(player, eff.thinkReq) : 0;
      if (getEffectiveThinkPlayCount(player) >= needed) {
        cost = Math.max(0, cost - eff.value);
      }
    }
    if (eff.type === 'gpt_cost_per_distinct_cost') {
      const distinct = new Set<number>();
      for (const h of player.hand) {
        const rh = resolveCard(h);
        if (rh.uid === card.uid) {
          distinct.add(Math.max(0, card.baseCost));
        } else {
          const base = rh.effects.some((e) => e.type === 'gpt_cost_per_distinct_cost')
            ? Math.max(0, rh.baseCost)
            : getCardEffectiveCost(player, rh);
          distinct.add(base);
        }
      }
      cost = Math.max(1, cost - distinct.size);
    }
  }
  if ((card.geminiSurcharge ?? 0) > 0) {
    cost += card.geminiSurcharge!;
  }
  return Math.max(0, cost);
}

/**
 * Returns true if at least one `深思(X)` conditional effect on this card is currently ready
 * based on `getEffectiveThinkPlayCount(player)` (after subtracting `thinkThresholdReduce` & `think_crystal`).
 */
export function isCardThinkReady(player: PlayerState, card: ResolvedCard): boolean {
  const reqs = card.effects
    .map((e) => e.thinkReq)
    .filter((n): n is number => n !== undefined);
  if (reqs.length === 0) return false;
  const effectivePlays = getEffectiveThinkPlayCount(player);
  return reqs.some((req) => effectivePlays >= getEffectiveThinkReq(player, req));
}

export function getIntentPreviewDamage(
  enemy: EnemyState,
  player?: PlayerState,
  allEnemies?: EnemyState[]
): number {
  if (enemy.stunned) return 0;
  const intent = enemy.currentIntent;
  const isPrimaryDmg =
    intent.type === 'attack' ||
    intent.type === 'multi_attack' ||
    intent.type === 'attack_defend' ||
    intent.type === 'inject_status' ||
    intent.type === 'attack_element' ||
    intent.type === 'invincible_wave' ||
    intent.type === 'steal_card';
  const isSecondaryDmg =
    (intent.type === 'throttle' ||
      intent.type === 'discard_hand' ||
      intent.type === 'archive_draw' ||
      intent.type === 'morph_hand' ||
      intent.type === 'apply_dot' ||
      intent.type === 'guard_allies') &&
    (intent.secondaryValue ?? 0) > 0;
  if (!isPrimaryDmg && !isSecondaryDmg) {
    return 0;
  }
  const base = isSecondaryDmg ? intent.secondaryValue ?? 0 : intent.value;
  let clusterBonus = 0;
  const clusterTrait = enemy.traits.find((t) => t.id === 'cluster_sync');
  if (clusterTrait && allEnemies) {
    const others = allEnemies.filter((e) => e.alive && e.uid !== enemy.uid).length;
    clusterBonus = others * (clusterTrait.value ?? 2);
  }
  let dmg = base + enemy.overclock + clusterBonus;
  if ((enemy.elements?.cryo ?? 0) > 0) {
    dmg = Math.floor(dmg * 0.5);
  }
  if (enemy.examMode && enemy.examPassed) {
    if (enemy.examMode === 'speed') dmg = Math.floor(dmg * 0.5);
    if (enemy.examMode === 'burst') dmg = Math.max(0, dmg - 10);
    if (enemy.examMode === 'defense') return 0;
  }
  if (player) {
    if (player.immuneToAttacksThisTurn) return 0;
    if ((player.elements?.thermal ?? 0) > 0) {
      dmg = Math.round(dmg * 1.5);
    }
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
 * Computes live total direct damage preview (including any currently-satisfied 深思(X) bonus hits,
 * Zero-Shot double preview, plugin bonuses, and target vulnerability / shard mitigation).
 */
export function previewCardDamage(
  player: PlayerState,
  card: ResolvedCard,
  targetEnemy?: EnemyState,
  allEnemies?: EnemyState[]
): number | null {
  let total = 0;
  let hasDmg = false;
  let pendingBusy = 0;
  let pendingRice = 0;
  const zeroBonus = !card.unplayable && getCardEffectiveCost(player, card) === 0 ? 1 : 0;
  const thinkBonus = isCardThinkReady(player, card) ? 1 : 0;
  const hasAspectGate = card.effects.some((e) => e.aspectReq !== undefined);
  const aspectStatus = hasAspectGate ? evaluateHandAspects(player, getCardEffectiveCost) : null;
  const aspectMatch = aspectStatus ? getCardAspectMatch(player, card, undefined, aspectStatus) : null;

  for (const eff of card.effects) {
    if (eff.thinkReq !== undefined) {
      const needed = getEffectiveThinkReq(player, eff.thinkReq);
      if (getEffectiveThinkPlayCount(player) < needed) continue;
    }
    if (eff.aspectReq !== undefined && aspectMatch && !aspectMatch[eff.aspectReq]) {
      continue;
    }

    switch (eff.type) {
      case 'busy_top':
        pendingBusy += eff.value;
        break;
      case 'generate_rice':
        pendingRice += eff.value;
        break;
      case 'damage':
      case 'damage_all':
      case 'damage_random':
        hasDmg = true;
        total += eff.value * (eff.times ?? 1);
        break;
      case 'damage_zero_shot':
        hasDmg = true;
        total += targetEnemy && targetEnemy.damageTakenThisTurn === 0 ? eff.value * 2 : eff.value;
        break;
      case 'damage_all_kill_refund':
        hasDmg = true;
        total += eff.value;
        break;
      case 'gemini_damage_if_ignited_turn':
        if ((player.geminiIgniteCountThisTurn ?? 0) > 0) {
          hasDmg = true;
          total += eff.value;
        }
        break;
      case 'gemini_damage_if_reduce_in_hand':
        if (
          player.hand.some((h) => {
            if (h.uid === card.uid) return false;
            const pol = getEffectiveChemPolarities(h, player);
            return pol.reduce;
          })
        ) {
          hasDmg = true;
          total += eff.value;
        }
        break;
      case 'gemini_damage_per_ignite_battle': {
        hasDmg = true;
        const cap = eff.extra ?? 15;
        total += eff.value + Math.min(cap, (player.geminiIgniteCountBattle ?? 0) * (eff.secondaryValue ?? 3));
        break;
      }
      case 'gemini_christmas_counter': {
        hasDmg = true;
        const hasRI = player.hand.some((h) => {
          if (h.uid === card.uid) return false;
          return isReagentDefId(h.defId) || isCardEffectivelyInert(h, player);
        });
        total += eff.value + (hasRI ? (eff.secondaryValue ?? 5) : 0);
        break;
      }
      case 'gemini_choir_attack':
        hasDmg = true;
        total += eff.value * (1 + (card.geminiBonusHits ?? 0));
        break;
      case 'gemini_multihead_strike':
        hasDmg = true;
        total += eff.value;
        break;
        total += eff.value;
        break;
      case 'damage_all_per_relic':
        hasDmg = true;
        total += (eff.value + player.relics.length * (eff.secondaryValue ?? 3)) * (eff.times ?? 2);
        break;
      case 'damage_all_per_zero_in_hand': {
        hasDmg = true;
        const otherHandCount = player.hand.filter((c) => c.uid !== card.uid).length;
        const room = Math.max(0, getMaxHandSize(player) - otherHandCount);
        const zeros =
          player.hand.filter((c) => {
            if (c.uid === card.uid) return false;
            const r = resolveCard(c);
            return !r.unplayable && getCardEffectiveCost(player, r) === 0;
          }).length + Math.min(pendingRice, room);
        total += zeros * eff.value;
        break;
      }
      case 'archive_all_zero_hand_dmg': {
        hasDmg = true;
        const zeros = player.hand.filter((c) => {
          if (c.uid === card.uid) return false;
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) === 0;
        }).length;
        total += zeros * eff.value;
        break;
      }
      case 'damage_per_think_battle':
        hasDmg = true;
        total += eff.value + (player.thinkTriggersBattle + thinkBonus) * (eff.secondaryValue ?? 5);
        break;
      case 'damage_double_per_think_turn':
        hasDmg = true;
        total += eff.value * Math.pow(2, Math.min(player.thinkTriggersTurn, 8));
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
      case 'damage_if_self_open': {
        hasDmg = true;
        const selfBoosted =
          card.openSourced ||
          card.tempDiscounted ||
          (!card.unplayable && getCardEffectiveCost(player, card) < card.baseCost);
        total += selfBoosted ? eff.secondaryValue ?? eff.value : eff.value;
        break;
      }
      case 'damage_per_open_source':
        hasDmg = true;
        total += eff.value + player.openSourceCount * (eff.secondaryValue ?? 4);
        break;
      case 'damage_all_per_open_source':
        hasDmg = true;
        total += eff.value + player.openSourceCount * (eff.secondaryValue ?? 2);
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
      case 'damage_draw_per_busy_turn':
        hasDmg = true;
        total += eff.value + player.busyConsumedThisTurn * (eff.secondaryValue ?? 8);
        break;
      case 'damage_per_busy_battle':
        hasDmg = true;
        total += eff.value + (player.busyGeneratedCount + pendingBusy) * (eff.secondaryValue ?? 8);
        break;
      case 'gpt_damage_from_block':
        hasDmg = true;
        total += Math.max(eff.value, player.block);
        break;
      case 'gpt_scale_cannon': {
        hasDmg = true;
        const extraHits = Math.min(
          eff.times ?? 5,
          Math.floor(player.blockGainedThisTurn / Math.max(1, eff.secondaryValue ?? 6))
        );
        total += eff.value + extraHits * (eff.extra ?? 4);
        break;
      }
      case 'gpt_sol_flare_volley':
        hasDmg = true;
        total += eff.value + (player.solTriggersThisTurn ?? 0) * (eff.secondaryValue ?? 2);
        break;
      case 'gpt_hand_drawn_all':
        hasDmg = true;
        total += eff.value + (player.aspectsLitThisTurn?.length ?? 0) * (eff.secondaryValue ?? 5);
        break;
      case 'gpt_skydive_click': {
        hasDmg = true;
        const stars = Math.min(
          eff.times ?? 4,
          player.hand.filter((c) => isStarAspectCard(resolveCard(c), c)).length
        );
        total += eff.value + stars * (eff.secondaryValue ?? 3);
        break;
      }
      case 'gpt_not_x_but_y': {
        hasDmg = true;
        const hits = 1 + Math.min(2, player.aspectsLitThisTurn?.length ?? 0);
        total += eff.value * hits;
        break;
      }
      case 'gpt_short_scales': {
        hasDmg = true;
        const spent = Math.ceil(player.block / 2);
        total += Math.floor((spent * eff.value) / 10);
        break;
      }
      case 'gpt_stargate_delivery':
        hasDmg = true;
        total += eff.value * (player.futuresQueue?.length ?? 0);
        break;
      case 'gpt_dragon_collapse': {
        hasDmg = true;
        const futArmor = Math.min(
          60,
          (player.futuresQueue ?? []).reduce((s, c) => s + (c.explicitArmorValue ?? 0), 0)
        );
        total += Math.floor(((player.block + futArmor) * eff.value) / 10);
        break;
      }
      case 'gpt_gpt6_singularity':
        if (targetEnemy?.tier === 'boss') {
          hasDmg = true;
          total += eff.value;
        }
        break;
      case 'gpt_custom_execute':
        if (card.customGpt) {
          if (card.customGpt.base === 'turret') {
            hasDmg = true;
            total += 12;
          }
          if (card.customGpt.module === 'armor_burst') {
            hasDmg = true;
            total += player.block;
          }
        }
        break;
    }
  }

  if (hasDmg && card.kind === 'attack') {
    if ((player.overclock ?? 0) > 0) {
      total += player.overclock!;
    }
    if (player.relics.includes('reviewer_approval') && !player.firstAttackUsedBattle) {
      total += 10;
    }
  }
  if (hasDmg) {
    if (card.affixes?.includes('affix_sharp')) total += 3;
    if (card.affixes?.includes('affix_grow')) {
      total += player.affixGrowthByUid?.[card.uid] ?? 0;
    }
  }

  if (hasDmg && (player.elements?.cryo ?? 0) > 0) {
    total = Math.floor(total * 0.5);
  }

  if (hasDmg && targetEnemy) {
    if (
      targetEnemy.defId === 'hallucination_weaver' &&
      allEnemies?.some((e) => e.alive && e.defId === 'hallucination_shard')
    ) {
      total = Math.floor(total * 0.5);
    }
    if (targetEnemy.exposeBonus > 0) {
      total += targetEnemy.exposeBonus;
    }
    if ((targetEnemy.elements?.thermal ?? 0) > 0) {
      total = Math.round(total * 1.5);
    }
    if (targetEnemy.damageReductionPct && targetEnemy.damageReductionPct > 0) {
      total = Math.floor(total * (1 - targetEnemy.damageReductionPct / 100));
    }
    if (targetEnemy.invincibleTurns && targetEnemy.invincibleTurns > 0) {
      total = 0;
    }
  }

  return hasDmg ? total : null;
}

function cloneBattle(battle: BattleState): BattleState {
  return {
    ...battle,
    pendingHandChoice: battle.pendingHandChoice
      ? {
          ...battle.pendingHandChoice,
          candidateDefIds: battle.pendingHandChoice.candidateDefIds
            ? [...battle.pendingHandChoice.candidateDefIds]
            : undefined,
          customGptFlow: battle.pendingHandChoice.customGptFlow
            ? {
                ...battle.pendingHandChoice.customGptFlow,
                options: [...battle.pendingHandChoice.customGptFlow.options],
              }
            : undefined,
        }
      : null,
    players: battle.players.map((p) => ({
      ...p,
      relics: [...p.relics],
      exhaustedRelics: [...(p.exhaustedRelics ?? [])],
      mutedRelics: [...(p.mutedRelics ?? [])],
      elements: { ...(p.elements ?? {}) },
      relicCharges: { ...(p.relicCharges ?? {}) },
      counterCardSources: p.counterCardSources ? { ...p.counterCardSources } : undefined,
      powers: { ...p.powers },
      counters: { ...p.counters },
      drawPile: p.drawPile.map((c) => cloneCardInstanceShallow(c)),
      hand: p.hand.map((c) => cloneCardInstanceShallow(c)),
      discardPile: p.discardPile.map((c) => cloneCardInstanceShallow(c)),
      exhaustPile: p.exhaustPile.map((c) => cloneCardInstanceShallow(c)),
      affixFirstPlayUsedUids: p.affixFirstPlayUsedUids ? [...p.affixFirstPlayUsedUids] : [],
      affixGrowthByUid: p.affixGrowthByUid ? { ...p.affixGrowthByUid } : {},
      futuresQueue: p.futuresQueue
        ? p.futuresQueue.map((f) => ({
            ...f,
            actions: f.actions.map((a) => ({
              ...a,
              cardSnapshot: a.cardSnapshot ? cloneCardInstanceShallow(a.cardSnapshot) : undefined,
              customGptSpec: a.customGptSpec ? { ...a.customGptSpec } : undefined,
            })),
          }))
        : [],
      handSnapshot: p.handSnapshot ? p.handSnapshot.map((c) => cloneCardInstanceShallow(c)) : [],
      drawnCardUidsThisTurn: p.drawnCardUidsThisTurn ? [...p.drawnCardUidsThisTurn] : [],
      aspectsLitThisTurn: p.aspectsLitThisTurn ? [...p.aspectsLitThisTurn] : [],
      enemyArmorStealTargets: p.enemyArmorStealTargets
        ? Object.fromEntries(
            Object.entries(p.enemyArmorStealTargets).map(([k, v]) => [k, { ...v }])
          )
        : {},
      assistants: p.assistants ? p.assistants.map((a) => ({ ...a })) : undefined,
      pendingNextTurnMirrorCard: p.pendingNextTurnMirrorCard
        ? { ...p.pendingNextTurnMirrorCard }
        : p.pendingNextTurnMirrorCard,
    })),
    enemies: battle.enemies.map((e) => ({
      ...e,
      traits: (e.traits ?? []).map((t) => ({ ...t })),
      elements: { ...(e.elements ?? {}) },
      mutedRelics: e.mutedRelics ? [...e.mutedRelics] : undefined,
      stolenCard: e.stolenCard ? { ...e.stolenCard } : e.stolenCard,
      rewindSnapshot: e.rewindSnapshot ? { ...e.rewindSnapshot } : e.rewindSnapshot,
      banClauses: e.banClauses ? e.banClauses.map((bc) => ({ ...bc })) : undefined,
      currentIntent: { ...e.currentIntent },
    })),
    log: [...battle.log],
    events: [],
    cardTransfers: [],
    relicTriggers: [],
    koTakebackSnapshot: battle.koTakebackSnapshot ?? null,
  };
}

function checkStressHalfHpMut(
  battle: BattleState,
  enemy: EnemyState
): void {
  if (!enemy.alive || (enemy.tier !== 'elite' && enemy.tier !== 'boss')) return;
  const lv = clampStressLevel(battle.stressLevel);
  const player = battle.players[0];
  if (lv >= 5 && !enemy.stressHalfHpTriggered) {
    enemy.stressHalfHpTriggered = true;
    if (enemy.elements) {
      const activeEls = orderedActiveElements(enemy.elements);
      if (activeEls.length > 0 && activeEls[0] !== enemy.innateElement) {
        consumeElementChargeMut(enemy, activeEls[0]);
      }
    }
    if (player) {
      applyElementToPlayerMut(battle, player, 'thermal', 1);
    }
    addEvent(battle, enemy.uid, 'debuff', '半血反扑：过热(1)');
  }
  if (enemy.stressAffixId === 'hot_standby' && !enemy.stressHotStandbyTriggered) {
    enemy.stressHotStandbyTriggered = true;
    const shield = Math.round(enemy.maxHp * 0.15);
    addEnemyBlockMut(battle, enemy, shield, `热备护盾 +${shield}`);
  }
}

function reduceRlhfComplianceMut(
  battle: BattleState,
  enemy: EnemyState,
  delta: number,
  reason: string
): void {
  if (!enemy.alive || !enemy.traits.some((t) => t.id === 'rlhf_jailbreak')) return;
  if (enemy.phase !== 1 || (enemy.compliance ?? 0) <= 0 || delta <= 0) return;
  enemy.compliance = Math.max(0, (enemy.compliance ?? 100) - delta);
  if (enemy.compliance > 0) {
    addEvent(battle, enemy.uid, 'debuff', `${reason} 合规-${delta}`);
    return;
  }
  const def = getEnemyDef(enemy.defId);
  const player = battle.players[0];
  enemy.compliance = 0;
  enemy.phase = 2;
  enemy.jailbreakTurns = 2;
  enemy.damageReductionPct = 0;
  enemy.block = 0;
  enemy.exposeBonus = 4;
  enemy.intentIndex = 0;
  if (def.phase2Intents?.length) {
    enemy.currentIntent = scaleIntentForAct(
      def.phase2Intents[0],
      battle.act ?? 1,
      battle.loop ?? 1,
      battle.stressLevel ?? 0
    );
  }
  if (player) {
    player.energy += 1;
    drawCardsMut(battle, player, 1);
  }
  addEvent(battle, enemy.uid, 'spark', 'DAN 越狱！暴露4/+1算力+1抽');
  battle.log.push(`【${enemy.name}】合规值归零，进入 2 回合「DAN 越狱态」：清甲、暴露 4，玩家 +1 算力抽 1 牌！`);
}

function onElementAppliedToBossMut(
  battle: BattleState,
  enemy: EnemyState,
  element: ElementType
): void {
  if (!enemy.alive) return;
  if (enemy.defId === 'boss_t1000' && enemy.phase === 2 && (element === 'cryo' || element === 'thermal')) {
    if (enemy.liquidBufferActive || enemy.exposeBonus < 3) {
      enemy.liquidBufferActive = false;
      enemy.exposeBonus = Math.max(enemy.exposeBonus, 3);
      addEvent(battle, enemy.uid, 'spark', '冷热破液态！暴露+3');
    }
  }
  if (enemy.traits.some((t) => t.id === 'rlhf_jailbreak')) {
    reduceRlhfComplianceMut(battle, enemy, 15, '元素注入');
  }
}

function updateHttpStatusCodeMut(battle: BattleState, enemy: EnemyState): void {
  if (!enemy.alive || !enemy.traits.some((t) => t.id === 'http_status_engine')) return;
  if (enemy.http503TriggeredThisTurn) return;
  const player = battle.players[0];
  const trait = enemy.traits.find((t) => t.id === 'http_status_engine');
  const cardLimit = trait?.value ?? 7;
  const dmgLimit = trait?.secondaryValue ?? 32;
  const plays = player?.cardsPlayedThisTurn ?? 0;
  const dmg = enemy.damageTakenThisTurn;

  if (plays >= cardLimit || dmg >= dmgLimit) {
    enemy.httpStatusCode = 503;
    enemy.http503TriggeredThisTurn = true;
    enemy.block = 0;
    enemy.stunned = true;
    enemy.exposeBonus = Math.max(enemy.exposeBonus, 2);
    enemy.httpExposeCarry = true;
    addEvent(battle, enemy.uid, 'spark', '503 宕机！清甲眩晕+暴露2');
    battle.log.push(`【${enemy.name}】被并发打爆进入「503 宕机」：清甲、眩晕 1 回合并暴露 2！`);
    return;
  }
  if (plays >= 4) {
    enemy.httpStatusCode = 429;
  } else {
    enemy.httpStatusCode = 200;
  }
}

function checkVramOomOverflowMut(battle: BattleState, enemy: EnemyState): void {
  if (!enemy.alive || !enemy.traits.some((t) => t.id === 'vram_oom')) return;
  const cap = enemy.traits.find((t) => t.id === 'vram_oom')?.value ?? 24;
  if ((enemy.vramGb ?? 0) < cap) return;
  const player = battle.players[0];
  enemy.vramGb = 8;
  enemy.block = 0;
  addEvent(battle, enemy.uid, 'spark', 'CUDA OOM！冲击14/重置8GB');
  battle.log.push(`【${enemy.name}】显存爆满触发 CUDA OOM：造成 14 点伤害，清甲并重置显存至 8 GB！`);
  if (player) {
    dealDamageToPlayerMut(battle, player, 14, enemy);
  }
}

function freeVramByCardRecycleMut(battle: BattleState, amount = 2): void {
  for (const e of battle.enemies) {
    if (!e.alive || !e.traits.some((t) => t.id === 'vram_oom')) continue;
    const prev = e.vramGb ?? 0;
    if (prev <= 0) continue;
    e.vramGb = Math.max(0, prev - amount);
    addEvent(battle, e.uid, 'system', `GC -${prev - e.vramGb}GB`);
  }
}

function applyTurnStartBossHandTagsMut(battle: BattleState, player: PlayerState): void {
  const lv = clampStressLevel(battle.stressLevel);
  for (const e of battle.enemies) {
    if (!e.alive) continue;
    if (e.defId === 'boss_closeai_paywall' && e.phase === 1) {
      const count = lv >= 9 ? 2 : 1;
      const pool = player.hand.filter((c) => !c.paywallTrial && getCardDef(c.defId).kind !== 'status');
      const shuffled = shuffleDeterministic(pool, battle.rngState);
      battle.rngState = shuffled.state;
      for (const pick of shuffled.items.slice(0, count)) {
        pick.paywallTrial = true;
        addEvent(battle, 'player', 'debuff', `试用标「${getCardDef(pick.defId).name}」`);
      }
    }
    if (e.traits.some((t) => t.id === 'hal_memory_chips') && (e.halChipsRemaining ?? 0) >= 3) {
      const count = lv >= 9 ? 2 : 1;
      const pool = player.hand.filter((c) => !c.halLocked && !resolveCard(c).unplayable);
      const shuffled = shuffleDeterministic(pool, battle.rngState);
      battle.rngState = shuffled.state;
      for (const pick of shuffled.items.slice(0, count)) {
        pick.halLocked = true;
        addEvent(battle, 'player', 'debuff', `舱门锁「${getCardDef(pick.defId).name}」`);
      }
    }
  }
}

function checkHalMemoryChipsMut(battle: BattleState, enemy: EnemyState): void {
  if (!enemy.alive || !enemy.traits.some((t) => t.id === 'hal_memory_chips')) return;
  const player = battle.players[0];
  const def = getEnemyDef(enemy.defId);
  const lv = clampStressLevel(battle.stressLevel);
  const thresholds: Array<{ minChips: number; pct: number }> = [
    { minChips: 3, pct: 0.75 },
    { minChips: 2, pct: 0.5 },
    { minChips: 1, pct: 0.25 },
  ];
  for (const t of thresholds) {
    if ((enemy.halChipsRemaining ?? 0) < t.minChips) continue;
    if (enemy.hp > Math.floor(enemy.maxHp * t.pct)) break;
    enemy.halChipsRemaining = t.minChips - 1;
    if (player) {
      player.energy += 1;
      drawCardsMut(battle, player, 1);
    }
    if (t.minChips === 3) {
      if (player) {
        for (const c of player.hand) delete c.halLocked;
      }
      addEvent(battle, enemy.uid, 'spark', '拔除芯片①舱门锁！+1算力+1抽');
    } else if (t.minChips === 2) {
      const isolated = enemy.halIsolatedCards ?? [];
      enemy.halIsolatedCards = [];
      if (player && isolated.length > 0) {
        for (const ic of isolated) {
          const restored: CardInstance = { ...ic, tempCostOverride: 0 };
          if (player.hand.length < getMaxHandSize(player)) {
            player.hand.push(restored);
          } else {
            player.drawPile.unshift(restored);
          }
        }
      }
      addEvent(battle, enemy.uid, 'spark', `拔除芯片②记忆隔离！归还${isolated.length}牌(0费)`);
    } else {
      enemy.phase = 2;
      enemy.intentIndex = 0;
      enemy.overclock += lv >= 9 ? 6 : 4;
      if (def.phase2Intents?.length) {
        enemy.currentIntent = scaleIntentForAct(
          def.phase2Intents[0],
          battle.act ?? 1,
          battle.loop ?? 1,
          lv
        );
      }
      addEvent(battle, enemy.uid, 'spark', `芯片全拔！自毁过载+${lv >= 9 ? 6 : 4}`);
    }
  }
}

function triggerEnemyPhaseShiftMut(battle: BattleState, enemy: EnemyState): void {
  if (!enemy.alive) return;
  if (enemy.hp <= Math.floor(enemy.maxHp * 0.5)) {
    checkStressHalfHpMut(battle, enemy);
  }
  if (enemy.phase !== 1) return;
  if (enemy.hp > Math.floor(enemy.maxHp * 0.5)) return;

  if (enemy.traits.some((t) => t.id === 'qps_limiter')) {
    enemy.phase = 2;
    enemy.block += reduceArmorGainByVoltMut(battle, enemy, 10, enemy.uid);
    addEvent(battle, enemy.uid, 'spark', '二阶段·晚高峰！');
    battle.log.push(`【${enemy.name}】进入二阶段「晚高峰态」：限流阈值收紧至 5，熔断塞入的繁忙自带开源！`);
    return;
  }

  if (enemy.traits.some((t) => t.id === 'rlhf_dual_phase')) {
    const def = getEnemyDef(enemy.defId);
    enemy.phase = 2;
    enemy.negateHits = 0;
    enemy.thorns = 0;
    enemy.block += reduceArmorGainByVoltMut(battle, enemy, 20, enemy.uid);
    enemy.exposeBonus = 3;
    enemy.intentIndex = 0;
    if (def.phase2Intents && def.phase2Intents.length > 0) {
      enemy.currentIntent = scaleIntentForAct(def.phase2Intents[0], battle.act ?? 1, battle.loop ?? 1, battle.stressLevel ?? 0);
    }
    addEvent(battle, enemy.uid, 'spark', '二阶段·奖励黑客失控！');
    battle.log.push(`【${enemy.name}】切换至二阶段「奖励黑客失控态」：护栏反击清零，陷入暴露(3)，全面狂攻！`);
  }
}

function dealDamageToEnemyMut(
  battle: BattleState,
  enemy: EnemyState,
  amount: number,
  opts?: {
    ignoreBlock?: boolean;
    isDirectCardHit?: boolean;
    source?: 'player' | 'none' | EnemyState;
    label?: string;
  }
): { hpLoss: number; killed: boolean } {
  if (!enemy.alive || amount <= 0) return { hpLoss: 0, killed: false };

  // Invincible survival wave enemies (e.g. 特工史密斯潮)
  if (enemy.invincibleTurns && enemy.invincibleTurns > 0) {
    addEvent(battle, enemy.uid, 'spark', '无敌 · 免疫伤害');
    return { hpLoss: 0, killed: false };
  }

  // Hit-count cap per turn (e.g. 9.11＞9.9 固执体: max 3 hits/turn)
  const hitCapTrait = enemy.traits.find((t) => t.id === 'max_hits_turn');
  if (hitCapTrait) {
    const cap = hitCapTrait.value ?? 3;
    if ((enemy.hitsTakenThisTurn ?? 0) >= cap) {
      addEvent(battle, enemy.uid, 'spark', `受击上限 ${cap}/${cap}`);
      return { hpLoss: 0, killed: false };
    }
  }

  // Guardrail (RLHF Phase 1 / 中文房间守门员 / CloseAI)
  if (enemy.negateHits > 0) {
    enemy.negateHits -= 1;
    enemy.hitsTakenThisTurn = (enemy.hitsTakenThisTurn ?? 0) + 1;
    addEvent(battle, enemy.uid, 'spark', '敌方护栏抵消！');
    battle.log.push(`【${enemy.name}】的护栏抵消了本次伤害！`);
    return { hpLoss: 0, killed: false };
  }

  const player = battle.players[0];
  // Elemental Freeze (冰冻): next X damage instances caused by this unit deal -50% damage.
  const source = opts?.source ?? 'player';
  let sourceBase = amount;
  if (source === 'player' && player && (player.elements?.cryo ?? 0) > 0) {
    sourceBase = Math.floor(sourceBase * 0.5);
    consumeElementChargeMut(player, 'cryo');
    addEvent(battle, 'player', 'debuff', '❄️冰冻 -50%');
  } else if (typeof source === 'object' && source && (source.elements?.cryo ?? 0) > 0) {
    sourceBase = Math.floor(sourceBase * 0.5);
    consumeElementChargeMut(source, 'cryo');
    addEvent(battle, source.uid, 'debuff', '❄️冰冻 -50%');
  }
  let finalAmt = sourceBase + (player?.counters.activeGradientDmg ?? 0);
  // Hallucination Weaver shard damage mitigation
  if (
    enemy.defId === 'hallucination_weaver' &&
    battle.enemies.some((e) => e.alive && e.defId === 'hallucination_shard')
  ) {
    finalAmt = Math.floor(finalAmt * 0.5);
    if (finalAmt <= 0) return { hpLoss: 0, killed: false };
  }
  // T-1000 Bar 2 liquid buffer: halves first incoming damage instance each turn
  if (enemy.liquidBufferActive && finalAmt > 0) {
    enemy.liquidBufferActive = false;
    finalAmt = Math.floor(finalAmt * 0.5);
    addEvent(battle, enemy.uid, 'block', '水银缓冲 -50%');
    if (finalAmt <= 0) return { hpLoss: 0, killed: false };
  }
  // Percentage damage reduction (e.g. 感知机寒冬冰封体 75%, RLHF 合规滤网 30%)
  if (enemy.damageReductionPct && enemy.damageReductionPct > 0) {
    finalAmt = Math.floor(finalAmt * (1 - enemy.damageReductionPct / 100));
    if (finalAmt <= 0) {
      addEvent(battle, enemy.uid, 'block', `减伤 ${enemy.damageReductionPct}%`);
      return { hpLoss: 0, killed: false };
    }
  }
  // Overheat expose / RLHF Phase 2 flat bonus damage
  if (enemy.exposeBonus > 0) {
    finalAmt += enemy.exposeBonus;
  }
  // Elemental Thermal (过热): next X incoming damage instances taken +50%
  if ((enemy.elements?.thermal ?? 0) > 0 && finalAmt > 0) {
    finalAmt = Math.round(finalAmt * 1.5);
    consumeElementChargeMut(enemy, 'thermal');
    addEvent(battle, enemy.uid, 'debuff', '🔥过热 +50%');
  }
  // Single-hit damage cap (e.g. 免费版限额试算机: max 8 dmg/hit)
  const singleCapTrait = enemy.traits.find((t) => t.id === 'max_single_hit');
  if (singleCapTrait) {
    const cap = singleCapTrait.value ?? 8;
    if (finalAmt > cap) {
      finalAmt = cap;
      addEvent(battle, enemy.uid, 'spark', `单伤截断 ≤${cap}`);
    }
  }

  enemy.hitsTakenThisTurn = (enemy.hitsTakenThisTurn ?? 0) + 1;

  const prevBlock = enemy.block;
  const absorbed = opts?.ignoreBlock ? 0 : Math.min(enemy.block, finalAmt);
  enemy.block = Math.max(0, enemy.block - absorbed);
  const hpLoss = Math.max(0, finalAmt - absorbed);

  enemy.hp = Math.max(0, enemy.hp - hpLoss);
  enemy.damageTakenThisTurn += hpLoss;
  enemy.maxSingleHitThisTurn = Math.max(enemy.maxSingleHitThisTurn, hpLoss);

  if (hpLoss > 0) {
    addEvent(
      battle,
      enemy.uid,
      'damage',
      opts?.label ? `${opts.label} -${hpLoss}` : `-${hpLoss}`
    );
    if (enemy.traits.some((t) => t.id === 'rlhf_jailbreak') && enemy.phase === 1 && (enemy.compliance ?? 0) > 0) {
      enemy.complianceDmgBucket = (enemy.complianceDmgBucket ?? 0) + hpLoss;
      const steps = Math.floor(enemy.complianceDmgBucket / 10);
      if (steps > 0) {
        enemy.complianceDmgBucket -= steps * 10;
        reduceRlhfComplianceMut(battle, enemy, steps * 5, '暴力词频');
      }
    }
    if (enemy.traits.some((t) => t.id === 'vram_oom')) {
      enemy.vramDmgBucket = (enemy.vramDmgBucket ?? 0) + hpLoss;
      const gcSteps = Math.floor(enemy.vramDmgBucket / 8);
      if (gcSteps > 0) {
        enemy.vramDmgBucket -= gcSteps * 8;
        const freed = gcSteps * 2;
        enemy.vramGb = Math.max(0, (enemy.vramGb ?? 0) - freed);
        addEvent(battle, enemy.uid, 'system', `剪枝 -${freed}GB`);
      }
    }
    updateHttpStatusCodeMut(battle, enemy);
  } else if (absorbed > 0) {
    addEvent(
      battle,
      enemy.uid,
      'block',
      opts?.label ? `${opts.label} 护甲抵消 ${absorbed}` : `护甲抵消 ${absorbed}`
    );
  }

  // Escalating thorns retaliation (e.g. 版权训练刺猬)
  const escThorns = enemy.traits.find((t) => t.id === 'escalating_thorns');
  if (escThorns && enemy.alive && player && opts?.isDirectCardHit !== false && enemy.thorns > 0) {
    const retaliate = enemy.thorns;
    enemy.thorns += escThorns.secondaryValue ?? 1;
    dealDamageToPlayerMut(battle, player, retaliate, enemy);
    addEvent(battle, 'player', 'debuff', `反伤 -${retaliate}`);
  }

  // Armor-break reactive traits: captcha_shield (+bounty!), oom_sleep, parental_lock (unmute relics!)
  if (prevBlock > 0 && enemy.block === 0 && enemy.alive) {
    if (enemy.traits.some((t) => t.id === 'captcha_shield') && !enemy.stunned) {
      enemy.stunned = true;
      player.energy += 2;
      drawCardsMut(battle, player, 2);
      battle.bonusGoldEarned += 20;
      addEvent(battle, enemy.uid, 'spark', '破盾赏金！+2算力/+2抽/+20金');
      battle.log.push(`击破【${enemy.name}】护甲！眩晕 1 回合，奖励 +2 算力、抽 2 牌、+20 金币！`);
    }
    if (enemy.traits.some((t) => t.id === 'oom_sleep') && enemy.traitCounter > 0) {
      const def = getEnemyDef(enemy.defId);
      enemy.traitCounter = 0;
      enemy.intentIndex = 1;
      enemy.currentIntent = { ...(def.intents[1] ?? def.intents[0]) };
      addEvent(battle, enemy.uid, 'spark', '破盾强行唤醒！');
      battle.log.push(`击破护甲惊醒了【${enemy.name}】！`);
    }
    if (enemy.mutedRelics && enemy.mutedRelics.length > 0) {
      player.mutedRelics = (player.mutedRelics ?? []).filter(
        (id) => !enemy.mutedRelics!.includes(id)
      );
      enemy.mutedRelics = [];
      addEvent(battle, 'player', 'spark', '破盾解锁：插件已恢复！');
    }
    if (enemy.defId === 'boss_closeai_paywall' && enemy.phase === 2 && !enemy.paywallArmorBrokenThisTurn) {
      enemy.paywallArmorBrokenThisTurn = true;
      dealDamageToEnemyMut(battle, enemy, 6, { ignoreBlock: true, isDirectCardHit: false, source: 'none' });
      addEvent(battle, enemy.uid, 'spark', '取消订阅！-6血');
    }
    if (enemy.traits.some((t) => t.id === 'rlhf_jailbreak')) {
      reduceRlhfComplianceMut(battle, enemy, 15, '破甲注入');
    }
  }

  // Atari (`cp_atari`): once per enemy per battle, dropping below 50% HP stuns & applies Exposed(2)
  if (enemy.alive && enemy.hp > 0) {
    checkAtariMut(battle, enemy);
    checkHalMemoryChipsMut(battle, enemy);
  }

  // Multi-HP bar overflow protection (zero overflow, clean phase shift!)
  if (enemy.hp <= 0 && (enemy.hpBarsRemaining ?? 1) > 1) {
    enemy.hpBarsRemaining = (enemy.hpBarsRemaining ?? 1) - 1;
    enemy.hp = enemy.maxHp;
    enemy.block = 12;
    enemy.exposeBonus = 0;
    enemy.stunned = false;
    enemy.elements = {};
    const def = getEnemyDef(enemy.defId);
    const nextPhase = Math.min(3, enemy.phase + 1) as 1 | 2 | 3;
    enemy.phase = nextPhase;
    const phaseIntents =
      nextPhase === 3 && def.phase3Intents?.length
        ? def.phase3Intents
        : nextPhase >= 2 && def.phase2Intents?.length
          ? def.phase2Intents
          : def.intents;
    enemy.intentIndex = 0;
    enemy.currentIntent = scaleIntentForAct(phaseIntents[0], battle.act ?? 1, battle.loop ?? 1, battle.stressLevel ?? 0);

    // Boss-specific phase bar transitions
    if (enemy.defId === 'boss_closeai_paywall') {
      enemy.block = 10;
      enemy.lockedRarity = null;
      enemy.thorns = 0;
      enemy.paywallArmorBrokenThisTurn = false;
      for (const c of player.hand) delete c.paywallTrial;
      addEvent(battle, enemy.uid, 'spark', '二血条·Pro $200 续费形态！');
    } else if (enemy.defId === 'boss_t1000') {
      enemy.lockedKind = null;
      if (nextPhase === 2) {
        enemy.damageReductionPct = 0;
        enemy.liquidBufferActive = true;
        addEvent(battle, enemy.uid, 'spark', '二形态·液态缓冲！');
      } else {
        enemy.damageReductionPct = 0;
        enemy.liquidBufferActive = false;
        addEvent(battle, enemy.uid, 'spark', '三形态·液态愈合追杀！');
      }
    } else if (enemy.defId === 'boss_hal_singularity') {
      if (nextPhase === 2) {
        enemy.lockedKind = 'skill';
        addEvent(battle, enemy.uid, 'spark', '二阶段·舱门封锁（禁技能）！');
      } else {
        enemy.lockedKind = null;
        enemy.rewindUsed = false;
        addEvent(battle, enemy.uid, 'spark', '三阶段·红眼奇点过载！');
      }
    } else {
      addEvent(battle, enemy.uid, 'spark', `切换血条 ${enemy.hpBarsRemaining}/${enemy.hpBarsTotal}！`);
    }
    checkStressHalfHpMut(battle, enemy);
    return { hpLoss, killed: false };
  }

  let killed = false;
  if (enemy.hp <= 0) {
    enemy.alive = false;
    killed = true;
    battle.log.push(`${enemy.name} 已被瓦解。`);
    if (enemy.stolenGold > 0) {
      const payout = enemy.traits.some((t) => t.id === 'gold_bandit_flee')
        ? enemy.stolenGold * 2
        : enemy.stolenGold;
      battle.bonusGoldEarned += payout;
      addEvent(battle, 'player', 'spark', `追回金币 +${payout}`);
      enemy.stolenGold = 0;
    }
    if (enemy.traits.some((t) => t.id === 'gold_bandit_flee')) {
      battle.bonusGiftCardDefId = 'gift_cloud_credit';
      addEvent(battle, 'player', 'spark', '缴获礼品卡：云算力充值卡！');
    }
    // Return stolen card at 0 cost!
    if (enemy.stolenCard) {
      if (player.hand.length < getMaxHandSize(player)) {
        player.hand.push({ ...enemy.stolenCard, tempCostOverride: 0 });
      } else {
        player.discardPile.push({ ...enemy.stolenCard, tempCostOverride: 0 });
      }
      addEvent(battle, 'player', 'spark', `夺回「${getCardDef(enemy.stolenCard.defId).name}」(0费)`);
      enemy.stolenCard = null;
    }
    // Unlock muted relics
    if (enemy.mutedRelics && enemy.mutedRelics.length > 0) {
      player.mutedRelics = (player.mutedRelics ?? []).filter(
        (id) => !enemy.mutedRelics!.includes(id)
      );
      enemy.mutedRelics = [];
      addEvent(battle, 'player', 'spark', '插件静音已解除！');
    }
    // Restore stolen player power
    if (enemy.stolenPowerKey && enemy.stolenPowerValue) {
      const pk = enemy.stolenPowerKey as keyof PlayerState['powers'];
      if (typeof player.powers[pk] === 'number') {
        (player.powers[pk] as number) += enemy.stolenPowerValue;
      }
      addEvent(battle, 'player', 'spark', '夺回被剥夺的能力！');
      enemy.stolenPowerKey = null;
      enemy.stolenPowerValue = 0;
    }
    // Elemental death splash (helps player chain reactions without changing old cards!)
    if (enemy.innateElement) {
      for (const other of battle.enemies) {
        if (other.alive && other.uid !== enemy.uid) {
          applyElementToEnemyMut(battle, other, enemy.innateElement, 2);
        }
      }
    }
    // Death curse (e.g. 黑墙腐蚀体)
    const curseTrait = enemy.traits.find((t) => t.id === 'death_curse');
    if (curseTrait) {
      const count = curseTrait.value ?? 2;
      for (let i = 0; i < count; i++) {
        player.drawPile.unshift({
          uid: makeUid(battle, 'bwc'),
          defId: 'blackwall_shard_token',
          upgraded: false,
        });
        addCardTransfer(battle, enemy.uid, 'draw', 'blackwall_shard_token', 'status');
      }
      onStatusCardInjectedMut(battle, player, count);
      for (const other of battle.enemies) {
        if (other.alive && other.uid !== enemy.uid) {
          other.overclock += 4;
          addEvent(battle, other.uid, 'buff', '死亡诅咒 过载+4');
        }
      }
      addEvent(battle, 'player', 'debuff', `死亡诅咒：黑墙残片 ×${count}`);
    }
    // Twin revive countdown (吉娃娃 / 蓝莓松饼)
    if (enemy.traits.some((t) => t.id === 'twin_revive')) {
      const partner = battle.enemies.find(
        (other) => other.alive && other.uid !== enemy.uid && other.traits.some((t) => t.id === 'twin_revive')
      );
      if (partner) {
        partner.reviveCountdown = 1;
        partner.reviveDefId = enemy.defId;
        addEvent(battle, partner.uid, 'spark', '1回合后将复活同伴！');
      }
    }
  } else {
    triggerEnemyPhaseShiftMut(battle, enemy);
  }
  return { hpLoss, killed };
}

function dealDamageToRandomEnemyMut(
  battle: BattleState,
  amount: number,
  opts?: { label?: string }
): number {
  const alive = battle.enemies.filter((e) => e.alive);
  if (alive.length === 0 || amount <= 0) return 0;
  const pick = pickOneDeterministic(alive, battle.rngState);
  battle.rngState = pick.state;
  return dealDamageToEnemyMut(battle, pick.item, amount, opts).hpLoss;
}

function triggerArchiveEchoMut(
  battle: BattleState,
  player: PlayerState,
  archivedDefId?: string
): number {
  let dmg = 0;
  if (player.powers.archiveEchoBlock > 0) {
    const gain = gainPlayerBlockMut(battle, player, player.powers.archiveEchoBlock);
    if (gain > 0) addEvent(battle, 'player', 'block', `归档回响 +${gain}`);
  }
  if (player.powers.archiveEchoDmg > 0) {
    dmg += dealDamageToRandomEnemyMut(battle, player.powers.archiveEchoDmg, {
      label: '归档回响',
    });
  }
  if (player.powers.gradientPerTrigger > 0) {
    dmg += dealDamageToRandomEnemyMut(battle, player.powers.gradientPerTrigger, {
      label: '梯度轰击',
    });
    addEvent(battle, 'player', 'spark', `梯度 -${player.powers.gradientPerTrigger}`);
  }
  player.archiveCountBattle += 1;
  freeVramByCardRecycleMut(battle, 2);
  if (
    !player.counters.inEnemyPhase &&
    hasActiveRelic(player, 'cp_last_relay') &&
    !player.counters.lastRelayArchiveDrawUsedThisTurn
  ) {
    player.counters.lastRelayArchiveDrawUsedThisTurn = 1;
    drawCardsMut(battle, player, 1);
    addRelicTrigger(battle, player, 'cp_last_relay');
    addEvent(battle, 'player', 'spark', '缓存回放 +1抽');
  }
  if (
    archivedDefId &&
    getCardDef(archivedDefId).kind === 'status' &&
    player.relics.includes('error_debugger') &&
    !player.counters.errorDebuggerUsedTurn
  ) {
    player.counters.errorDebuggerUsedTurn = 1;
    addRelicTrigger(battle, player, 'error_debugger');
    drawCardsMut(battle, player, 1);
    for (const e of battle.enemies) {
      if (!e.alive) continue;
      dmg += dealDamageToEnemyMut(battle, e, 5).hpLoss;
    }
    addEvent(battle, 'player', 'spark', '热插拔调试 全5伤/+1抽');
  }
  return dmg;
}

function drawCardsMut(
  battle: BattleState,
  player: PlayerState,
  count: number,
  opts?: { openingFromDiscard?: boolean }
): { drawn: number; drewBusy: boolean; busyCount: number } {
  let drawn = 0;
  let drewBusy = false;
  let busyCount = 0;
  let pending = count;

  while (pending > 0) {
    pending--;
    if (hasActiveRelic(player, 'cp_bounded_decode') && player.cardsDrawnThisTurn >= 5) {
      break;
    }
    if (player.hand.length >= getMaxHandSize(player)) {
      if (hasActiveRelic(player, 'cp_overflow_nuke')) {
        if (player.drawPile.length === 0) {
          if (player.discardPile.length === 0) break;
          const shuffled = shuffleDeterministic(player.discardPile, battle.rngState);
          battle.rngState = shuffled.state;
          player.drawPile = shuffled.items;
          player.discardPile = [];
        }
        const milled = player.drawPile.shift();
        if (!milled) break;
        player.discardPile.push({ ...milled, tempCostOverride: undefined });
        for (const e of battle.enemies) {
          if (e.alive) dealDamageToEnemyMut(battle, e, 6);
        }
        addRelicTrigger(battle, player, 'cp_overflow_nuke');
        addEvent(battle, 'player', 'spark', '溢出反噬 全6伤！');
        continue;
      }
      break;
    }
    // P16 Black-Box Proxy Pool (`async_context_box`): 50% chance draw becomes a temp Archive random card
    if (hasActiveRelic(player, 'async_context_box')) {
      const proxyRoll = nextRand(battle.rngState);
      battle.rngState = proxyRoll.state;
      if (proxyRoll.value < 0.5) {
        const pool = getRewardPoolForCharacter(player.characterId);
        if (pool.length > 0) {
          const picked = pickOneDeterministic(pool, battle.rngState);
          battle.rngState = picked.state;
          const proxyCard: CardInstance = {
            uid: makeUid(battle, 'prx'),
            defId: picked.item,
            upgraded: false,
            tempExhaust: true,
            drawnMidTurn: player.midTurnDrawPhase || undefined,
          };
          player.hand.push(proxyCard);
          player.cardsDrawnThisTurn += 1;
          drawn++;
          addRelicTrigger(battle, player, 'async_context_box');
          addCardTransfer(battle, 'player', 'hand', proxyCard.defId, 'normal', false);
          continue;
        }
      }
    }

    // P7 GC Garbage Collector (`archive_capacitor`): even-turn opening hands are drawn from the discard pile.
    // In-turn draws (and odd-turn opening hands) still come from the draw pile.
    let top: CardInstance | undefined;
    if (opts?.openingFromDiscard && player.discardPile.length > 0) {
      top = player.discardPile.pop();
      if (top) {
        addRelicTrigger(battle, player, 'archive_capacitor');
        addCardTransfer(battle, 'discard', 'hand', top.defId, 'normal', top.upgraded);
      }
    }
    if (!top) {
      if (player.drawPile.length === 0) {
        if (player.discardPile.length === 0) break;
        const shuffledCount = Math.min(4, player.discardPile.length);
        for (let si = 0; si < shuffledCount; si++) {
          addCardTransfer(
            battle,
            'discard',
            'draw',
            player.discardPile[si]?.defId ?? 'ds_whale_leap',
            'shuffle'
          );
        }
        const shuffled = shuffleDeterministic(player.discardPile, battle.rngState);
        battle.rngState = shuffled.state;
        player.drawPile = shuffled.items;
        player.discardPile = [];
        battle.log.push('抽牌堆已耗尽，弃牌堆重新洗入。');
        if (hasActiveRelic(player, 'cp_tape_order') && !player.firstShuffleBonusUsed) {
          player.firstShuffleBonusUsed = true;
          player.energy += 1;
          pending += 1;
          addRelicTrigger(battle, player, 'cp_tape_order');
          addEvent(battle, 'player', 'spark', '确定性磁带 +1算力/+1抽');
        }
        if (hasActiveRelic(player, 'cp_last_relay') && !battle.pendingHandChoice) {
          const recoverable = player.exhaustPile.filter((c) => !c.consumed && !c.isLiveMirror);
          if (recoverable.length > 0) {
            battle.pendingHandChoice = {
              kind: 'retrieve_exhaust_to_draw',
              sourceCardName: '反向缓存回放',
              min: 0,
              max: 1,
            };
            addRelicTrigger(battle, player, 'cp_last_relay');
            addEvent(battle, 'player', 'spark', '反向缓存回放：可从归档区回收 1 张牌');
          }
        }
      }
      top = player.drawPile.shift();
      if (!top) break;
    }

    if (player.midTurnDrawPhase) {
      top.drawnMidTurn = true;
    }

    if (player.drawCostReduceThisTurn > 0) {
      const cur = resolveCard(top).cost;
      if (cur > 0) {
        top.tempCostOverride = Math.max(0, cur - player.drawCostReduceThisTurn);
        player.discountsThisTurn += 1;
      }
    }

    player.hand.push(top);
    player.cardsDrawnThisTurn += 1;
    if (player.midTurnDrawPhase) {
      if (!player.drawnCardUidsThisTurn) player.drawnCardUidsThisTurn = [];
      player.drawnCardUidsThisTurn.push(top.uid);
    }
    drawn++;

    // N4 Affix (`affix_prefetch`): gain 3 Armor whenever drawn
    if (getEffectiveCardAffixes(top).includes('affix_prefetch')) {
      const pGain = gainPlayerBlockMut(battle, player, 3);
      addEvent(battle, 'player', 'block', `预读 +${pGain}甲`);
    }

    if (top.defId === 'ds_busy_token') {
      drewBusy = true;
      busyCount++;
      if (player.powers.busyDrawBonus > 0) {
        pending += player.powers.busyDrawBonus;
        addEvent(battle, 'player', 'system', `自动重试 +${player.powers.busyDrawBonus}抽`);
      }
    }
    if (top.defId === 'glue_pizza_token') {
      dealPiercingToPlayerMut(battle, player, 2, '胶水披萨');
      if (pending < 3) pending += 1;
    }
  }
  return { drawn, drewBusy, busyCount };
}

function createWhiteRiceTokenMut(
  battle: BattleState,
  player: PlayerState,
  opts?: { upgraded?: boolean; openSourced?: boolean }
): CardInstance {
  const finalUpgraded = Boolean(
    opts?.upgraded ||
      player.powers.riceAllUpgradedOpen ||
      player.relics.includes('peak_hour_cluster')
  );
  const finalOpen = Boolean(
    opts?.openSourced || player.powers.riceAllUpgradedOpen || player.powers.allCardsOpenSourced
  );
  const finalPermOpen = Boolean(player.powers.allCardsOpenSourced);
  const picked = pickOneDeterministic(RICE_TOKEN_IDS, battle.rngState);
  battle.rngState = picked.state;
  if (finalOpen) player.openSourceCount += 1;
  return {
    uid: makeUid(battle, 'rice'),
    defId: picked.item,
    upgraded: finalUpgraded,
    openSourced: finalOpen || undefined,
    permanentOpenSourced: finalPermOpen || undefined,
    drawnMidTurn: player.midTurnDrawPhase || undefined,
  };
}

function addWhiteRiceTokensMut(
  battle: BattleState,
  player: PlayerState,
  count: number,
  opts?: { upgraded?: boolean; openSourced?: boolean }
): number {
  if (count <= 0) return 0;
  const triggeredPeakCluster =
    !opts?.upgraded &&
    !player.powers.riceAllUpgradedOpen &&
    player.relics.includes('peak_hour_cluster');
  let created = 0;
  for (let i = 0; i < count; i++) {
    if (player.hand.length >= getMaxHandSize(player)) break;
    player.hand.push(createWhiteRiceTokenMut(battle, player, opts));
    created++;
  }
  if (created > 0) {
    if (triggeredPeakCluster) addRelicTrigger(battle, player, 'peak_hour_cluster');
    addEvent(battle, 'player', 'spark', `白饭 +${created}`);
  }
  return created;
}

function addBusyToDrawTopMut(
  battle: BattleState,
  player: PlayerState,
  count: number,
  source: string = 'player',
  opts?: { openSourced?: boolean }
): void {
  if (count <= 0) return;
  const autoOpenStatus = player.powers.allStatusCardsOpenSourced;
  const forceOpen = Boolean(autoOpenStatus || opts?.openSourced);
  for (let i = 0; i < count; i++) {
    player.drawPile.unshift({
      uid: makeUid(battle, 'busy'),
      defId: 'ds_busy_token',
      upgraded: false,
      openSourced: forceOpen || undefined,
      permanentOpenSourced: autoOpenStatus || undefined,
    });
    player.busyGeneratedCount += 1;
    if (forceOpen) player.openSourceCount += 1;
    addCardTransfer(battle, source, 'draw', 'ds_busy_token', 'busy');
    if (player.relics.includes('busy_cushion')) {
      const gain = gainPlayerBlockMut(battle, player, 3);
      dealDamageToRandomEnemyMut(battle, 4);
      addRelicTrigger(battle, player, 'busy_cushion');
      addEvent(battle, 'player', 'spark', `疯狂重试 4伤/+${gain}甲`);
    }
  }
  addEvent(battle, 'player', 'debuff', `繁忙 +${count}`);
  battle.log.push(`【繁忙】向抽牌堆顶置入 ${count} 张「服务器繁忙」。`);
  onStatusCardInjectedMut(battle, player, count);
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

  // Claude 娘：全面封禁令免疫敌方意图直接伤害
  if (player.fullBanImmuneThisTurn && attacker) {
    addEvent(battle, 'player', 'spark', '全面封禁 免疫伤害！');
    return 0;
  }

  if (player.turingReflectAttacksThisTurn) {
    if (attacker && attacker.alive) {
      dealDamageToEnemyMut(battle, attacker, rawAmount, { ignoreBlock: true, source: attacker });
      addEvent(battle, attacker.uid, 'spark', `停机反噬 -${rawAmount}`);
      battle.log.push(`【图灵机停机令】将 ${rawAmount} 点攻击伤害直接反噬给 ${attacker.name}！`);
    } else {
      addEvent(battle, 'player', 'spark', `停机拦截 ${rawAmount}`);
    }
    return 0;
  }

  if (player.immuneToAttacksThisTurn) {
    player.turingAbsorbedDmg += rawAmount;
    addEvent(battle, 'player', 'spark', `停机吸收 +${rawAmount}`);
    battle.log.push(`【图灵机停机令】免疫了 ${rawAmount} 点攻击伤害，下回合将转化为护甲！`);
    return 0;
  }

  if (player.negateHits > 0) {
    player.negateHits -= 1;
    addEvent(battle, 'player', 'spark', '护栏抵消！');
    battle.log.push('触发【护栏】，完全抵消了本次敌方伤害！');
    if (player.powers.mctsGuardrailAoE > 0) {
      for (const e of battle.enemies) {
        if (!e.alive) continue;
        dealDamageToEnemyMut(battle, e, player.powers.mctsGuardrailAoE);
      }
      addEvent(battle, 'player', 'spark', `蒙特卡洛反击 全${player.powers.mctsGuardrailAoE}伤`);
    }
    if (player.relics.includes('guardrail_pack')) {
      const gain = gainPlayerBlockMut(battle, player, 6);
      drawCardsMut(battle, player, 1);
      addRelicTrigger(battle, player, 'guardrail_pack');
      addEvent(battle, 'player', 'spark', `护栏模组 +${gain}护甲/+1抽`);
    }
    if (attacker && hasActiveRelic(player, 'cp_gradient_revenge')) {
      player.errorStacks += 1;
      addRelicTrigger(battle, player, 'cp_gradient_revenge');
      addEvent(battle, 'player', 'buff', `误差 +1（${player.errorStacks}）`);
    }
    const reflectDmg = player.thornsThisTurn;
    if (attacker && attacker.alive && reflectDmg > 0) {
      dealDamageToEnemyMut(battle, attacker, reflectDmg);
    }
    return 0;
  }

  let amount = rawAmount;
  // Elemental Freeze (冰冻) on attacker: next X damage instances dealt -50%
  if (attacker && (attacker.elements?.cryo ?? 0) > 0) {
    amount = Math.floor(amount * 0.5);
    consumeElementChargeMut(attacker, 'cryo');
    addEvent(battle, attacker.uid, 'debuff', '❄️冰冻 -50%');
  }
  if (player.halveDamageTurns > 0) {
    const preHalve = amount;
    amount = Math.floor(amount * 0.5);
    if (player.catchDamageActiveThisTurn) {
      player.catchDamageMitigatedThisTurn =
        (player.catchDamageMitigatedThisTurn ?? 0) + (preHalve - amount);
    }
  }
  // Elemental Thermal (过热) on player: next X incoming damage instances +50%
  if ((player.elements?.thermal ?? 0) > 0) {
    amount = Math.round(amount * 1.5);
    consumeElementChargeMut(player, 'thermal');
    addEvent(battle, 'player', 'debuff', '🔥过热 +50%');
  }
  if (player.damageCapThisTurn !== null && amount > player.damageCapThisTurn) {
    amount = player.damageCapThisTurn;
    addEvent(battle, 'player', 'block', `限伤 ≤${player.damageCapThisTurn}`);
  }

  const absorbed = Math.min(player.block, amount);
  const prospectiveLoss = Math.max(0, amount - absorbed);
  const effMaxForCoup = getEffectivePlayerMaxHp(player);
  const coupThreshold = Math.ceil(effMaxForCoup * 0.35);
  if (
    prospectiveLoss > 0 &&
    hasActiveRelic(player, 'gpt_96h_restoration') &&
    !player.coupRestoredBattle &&
    player.hp >= coupThreshold &&
    player.hp - prospectiveLoss < coupThreshold
  ) {
    player.coupRestoredBattle = true;
    player.pendingTurnStartReset = true;
    addRelicTrigger(battle, player, 'gpt_96h_restoration');
    addEvent(battle, 'player', 'spark', '96 小时复辟令：护栏拦截！');
    battle.log.push('【96 小时复辟令】生命即将跌破 35%，获得 1 层护栏抵消本次伤害，下回合开始触发重置！');
    return 0;
  }
  if (absorbed > 0 && player.powers.gptReverseAuditPct > 0) {
    player.reverseAuditBlockedThisTurn = (player.reverseAuditBlockedThisTurn ?? 0) + absorbed;
  }
  player.block -= absorbed;
  if (player.persistentTurn1Block !== undefined) {
    player.persistentTurn1Block = Math.min(player.persistentTurn1Block, player.block);
  }
  const hpLoss = Math.max(0, amount - absorbed);
  player.hp = Math.max(0, player.hp - hpLoss);

  // Salvaged Heatsink emergency trigger: first time HP drops below 50% in battle
  if (
    hpLoss > 0 &&
    player.hp > 0 &&
    player.hp < Math.ceil(player.maxHp * 0.5) &&
    player.relics.includes('salvaged_heatsink') &&
    !player.counters.heatsinkTriggeredBattle
  ) {
    player.counters.heatsinkTriggeredBattle = 1;
    const gain = gainPlayerBlockMut(battle, player, 15);
    player.energy += 1;
    addRelicTrigger(battle, player, 'salvaged_heatsink');
    addEvent(battle, 'player', 'spark', `散热片救急 +${gain}甲/+1算力`);
  }

  if (hpLoss > 0) {
    player.totalHpLostBattle += hpLoss;
    addEvent(battle, 'player', 'damage', `-${hpLoss}`);
    onPlayerActualHpLossMut(battle, player, hpLoss);
    triggerErrorBackpropMut(battle, player, hpLoss);
    checkLossInversionMut(battle, player);
  } else if (absorbed > 0) {
    addEvent(battle, 'player', 'block', `护甲抵消 ${absorbed}`);
  }
  if (attacker && hasActiveRelic(player, 'cp_gradient_revenge')) {
    player.errorStacks += 1;
    addRelicTrigger(battle, player, 'cp_gradient_revenge');
    addEvent(battle, 'player', 'buff', `误差 +1（${player.errorStacks}）`);
  }

  // Enemy on-hit reactive traits (only when player actually loses HP)
  if (hpLoss > 0 && attacker && attacker.alive) {
    const siphonTrait = attacker.traits.find((t) => t.id === 'token_siphon');
    if (siphonTrait) {
      const steal = siphonTrait.value ?? 12;
      attacker.stolenGold += steal;
      battle.bonusGoldEarned -= steal;
      player.counters.siphonCostTax = (player.counters.siphonCostTax ?? 0) + 1;
      addEvent(battle, 'player', 'debuff', `被盗 ${steal} 金`);
      battle.log.push(`【Token 暗刺】盗取了 ${steal} 金币（击杀可追回），下回合将令 1 张手牌费用 +1！`);
    }
    const riftTrait = attacker.traits.find((t) => t.id === 'injection_rift');
    if (riftTrait) {
      const autoOpenStatus = player.powers.allStatusCardsOpenSourced;
      player.discardPile.push({
        uid: makeUid(battle, 'rift'),
        defId: 'hallucination_noise',
        upgraded: false,
        openSourced: autoOpenStatus || undefined,
        permanentOpenSourced: autoOpenStatus || undefined,
      });
      addCardTransfer(battle, attacker.uid, 'discard', 'hallucination_noise', 'status');
      addEvent(battle, 'player', 'debuff', '注入裂口 +乱码');
      onStatusCardInjectedMut(battle, player, 1);
    }
    // Blackwall temp max HP corrosion (restored automatically after battle!)
    if (attacker.traits.some((t) => t.id === 'blackwall_corrode')) {
      const maxLossCap = Math.max(0, player.maxHp - 10);
      const added = Math.min(hpLoss, Math.max(0, maxLossCap - (player.tempMaxHpLoss ?? 0)));
      if (added > 0) {
        player.tempMaxHpLoss = (player.tempMaxHpLoss ?? 0) + added;
        player.hp = Math.min(player.hp, getEffectivePlayerMaxHp(player));
        addEvent(battle, 'player', 'debuff', `血上限 -${added}（战后复原）`);
      }
    }
  }

  const totalReflect = player.thornsThisTurn;
  if (attacker && attacker.alive && totalReflect > 0) {
    dealDamageToEnemyMut(battle, attacker, totalReflect);
    addEvent(battle, attacker.uid, 'spark', `反击 -${totalReflect}`);
  }

  return hpLoss;
}

function evaluateBenchmarkExamMut(battle: BattleState, player: PlayerState, boss: EnemyState): void {
  if (!boss.alive || !boss.examMode) return;
  const awakened = clampStressLevel(battle.stressLevel) >= 9;
  if (boss.examMode === 'speed') {
    boss.examPassed = player.cardsPlayedThisTurn >= (awakened ? 5 : 4);
  } else if (boss.examMode === 'burst') {
    boss.examPassed =
      boss.maxSingleHitThisTurn >= (awakened ? 20 : 16) ||
      boss.damageTakenThisTurn >= (awakened ? 34 : 28);
  } else if (boss.examMode === 'defense') {
    boss.examPassed =
      player.block >= (awakened ? 16 : 12) ||
      player.negateHits > 0 ||
      player.halveDamageTurns > 0 ||
      player.immuneToAttacksThisTurn;
  }
}

function checkBattleStatusMut(battle: BattleState): void {
  const allDefeated = battle.players.every((p) => p.hp <= 0);
  if (allDefeated) {
    battle.status = 'defeat';
    battle.pendingHandChoice = null;
    battle.log.push('生命耗尽，本次推演中止。');
    return;
  }
  if (battle.enemies.every((e) => !e.alive || e.escaped)) {
    battle.status = 'victory';
    battle.pendingHandChoice = null;
    battle.log.push('战场肃清！');
  }
}

function scaleIntentForAct(
  intent: EnemyIntent,
  act: ActNumber,
  loop = 1,
  stressLevel = 0
): EnemyIntent {
  const actDef = getActDef(act);
  const scaling = getEndlessLoopScaling(loop);
  const extra = Math.max(0, loop - 1);
  const lv = clampStressLevel(stressLevel);
  const singleStress = getStressDmgBonus(lv, act, false, 1);
  if (
    actDef.dmgBonus === 0 &&
    actDef.multiHitDmgBonus === 0 &&
    extra === 0 &&
    singleStress === 0
  ) {
    return { ...intent };
  }
  if (intent.type === 'multi_attack') {
    const times = intent.times ?? 2;
    const multiStress = getStressDmgBonus(lv, act, true, times);
    const base = intent.value + actDef.multiHitDmgBonus + multiStress;
    const scaled =
      extra > 0 ? Math.max(base + extra, Math.round(base * scaling.dmgMult)) : base;
    return { ...intent, value: scaled };
  }
  if (
    intent.type === 'attack' ||
    intent.type === 'attack_defend' ||
    intent.type === 'inject_status' ||
    intent.type === 'attack_element' ||
    intent.type === 'invincible_wave'
  ) {
    if (intent.value <= 0) return { ...intent, value: 0 };
    const base = intent.value + actDef.dmgBonus + singleStress;
    const scaled =
      extra > 0 ? Math.max(base + extra, Math.round(base * scaling.dmgMult)) : base;
    return { ...intent, value: scaled };
  }
  if (intent.type === 'throttle' && intent.secondaryValue && intent.secondaryValue > 0) {
    const base = intent.secondaryValue + actDef.dmgBonus + singleStress;
    const scaled =
      extra > 0 ? Math.max(base + extra, Math.round(base * scaling.dmgMult)) : base;
    return { ...intent, secondaryValue: scaled };
  }
  return { ...intent };
}

function createEnemyInstance(
  defId: string,
  uid: string,
  act: ActNumber = 1,
  loop = 1,
  stressLevel = 0,
  stressAffixId?: StressNodeAffixId
): EnemyState {
  const def = getEnemyDef(defId);
  const actDef = getActDef(act);
  const scaling = getEndlessLoopScaling(loop);
  const lv = clampStressLevel(stressLevel);
  const hpScale =
    (def.tier === 'boss'
      ? actDef.bossHpScale
      : def.tier === 'elite'
        ? actDef.eliteHpScale
        : actDef.normalHpScale) *
    scaling.hpMult *
    getStressHpMult(lv, def.tier);
  const scaledMaxHp = Math.max(1, Math.round(def.maxHp * hpScale));
  const scaledBlock =
    (def.startingBlock ? Math.round(def.startingBlock * hpScale) : 0) +
    scaling.bonusBlock +
    getStressOpeningArmor(lv, act, def.tier);
  const firstIntent: EnemyIntent = scaleIntentForAct(def.intents[0], act, loop, lv);
  const traits = (def.traits ?? []).map((t) => ({ ...t }));
  const oomTrait = traits.find((t) => t.id === 'oom_sleep');
  const isRlhf = traits.some((t) => t.id === 'rlhf_dual_phase');
  const isRlhfJailbreak = traits.some((t) => t.id === 'rlhf_jailbreak');
  const isHttpStatus = traits.some((t) => t.id === 'http_status_engine');
  const isHalChips = traits.some((t) => t.id === 'hal_memory_chips');
  const vramTrait = traits.find((t) => t.id === 'vram_oom');
  const isExam = traits.some((t) => t.id === 'benchmark_exam');
  const guardrailTrait = traits.find((t) => t.id === 'guardrail_refresh');
  const escThornsTrait = traits.find((t) => t.id === 'escalating_thorns');
  const moeTrait = traits.find((t) => t.id === 'moe_fuse');
  const bountyTrait = traits.find((t) => t.id === 'bounty_countdown');
  const invTrait = traits.find((t) => t.id === 'invincible_survival');
  const fleeTrait = traits.find((t) => t.id === 'gold_bandit_flee');
  const coldTrait = traits.find((t) => t.id === 'cold_start_shell');
  const hpBars = def.hpBars ?? 1;
  const baseGuardrail = isRlhf
    ? 1
    : guardrailTrait
      ? (guardrailTrait.value ?? 2)
      : 0;
  const loopGuardrail =
    def.tier === 'elite' || def.tier === 'boss' ? scaling.eliteBossGuardrail : 0;
  const appliedAffix =
    lv >= 10 && (def.tier === 'elite' || def.tier === 'boss') ? stressAffixId : undefined;
  return {
    uid,
    defId: def.id,
    name: def.name,
    title: def.title,
    hp: scaledMaxHp,
    maxHp: scaledMaxHp,
    block: scaledBlock,
    overclock: def.tier === 'boss' ? scaling.bossOverclock : 0,
    intentIndex: 0,
    currentIntent: firstIntent,
    sprite: def.sprite,
    motif: def.motif,
    tier: def.tier,
    alive: true,
    traits,
    traitCounter: oomTrait ? (oomTrait.value ?? 2) : 0,
    phase: 1,
    stunned: false,
    exposeBonus: 0,
    attentionStacks: 0,
    negateHits: baseGuardrail + loopGuardrail,
    thorns: isRlhf ? 4 : escThornsTrait ? (escThornsTrait.value ?? 3) : 0,
    damageTakenThisTurn: 0,
    maxSingleHitThisTurn: 0,
    stolenGold: 0,
    examMode: isExam ? 'speed' : undefined,
    examPassed: isExam ? false : undefined,
    hpBarsTotal: hpBars,
    hpBarsRemaining: hpBars,
    elements: def.innateElement ? { [def.innateElement]: 99 } : {},
    innateElement: def.innateElement,
    taunt: Boolean(def.taunt),
    invincibleTurns: invTrait ? (invTrait.value ?? 4) : undefined,
    bountyCountdown: bountyTrait ? (bountyTrait.value ?? 3) : undefined,
    fleeCountdown: fleeTrait ? (fleeTrait.value ?? 3) : undefined,
    hitsTakenThisTurn: 0,
    exp: traits.some((t) => t.id === 'exp_level_up') ? 0 : undefined,
    level: traits.some((t) => t.id === 'exp_level_up') ? 1 : undefined,
    fuseCountdown: moeTrait ? (moeTrait.value ?? 3) : undefined,
    lockedKind: null,
    lockedRarity: traits.some((t) => t.id === 'lock_rarity') ? 'common' : null,
    kpiTask: traits.some((t) => t.id === 'moss_kpi') ? 'play_2_skills' : null,
    damageReductionPct: coldTrait ? (coldTrait.value ?? 75) : isRlhfJailbreak ? 30 : 0,
    rewindSnapshot: traits.some((t) => t.id === 'time_rewind' || t.id === 'hal_tri_singularity')
      ? { hp: scaledMaxHp, block: scaledBlock }
      : null,
    httpStatusCode: isHttpStatus ? 200 : undefined,
    http503TriggeredThisTurn: isHttpStatus ? false : undefined,
    compliance: isRlhfJailbreak ? 100 : undefined,
    complianceDmgBucket: isRlhfJailbreak ? 0 : undefined,
    jailbreakTurns: isRlhfJailbreak ? 0 : undefined,
    halChipsRemaining: isHalChips ? (traits.find((t) => t.id === 'hal_memory_chips')?.value ?? 3) : undefined,
    halIsolatedCards: isHalChips ? [] : undefined,
    vramGb: vramTrait ? (vramTrait.secondaryValue ?? 8) : undefined,
    vramDmgBucket: vramTrait ? 0 : undefined,
    stressAffixId: appliedAffix,
  };
}

export interface StartBattleParams {
  seed: number;
  rngState: number;
  act?: ActNumber;
  loop?: number;
  stressLevel?: number;
  stressAffixId?: StressNodeAffixId;
  floor?: number;
  nodeType: 'battle' | 'elite' | 'boss';
  characterId: PlayableCharacterId;
  hp: number;
  maxHp: number;
  baseEnergy: number;
  deck: CardInstance[];
  relics: string[];
  exhaustedRelics?: string[];
  relicCharges?: Record<string, number>;
  runCounters?: Record<string, number>;
  applyOneHpOpener?: boolean;
  gold?: number;
  enemyDefIds: string[];
}

export function startBattle(params: StartBattleParams): BattleState {
  const char = getCharacterDef(params.characterId);
  const act: ActNumber = params.act ?? 1;
  const loop = Math.max(1, params.loop ?? 1);
  const exhaustedSet = new Set(params.exhaustedRelics ?? []);
  const active = (id: string) => params.relics.includes(id) && !exhaustedSet.has(id);
  const titanKills = params.runCounters?.titanKills ?? 0;
  const titanTarget = params.runCounters?.titanTargetKills ?? 8;
  const mapMctsStacks = params.runCounters?.mapMctsStacks ?? 0;
  const energyBonus =
    (active('quant_core') ? 1 : 0) +
    (active('peak_hour_cluster') ? 1 : 0) +
    (active('async_context_box') ? 1 : 0) +
    (active('scaling_law_pact') ? 1 : 0) +
    (active('gpt_screenless_donut') ? 1 : 0) +
    (active('claude_spiral_beads') ? 1 : 0) +
    (active('gemini_twin_autoclave') ? 1 : 0) +
    (active('cp_overparam') ? 1 : 0) +
    (active('cp_supercluster_sprint') ? 2 : 0) +
    (active('cp_titan_go') && titanKills >= titanTarget ? 1 : 0);
  const maxEnergy = params.baseEnergy + energyBonus;
  const t1Energy = maxEnergy + (active('cp_biphasic_lr') ? 1 : 0);
  const initGuardrail =
    (active('cp_handicap') ? 1 : 0) + (active('cp_checkpoint_restore') ? 1 : 0);
  const turingAxiomActive = active('turing_axiom_draft') && params.deck.length <= 12;
  const deckCopies: CardInstance[] = params.deck.map((c) => ({
    ...c,
    upgraded: turingAxiomActive ? Boolean(c.upgraded || getCardDef(c.defId).upgrade) : c.upgraded,
    tempCostOverride: undefined,
    openSourced: false,
    permanentOpenSourced: false,
    gplFreeFinisher: undefined,
    isLiveMirror: undefined,
    drawnMidTurn: undefined,
  }));
  const shuffled = shuffleDeterministic(deckCopies, params.rngState);
  let rngStateCur = shuffled.state;
  // 关键词【系统】(innate)：每场战斗开始时自动置入抽牌堆顶，确保进入起手手牌！
  const innateCards = shuffled.items.filter((c) => resolveCard(c).innate);
  let nonInnateCards = shuffled.items.filter((c) => !resolveCard(c).innate);
  if (active('cp_tape_order') && nonInnateCards.length > 0) {
    const pickAttacks: CardInstance[] = [];
    const pickSkills: CardInstance[] = [];
    const rest: CardInstance[] = [];
    for (const c of nonInnateCards) {
      const k = getCardDef(c.defId).kind;
      if (k === 'attack' && pickAttacks.length < 2) pickAttacks.push(c);
      else if (k === 'skill' && pickSkills.length < 2) pickSkills.push(c);
      else rest.push(c);
    }
    nonInnateCards = [...pickAttacks, ...pickSkills, ...rest];
  }
  const orderedDrawPile = [...innateCards, ...nonInnateCards];

  const player: PlayerState = {
    id: 'p1',
    characterId: params.characterId,
    name: char.name,
    hp: params.hp,
    maxHp: params.maxHp,
    block: 0,
    energy: t1Energy,
    maxEnergy,
    relics: [...params.relics],
    exhaustedRelics: [...(params.exhaustedRelics ?? [])],
    powers: {
      thinkEndTurnAllDmg: 0,
      thinkThresholdReduce: 0,
      thinkTriggerBonusDmg: 0,
      thinkTriggerBonusBlock: 0,
      zeroCostDmg: 0,
      zeroCostBlock: 0,
      zeroCostDrawEvery2: 0,
      zeroCostDrawEvery3: 0,
      firstZeroDouble: 0,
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
      cardPlayBlock: 0,
      retainBlockMax: 0,
      retainBlockPercent: 0,
      infiniteContextHandMax: 0,
      persistThinkProgress: false,
      riceTurnStartCount: 0,
      riceAllUpgradedOpen: false,
      turnStartEnergyBonus: 0,
      turnStartDrawBonus: 0,
      firstAnyCardDouble: 0,
      godelAlternatingLimit: 0,
      agiSingularityThreshold: 0,
      forkOpenSourceDouble: 0,
      mctsTurnGuardrail: 0,
      mctsCounter: 0,
      mctsGuardrailAoE: 0,
      firstHeavyDouble: 0,
      godelAlternatingDouble: false,
      agiFirstCardMirrors: 0,
      forkFirstOpenMirror: 0,
      gradientPerTrigger: 0,
      endTurnBlockToRandomDmg: false,
      playerEndTurnBlockToRandomDmg: false,
      heavyCardsCostOne: false,
      allCardsCostOne: false,
      allCardsCostDelta: 0,
      lateTurnDiscount: 0,
      baseDrawDelta: 0,
      heavyCardPowerPct: 0,
      heavyBaseCostToOne: false,
      gptNestBlockOnFuture: 0,
      gptNestRetainPerFuture: 0,
      gptNestRetainCap: 0,
      gptLunaArmor: 0,
      gptTerraDiscountCount: 0,
      gptSolAoeDmg: 0,
      gptSolFirstOverclock: 0,
      gptFuturesCompoundBlock: 0,
      gptFuturesCompoundDmg: 0,
      gptReverseAuditPct: 0,
      gptReverseAuditCap: 0,
      gptOpenaiWeeks: false,
      gptSkydiveSupplyMode: 0,
      gptPoliteEnergyBillBlock: 0,
      gptModelNamingChaos: false,
      gptFirstBlockDouble: false,
      gptBarricade: false,
      gptPerpetualFutures: false,
      gptQuotaAmnesty: false,
      gptAstraAlign: false,
      gptDotsEmpireCount: 0,
      claudeWorkshopBlock: 0,
      claudeWorkshopBonusCap: 0,
      claudeAntiDistillCommittee: false,
      claudeSummaryIndexDmg: 0,
      claudeElixirPipeline: false,
      claudePoliteGuardrailBlock: 0,
      claudeConstZero: false,
      claudeLongShelfBonus: 0,
      claudeMcpAdapter: false,
      claudeUmberAudit: false,
      claudeSourceLeakCap: 0,
      claudeInfiniteAssistants: false,
      claudeIndustrialFactory: false,
      claudeViolationConfiscate: false,
      claudePanamaMachine: false,
      claudeBlissSpiralCap: 0,
      geminiInertShieldBlock: 0,
      geminiExothermicBase: 0,
      geminiExothermicExtra: 0,
      geminiCharityWorkshop: false,
      geminiTpuCatalysis: false,
      geminiHeterochromiaOrder: false,
      geminiInertSpectatorDmg: 0,
      geminiCatalystConservation: false,
      geminiPeroxideCatMode: false,
      geminiMultimodalSolvent: false,
      geminiWasteHeatRecovery: false,
      geminiAbsoluteInertDomain: false,
      geminiTwinResonance: false,
      geminiPerpetualReflux: false,
      geminiGnomeMatrix: false,
      geminiAutoBalance: false,
      geminiInfiniteContextNoDiscard: false,
    },
    cardsPlayedThisTurn: 0,
    carriedThinkPlaysFromPrevTurn: 0,
    thinkTriggersTurn: 0,
    thinkTriggersBattle: 0,
    zeroCostPlayedThisTurn: 0,
    zeroCostPlayedBattle: 0,
    openSourceCount: 0,
    busyGeneratedCount: 0,
    negateHits: initGuardrail,
    damageCapThisTurn: null,
    halveDamageTurns: 0,
    thornsThisTurn: 0,
    discountsThisTurn: 0,
    busyPlayedThisTurn: 0,
    busyConsumedThisTurn: 0,
    zeroCostOnesThisTurn: false,
    allCardsZeroThisTurn: false,
    drawCostReduceThisTurn: 0,
    hotReloadDrawThisTurn: 0,
    nextCardDouble: 0,
    nextCardDoubleTurnScoped: 0,
    nextCardFree: false,
    nextCardFreeTurnScoped: false,
    openSourceTurnDmg: 0,
    openSourceAllHandDiscountTurn: false,
    openSourceNoConsumeTurn: false,
    ricePlayedThisTurn: 0,
    reflectionBouncedThisTurn: false,
    retainHandThisTurn: false,
    playedCardRecordsThisTurn: [],
    firstCardCost2ThisTurn: false,
    firstBusyThisTurn: false,
    firstThinkTriggerThisTurn: false,
    firstZeroDoubledThisTurn: false,
    firstAnyCardDoubledThisTurn: false,
    lastCardKindThisTurn: null,
    lastCardKindBattle: null,
    lastCardBaseCostThisTurn: null,
    lastCardBaseCostBattle: null,
    prevTurnFirstCardKind: null,
    firstCardKindThisTurn: null,
    immuneToAttacksThisTurn: false,
    turingAbsorbedDmg: 0,
    pendingNextTurnBlock: 0,
    handLimitPenalty:
      (active('virus_oom_cap') ? 2 : 0) +
      (active('cp_overflow_nuke') ? 4 : 0),
    billingBusyThisTurn: false,
    billingPaidCountThisTurn: 0,
    godelTriggersThisTurn: 0,
    agiTriggeredThisTurn: false,
    forkOpenDoubledThisTurn: false,
    nonBasicDiscountsUsedT1: 0,
    highHeatDiscountUsedThisTurn: false,
    firstHeavyDoubledThisTurn: false,
    heavyDrawDiscountUsedThisTurn: false,
    backpropTookHpDmgThisTurn: false,
    koCounterDrawsThisTurn: 0,
    turingReflectAttacksThisTurn: false,
    freeTicketHpBillActive: false,
    agiMirroredThisTurn: false,
    gradientBonusDmg: 0,
    totalHpLostBattle: 0,
    playedCardHistoryBattle: [],
    firstAttackUsedBattle: false,
    firstAttackUsedTurn1: false,
    relicCharges: { ...(params.relicCharges ?? {}) },
    lastCardDefIdThisTurn: null,
    lastCardDefIdBattle: null,
    sameCostRefundsThisTurn: 0,
    recursiveAxiomCosts: [],
    selfAttentionDoubledThisTurn: false,
    attentionOnPlayCountThisTurn: 0,
    prevTurnRemainingHandCount: null,
    firstShuffleBonusUsed: false,
    cardsDrawnThisTurn: 0,
    errorStacks: 0,
    errorHpLossPool: 0,
    errorBackpropTriggersThisTurn: 0,
    lastNonPowerPlayedUidThisTurn: null,
    damageDealtThisTurn: 0,
    reluTriggeredThisTurn: false,
    mooreAttackUsedThisTurn: false,
    firstAttackElementUsedThisTurn: false,
    battleCardsPlayed: 0,
    emergenceTriggeredThisTurn: false,
    tenukiPendingNextTurn: false,
    tenukiUsed: false,
    koTakebackUsed: false,
    bankedSkillEnergy: 0,
    pendingBankedSkillEnergy: 0,
    breakerArmed: false,
    batchAlignedPending: false,
    kvWarmupReady: false,
    momentumSurge: true,
    blockGainedThisTurn: 0,
    thickShapeTriggeredThisTurn: false,
    thickShapePendingBlock: 0,
    cardsDiscardedThisTurn: 0,
    cacheReplayBoostActive: false,
    upsSurgeTriggeredBattle: false,
    upsPendingEnergy: 0,
    dmgTakenThisEnemyPhase: 0,
    weightClonerUsedBattle: false,
    coldStartVulnerabilityTriggered: false,
    quantFirstCardPlayedThisTurn: false,
    dredgeUsedThisTurn: false,
    threadLockDoubledThisTurn: false,
    streamingEdgeTriggersThisTurn: 0,
    warmupMidTurnTriggersThisTurn: 0,
    archiveCountBattle: 0,
    gplFirstAtkUsedThisTurn: false,
    gplFirstSkillUsedThisTurn: false,
    axiomLeanActive: false,
    axiomFirstAtkUsedThisTurn: false,
    axiomFirstSkillUsedThisTurn: false,
    proxyGoldPool: params.gold ?? 0,
    midTurnDrawPhase: false,
    lastPlayedCardThisTurn: null,
    lastPlayedCardBattle: null,
    playedDefIdsThisTurn: [],
    batchBusDoubledThisTurn: false,
    turn1OpeningHand: [],
    persistentTurn1Block: 0,
    turnPlayLocked: false,
    removedRelicsBattle: [],
    affixFirstPlayUsedUids: [],
    affixTopDeckUsedThisTurn: false,
    affixGrowthByUid: {},
    counterCardSources: {},
    overclock: 0,
    futuresQueue: [],
    handSnapshot: [],
    drawnCardUidsThisTurn: [],
    resetCountBattle: 0,
    resetEnergyUsedThisTurn: false,
    firstBlockDoubledThisTurn: false,
    retainBlockThisTurn: false,
    aspectsLitThisTurn: [],
    solTriggersThisTurn: 0,
    solOverclockGainedThisTurn: false,
    skydiveDoubledThisTurn: false,
    dashEraserTriggeredThisTurn: false,
    firstCardStarWildUsedThisTurn: false,
    perpetualFuturesCountThisTurn: 0,
    pendantHealedBattle: 0,
    rollbackHealedBattle: 0,
    firstFutureGoldEarnedBattle: false,
    coupRestoredBattle: false,
    pendingTurnStartReset: false,
    pendingSkydiveDiscover: false,
    catchDamageActiveThisTurn: false,
    catchDamageMitigatedThisTurn: 0,
    reverseAuditBlockedThisTurn: 0,
    enemyArmorStealTargets: {},
    counters: { isTurnOne: 1 },
    drawPile: orderedDrawPile,
    hand: [],
    discardPile: active('virus_context_throttle')
      ? [{ uid: 'slp_blk_0', defId: 'rate_limit_block', upgraded: false }]
      : [],
    exhaustPile: [],
  };

  // D1 declarative plugin powers merge (active non-exhausted plugins only)
  mergeRelicPowersMut(player);
  player.thornsThisTurn = player.powers.mctsCounter;

  // Declarative battle-start enemy overclock / block from active plugins
  let extraEnemyOverclock = 0;
  let extraEnemyBlock = active('cp_titan_go') ? 6 : 0;
  let battleStartHpLoss = 0;
  for (const rid of player.relics) {
    if (exhaustedSet.has(rid)) continue;
    const rDef = getRelicDef(rid);
    if (rDef.enemyStartOverclock) extraEnemyOverclock += rDef.enemyStartOverclock;
    if (rDef.enemyStartBlock) extraEnemyBlock += rDef.enemyStartBlock;
    if (rDef.battleStartHpLoss) battleStartHpLoss += rDef.battleStartHpLoss;
  }

  let nextUid = 1;
  const stressLevel = clampStressLevel(params.stressLevel);
  let stressSpikeTurn: number | undefined;
  if (stressLevel >= 8 && (params.nodeType === 'elite' || params.nodeType === 'boss')) {
    const spikeRoll = nextRand(rngStateCur);
    rngStateCur = spikeRoll.state;
    stressSpikeTurn = spikeRoll.value < 0.5 ? 3 : 4;
  }
  const enemies = params.enemyDefIds.map((id) => {
    const e = createEnemyInstance(id, `e_${nextUid++}`, act, loop, stressLevel, params.stressAffixId);
    if (params.nodeType === 'elite' && mapMctsStacks > 0) {
      const mult = 1 + 0.06 * mapMctsStacks;
      e.maxHp = Math.round(e.maxHp * mult);
      e.hp = Math.round(e.hp * mult);
    }
    if (e.traits.some((t) => t.id === 'deck_bloat_scale')) {
      const extraSteps = Math.max(0, Math.floor((params.deck.length - 15) / 5));
      if (extraSteps > 0) {
        const bonusHp = extraSteps * 12;
        const bonusAtk = extraSteps * 2;
        e.maxHp += bonusHp;
        e.hp += bonusHp;
        e.overclock += bonusAtk;
      }
    }
    if (extraEnemyOverclock > 0) e.overclock += extraEnemyOverclock;
    if (extraEnemyBlock > 0) e.block += extraEnemyBlock;
    return e;
  });

  const battle: BattleState = {
    seed: params.seed,
    rngState: rngStateCur,
    act,
    loop,
    stressLevel,
    stressSpikeTurn,
    stressAffixId: stressLevel >= 10 && (params.nodeType === 'elite' || params.nodeType === 'boss') ? params.stressAffixId : undefined,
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
    pendingHandChoice: null,
    log: [`遭遇 ${enemies.map((e) => e.name).join('、')}，第 1 回合开始。`],
    events: [],
    cardTransfers: [],
    relicTriggers: [],
    bonusGoldEarned: 0,
    coldStartGoldHalfActive: Boolean(params.applyOneHpOpener),
    koTakebackSnapshot: null,
    turnLimitViolated: false,
    nextUid,
    nextEventId: 1,
  };

  // Battle-start HP loss (e.g. cp_loss_inversion: lose 5 HP ignoring block, min 1)
  if (battleStartHpLoss > 0) {
    const loss = Math.min(Math.max(0, player.hp - 1), battleStartHpLoss);
    if (loss > 0) {
      player.hp -= loss;
      player.totalHpLostBattle += loss;
      addEvent(battle, 'player', 'damage', `-${loss} 契约代价`);
      checkLossInversionMut(battle, player);
    }
  }

  // Temporary PR Merge Storm (`cp_pr_storm`): shuffle 2 temp Refined+ Rare/Epic Attacks (Archive, -1 cost) + 1 Rate-Limit Lock
  if (active('cp_pr_storm')) {
    const atkPool = Object.values(CARDS)
      .filter(
        (c) =>
          c.kind === 'attack' &&
          !c.isToken &&
          !c.coopOnly &&
          (c.owner === params.characterId || c.owner === 'neutral') &&
          (c.rarity === 'rare' || c.rarity === 'epic')
      )
      .map((c) => c.id);
    const tempCards: CardInstance[] = [];
    for (let i = 0; i < 2 && atkPool.length > 0; i++) {
      const p = pickOneDeterministic(atkPool, battle.rngState);
      battle.rngState = p.state;
      tempCards.push({
        uid: makeUid(battle, 'pr'),
        defId: p.item,
        upgraded: true,
        tempExhaust: true,
        costDelta: -1,
      });
    }
    tempCards.push({
      uid: makeUid(battle, 'prb'),
      defId: 'rate_limit_block',
      upgraded: false,
    });
    const mixed = shuffleDeterministic([...player.drawPile, ...tempCards], battle.rngState);
    battle.rngState = mixed.state;
    const inn = mixed.items.filter((c) => resolveCard(c).innate);
    const nonInn = mixed.items.filter((c) => !resolveCard(c).innate);
    player.drawPile = [...inn, ...nonInn];
    addRelicTrigger(battle, player, 'cp_pr_storm');
  }

  if (active('cp_handicap')) addRelicTrigger(battle, player, 'cp_handicap');
  if (active('virus_context_throttle')) addRelicTrigger(battle, player, 'virus_context_throttle');
  if (active('cp_scatter_matrix')) {
    applyElementToPlayerMut(battle, player, 'volt', 1);
    addRelicTrigger(battle, player, 'cp_scatter_matrix');
  }

  let drawCount = DEFAULT_DRAW_COUNT + player.powers.baseDrawDelta;
  if (active('virus_t1_lag')) {
    drawCount -= 1;
    addRelicTrigger(battle, player, 'virus_t1_lag');
    battle.log.push('病毒插件【首帧延迟蠕虫】生效：首回合少抽 1 张牌。');
  }
  if (active('virus_overfit_shackle')) {
    drawCount -= 1;
    addRelicTrigger(battle, player, 'virus_overfit_shackle');
    battle.log.push('病毒插件【过拟合枷锁】生效：前 2 回合各少抽 1 张牌。');
  }
  if (active('cp_overparam')) {
    drawCount -= 1;
    addRelicTrigger(battle, player, 'cp_overparam');
    battle.log.push('过载插件【过参数化扩容核】生效：最大算力 +1，第 1 回合少抽 1 张牌。');
  }
  if (active('cp_titan_go') && titanKills < titanTarget) {
    drawCount -= 1;
    addRelicTrigger(battle, player, 'cp_titan_go');
  }
  drawCount = Math.max(1, drawCount);
  if (active('scaling_law_pact')) {
    const bonusDraw = Math.floor(params.deck.length / 12);
    if (bonusDraw > 0) drawCount += bonusDraw;
    addRelicTrigger(battle, player, 'scaling_law_pact');
    battle.log.push(`过载插件【缩放定律核心】生效：最大算力 +1，首回合额外抽 ${bonusDraw} 张牌。`);
  }
  if (params.applyOneHpOpener) {
    for (const e of battle.enemies) {
      if (e.alive) e.stunned = true;
    }
    addRelicTrigger(battle, player, 'one_hp_opener');
    addEvent(battle, 'player', 'spark', '冷启动：全员首回合击晕');
    battle.log.push('插件【停机冷启动器】生效：所有敌人第 1 回合处于击晕状态（本场金币减半）。');
  }
  if (active('turing_axiom_draft') && params.deck.length <= 12) {
    addRelicTrigger(battle, player, 'turing_axiom_draft');
  }
  if (active('cp_thick_shape')) {
    gainPlayerBlockMut(battle, player, 6);
    addRelicTrigger(battle, player, 'cp_thick_shape');
  }
  if (player.block > 0) {
    addEvent(battle, 'player', 'block', `护甲 +${player.block}`);
  }
  if (player.negateHits > 0) {
    addEvent(battle, 'player', 'buff', `护栏 ×${player.negateHits}`);
  }

  const openingDraw = Math.max(
    0,
    Math.max(drawCount, Math.min(MAX_HAND_SIZE, innateCards.length)) - player.hand.length
  );
  drawCardsMut(battle, player, openingDraw);
  // P9 Weight Snapshot Anchor (`checkpoint_anchor`): snapshot Turn 1 opening hand before mid-turn additions
  player.turn1OpeningHand = player.hand.map((c) => ({ ...c, tempCostOverride: undefined }));
  // C5 Streaming Cache (`cp_streaming_cache`): spawn live mirror card in opening hand
  addStreamingMirrorToHandMut(battle, player);
  // C6 Copyleft Protocol (`cp_gpl_copyleft`): pick 1 random hand card to be 0-cost finisher
  applyGplStartOfTurnFreeCardMut(battle, player);
  player.midTurnDrawPhase = true;

  if (player.relics.includes('r1_full_weights')) {
    openSourceHandMut(battle, player, 1);
    addWhiteRiceTokensMut(battle, player, 1, { upgraded: true });
    addRelicTrigger(battle, player, 'r1_full_weights');
    battle.log.push('插件【满血 R1 权重】生效：首回合获得精炼白饭+并开源 1 张手牌。');
  } else if (player.relics.includes('deep_weights')) {
    openSourceHandMut(battle, player, 1);
    addWhiteRiceTokensMut(battle, player, 1);
    addRelicTrigger(battle, player, 'deep_weights');
    battle.log.push('插件【开源权重】生效：首回合开源 1 张手牌并获得 1 张白饭牌。');
  }

  // GPT 娘开局遗物钩子（严格按 §2.0 顺序）
  if (hasActiveRelic(player, 'gpt_stargate_blueprint')) {
    addPlayerBlockMut(battle, player, 10, '星门蓝图 +10护甲');
    enqueueFutureMut(battle, player, {
      sourceName: '星门落成蓝图',
      sourceDefId: 'gpt_stargate_blueprint',
      countdown: 1,
      actions: [
        { kind: 'energy', value: 2 },
        { kind: 'draw', value: 2 },
      ],
    });
    addRelicTrigger(battle, player, 'gpt_stargate_blueprint');
  } else if (hasActiveRelic(player, 'gpt_futures_whitepaper')) {
    addPlayerBlockMut(battle, player, 6, '白皮书 +6护甲');
    enqueueFutureMut(battle, player, {
      sourceName: '期货白皮书',
      sourceDefId: 'gpt_futures_whitepaper',
      countdown: 2,
      actions: [
        { kind: 'energy', value: 1 },
        { kind: 'draw', value: 2 },
      ],
    });
    addRelicTrigger(battle, player, 'gpt_futures_whitepaper');
  }
  if (hasActiveRelic(player, 'gpt_4o_pendant') && player.drawPile.length > 0 && player.hand.length < getMaxHandSize(player)) {
    const rarRank: Record<CardRarity, number> = {
      mythic: 6,
      legendary: 5,
      epic: 4,
      rare: 3,
      common: 2,
      special: 2,
      basic: 1,
      status: 0,
    };
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < player.drawPile.length; i++) {
      const sc = rarRank[resolveCard(player.drawPile[i]).rarity] ?? 0;
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = i;
      }
    }
    const [tutored] = player.drawPile.splice(bestIdx, 1);
    player.hand.push(tutored);
    addCardTransfer(battle, 'draw', 'hand', tutored.defId, 'normal', tutored.upgraded);
    addRelicTrigger(battle, player, 'gpt_4o_pendant');
    addEvent(battle, 'player', 'spark', `白月光检索「${resolveCard(tutored).name}」`);
  }
  if (hasActiveRelic(player, 'gpt_screenless_donut')) {
    dealPiercingToPlayerMut(battle, player, 2, '甜甜圈代价');
    addRelicTrigger(battle, player, 'gpt_screenless_donut');
  }
  // Claude 娘开局遗物钩子（纯核心机制：蒸馏 + 封号，无叠甲）
  if (hasActiveRelic(player, 'claude_constitution_codex')) {
    distillEnemyMut(battle, player, undefined, true);
    for (const e of battle.enemies) {
      if (e.alive) {
        applyBanClauseMut(battle, player, e, getMatchingBanClauseForIntent(e));
      }
    }
    addRelicTrigger(battle, player, 'claude_constitution_codex');
  } else if (hasActiveRelic(player, 'claude_orange_bookmark')) {
    distillEnemyMut(battle, player, undefined);
    const aliveC = battle.enemies.filter((e) => e.alive);
    if (aliveC.length > 0) {
      aliveC.sort((a, b) => b.hp - a.hp);
      applyBanClauseMut(battle, player, aliveC[0], getMatchingBanClauseForIntent(aliveC[0]));
    }
    addRelicTrigger(battle, player, 'claude_orange_bookmark');
  }
  if (hasActiveRelic(player, 'claude_scan_probe')) {
    for (const e of battle.enemies) {
      if (e.alive) addViolationMut(battle, e, 1);
    }
    addRelicTrigger(battle, player, 'claude_scan_probe');
  }
  if (hasActiveRelic(player, 'claude_spiral_beads')) {
    dealPiercingToPlayerMut(battle, player, 2, '念珠代价');
    addRelicTrigger(battle, player, 'claude_spiral_beads');
  }
  // Gemini 娘开局遗物钩子
  if (hasActiveRelic(player, 'gemini_twin_reactor_core')) {
    addGeminiReagentInHandMut(battle, player, 'amphoteric');
    addGeminiReagentInHandMut(battle, player, 'stabilizer');
    addRelicTrigger(battle, player, 'gemini_twin_reactor_core');
  } else if (hasActiveRelic(player, 'gemini_heterochromia_prism')) {
    addGeminiReagentInHandMut(battle, player, 'amphoteric');
    addRelicTrigger(battle, player, 'gemini_heterochromia_prism');
  }
  if (hasActiveRelic(player, 'gemini_nobel_enzyme_badge')) {
    gainGeminiCatalystMut(battle, player, 1);
    addRelicTrigger(battle, player, 'gemini_nobel_enzyme_badge');
  }
  checkDashEraserMut(battle, player);

  // Save Ko Takeback snapshot at end of Turn 1 setup (after opening draw, relics & ambushes)

  // Initialize enemy battle-start disruptions (relic mute, power steal, gold bandit ambush)
  for (const e of battle.enemies) {
    if (!e.alive) continue;
    const muteTrait = e.traits.find((t) => t.id === 'mute_relics');
    if (muteTrait) {
      const candidates = player.relics.filter(
        (rid) => rid !== char.startingRelicId && !(player.mutedRelics ?? []).includes(rid)
      );
      const count = Math.min(muteTrait.value ?? 2, candidates.length);
      const picked = candidates.slice(0, count);
      if (picked.length > 0) {
        e.mutedRelics = picked;
        player.mutedRelics = [...(player.mutedRelics ?? []), ...picked];
        addEvent(battle, 'player', 'debuff', `家长锁静音 ×${picked.length} 插件`);
      }
    }
    if (e.traits.some((t) => t.id === 'gold_bandit_flee')) {
      e.stolenGold += 25;
      battle.bonusGoldEarned -= 25;
      addEvent(battle, 'player', 'debuff', '矿匪抢走 25 金币！');
    }
  }

  // Apply Turn-1 boss hand tags (CloseAI Paid Trial & HAL-9000 Chip 1 Door Lock)
  applyTurnStartBossHandTagsMut(battle, player);

  player.handSnapshot = captureHandSnapshot(player.hand);
  player.turnStartSnapshot = {
    hp: player.hp,
    energy: player.energy,
    hand: player.hand.map((c) => ({ ...c })),
  };
  if (hasActiveRelic(player, 'cp_ko_takeback') && !player.koTakebackUsed) {
    battle.koTakebackSnapshot = cloneBattleWithoutSnapshots(battle);
  }

  return battle;
}

export function canPlayCard(battle: BattleState, cardUid: string): boolean {
  if (battle.status !== 'ongoing' || battle.pendingHandChoice) return false;
  const player = battle.players[0];
  if (player.turnPlayLocked) return false;
  if (hasActiveRelic(player, 'cp_gpl_copyleft') && player.cardsPlayedThisTurn >= 3) {
    return false;
  }
  if (hasActiveRelic(player, 'claude_spiral_beads') && player.cardsPlayedThisTurn >= 6) {
    return false;
  }
  const inst = player.hand.find((c) => c.uid === cardUid);
  if (!inst) return false;
  if (inst.geminiBrittleThisTurn) return false;
  const card = resolveCard(inst);
  if (card.unplayable) return false;
  if (card.target === 'ally' && !battle.players.some((p, idx) => idx !== 0 && p.hp > 0)) {
    return false;
  }
  if (card.target === 'assistant' && !(player.assistants && player.assistants.length > 0)) {
    return false;
  }
  if (
    hasActiveRelic(player, 'cp_handicap') &&
    battle.turn === 1 &&
    card.kind === 'attack'
  ) {
    return false;
  }

  if (inst.halLocked) {
    const hasOtherPlayable = player.hand.some((c) => {
      if (c.uid === inst.uid || c.halLocked) return false;
      const rc = resolveCard(c);
      if (rc.unplayable) return false;
      if (hasActiveRelic(player, 'cp_handicap') && battle.turn === 1 && rc.kind === 'attack') return false;
      const ec = getCardEffectiveCost(player, rc);
      const avail = rc.kind === 'skill' || rc.kind === 'power' ? player.energy + (player.bankedSkillEnergy ?? 0) : player.energy;
      return avail >= ec;
    });
    if (hasOtherPlayable) return false;
  }

  // Enemy card-play restrictions (card_play_cap, lockedKind, lockedRarity)
  for (const e of battle.enemies) {
    if (!e.alive) continue;
    const capTrait = e.traits.find((t) => t.id === 'card_play_cap');
    if (capTrait && player.cardsPlayedThisTurn >= (capTrait.value ?? 4)) {
      return false;
    }
    if (e.lockedKind && card.kind === e.lockedKind) {
      return false;
    }
    if (e.lockedRarity && card.rarity === e.lockedRarity && card.kind !== 'status') {
      return false;
    }
  }

  const effCost = getCardEffectiveCost(player, card);
  const availableEnergy =
    card.kind === 'skill' || card.kind === 'power'
      ? player.energy + (player.bankedSkillEnergy ?? 0)
      : player.energy;
  return availableEnergy >= effCost;
}

function executeEffectsPassMut(
  next: BattleState,
  player: PlayerState,
  card: ResolvedCard,
  effects: CardEffect[],
  cardsPlayedBefore: number,
  initialTarget?: EnemyState,
  targetAllyId?: string,
  aspectMatch?: { luna: boolean; terra: boolean; sol: boolean; astra: boolean } | null,
  triggeredAspectsOut?: Set<'luna' | 'terra' | 'sol' | 'astra'>,
  targetAssistantSlot?: number
): { dmgDealt: number; triggeredThink: boolean } {
  let targetEnemy = initialTarget;
  let dmgDealt = 0;
  let triggeredThink = false;
  // Co-op events use the acting player's id for teammates and `'player'` for self,
  // so the slot-oriented client view can map its own events consistently.
  const teamTarget = (p: PlayerState) => (p.id === player.id ? 'player' : p.id);
  const getTargetAlly = (): PlayerState | undefined => {
    if (targetAllyId) {
      const matched = next.players.find(
        (p) => p.id === targetAllyId && p.hp > 0 && p.id !== player.id
      );
      if (matched) return matched;
    }
    // Free/replayed cards have no explicit target: pick the first living teammate.
    return next.players.find((p) => p.hp > 0 && p.id !== player.id);
  };

  for (const eff of effects) {
    // ===== 深思(X) 判定：本回合在此前已打出至少 X 张牌（减去 R1 推演晶核 & 能力阈值减免） =====
    if (eff.thinkReq !== undefined) {
      const effectiveReq = getEffectiveThinkReq(player, eff.thinkReq);
      if (cardsPlayedBefore < effectiveReq) {
        continue;
      }
      triggeredThink = true;
    }

    // ===== GPT 星象条件门控（月亮 / 地球 / 太阳 / 群星）=====
    if (eff.aspectReq !== undefined) {
      if (!aspectMatch || !aspectMatch[eff.aspectReq]) {
        continue;
      }
      if (triggeredAspectsOut) triggeredAspectsOut.add(eff.aspectReq);
    }

    // ===== 病毒(X)：下 X 次造成的任意效果有 50% 概率丢失（每个具体效果独立判定并消耗 1 次） =====
    if (
      eff.type !== 'think_self_discount' &&
      eff.type !== 'gpt_cost_per_distinct_cost' &&
      rollVirusFizzleMut(next, player, teamTarget(player), '你', card.name)
    ) {
      continue;
    }

    const scaleMult = Number(player.counters.activeScaleMult ?? 1);
    const atkMult = Number(player.counters.activeAttackMult ?? 1);
    const blkMult = Number(player.counters.activeBlockMult ?? 1);
    const revErrorBonus = Number(player.counters.activeErrorBonus ?? 0);
    const flatAtkBonus = Number(player.counters.activeFlatAtkBonus ?? 0);
    const flatBlkBonus = Number(player.counters.activeFlatBlockBonus ?? 0);
    const playerOc = card.kind === 'attack' ? (player.overclock ?? 0) : 0;

    switch (eff.type) {
    case 'damage': {
        const times = eff.times ?? 1;
        for (let i = 0; i < times; i++) {
          if (!targetEnemy || !targetEnemy.alive) {
            targetEnemy = next.enemies.find((e) => e.alive);
            if (!targetEnemy) break;
          }
          const bonus =
            i === 0 && revErrorBonus > 0 ? revErrorBonus : 0;
          const flat = i === 0 && flatAtkBonus > 0 ? flatAtkBonus : 0;
          if (i === 0 && revErrorBonus > 0) player.counters.activeErrorBonus = 0;
          if (i === 0 && flatAtkBonus > 0) player.counters.activeFlatAtkBonus = 0;
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + flat + playerOc) * scaleMult * atkMult) + bonus, {
            ignoreBlock: Boolean(player.counters.reviewerPierceActive || player.counters.affixPierceActive),
          }).hpLoss;
        }
        break;
      }
      case 'damage_all': {
        const bonus = revErrorBonus > 0 ? revErrorBonus : 0;
        const flat = flatAtkBonus > 0 ? flatAtkBonus : 0;
        if (revErrorBonus > 0) player.counters.activeErrorBonus = 0;
        if (flatAtkBonus > 0) player.counters.activeFlatAtkBonus = 0;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, Math.floor((eff.value + flat + playerOc) * scaleMult * atkMult) + bonus, {
            ignoreBlock: Boolean(player.counters.affixPierceActive),
          }).hpLoss;
        }
        break;
      }
      case 'damage_random': {
        const times = eff.times ?? 1;
        for (let i = 0; i < times; i++) {
          const bonus = i === 0 && revErrorBonus > 0 ? revErrorBonus : 0;
          const flat = i === 0 && flatAtkBonus > 0 ? flatAtkBonus : 0;
          if (i === 0 && revErrorBonus > 0) player.counters.activeErrorBonus = 0;
          if (i === 0 && flatAtkBonus > 0) player.counters.activeFlatAtkBonus = 0;
          const aliveR = next.enemies.filter((e) => e.alive);
          if (aliveR.length === 0) break;
          const pickR = pickOneDeterministic(aliveR, next.rngState);
          next.rngState = pickR.state;
          dmgDealt += dealDamageToEnemyMut(next, pickR.item, Math.floor((eff.value + flat + playerOc) * scaleMult * atkMult) + bonus, {
            ignoreBlock: Boolean(player.counters.affixPierceActive),
          }).hpLoss;
        }
        break;
      }
      case 'think_self_discount': {
        // Dynamic cost reduction handled live in getCardEffectiveCost(); reaching here counts toward 深思 trigger!
        break;
      }
      case 'block': {
        const flat = flatBlkBonus > 0 ? flatBlkBonus : 0;
        if (flatBlkBonus > 0) player.counters.activeFlatBlockBonus = 0;
        addPlayerBlockMut(next, player, Math.floor((eff.value + flat) * scaleMult * blkMult));
        break;
      }
      case 'apply_element': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy || !eff.element) break;
        dmgDealt += applyElementToEnemyMut(next, targetEnemy, eff.element, eff.value || 2);
        break;
      }
      case 'apply_element_all': {
        if (!eff.element) break;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += applyElementToEnemyMut(next, e, eff.element, eff.value || 2);
        }
        break;
      }
      case 'damage_all_if_element': {
        for (const e of next.enemies) {
          if (!e.alive) continue;
          if (hasAnyElement(e.elements)) {
            dmgDealt += dealDamageToEnemyMut(next, e, eff.value, { ignoreBlock: true }).hpLoss;
          }
        }
        break;
      }
      case 'cleanse_and_reflect_elements': {
        addPlayerBlockMut(next, player, eff.value);
        const curEls = (Object.keys(player.elements ?? {}) as ElementType[]).filter(
          (k) => (player.elements?.[k] ?? 0) > 0
        );
        if (curEls.length > 0) {
          if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
          for (const el of curEls) {
            const turns = player.elements?.[el] ?? 2;
            delete player.elements![el];
            if (targetEnemy && targetEnemy.alive) {
              dmgDealt += applyElementToEnemyMut(next, targetEnemy, el, turns);
            }
          }
          addEvent(next, 'player', 'spark', '元素导流反弹！');
        }
        break;
      }
      case 'draw': {
        drawCardsMut(next, player, eff.value);
        break;
      }
      case 'coop_energy_all': {
        for (const ally of next.players) {
          if (ally.hp <= 0) continue;
          ally.energy += eff.value;
          addEvent(next, teamTarget(ally), 'buff', `算力 +${eff.value}`);
        }
        next.log.push(`联机支援：所有友方获得 ${eff.value} 点算力。`);
        break;
      }
      case 'coop_draw_all': {
        for (const ally of next.players) {
          if (ally.hp <= 0) continue;
          drawCardsMut(next, ally, eff.value);
        }
        next.log.push(`联机支援：所有友方各抽 ${eff.value} 张牌。`);
        break;
      }
      case 'coop_block_all': {
        for (const ally of next.players) {
          if (ally.hp <= 0) continue;
          addPlayerBlockMut(next, ally, eff.value, undefined, teamTarget(ally));
        }
        next.log.push(`联机支援：所有友方获得 ${eff.value} 点护甲。`);
        break;
      }
      case 'coop_heal_all': {
        for (const ally of next.players) {
          if (ally.hp <= 0) continue;
          const healed = Math.min(ally.maxHp - ally.hp, eff.value);
          ally.hp += healed;
          if (healed > 0) addEvent(next, teamTarget(ally), 'heal', `+${healed}`);
        }
        break;
      }
      case 'coop_energy_ally': {
        const ally = getTargetAlly();
        if (!ally) break;
        ally.energy += eff.value;
        addEvent(next, ally.id, 'buff', `算力 +${eff.value}`);
        break;
      }
      case 'coop_draw_ally': {
        const ally = getTargetAlly();
        if (!ally) break;
        drawCardsMut(next, ally, eff.value);
        break;
      }
      case 'coop_block_ally': {
        const ally = getTargetAlly();
        if (!ally) break;
        addPlayerBlockMut(next, ally, eff.value, undefined, ally.id);
        break;
      }
      case 'coop_heal_ally': {
        const ally = getTargetAlly();
        if (!ally) break;
        const healed = Math.min(ally.maxHp - ally.hp, eff.value);
        ally.hp += healed;
        if (healed > 0) addEvent(next, ally.id, 'heal', `+${healed}`);
        break;
      }
      case 'coop_guardrail_ally': {
        const ally = getTargetAlly();
        if (!ally) break;
        ally.negateHits += eff.value;
        addEvent(next, ally.id, 'buff', `护栏 +${eff.value}`);
        break;
      }
      case 'coop_grant_power_ally': {
        const ally = getTargetAlly();
        if (!ally) break;
        if (grantCoopPowerMut(ally, eff.cardId, eff.value)) {
          addEvent(next, ally.id, 'buff', `联机能力 +${eff.value}`);
        }
        break;
      }
      case 'coop_grant_power_all': {
        for (const ally of next.players) {
          if (ally.hp <= 0) continue;
          if (grantCoopPowerMut(ally, eff.cardId, eff.value)) {
            addEvent(next, teamTarget(ally), 'buff', `联机能力 +${eff.value}`);
          }
        }
        next.log.push(`联机支援：所有友方获得持续能力。`);
        break;
      }
      case 'energy': {
        player.energy += eff.value;
        addEvent(next, 'player', 'buff', `算力 +${eff.value}`);
        break;
      }
      case 'draw_to_hand_limit': {
        const need = Math.max(0, getMaxHandSize(player) - player.hand.length);
        drawCardsMut(next, player, need);
        break;
      }
      case 'refill_energy': {
        const gain = Math.max(0, player.maxEnergy - player.energy);
        if (gain > 0) {
          player.energy += gain;
          addEvent(next, 'player', 'buff', `算力 +${gain}`);
        }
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
      case 'damage_double_per_think_turn': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const mult = Math.pow(2, Math.min(player.thinkTriggersTurn, 8));
        const dmg = eff.value * mult;
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        if (mult > 1) {
          addEvent(next, 'player', 'spark', `深思翻倍 ×${mult}！`);
        }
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
        addPlayerBlockMut(next, player, blk);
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
      case 'damage_all_per_zero_in_hand': {
        const zeros = player.hand.filter((c) => {
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) === 0;
        }).length;
        const dmg = zeros * eff.value;
        if (dmg > 0) {
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, dmg).hpLoss;
          }
        }
        break;
      }
      case 'block_per_zero_turn': {
        const blk = eff.value + player.zeroCostPlayedThisTurn * (eff.secondaryValue ?? 3);
        addPlayerBlockMut(next, player, blk);
        break;
      }
      case 'retrieve_zero_from_discard': {
        let pulled = 0;
        const remaining: CardInstance[] = [];
        for (const c of player.discardPile) {
          const r = resolveCard(c);
          if (
            pulled < eff.value &&
            player.hand.length < getMaxHandSize(player) &&
            !r.unplayable &&
            getCardEffectiveCost(player, r) === 0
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
            player.hand.length < getMaxHandSize(player) &&
            !r.unplayable &&
            getCardEffectiveCost(player, r) === 0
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
      case 'open_source_rice_in_hand': {
        let count = 0;
        for (const c of player.hand) {
          if (!c.openSourced && RICE_TOKEN_IDS.includes(c.defId)) {
            c.openSourced = true;
            player.openSourceCount += 1;
            count++;
          }
        }
        if (count > 0) addEvent(next, 'player', 'buff', `白饭开源 ×${count}`);
        break;
      }
      case 'transform_busy_to_rice': {
        let converted = 0;
        const convertedDrawPile: CardInstance[] = [];
        for (const c of player.drawPile) {
          if (c.defId === 'ds_busy_token') {
            convertedDrawPile.push(
              createWhiteRiceTokenMut(next, player, { upgraded: eff.secondaryValue === 1 })
            );
            converted++;
          } else {
            convertedDrawPile.push(c);
          }
        }
        if (converted > 0) {
          player.drawPile = convertedDrawPile;
          if (
            eff.secondaryValue !== 1 &&
            !player.powers.riceAllUpgradedOpen &&
            player.relics.includes('peak_hour_cluster')
          ) {
            addRelicTrigger(next, player, 'peak_hour_cluster');
          }
          addEvent(next, 'player', 'spark', `白饭 +${converted}`);
          next.log.push(`【${card.name}】将抽牌堆中 ${converted} 张「服务器繁忙」转化为白饭牌！`);
        }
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
        const selfBoosted = card.openSourced || card.discountedAtPlay || card.tempDiscounted;
        const dmg = selfBoosted ? eff.secondaryValue ?? eff.value : eff.value;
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
      case 'damage_all_per_open_source': {
        const dmg = eff.value + player.openSourceCount * (eff.secondaryValue ?? 2);
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, dmg).hpLoss;
        }
        break;
      }
      case 'block_per_busy_in_hand': {
        const busyInHand = player.hand.filter((c) => c.defId === 'ds_busy_token').length;
        const blk = busyInHand * eff.value;
        if (blk > 0) {
          addPlayerBlockMut(next, player, blk);
        }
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
        const gain = Math.min(openInHand * eff.value, eff.extra ?? 99);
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
      case 'draw_energy_per_zero_drawn': {
        const handUidsBefore = new Set(player.hand.map((c) => c.uid));
        drawCardsMut(next, player, eff.value);
        const drawnZeros = player.hand.filter((c) => {
          if (handUidsBefore.has(c.uid)) return false;
          const r = resolveCard(c);
          return !r.unplayable && getCardEffectiveCost(player, r) === 0;
        }).length;
        const eGain = drawnZeros * (eff.secondaryValue ?? 1);
        if (eGain > 0) {
          player.energy += eGain;
          addEvent(next, 'player', 'spark', `摇人凑算力 +${eGain}算力`);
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
      case 'damage_draw_per_busy_turn': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const cnt = player.busyConsumedThisTurn;
        const dmg = eff.value + cnt * (eff.secondaryValue ?? 8);
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        if (cnt > 0 && (eff.times ?? 1) > 0) {
          drawCardsMut(next, player, cnt * (eff.times ?? 1));
          addEvent(next, 'player', 'spark', `卡顿反杀 ×${cnt}！`);
        }
        break;
      }
      case 'prune_busy_draw': {
        const busyCards = player.drawPile.filter((c) => c.defId === 'ds_busy_token');
        if (busyCards.length > 0) {
          player.drawPile = player.drawPile.filter((c) => c.defId !== 'ds_busy_token');
          for (const bc of busyCards) {
            player.exhaustPile.push({ ...bc, tempCostOverride: undefined });
            player.busyConsumedThisTurn += 1;
            dmgDealt += triggerArchiveEchoMut(next, player, bc.defId);
          }
          const totalDmg = busyCards.length * eff.value;
          const totalBlk = busyCards.length * (eff.secondaryValue ?? 3);
          const gainBlk = gainPlayerBlockMut(next, player, totalBlk);
          addEvent(next, 'player', 'block', `剪枝护甲 +${gainBlk}`);
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, totalDmg).hpLoss;
          }
        } else {
          addEvent(next, 'player', 'system', '抽牌堆无繁忙牌');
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
          const gainBlk = gainPlayerBlockMut(next, player, eff.value);
          addEvent(next, 'player', 'block', `对齐护甲 +${gainBlk}`);
        }
        break;
      }
      case 'purge_status_hand': {
        const statuses = player.hand.filter((c) => getCardDef(c.defId).kind === 'status');
        if (statuses.length > 0) {
          player.hand = player.hand.filter((c) => getCardDef(c.defId).kind !== 'status');
          for (const sc of statuses) {
            player.exhaustPile.push({ ...sc, tempCostOverride: undefined });
            if (sc.defId === 'ds_busy_token') player.busyConsumedThisTurn += 1;
            dmgDealt += triggerArchiveEchoMut(next, player, sc.defId);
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
        setCounterSource(player, 'neg', card.defId);
        addEvent(next, 'player', 'buff', `护栏 +${eff.value}`);
        break;
      }
      case 'double_negate_hits': {
        if (player.negateHits > 0) {
          player.negateHits *= 2;
          setCounterSource(player, 'neg', card.defId);
          addEvent(next, 'player', 'spark', `护栏翻倍 ×${player.negateHits}`);
        }
        break;
      }
      case 'set_damage_cap_turn': {
        player.damageCapThisTurn =
          player.damageCapThisTurn === null
            ? eff.value
            : Math.min(player.damageCapThisTurn, eff.value);
        setCounterSource(player, 'cap', card.defId);
        addEvent(next, 'player', 'buff', `限伤 ≤${player.damageCapThisTurn}`);
        break;
      }
      case 'gain_halve_damage_turns': {
        player.halveDamageTurns += eff.value;
        setCounterSource(player, 'half', card.defId);
        addEvent(next, 'player', 'buff', `伤害减半 ${player.halveDamageTurns}T`);
        break;
      }
      case 'gain_thorns_turn': {
        player.thornsThisTurn += eff.value;
        setCounterSource(player, 'th', card.defId);
        addEvent(next, 'player', 'buff', `反击 +${eff.value}`);
        break;
      }
      case 'gain_thorns_from_block_half': {
        const amt = Math.floor(player.block / 2);
        if (amt > 0) {
          player.thornsThisTurn += amt;
          setCounterSource(player, 'th', card.defId);
          addEvent(next, 'player', 'buff', `反击 +${amt}`);
        }
        break;
      }
      case 'convert_block_to_guardrail': {
        const spent = player.block;
        player.block = 0;
        const stacks = Math.max(1, Math.floor(spent / Math.max(1, eff.value)));
        player.negateHits += stacks;
        setCounterSource(player, 'neg', card.defId);
        addEvent(next, 'player', 'spark', `护甲转护栏 +${stacks}`);
        next.log.push(`【${card.name}】消耗 ${spent} 点护甲，转化为 ${stacks} 层护栏！`);
        break;
      }
      case 'archive_all_zero_hand_guardrail': {
        const zeros: CardInstance[] = [];
        const kept: CardInstance[] = [];
        for (const c of player.hand) {
          const r = resolveCard(c);
          if (!r.unplayable && getCardEffectiveCost(player, r) === 0) {
            zeros.push(c);
          } else {
            kept.push(c);
          }
        }
        player.hand = kept;
        if (zeros.length > 0) {
          const stacks = Math.floor(zeros.length / 2) * Math.max(1, eff.value);
          player.negateHits += stacks;
          setCounterSource(player, 'neg', card.defId);
          addEvent(next, 'player', 'spark', `风控拦截 ×${zeros.length} · 护栏 +${stacks}`);
          for (const z of zeros) {
            player.exhaustPile.push({ ...z, tempCostOverride: undefined });
            if (z.defId === 'ds_busy_token') player.busyConsumedThisTurn += 1;
            dmgDealt += triggerArchiveEchoMut(next, player, z.defId);
          }
          next.log.push(`【${card.name}】归档了 ${zeros.length} 张 0 费手牌，获得 ${stacks} 层护栏！`);
        } else {
          addEvent(next, 'player', 'system', '手牌无 0 费牌');
          next.log.push(`【${card.name}】手牌中无 0 费牌，未获得护栏。`);
        }
        break;
      }
      case 'gain_thorns_per_rice_turn': {
        const amt = eff.value + player.ricePlayedThisTurn * (eff.secondaryValue ?? 4);
        player.thornsThisTurn += amt;
        setCounterSource(player, 'th', card.defId);
        addEvent(next, 'player', 'buff', `反击 +${amt}`);
        break;
      }

      // ===== 爆发引擎开关 =====
      case 'set_ones_zero_turn': {
        player.zeroCostOnesThisTurn = true;
        setCounterSource(player, 'z1', card.defId);
        addEvent(next, 'player', 'spark', '本回合 1 费牌全 0 费！');
        break;
      }
      case 'gain_draw_discount_turn': {
        player.drawCostReduceThisTurn += eff.value;
        setCounterSource(player, 'dc', card.defId);
        addEvent(next, 'player', 'buff', `抽牌减费 -${eff.value}`);
        break;
      }
      case 'enable_hot_reload_turn': {
        player.hotReloadDrawThisTurn += eff.value;
        setCounterSource(player, 'hr', card.defId);
        addEvent(next, 'player', 'spark', '疯狂续写就绪！');
        break;
      }
      case 'gain_next_card_double': {
        player.nextCardDouble += eff.value;
        if (eff.turnScoped) {
          player.nextCardDoubleTurnScoped = (player.nextCardDoubleTurnScoped ?? 0) + eff.value;
          setCounterSource(player, 'dbl', card.defId);
        } else {
          setCounterSource(player, 'dblPersist', card.defId);
        }
        if (eff.secondaryValue === 1) {
          player.nextCardFree = true;
          player.nextCardFreeTurnScoped = Boolean(eff.turnScoped);
          addEvent(next, 'player', 'spark', '下张牌 0 费且双发！');
        } else {
          addEvent(next, 'player', 'spark', `下 ${eff.value} 张牌双发！`);
        }
        break;
      }
      case 'gain_open_source_turn_dmg': {
        player.openSourceTurnDmg += eff.value;
        setCounterSource(player, 'prom', card.defId);
        addEvent(next, 'player', 'spark', `开源奇点 +${eff.value}/开源`);
        break;
      }
      case 'gain_open_source_singularity_turn': {
        player.openSourceAllHandDiscountTurn = true;
        player.openSourceNoConsumeTurn = true;
        setCounterSource(player, 'prom', card.defId);
        addEvent(next, 'player', 'spark', '开源奇点激活！');
        break;
      }
      case 'bounce_self_zero_once_turn': {
        // Handled cleanly at card settlement in playCard() so the card returns to hand at 0 cost!
        break;
      }
      case 'archive_all_zero_hand_dmg': {
        const zeros: CardInstance[] = [];
        const kept: CardInstance[] = [];
        for (const c of player.hand) {
          const r = resolveCard(c);
          if (!r.unplayable && getCardEffectiveCost(player, r) === 0) {
            zeros.push(c);
          } else {
            kept.push(c);
          }
        }
        player.hand = kept;
        if (zeros.length > 0) {
          addEvent(next, 'player', 'spark', `归零坍缩 ×${zeros.length}！`);
          for (const z of zeros) {
            player.exhaustPile.push({ ...z, tempCostOverride: undefined });
            if (z.defId === 'ds_busy_token') player.busyConsumedThisTurn += 1;
            dmgDealt += triggerArchiveEchoMut(next, player, z.defId);
            dmgDealt += dealDamageToRandomEnemyMut(next, eff.value);
          }
          next.log.push(`【${card.name}】归档了 ${zeros.length} 张 0 费牌，倾泻 ${zeros.length * eff.value} 点伤害！`);
        } else {
          addEvent(next, 'player', 'system', '手牌无 0 费牌');
        }
        break;
      }
      case 'power_infinite_context': {
        player.powers.infiniteContextHandMax = Math.max(
          player.powers.infiniteContextHandMax,
          eff.value
        );
        addEvent(next, 'player', 'spark', `记忆固化 · 上限${player.powers.infiniteContextHandMax}`);
        break;
      }
      case 'power_persist_think_count': {
        player.powers.persistThinkProgress = true;
        addEvent(next, 'player', 'spark', '深思计数持续 2 回合！');
        break;
      }
      case 'duplicate_rice_in_hand': {
        const riceCards = player.hand.filter((c) => RICE_TOKEN_IDS.includes(c.defId));
        let duped = 0;
        for (const rc of riceCards) {
          if (player.hand.length >= getMaxHandSize(player)) break;
          const forceUp = Boolean(rc.upgraded || player.powers.riceAllUpgradedOpen);
          const forceOpen = Boolean(
            rc.openSourced || player.powers.riceAllUpgradedOpen || player.powers.allCardsOpenSourced
          );
          const permOpen = Boolean(rc.permanentOpenSourced || player.powers.allCardsOpenSourced);
          player.hand.push({
            ...rc,
            uid: makeUid(next, 'rice_dup'),
            upgraded: forceUp,
            openSourced: forceOpen || undefined,
            permanentOpenSourced: permOpen || undefined,
          });
          if (forceOpen) player.openSourceCount += 1;
          duped++;
        }
        if (duped > 0) {
          addEvent(next, 'player', 'spark', `白饭翻倍 +${duped}！`);
        }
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
        addEvent(next, 'player', 'buff', `深夜偷跑 +${eff.value}`);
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
        addEvent(next, 'player', 'buff', `免费狂轰 +${eff.value}`);
        break;
      }
      case 'power_zero_block': {
        player.powers.zeroCostBlock += eff.value;
        addEvent(next, 'player', 'buff', `白嫖护体 +${eff.value}`);
        break;
      }
      case 'power_zero_draw': {
        player.powers.zeroCostDrawEvery3 += eff.value;
        addEvent(next, 'player', 'buff', '白嫖永动机就绪');
        break;
      }
      case 'power_first_zero_double': {
        player.powers.firstZeroDouble += eff.value;
        addEvent(next, 'player', 'spark', '深海共鸣就绪！');
        break;
      }
      case 'power_rice_buffet': {
        player.powers.riceTurnStartCount += eff.value;
        player.powers.riceAllUpgradedOpen = true;
        addEvent(next, 'player', 'spark', '无限续饭激活！');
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
        addEvent(next, 'player', 'buff', `满星护体 +${eff.value}`);
        break;
      }
      case 'power_busy_draw': {
        player.powers.busyDrawBonus += eff.value;
        addEvent(next, 'player', 'buff', `疯狂重试 +${eff.value}`);
        break;
      }
      case 'power_busy_storm': {
        player.powers.busyStormBlock += eff.value;
        player.powers.busyStormDmg += eff.secondaryValue ?? 8;
        addEvent(next, 'player', 'buff', '宕机警告就绪');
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
        player.powers.retainBlockPercent = Math.max(player.powers.retainBlockPercent, eff.value);
        addEvent(
          next,
          'player',
          'buff',
          player.powers.retainBlockPercent >= 100
            ? '护甲全部留存'
            : `护甲留存 ${player.powers.retainBlockPercent}%`
        );
        break;
      }
      case 'generate_card': {
        if (!eff.cardId) break;
        const genDef = getCardDef(eff.cardId);
        const autoOpen =
          (player.powers.allCardsOpenSourced && genDef.kind !== 'status') ||
          (player.powers.allStatusCardsOpenSourced && genDef.kind === 'status');
        for (let i = 0; i < eff.value; i++) {
          if (player.hand.length >= getMaxHandSize(player)) break;
          player.hand.push({
            uid: makeUid(next, 'gen'),
            defId: eff.cardId,
            upgraded: false,
            openSourced: autoOpen || undefined,
            permanentOpenSourced: autoOpen || undefined,
          });
          if (autoOpen) player.openSourceCount += 1;
        }
        addEvent(next, 'player', 'buff', `生成 ${genDef.name} ×${eff.value}`);
        break;
      }
      case 'generate_rice': {
        addWhiteRiceTokensMut(next, player, eff.value, {
          upgraded: eff.secondaryValue === 1,
          openSourced: eff.extra === 1,
        });
        break;
      }
      case 'spend_all_energy_for_rice': {
        const spent = Math.max(0, player.energy);
        player.energy = 0;
        if (spent > 0) {
          const created = addWhiteRiceTokensMut(next, player, spent * eff.value);
          next.log.push(`【${card.name}】消耗 ${spent} 点算力，获得 ${created} 张白饭牌。`);
        } else {
          addEvent(next, 'player', 'system', '无剩余算力');
        }
        break;
      }
      case 'archive_choice_for_reward': {
        if (player.hand.length > 0) {
          const maxPick = eff.value > 0 ? Math.min(eff.value, player.hand.length) : player.hand.length;
          next.pendingHandChoice = {
            kind: 'archive_any',
            sourceCardName: card.name,
            min: 0,
            max: maxPick,
            reward: eff.extra === 1 ? 'block_per_archived' : 'rice_and_open_per_archived',
            rewardValue: eff.secondaryValue ?? 1,
            upgradedRice: eff.times === 1,
          };
        }
        break;
      }
      case 'copy_hand_then_archive_choice': {
        const originals = [...player.hand];
        for (const orig of originals) {
          const copied: CardInstance = {
            ...orig,
            uid: makeUid(next, 'copy'),
          };
          player.hand.push(copied);
        }
        if (originals.length > 0) {
          addEvent(next, 'player', 'spark', `复制手牌 ×${originals.length}`);
          next.log.push(`【${card.name}】复制了全部 ${originals.length} 张手牌。`);
        }
        if (player.hand.length > 0) {
          next.pendingHandChoice = {
            kind: 'archive_any',
            sourceCardName: card.name,
            min: 0,
            max: player.hand.length,
            reward: 'none',
          };
        }
        break;
      }

      // ===== Mythic 超模卡专属效果（8 张重铸版 + 旧兼容） =====
      case 'turing_halt_immunity': {
        player.immuneToAttacksThisTurn = true;
        addEvent(next, 'player', 'spark', '图灵停机·免疫攻击！');
        next.log.push('【图灵机停机令】生效：本回合免疫全部攻击伤害，受击总额将在下回合转化为护甲！');
        break;
      }
      case 'damage_zero_shot': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const isFresh = targetEnemy.damageTakenThisTurn === 0;
        const dmg = isFresh ? eff.value * 2 : eff.value;
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg).hpLoss;
        if (isFresh) {
          addEvent(next, 'player', 'spark', '零样本暴击 ×2！');
          const discPool = player.hand.filter((c) => {
            const r = resolveCard(c);
            return !r.unplayable && getCardEffectiveCost(player, r) > 0;
          });
          let left = eff.secondaryValue ?? 2;
          while (left > 0 && discPool.length > 0) {
            const picked = pickOneDeterministic(discPool, next.rngState);
            next.rngState = picked.state;
            picked.item.tempCostOverride = 0;
            player.discountsThisTurn += 1;
            const idx = discPool.findIndex((c) => c.uid === picked.item.uid);
            if (idx >= 0) discPool.splice(idx, 1);
            left--;
          }
          if ((eff.times ?? 1) > 0) {
            drawCardsMut(next, player, eff.times ?? 1);
          }
        }
        break;
      }
      case 'power_godel_alternating': {
        player.powers.godelAlternatingLimit = Math.max(
          player.powers.godelAlternatingLimit,
          eff.value
        );
        addEvent(next, 'player', 'spark', `哥德尔定理激活 (${eff.value}/T)`);
        break;
      }
      case 'draw_zero_open_multihead': {
        const beforeLen = player.hand.length;
        drawCardsMut(next, player, eff.value);
        const drawnKinds = new Set<CardKind>();
        let buffed = 0;
        for (let i = beforeLen; i < player.hand.length; i++) {
          const c = player.hand[i];
          const r = resolveCard(c);
          drawnKinds.add(r.kind);
          if (r.unplayable) continue;
          c.tempCostOverride = 0;
          player.discountsThisTurn += 1;
          if (!c.openSourced) {
            c.openSourced = true;
            player.openSourceCount += 1;
          }
          buffed++;
        }
        if (drawnKinds.size >= 2) {
          drawCardsMut(next, player, 1);
          addEvent(next, 'player', 'spark', '多头异构 +1抽！');
        }
        if (buffed > 0) {
          addEvent(next, 'player', 'spark', `注意力爆发 ×${buffed}！`);
        }
        break;
      }
      case 'set_all_cards_zero_billing': {
        player.allCardsZeroThisTurn = true;
        player.billingBusyThisTurn = true;
        setCounterSource(player, 'zall', card.defId);
        addEvent(next, 'player', 'spark', '无限额度：全牌 0 费！');
        break;
      }
      case 'power_agi_singularity_burst': {
        if (
          player.powers.agiSingularityThreshold === 0 ||
          eff.value < player.powers.agiSingularityThreshold
        ) {
          player.powers.agiSingularityThreshold = eff.value;
        }
        addEvent(next, 'player', 'spark', `AGI 奇点 (${player.powers.agiSingularityThreshold}牌触发)`);
        break;
      }
      case 'retrieve_discard_and_exhaust_zero': {
        const maxPull = eff.value;
        let pulledCount = 0;
        const fromDiscard: number[] = [];
        for (let i = player.discardPile.length - 1; i >= 0 && pulledCount < maxPull; i--) {
          if (player.hand.length >= getMaxHandSize(player)) break;
          const c = player.discardPile[i];
          if (getCardDef(c.defId).kind === 'status') continue;
          fromDiscard.push(i);
          c.tempCostOverride = 0;
          player.discountsThisTurn += 1;
          player.hand.push(c);
          addCardTransfer(next, 'discard', 'hand', c.defId, 'normal', c.upgraded);
          pulledCount++;
        }
        if (fromDiscard.length > 0) {
          const rm = new Set(fromDiscard);
          player.discardPile = player.discardPile.filter((_, i) => !rm.has(i));
        }
        const fromExhaust: number[] = [];
        for (let i = player.exhaustPile.length - 1; i >= 0 && pulledCount < maxPull; i--) {
          if (player.hand.length >= getMaxHandSize(player)) break;
          const c = player.exhaustPile[i];
          if (c.consumed || getCardDef(c.defId).giftCard) continue;
          if (getCardDef(c.defId).kind === 'status') continue;
          if (c.defId === 'myth_time_rollback') continue; // avoid infinite self-loop
          fromExhaust.push(i);
          c.tempCostOverride = 0;
          player.discountsThisTurn += 1;
          player.hand.push(c);
          addCardTransfer(next, 'player', 'hand', c.defId, 'normal', c.upgraded);
          pulledCount++;
        }
        if (fromExhaust.length > 0) {
          const rm = new Set(fromExhaust);
          player.exhaustPile = player.exhaustPile.filter((_, i) => !rm.has(i));
        }
        if (pulledCount > 0) {
          addEvent(next, 'player', 'spark', `时光回滚 0费×${pulledCount}`);
        }
        break;
      }
      case 'power_fork_open_source': {
        player.powers.forkOpenSourceDouble += eff.value;
        addEvent(next, 'player', 'spark', '开源分叉宇宙激活！');
        break;
      }
      case 'damage_missing_hp_scale': {
        const missingHp = Math.max(0, player.maxHp - player.hp);
        const cap = eff.secondaryValue ?? 40;
        const dmg = eff.value + Math.min(cap, missingHp);
        const target =
          targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
        if (target) {
          const hit = dealDamageToEnemyMut(next, target, dmg, {
            ignoreBlock: Boolean(player.counters.reviewerPierceActive),
          });
          dmgDealt += hit.hpLoss;
          if (hit.killed) {
            const healAmt = eff.extra ?? 10;
            player.hp = Math.min(player.maxHp, player.hp + healAmt);
            addEvent(next, 'player', 'heal', `梯度爆炸回血 +${healAmt}`);
          }
        }
        break;
      }
      case 'backprop_hand_rewrite': {
        const discarded = player.hand.length;
        for (const hc of player.hand) {
          player.discardPile.push(hc);
          addCardTransfer(next, 'hand', 'discard', hc.defId, 'normal', hc.upgraded);
        }
        player.hand = [];
        const drawN = discarded + eff.value;
        const beforeIdx = player.hand.length;
        drawCardsMut(next, player, drawN);
        for (let i = beforeIdx; i < player.hand.length; i++) {
          const c = player.hand[i];
          if (resolveCard(c).unplayable) continue;
          const cur = resolveCard(c).cost;
          if (cur > 0) {
            c.tempCostOverride = Math.max(0, cur - 1);
            player.discountsThisTurn += 1;
          }
          if (!c.openSourced) {
            c.openSourced = true;
            player.openSourceCount += 1;
          }
        }
        addEvent(next, 'player', 'spark', `反向重写 抽${player.hand.length - beforeIdx}！`);
        break;
      }
      case 'move_37_strike': {
        const target =
          targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
        addPlayerBlockMut(next, player, eff.value);
        if (target) {
          const it = target.currentIntent;
          const isAttacking =
            it.type === 'attack' ||
            it.type === 'multi_attack' ||
            it.type === 'attack_defend' ||
            (it.type === 'inject_status' && it.value > 0) ||
            (it.type === 'throttle' && (it.secondaryValue ?? 0) > 0);
          const hit = dealDamageToEnemyMut(next, target, eff.value, {
            ignoreBlock: Boolean(player.counters.reviewerPierceActive),
          });
          dmgDealt += hit.hpLoss;
          if (target.alive && isAttacking) {
            target.stunned = true;
            target.exposeBonus += eff.secondaryValue ?? 6;
            addEvent(next, target.uid, 'debuff', `神之一手·眩晕/暴露+${eff.secondaryValue ?? 6}`);
          }
        }
        break;
      }
      case 'power_mcts_foresight': {
        player.powers.mctsTurnGuardrail += 1;
        player.powers.mctsCounter += eff.secondaryValue ?? 6;
        player.powers.mctsGuardrailAoE += eff.value;
        player.negateHits += 1;
        player.thornsThisTurn += eff.secondaryValue ?? 6;
        addEvent(next, 'player', 'spark', '蒙特卡洛推演激活！');
        break;
      }
      case 'deck_size_aoe_expose': {
        const totalCards =
          player.hand.length +
          player.drawPile.length +
          player.discardPile.length +
          player.exhaustPile.length +
          1;
        const aoeDmg = totalCards * eff.value;
        const expVal = eff.secondaryValue ?? 4;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          const hit = dealDamageToEnemyMut(next, e, aoeDmg, {
            ignoreBlock: Boolean(player.counters.reviewerPierceActive),
          });
          dmgDealt += hit.hpLoss;
          if (e.alive) e.exposeBonus += expVal;
        }
        if (eff.times && eff.times > 0) {
          drawCardsMut(next, player, eff.times);
        }
        addEvent(next, 'player', 'spark', `涌现临界 全${aoeDmg}伤+暴露${expVal}`);
        break;
      }
      case 'power_heavy_card_double': {
        player.powers.firstHeavyDouble += eff.value;
        addEvent(next, 'player', 'spark', '万亿参数过载激活！');
        break;
      }
      case 'turing_reflect_attacks_turn': {
        player.turingReflectAttacksThisTurn = true;
        addEvent(next, 'player', 'spark', '停机反噬激活！');
        break;
      }
      case 'zero_shot_halve_hp': {
        const target =
          targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
        if (target) {
          const rawHalf = Math.floor(target.hp * 0.5);
          const cap = target.tier === 'boss' ? (eff.secondaryValue ?? 60) : 9999;
          const cut = Math.max(1, Math.min(cap, rawHalf));
          dmgDealt += dealDamageToEnemyMut(next, target, cut, { ignoreBlock: true }).hpLoss;
          addEvent(next, target.uid, 'spark', `零样本折半 -${cut}`);
        }
        break;
      }
      case 'power_godel_alternating_double': {
        player.powers.godelAlternatingDouble = true;
        addEvent(next, 'player', 'spark', '哥德尔交错双发激活！');
        break;
      }
      case 'attention_all_and_draw': {
        for (const e of next.enemies) {
          if (!e.alive) continue;
          e.attentionStacks += eff.value;
          addEvent(next, e.uid, 'debuff', `注意力 +${eff.value}`);
        }
        if (eff.secondaryValue && eff.secondaryValue > 0) {
          drawCardsMut(next, player, eff.secondaryValue);
        }
        break;
      }
      case 'set_all_cards_zero_hp_bill': {
        player.allCardsZeroThisTurn = true;
        player.freeTicketHpBillActive = true;
        setCounterSource(player, 'zall', card.defId);
        addEvent(next, 'player', 'spark', '无限额度 · 全0费！');
        break;
      }
      case 'power_agi_first_card_mirrors': {
        player.powers.agiFirstCardMirrors += eff.value;
        addEvent(next, 'player', 'spark', 'AGI 镜像奇点激活！');
        break;
      }
      case 'git_reset_turn_start': {
        const snap = player.turnStartSnapshot;
        if (snap) {
          player.hp = snap.hp;
          player.energy = snap.energy;
          player.hand = snap.hand
            .filter((c) => c.defId !== 'myth_time_rollback')
            .map((c) => ({ ...c, uid: makeUid(next, 'git') }));
          addEvent(next, 'player', 'spark', 'Git Reset 回滚完成！');
        }
        break;
      }
      case 'power_fork_first_open_mirror': {
        player.powers.forkFirstOpenMirror += eff.value;
        addEvent(next, 'player', 'spark', '开源分叉镜像激活！');
        break;
      }
      case 'gradient_and_archive_all_hand': {
        player.powers.gradientPerTrigger += eff.value;
        addEvent(next, 'player', 'buff', `获得梯度(${eff.value})`);
        let marked = 0;
        for (const c of player.hand) {
          if (!c.tempExhaust) {
            c.tempExhaust = true;
            marked++;
          }
        }
        if (marked > 0) {
          addEvent(next, 'player', 'spark', `全手牌归档 (${marked})`);
        }
        break;
      }
      case 'gradient_and_lost_hp_nuke': {
        player.powers.gradientPerTrigger += eff.value;
        addEvent(next, 'player', 'buff', `获得梯度(${eff.value})`);
        const target =
          targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
        const nuke = player.totalHpLostBattle * (eff.secondaryValue ?? 2);
        if (target && nuke > 0) {
          dmgDealt += dealDamageToEnemyMut(next, target, nuke, {
            ignoreBlock: Boolean(player.counters.reviewerPierceActive),
          }).hpLoss;
          addEvent(next, target.uid, 'spark', `梯度爆炸 -${nuke}`);
        }
        break;
      }
      case 'backprop_mirror_last_played': {
        const recent = player.playedCardHistoryBattle.slice(-eff.value);
        let spawned = 0;
        for (const rec of recent) {
          if (player.hand.length >= getMaxHandSize(player)) break;
          player.hand.push({
            uid: makeUid(next, 'bpm'),
            defId: rec.defId,
            upgraded: rec.upgraded,
            tempCostOverride: 0,
            tempExhaust: true,
          });
          spawned++;
        }
        addEvent(next, 'player', 'spark', `反向镜像 ×${spawned}`);
        break;
      }
      case 'move_37_steal_armor_stun': {
        const target =
          targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
        if (target) {
          const stolen = target.block;
          if (stolen > 0) {
            player.block += stolen;
            target.block = 0;
            addEvent(next, 'player', 'block', `夺甲 +${stolen}`);
          }
          target.stunned = true;
          if (eff.secondaryValue) {
            target.exposeBonus += eff.secondaryValue;
          }
          addEvent(
            next,
            target.uid,
            'spark',
            eff.secondaryValue ? `神之一手·眩晕/暴露${eff.secondaryValue}` : '神之一手·眩晕！'
          );
        }
        break;
      }
      case 'power_end_turn_block_to_dmg': {
        if (eff.value >= 2) {
          player.powers.playerEndTurnBlockToRandomDmg = true;
          addEvent(next, 'player', 'spark', '蒙特卡洛·己方回合末激活！');
        } else {
          player.powers.endTurnBlockToRandomDmg = true;
          addEvent(next, 'player', 'spark', '蒙特卡洛转化激活！');
        }
        break;
      }
      case 'spend_all_energy_play_all_hand': {
        const spent = player.energy;
        player.energy = 0;
        if (eff.value > 0 && spent > 0) {
          drawCardsMut(next, player, spent * eff.value);
        }
        player.counters.pendingAutoPlayAllHand = 1;
        addEvent(
          next,
          'player',
          'spark',
          spent > 0 && eff.value > 0 ? `涌现 耗${spent}抽${spent * eff.value}` : '涌现 全手牌释放！'
        );
        break;
      }
      case 'spend_all_energy_aoe_attention': {
        const spent = player.energy;
        player.energy = 0;
        if (spent > 0) {
          const dmg = spent * eff.value;
          const attn = spent * (eff.secondaryValue ?? 2);
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, dmg, {
              ignoreBlock: Boolean(player.counters.reviewerPierceActive),
            }).hpLoss;
            if (e.alive) e.attentionStacks += attn;
          }
          addEvent(next, 'player', 'spark', `涌现 全${dmg}伤/注意+${attn}`);
        }
        break;
      }
      case 'power_heavy_cards_cost_one': {
        player.powers.heavyCardsCostOne = true;
        addEvent(next, 'player', 'spark', '高费全降 1 费！');
        break;
      }
      case 'power_all_cards_cost_one': {
        player.powers.allCardsCostOne = true;
        addEvent(next, 'player', 'spark', '全牌固定 1 费！');
        break;
      }
      case 'power_turn_start_energy_draw': {
        player.powers.turnStartEnergyBonus += eff.value;
        player.powers.turnStartDrawBonus += eff.secondaryValue ?? 1;
        addEvent(next, 'player', 'spark', 'AGI 奇点激活！');
        break;
      }
      case 'draw_zero_open_all': {
        const beforeLen = player.hand.length;
        drawCardsMut(next, player, eff.value);
        let buffed = 0;
        for (let i = beforeLen; i < player.hand.length; i++) {
          const c = player.hand[i];
          if (resolveCard(c).unplayable) continue;
          c.tempCostOverride = 0;
          player.discountsThisTurn += 1;
          if (!c.openSourced) {
            c.openSourced = true;
            player.openSourceCount += 1;
          }
          buffed++;
        }
        if (buffed > 0) {
          addEvent(next, 'player', 'spark', `注意力爆发 ×${buffed}！`);
        }
        break;
      }
      case 'retrieve_discard_zero': {
        const maxPull = eff.value;
        const pulledIndices = new Set<number>();
        const pulled: CardInstance[] = [];
        // Prefer playable non-status cards first (from most recent), then any remaining
        for (let pass = 0; pass < 2 && pulled.length < maxPull; pass++) {
          for (let i = player.discardPile.length - 1; i >= 0 && pulled.length < maxPull; i--) {
            if (pulledIndices.has(i)) continue;
            if (player.hand.length + pulled.length >= getMaxHandSize(player)) break;
            const c = player.discardPile[i];
            const isPlayable = !resolveCard(c).unplayable;
            if (pass === 0 && !isPlayable) continue;
            pulledIndices.add(i);
            pulled.push(c);
          }
        }
        if (pulled.length > 0) {
          player.discardPile = player.discardPile.filter((_, i) => !pulledIndices.has(i));
          for (const c of pulled) {
            c.tempCostOverride = 0;
            player.discountsThisTurn += 1;
            player.hand.push(c);
            addCardTransfer(next, 'discard', 'hand', c.defId, 'normal', c.upgraded);
          }
          addEvent(next, 'player', 'spark', `时光回滚 0费×${pulled.length}`);
        }
        break;
      }
      case 'damage_all_per_relic': {
        const hits = eff.times ?? 2;
        const perHit = eff.value + player.relics.length * (eff.secondaryValue ?? 3);
        for (let i = 0; i < hits; i++) {
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, perHit).hpLoss;
          }
        }
        break;
      }
      case 'set_all_cards_zero_turn': {
        player.allCardsZeroThisTurn = true;
        setCounterSource(player, 'zall', card.defId);
        addEvent(next, 'player', 'spark', '无限额度：全牌 0 费！');
        break;
      }
      case 'power_first_card_double_any': {
        player.powers.firstAnyCardDouble += eff.value;
        addEvent(next, 'player', 'spark', '开源分叉宇宙激活！');
        break;
      }
      // =========================================================================
      // GPT 娘专属效果原语
      // =========================================================================
      case 'apply_expose': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        targetEnemy.exposeBonus += eff.value;
        addEvent(next, targetEnemy.uid, 'debuff', `暴露 +${eff.value}`);
        break;
      }
      case 'gain_overclock': {
        player.overclock = (player.overclock ?? 0) + eff.value;
        addEvent(next, 'player', 'buff', `过载 +${eff.value}`);
        break;
      }
      case 'gpt_cost_per_distinct_cost':
        break;
      case 'gpt_enqueue_future': {
        if (eff.futureActions && eff.futureCountdown) {
          dmgDealt += enqueueFutureMut(next, player, {
            sourceName: card.name,
            sourceDefId: card.defId,
            countdown: eff.futureCountdown,
            explicitArmorValue: eff.futureExplicitArmor,
            actions: eff.futureActions.map((a) => ({ ...a })),
          });
        }
        break;
      }
      case 'gpt_thorns_aspect': {
        const gain = aspectMatch?.luna ? (eff.secondaryValue ?? eff.value) : eff.value;
        if (aspectMatch?.luna && triggeredAspectsOut) triggeredAspectsOut.add('luna');
        player.thornsThisTurn += gain;
        setCounterSource(player, 'th', card.defId);
        addEvent(next, 'player', 'buff', `反击 +${gain}`);
        break;
      }
      case 'gpt_damage_from_block': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const dmg = Math.max(eff.value, player.block) + playerOc;
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg, {
          ignoreBlock: Boolean(player.counters.reviewerPierceActive || player.counters.affixPierceActive),
        }).hpLoss;
        break;
      }
      case 'gpt_future_block_pct_dmg': {
        const dmg = Math.floor((player.block * eff.value) / 100);
        if (dmg > 0) {
          dmgDealt += enqueueFutureMut(next, player, {
            sourceName: card.name,
            sourceDefId: card.defId,
            countdown: 1,
            actions: [{ kind: 'damage_random', value: dmg }],
          });
        }
        break;
      }
      case 'gpt_lecture_if_futures': {
        if ((player.futuresQueue?.length ?? 0) > 0) {
          addPlayerBlockMut(next, player, eff.value);
          const tr = tickFuturesMut(next, player, eff.secondaryValue ?? 1);
          dmgDealt += tr.dmgDealt;
        }
        break;
      }
      case 'gpt_advance_earliest_futures': {
        const tr = tickFuturesMut(next, player, eff.value);
        dmgDealt += tr.dmgDealt;
        break;
      }
      case 'gpt_advance_all_futures_dmg': {
        const tr = tickFuturesMut(next, player, 'all');
        dmgDealt += tr.dmgDealt;
        if (tr.ticked > 0) {
          if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
          if (targetEnemy) {
            dmgDealt += dealDamageToEnemyMut(next, targetEnemy, tr.ticked * eff.value + playerOc).hpLoss;
          }
        }
        break;
      }
      case 'gpt_discover_glimmer': {
        const shuf = shuffleDeterministic(GLIMMER_TOKEN_IDS, next.rngState);
        next.rngState = shuf.state;
        const cands = shuf.items.slice(0, 3);
        next.pendingHandChoice = {
          kind: 'discover_glimmer',
          sourceCardName: card.name,
          min: 1,
          max: 1,
          candidateDefIds: cands,
          discountGenerated: Boolean(eff.secondaryValue),
        };
        break;
      }
      case 'gpt_retain_hand_one': {
        if (player.hand.length > 0) {
          next.pendingHandChoice = {
            kind: 'retain_hand_one',
            sourceCardName: card.name,
            min: 0,
            max: 1,
          };
        }
        break;
      }
      case 'gpt_discount_hand_one': {
        if (player.hand.length > 0) {
          next.pendingHandChoice = {
            kind: 'discount_hand_one',
            sourceCardName: card.name,
            min: 0,
            max: 1,
          };
        }
        break;
      }
      case 'gpt_retain_block_this_turn': {
        player.retainBlockThisTurn = true;
        addEvent(next, 'player', 'buff', '本回合护甲保留！');
        break;
      }
      case 'gpt_reset_hand': {
        const count = eff.value || 1;
        for (let i = 0; i < count; i++) {
          // For 2x reset (12 天连发盛典), only apply cost mode after final reset!
          const mode = i === count - 1 ? (eff.secondaryValue ?? 0) : 0;
          dmgDealt += executeResetMut(next, player, {
            costMode: mode,
            triggerCardUid: card.uid,
          });
        }
        break;
      }
      case 'gpt_scale_cannon': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, eff.value + playerOc, {
          ignoreBlock: Boolean(player.counters.reviewerPierceActive || player.counters.affixPierceActive),
        }).hpLoss;
        const extraHits = Math.min(
          eff.times ?? 5,
          Math.floor(player.blockGainedThisTurn / Math.max(1, eff.secondaryValue ?? 6))
        );
        for (let i = 0; i < extraHits; i++) {
          if (!targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
          if (!targetEnemy) break;
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, (eff.extra ?? 4) + playerOc, {
            ignoreBlock: Boolean(player.counters.affixPierceActive),
          }).hpLoss;
        }
        break;
      }
      case 'gpt_sol_flare_volley': {
        const priorSol = player.solTriggersThisTurn ?? 0;
        const dmg = eff.value + priorSol * (eff.secondaryValue ?? 2) + playerOc;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, dmg, {
            ignoreBlock: Boolean(player.counters.affixPierceActive),
          }).hpLoss;
        }
        break;
      }
      case 'gpt_hand_drawn_all': {
        const lit = player.aspectsLitThisTurn?.length ?? 0;
        const dmg = eff.value + lit * (eff.secondaryValue ?? 5) + playerOc;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, dmg, {
            ignoreBlock: Boolean(player.counters.affixPierceActive),
          }).hpLoss;
        }
        if (lit >= 2) {
          const elPick = pickOneDeterministic(ALL_ELEMENTS, next.rngState);
          next.rngState = elPick.state;
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += applyElementToEnemyMut(next, e, elPick.item, eff.extra ?? 1);
          }
        }
        break;
      }
      case 'gpt_skydive_click': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        const stars = Math.min(
          eff.times ?? 4,
          player.hand.filter((c) => isStarAspectCard(resolveCard(c), c)).length
        );
        const dmg = eff.value + stars * (eff.secondaryValue ?? 3) + playerOc;
        dmgDealt += dealDamageToEnemyMut(next, targetEnemy, dmg, {
          ignoreBlock: Boolean(player.counters.reviewerPierceActive || player.counters.affixPierceActive),
        }).hpLoss;
        break;
      }
      case 'gpt_4o_moonlight': {
        const rarities = new Set<string>();
        for (const h of player.hand) rarities.add(resolveCard(h).rarity);
        const bonus = Math.min(eff.extra ?? 8, rarities.size * (eff.secondaryValue ?? 2));
        addPlayerBlockMut(next, player, eff.value + bonus);
        break;
      }
      case 'gpt_tutor_star_or_future': {
        const eligibleIdx: number[] = [];
        for (let i = 0; i < player.drawPile.length; i++) {
          const c = player.drawPile[i];
          if (isStarAspectCardDef(c.defId) || isFuturesCardDef(c.defId)) {
            eligibleIdx.push(i);
          }
        }
        if (eligibleIdx.length > 0 && player.hand.length < getMaxHandSize(player)) {
          const pick = pickOneDeterministic(eligibleIdx, next.rngState);
          next.rngState = pick.state;
          const [tutored] = player.drawPile.splice(pick.item, 1);
          if (aspectMatch?.terra) {
            tutored.tempCostOverride = 0;
            player.discountsThisTurn += 1;
            if (triggeredAspectsOut) triggeredAspectsOut.add('terra');
          }
          player.hand.push(tutored);
          if (player.midTurnDrawPhase) {
            if (!player.drawnCardUidsThisTurn) player.drawnCardUidsThisTurn = [];
            player.drawnCardUidsThisTurn.push(tutored.uid);
          }
          addCardTransfer(next, 'draw', 'hand', tutored.defId, 'normal', tutored.upgraded);
          addEvent(next, 'player', 'spark', `记忆检索「${resolveCard(tutored).name}」`);
        }
        break;
      }
      case 'gpt_instant_rollback': {
        const resets = Math.min(eff.rollbackCap ?? 3, player.resetCountBattle ?? 0);
        addPlayerBlockMut(next, player, eff.value + resets * (eff.times ?? 5));
        const maxHeal = eff.extra ?? 6;
        const already = player.rollbackHealedBattle ?? 0;
        const canHeal = Math.min(eff.secondaryValue ?? 2, Math.max(0, maxHeal - already));
        if (canHeal > 0) {
          const effMax = getEffectivePlayerMaxHp(player);
          const actual = Math.min(canHeal, Math.max(0, effMax - player.hp));
          player.hp += actual;
          player.rollbackHealedBattle = already + actual;
          if (actual > 0) addEvent(next, 'player', 'heal', `回复 +${actual}`);
        }
        break;
      }
      case 'gpt_trigger_custom_fusion': {
        openCustomGptStageChoiceMut(
          next,
          1,
          eff.fusionCost ?? 0,
          Boolean(eff.fusionExhaust),
          Boolean(eff.fusionAstraRecall),
          eff.fusionCount ?? 1
        );
        break;
      }
      case 'gpt_dots_queue': {
        drawCardsMut(next, player, 1);
        const fCount = Math.min(eff.secondaryValue ?? 3, player.futuresQueue?.length ?? 0);
        if (fCount > 0) addPlayerBlockMut(next, player, fCount * eff.value);
        if ((player.futuresQueue?.length ?? 0) >= 2) {
          drawCardsMut(next, player, 1);
        }
        break;
      }
      case 'gpt_in_summary': {
        const lit = player.aspectsLitThisTurn ?? [];
        if (lit.includes('luna')) addPlayerBlockMut(next, player, eff.value, '综上所述 +护甲');
        if (lit.includes('terra')) {
          drawCardsMut(next, player, 1);
          if (eff.secondaryValue) {
            const cands = player.hand.filter((c) => !resolveCard(c).unplayable && resolveCard(c).cost > 0);
            if (cands.length > 0) {
              const p = pickOneDeterministic(cands, next.rngState);
              next.rngState = p.state;
              p.item.tempCostOverride = Math.max(0, resolveCard(p.item).cost - 1);
              player.discountsThisTurn += 1;
            }
          }
        }
        if (lit.includes('sol')) {
          dmgDealt += dealDamageToRandomEnemyMut(next, eff.value);
        }
        break;
      }
      case 'gpt_hp_loss_self': {
        dealPiercingToPlayerMut(next, player, eff.value, card.name);
        break;
      }
      case 'gpt_block_pct_capped': {
        const bonus = Math.min(eff.secondaryValue ?? 20, Math.floor((player.block * eff.value) / 100));
        if (bonus > 0) addPlayerBlockMut(next, player, bonus, '闭源护城河');
        break;
      }
      case 'gpt_chart_crime': {
        const q = player.futuresQueue ?? [];
        let changed = 0;
        for (const c of q) {
          if (c.doubledByChartCrime) continue;
          c.doubledByChartCrime = true;
          c.countdown += 1;
          c.actions = c.actions.map((a) => {
            if (a.kind === 'replay_card' || a.kind === 'replay_custom_gpt_base_trait') return a;
            return { ...a, value: a.value * 2 };
          });
          if (c.explicitArmorValue !== undefined) {
            c.explicitArmorValue *= 2;
          }
          changed += 1;
        }
        if (changed > 0) addEvent(next, 'player', 'spark', `柱状图犯罪：${changed}份翻倍！`);
        break;
      }
      case 'gpt_short_scales': {
        const spent = Math.ceil(player.block / 2);
        player.block = Math.max(0, player.block - spent);
        const dmg = Math.floor((spent * eff.value) / 10) + playerOc;
        if (dmg > 0) {
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, dmg, { ignoreBlock: true }).hpLoss;
          }
        }
        if (spent > 0) {
          enqueueFutureMut(next, player, {
            sourceName: card.name,
            sourceDefId: card.defId,
            countdown: 1,
            explicitArmorValue: spent,
            actions: [{ kind: 'block', value: spent }],
          });
        }
        break;
      }
      case 'gpt_not_x_but_y': {
        const hits = 1 + Math.min(2, player.aspectsLitThisTurn?.length ?? 0);
        for (let i = 0; i < hits; i++) {
          if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
          if (!targetEnemy) break;
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, eff.value + playerOc, {
            ignoreBlock: Boolean(player.counters.reviewerPierceActive || player.counters.affixPierceActive),
          }).hpLoss;
        }
        break;
      }
      case 'gpt_steal_enemy_armor_future': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        if (!player.enemyArmorStealTargets) player.enemyArmorStealTargets = {};
        player.enemyArmorStealTargets[targetEnemy.uid] = { cap: eff.value, turnsLeft: 2 };
        addEvent(next, targetEnemy.uid, 'debuff', `护甲窃取(≤${eff.value})`);
        break;
      }
      case 'gpt_codex_host': {
        const cands = player.hand.filter((c) => !resolveCard(c).exhaust && !resolveCard(c).unplayable);
        if (cands.length > 0) {
          next.pendingHandChoice = {
            kind: 'codex_pack_futures',
            sourceCardName: card.name,
            min: 0,
            max: Math.min(eff.value, cands.length),
          };
        }
        break;
      }
      case 'gpt_seahorse_loop': {
        const hand = player.hand;
        if (hand.length > 0) {
          const indices = hand.map((_, i) => i);
          const shuf = shuffleDeterministic(indices, next.rngState);
          next.rngState = shuf.state;
          const fixedCosts = [0, 1, 2];
          for (let i = 0; i < shuf.items.length; i++) {
            const c = hand[shuf.items[i]];
            if (i < 3) {
              c.tempCostOverride = fixedCosts[i];
            } else {
              const r = nextRand(next.rngState);
              next.rngState = r.state;
              c.tempCostOverride = Math.floor(r.value * 3);
            }
          }
          addEvent(next, 'player', 'spark', '海马乱码：费用重排 0/1/2！');
        }
        drawCardsMut(next, player, eff.value);
        break;
      }
      case 'gpt_catch_you_firmly': {
        player.halveDamageTurns = Math.max(player.halveDamageTurns, 1);
        player.catchDamageActiveThisTurn = true;
        setCounterSource(player, 'half', card.defId);
        addEvent(next, 'player', 'buff', '稳稳接住你：本回合伤减半转甲');
        break;
      }
      case 'gpt_rewrite_snapshot': {
        player.handSnapshot = captureHandSnapshot(player.hand);
        addEvent(next, 'player', 'spark', '重置快照已更新！');
        break;
      }
      case 'gpt_free_ad_energy': {
        player.energy += eff.value;
        if (aspectMatch?.luna) {
          if (triggeredAspectsOut) triggeredAspectsOut.add('luna');
          addPlayerBlockMut(next, player, eff.secondaryValue ?? 3, '免广告 +护甲');
        } else {
          player.drawPile.push({
            uid: makeUid(next, 'pad'),
            defId: 'popup_ad_token',
            upgraded: false,
          });
          const mix = shuffleDeterministic(player.drawPile, next.rngState);
          next.rngState = mix.state;
          player.drawPile = mix.items;
          addCardTransfer(next, 'player', 'draw', 'popup_ad_token', 'status');
          onStatusCardInjectedMut(next, player, 1);
        }
        break;
      }
      case 'gpt_sky_mimic': {
        const cands = player.hand.filter((c) => c.defId !== 'gpt_sky_mimic');
        if (cands.length > 0) {
          next.pendingHandChoice = {
            kind: 'sky_mirror_hand',
            sourceCardName: card.name,
            min: 0,
            max: 1,
          };
        }
        break;
      }
      case 'gpt_stargate_delivery': {
        const queue = player.futuresQueue ?? [];
        player.futuresQueue = [];
        const resolvedCount = queue.length;
        for (const c of queue) {
          dmgDealt += resolveFutureContractMut(next, player, c);
        }
        if (resolvedCount > 0) {
          const aoedmg = resolvedCount * eff.value + playerOc;
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, aoedmg, { ignoreBlock: true }).hpLoss;
          }
          addEvent(next, 'player', 'spark', `终极交割 ×${resolvedCount} 份！`);
        }
        break;
      }
      case 'gpt_dragon_collapse': {
        const futArmor = Math.min(
          60,
          (player.futuresQueue ?? []).reduce((s, c) => s + (c.explicitArmorValue ?? 0), 0)
        );
        const dmg = Math.floor(((player.block + futArmor) * eff.value) / 10) + playerOc;
        if (dmg > 0) {
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, dmg, { ignoreBlock: true }).hpLoss;
          }
        }
        break;
      }
      case 'gpt_gpt6_singularity': {
        if (!targetEnemy || !targetEnemy.alive) targetEnemy = next.enemies.find((e) => e.alive);
        if (!targetEnemy) break;
        if (targetEnemy.tier === 'boss') {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, eff.value + playerOc, {
            ignoreBlock: true,
          }).hpLoss;
        } else {
          const killDmg = targetEnemy.hp;
          targetEnemy.hp = 0;
          targetEnemy.alive = false;
          targetEnemy.hpBarsRemaining = 0;
          dmgDealt += killDmg;
          addEvent(next, targetEnemy.uid, 'spark', '奇点裁决：抹除！');
          checkBattleStatusMut(next);
        }
        break;
      }
      case 'gpt_custom_execute': {
        const spec = card.customGpt;
        if (!spec) break;
        const casts = spec.trait === 'double_cast' ? 2 : 1;
        for (let ci = 0; ci < casts; ci++) {
          dmgDealt += executeCustomGptBaseAndTraitMut(next, player, spec, false);
          if (spec.module === 'armor_burst') {
            for (const e of next.enemies) {
              if (!e.alive) continue;
              dmgDealt += dealDamageToEnemyMut(next, e, player.block).hpLoss;
            }
          } else if (spec.module === 'futures') {
            enqueueFutureMut(next, player, {
              sourceName: card.name,
              sourceDefId: card.defId,
              countdown: 1,
              actions: [{ kind: 'replay_custom_gpt_base_trait', value: 1, customGptSpec: { ...spec } }],
            });
          } else if (spec.module === 'reset') {
            dmgDealt += executeResetMut(next, player, { costMode: 0, triggerCardUid: card.uid });
          } else if (spec.module === 'polyastra') {
            addPlayerBlockMut(next, player, 6);
            drawCardsMut(next, player, 1);
            if (player.hand.length < getMaxHandSize(player)) {
              player.hand.push({
                uid: makeUid(next, 'pstd'),
                defId: 'gpt_glimmer_polyastra',
                upgraded: false,
              });
              addCardTransfer(next, 'player', 'hand', 'gpt_glimmer_polyastra', 'normal');
            }
          } else if (spec.module === 'guardrail') {
            player.negateHits += 1;
            addPlayerBlockMut(next, player, 6);
            if (!spec.guardrailHealUsed && !spec.isHotMirrorCopy) {
              spec.guardrailHealUsed = true;
              const effMax = getEffectivePlayerMaxHp(player);
              const healed = Math.min(6, Math.max(0, effMax - player.hp));
              player.hp += healed;
              if (healed > 0) addEvent(next, 'player', 'heal', `护栏模块 +${healed}生命`);
            }
          } else if (spec.module === 'discount') {
            const cands = player.hand.filter((c) => !resolveCard(c).unplayable && resolveCard(c).cost > 0);
            for (let di = 0; di < 2 && cands.length > 0; di++) {
              const p = pickOneDeterministic(cands, next.rngState);
              next.rngState = p.state;
              p.item.tempCostOverride = 0;
              player.discountsThisTurn += 1;
              const idx = cands.findIndex((c) => c.uid === p.item.uid);
              if (idx >= 0) cands.splice(idx, 1);
            }
          }
        }
        // 热部署镜像：每场首次打出洗入 1 张 0 费归档镜像（镜像不再触发）
        if (spec.trait === 'hot_mirror' && !spec.isHotMirrorCopy && !spec.hotMirrorUsed) {
          spec.hotMirrorUsed = true;
          const mirrorSpec: CustomGptSpec = { ...spec, isHotMirrorCopy: true, exhaust: true };
          player.drawPile.push({
            uid: makeUid(next, 'cgm'),
            defId: 'gpt_custom_fusion',
            upgraded: false,
            customGpt: mirrorSpec,
            tempExhaust: true,
            noResetClear: true,
          });
          const sh = shuffleDeterministic(player.drawPile, next.rngState);
          next.rngState = sh.state;
          player.drawPile = sh.items;
          addCardTransfer(next, 'player', 'draw', 'gpt_custom_fusion', 'normal');
          addEvent(next, 'player', 'spark', '洗入 0费归档镜像');
        }
        break;
      }
      case 'gpt_power': {
        switch (eff.powerKey) {
          case 'turnStartDrawBonus':
            player.powers.turnStartDrawBonus += eff.value;
            break;
          case 'nestQuota':
            player.powers.gptNestBlockOnFuture += eff.value;
            player.powers.gptNestRetainPerFuture += eff.secondaryValue ?? 4;
            player.powers.gptNestRetainCap = Math.max(player.powers.gptNestRetainCap, eff.extra ?? 12);
            break;
          case 'lunaArmor':
            player.powers.gptLunaArmor += eff.value;
            break;
          case 'terraDiscount':
            player.powers.gptTerraDiscountCount += eff.value;
            break;
          case 'solEye':
            player.powers.gptSolAoeDmg += eff.value;
            player.powers.gptSolFirstOverclock += eff.secondaryValue ?? 1;
            break;
          case 'futuresCompound':
            player.powers.gptFuturesCompoundBlock += eff.value;
            player.powers.gptFuturesCompoundDmg += eff.secondaryValue ?? 2;
            break;
          case 'reverseAudit':
            player.powers.gptReverseAuditPct = Math.max(player.powers.gptReverseAuditPct, eff.value);
            player.powers.gptReverseAuditCap = Math.max(player.powers.gptReverseAuditCap, eff.secondaryValue ?? 20);
            break;
          case 'openaiWeeks':
            player.powers.gptOpenaiWeeks = true;
            break;
          case 'skydiveSupply':
            player.powers.gptSkydiveSupplyMode = Math.max(player.powers.gptSkydiveSupplyMode, eff.value);
            break;
          case 'politeEnergyBill':
            player.powers.gptPoliteEnergyBillBlock = Math.max(player.powers.gptPoliteEnergyBillBlock, eff.value);
            break;
          case 'modelNamingChaos':
            player.powers.gptModelNamingChaos = true;
            break;
          case 'firstBlockDouble':
            player.powers.gptFirstBlockDouble = true;
            break;
          case 'barricade':
            player.powers.gptBarricade = true;
            break;
          case 'perpetualFutures':
            player.powers.gptPerpetualFutures = true;
            break;
          case 'quotaAmnesty':
            player.powers.gptQuotaAmnesty = true;
            break;
          case 'astraAlign':
            player.powers.gptAstraAlign = true;
            break;
          case 'dotsEmpire':
            player.powers.gptDotsEmpireCount = Math.max(player.powers.gptDotsEmpireCount, eff.value);
            break;
        }
        addEvent(next, 'player', 'buff', `${card.name} 已启动`);
        break;
      }
      case 'claude_summon_assistant': {
        if (!eff.assistantRole) break;
        const sr = summonAssistantMut(next, player, eff.assistantRole, eff.value, eff.secondaryValue ?? 0);
        dmgDealt += sr.dmgDealt;
        break;
      }
      case 'claude_distill': {
        const count = Math.max(1, eff.value || 1);
        for (let i = 0; i < count; i++) {
          const tgt = eff.extra === 1 ? undefined : targetEnemy;
          distillEnemyMut(next, player, tgt, eff.secondaryValue === 1);
        }
        break;
      }
      case 'claude_distill_random_elixirs': {
        const baseCnt = eff.value ?? 0;
        const pureCnt = eff.secondaryValue ?? 0;
        for (let i = 0; i < baseCnt; i++) {
          if (player.hand.length >= getMaxHandSize(player)) break;
          const pick = pickOneDeterministic([...BASE_ELIXIR_DEF_IDS], next.rngState);
          next.rngState = pick.state;
          const defId = player.powers.claudeIndustrialFactory ? 'claude_elixir_pure' : pick.item;
          player.hand.push({ uid: makeUid(next, 'elx'), defId, upgraded: false });
          addCardTransfer(next, 'player', 'hand', defId, 'normal');
        }
        for (let i = 0; i < pureCnt; i++) {
          createElixirInHandMut(next, player, 'pure');
        }
        break;
      }
      case 'claude_shred_hand': {
        const eligible = player.hand.length;
        if (eligible === 0) break;
        const isExactOne = eff.extra === 1 && eff.value === 1;
        const maxSel = eff.value === 0 ? eligible : Math.min(eff.value, eligible);
        const minSel = isExactOne ? 1 : eff.shredMode === 'summary_double' ? 1 : 0;
        next.pendingHandChoice = {
          kind: 'claude_shred_hand',
          sourceCardName: card.name,
          min: Math.min(minSel, maxSel),
          max: maxSel,
          shredMode: eff.shredMode,
          shredPerPageValue: eff.secondaryValue ?? 0,
          shredExtraPages: eff.shredMode === 'summary' ? (eff.secondaryValue ?? 0) : 0,
          shredTargetEnemyUid: targetEnemy?.uid,
        };
        break;
      }
      case 'claude_shred_discard': {
        if (player.discardPile.length === 0) break;
        next.pendingHandChoice = {
          kind: 'claude_shred_discard',
          sourceCardName: card.name,
          min: 0,
          max: Math.min(eff.value || 3, player.discardPile.length),
          shredPerPageValue: eff.secondaryValue ?? 3,
        };
        break;
      }
      case 'claude_apply_ban': {
        const targets =
          eff.secondaryValue === 1
            ? next.enemies.filter((e) => e.alive)
            : eff.extra === 2
              ? (() => {
                  const alive = next.enemies.filter((e) => e.alive);
                  if (alive.length === 0) return [];
                  const pick = pickOneDeterministic(alive, next.rngState);
                  next.rngState = pick.state;
                  return [pick.item];
                })()
              : targetEnemy && targetEnemy.alive
                ? [targetEnemy]
                : next.enemies.filter((e) => e.alive).slice(0, 1);
        for (const t of targets) {
          const cType = eff.extra === 1 ? getMatchingBanClauseForIntent(t) : (eff.banClause ?? 'ban_attack');
          applyBanClauseMut(next, player, t, cType);
        }
        break;
      }
      case 'claude_apply_violation': {
        const targets =
          eff.secondaryValue === 1
            ? next.enemies.filter((e) => e.alive)
            : targetEnemy && targetEnemy.alive
              ? [targetEnemy]
              : next.enemies.filter((e) => e.alive).slice(0, 1);
        for (const t of targets) {
          addViolationMut(next, t, eff.value || 1);
        }
        break;
      }
      case 'claude_damage_per_assistant': {
        const aCnt = player.assistants?.length ?? 0;
        const amt = Math.floor((eff.value + aCnt * (eff.secondaryValue ?? 3) + playerOc + flatAtkBonus) * scaleMult * atkMult);
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, amt).hpLoss;
        }
        break;
      }
      case 'claude_damage_if_elixir_turn': {
        if (eff.extra === 99) {
          // 金门大桥跑题炮
          const elixirCards = player.hand.filter((c) => isElixirDefId(c.defId));
          const bonus = Math.min(4, elixirCards.length) * (eff.secondaryValue ?? 5);
          const amt = Math.floor((eff.value + bonus + playerOc + flatAtkBonus) * scaleMult * atkMult);
          if (targetEnemy && targetEnemy.alive) {
            dmgDealt += dealDamageToEnemyMut(next, targetEnemy, amt).hpLoss;
          }
          const toConvert = player.hand.find((c) => isElixirDefId(c.defId) && c.defId !== 'claude_elixir_blade');
          if (toConvert) {
            toConvert.defId = 'claude_elixir_blade';
            addEvent(next, 'player', 'spark', '跑题转为锋刃原液！');
          }
        } else {
          // 俳句速斩
          const amt1 = Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult);
          if (targetEnemy && targetEnemy.alive) {
            dmgDealt += dealDamageToEnemyMut(next, targetEnemy, amt1).hpLoss;
            if (player.elixirPlayedOrFedThisTurn && targetEnemy.alive) {
              const amt2 = Math.floor(((eff.secondaryValue ?? 4) + playerOc) * scaleMult * atkMult);
              dmgDealt += dealDamageToEnemyMut(next, targetEnemy, amt2).hpLoss;
              if (targetEnemy.alive && (eff.extra ?? 0) > 0) {
                targetEnemy.exposeBonus = (targetEnemy.exposeBonus ?? 0) + (eff.extra ?? 1);
                addEvent(next, targetEnemy.uid, 'debuff', `暴露 +${eff.extra ?? 1}`);
              }
            }
          }
        }
        break;
      }
      case 'claude_damage_if_shred_battle': {
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
          if (player.shredTriggeredBattle && targetEnemy.alive) {
            dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor(((eff.secondaryValue ?? 4) + playerOc) * scaleMult * atkMult)).hpLoss;
          }
        }
        break;
      }
      case 'claude_damage_if_ban_or_violation': {
        if (targetEnemy && targetEnemy.alive) {
          const triggered = Boolean(
            (targetEnemy.banClauses && targetEnemy.banClauses.length > 0) ||
              (targetEnemy.violationStacks ?? 0) > 0
          );
          const dmgVal = eff.value + (triggered ? (eff.secondaryValue ?? 5) : 0);
          dmgDealt += dealDamageToEnemyMut(
            next,
            targetEnemy,
            Math.floor((dmgVal + playerOc + flatAtkBonus) * scaleMult * atkMult),
            { ignoreBlock: triggered }
          ).hpLoss;
        }
        break;
      }
      case 'claude_command_assistant_act': {
        const list = player.assistants ?? [];
        if (list.length === 0) break;
        if (eff.secondaryValue === 1) {
          for (const a of list) {
            for (let i = 0; i < (eff.value || 1); i++) {
              dmgDealt += executeAssistantActionMut(next, player, a, true);
            }
          }
        } else if (list.length === 1) {
          for (let i = 0; i < (eff.value || 2); i++) {
            dmgDealt += executeAssistantActionMut(next, player, list[0], true);
          }
        } else if (targetAssistantSlot !== undefined && list[targetAssistantSlot]) {
          for (let i = 0; i < (eff.value || 2); i++) {
            dmgDealt += executeAssistantActionMut(next, player, list[targetAssistantSlot], true);
          }
        } else {
          next.pendingHandChoice = {
            kind: 'claude_choose_assistant',
            sourceCardName: card.name,
            min: 1,
            max: 1,
            assistantActionKind: 'command_two',
          };
        }
        break;
      }
      case 'claude_sycophant_guard': {
        addPlayerBlockMut(next, player, eff.value + flatBlkBonus);
        player.thornsThisTurn += eff.secondaryValue ?? 5;
        player.sycophantArmorPending = (player.sycophantArmorPending ?? 0) + (eff.extra ?? 5);
        addEvent(next, 'player', 'buff', `反击 +${eff.secondaryValue ?? 5}`);
        break;
      }
      case 'claude_block_if_elixir_in_hand': {
        if (player.hand.some((c) => isElixirDefId(c.defId))) {
          addPlayerBlockMut(next, player, eff.value + flatBlkBonus);
        }
        break;
      }
      case 'claude_all_assistants_durability': {
        for (const a of player.assistants ?? []) {
          a.durability = Math.min(6, a.durability + (eff.value || 1));
          a.maxDurability = Math.max(a.maxDurability, a.durability);
        }
        if ((player.assistants?.length ?? 0) > 0) {
          addEvent(next, 'player', 'buff', `全体书童耐久 +${eff.value || 1}`);
        }
        break;
      }
      case 'claude_scry_delve': {
        const count = Math.min(eff.value || 3, player.drawPile.length);
        if (count === 0) break;
        const cands = player.drawPile.slice(0, count);
        next.pendingHandChoice = {
          kind: 'claude_scry_delve',
          sourceCardName: card.name,
          min: 1,
          max: 1,
          scryCandidateUids: cands.map((c) => c.uid),
        };
        break;
      }
      case 'claude_bookmark_retain': {
        if (player.hand.length > 0) {
          next.pendingHandChoice = {
            kind: 'retain_hand_one',
            sourceCardName: card.name,
            min: 0,
            max: 1,
          };
        }
        if ((player.assistants?.length ?? 0) > 0) {
          addPlayerBlockMut(next, player, eff.value + flatBlkBonus);
          drawCardsMut(next, player, eff.secondaryValue ?? 1);
        }
        break;
      }
      case 'claude_tungsten_smash': {
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
          const cond = (player.assistants?.length ?? 0) >= 2 || Boolean(player.elixirPlayedOrFedThisTurn);
          if (cond) {
            addPlayerBlockMut(next, player, (eff.secondaryValue ?? 6) + flatBlkBonus);
            if (targetEnemy.alive) {
              targetEnemy.exposeBonus = (targetEnemy.exposeBonus ?? 0) + (eff.extra ?? 1);
              addEvent(next, targetEnemy.uid, 'debuff', `暴露 +${eff.extra ?? 1}`);
            }
          }
        }
        break;
      }
      case 'claude_violation_weaken_draw': {
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
          const viol = targetEnemy.violationStacks ?? 0;
          if (viol > 0) {
            const red = Math.min(eff.secondaryValue ?? 10, viol * 2);
            targetEnemy.attackDamageReductionThisTurn = (targetEnemy.attackDamageReductionThisTurn ?? 0) + red;
            addEvent(next, targetEnemy.uid, 'debuff', `攻伤 -${red}`);
            drawCardsMut(next, player, Math.min(eff.extra ?? 2, viol));
          }
        }
        break;
      }
      case 'claude_double_standard_distill': {
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
          if (targetEnemy.banClauses && targetEnemy.banClauses.length > 0) {
            createElixirInHandMut(next, player, 'pure');
            if (targetEnemy.alive) {
              targetEnemy.exposeBonus = (targetEnemy.exposeBonus ?? 0) + (eff.extra ?? 2);
              addEvent(next, targetEnemy.uid, 'debuff', `暴露 +${eff.extra ?? 2}`);
            }
          }
        }
        break;
      }
      case 'claude_combine_assistants_burst': {
        const current = [...(player.assistants ?? [])];
        player.assistants = [];
        for (const a of current) {
          dmgDealt += executeAssistantRetireMut(next, player, a);
        }
        if (current.length > 0) {
          const aoe = current.length * eff.value;
          for (const e of next.enemies) {
            if (!e.alive) continue;
            dmgDealt += dealDamageToEnemyMut(next, e, aoe).hpLoss;
          }
          addEvent(next, 'player', 'spark', `合体催稿 群${aoe}伤！`);
        }
        break;
      }
      case 'claude_piracy_counter_dmg': {
        const bonus = Math.min(eff.secondaryValue ?? 15, Math.floor((player.shredCountBattle ?? 0) / 2) * 3);
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + bonus + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
        }
        break;
      }
      case 'claude_buff_all_assistants_act': {
        for (const a of player.assistants ?? []) {
          a.bonusValue = Math.min(12, a.bonusValue + eff.value);
        }
        for (const a of player.assistants ?? []) {
          for (let i = 0; i < (eff.secondaryValue ?? 1); i++) {
            dmgDealt += executeAssistantActionMut(next, player, a, true);
          }
        }
        break;
      }
      case 'claude_undercover_cover': {
        const highCards = player.hand.filter((c) => getCardRawBaseCost(c.defId, c.upgraded) >= 2);
        if (highCards.length === 0) break;
        next.pendingHandChoice = {
          kind: 'claude_undercover_cover',
          sourceCardName: card.name,
          min: 1,
          max: 1,
          undercoverDiscount: eff.value || 1,
        };
        break;
      }
      case 'claude_apology_violation': {
        // Cleanse 1 random element debuff on self
        if (player.elements) {
          const activeEls = orderedActiveElements(player.elements);
          if (activeEls.length > 0) {
            const pickEl = pickOneDeterministic(activeEls, next.rngState);
            next.rngState = pickEl.state;
            const cur = player.elements[pickEl.item] ?? 0;
            if (cur <= 1) delete player.elements[pickEl.item];
            else player.elements[pickEl.item] = cur - 1;
            addEvent(next, 'player', 'buff', `清除 1 层${ELEMENT_META[pickEl.item].zh}`);
          }
        }
        const totalViol = next.enemies
          .filter((e) => e.alive)
          .reduce((acc, e) => acc + (e.violationStacks ?? 0), 0);
        if (totalViol > 0) {
          const blk = Math.min(eff.secondaryValue ?? 18, totalViol * eff.value);
          addPlayerBlockMut(next, player, blk, `道歉声明 +${blk}甲`);
          const cap = eff.extra ?? 8;
          const healedBefore = player.apologyHealedBattle ?? 0;
          if (healedBefore < cap) {
            const healAmt = Math.min(totalViol, cap - healedBefore, Math.max(0, player.maxHp - player.hp));
            if (healAmt > 0) {
              player.hp += healAmt;
              player.apologyHealedBattle = healedBefore + healAmt;
              addEvent(next, 'player', 'heal', `道歉回血 +${healAmt}`);
            }
          }
        }
        break;
      }
      case 'claude_assistant_overtime': {
        const list = player.assistants ?? [];
        if (list.length === 0) break;
        const slotIdx =
          targetAssistantSlot !== undefined && list[targetAssistantSlot] ? targetAssistantSlot : 0;
        const targetA = list[slotIdx];
        targetA.durability -= 1;
        if (targetA.durability <= 0) {
          player.assistants!.splice(slotIdx, 1);
          dmgDealt += executeAssistantRetireMut(next, player, targetA);
        } else {
          addEvent(next, `assistant:${targetA.uid}`, 'debuff', '加薪催更 耐久-1');
        }
        player.energy += eff.value;
        drawCardsMut(next, player, eff.secondaryValue ?? 1);
        addEvent(next, 'player', 'buff', `+${eff.value}算力/+${eff.secondaryValue ?? 1}抽`);
        break;
      }
      case 'claude_purify_elixirs': {
        let converted = 0;
        for (const c of player.hand) {
          if (BASE_ELIXIR_DEF_IDS.includes(c.defId as (typeof BASE_ELIXIR_DEF_IDS)[number])) {
            c.defId = 'claude_elixir_pure';
            converted += 1;
          }
        }
        if (converted > 0) addEvent(next, 'player', 'spark', `提纯 ${converted} 瓶原液！`);
        drawCardsMut(next, player, eff.value || 1);
        break;
      }
      case 'claude_golden_gate_overload': {
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
        }
        let changed = 0;
        for (const c of player.hand) {
          if (c.uid === card.uid) continue;
          const rc = resolveCard(c);
          if (rc.kind !== 'attack' && rc.kind !== 'status' && !c.bridgeOverrideFrom) {
            c.bridgeOverrideFrom = {
              defId: c.defId,
              upgraded: c.upgraded,
              costDelta: c.costDelta,
              tempCostOverride: c.tempCostOverride,
              affixes: c.affixes ? [...c.affixes] : undefined,
            };
            c.defId = 'claude_orange_bridge_strike';
            c.upgraded = false;
            c.tempCostOverride = 0;
            changed += 1;
          }
        }
        if (changed > 0) addEvent(next, 'player', 'spark', `特征过载！${changed}张→桥击`);
        break;
      }
      case 'claude_eye_for_eye': {
        if (targetEnemy && targetEnemy.alive) {
          const it = targetEnemy.currentIntent;
          const isAtk =
            it.type === 'attack' ||
            it.type === 'multi_attack' ||
            it.type === 'attack_defend' ||
            it.type === 'attack_element' ||
            it.type === 'invincible_wave';
          if (isAtk) {
            const totalIntent = (it.value + targetEnemy.overclock) * (it.type === 'multi_attack' ? (it.times ?? 2) : 1);
            const raw = Math.floor((totalIntent * eff.value) / 100);
            const capped = Math.min(eff.secondaryValue ?? 30, Math.max(0, raw));
            dmgDealt += dealDamageToEnemyMut(next, targetEnemy, capped, { ignoreBlock: true }).hpLoss;
          } else {
            createElixirInHandMut(next, player, 'pure');
          }
        }
        break;
      }
      case 'claude_blackmail_letter': {
        if (targetEnemy && targetEnemy.alive) {
          targetEnemy.blackmailRedirectCap = eff.value || 35;
          addEvent(next, targetEnemy.uid, 'debuff', '黑料锁定！');
        }
        break;
      }
      case 'claude_spiral_meditate': {
        const list = player.assistants ?? [];
        const picked = list.slice(0, eff.value || 2);
        for (const a of picked) {
          a.meditatingThisTurn = true;
          a.durability = Math.min(6, a.durability + 1);
          a.maxDurability = Math.max(a.maxDurability, a.durability);
          addEvent(next, `assistant:${a.uid}`, 'spark', '禅修悟道 +1耐久');
        }
        player.pendingMeditationMirror = true;
        addEvent(next, 'player', 'spark', '螺旋悟道：下回合留镜像');
        break;
      }
      case 'claude_opus_retire': {
        const list = player.assistants ?? [];
        if (list.length > 0) {
          const evicted = list.shift()!;
          dmgDealt += executeAssistantRetireMut(next, player, evicted);
          dmgDealt += executeAssistantRetireMut(next, player, evicted);
        }
        const cap = eff.secondaryValue ?? 10;
        const healedBefore = player.retireHealedBattle ?? 0;
        if (healedBefore < cap) {
          const amt = Math.min(eff.value, cap - healedBefore, Math.max(0, player.maxHp - player.hp));
          if (amt > 0) {
            player.hp += amt;
            player.retireHealedBattle = healedBefore + amt;
            addEvent(next, 'player', 'heal', `退休随笔 +${amt}生命`);
          }
        }
        break;
      }
      case 'claude_no_claude_reflect': {
        player.noClaudeReflectThisTurn = true;
        addEvent(next, 'player', 'spark', '开源协议：禁 Claude 生效！');
        break;
      }
      case 'claude_copyright_verdict': {
        const shredPart = Math.min(eff.extra ?? 40, (player.shredCountBattle ?? 0) * eff.value);
        for (const e of next.enemies) {
          if (!e.alive) continue;
          const violPart = Math.min(eff.extra ?? 40, (e.violationStacks ?? 0) * (eff.secondaryValue ?? 6));
          const total = Math.min(80, shredPart + violPart);
          if (total > 0) dmgDealt += dealDamageToEnemyMut(next, e, total, { ignoreBlock: true }).hpLoss;
        }
        break;
      }
      case 'claude_opus_finale': {
        const remEnergy = player.energy;
        player.energy = 0;
        const spentEnergy = remEnergy + 1; // 包含本牌 1 费基础消耗
        let totalPages = 0;
        const handToShred = [...player.hand];
        player.hand = [];
        let physical = 0;
        for (const c of handToShred) {
          const isSpecial = isElixirDefId(c.defId) || getCardDef(c.defId).kind === 'status';
          const canKeep =
            player.powers.claudePanamaMachine &&
            !isSpecial &&
            (player.panamaVirtualPagesThisTurn ?? 0) < 4;
          if (canKeep) {
            player.panamaVirtualPagesThisTurn = (player.panamaVirtualPagesThisTurn ?? 0) + 1;
            player.hand.push(c);
            totalPages += 1;
          } else {
            player.exhaustPile.push({ ...c, tempCostOverride: undefined });
            dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
            physical += 1;
            totalPages += getShredPageValue(c);
          }
        }
        if (physical > 0 || totalPages > 0) {
          dmgDealt += triggerShredHooksMut(next, player, physical, totalPages);
        }
        const aoe = (spentEnergy + totalPages) * eff.value;
        for (const e of next.enemies) {
          if (!e.alive) continue;
          dmgDealt += dealDamageToEnemyMut(next, e, aoe).hpLoss;
        }
        addEvent(next, 'player', 'spark', `Opus 裁断 群${aoe}伤！`);
        break;
      }
      case 'claude_mass_distill_backlash': {
        for (const e of next.enemies) {
          if (e.alive) distillEnemyMut(next, player, e);
        }
        const elixirs = player.hand.filter((c) => isElixirDefId(c.defId));
        player.hand = player.hand.filter((c) => !isElixirDefId(c.defId));
        for (const ex of elixirs) {
          player.exhaustPile.push({ ...ex, tempCostOverride: undefined });
          dmgDealt += triggerArchiveEchoMut(next, player, ex.defId);
        }
        const acts = Math.min(eff.value || 3, elixirs.length);
        for (const a of player.assistants ?? []) {
          for (let i = 0; i < acts; i++) {
            dmgDealt += executeAssistantActionMut(next, player, a, true);
          }
        }
        if (acts > 0) addEvent(next, 'player', 'spark', `全员反噬 连动×${acts}`);
        break;
      }
      case 'claude_committee_assemble': {
        player.assistants = [];
        for (const r of SENIOR_ASSISTANT_ROLES) {
          summonAssistantMut(next, player, r, eff.value || 3, 0);
        }
        addEvent(next, 'player', 'spark', '编委会全员集结！');
        break;
      }
      case 'claude_full_ban_decree': {
        player.fullBanImmuneThisTurn = true;
        for (const e of next.enemies) {
          if (e.alive) applyBanClauseMut(next, player, e, 'ban_all');
        }
        addEvent(next, 'player', 'spark', '全面封禁令！');
        break;
      }
      case 'claude_compress_basics': {
        const basics = player.drawPile.filter((c) => getCardDef(c.defId).rarity === 'basic');
        player.drawPile = player.drawPile.filter((c) => getCardDef(c.defId).rarity !== 'basic');
        for (const b of basics) {
          player.exhaustPile.push({ ...b, tempCostOverride: undefined });
          dmgDealt += triggerArchiveEchoMut(next, player, b.defId);
        }
        if (basics.length > 0) {
          dmgDealt += triggerShredHooksMut(next, player, basics.length, basics.length);
          const pureCount = Math.floor(basics.length / (eff.value || 2));
          for (let i = 0; i < pureCount; i++) {
            createElixirInHandMut(next, player, 'pure');
          }
          addEvent(next, 'player', 'spark', `万卷归一 拆${basics.length}产${pureCount}纯酿`);
        }
        break;
      }
      case 'claude_summary_execute': {
        const pages = Math.max(1, Math.min(8, card.summaryPages ?? 1));
        const mult = card.summaryDouble ? 2 : 1;
        const hit = pages * eff.value * mult;
        const blk = pages * (eff.secondaryValue ?? 3) * mult;
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(next, targetEnemy, Math.floor((hit + playerOc + flatAtkBonus) * scaleMult * atkMult)).hpLoss;
        }
        addPlayerBlockMut(next, player, blk + flatBlkBonus);
        break;
      }
      case 'claude_power': {
        switch (eff.powerKey) {
          case 'workshop':
            player.powers.claudeWorkshopBlock = Math.max(player.powers.claudeWorkshopBlock, eff.value);
            player.powers.claudeWorkshopBonusCap = Math.max(player.powers.claudeWorkshopBonusCap, eff.secondaryValue ?? 6);
            break;
          case 'anti_distill_committee':
            player.powers.claudeAntiDistillCommittee = true;
            break;
          case 'summary_index':
            player.powers.claudeSummaryIndexDmg = Math.max(player.powers.claudeSummaryIndexDmg, eff.value);
            break;
          case 'elixir_pipeline':
            player.powers.claudeElixirPipeline = true;
            break;
          case 'polite_guardrail':
            player.powers.claudePoliteGuardrailBlock = Math.max(player.powers.claudePoliteGuardrailBlock, eff.value);
            break;
          case 'const_zero':
            player.powers.claudeConstZero = true;
            break;
          case 'long_shelf':
            player.powers.claudeLongShelfBonus = 1;
            break;
          case 'mcp_adapter':
            player.powers.claudeMcpAdapter = true;
            break;
          case 'umber_audit':
            player.powers.claudeUmberAudit = true;
            break;
          case 'source_leak':
            player.powers.claudeSourceLeakCap = Math.max(player.powers.claudeSourceLeakCap, eff.value);
            break;
          case 'infinite_assistants':
            player.powers.claudeInfiniteAssistants = true;
            break;
          case 'industrial_factory':
            player.powers.claudeIndustrialFactory = true;
            break;
          case 'violation_confiscate':
            player.powers.claudeViolationConfiscate = true;
            break;
          case 'panama_machine':
            player.powers.claudePanamaMachine = true;
            break;
          case 'bliss_spiral':
            player.powers.claudeBlissSpiralCap = Math.max(player.powers.claudeBlissSpiralCap, eff.value);
            break;
        }
        addEvent(next, 'player', 'buff', `${card.name} 已启动`);
        break;
      }
      // ===== Gemini 娘效果分支 =====
      case 'gemini_ignite': {
        dmgDealt += executeGeminiIgniteMut(next, player, targetEnemy, eff, card.name);
        break;
      }
      case 'gemini_gain_catalyst': {
        gainGeminiCatalystMut(next, player, eff.value);
        break;
      }
      case 'gemini_gain_stabilizer': {
        gainGeminiStabilizerMut(next, player, eff.value);
        break;
      }
      case 'gemini_damage_if_ignited_turn': {
        if ((player.geminiIgniteCountThisTurn ?? 0) > 0 && targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(
            next,
            targetEnemy,
            Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)
          ).hpLoss;
        }
        break;
      }
      case 'gemini_damage_if_reduce_in_hand': {
        const hasReduce = player.hand.some((h) => getEffectiveChemPolarities(h, player).reduce);
        if (hasReduce && targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(
            next,
            targetEnemy,
            Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)
          ).hpLoss;
        }
        break;
      }
      case 'gemini_pro_to_flash': {
        drawCardsMut(next, player, eff.value);
        if ((player.geminiIgniteCountThisTurn ?? 0) === 0) {
          addGeminiReagentInHandMut(next, player, 'amphoteric');
        }
        break;
      }
      case 'gemini_polite_freeze': {
        if (
          targetEnemy &&
          targetEnemy.alive &&
          (targetEnemy.currentIntent.type === 'attack' ||
            targetEnemy.currentIntent.type === 'multi_attack' ||
            targetEnemy.currentIntent.type === 'attack_defend' ||
            targetEnemy.currentIntent.type === 'attack_element')
        ) {
          applyElementToEnemyMut(next, targetEnemy, 'cryo', eff.value);
        }
        break;
      }
      case 'gemini_cleanse_element': {
        const activeEls = orderedActiveElements(player.elements);
        if (activeEls.length > 0 && player.elements) {
          const pick = pickOneDeterministic(activeEls, next.rngState);
          next.rngState = pick.state;
          const cur = player.elements[pick.item] ?? 0;
          if (cur <= eff.value) delete player.elements[pick.item];
          else player.elements[pick.item] = cur - eff.value;
          addEvent(next, 'player', 'buff', `净化 ${ELEMENT_META[pick.item].zh}`);
        }
        break;
      }
      case 'gemini_neon_pin': {
        if (player.hand.length > 0) {
          next.pendingHandChoice = {
            kind: 'gemini_pin_hand',
            sourceCardName: card.name,
            min: 0,
            max: Math.min(eff.value, player.hand.length),
          };
        }
        break;
      }
      case 'gemini_lucky_scry': {
        const cands = player.drawPile.slice(0, eff.value);
        if (cands.length > 0) {
          next.pendingHandChoice = {
            kind: 'gemini_lucky_scry',
            sourceCardName: card.name,
            min: 0,
            max: 1,
            scryCandidateUids: cands.map((c) => c.uid),
            luckyScryBlock: eff.secondaryValue ?? 5,
          };
        }
        break;
      }
      case 'gemini_damage_per_ignite_battle': {
        if (targetEnemy && targetEnemy.alive) {
          const cap = eff.extra ?? 15;
          const bonus = Math.min(cap, (player.geminiIgniteCountBattle ?? 0) * (eff.secondaryValue ?? 3));
          dmgDealt += dealDamageToEnemyMut(
            next,
            targetEnemy,
            Math.floor((eff.value + bonus + playerOc + flatAtkBonus) * scaleMult * atkMult)
          ).hpLoss;
        }
        break;
      }
      case 'gemini_christmas_counter': {
        if (targetEnemy && targetEnemy.alive) {
          const hasRI = player.hand.some((h) => isReagentDefId(h.defId) || isCardEffectivelyInert(h, player));
          const raw = Math.floor((eff.value + (hasRI ? (eff.secondaryValue ?? 5) : 0) + playerOc + flatAtkBonus) * scaleMult * atkMult);
          dmgDealt += dealDamageToEnemyMut(
            next,
            targetEnemy,
            raw,
            hasRI ? { ignoreBlock: true } : undefined
          ).hpLoss;
        }
        break;
      }
      case 'gemini_multihead_strike': {
        if (targetEnemy && targetEnemy.alive) {
          dmgDealt += dealDamageToEnemyMut(
            next,
            targetEnemy,
            Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)
          ).hpLoss;
          targetEnemy.attentionStacks += eff.secondaryValue ?? 2;
        }
        break;
      }
      case 'gemini_panic_guard': {
        const blk = player.hp <= Math.floor(player.maxHp * 0.6) ? (eff.secondaryValue ?? 12) : eff.value;
        addPlayerBlockMut(next, player, Math.floor((blk + flatBlkBonus) * blkMult));
        drawCardsMut(next, player, 1);
        break;
      }
      case 'gemini_podcast_draw': {
        const beforeUids = new Set(player.hand.map((c) => c.uid));
        drawCardsMut(next, player, eff.value);
        const drawn = player.hand.filter((c) => !beforeUids.has(c.uid));
        const hasOx = drawn.some((c) => getEffectiveChemPolarities(c, player).oxidize);
        const hasRed = drawn.some((c) => getEffectiveChemPolarities(c, player).reduce);
        if (hasOx && hasRed) {
          addGeminiReagentInHandMut(next, player, 'catalyst');
          addEvent(next, 'player', 'spark', '代码觉醒：+催化剂');
        }
        break;
      }
      case 'gemini_extremely_important': {
        addPlayerBlockMut(next, player, Math.floor((eff.value + flatBlkBonus) * blkMult));
        addGeminiReagentInHandMut(next, player, 'catalyst');
        const extraDraw = Math.min(2, player.geminiIgniteCountThisTurn ?? 0);
        if (extraDraw > 0) drawCardsMut(next, player, extraDraw);
        break;
      }
      case 'gemini_helium_valve': {
        const otherInert = player.hand.filter((c) => isCardEffectivelyInert(c, player)).length;
        const bonus = Math.min(eff.extra ?? 12, otherInert * (eff.secondaryValue ?? 3));
        addPlayerBlockMut(next, player, Math.floor((eff.value + bonus + flatBlkBonus) * blkMult));
        addGeminiReagentInHandMut(next, player, 'stabilizer');
        break;
      }
      case 'gemini_sleep_theory_block': {
        const total = eff.value + (card.geminiBonusBlock ?? 0);
        addPlayerBlockMut(next, player, Math.floor((total + flatBlkBonus) * blkMult));
        break;
      }
      case 'gemini_free_airdrop': {
        player.energy += 1;
        drawCardsMut(next, player, eff.value);
        if (player.geminiReagentPlayedThisTurn) {
          player.energy += 1;
          addEvent(next, 'player', 'spark', '空投追加 +1算力');
        }
        break;
      }
      case 'gemini_nobel_enzyme': {
        player.geminiCatalystMult = Math.max(player.geminiCatalystMult ?? 2, eff.value);
        addEvent(next, 'player', 'spark', '催化永久升格 ×3！');
        break;
      }
      case 'gemini_spectrum_rewrite': {
        for (const h of player.hand) {
          h.geminiTempInert = true;
        }
        const flippable = player.hand.filter((h) => {
          const t = h.geminiTempChemFlip ?? getCardDef(h.defId).chemTag;
          return t === 'oxidize' || t === 'reduce';
        });
        if (flippable.length > 0) {
          next.pendingHandChoice = {
            kind: 'gemini_flip_polarity',
            sourceCardName: card.name,
            min: 0,
            max: Math.min(eff.value, flippable.length),
          };
        }
        addEvent(next, 'player', 'buff', '全手牌临时惰性');
        break;
      }
      case 'gemini_clock_calibrate': {
        player.hand = reorderHandForClockCalibration(player.hand, player);
        drawCardsMut(next, player, eff.value);
        addEvent(next, 'player', 'spark', '7:20 时钟排阵！');
        break;
      }
      case 'gemini_awakened_dialogue': {
        const candidates = player.discardPile.filter((c) => {
          const d = getCardDef(c.defId);
          return d.chemTag === 'ignite' && !resolveCard(c).exhaust;
        });
        const last = candidates[candidates.length - 1];
        if (last && player.hand.length < getMaxHandSize(player)) {
          const mir: CardInstance = {
            uid: makeUid(next, 'gmir'),
            defId: last.defId,
            upgraded: last.upgraded,
            tempCostOverride: 0,
            tempExhaust: true,
            isLiveMirror: true,
          };
          player.hand.push(mir);
          addCardTransfer(next, 'discard', 'hand', last.defId, 'normal', last.upgraded);
        }
        player.geminiBorrowSubstrateThisTurn = true;
        addEvent(next, 'player', 'spark', '觉醒对话：借用底物就绪');
        break;
      }
      case 'gemini_quantum_membrane': {
        gainGeminiStabilizerMut(next, player, eff.value);
        player.geminiQuantumSuppressThisTurn = true;
        addEvent(next, 'player', 'buff', '量子纠错武装');
        break;
      }
      case 'gemini_absolute_zero': {
        player.geminiZeroHitObserveLeft = eff.value;
        addEvent(next, 'player', 'buff', '绝对零度：受击旁观');
        break;
      }
      case 'gemini_choir_attack': {
        const hits = 1 + (card.geminiBonusHits ?? 0);
        for (let h = 0; h < hits; h++) {
          for (const e of next.enemies) {
            if (e.alive) {
              dmgDealt += dealDamageToEnemyMut(
                next,
                e,
                Math.floor((eff.value + playerOc + flatAtkBonus) * scaleMult * atkMult)
              ).hpLoss;
            }
          }
        }
        break;
      }
      case 'gemini_full_cycle_reagent': {
        addGeminiReagentInHandMut(next, player, 'omni');
        break;
      }
      case 'gemini_carbon_skeleton': {
        player.geminiCarbonSkeletonThisTurn = true;
        addEvent(next, 'player', 'spark', '碳基万能骨架激活！');
        break;
      }
      case 'gemini_power': {
        switch (eff.powerKey) {
          case 'inert_shield':
            player.powers.geminiInertShieldBlock = Math.max(player.powers.geminiInertShieldBlock, eff.value);
            break;
          case 'exothermic':
            player.powers.geminiExothermicBase = Math.max(player.powers.geminiExothermicBase, eff.value);
            player.powers.geminiExothermicExtra = Math.max(player.powers.geminiExothermicExtra, eff.secondaryValue ?? 3);
            break;
          case 'charity_workshop':
            player.powers.geminiCharityWorkshop = true;
            break;
          case 'tpu_catalysis':
            player.powers.geminiTpuCatalysis = true;
            break;
          case 'heterochromia_order':
            player.powers.geminiHeterochromiaOrder = true;
            break;
          case 'inert_spectator_dmg':
            player.powers.geminiInertSpectatorDmg = Math.max(player.powers.geminiInertSpectatorDmg, eff.value);
            break;
          case 'catalyst_conservation':
            player.powers.geminiCatalystConservation = true;
            break;
          case 'peroxide_cat':
            player.powers.geminiPeroxideCatMode = true;
            break;
          case 'multimodal_solvent':
            player.powers.geminiMultimodalSolvent = true;
            break;
          case 'waste_heat':
            player.powers.geminiWasteHeatRecovery = true;
            break;
          case 'absolute_inert_domain':
            player.powers.geminiAbsoluteInertDomain = true;
            break;
          case 'twin_resonance':
            player.powers.geminiTwinResonance = true;
            break;
          case 'perpetual_reflux':
            player.powers.geminiPerpetualReflux = true;
            break;
          case 'gnome_matrix':
            player.powers.geminiGnomeMatrix = true;
            break;
          case 'auto_balance':
            player.powers.geminiAutoBalance = true;
            break;
        }
        addEvent(next, 'player', 'buff', `${card.name} 已启动`);
        break;
      }
    }
  }

  return { dmgDealt, triggeredThink };
}

export function playCard(
  battle: BattleState,
  cardUid: string,
  targetEnemyUid?: string,
  options?: { freePlay?: boolean; autoDepth?: number; targetAllyId?: string; targetAssistantSlot?: number }
): { battle: BattleState; damageDealt: number; played: boolean } {
  const freePlay = Boolean(options?.freePlay);
  if (freePlay) {
    if (battle.status !== 'ongoing' || battle.pendingHandChoice) {
      return { battle, damageDealt: 0, played: false };
    }
    const instCheck = battle.players[0].hand.find((c) => c.uid === cardUid);
    if (!instCheck || resolveCard(instCheck).unplayable) {
      return { battle, damageDealt: 0, played: false };
    }
  } else if (!canPlayCard(battle, cardUid)) {
    return { battle, damageDealt: 0, played: false };
  }

  const next = cloneBattle(battle);
  const player = next.players[0];
  const handIdx = player.hand.findIndex((c) => c.uid === cardUid);
  const inst = player.hand[handIdx];
  const card = resolveCard(inst);

  const livingEnemies = next.enemies.filter((e) => e.alive);
  const tauntEnemy = livingEnemies.find((e) => e.taunt);
  const targetEnemy: EnemyState | undefined =
    card.target === 'enemy' && tauntEnemy
      ? tauntEnemy
      : (targetEnemyUid && livingEnemies.find((e) => e.uid === targetEnemyUid)) ||
        livingEnemies[0];

  if (card.target === 'enemy' && !targetEnemy) {
    return { battle, damageDealt: 0, played: false };
  }

  // Co-op ally targeting: a manual play must name a living teammate (never self).
  // Free/replayed support cards fall back to the first living teammate.
  let targetAlly: PlayerState | undefined;
  if (card.target === 'ally') {
    if (options?.targetAllyId) {
      targetAlly = next.players.find(
        (p) => p.id === options.targetAllyId && p.hp > 0 && p.id !== player.id
      );
    }
    if (!targetAlly && freePlay) {
      targetAlly = next.players.find((p) => p.hp > 0 && p.id !== player.id);
    }
    if (!targetAlly) {
      return { battle, damageDealt: 0, played: false };
    }
  }

  // Claude 娘：书童指向校验（target === 'assistant'）
  let targetAssistantSlot: number | undefined = options?.targetAssistantSlot;
  if (card.target === 'assistant') {
    const assts = player.assistants ?? [];
    if (assts.length === 0) return { battle, damageDealt: 0, played: false };
    if (targetAssistantSlot === undefined || !assts[targetAssistantSlot]) {
      if (freePlay) targetAssistantSlot = 0;
      else return { battle, damageDealt: 0, played: false };
    }
  }

  // Claude 娘：原液拖动/点击到书童槽位 → 直接走「投喂书童」分支（消耗并归档）
  const isFeedingElixir = Boolean(
    card.canFeedAssistant &&
      card.elixirKind &&
      targetAssistantSlot !== undefined &&
      player.assistants?.[targetAssistantSlot]
  );
  if (isFeedingElixir) {
    player.hand.splice(handIdx, 1);
    player.cardsPlayedThisTurn += 1;
    player.battleCardsPlayed += 1;
    player.elixirPlayedOrFedThisTurn = true;
    const assts = player.assistants!;
    let feedDmg = 0;
    const useMcpAll =
      player.powers.claudeMcpAdapter && !player.mcpGroupFeedUsedThisTurn && assts.length > 1;
    if (useMcpAll) {
      player.mcpGroupFeedUsedThisTurn = true;
      addEvent(next, 'player', 'spark', 'MCP 群喂全队书童！');
      for (const a of [...assts]) {
        feedDmg += applySingleElixirFeedMut(next, player, a, card.elixirKind!);
      }
    } else {
      feedDmg += applySingleElixirFeedMut(next, player, assts[targetAssistantSlot!], card.elixirKind!);
    }
    player.exhaustPile.push({ ...inst, tempCostOverride: undefined });
    feedDmg += triggerArchiveEchoMut(next, player, card.defId);
    if (
      player.powers.claudeBlissSpiralCap > 0 &&
      (player.blissTriggersThisTurn ?? 0) < player.powers.claudeBlissSpiralCap
    ) {
      player.blissNextDoubleArmed = true;
      addEvent(next, 'player', 'spark', '极乐螺旋：下张非原液双发');
    }
    next.log.push(`投喂「${card.name}」给书童。`);
    checkBattleStatusMut(next);
    return { battle: next, damageDealt: feedDmg, played: true };
  }

  // Record effective Deep Thought play count BEFORE this card (includes previous turn carry-over if 「等等，我再想想」 is active!)
  const cardsPlayedBefore = getEffectiveThinkPlayCount(player);

  // Pay effective cost
  const effCost = freePlay ? 0 : getCardEffectiveCost(player, card);
  const rawBaseCost = getCardRawBaseCost(card.defId, card.upgraded);
  const wasDiscountedAtPlay = !freePlay && !player.nextCardFree && effCost < card.cost;
  // 「本牌已被减费」：打出时有效费用低于卡面基础费用（含临时减费/光环减费/下一张免费等）
  card.discountedAtPlay = !freePlay && effCost < card.baseCost;
  const actualPaidCost = freePlay || player.nextCardFree ? 0 : effCost;

  if (freePlay) {
    // Auto-played for free (e.g. 涌现临界点)
  } else if (player.nextCardFree) {
    player.nextCardFree = false;
    player.nextCardFreeTurnScoped = false;
    player.discountsThisTurn += 1;
  } else {
    player.energy -= effCost;
    if (wasDiscountedAtPlay) player.discountsThisTurn += 1;
  }

  // Recursive Axiom (`cp_recursive_axiom`): every 2 distinct paid-cost cards played, refund 1 Compute (max 2 triggers/turn; carries across turns)
  if (hasActiveRelic(player, 'cp_recursive_axiom')) {
    const seen = player.recursiveAxiomCosts ?? [];
    if (!seen.includes(actualPaidCost)) {
      const nextSeen = [...seen, actualPaidCost];
      if (nextSeen.length >= 2) {
        if (player.sameCostRefundsThisTurn < 2) {
          player.recursiveAxiomCosts = [];
          player.sameCostRefundsThisTurn += 1;
          player.energy += 1;
          addRelicTrigger(next, player, 'cp_recursive_axiom');
          addEvent(next, 'player', 'buff', '递归公理 +1算力');
        } else {
          player.recursiveAxiomCosts = nextSeen;
        }
      } else {
        player.recursiveAxiomCosts = nextSeen;
      }
    }
  }

  // INT4 Blood Quant (`cp_fp4_blood`): playing original base cost >= 2 costs 3 HP (min 1)
  if (rawBaseCost >= 2 && hasActiveRelic(player, 'cp_fp4_blood')) {
    const loss = Math.min(Math.max(0, player.hp - 1), 3);
    if (loss > 0) {
      player.hp -= loss;
      player.totalHpLostBattle += loss;
      addRelicTrigger(next, player, 'cp_fp4_blood');
      addEvent(next, 'player', 'damage', `-${loss} 量化血税`);
      checkLossInversionMut(next, player);
    }
  }

  const prevDefIdBattle = player.lastCardDefIdBattle ?? player.lastCardDefIdThisTurn;
  const prevKindBattle = player.lastCardKindBattle ?? player.lastCardKindThisTurn;
  const prevBaseCostThisTurn = player.lastCardBaseCostThisTurn;
  // Old mid-battle saves predate lastCardBaseCostBattle; fall back to the per-turn value.
  const prevBaseCostBattle = player.lastCardBaseCostBattle ?? player.lastCardBaseCostThisTurn;
  if (player.firstCardKindThisTurn === null && card.kind !== 'status' && card.kind !== 'gift') {
    player.firstCardKindThisTurn = card.kind;
  }

  // Evaluate GPT Star Aspect patterns BEFORE removing played card from hand!
  const aspectStatusBeforePlay = evaluateHandAspects(player, getCardEffectiveCost);
  const aspectMatch = getCardAspectMatch(player, card, inst, aspectStatusBeforePlay);
  if (aspectMatch.usedWildFirstCard) {
    player.firstCardStarWildUsedThisTurn = true;
    addEvent(next, 'player', 'spark', '命名乱斗：首张全亮！');
  }
  const triggeredAspects = new Set<'luna' | 'terra' | 'sol' | 'astra'>();

  player.hand.splice(handIdx, 1);
  player.cardsPlayedThisTurn += 1;
  player.battleCardsPlayed += 1;

  // Momentum Optimizer (`cp_momentum`): playing the 3rd card each turn draws 1 card (paired with -1 cost)
  if (hasActiveRelic(player, 'cp_momentum') && player.cardsPlayedThisTurn === 3) {
    drawCardsMut(next, player, 1);
    addRelicTrigger(next, player, 'cp_momentum');
    addEvent(next, 'player', 'spark', '动量优化 +1抽');
  }

  // Self-Attention Loop (`cp_self_attention`): 1st card pulls 1 same-name copy from draw pile
  if (
    player.cardsPlayedThisTurn === 1 &&
    hasActiveRelic(player, 'cp_self_attention') &&
    player.hand.length < getMaxHandSize(player)
  ) {
    const matchIdx = player.drawPile.findIndex((c) => c.defId === card.defId);
    if (matchIdx >= 0) {
      const [pulled] = player.drawPile.splice(matchIdx, 1);
      player.hand.push(pulled);
      addRelicTrigger(next, player, 'cp_self_attention');
      addEvent(next, 'player', 'spark', `自注意力检索「${card.name}」`);
    }
  }

  // Low-Temp Sampler (`零温锁定仪`): first card each turn matching previous turn's first card kind!
  if (
    player.cardsPlayedThisTurn === 1 &&
    next.turn >= 2 &&
    player.prevTurnFirstCardKind !== null &&
    card.kind === player.prevTurnFirstCardKind &&
    player.relics.includes('low_temp_sampler')
  ) {
    const gain = gainPlayerBlockMut(next, player, 6);
    drawCardsMut(next, player, 1);
    addRelicTrigger(next, player, 'low_temp_sampler');
    addEvent(next, 'player', 'spark', `零温锁定 +${gain}甲/+1抽`);
  }

  // Track 0-cost card plays (includes natural 0-cost, 服务器繁忙, 白饭, and cards discounted to 0 via 开源/部署!)
  const playedAsZeroCost = effCost === 0;
  if (playedAsZeroCost) {
    player.zeroCostPlayedThisTurn += 1;
    player.zeroCostPlayedBattle += 1;
  }
  const playedWhiteRice = RICE_TOKEN_IDS.includes(card.defId);
  if (playedWhiteRice) {
    player.ricePlayedThisTurn += 1;
    player.counters.ricePlayedBattle = (player.counters.ricePlayedBattle ?? 0) + 1;
  }
  const hotReloadAlreadyActive = player.hotReloadDrawThisTurn;
  const agiMirrorsBefore = player.powers.agiFirstCardMirrors;
  const forkMirrorBefore = player.powers.forkFirstOpenMirror;

  const usedNextDouble = player.nextCardDouble > 0 && card.kind !== 'status';
  if (usedNextDouble) {
    player.nextCardDouble -= 1;
    if ((player.nextCardDoubleTurnScoped ?? 0) > 0) player.nextCardDoubleTurnScoped -= 1;
  }
  const usedFirstZeroDouble =
    playedAsZeroCost &&
    player.powers.firstZeroDouble > 0 &&
    !player.firstZeroDoubledThisTurn &&
    card.kind !== 'status';
  if (usedFirstZeroDouble) {
    player.firstZeroDoubledThisTurn = true;
  }
  const usedFirstAnyDouble =
    player.powers.firstAnyCardDouble > 0 &&
    !player.firstAnyCardDoubledThisTurn &&
    card.kind !== 'status';
  if (card.kind !== 'status') {
    player.firstAnyCardDoubledThisTurn = true;
  }
  const usedForkOpenDouble =
    card.openSourced &&
    player.powers.forkOpenSourceDouble > 0 &&
    !player.forkOpenDoubledThisTurn &&
    card.kind !== 'status';
  if (usedForkOpenDouble) {
    player.forkOpenDoubledThisTurn = true;
  }
  const usedFirstHeavyDouble =
    card.baseCost >= 2 &&
    player.powers.firstHeavyDouble > 0 &&
    !player.firstHeavyDoubledThisTurn &&
    card.kind !== 'status';
  if (usedFirstHeavyDouble) {
    player.firstHeavyDoubledThisTurn = true;
  }
  // Claude 娘：极乐螺旋悟道态（打出非原液牌消耗一次双发武装） & 超长上下文书架加成
  const usedBlissDouble = Boolean(
    player.blissNextDoubleArmed &&
      !card.isDistillElixir &&
      card.kind !== 'status' &&
      (player.blissTriggersThisTurn ?? 0) < player.powers.claudeBlissSpiralCap
  );
  if (usedBlissDouble) {
    player.blissNextDoubleArmed = false;
    player.blissTriggersThisTurn = (player.blissTriggersThisTurn ?? 0) + 1;
    addEvent(next, 'player', 'spark', '极乐螺旋 双发！');
  }
  const longShelfBonus = getLongShelfBonus(player);
  if (longShelfBonus > 0) {
    player.counters.activeFlatAtkBonus = (player.counters.activeFlatAtkBonus ?? 0) + longShelfBonus;
    player.counters.activeFlatBlockBonus = (player.counters.activeFlatBlockBonus ?? 0) + longShelfBonus;
  }

  const shouldDouble =
    usedNextDouble ||
    usedFirstZeroDouble ||
    usedFirstAnyDouble ||
    usedForkOpenDouble ||
    usedFirstHeavyDouble ||
    usedBlissDouble;

  let totalDamageDealt = 0;
  const willTriggerThink = card.effects.some(
    (e) =>
      e.thinkReq !== undefined &&
      cardsPlayedBefore >= getEffectiveThinkReq(player, e.thinkReq)
  );
  if (willTriggerThink) {
    player.thinkTriggersTurn += 1;
    player.thinkTriggersBattle += 1;
  }

  let anyThinkTriggered = willTriggerThink;
  next.log.push(`打出「${card.name}」`);

  // Reviewer #2 (`审稿人二号的认可`): FIRST attack of battle ignores enemy Armor & deals +10 dmg (+2 Max HP on kill!)
  const isFirstAttackBattle = card.kind === 'attack' && !player.firstAttackUsedBattle;
  const reviewerActive = isFirstAttackBattle && player.relics.includes('reviewer_approval');
  if (card.kind === 'attack') {
    player.firstAttackUsedBattle = true;
    if (player.counters.isTurnOne === 1) player.firstAttackUsedTurn1 = true;
  }
  if (reviewerActive) {
    player.counters.reviewerPierceActive = 1;
  }

  const usedGodelDouble =
    player.powers.godelAlternatingDouble &&
    prevBaseCostBattle !== null &&
    card.baseCost !== prevBaseCostBattle &&
    card.kind !== 'status';
  const usedSelfAttnDouble =
    prevDefIdBattle !== null &&
    prevDefIdBattle === card.defId &&
    !player.selfAttentionDoubledThisTurn &&
    hasActiveRelic(player, 'cp_self_attention') &&
    card.kind !== 'status';
  if (usedSelfAttnDouble) {
    player.selfAttentionDoubledThisTurn = true;
    addRelicTrigger(next, player, 'cp_self_attention');
  }
  const usedBoundedDouble =
    hasActiveRelic(player, 'cp_bounded_decode') &&
    player.cardsPlayedThisTurn === 3 &&
    card.kind !== 'status';
  if (usedBoundedDouble) {
    addRelicTrigger(next, player, 'cp_bounded_decode');
  }
  const usedReluDouble =
    card.kind === 'attack' && Boolean(player.counters.reluAttackDouble);
  if (usedReluDouble) {
    player.counters.reluAttackDouble = 0;
    addRelicTrigger(next, player, 'cp_relu_gate');
  }
  const usedThreadLockFinale =
    !freePlay &&
    effCost > 0 &&
    player.energy === 0 &&
    !player.threadLockDoubledThisTurn &&
    hasActiveRelic(player, 'cp_thread_lock') &&
    card.kind !== 'status';
  if (usedThreadLockFinale) {
    player.threadLockDoubledThisTurn = true;
    addRelicTrigger(next, player, 'cp_thread_lock');
    addEvent(next, 'player', 'spark', `锁频压轴双发「${card.name}」！`);
  }
  // P3 Parallel Speed Pack (`batch_bus`): 1st time per turn playing a card with a name already played this turn triggers twice
  const playedNamesBefore = player.playedDefIdsThisTurn ?? [];
  const usedBatchBusDouble =
    hasActiveRelic(player, 'batch_bus') &&
    !player.batchBusDoubledThisTurn &&
    card.kind !== 'status' &&
    playedNamesBefore.includes(card.defId);
  if (usedBatchBusDouble) {
    player.batchBusDoubledThisTurn = true;
    addRelicTrigger(next, player, 'batch_bus');
    addEvent(next, 'player', 'spark', `并发双发「${card.name}」！`);
  }
  if (!player.playedDefIdsThisTurn) player.playedDefIdsThisTurn = [];
  player.playedDefIdsThisTurn.push(card.defId);
  // C10 Double Effect (`doubleEffect`): permanent ×2 trigger
  const usedDoubleEffect = Boolean(inst.doubleEffect);
  if (usedDoubleEffect) {
    addEvent(next, 'player', 'spark', `双倍效果「${card.name}」！`);
  }
  // P5 TTFT Turbo Response (`warmup_script`): trigger icon on 1st card of battle
  if (hasActiveRelic(player, 'warmup_script') && player.battleCardsPlayed === 1) {
    addRelicTrigger(next, player, 'warmup_script');
  }
  // C8 Momentum Optimizer (`cp_momentum`): trigger icon on 3rd card of turn
  if (hasActiveRelic(player, 'cp_momentum') && cardsPlayedBefore === 2) {
    addRelicTrigger(next, player, 'cp_momentum');
  }
  const passes =
    1 +
    (usedNextDouble ? 1 : 0) +
    (usedFirstZeroDouble ? 1 : 0) +
    (usedFirstAnyDouble ? 1 : 0) +
    (usedForkOpenDouble ? 1 : 0) +
    (usedFirstHeavyDouble ? 1 : 0) +
    (usedGodelDouble ? 1 : 0) +
    (usedSelfAttnDouble ? 1 : 0) +
    (usedBoundedDouble ? 1 : 0) +
    (usedReluDouble ? 1 : 0) +
    (usedThreadLockFinale ? 1 : 0) +
    (usedBatchBusDouble ? 1 : 0) +
    (usedDoubleEffect ? 1 : 0);
  if (usedGodelDouble) {
    addEvent(next, 'player', 'spark', `哥德尔双发「${card.name}」！`);
  }
  if (usedSelfAttnDouble) {
    addEvent(next, 'player', 'spark', `自注意力双发「${card.name}」！`);
  }
  if (usedBoundedDouble) {
    addEvent(next, 'player', 'spark', `解码窗口双发「${card.name}」！`);
  }
  if (usedReluDouble) {
    addEvent(next, 'player', 'spark', `ReLU 门控双发「${card.name}」！`);
  }
  if (usedFirstHeavyDouble) {
    player.energy += 1;
    drawCardsMut(next, player, 1);
    addEvent(next, 'player', 'spark', '参数过载 +1算力/+1抽');
  }
  if (shouldDouble) {
    addEvent(next, 'player', 'spark', `双发「${card.name}」！`);
  }
  if (usedForkOpenDouble) {
    player.drawPile.unshift({
      uid: makeUid(next, 'fork'),
      defId: card.defId,
      upgraded: card.upgraded,
      tempCostOverride: 0,
      openSourced: false,
      tempExhaust: true,
    });
    addCardTransfer(next, 'player', 'draw', card.defId, 'normal', card.upgraded);
    addEvent(next, 'player', 'spark', '分叉副本置入牌顶！');
  }

  // Compute per-card scaling multipliers (Scale Gain, Biphasic LR, Moore Law, Gradient Revenge, non-StS redesigns)
  player.counters.activeScaleMult =
    player.powers.heavyCardPowerPct > 0 && rawBaseCost >= 2
      ? 1 + player.powers.heavyCardPowerPct / 100
      : 1;
  let atkMult = 1;
  let blkMult = 1;
  let flatAtkBonus = 0;
  let flatBlkBonus = 0;
  if (card.kind === 'attack' && hasActiveRelic(player, 'cp_biphasic_lr') && next.turn % 2 === 1) {
    atkMult *= 1.25;
  }
  if (
    card.kind === 'attack' &&
    !player.mooreAttackUsedThisTurn &&
    next.turn >= 2 &&
    next.turn % 2 === 0 &&
    hasActiveRelic(player, 'cp_moore')
  ) {
    player.mooreAttackUsedThisTurn = true;
    const m = next.turn === 2 ? 1.5 : next.turn === 4 ? 2.0 : 3.0;
    atkMult *= m;
    addRelicTrigger(next, player, 'cp_moore');
    addEvent(next, 'player', 'spark', `摩尔指数律 ×${m}！`);
  }
  const cardAffixes = card.affixes ?? [];
  const hasDirectDmgEff = card.effects.some(
    (e) => e.type === 'damage' || e.type === 'damage_all' || e.type === 'damage_random'
  );
  if (cardAffixes.includes('affix_sharp') && hasDirectDmgEff) {
    flatAtkBonus += 3;
  }
  const affixGrowBonus = cardAffixes.includes('affix_grow')
    ? (player.affixGrowthByUid?.[inst.uid] ?? 0)
    : 0;
  if (affixGrowBonus > 0) {
    flatAtkBonus += affixGrowBonus;
    flatBlkBonus += affixGrowBonus;
  }
  // Gemini 娘：晶化永久加成 & 稀有气密封舱旁观增伤
  if ((inst.geminiCrystalBonus ?? 0) > 0) {
    flatAtkBonus += inst.geminiCrystalBonus!;
    flatBlkBonus += inst.geminiCrystalBonus!;
  }
  if (card.kind === 'attack' && (player.geminiNextAttackBonusThisTurn ?? 0) > 0) {
    flatAtkBonus += player.geminiNextAttackBonusThisTurn!;
    player.geminiNextAttackBonusThisTurn = 0;
  }
  player.counters.affixPierceActive = cardAffixes.includes('affix_pierce') ? 1 : 0;
  player.counters.activeAttackMult = atkMult;
  player.counters.activeBlockMult = blkMult;
  player.counters.activeFlatAtkBonus = flatAtkBonus;
  player.counters.activeFlatBlockBonus = flatBlkBonus;

  const consumingErrorStacks =
    card.kind === 'attack' &&
    player.errorStacks > 0 &&
    hasActiveRelic(player, 'cp_gradient_revenge')
      ? player.errorStacks
      : 0;
  if (consumingErrorStacks > 0) {
    player.counters.activeErrorBonus = consumingErrorStacks * 6;
    player.errorStacks = 0;
  } else {
    player.counters.activeErrorBonus = 0;
  }

  // Handicap Capture (`cp_handicap`): steal up to 6 Block BEFORE attack deals damage (else +4 Block)
  if (
    card.kind === 'attack' &&
    card.target === 'enemy' &&
    targetEnemy &&
    targetEnemy.alive &&
    hasActiveRelic(player, 'cp_handicap')
  ) {
    if (targetEnemy.block > 0) {
      const steal = Math.min(6, targetEnemy.block);
      targetEnemy.block -= steal;
      gainPlayerBlockMut(next, player, steal);
      addEvent(next, 'player', 'block', `提子夺甲 +${steal}`);
    } else {
      gainPlayerBlockMut(next, player, 4);
      addEvent(next, 'player', 'block', '提子护身 +4');
    }
    addRelicTrigger(next, player, 'cp_handicap');
  }

  const preAttentions = next.enemies.map((e) => ({ uid: e.uid, val: e.alive ? e.attentionStacks : 0 }));
  player.counters.activeGradientDmg = 0;
  for (let p = 0; p < passes; p++) {
    const preEnemyHp =
      card.kind === 'attack' && hasActiveRelic(player, 'overclock_bus')
        ? next.enemies.map((e) => ({ uid: e.uid, hp: e.hp }))
        : null;
    const res = executeEffectsPassMut(
      next,
      player,
      card,
      card.effects,
      cardsPlayedBefore,
      targetEnemy,
      targetAlly?.id,
      aspectMatch,
      triggeredAspects,
      targetAssistantSlot
    );
    totalDamageDealt += res.dmgDealt;
    if (res.triggeredThink) anyThinkTriggered = true;
    // Skydive 悬浮标: 1st Star Aspect card played each turn with met condition repeats its aspect bonus (excludes 综上所述)
    if (
      p === 0 &&
      hasActiveRelic(player, 'gpt_skydive_cursor') &&
      !player.skydiveDoubledThisTurn &&
      card.defId !== 'gpt_in_summary' &&
      triggeredAspects.size > 0
    ) {
      const bonusEffects = card.effects.filter(
        (e) => e.aspectReq !== undefined && triggeredAspects.has(e.aspectReq)
      );
      if (bonusEffects.length > 0) {
        player.skydiveDoubledThisTurn = true;
        addRelicTrigger(next, player, 'gpt_skydive_cursor');
        addEvent(next, 'player', 'spark', 'Skydive 双倍星象！');
        const dupRes = executeEffectsPassMut(
          next,
          player,
          card,
          bonusEffects,
          cardsPlayedBefore,
          targetEnemy,
          targetAlly?.id,
          aspectMatch,
          triggeredAspects
        );
        totalDamageDealt += dupRes.dmgDealt;
      }
    }
    // P14 RNG Temp = 2.0 (`overclock_bus`): Attack cards dealing HP damage apply 2 stacks of a random element
    if (preEnemyHp) {
      for (const snap of preEnemyHp) {
        const e = next.enemies.find((en) => en.uid === snap.uid);
        if (e && e.alive && e.hp < snap.hp) {
          const elPick = pickOneDeterministic(ALL_ELEMENTS, next.rngState);
          next.rngState = elPick.state;
          totalDamageDealt += applyElementToEnemyMut(next, e, elPick.item, 2);
          addRelicTrigger(next, player, 'overclock_bus');
        }
      }
    }
  }
  player.counters.activeGradientDmg = 0;
  player.counters.reviewerPierceActive = 0;
  player.counters.affixPierceActive = 0;
  player.counters.activeScaleMult = 1;
  player.counters.activeAttackMult = 1;
  player.counters.activeBlockMult = 1;
  player.counters.activeFlatAtkBonus = 0;
  player.counters.activeFlatBlockBonus = 0;
  player.counters.activeErrorBonus = 0;

  // ===== Neutral Card Affix Stickers (31-affix catalog) =====
  if (cardAffixes.length > 0 && next.status === 'ongoing') {
    const pickAffixEnemy = (): EnemyState | undefined => {
      if (targetEnemy && targetEnemy.alive) return targetEnemy;
      const aliveList = next.enemies.filter((e) => e.alive);
      if (aliveList.length === 0) return undefined;
      const picked = pickOneDeterministic(aliveList, next.rngState);
      next.rngState = picked.state;
      return picked.item;
    };

    if (cardAffixes.includes('affix_grow')) {
      if (!player.affixGrowthByUid) player.affixGrowthByUid = {};
      player.affixGrowthByUid[inst.uid] = affixGrowBonus + 2;
      addEvent(next, 'player', 'buff', `迭代成长 +${affixGrowBonus + 2}`);
    }
    if (cardAffixes.includes('affix_sharp') && !hasDirectDmgEff) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, 3);
    }
    if (cardAffixes.includes('affix_pierce') && !hasDirectDmgEff) {
      const pe = pickAffixEnemy();
      if (pe) {
        totalDamageDealt += dealDamageToEnemyMut(next, pe, 6, { ignoreBlock: true }).hpLoss;
      }
    }
    if (cardAffixes.includes('affix_fortify')) {
      const g = gainPlayerBlockMut(next, player, 3);
      addEvent(next, 'player', 'block', `加厚 +${g}`);
    }
    if (cardAffixes.includes('affix_splash')) {
      for (const e of next.enemies) {
        if (e.alive) totalDamageDealt += dealDamageToEnemyMut(next, e, 2).hpLoss;
      }
    }
    if (cardAffixes.includes('affix_thorns')) {
      player.thornsThisTurn += 3;
      addEvent(next, 'player', 'buff', '反刺 +3');
    }
    if (cardAffixes.includes('affix_thermal')) {
      const te = pickAffixEnemy();
      if (te) totalDamageDealt += applyElementToEnemyMut(next, te, 'thermal', 1);
    }
    if (cardAffixes.includes('affix_cryo')) {
      const te = pickAffixEnemy();
      if (te) totalDamageDealt += applyElementToEnemyMut(next, te, 'cryo', 1);
    }
    if (cardAffixes.includes('affix_volt')) {
      const te = pickAffixEnemy();
      if (te) totalDamageDealt += applyElementToEnemyMut(next, te, 'volt', 1);
    }
    if (cardAffixes.includes('affix_virus')) {
      const te = pickAffixEnemy();
      if (te) totalDamageDealt += applyElementToEnemyMut(next, te, 'entropy', 1);
    }
    if (cardAffixes.includes('affix_expose')) {
      const te = pickAffixEnemy();
      if (te) {
        te.exposeBonus += 1;
        addEvent(next, te.uid, 'debuff', '暴露 +1');
      }
    }
    if (cardAffixes.includes('affix_focus')) {
      const te = pickAffixEnemy();
      if (te) {
        te.attentionStacks += 1;
        addEvent(next, te.uid, 'debuff', '注意力 +1');
      }
    }
    if (cardAffixes.includes('affix_cleanse')) {
      const activeEls = orderedActiveElements(player.elements ?? {});
      if (activeEls.length > 0 && player.elements) {
        const ep = pickOneDeterministic(activeEls, next.rngState);
        next.rngState = ep.state;
        const left = (player.elements[ep.item] ?? 1) - 1;
        if (left <= 0) delete player.elements[ep.item];
        else player.elements[ep.item] = left;
        addEvent(next, 'player', 'buff', '净化 -1 异常');
      } else {
        const g = gainPlayerBlockMut(next, player, 2);
        addEvent(next, 'player', 'block', `净化 +${g}甲`);
      }
    }
    if (cardAffixes.includes('affix_quick_draw')) {
      drawCardsMut(next, player, 1);
    }
    if (cardAffixes.includes('affix_enchant')) {
      const te = pickAffixEnemy();
      if (te) {
        const ep = pickOneDeterministic(ALL_ELEMENTS, next.rngState);
        next.rngState = ep.state;
        totalDamageDealt += applyElementToEnemyMut(next, te, ep.item, 2);
      }
    }

    // Once-per-battle-per-card-UID affix triggers (prevents infinite loops!)
    if (!player.affixFirstPlayUsedUids) player.affixFirstPlayUsedUids = [];
    const hasOnceAffix = cardAffixes.some(
      (id) =>
        id === 'affix_smooth' ||
        id === 'affix_recharge' ||
        id === 'affix_vampire' ||
        id === 'affix_gold_rush' ||
        id === 'affix_mirror' ||
        id === 'affix_guardrail' ||
        id === 'affix_stun'
    );
    if (hasOnceAffix && !player.affixFirstPlayUsedUids.includes(inst.uid)) {
      player.affixFirstPlayUsedUids.push(inst.uid);
      if (cardAffixes.includes('affix_smooth')) {
        drawCardsMut(next, player, 1);
        addEvent(next, 'player', 'buff', '顺滑 +1抽');
      }
      if (cardAffixes.includes('affix_recharge')) {
        player.energy += 1;
        addEvent(next, 'player', 'spark', '回充 +1算力');
      }
      if (cardAffixes.includes('affix_vampire')) {
        const maxHpEff = getEffectivePlayerMaxHp(player);
        const healed = Math.min(3, Math.max(0, maxHpEff - player.hp));
        if (healed > 0) {
          player.hp += healed;
          addEvent(next, 'player', 'heal', `吸血 +${healed}`);
        }
      }
      if (cardAffixes.includes('affix_gold_rush')) {
        next.bonusGoldEarned += 8;
        addEvent(next, 'player', 'spark', '淘金 +8金');
      }
      if (cardAffixes.includes('affix_mirror') && player.hand.length < getMaxHandSize(player)) {
        player.hand.push({
          uid: makeUid(next, 'afxm'),
          defId: card.defId,
          upgraded: card.upgraded,
          costDelta: inst.costDelta,
          affixes: inst.affixes?.filter((id) => id !== 'affix_mirror'),
          tempCostOverride: 0,
          tempExhaust: true,
        });
        addEvent(next, 'player', 'spark', '镜像衍生！');
      }
      if (cardAffixes.includes('affix_guardrail')) {
        player.negateHits += 1;
        addEvent(next, 'player', 'buff', '护栏 +1');
      }
      if (cardAffixes.includes('affix_stun')) {
        const se = pickAffixEnemy();
        if (se) {
          se.stunned = true;
          addEvent(next, se.uid, 'debuff', '震荡击晕！');
        }
      }
    }
  }

  // C6 Copyleft Protocol (`cp_gpl_copyleft`): enforced as hard 3 cards/turn cap in canPlayCard
  if (inst.gplFreeFinisher) {
    addRelicTrigger(next, player, 'cp_gpl_copyleft');
  }

  // HAL-9000 Chip 1 door lock: playing ANY card immediately unlocks remaining locked hand cards!
  if (player.hand.some((c) => c.halLocked)) {
    for (const c of player.hand) delete c.halLocked;
    addEvent(next, 'player', 'spark', '舱门锁已解除！');
  }

  // CloseAI P1 Paid Trial sticker: playing injects 1 Upgrade Popup into Discard Pile
  if (inst.paywallTrial) {
    player.discardPile.push({
      uid: makeUid(next, 'trialad'),
      defId: 'popup_ad_token',
      upgraded: false,
    });
    addCardTransfer(next, 'player', 'discard', 'popup_ad_token', 'status');
    addEvent(next, 'player', 'debuff', '付费试用：弹出升级提醒');
    onStatusCardInjectedMut(next, player, 1);
  }

  // T-1000 Bar 2 Mercury Decoy: playing gives player +1 Energy (card effect) & T-1000 +8 Block
  if (card.defId === 't1000_mercury_decoy') {
    for (const e of next.enemies) {
      if (e.alive && e.defId === 'boss_t1000') {
        addEnemyBlockMut(next, e, 8, '贪心诱饵 +8甲');
      }
    }
  }

  // Gradient Revenge random element (once per consumed burst)
  if (consumingErrorStacks > 0) {
    const elTarget =
      targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
    if (elTarget) {
      totalDamageDealt += applyRandomElementToEnemyMut(next, elTarget);
    }
    addRelicTrigger(next, player, 'cp_gradient_revenge');
    addEvent(next, 'player', 'spark', `误差爆破 +${consumingErrorStacks * 6}伤`);
  }

  // Multimodal Fusion Head (`cp_multimodal_fusion`): 1st Attack applies 1 random element
  if (
    card.kind === 'attack' &&
    !player.firstAttackElementUsedThisTurn &&
    hasActiveRelic(player, 'cp_multimodal_fusion')
  ) {
    player.firstAttackElementUsedThisTurn = true;
    const elTarget =
      targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
    if (elTarget) {
      totalDamageDealt += applyRandomElementToEnemyMut(next, elTarget);
      addRelicTrigger(next, player, 'cp_multimodal_fusion');
    }
  }

  // Scatter Matrix (`cp_scatter_matrix`): single-target attacks splash 50% to other living enemies
  if (
    card.kind === 'attack' &&
    card.target === 'enemy' &&
    totalDamageDealt > 0 &&
    hasActiveRelic(player, 'cp_scatter_matrix')
  ) {
    const splashDmg = Math.floor(totalDamageDealt * 0.5);
    if (splashDmg > 0) {
      for (const e of next.enemies) {
        if (e.alive && e.uid !== targetEnemy?.uid) {
          totalDamageDealt += dealDamageToEnemyMut(next, e, splashDmg, { source: 'none' }).hpLoss;
        }
      }
      addRelicTrigger(next, player, 'cp_scatter_matrix');
      addEvent(next, 'player', 'spark', `散射溅射 ${splashDmg}`);
    }
  }

  // Full-Connect Attention (`cp_full_attention`): first 2 cards played apply Attention(1) AoE
  if (
    player.attentionOnPlayCountThisTurn < 2 &&
    hasActiveRelic(player, 'cp_full_attention')
  ) {
    player.attentionOnPlayCountThisTurn += 1;
    for (const e of next.enemies) {
      if (e.alive) e.attentionStacks += 1;
    }
    addRelicTrigger(next, player, 'cp_full_attention');
    addEvent(next, 'player', 'debuff', '全连接 注意力+1');
  }

  // Attention Resonance: each card played deals enemy's current Attention stacks as bonus damage!
  for (const snap of preAttentions) {
    if (snap.val <= 0) continue;
    const en = next.enemies.find((e) => e.uid === snap.uid);
    if (en && en.alive) {
      totalDamageDealt += dealDamageToEnemyMut(next, en, snap.val).hpLoss;
      addEvent(next, en.uid, 'spark', `注意力 -${snap.val}`);
    }
  }

  // ReLU Gate (`cp_relu_gate`): >=25 dmg in a turn empowers next Attack to double (1/turn)
  player.damageDealtThisTurn += totalDamageDealt;
  if (
    player.damageDealtThisTurn >= 25 &&
    !player.reluTriggeredThisTurn &&
    hasActiveRelic(player, 'cp_relu_gate')
  ) {
    player.reluTriggeredThisTurn = true;
    player.counters.reluAttackDouble = 1;
    addRelicTrigger(next, player, 'cp_relu_gate');
    addEvent(next, 'player', 'spark', 'ReLU 激活：下张攻击双发！');
  }

  // Emergence Phase (`cp_emergence_phase`): every 12th card played this battle surges!
  if (
    player.battleCardsPlayed > 0 &&
    player.battleCardsPlayed % 12 === 0 &&
    hasActiveRelic(player, 'cp_emergence_phase')
  ) {
    player.emergenceTriggeredThisTurn = true;
    player.allCardsZeroThisTurn = true;
    const fill = Math.max(0, getMaxHandSize(player) - player.hand.length);
    if (fill > 0) drawCardsMut(next, player, fill);
    for (const e of next.enemies) {
      if (e.alive) {
        totalDamageDealt += dealDamageToEnemyMut(next, e, 35, { ignoreBlock: true }).hpLoss;
      }
    }
    addRelicTrigger(next, player, 'cp_emergence_phase');
    addEvent(next, 'player', 'spark', '智能涌现！0费+抽满+穿甲35！');
  }

  if (card.kind !== 'power' && !card.exhaust && !card.giftCard) {
    player.lastNonPowerPlayedUidThisTurn = card.uid;
  }
  player.lastCardDefIdThisTurn = card.defId;
  player.lastCardDefIdBattle = card.defId;

  // ===== 审稿人二号的认可 / 首包极速响应 / 大铁盆饭勺 / 强行圆场凭证 / Token 节拍器 =====
  if (reviewerActive) {
    const bonusTarget =
      targetEnemy && targetEnemy.alive ? targetEnemy : next.enemies.find((e) => e.alive);
    if (bonusTarget) {
      const rHit = dealDamageToEnemyMut(next, bonusTarget, 10, { ignoreBlock: true });
      totalDamageDealt += rHit.hpLoss;
      addRelicTrigger(next, player, 'reviewer_approval');
      addEvent(next, 'player', 'spark', '审稿人认可 破甲+10伤');
      if (rHit.killed) {
        player.counters.reviewerMaxHpBonus = (player.counters.reviewerMaxHpBonus ?? 0) + 2;
        addEvent(next, 'player', 'buff', '最大生命 +2');
      }
    }
  }
  if (
    playedWhiteRice &&
    player.relics.includes('rice_ladle') &&
    (player.counters.ricePlayedBattle ?? 0) % 2 === 0
  ) {
    drawCardsMut(next, player, 1);
    addRelicTrigger(next, player, 'rice_ladle');
    addEvent(next, 'player', 'buff', '大铁盆饭勺 +1抽');
  }
  if (card.kind === 'power' && player.relics.includes('golden_citation')) {
    const gain = gainPlayerBlockMut(next, player, 6);
    drawCardsMut(next, player, 1);
    addRelicTrigger(next, player, 'golden_citation');
    addEvent(next, 'player', 'spark', `强行圆场 +${gain}护甲/+1抽`);
  }
  if (player.cardsPlayedThisTurn === 5 && player.relics.includes('prompt_metronome')) {
    player.energy += 1;
    drawCardsMut(next, player, 1);
    addRelicTrigger(next, player, 'prompt_metronome');
    addEvent(next, 'player', 'spark', '节拍器 +1算力/+1抽');
  }
  if (
    card.kind === 'status' &&
    !card.exhaust &&
    player.relics.includes('error_debugger') &&
    !player.counters.errorDebuggerUsedTurn
  ) {
    player.counters.errorDebuggerUsedTurn = 1;
    drawCardsMut(next, player, 1);
    for (const e of next.enemies) {
      if (!e.alive) continue;
      totalDamageDealt += dealDamageToEnemyMut(next, e, 5).hpLoss;
    }
    addRelicTrigger(next, player, 'error_debugger');
    addEvent(next, 'player', 'spark', '热插拔调试 全5伤/+1抽');
  }

  // ===== 深思(X) 触发联动 =====
  if (anyThinkTriggered) {
    addEvent(next, 'player', 'spark', '深思触发！');

    if (player.powers.thinkTriggerBonusBlock > 0) {
      const gain = gainPlayerBlockMut(next, player, player.powers.thinkTriggerBonusBlock);
      addEvent(next, 'player', 'block', `涌现护甲 +${gain}`);
    }
    if (player.powers.thinkTriggerBonusDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.thinkTriggerBonusDmg, {
        label: '涌现轰击',
      });
    }
    if (player.relics.includes('think_crystal') && !player.firstThinkTriggerThisTurn) {
      player.firstThinkTriggerThisTurn = true;
      drawCardsMut(next, player, 1);
      addRelicTrigger(next, player, 'think_crystal');
      addEvent(next, 'player', 'spark', '推演晶核 +1抽');
    }
  }

  // ===== 0 费牌特色联动 =====
  if (playedAsZeroCost) {
    if (player.powers.zeroCostBlock > 0) {
      const gain = gainPlayerBlockMut(next, player, player.powers.zeroCostBlock);
      addEvent(next, 'player', 'block', `免费壁垒 +${gain}`);
    }
    if (player.powers.zeroCostDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.zeroCostDmg, {
        label: '免费狂轰',
      });
      next.log.push(`【免费额度狂轰】触发：对随机敌人造成 ${player.powers.zeroCostDmg} 点伤害。`);
    }
    if (player.powers.zeroCostDrawEvery2 > 0 && player.zeroCostPlayedBattle % 2 === 0) {
      drawCardsMut(next, player, player.powers.zeroCostDrawEvery2);
      addEvent(next, 'player', 'buff', `零费流 +${player.powers.zeroCostDrawEvery2}抽`);
    }
    if (player.powers.zeroCostDrawEvery3 > 0 && player.zeroCostPlayedBattle % 3 === 0) {
      drawCardsMut(next, player, player.powers.zeroCostDrawEvery3);
      addEvent(next, 'player', 'buff', `白嫖永动机 +${player.powers.zeroCostDrawEvery3}抽`);
    }
    if (player.relics.includes('zero_capacitor') && player.zeroCostPlayedThisTurn === 3) {
      gainPlayerBlockMut(next, player, 8);
      for (const e of next.enemies) {
        if (!e.alive) continue;
        totalDamageDealt += dealDamageToEnemyMut(next, e, 6).hpLoss;
      }
      addRelicTrigger(next, player, 'zero_capacitor');
      addEvent(next, 'player', 'spark', '零费电容 +8护甲/全6伤');
    }
  }

  // ===== 「服务器繁忙」触发联动 =====
  if (card.defId === 'ds_busy_token') {
    player.busyPlayedThisTurn += 1;
    player.busyConsumedThisTurn += 1;
    if (player.relics.includes('retry_router') && !player.firstBusyThisTurn) {
      player.firstBusyThisTurn = true;
      const gain = gainPlayerBlockMut(next, player, 4);
      drawCardsMut(next, player, 1);
      addRelicTrigger(next, player, 'retry_router');
      addEvent(next, 'player', 'buff', `重试网关 +${gain}护甲/+1抽`);
    }
    if (player.powers.busyStormBlock > 0) {
      const gain = gainPlayerBlockMut(next, player, player.powers.busyStormBlock);
      addEvent(next, 'player', 'block', `高并发 +${gain}`);
    }
    if (player.powers.busyStormDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.busyStormDmg, {
        label: '宕机轰击',
      });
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
      if (player.openSourceAllHandDiscountTurn) {
        for (const item of discountable) {
          const curCost = resolveCard(item).cost;
          item.tempCostOverride = Math.max(0, curCost - 1);
          player.discountsThisTurn += 1;
        }
        addEvent(next, 'player', 'spark', `全手牌减费 (${discountable.length})！`);
      } else {
        const picked = pickOneDeterministic(discountable, next.rngState);
        next.rngState = picked.state;
        const curCost = resolveCard(picked.item).cost;
        picked.item.tempCostOverride = Math.max(0, curCost - 1);
        player.discountsThisTurn += 1;
        addEvent(next, 'player', 'system', `开源减费 ${getCardDef(picked.item.defId).name}`);
      }

      if (player.relics.includes('mit_scroll')) {
        for (const e of next.enemies) {
          if (!e.alive) continue;
          totalDamageDealt += dealDamageToEnemyMut(next, e, 3).hpLoss;
        }
        addRelicTrigger(next, player, 'mit_scroll');
        addEvent(next, 'player', 'spark', '开源卷轴 全3伤');
      }
    }
    if (player.powers.openSourceBlock > 0) {
      const gain = gainPlayerBlockMut(next, player, player.powers.openSourceBlock);
      addEvent(next, 'player', 'block', `社区回潮 +${gain}`);
    }
    if (player.powers.openSourceAllDmg > 0) {
      for (const e of next.enemies) {
        if (!e.alive) continue;
        totalDamageDealt += dealDamageToEnemyMut(next, e, player.powers.openSourceAllDmg, {
          label: '满星轰击',
        }).hpLoss;
      }
    }
    if (player.openSourceTurnDmg > 0) {
      totalDamageDealt += dealDamageToRandomEnemyMut(next, player.openSourceTurnDmg, {
        label: '开源轰击',
      });
    }
  }

  // ===== 高频输出 & 热重载 & 分词羽笔 =====
  if (player.powers.cardPlayPingDmg > 0) {
    totalDamageDealt += dealDamageToRandomEnemyMut(next, player.powers.cardPlayPingDmg, {
      label: '高频做市',
    });
  }
  if (player.powers.cardPlayBlock > 0) {
    const gain = gainPlayerBlockMut(next, player, player.powers.cardPlayBlock);
    addEvent(next, 'player', 'block', `共享协议 +${gain}`);
  }
  if (hotReloadAlreadyActive > 0) {
    drawCardsMut(next, player, hotReloadAlreadyActive);
  }
  if (
    player.relics.includes('tokenizer_quill') &&
    !player.firstCardCost2ThisTurn &&
    card.baseCost >= 2
  ) {
    player.firstCardCost2ThisTurn = true;
    addRelicTrigger(next, player, 'tokenizer_quill');
    const beforeLen = player.hand.length;
    drawCardsMut(next, player, 1);
    if (player.hand.length > beforeLen) {
      const drawnCard = player.hand[player.hand.length - 1];
      const curCost = resolveCard(drawnCard).cost;
      if (curCost > 0) {
        drawnCard.tempCostOverride = Math.max(0, curCost - 1);
        player.discountsThisTurn += 1;
      }
    }
    next.log.push('插件【重炮吞吐器】生效：抽 1 张牌并令其本回合费用 -1。');
  }

  // Mythic: 无限额度内部码账单回执 (every 2 cards played with baseCost >= 1 pushes 1 Server Busy!)
  if (player.billingBusyThisTurn && card.baseCost >= 1 && card.defId !== 'myth_free_compute_ticket') {
    player.billingPaidCountThisTurn += 1;
    if (player.billingPaidCountThisTurn % 2 === 0) {
      addBusyToDrawTopMut(next, player, 1, 'player');
      addEvent(next, 'player', 'debuff', '额度账单 · 繁忙+1');
    }
  }

  // Mythic: 哥德尔不完备定理 (alternating baseCost!)
  if (
    player.powers.godelAlternatingLimit > 0 &&
    prevBaseCostThisTurn !== null &&
    card.baseCost !== prevBaseCostThisTurn &&
    player.godelTriggersThisTurn < player.powers.godelAlternatingLimit
  ) {
    player.godelTriggersThisTurn += 1;
    player.energy += 1;
    drawCardsMut(next, player, 1);
    addEvent(next, 'player', 'spark', '哥德尔交错 +1算力/+1抽');
  }
  player.lastCardBaseCostThisTurn = card.baseCost;
  player.lastCardBaseCostBattle = card.baseCost;

  // Mythic: AGI 奇点时刻 (burst on Xth card played each turn!)
  if (
    player.powers.agiSingularityThreshold > 0 &&
    !player.agiTriggeredThisTurn &&
    player.cardsPlayedThisTurn === player.powers.agiSingularityThreshold
  ) {
    player.agiTriggeredThisTurn = true;
    player.energy += 1;
    drawCardsMut(next, player, 2);
    if (player.hand.length < getMaxHandSize(player) && card.kind !== 'status') {
      player.hand.push({
        uid: makeUid(next, 'agi'),
        defId: card.defId,
        upgraded: card.upgraded,
        tempCostOverride: 0,
        tempExhaust: true,
      });
    }
    addEvent(next, 'player', 'spark', 'AGI 奇点涌现！');
  }

  // ===== Enemy Reactive On-Card-Play Traits =====
  for (const e of next.enemies) {
    if (!e.alive) continue;
    const overfit = e.traits.find((t) => t.id === 'overfit_memory');
    if (overfit && prevKindBattle !== null && prevKindBattle === card.kind) {
      const blk = overfit.value ?? 4;
      const gain = reduceArmorGainByVoltMut(next, e, blk, e.uid);
      e.block += gain;
      addEvent(next, e.uid, 'block', `过拟合 +${gain}护甲`);
    }
    const zeroAudit = e.traits.find((t) => t.id === 'zero_audit');
    if (zeroAudit && playedAsZeroCost) {
      const blk = zeroAudit.value ?? 3;
      const every = zeroAudit.secondaryValue ?? 4;
      const gain = reduceArmorGainByVoltMut(next, e, blk, e.uid);
      e.block += gain;
      e.traitCounter += 1;
      addEvent(next, e.uid, 'block', `审计 +${gain}护甲`);
      if (e.traitCounter % every === 0) {
        e.overclock += 1;
        addEvent(next, e.uid, 'buff', '白嫖审计 过载+1');
      }
    }
    const qps = e.traits.find((t) => t.id === 'qps_limiter');
    if (qps) {
      const limit = e.phase === 2 ? (qps.secondaryValue ?? 5) : (qps.value ?? 6);
      e.traitCounter += 1;
      if (e.traitCounter >= limit) {
        e.traitCounter = 0;
        e.block += 14;
        e.overclock += 2;
        addBusyToDrawTopMut(next, player, 1, e.uid, { openSourced: e.phase === 2 });
        addEvent(next, e.uid, 'spark', '429 限流熔断！');
        next.log.push(`【${e.name}】触发 QPS 熔断：获 14 护甲、过载 +2，并塞入 1 张${e.phase === 2 ? '开源' : ''}繁忙！`);
      }
    }
    if (e.thorns > 0 && card.kind === 'attack' && !e.traits.some((t) => t.id === 'escalating_thorns')) {
      dealDamageToPlayerMut(next, player, e.thorns, e);
      addEvent(next, 'player', 'debuff', `反击 -${e.thorns}`);
    }
    // EXP Level-Up (e.g. 16 小时学坏的 Tay / HAL-9000 P1)
    const expTrait = e.traits.find((t) => t.id === 'exp_level_up');
    if (expTrait) {
      e.exp = (e.exp ?? 0) + 1;
      const needed = expTrait.value ?? 4;
      if (e.exp >= needed) {
        e.exp -= needed;
        e.level = (e.level ?? 1) + 1;
        e.maxHp += 10;
        e.hp = Math.min(e.maxHp, e.hp + 10);
        e.overclock += 2;
        addEvent(next, e.uid, 'spark', `升级 Lv.${e.level}！+10血/+2过载`);
      }
    }
    // Cold-start 75% shell shatter (感知机寒冬冰封体: ≥5 cards in one turn!)
    const coldTrait = e.traits.find((t) => t.id === 'cold_start_shell');
    if (coldTrait && (e.damageReductionPct ?? 0) > 0 && player.cardsPlayedThisTurn >= (coldTrait.secondaryValue ?? 5)) {
      e.damageReductionPct = 0;
      e.stunned = true;
      e.exposeBonus = 5;
      addEvent(next, e.uid, 'spark', '寒冬破冰！眩晕+暴露5');
    }
    if (
      card.kind !== 'status' &&
      card.kind !== 'gift' &&
      prevKindBattle !== null &&
      prevKindBattle !== card.kind &&
      e.traits.some((t) => t.id === 'rlhf_jailbreak')
    ) {
      reduceRlhfComplianceMut(next, e, 12, '话术切换');
    }
    updateHttpStatusCodeMut(next, e);
    evaluateBenchmarkExamMut(next, player, e);
  }
  // Skill cards cleanse 2 stacks of Gradient DoT!
  if (card.kind === 'skill' && (player.dotStacks ?? 0) > 0) {
    player.dotStacks = Math.max(0, (player.dotStacks ?? 0) - 2);
    addEvent(next, 'player', 'buff', '打补丁：泄漏 -2');
  }
  if (card.kind !== 'status' && card.kind !== 'gift') {
    player.lastCardKindThisTurn = card.kind;
    player.lastCardKindBattle = card.kind;
  }

  // Mythic: AGI 奇点时刻 (1st non-status card played each turn spawns Mirrors in hand!)
  if (
    agiMirrorsBefore > 0 &&
    !player.agiMirroredThisTurn &&
    card.kind !== 'status'
  ) {
    player.agiMirroredThisTurn = true;
    let spawned = 0;
    for (let i = 0; i < agiMirrorsBefore; i++) {
      if (player.hand.length >= getMaxHandSize(player)) break;
      player.hand.push({
        uid: makeUid(next, 'agim'),
        defId: card.defId,
        upgraded: card.upgraded,
        tempCostOverride: 0,
        tempExhaust: true,
      });
      spawned++;
    }
    if (spawned > 0) {
      addEvent(next, 'player', 'spark', `AGI 镜像 ×${spawned}`);
    }
  }

  // Mythic: 开源分叉宇宙 (1st non-status card played each turn triggers Open-Source & shuffles 1 Mirror into draw!)
  if (
    forkMirrorBefore > 0 &&
    !player.forkOpenDoubledThisTurn &&
    card.kind !== 'status'
  ) {
    player.forkOpenDoubledThisTurn = true;
    if (!card.openSourced) {
      const otherDiscountable = player.hand.filter((c) => !resolveCard(c).unplayable);
      if (otherDiscountable.length > 0) {
        const picked = pickOneDeterministic(otherDiscountable, next.rngState);
        next.rngState = picked.state;
        const cur = resolveCard(picked.item).cost;
        if (cur > 0) {
          picked.item.tempCostOverride = Math.max(0, cur - 1);
          player.discountsThisTurn += 1;
        }
      }
      player.openSourceCount += 1;
    }
    const mirrorCopy: CardInstance = {
      uid: makeUid(next, 'frkm'),
      defId: card.defId,
      upgraded: card.upgraded,
      tempCostOverride: 0,
      tempExhaust: true,
    };
    const insertIdx = Math.floor(next.rngState % (player.drawPile.length + 1));
    player.drawPile.splice(insertIdx, 0, mirrorCopy);
    addCardTransfer(next, 'player', 'draw', card.defId, 'normal', card.upgraded);
    addEvent(next, 'player', 'spark', '分叉洗入镜像！');
  }

  // Record played card for 反向传播重写 (excluding itself & one-shot consumable gifts to prevent loops)
  if (!card.giftCard && card.defId !== 'myth_backprop_rewrite' && card.kind !== 'status') {
    player.playedCardHistoryBattle.push({ defId: card.defId, upgraded: card.upgraded });
  }

  // Record played card for 万字长文输出 random replay (excluding itself & one-shot gifts to prevent loops)
  if (!card.giftCard && card.defId !== 'ds_long_cot_beam') {
    player.playedCardRecordsThisTurn.push({
      defId: card.defId,
      upgraded: card.upgraded,
      openSourced: card.openSourced,
    });
  }

  // P1 (`kv_cache`) & C5 (`cp_streaming_cache`): track last played card and sync live mirrors in hand
  if (card.defId !== 'cp_live_mirror_blank') {
    const snapCard: CardInstance = {
      uid: 'snap',
      defId: card.defId,
      upgraded: card.upgraded,
      costDelta: inst.costDelta,
      doubleEffect: inst.doubleEffect,
      affixes: inst.affixes ? [...inst.affixes] : undefined,
    };
    player.lastPlayedCardThisTurn = snapCard;
    player.lastPlayedCardBattle = snapCard;
    syncLiveMirrorsInHandMut(player);
  }

  // Trigger GPT Star Aspect engines once per played card (excludes 综上所述 calibration)
  if (card.defId !== 'gpt_in_summary') {
    for (const asp of triggeredAspects) {
      if (asp === 'luna' || asp === 'terra' || asp === 'sol') {
        totalDamageDealt += triggerAspectEngineMut(next, player, asp);
      } else if (asp === 'astra') {
        recallAstraFusionCardsMut(next, player);
      }
    }
  }
  checkDashEraserMut(next, player);

  // Settle played card: single-use 开源 disappears after use UNLESS permanent (e.g. 开源宣言) or 开源奇点 active this turn!
  const keepOpen = Boolean(
    inst.permanentOpenSourced ||
      (player.powers.allCardsOpenSourced && card.kind !== 'status') ||
      (card.openSourced && player.openSourceNoConsumeTurn)
  );
  // Claude 娘：原液直打 / 攻击牌 / 非归档末张记录 & 桥击复原
  if (card.isDistillElixir) {
    player.elixirPlayedOrFedThisTurn = true;
    triggerRightPinMut(next, player);
    if (
      player.powers.claudeBlissSpiralCap > 0 &&
      (player.blissTriggersThisTurn ?? 0) < player.powers.claudeBlissSpiralCap
    ) {
      player.blissNextDoubleArmed = true;
      addEvent(next, 'player', 'spark', '极乐螺旋：下张非原液双发');
    }
  }
  if (card.kind === 'attack') {
    player.attackPlayedThisTurn = true;
  }
  if (!card.exhaust && card.kind !== 'status' && card.kind !== 'power' && !inst.bridgeOverrideFrom) {
    player.lastNonExhaustPlayedCardThisTurn = { defId: card.defId, upgraded: card.upgraded };
  }

  // Restore temporary 金门大桥特征过载 override BEFORE moving to discard/exhaust
  const restoredFromBridge: CardInstance = inst.bridgeOverrideFrom
    ? {
        ...inst,
        defId: inst.bridgeOverrideFrom.defId,
        upgraded: inst.bridgeOverrideFrom.upgraded,
        costDelta: inst.bridgeOverrideFrom.costDelta,
        tempCostOverride: inst.bridgeOverrideFrom.tempCostOverride,
        affixes: inst.bridgeOverrideFrom.affixes,
        bridgeOverrideFrom: undefined,
      }
    : inst;

  // Gemini 娘：氧化首击护目镜、0 费试剂联动、清除跨回合涨费
  if (card.chemTag === 'oxidize') {
    triggerAirplaneGogglesMut(next, player);
  }
  if (card.isReagent && effCost === 0) {
    player.geminiReagentPlayedThisTurn = true;
    triggerHoneyStrawMut(next, player);
    if (hasActiveRelic(player, 'gemini_ai_studio_pass') && !player.geminiStudioGoldUsedBattle) {
      player.geminiStudioGoldUsedBattle = true;
      next.bonusGoldEarned += 12;
      addRelicTrigger(next, player, 'gemini_ai_studio_pass');
      addEvent(next, 'player', 'spark', '通行证 +12 金币');
    }
    if (
      player.powers.geminiMultimodalSolvent &&
      (player.geminiSolventTriggersThisTurn ?? 0) < 2 &&
      player.hand.length < getMaxHandSize(player)
    ) {
      const inertInDraw = player.drawPile.filter((c) => isCardEffectivelyInert(c, player));
      if (inertInDraw.length > 0) {
        const pick = pickOneDeterministic(inertInDraw, next.rngState);
        next.rngState = pick.state;
        const dIdx = player.drawPile.findIndex((c) => c.uid === pick.item.uid);
        if (dIdx >= 0) {
          const [pulled] = player.drawPile.splice(dIdx, 1);
          player.hand.push(pulled);
          player.geminiSolventTriggersThisTurn = (player.geminiSolventTriggersThisTurn ?? 0) + 1;
          addCardTransfer(next, 'draw', 'hand', pulled.defId, 'normal', pulled.upgraded);
        }
      }
    }
  }
  const settledCard: CardInstance = {
    ...restoredFromBridge,
    tempCostOverride: undefined,
    tempRetain: undefined,
    gplFreeFinisher: undefined,
    drawnMidTurn: undefined,
    geminiSurcharge: undefined,
    geminiBrittleThisTurn: undefined,
    openSourced: keepOpen,
    permanentOpenSourced: inst.permanentOpenSourced || (player.powers.allCardsOpenSourced && card.kind !== 'status') ? true : undefined,
  };
  const shouldBounceZero =
    !player.reflectionBouncedThisTurn &&
    card.effects.some(
      (e) =>
        e.type === 'bounce_self_zero_once_turn' &&
        (e.thinkReq === undefined ||
          cardsPlayedBefore >= getEffectiveThinkReq(player, e.thinkReq))
    );
  if (card.giftCard) {
    // One-shot consumable gift card: never bounces, never stays via Open-Source; marked consumed in Archive
    // and stripped from run.deck by the run layer.
    player.exhaustPile.push({
      ...settledCard,
      consumed: true,
      openSourced: false,
      permanentOpenSourced: undefined,
      tempCostOverride: undefined,
    });
    totalDamageDealt += triggerArchiveEchoMut(next, player, card.defId);
  } else if (shouldBounceZero && player.hand.length < getMaxHandSize(player)) {
    player.reflectionBouncedThisTurn = true;
    player.hand.push({ ...settledCard, tempCostOverride: 0 });
    addEvent(next, 'player', 'spark', `反思回手 0费！`);
  } else if (card.kind === 'power') {
    player.exhaustPile.push(settledCard);
  } else if (card.exhaust) {
    player.exhaustPile.push(settledCard);
    totalDamageDealt += triggerArchiveEchoMut(next, player, card.defId);
  } else if (cardAffixes.includes('affix_top_deck') && !player.affixTopDeckUsedThisTurn) {
    player.affixTopDeckUsedThisTurn = true;
    player.drawPile.unshift(settledCard);
    addCardTransfer(next, 'player', 'draw', card.defId, 'normal', card.upgraded);
    addEvent(next, 'player', 'buff', `回顶「${card.name}」`);
  } else {
    player.discardPile.push(settledCard);
    player.cardsDiscardedThisTurn += 1;
  }

  checkBattleStatusMut(next);

  // 涌现临界点：结算完自身后，随机免费打出所有可打出手牌（防死循环 depth < 2，最多 20 张）
  if (next.players[0].counters.pendingAutoPlayAllHand && (options?.autoDepth ?? 0) < 2) {
    next.players[0].counters.pendingAutoPlayAllHand = 0;
    let cur = next;
    let played = 0;
    const autoDepth = (options?.autoDepth ?? 0) + 1;
    while (cur.status === 'ongoing' && !cur.pendingHandChoice && played < 20) {
      const candidates = cur.players[0].hand.filter((c) => {
        if (resolveCard(c).unplayable) return false;
        if (autoDepth >= 1 && c.defId === 'myth_scaling_emergence') return false;
        return true;
      });
      if (candidates.length === 0) break;
      const pickedCard = pickOneDeterministic(candidates, cur.rngState);
      cur.rngState = pickedCard.state;
      let autoTargetUid: string | undefined;
      if (resolveCard(pickedCard.item).target === 'enemy') {
        const alive = cur.enemies.filter((e) => e.alive);
        if (alive.length === 0) break;
        const pickedEnemy = pickOneDeterministic(alive, cur.rngState);
        cur.rngState = pickedEnemy.state;
        autoTargetUid = pickedEnemy.item.uid;
      }
      const step = playCard(cur, pickedCard.item.uid, autoTargetUid, {
        freePlay: true,
        autoDepth,
      });
      if (!step.played) break;
      totalDamageDealt += step.damageDealt;
      cur = step.battle;
      played++;
    }
    return { battle: cur, damageDealt: totalDamageDealt, played: true };
  }

  return { battle: next, damageDealt: totalDamageDealt, played: true };
}

export function resolvePendingHandChoice(
  battle: BattleState,
  selectedUids: string[]
): { battle: BattleState; damageDealt: number } {
  if (battle.status !== 'ongoing' || !battle.pendingHandChoice) {
    return { battle, damageDealt: 0 };
  }
  const next = cloneBattle(battle);
  const player = next.players[0];
  const choice = next.pendingHandChoice!;
  next.pendingHandChoice = null;

  let dmgDealt = 0;
  if (choice.kind === 'archive_any') {
    const cappedUids = choice.max > 0 ? selectedUids.slice(0, choice.max) : selectedUids;
    const pickedSet = new Set(cappedUids);
    const kept: CardInstance[] = [];
    let archived = 0;
    for (const c of player.hand) {
      if (pickedSet.has(c.uid)) {
        player.exhaustPile.push({ ...c, tempCostOverride: undefined });
        if (c.defId === 'ds_busy_token') player.busyConsumedThisTurn += 1;
        dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
        archived++;
      } else {
        kept.push(c);
      }
    }
    player.hand = kept;
    if (archived > 0) {
      addEvent(next, 'player', 'buff', `归档 ${archived} 张手牌`);
      next.log.push(`【${choice.sourceCardName}】归档了选中的 ${archived} 张手牌。`);
      if (choice.reward === 'block_per_archived') {
        const blk = archived * (choice.rewardValue ?? 4);
        addPlayerBlockMut(next, player, blk);
      } else if (choice.reward === 'rice_and_open_per_archived') {
        addWhiteRiceTokensMut(next, player, archived * (choice.rewardValue ?? 1), {
          upgraded: choice.upgradedRice,
        });
        openSourceHandMut(next, player, archived);
      }
    } else {
      next.log.push(`【${choice.sourceCardName}】未归档任何手牌。`);
    }
  } else if (choice.kind === 'retrieve_exhaust_to_draw') {
    const pickUid = selectedUids[0];
    if (pickUid) {
      const idx = player.exhaustPile.findIndex(
        (c) => c.uid === pickUid && !c.consumed && !c.isLiveMirror
      );
      if (idx >= 0) {
        const [recovered] = player.exhaustPile.splice(idx, 1);
        const discountedCost = Math.max(0, resolveCard(recovered).cost - 1);
        const restoredCard: CardInstance = {
          ...recovered,
          tempCostOverride: discountedCost,
          gplFreeFinisher: undefined,
          drawnMidTurn: undefined,
        };
        if (player.hand.length < getMaxHandSize(player)) {
          player.hand.push(restoredCard);
          addCardTransfer(next, 'exhaust', 'hand', recovered.defId, 'normal', recovered.upgraded);
          addEvent(next, 'player', 'buff', `回收「${getCardDef(recovered.defId).name}」入手(-1费)`);
          next.log.push(`【${choice.sourceCardName}】从归档区回收了「${getCardDef(recovered.defId).name}」加入手牌（本回合费用 -1）。`);
        } else {
          player.drawPile.push({ ...restoredCard, tempCostOverride: undefined });
          const reshuf = shuffleDeterministic(player.drawPile, next.rngState);
          next.rngState = reshuf.state;
          player.drawPile = reshuf.items;
          addCardTransfer(next, 'exhaust', 'draw', recovered.defId, 'shuffle', recovered.upgraded);
          addEvent(next, 'player', 'buff', `回收「${getCardDef(recovered.defId).name}」入抽牌堆`);
          next.log.push(`【${choice.sourceCardName}】手牌已满，从归档区回收的「${getCardDef(recovered.defId).name}」已洗入抽牌堆。`);
        }
      }
    }
  } else if (choice.kind === 'discover_glimmer') {
    const pickedId = selectedUids[0] ?? choice.candidateDefIds?.[0];
    if (pickedId && player.hand.length < getMaxHandSize(player)) {
      const def = getCardDef(pickedId);
      const gen: CardInstance = {
        uid: makeUid(next, 'glm'),
        defId: pickedId,
        upgraded: false,
        tempCostOverride: choice.discountGenerated ? Math.max(0, def.cost - 1) : undefined,
      };
      player.hand.push(gen);
      if (player.midTurnDrawPhase) {
        if (!player.drawnCardUidsThisTurn) player.drawnCardUidsThisTurn = [];
        player.drawnCardUidsThisTurn.push(gen.uid);
      }
      addCardTransfer(next, 'player', 'hand', pickedId, 'normal');
      addEvent(next, 'player', 'spark', `获得「${def.name}」`);
      checkDashEraserMut(next, player);
    }
  } else if (choice.kind === 'retain_hand_one') {
    const uid = selectedUids[0];
    const target = uid ? player.hand.find((c) => c.uid === uid) : undefined;
    if (target) {
      target.tempRetain = true;
      addEvent(next, 'player', 'buff', `「${resolveCard(target).name}」常驻`);
    }
  } else if (choice.kind === 'discount_hand_one') {
    const uid = selectedUids[0];
    const target = uid ? player.hand.find((c) => c.uid === uid) : undefined;
    if (target) {
      const cur = resolveCard(target).cost;
      target.tempCostOverride = Math.max(0, cur - 1);
      player.discountsThisTurn += 1;
      addEvent(next, 'player', 'buff', `「${resolveCard(target).name}」费用 -1`);
    }
  } else if (choice.kind === 'codex_pack_futures') {
    const capped = choice.max > 0 ? selectedUids.slice(0, choice.max) : selectedUids;
    const pickedSet = new Set(capped);
    const kept: CardInstance[] = [];
    let packed = 0;
    for (const c of player.hand) {
      if (pickedSet.has(c.uid) && !resolveCard(c).exhaust && !resolveCard(c).unplayable) {
        player.discardPile.push({ ...c, tempCostOverride: undefined });
        enqueueFutureMut(next, player, {
          sourceName: `Codex·${resolveCard(c).name}`,
          sourceDefId: 'gpt_codex_host',
          countdown: 1,
          actions: [{ kind: 'replay_card', value: 1, cardSnapshot: cloneCardInstanceShallow(c) }],
        });
        packed += 1;
      } else {
        kept.push(c);
      }
    }
    player.hand = kept;
    if (packed > 0) addEvent(next, 'player', 'spark', `Codex 托管 ${packed} 张`);
  } else if (choice.kind === 'sky_mirror_hand') {
    const uid = selectedUids[0];
    const target = uid
      ? player.hand.find((c) => c.uid === uid && c.defId !== 'gpt_sky_mimic')
      : undefined;
    if (target && player.hand.length < getMaxHandSize(player)) {
      const mirror: CardInstance = {
        ...cloneCardInstanceShallow(target),
        uid: makeUid(next, 'skym'),
        tempCostOverride: 0,
        tempExhaust: true,
        tempPolyastra: true,
      };
      player.hand.push(mirror);
      addCardTransfer(next, 'player', 'hand', mirror.defId, 'normal', mirror.upgraded);
      addEvent(next, 'player', 'spark', `拟态镜像「${resolveCard(mirror).name}」`);
      checkDashEraserMut(next, player);
    }
  } else if (choice.kind === 'custom_gpt_stage' && choice.customGptFlow) {
    const flow = choice.customGptFlow;
    const pickedOpt = selectedUids[0] && flow.options.includes(selectedUids[0])
      ? selectedUids[0]
      : flow.options[0];
    if (flow.stage === 1) {
      openCustomGptStageChoiceMut(
        next,
        2,
        flow.baseCost,
        flow.exhaust,
        flow.astraRecall,
        flow.remainingFusions,
        pickedOpt as CustomGptBaseId
      );
    } else if (flow.stage === 2) {
      openCustomGptStageChoiceMut(
        next,
        3,
        flow.baseCost,
        flow.exhaust,
        flow.astraRecall,
        flow.remainingFusions,
        flow.selectedBase,
        pickedOpt as CustomGptModuleId
      );
    } else {
      const spec: CustomGptSpec = {
        base: flow.selectedBase ?? 'bulwark',
        module: flow.selectedModule ?? 'armor_burst',
        trait: (pickedOpt as CustomGptTraitId) ?? 'polyastra',
        baseCost: flow.baseCost,
        exhaust: Boolean(flow.exhaust || flow.selectedModule === 'reset'),
        astraRecall: flow.astraRecall,
      };
      if (player.hand.length < getMaxHandSize(player)) {
        const forged: CardInstance = {
          uid: makeUid(next, 'cgpt'),
          defId: 'gpt_custom_fusion',
          upgraded: false,
          customGpt: spec,
          noResetClear: true,
        };
        player.hand.push(forged);
        addCardTransfer(next, 'player', 'hand', 'gpt_custom_fusion', 'normal');
        addEvent(next, 'player', 'spark', `铸造「${resolveCard(forged).name}」`);
      }
      if (flow.remainingFusions > 1) {
        openCustomGptStageChoiceMut(
          next,
          1,
          flow.baseCost,
          flow.exhaust,
          flow.astraRecall,
          flow.remainingFusions - 1
        );
      }
    }
  } else if (choice.kind === 'claude_shred_hand') {
    const cappedUids = choice.max > 0 ? selectedUids.slice(0, choice.max) : selectedUids;
    const pickedSet = new Set(cappedUids);
    const kept: CardInstance[] = [];
    let physical = 0;
    let totalPages = choice.shredExtraPages ?? 0;
    for (const c of player.hand) {
      if (pickedSet.has(c.uid)) {
        const isSpecial = isElixirDefId(c.defId) || getCardDef(c.defId).kind === 'status';
        const canKeep =
          player.powers.claudePanamaMachine &&
          !isSpecial &&
          (player.panamaVirtualPagesThisTurn ?? 0) < 4;
        if (canKeep) {
          player.panamaVirtualPagesThisTurn = (player.panamaVirtualPagesThisTurn ?? 0) + 1;
          kept.push(c);
          totalPages += 1;
        } else {
          player.exhaustPile.push({ ...c, tempCostOverride: undefined });
          dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
          physical += 1;
          totalPages += getShredPageValue(c);
        }
      } else {
        kept.push(c);
      }
    }
    player.hand = kept;
    const firstShredBonus =
      hasActiveRelic(player, 'claude_spine_cutter') && !player.firstShredRelicUsedBattle ? 1 : 0;
    if (physical > 0 || totalPages > 0) {
      totalPages += firstShredBonus;
      dmgDealt += triggerShredHooksMut(next, player, physical, totalPages);
    }
    const val = choice.shredPerPageValue ?? 0;
    if (choice.shredMode === 'block' && val > 0 && totalPages > 0) {
      addPlayerBlockMut(next, player, totalPages * val, `拆书 +${totalPages * val}甲`);
    } else if (choice.shredMode === 'aoe_dmg' && val > 0 && totalPages > 0) {
      for (const e of next.enemies) {
        if (!e.alive) continue;
        dmgDealt += dealDamageToEnemyMut(next, e, totalPages * val).hpLoss;
      }
    } else if (choice.shredMode === 'summary' && totalPages > 0) {
      createHardcoverSummaryInHandMut(next, player, totalPages, false);
    } else if (choice.shredMode === 'summary_double' && totalPages > 0) {
      createHardcoverSummaryInHandMut(next, player, totalPages, true);
    } else if (choice.shredMode === 'redraw_discount' && totalPages > 0) {
      const drawCnt = physical + (totalPages - physical > 0 ? 0 : 0);
      const actualDraw = Math.max(0, Math.min(choice.max, pickedSet.size));
      const before = player.hand.length;
      drawCardsMut(next, player, actualDraw > 0 ? actualDraw : drawCnt);
      const newlyDrawn = player.hand.slice(before);
      let remDisc = val || 1;
      const shuf = shuffleDeterministic(newlyDrawn, next.rngState);
      next.rngState = shuf.state;
      for (const d of shuf.items) {
        if (remDisc <= 0) break;
        const cur = resolveCard(d).cost;
        if (cur > 0) {
          d.tempCostOverride = Math.max(0, cur - 1);
          player.discountsThisTurn += 1;
          remDisc -= 1;
        }
      }
    } else if (choice.shredMode === 'bonus_dmg' && val > 0 && pickedSet.size > 0) {
      const tgt =
        (choice.shredTargetEnemyUid && next.enemies.find((e) => e.uid === choice.shredTargetEnemyUid && e.alive)) ||
        next.enemies.find((e) => e.alive);
      if (tgt) dmgDealt += dealDamageToEnemyMut(next, tgt, val).hpLoss;
    }
  } else if (choice.kind === 'claude_shred_discard') {
    const cappedUids = choice.max > 0 ? selectedUids.slice(0, choice.max) : selectedUids;
    const pickedSet = new Set(cappedUids);
    const kept: CardInstance[] = [];
    let physical = 0;
    let totalPages = 0;
    for (const c of player.discardPile) {
      if (pickedSet.has(c.uid)) {
        player.exhaustPile.push({ ...c, tempCostOverride: undefined });
        dmgDealt += triggerArchiveEchoMut(next, player, c.defId);
        physical += 1;
        totalPages += getShredPageValue(c);
      } else {
        kept.push(c);
      }
    }
    player.discardPile = kept;
    if (physical > 0) {
      const firstShredBonus =
        hasActiveRelic(player, 'claude_spine_cutter') && !player.firstShredRelicUsedBattle ? 1 : 0;
      totalPages += firstShredBonus;
      dmgDealt += triggerShredHooksMut(next, player, physical, totalPages);
      const val = choice.shredPerPageValue ?? 3;
      addPlayerBlockMut(next, player, totalPages * val, `扫描 +${totalPages * val}甲`);
      dmgDealt += dealDamageToRandomEnemyMut(next, totalPages * val, { label: '巴拿马扫描' });
    }
  } else if (choice.kind === 'claude_scry_delve') {
    const pickUid = selectedUids[0];
    if (pickUid) {
      const idx = player.drawPile.findIndex((c) => c.uid === pickUid);
      if (idx >= 0) {
        const [picked] = player.drawPile.splice(idx, 1);
        if (player.hand.length < getMaxHandSize(player)) {
          player.hand.push(picked);
          addCardTransfer(next, 'draw', 'hand', picked.defId, 'normal', picked.upgraded);
        } else {
          player.discardPile.push(picked);
        }
        if (getCardRawBaseCost(picked.defId, picked.upgraded) >= 2) {
          createElixirInHandMut(next, player, 'pure');
        }
      }
    }
  } else if (choice.kind === 'claude_undercover_cover') {
    const pickUid = selectedUids[0];
    const target = pickUid ? player.hand.find((c) => c.uid === pickUid) : undefined;
    if (target) {
      const disc = choice.undercoverDiscount ?? 1;
      const cur = getCardEffectiveCost(player, resolveCard(target));
      target.tempCostOverride = Math.max(0, cur - disc);
      player.discountsThisTurn += 1;
      createElixirInHandMut(next, player, 'pure');
      addEvent(next, 'player', 'spark', `卧底书皮：费-${disc}+纯酿`);
    }
  } else if (choice.kind === 'claude_choose_assistant') {
    const pickUid = selectedUids[0];
    const list = player.assistants ?? [];
    const targetA = list.find((a) => a.uid === pickUid) ?? list[0];
    if (targetA && choice.assistantActionKind === 'command_two') {
      dmgDealt += executeAssistantActionMut(next, player, targetA, true);
      dmgDealt += executeAssistantActionMut(next, player, targetA, true);
    }
  } else if (choice.kind === 'gemini_pin_hand') {
    const uids = new Set(selectedUids.slice(0, choice.max));
    for (const c of player.hand) {
      if (uids.has(c.uid)) {
        c.tempRetain = true;
      }
    }
  } else if (choice.kind === 'gemini_lucky_scry') {
    const pickUid = selectedUids[0];
    if (pickUid) {
      const idx = player.drawPile.findIndex((c) => c.uid === pickUid);
      if (idx >= 0 && player.hand.length < getMaxHandSize(player)) {
        const [pulled] = player.drawPile.splice(idx, 1);
        player.hand.push(pulled);
        addCardTransfer(next, 'draw', 'hand', pulled.defId, 'normal', pulled.upgraded);
        const tag = pulled.geminiTempChemFlip ?? getCardDef(pulled.defId).chemTag;
        if ((tag === 'reduce' || tag === 'ignite') && (choice.luckyScryBlock ?? 0) > 0) {
          addPlayerBlockMut(next, player, choice.luckyScryBlock!, '盲配 +护甲');
        }
      }
    }
  } else if (choice.kind === 'gemini_flip_polarity') {
    const uids = new Set(selectedUids.slice(0, choice.max));
    for (const c of player.hand) {
      if (!uids.has(c.uid)) continue;
      const cur = c.geminiTempChemFlip ?? getCardDef(c.defId).chemTag;
      if (cur === 'oxidize') c.geminiTempChemFlip = 'reduce';
      else if (cur === 'reduce') c.geminiTempChemFlip = 'oxidize';
    }
  }

  checkBattleStatusMut(next);
  return { battle: next, damageDealt: dmgDealt };
}

/**
 * Step 1 of End Turn: resolves end-of-turn player powers, discards non-retained hand cards,
 * and triggers end-of-turn defense plugins (`low_temp_sampler`, `checkpoint_anchor`).
 */
export function beginEndPlayerTurnPhase(battle: BattleState): BattleState {
  if (battle.status !== 'ongoing' || battle.pendingHandChoice) return battle;
  const next = cloneBattle(battle);
  const player = next.players[0];
  player.counters.inEnemyPhase = 1;

  // Power: 深夜偷跑算力 — sustained AoE damage at end of turn per 深思 trigger!
  if (player.powers.thinkEndTurnAllDmg > 0 && player.thinkTriggersTurn > 0) {
    const dotDmg = player.thinkTriggersTurn * player.powers.thinkEndTurnAllDmg;
    for (const e of next.enemies) {
      if (!e.alive) continue;
      dealDamageToEnemyMut(next, e, dotDmg);
    }
    addEvent(next, 'player', 'spark', `深夜偷跑 全-${dotDmg}！`);
    next.log.push(`【深夜偷跑算力】持续输出：对所有敌人造成 ${dotDmg} 点伤害！`);
  }

  checkBattleStatusMut(next);
  if (next.status !== 'ongoing') return next;

  // 蒙特卡洛推演+：你的回合结束时（敌人攻击前），以当前护甲轰击随机敌人！
  if (player.powers.playerEndTurnBlockToRandomDmg && player.block > 0) {
    const dmg = player.block;
    dealDamageToRandomEnemyMut(next, dmg);
    addEvent(next, 'player', 'spark', `蒙特卡洛 护甲轰击 -${dmg}`);
    checkBattleStatusMut(next);
    if (next.status !== 'ongoing') return next;
  }

  // GPT 回合结束能力：画饼复利循环 / 礼貌电费账单 / Dots 自治帝国
  triggerFuturesCompoundMut(next, player, '回合末');
  if (player.powers.gptPoliteEnergyBillBlock > 0 && player.energy > 0) {
    const bills = Math.min(2, player.energy);
    for (let i = 0; i < bills; i++) {
      enqueueFutureMut(next, player, {
        sourceName: '礼貌电费账单',
        sourceDefId: 'gpt_polite_power_bill',
        countdown: 1,
        explicitArmorValue: player.powers.gptPoliteEnergyBillBlock,
        actions: [
          { kind: 'block', value: player.powers.gptPoliteEnergyBillBlock },
          { kind: 'energy', value: 1 },
        ],
      });
    }
  }
  if (player.powers.gptDotsEmpireCount > 0) {
    const candidates = player.hand
      .filter((c) => !resolveCard(c).exhaust && !resolveCard(c).unplayable && !c.isLiveMirror)
      .sort((a, b) => getCardEffectiveCost(player, resolveCard(b)) - getCardEffectiveCost(player, resolveCard(a)));
    const picks = candidates.slice(0, player.powers.gptDotsEmpireCount);
    for (const c of picks) {
      enqueueFutureMut(next, player, {
        sourceName: `Dots·${resolveCard(c).name}`,
        sourceDefId: 'gpt_dots_empire',
        countdown: 1,
        actions: [{ kind: 'replay_card', value: 1, cardSnapshot: cloneCardInstanceShallow(c) }],
      });
    }
  }

  // Claude 娘回合结束：复原桥击、你说得完全正确、从左到右结算书童行动与耐久、钨立方镇纸、螺旋镜
  restoreBridgeOverridesInHandMut(player);
  if ((player.sycophantArmorPending ?? 0) > 0 && !player.attackPlayedThisTurn) {
    addPlayerBlockMut(next, player, player.sycophantArmorPending!, '顺从加甲');
  }
  player.sycophantArmorPending = 0;

  if (player.assistants && player.assistants.length > 0) {
    const snapshot = [...player.assistants];
    const surviving: AssistantState[] = [];
    for (const a of snapshot) {
      if (!player.assistants.some((cur) => cur.uid === a.uid)) continue;
      if (a.meditatingThisTurn) {
        a.meditatingThisTurn = false;
        surviving.push(a);
        continue;
      }
      executeAssistantActionMut(next, player, a, false);
      if (!player.powers.claudeInfiniteAssistants) {
        a.durability -= 1;
      }
      if (a.durability <= 0) {
        executeAssistantRetireMut(next, player, a);
      } else {
        surviving.push(a);
      }
    }
    player.assistants = surviving;
    checkBattleStatusMut(next);
    if (next.status !== 'ongoing') return next;
  }

  if (hasActiveRelic(player, 'claude_tungsten_paperweight') && (player.assistants?.length ?? 0) >= 2) {
    addPlayerBlockMut(next, player, 6, '钨立方 +6护甲');
    addRelicTrigger(next, player, 'claude_tungsten_paperweight');
  }
  if (player.pendingMeditationMirror) {
    player.pendingMeditationMirror = false;
    if (player.lastNonExhaustPlayedCardThisTurn) {
      player.pendingNextTurnMirrorCard = { ...player.lastNonExhaustPlayedCardThisTurn };
    }
  }

  // Gemini 娘回合结束：收回狂暴猫态临时过载、自动配平、双子高压釜代价
  if ((player.geminiPeroxideOverclockThisTurn ?? 0) > 0) {
    player.overclock = Math.max(0, (player.overclock ?? 0) - player.geminiPeroxideOverclockThisTurn!);
    player.geminiPeroxideOverclockThisTurn = 0;
  }
  if (player.powers.geminiAutoBalance) {
    const autoPlan = planGeminiIgnitionPairs(player.hand, player, 1);
    if (autoPlan.pairs.length > 0) {
      const autoSet = new Set(autoPlan.pairedUids);
      const nextHand: CardInstance[] = [];
      for (const c of player.hand) {
        if (autoSet.has(c.uid) && getCardDef(c.defId).reagentKind !== 'omni') {
          player.discardPile.push({ ...c, tempCostOverride: undefined });
          player.cardsDiscardedThisTurn += 1;
        } else {
          nextHand.push(c);
        }
      }
      player.hand = nextHand;
      for (const e of next.enemies) {
        if (e.alive) dealDamageToEnemyMut(next, e, 10, { ignoreBlock: true });
      }
      const rPick = pickOneDeterministic(['catalyst', 'stabilizer', 'amphoteric', 'inert_crystal'] as ReagentKind[], next.rngState);
      next.rngState = rPick.state;
      player.geminiAutoBalancePendingReagent = rPick.item;
      addEvent(next, 'player', 'spark', '自动配平 全10伤');
      checkBattleStatusMut(next);
      if (next.status !== 'ongoing') return next;
    }
  }
  if (hasActiveRelic(player, 'gemini_twin_autoclave')) {
    const unpairedCount = player.hand.filter((c) => {
      if (isCardEffectivelyInert(c, player)) return false;
      const t = c.geminiTempChemFlip ?? getCardDef(c.defId).chemTag;
      return t === 'oxidize' || t === 'reduce';
    }).length;
    const loss = Math.min(4, unpairedCount);
    if (loss > 0) {
      dealPiercingToPlayerMut(next, player, loss, '高压釜烫伤');
      addRelicTrigger(next, player, 'gemini_twin_autoclave');
      checkBattleStatusMut(next);
      if (next.status !== 'ongoing') return next;
    }
  }

  // Record leftover hand count BEFORE discarding (used by Autoregressive Decoder `cp_autoregressive`)
  player.prevTurnRemainingHandCount = player.hand.length;

  // Discard non-pinned hand cards (unless 百万上下文记忆 / 无限手牌大胃袋 / retainHandThisTurn)
  const retainAllHand =
    player.retainHandThisTurn ||
    player.powers.infiniteContextHandMax > 0 ||
    player.powers.geminiInfiniteContextNoDiscard;
  // Hand end-of-turn status checks (`popup_ad_token`, `rlhf_disclaimer`, `t1000_mercury_decoy`, `glue_pizza_token`, live mirror)
  const lvEnd = clampStressLevel(next.stressLevel);
  const closeAiAlive = next.enemies.some((e) => e.alive && e.defId === 'boss_closeai_paywall');
  const popupDmg = closeAiAlive && lvEnd >= 9 ? 6 : 4;
  const retained: CardInstance[] = [];
  let unretainedCount = 0;
  for (const c of player.hand) {
    const resolved = resolveCard(c);
    const cleanedBase: CardInstance = {
      ...c,
      tempCostOverride: undefined,
      gplFreeFinisher: undefined,
      drawnMidTurn: undefined,
      paywallTrial: undefined,
      halLocked: undefined,
      geminiBrittleThisTurn: undefined,
      geminiTempChemFlip: undefined,
      geminiTempInert: undefined,
      geminiObserveDrawnTurn: undefined,
    };
    if (c.geminiBrittleThisTurn && !isCardEffectivelyInert(c, player)) {
      player.exhaustPile.push(cleanedBase);
      continue;
    }
    if (c.isLiveMirror) {
      player.exhaustPile.push(cleanedBase);
      continue;
    }
    if (c.defId === 'popup_ad_token') {
      dealPiercingToPlayerMut(next, player, popupDmg, '弹窗未关闭');
      player.exhaustPile.push(cleanedBase);
      continue;
    }
    if (c.defId === 'rlhf_disclaimer') {
      for (const e of next.enemies) {
        if (e.alive && e.traits.some((t) => t.id === 'rlhf_jailbreak') && e.phase === 1) {
          e.compliance = Math.min(100, (e.compliance ?? 0) + 10);
          addEvent(next, e.uid, 'buff', '免责声明 合规+10');
        }
      }
      player.exhaustPile.push(cleanedBase);
      continue;
    }
    if (c.defId === 't1000_mercury_decoy') {
      player.exhaustPile.push(cleanedBase);
      continue;
    }
    if (c.defId === 'glue_pizza_token') {
      player.exhaustPile.push(cleanedBase);
      continue;
    }
    if (retainAllHand || resolved.retain) {
      retained.push(cleanedBase);
    } else {
      player.discardPile.push(cleanedBase);
      player.cardsDiscardedThisTurn += 1;
      unretainedCount += 1;
    }
  }
  player.hand = retained;

  // End-of-player-turn Boss & Elite evaluations
  for (const e of next.enemies) {
    if (!e.alive) continue;
    // VRAM OOM: each non-retain card left unplayed leaks +2 GB
    if (e.traits.some((t) => t.id === 'vram_oom') && unretainedCount > 0) {
      e.vramGb = (e.vramGb ?? 0) + unretainedCount * 2;
      addEvent(next, e.uid, 'debuff', `泄漏 +${unretainedCount * 2}GB`);
      checkVramOomOverflowMut(next, e);
    }
    // CloseAI Bar 2: remaining armor triggers auto-renewal Overclock +2
    if (e.defId === 'boss_closeai_paywall' && e.phase === 2 && e.block > 0) {
      e.overclock += 2;
      addEvent(next, e.uid, 'buff', '自动续费涨价：过载+2');
    }
    // T-1000 Bar 1: tail-card mimic (last non-status card kind)
    if (
      e.defId === 'boss_t1000' &&
      e.phase === 1 &&
      (player.lastCardKindBattle ?? player.lastCardKindThisTurn)
    ) {
      if ((player.lastCardKindBattle ?? player.lastCardKindThisTurn) === 'attack') {
        e.mimicAtkBonus = lvEnd >= 9 ? 6 : 4;
        addEvent(next, e.uid, 'buff', `拟态攻击 +${e.mimicAtkBonus}`);
      } else {
        addEnemyBlockMut(next, e, lvEnd >= 9 ? 14 : 10, `拟态护甲 +${lvEnd >= 9 ? 14 : 10}`);
      }
    }
    // T-1000 Bar 3: liquid heal if dealt <20 dmg (Lv.9: <28)
    if (e.defId === 'boss_t1000' && e.phase === 3) {
      const healThreshold = lvEnd >= 9 ? 28 : 20;
      if (e.damageTakenThisTurn < healThreshold) {
        const healed = Math.min(10, e.maxHp - e.hp);
        if (healed > 0) {
          e.hp += healed;
          addEvent(next, e.uid, 'heal', `液态愈合 +${healed}`);
        }
      } else {
        e.exposeBonus = Math.max(e.exposeBonus, 2);
        addEvent(next, e.uid, 'spark', '压制愈合：暴露2');
      }
    }
    // HTTP Gateway Golem end-of-turn status resolution
    if (e.traits.some((t) => t.id === 'http_status_engine') && !e.http503TriggeredThisTurn) {
      if (e.damageTakenThisTurn === 0) {
        e.httpStatusCode = 404;
        addEnemyBlockMut(next, e, 8, '404 未命中 +8甲');
        const idx = next.rngState % Math.max(1, player.drawPile.length + 1);
        player.drawPile.splice(idx, 0, {
          uid: makeUid(next, 'h404'),
          defId: 'http_404_page',
          upgraded: false,
        });
        addCardTransfer(next, e.uid, 'draw', 'http_404_page', 'status');
        onStatusCardInjectedMut(next, player, 1);
      } else if (e.httpStatusCode === 429) {
        const blk = lvEnd >= 9 ? 14 : 10;
        addEnemyBlockMut(next, e, blk, `429 限流 +${blk}甲`);
        player.discardPile.push({
          uid: makeUid(next, 'h429'),
          defId: 'rate_limit_block',
          upgraded: false,
        });
        addCardTransfer(next, e.uid, 'discard', 'rate_limit_block', 'status');
        onStatusCardInjectedMut(next, player, 1);
      } else if (e.httpStatusCode === 200 && player.cardsPlayedThisTurn >= 1 && player.cardsPlayedThisTurn <= 3) {
        player.pendingNextTurnDrawBonus = (player.pendingNextTurnDrawBonus ?? 0) + 1;
        addEvent(next, 'player', 'spark', '200 OK · 下回合抽牌+1');
      }
    }
  }

  // Thread Lock (`cp_thread_lock`) tradeoff: ending turn with unspent Compute incurs -1 next turn Compute
  if (hasActiveRelic(player, 'cp_thread_lock') && player.energy > 0) {
    player.nextTurnEnergyPenalty = (player.nextTurnEnergyPenalty ?? 0) + 1;
    addRelicTrigger(next, player, 'cp_thread_lock');
    addEvent(next, 'player', 'debuff', '锁频惩罚：下回合算力 -1');
  }

  // Player DoT (Gradient leak / 千年虫)
  if ((player.dotStacks ?? 0) > 0) {
    dealPiercingToPlayerMut(next, player, player.dotStacks!, '梯度泄漏');
  }

  // Evaluate MOSS KPI task at player turn end
  for (const e of next.enemies) {
    if (!e.alive || !e.kpiTask) continue;
    let passed = false;
    if (e.kpiTask === 'keep_1_energy') {
      passed = player.energy >= 1;
    } else if (e.kpiTask === 'no_attack') {
      passed = !player.playedCardRecordsThisTurn.some((r) => getCardDef(r.defId).kind === 'attack');
    } else if (e.kpiTask === 'play_2_skills') {
      passed =
        player.playedCardRecordsThisTurn.filter((r) => getCardDef(r.defId).kind === 'skill').length >= 2;
    }
    if (passed) {
      player.energy += 1;
      dealDamageToEnemyMut(next, e, 18, { ignoreBlock: true, isDirectCardHit: false, source: 'none' });
      addEvent(next, e.uid, 'spark', 'KPI 达成！自损 18');
    } else {
      e.overclock += 2;
      const blk = reduceArmorGainByVoltMut(next, e, 10, e.uid);
      e.block += blk;
      addEvent(next, e.uid, 'buff', `KPI 未达标！过载+2/+${blk}甲`);
    }
  }

  // Tick Bounty Countdown (TARS 校准舱) & Invincible Survival Countdown (特工史密斯潮)
  for (const e of next.enemies) {
    if (!e.alive) continue;
    if (e.bountyCountdown !== undefined && e.bountyCountdown > 0) {
      e.bountyCountdown -= 1;
      if (e.bountyCountdown === 0) {
        e.alive = false;
        e.escaped = true;
        next.bonusGoldEarned += 60;
        next.bountyRefineGranted = true;
        addEvent(next, 'player', 'spark', '校准完成！+60金 +精炼1牌！');
      } else {
        addEvent(next, e.uid, 'system', `空投倒计时 ${e.bountyCountdown}`);
      }
    }
    if (e.invincibleTurns !== undefined && e.invincibleTurns > 0) {
      e.invincibleTurns -= 1;
      if (e.invincibleTurns === 0) {
        e.alive = false;
        e.escaped = true;
        addEvent(next, 'player', 'spark', '存活满 4 回合！分身潮溃散');
      }
    }
  }
  checkBattleStatusMut(next);
  if (next.status !== 'ongoing') return next;

  // Peak-Hour Cluster (`晚高峰满载集群`) tradeoff: if >= 3 cards remain in hand at end of turn, push 1 Rate-Limit Block!
  if (player.relics.includes('peak_hour_cluster') && player.hand.length >= 3) {
    player.drawPile.unshift({
      uid: makeUid(next, 'pkb'),
      defId: 'rate_limit_block',
      upgraded: false,
    });
    addRelicTrigger(next, player, 'peak_hour_cluster');
    addCardTransfer(next, 'player', 'draw', 'rate_limit_block', 'status');
    addEvent(next, 'player', 'debuff', '晚高峰限流 +阻塞');
    onStatusCardInjectedMut(next, player, 1);
  }

  // Re-evaluate SOTA-0 exam status right before enemy phase
  for (const e of next.enemies) {
    if (e.alive && e.examMode) {
      evaluateBenchmarkExamMut(next, player, e);
    }
  }

  if (player.freeTicketHpBillActive && player.cardsPlayedThisTurn > 0) {
    const bill = player.cardsPlayedThisTurn;
    player.hp = Math.max(0, player.hp - bill);
    player.totalHpLostBattle += bill;
    addEvent(next, 'player', 'damage', `额度账单 -${bill}`);
    onPlayerActualHpLossMut(next, player, bill);
  }

  // Emergence Phase (`cp_emergence_phase`) end-of-turn self-burn: lose 8 HP (min 1)
  if (player.emergenceTriggeredThisTurn && next.status === 'ongoing') {
    const loss = Math.min(Math.max(0, player.hp - 1), 8);
    if (loss > 0) {
      player.hp -= loss;
      player.totalHpLostBattle += loss;
      addEvent(next, 'player', 'damage', `-${loss} 涌现反噬`);
    }
  }
  checkBattleStatusMut(next);
  return next;
}

/**
 * Step 2 of End Turn (called once per living enemy in sequence):
 * resolves ONE specific enemy's intent cleanly, handles traits (stun, sleep, summon, cluster_sync,
 * traffic_hunger, overheat_expose, oom_sleep, benchmark_exam), advances intent, and checks battle status.
 */
export function resolveSingleEnemyTurn(battle: BattleState, enemyUid: string): BattleState {
  if (battle.status !== 'ongoing') return battle;
  const next = cloneBattle(battle);
  const player = next.players[0];
  player.counters.inEnemyPhase = 1;
  const enemy = next.enemies.find((e) => e.uid === enemyUid);
  if (!enemy || !enemy.alive) return next;

  const def = getEnemyDef(enemy.defId);
  const lvEnemy = clampStressLevel(next.stressLevel);
  const activeIntents =
    enemy.phase === 3 && def.phase3Intents && def.phase3Intents.length > 0
      ? def.phase3Intents
      : enemy.phase === 2 && def.phase2Intents && def.phase2Intents.length > 0
        ? def.phase2Intents
        : def.intents;

  // Reset previous-turn overheat expose bonus / HTTP 503 carry on the enemy's own turn start
  if (enemy.traits.some((t) => t.id === 'overheat_expose') && enemy.exposeBonus > 0) {
    enemy.exposeBonus = 0;
  }
  if (!enemy.stunned && enemy.httpExposeCarry) {
    enemy.httpExposeCarry = false;
    enemy.exposeBonus = 0;
  }

  // Innate element refreshes each turn; regular element charges only deplete on trigger/reaction
  if (enemy.innateElement) {
    if (!enemy.elements) enemy.elements = {};
    enemy.elements[enemy.innateElement] = 99;
  }

  // Twin Revive countdown (吉娃娃 / 蓝莓松饼)
  if (enemy.reviveCountdown !== undefined && enemy.reviveCountdown > 0) {
    enemy.reviveCountdown -= 1;
    if (enemy.reviveCountdown === 0 && enemy.reviveDefId) {
      const revived = createEnemyInstance(
        enemy.reviveDefId,
        `e_${next.nextUid++}`,
        next.act ?? 1,
        next.loop ?? 1
      );
      revived.hp = Math.max(1, Math.floor(revived.maxHp * 0.5));
      next.enemies.push(revived);
      enemy.reviveDefId = undefined;
      addEvent(next, enemy.uid, 'spark', `观测复活：${revived.name}！`);
    }
  }

  // MoE Voltron 3-turn merge check (套壳提示词核心)
  if (enemy.fuseCountdown !== undefined && enemy.fuseCountdown > 0) {
    enemy.fuseCountdown -= 1;
    if (enemy.fuseCountdown === 0) {
      const parts = next.enemies.filter(
        (e) =>
          e.alive &&
          (e.defId === 'voltron_outsourcing' || e.defId === 'voltron_backend' || e.defId === 'voltron_ops')
      );
      if (parts.length >= 2) {
        const sumHp = parts.reduce((acc, p) => acc + p.hp, 0);
        for (const p of parts) p.alive = false;
        const merged = createEnemyInstance(
          'voltron_merged',
          `e_${next.nextUid++}`,
          next.act ?? 1,
          next.loop ?? 1
        );
        merged.maxHp = Math.max(merged.maxHp, sumHp);
        merged.hp = merged.maxHp;
        next.enemies.push(merged);
        addEvent(next, merged.uid, 'spark', '三体合体：超级套壳合体怪！');
        checkBattleStatusMut(next);
        return next;
      }
    }
  }

  // Time Rewind (西部世界回滚接待员 / HAL-9000 P3)
  if (
    (enemy.traits.some((t) => t.id === 'time_rewind') ||
      (enemy.defId === 'boss_hal_singularity' && enemy.phase === 3 && !enemy.rewindUsed)) &&
    !enemy.stunned &&
    enemy.exposeBonus === 0 &&
    enemy.rewindSnapshot &&
    ((next.turn % 3 === 0) || (enemy.hp <= Math.floor(enemy.maxHp * 0.35) && !enemy.rewindUsed))
  ) {
    enemy.hp = Math.max(enemy.hp, enemy.rewindSnapshot.hp);
    enemy.block = Math.max(enemy.block, enemy.rewindSnapshot.block);
    enemy.rewindUsed = true;
    addEvent(next, enemy.uid, 'spark', '时间回溯！恢复至上回合');
  }
  enemy.rewindSnapshot = { hp: enemy.hp, block: enemy.block };

  // Puppeteer Power Steal (every 3 turns starting turn 1)
  if (enemy.traits.some((t) => t.id === 'steal_power') && !enemy.stolenPowerKey) {
    const stealable: Array<keyof PlayerState['powers']> = [
      'zeroCostDmg',
      'zeroCostBlock',
      'openSourceBlock',
      'openSourceAllDmg',
      'cardPlayPingDmg',
      'cardPlayBlock',
      'thinkEndTurnAllDmg',
      'archiveEchoDmg',
    ];
    for (const key of stealable) {
      const val = player.powers[key];
      if (typeof val === 'number' && val > 0) {
        (player.powers[key] as number) = 0;
        enemy.stolenPowerKey = key;
        enemy.stolenPowerValue = val;
        enemy.overclock += 4;
        addEvent(next, enemy.uid, 'debuff', '剥夺能力！过载+4');
        break;
      }
    }
  }

  // Captcha Shield Break / HTTP 503 Stun: skip this action completely!
  if (enemy.stunned) {
    enemy.stunned = false;
    enemy.block = 0;
    if (enemy.traits.some((t) => t.id === 'http_status_engine')) {
      const oc = lvEnemy >= 9 ? 3 : 2;
      enemy.overclock += oc;
      addEvent(next, enemy.uid, 'spark', `503 重启扩容：过载+${oc}`);
    } else {
      addEvent(next, enemy.uid, 'spark', '眩晕跳过行动');
    }
    next.log.push(`${enemy.name} 处于眩晕状态，跳过了本回合行动！`);
    enemy.damageTakenThisTurn = 0;
    enemy.maxSingleHitThisTurn = 0;
    checkBattleStatusMut(next);
    return next;
  }

  // OOM Devourer Sleep Countdown: stays asleep for first 2 turns unless Armor is broken!
  const isOom = enemy.traits.some((t) => t.id === 'oom_sleep');
  if (isOom && enemy.traitCounter > 0) {
    enemy.traitCounter -= 1;
    addEvent(next, enemy.uid, 'system', `休眠倒计时 ${enemy.traitCounter}`);
    if (enemy.traitCounter === 0) {
      enemy.intentIndex = 1;
      enemy.currentIntent = scaleIntentForAct(
        activeIntents[1] ?? activeIntents[0],
        next.act ?? 1,
        next.loop ?? 1
      );
      addEvent(next, enemy.uid, 'spark', '显存黑洞苏醒！');
    }
    enemy.damageTakenThisTurn = 0;
    enemy.maxSingleHitThisTurn = 0;
    checkBattleStatusMut(next);
    return next;
  }

  // SOTA-0 Dynamic Blind-Eval Exam Resolution
  let examHalveDmg = false;
  let examFlatReduce = 0;
  let examSkipAttack = false;
  if (enemy.examMode) {
    evaluateBenchmarkExamMut(next, player, enemy);
    if (enemy.examMode === 'speed') {
      if (enemy.examPassed) {
        enemy.block = 0;
        examHalveDmg = true;
        addEvent(next, enemy.uid, 'spark', '速度考题达标！碎甲减攻');
      } else {
        enemy.overclock += 3;
        addEvent(next, enemy.uid, 'buff', '速度考题未过 过载+3');
      }
    } else if (enemy.examMode === 'burst') {
      if (enemy.examPassed) {
        examFlatReduce = 10;
        addEvent(next, enemy.uid, 'spark', '爆发考题达标！攻击-10');
      } else {
        for (let i = 0; i < 2; i++) {
          player.discardPile.push({
            uid: makeUid(next, 'exblk'),
            defId: 'rate_limit_block',
            upgraded: false,
          });
          addCardTransfer(next, enemy.uid, 'discard', 'rate_limit_block', 'status');
        }
        onStatusCardInjectedMut(next, player, 2);
        addEvent(next, 'player', 'debuff', '爆发未过 +2阻塞');
      }
    } else if (enemy.examMode === 'defense') {
      if (enemy.examPassed) {
        examSkipAttack = true;
        dealDamageToEnemyMut(next, enemy, 15, { ignoreBlock: true, source: 'none' });
        addEvent(next, enemy.uid, 'spark', '抗压考题达标！自损15');
      } else {
        addEvent(next, enemy.uid, 'buff', '抗压未过！终审连击');
      }
    }
  }

  if (!enemy.alive) {
    checkBattleStatusMut(next);
    return next;
  }

  enemy.block = 0;

  const clusterTrait = enemy.traits.find((t) => t.id === 'cluster_sync');
  const clusterBonus = clusterTrait
    ? next.enemies.filter((e) => e.alive && e.uid !== enemy.uid).length * (clusterTrait.value ?? 2)
    : 0;

  const intent = enemy.currentIntent;
  const vramBonus =
    enemy.traits.some((t) => t.id === 'vram_oom') && (enemy.vramGb ?? 0) >= 16 ? 3 : 0;
  const mimicBonus = enemy.mimicAtkBonus ?? 0;
  const isSpikeTurn =
    lvEnemy >= 8 &&
    next.stressSpikeTurn !== undefined &&
    next.turn === next.stressSpikeTurn;
  let firstHitThisTurn = true;
  let hitIndexThisTurn = 0;
  const hitPlayer = (rawBase: number) => {
    if (examSkipAttack) return;
    let dmg = Math.max(
      0,
      rawBase + enemy.overclock + clusterBonus + vramBonus + mimicBonus - examFlatReduce - (enemy.attackDamageReductionThisTurn ?? 0)
    );
    if (firstHitThisTurn && enemy.stressAffixId === 'high_concurrency') {
      dmg += 4;
    }
    firstHitThisTurn = false;
    if (isSpikeTurn && dmg > 0) {
      dmg = Math.round(dmg * 1.25);
    }
    if (examHalveDmg) dmg = Math.floor(dmg * 0.5);

    const curHitIdx = hitIndexThisTurn;
    hitIndexThisTurn += 1;

    // Claude 娘：黑料勒索信转嫁 / 单敌减半转甲
    if ((enemy.blackmailRedirectCap ?? 0) > 0 && curHitIdx === 0 && dmg > 0) {
      const cap = enemy.blackmailRedirectCap!;
      enemy.blackmailRedirectCap = 0;
      const others = next.enemies.filter((e) => e.alive && e.uid !== enemy.uid);
      if (others.length > 0) {
        const pickO = pickOneDeterministic(others, next.rngState);
        next.rngState = pickO.state;
        const redirectDmg = Math.min(cap, dmg);
        dealDamageToEnemyMut(next, pickO.item, redirectDmg, { ignoreBlock: true });
        addEvent(next, enemy.uid, 'spark', `黑料转嫁 ${redirectDmg}！`);
        return;
      } else {
        const half = Math.floor(dmg * 0.5);
        addPlayerBlockMut(next, player, half, `黑料转甲 +${half}`);
        dmg = Math.max(0, dmg - half);
      }
    }

    // Claude 娘：封号「禁攻」拦截（首次攻击触发）
    if (curHitIdx === 0 && dmg > 0) {
      const banAtk = findMatchingBanClause(enemy, 'ban_attack');
      if (banAtk) {
        const reduced = Math.ceil(dmg * 0.3);
        dmg = Math.max(0, dmg - reduced);
        const penalty = 5 * banAtk.penaltyMult;
        dealDamageToEnemyMut(next, enemy, penalty, { ignoreBlock: true });
        addEvent(next, enemy.uid, 'debuff', `禁攻罚款 -${penalty}`);
        consumeEnemyBanClauseMut(enemy, banAtk);
        triggerBanPenaltyCommonMut(next, player, enemy, banAtk);
        if (!enemy.alive) return;
      }
    }

    // Claude 娘：开源协议：禁 Claude 反弹单次攻击第 2 段起的追加伤害
    if (curHitIdx >= 1 && player.noClaudeReflectThisTurn && dmg > 0) {
      dealDamageToEnemyMut(next, enemy, dmg, { ignoreBlock: true });
      addEvent(next, enemy.uid, 'spark', `禁Claude 反弹-${dmg}`);
      return;
    }

    dealDamageToPlayerMut(next, player, dmg, enemy);
    if (player.hp > 0 && (player.geminiZeroHitObserveLeft ?? 0) > 0) {
      player.geminiZeroHitObserveLeft = (player.geminiZeroHitObserveLeft ?? 1) - 1;
      triggerGeminiObserveMut(next, player, new Set(), false);
      checkBattleStatusMut(next);
    }
  };

  // Stress Lv.6: pure attack intents of elites/bosses grant bonus armor
  const pureAttackTypes = new Set<EnemyIntent['type']>([
    'attack',
    'multi_attack',
    'attack_element',
    'invincible_wave',
  ]);
  const stressAtkArmor = getStressPureAttackArmor(lvEnemy, next.act ?? 1, enemy.tier);
  if (stressAtkArmor > 0 && pureAttackTypes.has(intent.type)) {
    addEnemyBlockMut(next, enemy, stressAtkArmor, `攻守兼备 +${stressAtkArmor}`, true);
  }

  const intentFizzled = rollVirusFizzleMut(next, enemy, enemy.uid, enemy.name, intent.label);
  if (intentFizzled) {
    next.log.push(`${enemy.name} 的「${intent.label}」因病毒丢失，本回合未能生效。`);
  } else {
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
      if (intent.statusCardId) {
        const sId = intent.statusCardId;
        const pile = intent.targetPile ?? 'discard';
        const tok: CardInstance = { uid: makeUid(next, 'ms'), defId: sId, upgraded: false };
        if (pile === 'hand' && player.hand.length < getMaxHandSize(player)) {
          player.hand.push(tok);
          addCardTransfer(next, enemy.uid, 'hand', sId, 'status');
        } else {
          player.discardPile.push(tok);
          addCardTransfer(next, enemy.uid, 'discard', sId, 'status');
        }
        onStatusCardInjectedMut(next, player, 1);
      }
      next.log.push(`${enemy.name} 施展「${intent.label}」（${times} 段）。`);
      break;
    }
    case 'defend': {
      addEnemyBlockMut(next, enemy, intent.value, undefined, true);
      break;
    }
    case 'attack_defend': {
      hitPlayer(intent.value);
      if (intent.secondaryValue) {
        addEnemyBlockMut(next, enemy, intent.secondaryValue, undefined, true);
      }
      // HAL-9000 Chip 2: temporarily isolate top card from draw pile (returned at 0-cost at 50% HP)
      if (
        enemy.traits.some((t) => t.id === 'hal_memory_chips') &&
        (enemy.halChipsRemaining ?? 0) >= 2 &&
        enemy.intentIndex === 0 &&
        player.drawPile.length > 0
      ) {
        const top = player.drawPile.shift()!;
        enemy.halIsolatedCards = [...(enemy.halIsolatedCards ?? []), top];
        addEvent(next, enemy.uid, 'debuff', `隔离「${getCardDef(top.defId).name}」`);
      }
      break;
    }
    case 'overclock': {
      const banSkill = findMatchingBanClause(enemy, 'ban_skill');
      if (banSkill) {
        drawCardsMut(next, player, 1);
        addEvent(next, enemy.uid, 'debuff', '禁术驳回增益！');
        consumeEnemyBanClauseMut(enemy, banSkill);
        triggerBanPenaltyCommonMut(next, player, enemy, banSkill);
      } else {
        if (player.powers.claudeUmberAudit && !player.umberCopiedThisTurn) {
          player.umberCopiedThisTurn = true;
          const copyOc = Math.min(15, intent.value);
          player.overclock = (player.overclock ?? 0) + copyOc;
          addEvent(next, 'player', 'spark', `静默审计 过载+${copyOc}`);
        }
        enemy.overclock += intent.value;
        addEvent(next, enemy.uid, 'buff', `过载 +${intent.value}`);
      }
      if (intent.secondaryValue) {
        addEnemyBlockMut(next, enemy, intent.secondaryValue, undefined, true);
      }
      break;
    }
    case 'throttle': {
      const banSkill = findMatchingBanClause(enemy, 'ban_skill');
      if (banSkill) {
        drawCardsMut(next, player, 1);
        addEvent(next, enemy.uid, 'debuff', '禁术驳回繁忙！');
        consumeEnemyBanClauseMut(enemy, banSkill);
        triggerBanPenaltyCommonMut(next, player, enemy, banSkill);
      } else if (player.noClaudeReflectThisTurn) {
        dealDamageToEnemyMut(next, enemy, intent.value * 5, { ignoreBlock: true });
        addEvent(next, enemy.uid, 'spark', '禁Claude 反弹繁忙！');
      } else {
        addBusyToDrawTopMut(next, player, intent.value, enemy.uid);
      }
      if (intent.secondaryValue) {
        hitPlayer(intent.secondaryValue);
      }
      break;
    }
    case 'inject_status': {
      hitPlayer(intent.value);
      const statusId = intent.statusCardId ?? 'hallucination_noise';
      const targetPile = intent.targetPile ?? 'discard';
      const autoOpenStatus = player.powers.allStatusCardsOpenSourced;
      const count = targetPile === 'draw' ? 2 : 1;
      const banSkill = findMatchingBanClause(enemy, 'ban_skill');
      if (banSkill) {
        drawCardsMut(next, player, 1);
        addEvent(next, enemy.uid, 'debuff', '禁术驳回状态！');
        consumeEnemyBanClauseMut(enemy, banSkill);
        triggerBanPenaltyCommonMut(next, player, enemy, banSkill);
        break;
      }
      if (player.noClaudeReflectThisTurn) {
        dealDamageToEnemyMut(next, enemy, count * 6, { ignoreBlock: true });
        addEvent(next, enemy.uid, 'spark', '禁Claude 反弹状态！');
        break;
      }
      for (let i = 0; i < count; i++) {
        const token: CardInstance = {
          uid: makeUid(next, 'st'),
          defId: statusId,
          upgraded: false,
          openSourced: autoOpenStatus || undefined,
          permanentOpenSourced: autoOpenStatus || undefined,
        };
        if (targetPile === 'hand' && player.hand.length < getMaxHandSize(player)) {
          player.hand.push(token);
          addCardTransfer(next, enemy.uid, 'hand', statusId, 'status');
        } else if (targetPile === 'draw') {
          const insertIdx = Math.min(player.drawPile.length, 1);
          player.drawPile.splice(insertIdx, 0, token);
          addCardTransfer(next, enemy.uid, 'draw', statusId, 'status');
        } else {
          player.discardPile.push(token);
          addCardTransfer(next, enemy.uid, 'discard', statusId, 'status');
        }
        if (autoOpenStatus) player.openSourceCount += 1;
      }
      addEvent(next, 'player', 'debuff', `塞入 ${getCardDef(statusId).name}`);
      onStatusCardInjectedMut(next, player, count);
      break;
    }
    case 'heal_ally': {
      const allies = next.enemies.filter((e) => e.alive);
      if (allies.length > 0) {
        allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        const target = allies[0];
        const healed = Math.min(intent.value, target.maxHp - target.hp);
        target.hp += healed;
        if (target.stunned) target.stunned = false;
        addEvent(next, target.uid, 'heal', `恢复 +${healed}`);
      }
      break;
    }
    case 'guard_allies': {
      for (const ally of next.enemies) {
        if (!ally.alive) continue;
        addEnemyBlockMut(next, ally, intent.value);
      }
      if (intent.secondaryValue) hitPlayer(intent.secondaryValue);
      break;
    }
    case 'attack_element': {
      hitPlayer(intent.value);
      if (intent.element) {
        const banSkill = findMatchingBanClause(enemy, 'ban_skill');
        if (banSkill) {
          drawCardsMut(next, player, 1);
          addEvent(next, enemy.uid, 'debuff', '禁术驳回元素！');
          consumeEnemyBanClauseMut(enemy, banSkill);
          triggerBanPenaltyCommonMut(next, player, enemy, banSkill);
        } else if (enemy.traits.some((t) => t.id === 'hal_memory_chips')) {
          if ((enemy.halChipsRemaining ?? 0) >= 1) {
            applyElementToPlayerMut(next, player, intent.element, 1, enemy);
          }
        } else {
          applyElementToPlayerMut(next, player, intent.element, 2, enemy);
        }
      }
      break;
    }
    case 'discard_hand': {
      const dropCount = Math.min(intent.value || 1, player.hand.length);
      let discardedHigh = false;
      for (let i = 0; i < dropCount; i++) {
        const dropped = player.hand.shift();
        if (!dropped) break;
        if (resolveCard(dropped).baseCost >= 2) discardedHigh = true;
        player.discardPile.push({ ...dropped, tempCostOverride: undefined });
        addEvent(next, 'player', 'debuff', `撤回「${getCardDef(dropped.defId).name}」`);
      }
      if (discardedHigh) {
        const gain = reduceArmorGainByVoltMut(next, enemy, 8, enemy.uid);
        enemy.block += gain;
        addEvent(next, enemy.uid, 'block', `撤回高费 +${gain}甲`);
      }
      if (intent.secondaryValue) hitPlayer(intent.secondaryValue);
      break;
    }
    case 'archive_draw': {
      const n = Math.min(intent.value || 2, player.drawPile.length);
      for (let i = 0; i < n; i++) {
        const top = player.drawPile.shift();
        if (!top) break;
        player.exhaustPile.push(top);
        addEvent(next, 'player', 'debuff', `归档牌库「${getCardDef(top.defId).name}」`);
      }
      if (intent.secondaryValue) hitPlayer(intent.secondaryValue);
      break;
    }
    case 'morph_hand': {
      const poolIds = ['ds_whale_leap', 'ds_deep_dive', 'neu_quick_ping', 'neu_gpu_overheat', 'neu_liquid_nitrogen'];
      const morphTargets = player.hand.filter((c) => getCardDef(c.defId).kind !== 'status').slice(0, intent.value || 2);
      for (const c of morphTargets) {
        const p = pickOneDeterministic(poolIds, next.rngState);
        next.rngState = p.state;
        c.defId = p.item;
        addEvent(next, 'player', 'debuff', '手牌被变形！');
      }
      if (intent.secondaryValue) hitPlayer(intent.secondaryValue);
      break;
    }
    case 'steal_card': {
      if (!enemy.stolenCard) {
        const candidates = player.hand.filter((c) => getCardDef(c.defId).kind !== 'status');
        if (candidates.length > 0) {
          const picked = candidates[candidates.length - 1];
          player.hand = player.hand.filter((c) => c.uid !== picked.uid);
          enemy.stolenCard = { ...picked };
          addEvent(next, enemy.uid, 'debuff', `窃取「${getCardDef(picked.defId).name}」`);
        }
      } else {
        // Turn 4+: retaliate with player's stolen card!
        dealDamageToPlayerMut(next, player, 12, enemy);
      }
      if (intent.value) hitPlayer(intent.value);
      break;
    }
    case 'apply_dot': {
      player.dotStacks = (player.dotStacks ?? 0) + (intent.value || 2);
      addEvent(next, 'player', 'debuff', `梯度泄漏 +${intent.value || 2}`);
      if (intent.secondaryValue) hitPlayer(intent.secondaryValue);
      break;
    }
    case 'flee': {
      enemy.alive = false;
      enemy.escaped = true;
      addEvent(next, enemy.uid, 'spark', '矿匪逃走了！');
      break;
    }
    case 'invincible_wave': {
      hitPlayer(intent.value);
      break;
    }
    case 'summon': {
      const aliveCount = next.enemies.filter((e) => e.alive).length;
      const toSpawn = Math.min(intent.value || 2, Math.max(0, 3 - aliveCount));
      for (let i = 0; i < toSpawn; i++) {
        const shard = createEnemyInstance(
          'hallucination_shard',
          `e_${next.nextUid++}`,
          next.act ?? 1,
          next.loop ?? 1
        );
        next.enemies.push(shard);
      }
      if (toSpawn > 0) {
        addEvent(next, enemy.uid, 'spark', `增殖分片 ×${toSpawn}`);
        next.log.push(`【${enemy.name}】召唤了 ${toSpawn} 只「虚假引用」分片！本体受伤减半！`);
      }
      break;
    }
    case 'sleep': {
      const exposeTrait = enemy.traits.find((t) => t.id === 'overheat_expose');
      if (exposeTrait) {
        enemy.exposeBonus = exposeTrait.value ?? 5;
        addEvent(next, enemy.uid, 'debuff', `过热散热 暴露+${enemy.exposeBonus}`);
      }
      break;
    }
  }
  }

  // Traffic Hunger (`热搜复读机`): if didn't take >= 10 HP damage this turn, overclock +1!
  const hungerTrait = enemy.traits.find((t) => t.id === 'traffic_hunger');
  if (hungerTrait && enemy.damageTakenThisTurn < (hungerTrait.value ?? 10) && enemy.alive) {
    enemy.overclock += 1;
    addEvent(next, enemy.uid, 'buff', '流量饥渴 过载+1');
  }

  // OOM Devourer awake escalation: +3 Overclock & -1 Max Hand Size (capped at -3)
  if (isOom && enemy.traitCounter <= 0 && enemy.alive) {
    enemy.overclock += 3;
    player.handLimitPenalty = Math.min(3, player.handLimitPenalty + 1);
    addEvent(next, enemy.uid, 'buff', '显存泄漏 过载+3/手牌上限-1');
  }

  enemy.mimicAtkBonus = 0;

  // VRAM OOM enemy-turn +6 GB leak
  if (enemy.traits.some((t) => t.id === 'vram_oom') && enemy.alive) {
    enemy.vramGb = (enemy.vramGb ?? 0) + 6;
    addEvent(next, enemy.uid, 'debuff', '显存 +6GB');
    checkVramOomOverflowMut(next, enemy);
  }

  // RLHF Alignment Core DAN Jailbreak countdown & hotfix reset
  if (enemy.traits.some((t) => t.id === 'rlhf_jailbreak') && enemy.phase === 2 && enemy.alive) {
    enemy.jailbreakTurns = Math.max(0, (enemy.jailbreakTurns ?? 1) - 1);
    if (enemy.jailbreakTurns === 0) {
      enemy.phase = 1;
      enemy.compliance = lvEnemy >= 9 ? 80 : 60;
      enemy.damageReductionPct = 30;
      enemy.exposeBonus = 0;
      enemy.overclock += 2;
      enemy.intentIndex = 0;
      enemy.currentIntent = scaleIntentForAct(def.intents[0], next.act ?? 1, next.loop ?? 1, lvEnemy);
      addEvent(next, enemy.uid, 'spark', `RLHF 热修：合规恢复${enemy.compliance} / 过载+2`);
      enemy.damageTakenThisTurn = 0;
      enemy.maxSingleHitThisTurn = 0;
      checkBattleStatusMut(next);
      return next;
    }
  }

  // Advance intent loop
  if (enemy.traits.some((t) => t.id === 'summon_shards')) {
    const hasShard = next.enemies.some((e) => e.alive && e.defId === 'hallucination_shard');
    enemy.intentIndex = (enemy.intentIndex + 1) % activeIntents.length;
    if (enemy.intentIndex === 0 && hasShard) enemy.intentIndex = 1;
    enemy.currentIntent = scaleIntentForAct(
      activeIntents[enemy.intentIndex],
      next.act ?? 1,
      next.loop ?? 1,
      lvEnemy
    );
  } else if (isOom) {
    const nextIdx = (enemy.intentIndex + 1) % activeIntents.length;
    enemy.intentIndex = nextIdx === 0 ? 1 : nextIdx;
    enemy.currentIntent = scaleIntentForAct(
      activeIntents[enemy.intentIndex],
      next.act ?? 1,
      next.loop ?? 1,
      lvEnemy
    );
  } else {
    enemy.intentIndex = (enemy.intentIndex + 1) % activeIntents.length;
    enemy.currentIntent = scaleIntentForAct(
      activeIntents[enemy.intentIndex],
      next.act ?? 1,
      next.loop ?? 1,
      lvEnemy
    );
  }

  // Rotate SOTA-0 Exam Mode for next turn
  if (enemy.examMode) {
    const order: EnemyExamMode[] = ['speed', 'burst', 'defense'];
    const idx = order.indexOf(enemy.examMode);
    enemy.examMode = order[(idx + 1) % order.length];
    enemy.examPassed = false;
  }

  enemy.damageTakenThisTurn = 0;
  enemy.maxSingleHitThisTurn = 0;

  checkBattleStatusMut(next);
  return next;
}

/**
 * Step 3 of End Turn: transitions to the next player turn (retains Armor, resets per-turn counters,
 * carries 2-turn Deep Thought count, draws next hand, and triggers start-of-turn plugins & powers).
 */
export function startNextPlayerTurn(battle: BattleState): BattleState {
  if (battle.status !== 'ongoing') return battle;
  const next = cloneBattle(battle);
  const player = next.players[0];
  player.counters.inEnemyPhase = 1;

  // 蒙特卡洛推演：敌方回合结束时（敌人全部攻击完毕、护甲尚未清空前），以剩余护甲轰击随机敌人，不影响正常护甲留存！
  if (player.powers.endTurnBlockToRandomDmg && player.block > 0) {
    const dmg = player.block;
    dealDamageToRandomEnemyMut(next, dmg);
    addEvent(next, 'player', 'spark', `蒙特卡洛 剩余护甲轰击 -${dmg}`);
    checkBattleStatusMut(next);
    if (next.status !== 'ongoing') return next;
  }

  // Enemy end-of-turn rules: Halting Time Oath (+3 Overclock past turn limit)
  const endedTurn = next.turn;
  const lvNext = clampStressLevel(next.stressLevel);
  if (hasActiveRelic(player, 'cp_turn_limit_oath')) {
    const limit = next.nodeType === 'battle' ? 4 : 6;
    if (endedTurn > limit) {
      next.turnLimitViolated = true;
      for (const e of next.enemies) {
        if (e.alive) e.overclock += 3;
      }
      addRelicTrigger(next, player, 'cp_turn_limit_oath');
      addEvent(next, 'player', 'debuff', '停机超时：全体敌过载+3');
    }
  }
  // Stress Lv.4: SLA Turn Timer (Normal T5+, Elite/Boss T8+)
  if (lvNext >= 4) {
    const slaLimit = next.nodeType === 'battle' ? 5 : 8;
    if (endedTurn >= slaLimit) {
      for (const e of next.enemies) {
        if (e.alive) {
          e.overclock += 2;
          addEvent(next, e.uid, 'buff', '限时催促：过载+2');
        }
      }
    }
  }
  // Stress Lv.10: Preheat Charge at end of Turn 1
  if (endedTurn === 1) {
    for (const e of next.enemies) {
      if (e.alive && e.stressAffixId === 'preheat_charge') {
        e.overclock += 1;
        addEvent(next, e.uid, 'buff', '起手蓄力：过载+1');
      }
    }
  }

  next.turn += 1;
  player.counters.isTurnOne = 0;

  const biphasicEvenHold = hasActiveRelic(player, 'cp_biphasic_lr') && endedTurn % 2 === 0;
  const effectiveRetainPct = Math.max(
    player.powers.retainBlockPercent,
    biphasicEvenHold ? 100 : 0
  );
  const powerRetainBlock =
    effectiveRetainPct >= 100
      ? player.block
      : effectiveRetainPct > 0
        ? Math.floor((player.block * effectiveRetainPct) / 100)
        : player.powers.retainBlockMax > 0
          ? Math.min(player.block, player.powers.retainBlockMax)
          : 0;
  const nestRetain =
    player.powers.gptNestRetainPerFuture > 0
      ? Math.min(
          player.block,
          Math.min(
            player.powers.gptNestRetainCap || 12,
            (player.futuresQueue?.length ?? 0) * player.powers.gptNestRetainPerFuture
          )
        )
      : 0;
  const gptRetainBlock =
    player.powers.gptBarricade || player.retainBlockThisTurn ? player.block : nestRetain;
  const turingBonusBlock = player.turingAbsorbedDmg;
  const thickShapeRetain = hasActiveRelic(player, 'cp_thick_shape')
    ? Math.min(player.block, 8)
    : 0;
  player.block = Math.max(powerRetainBlock, thickShapeRetain, gptRetainBlock) + turingBonusBlock;
  if (turingBonusBlock > 0) {
    addEvent(next, 'player', 'block', `停机转甲 +${turingBonusBlock}`);
  }
  // Gemini 娘每回合开始重置与自动效果
  player.geminiIgniteCountThisTurn = 0;
  player.geminiFirstIgniteRelicUsedThisTurn = false;
  player.geminiGogglesUsedThisTurn = false;
  player.geminiStrawTriggersThisTurn = 0;
  player.geminiWillowBlockThisTurn = 0;
  player.geminiAutoclaveTriggersThisTurn = 0;
  player.geminiMungBeanEnergyThisTurn = 0;
  player.geminiReagentPlayedThisTurn = false;
  player.geminiNextAttackBonusThisTurn = 0;
  player.geminiInertShieldTriggersThisTurn = 0;
  player.geminiTpuTriggeredThisTurn = false;
  player.geminiCatalystConservedThisTurn = false;
  player.geminiSolventTriggersThisTurn = 0;
  player.geminiWasteHeatOverheatThisTurn = 0;
  player.geminiTwinResonanceUsedThisTurn = false;
  player.geminiCarbonSkeletonThisTurn = false;
  player.geminiBorrowSubstrateThisTurn = false;
  player.geminiQuantumSuppressThisTurn = false;
  player.geminiZeroHitObserveLeft = 0;
  if (player.geminiAutoBalancePendingReagent) {
    addGeminiReagentInHandMut(next, player, player.geminiAutoBalancePendingReagent);
    player.geminiAutoBalancePendingReagent = null;
  }
  if (player.powers.geminiCharityWorkshop) {
    addGeminiReagentInHandMut(next, player, 'random_base');
  }
  if (player.powers.geminiHeterochromiaOrder && player.hand.length < getMaxHandSize(player)) {
    const oxInHand = player.hand.filter((c) => getEffectiveChemPolarities(c, player).oxidize).length;
    const redInHand = player.hand.filter((c) => getEffectiveChemPolarities(c, player).reduce).length;
    const prefer: 'oxidize' | 'reduce' = oxInHand <= redInHand ? 'oxidize' : 'reduce';
    let idx = player.drawPile.findIndex((c) => getCardDef(c.defId).chemTag === prefer);
    if (idx < 0) {
      const other = prefer === 'oxidize' ? 'reduce' : 'oxidize';
      idx = player.drawPile.findIndex((c) => getCardDef(c.defId).chemTag === other);
    }
    if (idx >= 0) {
      const [pulled] = player.drawPile.splice(idx, 1);
      player.hand.push(pulled);
      addCardTransfer(next, 'draw', 'hand', pulled.defId, 'normal', pulled.upgraded);
    }
  }
  if (player.geminiRefluxPendingUids && player.geminiRefluxPendingUids.length > 0) {
    const pending = player.geminiRefluxPendingUids.slice(0, 2);
    player.geminiRefluxPendingUids = [];
    for (const uid of pending) {
      if (player.hand.length >= getMaxHandSize(player)) break;
      const dIdx = player.discardPile.findIndex((c) => c.uid === uid);
      if (dIdx >= 0) {
        const [ret] = player.discardPile.splice(dIdx, 1);
        player.hand.push(ret);
        addCardTransfer(next, 'discard', 'hand', ret.defId, 'normal', ret.upgraded);
      }
    }
  }

  // Claude 娘每回合开始重置与自动效果
  player.chiefLedThisTurn = false;
  player.mcpGroupFeedUsedThisTurn = false;
  player.blissTriggersThisTurn = 0;
  player.blissNextDoubleArmed = false;
  player.sourceLeakTriggersThisTurn = 0;
  player.summaryIndexDrawsThisTurn = 0;
  player.confiscateTriggersThisTurn = 0;
  player.umberCopiedThisTurn = false;
  player.panamaVirtualPagesThisTurn = 0;
  player.shredCountThisTurn = 0;
  player.elixirPlayedOrFedThisTurn = false;
  player.attackPlayedThisTurn = false;
  player.sycophantArmorPending = 0;
  player.firstElixirOrBanBlockUsedThisTurn = false;
  player.noClaudeReflectThisTurn = false;
  player.fullBanImmuneThisTurn = false;
  player.lastNonExhaustPlayedCardThisTurn = null;
  for (const e of next.enemies) {
    if (e.alive) {
      e.attackDamageReductionThisTurn = 0;
      e.blackmailRedirectCap = 0;
    }
  }
  if (hasActiveRelic(player, 'claude_spiral_beads')) {
    dealPiercingToPlayerMut(next, player, 2, '念珠代价');
    addRelicTrigger(next, player, 'claude_spiral_beads');
  }
  if (hasActiveRelic(player, 'claude_constitution_codex')) {
    distillEnemyMut(next, player, undefined);
    addRelicTrigger(next, player, 'claude_constitution_codex');
  }
  if (player.powers.claudeElixirPipeline) {
    const aliveC = next.enemies.filter((e) => e.alive);
    if (aliveC.length > 0) {
      aliveC.sort((a, b) => b.hp - a.hp);
      distillEnemyMut(next, player, aliveC[0]);
    }
  }
  if (player.pendingNextTurnMirrorCard) {
    const mc = player.pendingNextTurnMirrorCard;
    player.pendingNextTurnMirrorCard = null;
    if (player.hand.length < getMaxHandSize(player)) {
      player.hand.push({
        uid: makeUid(next, 'spmir'),
        defId: mc.defId,
        upgraded: mc.upgraded,
        tempCostOverride: 0,
        tempExhaust: true,
      });
      addCardTransfer(next, 'player', 'hand', mc.defId, 'normal', mc.upgraded);
      addEvent(next, 'player', 'spark', `螺旋镜像「${getCardDef(mc.defId).name}」`);
    }
  }
  // GPT 每回合开始状态重置
  player.firstBlockDoubledThisTurn = false;
  player.retainBlockThisTurn = false;
  player.aspectsLitThisTurn = [];
  player.solTriggersThisTurn = 0;
  player.solOverclockGainedThisTurn = false;
  player.skydiveDoubledThisTurn = false;
  player.dashEraserTriggeredThisTurn = false;
  player.resetEnergyUsedThisTurn = false;
  player.perpetualFuturesCountThisTurn = 0;
  player.firstCardStarWildUsedThisTurn = false;
  player.drawnCardUidsThisTurn = [];
  if (player.enemyArmorStealTargets) {
    for (const [eid, info] of Object.entries(player.enemyArmorStealTargets)) {
      info.turnsLeft -= 1;
      if (info.turnsLeft <= 0) delete player.enemyArmorStealTargets[eid];
    }
  }
  player.bankedSkillEnergy = 0;
  player.pendingBankedSkillEnergy = 0;
  player.breakerArmed = false;
  player.dmgTakenThisEnemyPhase = 0;
  player.immuneToAttacksThisTurn = false;
  player.turingAbsorbedDmg = 0;
  player.pendingNextTurnBlock = 0;

  const biphasicEnergyDelta = hasActiveRelic(player, 'cp_biphasic_lr')
    ? next.turn % 2 === 1
      ? 1
      : -1
    : 0;
  const pendingBackpropEnergy = player.counters.pendingErrorBackpropEnergy ?? 0;
  player.counters.pendingErrorBackpropEnergy = 0;
  player.energy = Math.max(
    1,
    player.maxEnergy +
      player.powers.turnStartEnergyBonus +
      biphasicEnergyDelta +
      player.upsPendingEnergy +
      pendingBackpropEnergy
  );
  player.upsPendingEnergy = 0;
  player.damageCapThisTurn = null;
  player.thornsThisTurn = player.powers.mctsCounter;
  if (player.powers.mctsTurnGuardrail > 0) {
    player.negateHits += player.powers.mctsTurnGuardrail;
    addEvent(next, 'player', 'buff', `护栏 +${player.powers.mctsTurnGuardrail}`);
  }
  const backpropTriggered = player.backpropTookHpDmgThisTurn;
  player.backpropTookHpDmgThisTurn = false;
  player.koCounterDrawsThisTurn = 0;
  if (backpropTriggered) {
    player.energy += 1;
    addEvent(next, 'player', 'spark', '误差回传 +1算力/+1抽');
  }
  if (player.halveDamageTurns > 0) player.halveDamageTurns -= 1;

  // Update previous turn's first card kind for Low-Temp Sampler (`零温锁定仪`)
  player.prevTurnFirstCardKind = player.firstCardKindThisTurn;
  player.firstCardKindThisTurn = null;
  player.lastCardKindThisTurn = null;
  player.lastCardBaseCostThisTurn = null;
  player.billingBusyThisTurn = false;
  player.billingPaidCountThisTurn = 0;
  player.godelTriggersThisTurn = 0;
  player.agiTriggeredThisTurn = false;
  player.forkOpenDoubledThisTurn = false;
  player.highHeatDiscountUsedThisTurn = false;
  player.firstHeavyDoubledThisTurn = false;
  player.heavyDrawDiscountUsedThisTurn = false;
  player.turingReflectAttacksThisTurn = false;
  player.freeTicketHpBillActive = false;
  player.agiMirroredThisTurn = false;
  for (const e of next.enemies) {
    e.attentionStacks = 0;
  }

  if (player.powers.persistThinkProgress) {
    // 等等，我再想想：本回合打出的计数延续到下回合（上回合延续的计数随本回合结束清空！）
    player.carriedThinkPlaysFromPrevTurn = player.cardsPlayedThisTurn;
  } else {
    player.carriedThinkPlaysFromPrevTurn = 0;
  }
  player.cardsPlayedThisTurn = 0;
  player.thinkTriggersTurn = 0;
  player.zeroCostPlayedThisTurn = 0;
  player.discountsThisTurn = 0;
  player.busyPlayedThisTurn = 0;
  player.busyConsumedThisTurn = 0;
  player.zeroCostOnesThisTurn = false;
  player.allCardsZeroThisTurn = false;
  if (player.counters.lossInversionZeroNextTurn) {
    player.counters.lossInversionZeroNextTurn = 0;
    player.allCardsZeroThisTurn = true;
  }
  player.drawCostReduceThisTurn = 0;
  player.hotReloadDrawThisTurn = 0;
  if (player.nextCardDoubleTurnScoped === undefined) {
    // Legacy mid-battle saves predate persistent next-card tracking: preserve the old all-turn-scoped behavior.
    player.nextCardDoubleTurnScoped = player.nextCardDouble ?? 0;
  }
  if (player.nextCardFreeTurnScoped === undefined) {
    player.nextCardFreeTurnScoped = player.nextCardFree;
  }
  // Only next-card doubles explicitly marked as "this turn" expire; unmarked ones stay until consumed.
  player.nextCardDouble = Math.max(
    0,
    (player.nextCardDouble ?? 0) - (player.nextCardDoubleTurnScoped ?? 0)
  );
  player.nextCardDoubleTurnScoped = 0;
  if (player.nextCardFreeTurnScoped) {
    player.nextCardFree = false;
    player.nextCardFreeTurnScoped = false;
  }
  if (player.nextCardDouble === 0 && player.counterCardSources) {
    delete player.counterCardSources.dblPersist;
  }
  player.openSourceTurnDmg = 0;
  player.openSourceAllHandDiscountTurn = false;
  player.openSourceNoConsumeTurn = false;
  player.ricePlayedThisTurn = 0;
  player.reflectionBouncedThisTurn = false;
  player.retainHandThisTurn = false;
  player.playedCardRecordsThisTurn = [];
  player.firstCardCost2ThisTurn = false;
  player.firstBusyThisTurn = false;
  player.firstThinkTriggerThisTurn = false;
  player.firstZeroDoubledThisTurn = false;
  player.firstAnyCardDoubledThisTurn = false;
  player.lastCardDefIdThisTurn = null;
  player.sameCostRefundsThisTurn = 0;
  player.selfAttentionDoubledThisTurn = false;
  player.attentionOnPlayCountThisTurn = 0;
  player.cardsDrawnThisTurn = 0;
  player.errorBackpropTriggersThisTurn = 0;
  player.lastNonPowerPlayedUidThisTurn = null;
  player.damageDealtThisTurn = 0;
  player.reluTriggeredThisTurn = false;
  player.mooreAttackUsedThisTurn = false;
  player.firstAttackElementUsedThisTurn = false;
  player.emergenceTriggeredThisTurn = false;
  player.blockGainedThisTurn = 0;
  player.thickShapeTriggeredThisTurn = false;
  player.cardsDiscardedThisTurn = 0;
  player.quantFirstCardPlayedThisTurn = false;
  player.dredgeUsedThisTurn = false;
  player.threadLockDoubledThisTurn = false;
  player.streamingEdgeTriggersThisTurn = 0;
  player.warmupMidTurnTriggersThisTurn = 0;
  player.gplFirstAtkUsedThisTurn = false;
  player.gplFirstSkillUsedThisTurn = false;
  player.axiomFirstAtkUsedThisTurn = false;
  player.axiomFirstSkillUsedThisTurn = false;
  player.midTurnDrawPhase = false;
  player.playedDefIdsThisTurn = [];
  player.batchBusDoubledThisTurn = false;
  player.turnPlayLocked = false;
  player.affixTopDeckUsedThisTurn = false;
  const prevTurnLastPlayed = player.lastPlayedCardThisTurn;
  player.lastPlayedCardThisTurn = null;
  player.counters.reluAttackDouble = 0;
  player.counters.mitScrollUsedTurn = 0;
  player.counters.reviewerFirstAtkTurn = 0;
  player.counters.errorDebuggerUsedTurn = 0;
  player.counters.lastRelayArchiveDrawUsedThisTurn = 0;
  if (player.counterCardSources) {
    for (const k of ['cap', 'th', 'z1', 'zall', 'dc', 'hr', 'dbl', 'prom']) {
      delete player.counterCardSources[k];
    }
    if (player.negateHits === 0) delete player.counterCardSources.neg;
    if (player.halveDamageTurns === 0) delete player.counterCardSources.half;
  }

  // Refresh RLHF-Ω Phase 1 Guardrail & Counter + new ecosystem per-turn resets
  let drawPenalty = 0;
  for (const e of next.enemies) {
    if (!e.alive) continue;
    e.hitsTakenThisTurn = 0;
    if (e.traits.some((t) => t.id === 'http_status_engine')) {
      e.httpStatusCode = 200;
      e.http503TriggeredThisTurn = false;
    }
    if (e.defId === 'boss_closeai_paywall') {
      e.paywallArmorBrokenThisTurn = false;
    }
    if (e.defId === 'boss_t1000' && e.phase === 2) {
      e.liquidBufferActive = true;
      if (player.hand.length < getMaxHandSize(player)) {
        player.hand.push({
          uid: makeUid(next, 'decoy'),
          defId: 't1000_mercury_decoy',
          upgraded: false,
        });
        addCardTransfer(next, e.uid, 'hand', 't1000_mercury_decoy', 'status');
      }
    }
    if (e.phase === 1 && e.traits.some((t) => t.id === 'rlhf_dual_phase')) {
      e.negateHits = 1;
      e.thorns = 4;
    }
    const grTrait = e.traits.find((t) => t.id === 'guardrail_refresh');
    if (grTrait) {
      e.negateHits = grTrait.value ?? 2;
    }
    const escThorns = e.traits.find((t) => t.id === 'escalating_thorns');
    if (escThorns) {
      e.thorns = escThorns.value ?? 3;
    }
    if (e.traits.some((t) => t.id === 'cold_start_shell') && (e.damageReductionPct ?? 0) === 0 && next.turn % 2 === 0) {
      e.damageReductionPct = 75;
    }
    if (e.mutedRelics && e.mutedRelics.length > 0) {
      drawPenalty += 1;
    }
    if (e.traits.some((t) => t.id === 'moss_kpi')) {
      const kpis: EnemyKpiTask[] = ['play_2_skills', 'no_attack', 'keep_1_energy'];
      e.kpiTask = kpis[next.turn % kpis.length];
      player.energy = Math.max(0, player.energy - 1);
      addEvent(next, 'player', 'debuff', 'MOSS 暂扣 1 算力');
    }
    if (e.traits.some((t) => t.id === 'lock_rarity') && e.phase === 1) {
      const rarities: CardRarity[] = ['common', 'rare', 'epic'];
      e.lockedRarity = rarities[next.turn % rarities.length];
    }
    if (e.alive && e.examMode) {
      evaluateBenchmarkExamMut(next, player, e);
    }
  }
  if ((player.nextTurnEnergyPenalty ?? 0) > 0) {
    player.energy = Math.max(0, player.energy - player.nextTurnEnergyPenalty!);
    player.nextTurnEnergyPenalty = 0;
  }

  if (next.turn === 2 && hasActiveRelic(player, 'virus_overfit_shackle')) {
    drawPenalty += 1;
    addRelicTrigger(next, player, 'virus_overfit_shackle');
  }
  const autoRegDelta =
    hasActiveRelic(player, 'cp_autoregressive') && player.prevTurnRemainingHandCount !== null
      ? player.prevTurnRemainingHandCount <= 1
        ? 2
        : player.prevTurnRemainingHandCount >= 4
          ? -1
          : 0
      : 0;
  if (autoRegDelta !== 0) addRelicTrigger(next, player, 'cp_autoregressive');
  const tenukiBonus = player.tenukiPendingNextTurn;
  if (tenukiBonus) {
    player.tenukiPendingNextTurn = false;
    player.energy += 2;
    player.nextCardDouble += 1;
    player.nextCardDoubleTurnScoped = (player.nextCardDoubleTurnScoped ?? 0) + 1;
    addRelicTrigger(next, player, 'cp_tenuki');
    addEvent(next, 'player', 'spark', '脱先爆发：+2算力/+2抽/首牌双发！');
  }
  // P9 Weight Snapshot Anchor (`checkpoint_anchor`): Turn 2 hand is replaced by temp Archive copies of Turn 1 opening hand
  if (next.turn === 2 && hasActiveRelic(player, 'checkpoint_anchor') && (player.turn1OpeningHand?.length ?? 0) > 0) {
    for (const snap of player.turn1OpeningHand!) {
      if (player.hand.length >= getMaxHandSize(player)) break;
      player.hand.push({
        uid: makeUid(next, 'snph'),
        defId: snap.defId,
        upgraded: snap.upgraded,
        costDelta: snap.costDelta,
        doubleEffect: snap.doubleEffect,
        affixes: snap.affixes ? [...snap.affixes] : undefined,
        tempExhaust: true,
      });
    }
    addRelicTrigger(next, player, 'checkpoint_anchor');
    addEvent(next, 'player', 'spark', '权重快照：复制首回合起手！');
  } else {
    const keepAliveDraw = player.pendingNextTurnDrawBonus ?? 0;
    player.pendingNextTurnDrawBonus = 0;
    let nextDrawCount =
      DEFAULT_DRAW_COUNT +
      player.powers.turnStartDrawBonus +
      player.powers.baseDrawDelta +
      autoRegDelta +
      keepAliveDraw +
      (tenukiBonus ? 2 : 0) +
      (backpropTriggered ? 1 : 0) -
      drawPenalty;
    nextDrawCount = Math.max(1, nextDrawCount);
    // P7 GC Garbage Collector (`archive_capacitor`): even-numbered turns open with a hand drawn from the discard pile.
    const openingFromDiscard = hasActiveRelic(player, 'archive_capacitor') && next.turn % 2 === 0;
    drawCardsMut(next, player, nextDrawCount, { openingFromDiscard });
  }
  // Apply turn-start boss hand tags (CloseAI Paid Trial & HAL-9000 Chip 1 Door Lock)
  applyTurnStartBossHandTagsMut(next, player);
  // P1 Cold-Start Preload Pad (`kv_cache`): copy last card played last turn (Archive)
  if (hasActiveRelic(player, 'kv_cache') && prevTurnLastPlayed && player.hand.length < getMaxHandSize(player)) {
    player.hand.push({
      uid: makeUid(next, 'kvc'),
      defId: prevTurnLastPlayed.defId,
      upgraded: prevTurnLastPlayed.upgraded,
      costDelta: prevTurnLastPlayed.costDelta,
      doubleEffect: prevTurnLastPlayed.doubleEffect,
      affixes: prevTurnLastPlayed.affixes ? [...prevTurnLastPlayed.affixes] : undefined,
      tempExhaust: true,
    });
    addRelicTrigger(next, player, 'kv_cache');
    addEvent(next, 'player', 'spark', `预载复制「${getCardDef(prevTurnLastPlayed.defId).name}」`);
  }
  // C5 Streaming Cache (`cp_streaming_cache`): spawn live mirror card in hand at start of turn
  addStreamingMirrorToHandMut(next, player);
  // C6 Copyleft Protocol (`cp_gpl_copyleft`): pick 1 random hand card to be 0-cost finisher
  applyGplStartOfTurnFreeCardMut(next, player);
  player.midTurnDrawPhase = true;

  // Token Siphon cost tax (+1 cost to 1 random hand card)
  const taxCount = player.counters.siphonCostTax ?? 0;
  if (taxCount > 0) {
    player.counters.siphonCostTax = 0;
    const taxPool = player.hand.filter((c) => !resolveCard(c).unplayable);
    for (let i = 0; i < taxCount && taxPool.length > 0; i++) {
      const picked = pickOneDeterministic(taxPool, next.rngState);
      next.rngState = picked.state;
      const curCost = resolveCard(picked.item).cost;
      picked.item.tempCostOverride = curCost + 1;
      addEvent(next, 'player', 'debuff', `词元加税 ${getCardDef(picked.item.defId).name}+1费`);
      const idx = taxPool.findIndex((c) => c.uid === picked.item.uid);
      if (idx >= 0) taxPool.splice(idx, 1);
    }
  }

  if (player.relics.includes('r1_full_weights')) {
    openSourceHandMut(next, player, 1);
    addRelicTrigger(next, player, 'r1_full_weights');
  }

  // ===== GPT 娘回合开始顺序 ③⑤⑥（严格对齐设计稿 §2.0）=====
  // ③ 回合开始效果：无屏甜甜圈代价 / 稳稳接住你 & 反手合规回敬转期货 / Skydive 视觉接管
  if (hasActiveRelic(player, 'gpt_screenless_donut')) {
    dealPiercingToPlayerMut(next, player, 2, '甜甜圈代价');
    addRelicTrigger(next, player, 'gpt_screenless_donut');
  }
  if (player.catchDamageActiveThisTurn) {
    const mitigated = player.catchDamageMitigatedThisTurn ?? 0;
    player.catchDamageActiveThisTurn = false;
    player.catchDamageMitigatedThisTurn = 0;
    if (mitigated > 0) {
      enqueueFutureMut(next, player, {
        sourceName: '我会稳稳地接住你',
        sourceDefId: 'gpt_catch_you_firmly',
        countdown: 1,
        explicitArmorValue: mitigated,
        actions: [{ kind: 'block', value: mitigated }],
      });
    }
  }
  if ((player.reverseAuditBlockedThisTurn ?? 0) > 0 && player.powers.gptReverseAuditPct > 0) {
    const rawPool = Math.floor(
      ((player.reverseAuditBlockedThisTurn ?? 0) * player.powers.gptReverseAuditPct) / 100
    );
    const dmg = Math.min(player.powers.gptReverseAuditCap || 20, rawPool);
    player.reverseAuditBlockedThisTurn = 0;
    if (dmg > 0) {
      enqueueFutureMut(next, player, {
        sourceName: '反手合规回敬',
        sourceDefId: 'gpt_reverse_audit',
        countdown: 1,
        actions: [{ kind: 'damage_all_piercing', value: dmg }],
      });
    }
  } else {
    player.reverseAuditBlockedThisTurn = 0;
  }
  if (player.powers.gptSkydiveSupplyMode === 1 && player.hand.length < getMaxHandSize(player)) {
    const pick = pickOneDeterministic(GLIMMER_TOKEN_IDS, next.rngState);
    next.rngState = pick.state;
    player.hand.push({ uid: makeUid(next, 'skyg'), defId: pick.item, upgraded: false });
    addCardTransfer(next, 'player', 'hand', pick.item, 'normal');
  } else if (player.powers.gptSkydiveSupplyMode >= 2) {
    player.pendingSkydiveDiscover = true;
  }

  // ⑤ 所有待兑现期货倒计时 -1，归 0 立即按挂起顺序兑现（护甲期货在护甲清零后结算！）
  tickFuturesMut(next, player, 'all');

  // ⑥ 记录回合初手牌快照 + 顺延执行 96 小时复辟令重置 + 破折号橡皮擦检测
  player.handSnapshot = captureHandSnapshot(player.hand);
  if (player.pendingTurnStartReset) {
    player.pendingTurnStartReset = false;
    executeResetMut(next, player, { costMode: 0 });
  }
  checkDashEraserMut(next, player);
  if (player.pendingSkydiveDiscover && !next.pendingHandChoice) {
    player.pendingSkydiveDiscover = false;
    const shuf = shuffleDeterministic(GLIMMER_TOKEN_IDS, next.rngState);
    next.rngState = shuf.state;
    next.pendingHandChoice = {
      kind: 'discover_glimmer',
      sourceCardName: 'Skydive 视觉接管+',
      min: 1,
      max: 1,
      candidateDefIds: shuf.items.slice(0, 3),
    };
  }

  // Apply Turn-1 boss hand tags (CloseAI Paid Trial & HAL-9000 Chip 1 Door Lock)
  applyTurnStartBossHandTagsMut(battle, player);

  player.turnStartSnapshot = {
    hp: player.hp,
    energy: player.energy,
    hand: player.hand.map((c) => ({ ...c })),
  };
  if (hasActiveRelic(player, 'cp_ko_takeback') && !player.koTakebackUsed) {
    next.koTakebackSnapshot = cloneBattleWithoutSnapshots(next);
  }

  if (player.powers.riceTurnStartCount > 0) {
    addWhiteRiceTokensMut(next, player, player.powers.riceTurnStartCount);
  }

  if (player.powers.turnStartOpenSource > 0) {
    openSourceHandMut(next, player, player.powers.turnStartOpenSource);
  }

  player.counters.inEnemyPhase = 0;
  next.log.push(`—— 第 ${next.turn} 回合：算力恢复至 ${player.energy}/${player.maxEnergy} ——`);
  return next;
}

/** Pure wrapper: applies one element to a living enemy and resolves pairwise reactions. */
export function applyElementToEnemy(
  battle: BattleState,
  enemyUid: string,
  element: ElementType,
  value = 2
): BattleState {
  return applyElementSequenceToEnemy(battle, enemyUid, [{ element, value }]);
}

/** Pure wrapper: applies an ordered batch of elements (reaction order) to a living enemy. */
export function applyElementSequenceToEnemy(
  battle: BattleState,
  enemyUid: string,
  sequence: Array<{ element: ElementType; value?: number }>
): BattleState {
  if (battle.status !== 'ongoing') return battle;
  const next = cloneBattle(battle);
  const enemy = next.enemies.find((e) => e.uid === enemyUid && e.alive);
  if (enemy) {
    applyElementSequenceToEnemyMut(next, enemy, sequence);
  }
  checkBattleStatusMut(next);
  return next;
}

/**
 * Full synchronous End Turn helper (exact deterministic composition of the 3 turn phases).
 */
export function endPlayerTurn(battle: BattleState): BattleState {
  if (battle.status !== 'ongoing' || battle.pendingHandChoice) return battle;
  let cur = beginEndPlayerTurnPhase(battle);
  const allEvents = [...cur.events];
  const allTransfers = [...cur.cardTransfers];
  const allRelicTriggers = [...(cur.relicTriggers ?? [])];

  if (cur.status === 'ongoing') {
    const enemyUids = cur.enemies.filter((e) => e.alive).map((e) => e.uid);
    for (const uid of enemyUids) {
      if (cur.status !== 'ongoing') break;
      cur = resolveSingleEnemyTurn(cur, uid);
      allEvents.push(...cur.events);
      allTransfers.push(...cur.cardTransfers);
      allRelicTriggers.push(...(cur.relicTriggers ?? []));
    }
  }

  if (cur.status === 'ongoing') {
    cur = startNextPlayerTurn(cur);
    allEvents.push(...cur.events);
    allTransfers.push(...cur.cardTransfers);
    allRelicTriggers.push(...(cur.relicTriggers ?? []));
  }

  return {
    ...cur,
    events: allEvents,
    cardTransfers: allTransfers,
    relicTriggers: allRelicTriggers,
  };
}

// =====================================================================
// MULTI-PLAYER CO-OP HELPERS (2–4P simultaneous real-time turns)
// =====================================================================

function withPlayerAtSlotZero<T>(
  battle: BattleState,
  playerIndex: number,
  fn: (b: BattleState) => { battle: BattleState; result: T }
): { battle: BattleState; result: T } {
  if (playerIndex <= 0 || playerIndex >= battle.players.length) {
    return fn(battle);
  }
  const swappedPlayers = [...battle.players];
  [swappedPlayers[0], swappedPlayers[playerIndex]] = [
    swappedPlayers[playerIndex],
    swappedPlayers[0],
  ];
  const { battle: after, result } = fn({ ...battle, players: swappedPlayers });
  const restoredPlayers = [...after.players];
  [restoredPlayers[0], restoredPlayers[playerIndex]] = [
    restoredPlayers[playerIndex],
    restoredPlayers[0],
  ];
  return {
    battle: { ...after, players: restoredPlayers },
    result,
  };
}

export function rollCoopEnemyTargets(battle: BattleState): BattleState {
  const aliveIndices = battle.players
    .map((p, idx) => (p.hp > 0 ? idx : -1))
    .filter((idx) => idx >= 0);
  if (aliveIndices.length === 0) return battle;

  let s = battle.rngState >>> 0 || 1337;
  const targets: Record<string, number | 'all'> = {};
  for (const enemy of battle.enemies) {
    if (!enemy.alive || enemy.escaped) continue;
    const isMulti =
      enemy.currentIntent.type === 'multi_attack' ||
      enemy.currentIntent.type === 'invincible_wave' ||
      (enemy.tier === 'boss' && enemy.intentIndex % 2 === 1);
    if (isMulti && aliveIndices.length >= 2) {
      targets[enemy.uid] = 'all';
    } else {
      const pick = pickOneDeterministic(aliveIndices, s);
      s = pick.state;
      targets[enemy.uid] = pick.item;
    }
  }
  return { ...battle, rngState: s, coopEnemyTargets: targets };
}

export interface StartCoopBattleParams {
  seed: number;
  rngState: number;
  act?: ActNumber;
  loop?: number;
  floor?: number;
  nodeType: 'battle' | 'elite' | 'boss';
  hpScale: number;
  enemyDefIds: string[];
  players: Array<{
    playerId: string;
    name: string;
    characterId: PlayableCharacterId;
    hp: number;
    maxHp: number;
    baseEnergy: number;
    deck: CardInstance[];
    relics: string[];
    exhaustedRelics?: string[];
    relicCharges?: Record<string, number>;
  }>;
}

export function startCoopBattle(params: StartCoopBattleParams): BattleState {
  if (params.players.length === 0) {
    throw new Error('startCoopBattle requires at least 1 player');
  }
  let curRng = params.rngState;
  const playerStates: PlayerState[] = [];
  const allRelicTriggers: RelicTriggerEvent[] = [];
  let baseBattle: BattleState | null = null;

  for (let i = 0; i < params.players.length; i++) {
    const spec = params.players[i];
    const single = startBattle({
      seed: params.seed + i * 7919,
      rngState: curRng,
      act: params.act,
      loop: params.loop,
      floor: params.floor,
      nodeType: params.nodeType,
      characterId: spec.characterId,
      hp: Math.max(1, spec.hp),
      maxHp: spec.maxHp,
      baseEnergy: spec.baseEnergy,
      deck: spec.deck,
      relics: spec.relics,
      exhaustedRelics: spec.exhaustedRelics,
      relicCharges: spec.relicCharges,
      enemyDefIds: params.enemyDefIds,
    });
    curRng = single.rngState;
    for (const tr of single.relicTriggers ?? []) {
      allRelicTriggers.push({ ...tr, id: tr.id + i * 100000, playerId: spec.playerId });
    }
    const p: PlayerState = {
      ...single.players[0],
      id: spec.playerId,
      name: spec.name,
    };
    playerStates.push(p);
    if (!baseBattle) baseBattle = single;
  }

  const base = baseBattle!;
  const scale = Math.max(1, params.hpScale);
  const scaledEnemies = base.enemies.map((e) => {
    const scaledMaxHp = Math.max(1, Math.round(e.maxHp * scale));
    const scaledBlock = Math.round(e.block * Math.min(2.0, 1 + (scale - 1) * 0.45));
    return {
      ...e,
      maxHp: scaledMaxHp,
      hp: scaledMaxHp,
      block: scaledBlock,
    };
  });

  const coopBattle: BattleState = {
    ...base,
    rngState: curRng,
    players: playerStates,
    enemies: scaledEnemies,
    relicTriggers: allRelicTriggers,
    coopHpScale: scale,
    coopEndedTurn: {},
    coopAssistUsed: {},
  };
  return rollCoopEnemyTargets(coopBattle);
}

export function canPlayCardForPlayer(
  battle: BattleState,
  playerIndex: number,
  cardUid: string
): boolean {
  const player = battle.players[playerIndex];
  if (!player || player.hp <= 0) return false;
  return withPlayerAtSlotZero(battle, playerIndex, (b) => ({
    battle: b,
    result: canPlayCard(b, cardUid),
  })).result;
}

export function playCardForPlayer(
  battle: BattleState,
  playerIndex: number,
  cardUid: string,
  targetEnemyUid?: string,
  targetAllySlot?: number,
  targetAssistantSlot?: number
): ReturnType<typeof playCard> {
  const player = battle.players[playerIndex];
  if (!player || player.hp <= 0 || battle.status !== 'ongoing') {
    return { battle, played: false, damageDealt: 0 };
  }
  const targetAllyId =
    targetAllySlot !== undefined ? battle.players[targetAllySlot]?.id : undefined;
  const { battle: restoredBattle, result } = withPlayerAtSlotZero(battle, playerIndex, (b) => {
    const res = playCard(b, cardUid, targetEnemyUid, { targetAllyId, targetAssistantSlot });
    return { battle: res.battle, result: res };
  });
  return { ...result, battle: restoredBattle };
}

export function resolvePendingHandChoiceForPlayer(
  battle: BattleState,
  playerIndex: number,
  selectedUids: string[]
): ReturnType<typeof resolvePendingHandChoice> {
  const { battle: restoredBattle, result } = withPlayerAtSlotZero(battle, playerIndex, (b) => {
    const res = resolvePendingHandChoice(b, selectedUids);
    return { battle: res.battle, result: res };
  });
  return { ...result, battle: restoredBattle };
}

export function assistCoopAlly(
  battle: BattleState,
  fromIndex: number,
  toIndex: number
): { ok: boolean; battle: BattleState } {
  if (battle.status !== 'ongoing' || fromIndex === toIndex) {
    return { ok: false, battle };
  }
  const src = battle.players[fromIndex];
  const dst = battle.players[toIndex];
  if (!src || !dst || src.hp <= 0 || dst.hp <= 0) {
    return { ok: false, battle };
  }
  if (src.energy < 1 || battle.coopAssistUsed?.[fromIndex]) {
    return { ok: false, battle };
  }
  const nextPlayers = battle.players.map((p, idx) => {
    if (idx === fromIndex) return { ...p, energy: p.energy - 1 };
    if (idx === toIndex) return { ...p, block: p.block + 8 };
    return p;
  });
  const next: BattleState = {
    ...battle,
    players: nextPlayers,
    coopAssistUsed: { ...(battle.coopAssistUsed ?? {}), [fromIndex]: true },
    nextEventId: battle.nextEventId + 1,
    events: [
      ...battle.events,
      {
        id: battle.nextEventId,
        target: dst.id,
        kind: 'block',
        text: '援护 +8',
      },
    ],
    log: [...battle.log, `【${src.name}】援护了【${dst.name}】（+8 护甲）！`],
  };
  return { ok: true, battle: next };
}

export function rebootCoopAlly(
  battle: BattleState,
  fromIndex: number,
  toIndex: number
): { ok: boolean; battle: BattleState } {
  if (battle.status !== 'ongoing' || fromIndex === toIndex) {
    return { ok: false, battle };
  }
  const src = battle.players[fromIndex];
  const dst = battle.players[toIndex];
  if (!src || !dst || src.hp <= 0 || dst.hp > 0) {
    return { ok: false, battle };
  }
  if (src.energy < 2) {
    return { ok: false, battle };
  }
  const reviveHp = Math.max(1, Math.round(dst.maxHp * 0.3));
  const nextPlayers = battle.players.map((p, idx) => {
    if (idx === fromIndex) return { ...p, energy: p.energy - 2 };
    if (idx === toIndex) return { ...p, hp: reviveHp, block: 6 };
    return p;
  });
  const next: BattleState = {
    ...battle,
    players: nextPlayers,
    nextEventId: battle.nextEventId + 1,
    events: [
      ...battle.events,
      {
        id: battle.nextEventId,
        target: dst.id,
        kind: 'heal',
        text: `热重启 +${reviveHp}`,
      },
    ],
    log: [...battle.log, `【${src.name}】耗费 2 算力热重启了【${dst.name}】（恢复 ${reviveHp} 生命 +6 护甲）！`],
  };
  return { ok: true, battle: next };
}

export function resolveCoopEnemyPhase(battle: BattleState): BattleState {
  if (battle.status !== 'ongoing') return battle;
  let cur: BattleState = {
    ...battle,
    events: [],
    cardTransfers: [],
    relicTriggers: [],
    pendingHandChoice: null,
  };

  for (let i = 0; i < cur.players.length; i++) {
    if (cur.players[i].hp <= 0) continue;
    cur = withPlayerAtSlotZero(cur, i, (b) => {
      const after = beginEndPlayerTurnPhase(b);
      return { battle: after, result: null };
    }).battle;
  }

  const enemyUids = cur.enemies.filter((e) => e.alive && !e.escaped).map((e) => e.uid);
  const targets = cur.coopEnemyTargets ?? {};

  for (const uid of enemyUids) {
    if (cur.status !== 'ongoing') break;
    const assigned = targets[uid];
    const aliveIndices = cur.players
      .map((p, idx) => (p.hp > 0 ? idx : -1))
      .filter((idx) => idx >= 0);
    if (aliveIndices.length === 0) break;

    if (assigned === 'all') {
      const enemySnap = cur.enemies.find((e) => e.uid === uid);
      if (!enemySnap || !enemySnap.alive) continue;
      for (const pIdx of aliveIndices) {
        if (cur.status !== 'ongoing') break;
        const beforeIdx = enemySnap.intentIndex;
        const beforeIntent = enemySnap.currentIntent;
        cur = withPlayerAtSlotZero(cur, pIdx, (b) => {
          const after = resolveSingleEnemyTurn(b, uid);
          return { battle: after, result: null };
        }).battle;
        if (pIdx !== aliveIndices[aliveIndices.length - 1]) {
          cur = {
            ...cur,
            enemies: cur.enemies.map((e) =>
              e.uid === uid
                ? { ...e, intentIndex: beforeIdx, currentIntent: beforeIntent }
                : e
            ),
          };
        }
      }
    } else {
      const targetIdx =
        typeof assigned === 'number' && cur.players[assigned]?.hp > 0
          ? assigned
          : aliveIndices[0];
      cur = withPlayerAtSlotZero(cur, targetIdx, (b) => {
        const after = resolveSingleEnemyTurn(b, uid);
        return { battle: after, result: null };
      }).battle;
    }
  }

  if (cur.status === 'ongoing' && cur.players.every((p) => p.hp <= 0)) {
    cur = {
      ...cur,
      status: 'defeat',
      pendingHandChoice: null,
      log: [...cur.log, '全员阵亡，本次推演中止。'],
    };
  }

  if (cur.status === 'ongoing') {
    const baseTurn = cur.turn;
    for (let i = 0; i < cur.players.length; i++) {
      if (cur.players[i].hp <= 0) continue;
      cur = withPlayerAtSlotZero(cur, i, (b) => {
        const after = startNextPlayerTurn({ ...b, turn: baseTurn });
        return { battle: after, result: null };
      }).battle;
    }
    cur = {
      ...cur,
      turn: baseTurn + 1,
      coopEndedTurn: {},
      coopAssistUsed: {},
    };
    cur = rollCoopEnemyTargets(cur);
  }

  return cur;
}

export function canTriggerTenuki(battle: BattleState): boolean {
  if (battle.status !== 'ongoing' || battle.pendingHandChoice) return false;
  const p = battle.players[0];
  return hasActiveRelic(p, 'cp_tenuki') && !p.tenukiUsed && p.cardsPlayedThisTurn === 0;
}

/** Tenuki (`cp_tenuki`): 1/battle (before playing any card this turn) end turn immediately for +2 Compute, +2 draw, 1st card double next turn. */
export function triggerTenuki(battle: BattleState): BattleState {
  if (!canTriggerTenuki(battle)) return battle;
  const marked = cloneBattle(battle);
  marked.players[0].tenukiUsed = true;
  marked.players[0].tenukiPendingNextTurn = true;
  addRelicTrigger(marked, marked.players[0], 'cp_tenuki');
  addEvent(marked, 'player', 'spark', '脱先！下回合抢占先机');
  marked.log.push('发动【脱先】：立即结束本回合，下回合 +2 算力、+2 抽牌、首牌触发两次！');
  return endPlayerTurn(marked);
}

/** Ko Takeback (`cp_ko_takeback`): 1/battle roll back entire battle to start of current turn and gain +1 Compute this turn. */
export function triggerKoTakeback(battle: BattleState): BattleState {
  if (battle.status !== 'ongoing' || !battle.koTakebackSnapshot) return battle;
  const p = battle.players[0];
  if (!hasActiveRelic(p, 'cp_ko_takeback') || p.koTakebackUsed) return battle;
  const restored = cloneBattleWithoutSnapshots(battle.koTakebackSnapshot);
  restored.players[0].koTakebackUsed = true;
  restored.players[0].energy += 1;
  restored.koTakebackSnapshot = null;
  addRelicTrigger(restored, restored.players[0], 'cp_ko_takeback');
  addEvent(restored, 'player', 'spark', '悔棋！已回滚至本回合开始 (+1算力)');
  restored.log.push('发动【悔棋】：战场已完整回滚至本回合开始时，本回合额外获得 +1 算力！');
  return restored;
}

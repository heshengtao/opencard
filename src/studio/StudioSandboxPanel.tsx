import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  Award,
  BookOpen,
  Flame,
  Map as MapIcon,
  Package,
  Play,
  RefreshCw,
  ScrollText,
  Store,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { BattleScreen } from '../components/BattleScreen';
import { CampScreen } from '../components/CampScreen';
import { CharacterSelectScreen } from '../components/CharacterSelectScreen';
import { CheckpointScreen } from '../components/CheckpointScreen';
import { EventScreen } from '../components/EventScreen';
import { KnowledgeBaseScreen } from '../components/KnowledgeBaseScreen';
import { MapScreen } from '../components/MapScreen';
import { RewardModal } from '../components/RewardModal';
import { ResourceFxOverlay, RunChangeToastOverlay } from '../components/RunChangeToastOverlay';
import { RunEndScreen } from '../components/RunEndScreen';
import { ShopScreen } from '../components/ShopScreen';
import { TreasureScreen } from '../components/TreasureScreen';
import { useRunChangeEffects } from '../components/useRunChangeEffects';
import { startBattle } from '../engine/battle';
import { CARDS, GIFT_CARD_IDS, MYTHIC_CARD_IDS } from '../engine/data/cards';
import { ENEMIES } from '../engine/data/enemies';
import { EVENTS } from '../engine/data/events';
import { RELICS } from '../engine/data/relics';
import { generateActMap, hasUnavoidableMidNode } from '../engine/map';
import {
  buyShopCard,
  buyShopGiftCard,
  buyShopRelic,
  campDraftCard,
  campRest,
  campUpgradeCard,
  campPruneCard,
  chooseCheckpointOption,
  chooseEventOption,
  claimRewardRelic,
  createInitialRun,
  enterMapNode,
  openTreasureChest,
  pickRewardCard,
  purgeShopCard,
  rerollRewardCards,
  runBeginEndTurn,
  runEndTurn,
  runFinishEnemyPhaseToNextTurn,
  runPlayCard,
  createActiveEventForRun,
  runResolvePendingHandChoice,
  runStepEnemyTurn,
  skipRewardCards,
} from '../engine/run';
import type { CardInstance, CharacterId, RunState } from '../engine/types';
import { StudioCardTestDrawer } from './StudioCardTestDrawer';
import type { StudioEnemySpec, StudioEventSpec } from './StudioEnemyEventEditors';

export type SandboxMode =
  | { kind: 'battle'; run: RunState; label: string; openCardLab?: boolean }
  | { kind: 'checkpoint'; run: RunState; seed: number }
  | { kind: 'event'; run: RunState; label: string }
  | { kind: 'shop'; run: RunState }
  | { kind: 'treasure'; run: RunState }
  | { kind: 'camp'; run: RunState }
  | { kind: 'map'; run: RunState; seed: number }
  | { kind: 'reward'; run: RunState }
  | { kind: 'select' }
  | { kind: 'knowledge' }
  | { kind: 'victory'; run: RunState }
  | { kind: 'defeat'; run: RunState };

const HAND_PRESETS: Record<
  string,
  {
    label: string;
    desc: string;
    energy: number;
    cards: Array<{
      defId: string;
      upgraded?: boolean;
      openSourced?: boolean;
      tempCostOverride?: number;
    }>;
  }
> = {
  zero_barrage_test: {
    label: '免费额度狂轰 + 减费0费专项测试',
    desc: '起手含免费额度狂轰、天然0费牌、已减费到0费的鲸跃、本地一键部署（1费变0费）与深潜，一键验证全部 0 费触发。',
    energy: 9,
    cards: [
      { defId: 'ds_zero_ping_power' },
      { defId: 'ds_rice_bowl' },
      { defId: 'ds_whale_leap', tempCostOverride: 0 },
      { defId: 'ds_local_deploy' },
      { defId: 'ds_deep_dive' },
      { defId: 'ds_open_readme' },
    ],
  },
  open_source_test: {
    label: '开源单次 + 开源宣言测试',
    desc: '起手含已开源卡牌、MIT 开源协议、开源普罗米修斯与开源宣言+，一键验证单次消耗与常驻开源状态区。',
    energy: 8,
    cards: [
      { defId: 'ds_whale_leap', openSourced: true },
      { defId: 'ds_mit_license' },
      { defId: 'ds_prometheus' },
      { defId: 'ds_open_manifesto', upgraded: true },
      { defId: 'ds_deep_dive' },
    ],
  },
  powers_test: {
    label: '能力牌全套 + 状态栏悬停',
    desc: '起手 4 张核心能力牌 + 0 费牌，测试友方状态栏黑金能力标志与悬停实时效果。',
    energy: 8,
    cards: [
      { defId: 'ds_zero_ping_power' },
      { defId: 'ds_r1_zero_mode' },
      { defId: 'ds_background_cluster' },
      { defId: 'ds_open_manifesto', upgraded: true },
      { defId: 'ds_cheap_api' },
    ],
  },
  burst_combo: {
    label: '深思 + 0 费爆发连招',
    desc: '本地一键部署 + 归零坍缩 + 全民挤爆服务器 + 等等，我再想想 + Root 最高权限+。',
    energy: 6,
    cards: [
      { defId: 'ds_local_deploy' },
      { defId: 'ds_cheap_api' },
      { defId: 'ds_zero_collapse' },
      { defId: 'ds_super_busy_nova' },
      { defId: 'ds_long_chain_scale' },
      { defId: 'neu_root_override', upgraded: true },
    ],
  },
  mythic_test: {
    label: '神话卡实战测试',
    desc: '起手 6 张代表性神话超模卡与 6 点算力，直接测试先民神话卡效果与视觉表现。',
    energy: 6,
    cards: [
      { defId: 'myth_agi_singularity' },
      { defId: 'myth_attention_origin' },
      { defId: 'myth_turing_pass' },
      { defId: 'myth_zero_shot_god' },
      { defId: 'myth_move_37' },
      { defId: 'myth_scaling_emergence' },
    ],
  },
  gift_test: {
    label: '礼品卡测试',
    desc: '起手多张一次性礼品卡与 4 点算力，验证新卡面、插图与打出移除规则。',
    energy: 4,
    cards: [
      { defId: 'gift_game_topup' },
      { defId: 'gift_supermarket' },
      { defId: 'gift_quota_reset' },
      { defId: 'gift_closure_order' },
      { defId: 'gift_self_defense' },
      { defId: 'gift_repost_like' },
    ],
  },
  starter: {
    label: '标准初始卡组',
    desc: '使用 DeepSeek 娘原始 10 张初始卡组与 3/3 算力进行原汁原味对局测试。',
    energy: 3,
    cards: [],
  },
};

export function buildBattleSandboxRun(
  enemyIds: string[],
  presetKey: string,
  relicIds: string[],
  customEnemyOverride?: StudioEnemySpec,
  extraCardIds: string[] = []
): RunState {
  const firstDef = customEnemyOverride ?? ENEMIES[enemyIds[0]] ?? ENEMIES.semantic_grimoire;
  const nodeType: 'battle' | 'elite' | 'boss' =
    firstDef.tier === 'boss' ? 'boss' : firstDef.tier === 'elite' ? 'elite' : 'battle';
  const base = createInitialRun('deepseek', 2026);
  const preset = HAND_PRESETS[presetKey] ?? HAND_PRESETS.open_source_test;

  const b = startBattle({
    seed: 2026,
    rngState: 2026,
    floor: nodeType === 'boss' ? 15 : nodeType === 'elite' ? 7 : 1,
    nodeType,
    characterId: 'deepseek',
    hp: 76,
    maxHp: 76,
    baseEnergy: preset.energy,
    deck: base.deck,
    relics: relicIds.length > 0 ? relicIds : base.relics,
    enemyDefIds: enemyIds,
  });

  // Apply live Studio enemy overrides (HP/name/sprite/arenaBg/intents) so designers test edits instantly!
  if (customEnemyOverride && b.enemies[0]) {
    b.enemies[0] = {
      ...b.enemies[0],
      name: customEnemyOverride.name,
      title: customEnemyOverride.title,
      hp: customEnemyOverride.maxHp,
      maxHp: customEnemyOverride.maxHp,
      tier: customEnemyOverride.tier,
      sprite: customEnemyOverride.sprite,
      currentIntent: { ...(customEnemyOverride.intents[0] ?? b.enemies[0].currentIntent) },
    };
    if (customEnemyOverride.arenaBg) {
      b.stageBg = customEnemyOverride.arenaBg;
    }
  }

  const combinedCards: Array<{
    defId: string;
    upgraded?: boolean;
    openSourced?: boolean;
    tempCostOverride?: number;
  }> = [
    ...preset.cards,
    ...extraCardIds.map((defId) => ({ defId })),
  ];
  if (combinedCards.length > 0) {
    const hand: CardInstance[] = combinedCards.map((c, idx) => ({
      uid: `sb_${idx + 1}`,
      defId: c.defId,
      upgraded: Boolean(c.upgraded),
      openSourced: Boolean(c.openSourced),
      tempCostOverride: c.tempCostOverride,
    }));
    b.players[0].hand = hand;
    b.players[0].energy = preset.energy;
    b.players[0].maxEnergy = preset.energy;
  }

  return {
    ...base,
    floor: nodeType === 'boss' ? 15 : nodeType === 'elite' ? 7 : 1,
    relics: b.players[0].relics,
    phase: 'battle',
    battle: b,
  };
}

/** Builds a clean 999 HP dummy battle room optimized for testing any single card & combos. */
export function buildCardLabSandboxRun(cardDefId?: string): RunState {
  const base = createInitialRun('deepseek', 2026);
  const b = startBattle({
    seed: 2026,
    rngState: 2026,
    floor: 1,
    nodeType: 'battle',
    characterId: 'deepseek',
    hp: 80,
    maxHp: 80,
    baseEnergy: 9,
    deck: base.deck,
    relics: [],
    enemyDefIds: ['token_thief'],
  });
  b.enemies = b.enemies.map((e) => ({
    ...e,
    name: '测试木桩',
    title: 'TEST DUMMY',
    hp: 999,
    maxHp: 999,
    block: 0,
    traits: [],
    currentIntent: { type: 'defend', value: 0, label: '原地待机' },
  }));

  const hand: CardInstance[] = [];
  if (cardDefId && CARDS[cardDefId]) {
    hand.push({ uid: 'lab_main', defId: cardDefId, upgraded: false });
    if (CARDS[cardDefId].upgrade) {
      hand.push({ uid: 'lab_main_up', defId: cardDefId, upgraded: true });
    }
    if (cardDefId !== 'ds_rice_bowl') {
      hand.push({ uid: 'lab_helper_zero', defId: 'ds_rice_bowl', upgraded: false });
    }
    if (cardDefId !== 'ds_whale_leap') {
      hand.push({
        uid: 'lab_helper_disc',
        defId: 'ds_whale_leap',
        upgraded: false,
        tempCostOverride: 0,
      });
    }
  } else {
    hand.push(
      { uid: 'lab_1', defId: 'ds_zero_ping_power', upgraded: false },
      { uid: 'lab_2', defId: 'ds_rice_bowl', upgraded: false },
      { uid: 'lab_3', defId: 'ds_whale_leap', upgraded: false, tempCostOverride: 0 },
      { uid: 'lab_4', defId: 'ds_local_deploy', upgraded: false }
    );
  }
  b.players[0].hand = hand;
  b.players[0].energy = 9;
  b.players[0].maxEnergy = 9;
  return {
    ...base,
    floor: 1,
    relics: [],
    phase: 'battle',
    battle: b,
  };
}

export function buildEventSandboxRun(eventId: string): RunState {
  const base = createInitialRun('deepseek', 2026);
  const seeded: RunState = {
    ...base,
    floor: 6,
    gold: 165,
    hp: 58,
    phase: 'event',
  };
  const created = createActiveEventForRun(seeded, eventId);
  return {
    ...seeded,
    rngState: created.rngState,
    activeEvent: created.activeEvent,
  };
}

export function StudioSandboxPanel({
  enemies,
  events,
  activeSandbox,
  onLaunch,
  onClose,
}: {
  enemies: StudioEnemySpec[];
  events: StudioEventSpec[];
  activeSandbox: SandboxMode | null;
  onLaunch: Dispatch<SetStateAction<SandboxMode | null>>;
  onClose: () => void;
}) {
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>(enemies[0]?.id ?? 'boss_429');
  const [secondEnemyId, setSecondEnemyId] = useState<string>('');
  const [presetKey, setPresetKey] = useState<string>('open_source_test');
  const [selectedRelics, setSelectedRelics] = useState<string[]>(['deep_weights', 'think_crystal']);
  const [extraHandCards, setExtraHandCards] = useState<string[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? EVENTS[0].id);
  const [mapSeed, setMapSeed] = useState<number>(2026);
  const [selChar, setSelChar] = useState<CharacterId>('deepseek');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const { toastBatch, dismissToastBatch, resourceFxList, removeResourceFx } =
    useRunChangeEffects(activeSandbox && 'run' in activeSandbox ? activeSandbox.run : null);

  const mapPreview = generateActMap(mapSeed);
  const mapCounts = mapPreview.reduce<Record<string, number>>((acc, n) => {
    acc[n.type] = (acc[n.type] ?? 0) + 1;
    return acc;
  }, {});
  const totalNonBoss = mapPreview.filter((n) => n.floor >= 2 && n.floor <= 13 && n.floor !== 8).length;
  const eventPct = totalNonBoss > 0 ? Math.round(((mapCounts.event ?? 0) / totalNonBoss) * 100) : 0;

  const launchShop = () => {
    const base = createInitialRun('deepseek', 2026);
    onLaunch({
      kind: 'shop',
      run: {
        ...base,
        floor: 6,
        gold: 500,
        phase: 'shop',
        shop: {
          cards: [
            { id: 'sc_0', defId: 'ds_token_stream', price: 45, sold: false },
            { id: 'sc_1', defId: 'ds_fp8_quant', price: 65, sold: false },
            { id: 'sc_2', defId: 'ds_background_cluster', price: 95, sold: false },
            { id: 'sc_3', defId: 'ds_r1_zero_mode', price: 135, sold: false },
            { id: 'sc_4', defId: 'ds_prometheus', price: 135, sold: false },
          ],
          giftCards: [
            { id: 'sg_0', defId: 'gift_game_topup', price: 55, sold: false },
            { id: 'sg_1', defId: 'gift_supermarket', price: 75, sold: false },
          ],
          relics: [
            { id: 'sr_0', relicId: 'vip_api_key', price: 120, sold: false },
            { id: 'sr_1', relicId: 'think_crystal', price: 135, sold: false },
            { id: 'sr_2', relicId: 'r1_full_weights', price: 150, sold: false },
            { id: 'sr_3', relicId: 'deep_weights', price: 95, sold: false },
          ],
          purgePrice: 50,
          purgeUsed: false,
        },
      },
    });
  };

  const launchTreasure = () => {
    const base = createInitialRun('deepseek', 2026);
    onLaunch({
      kind: 'treasure',
      run: {
        ...base,
        floor: 8,
        gold: 120,
        phase: 'treasure',
        treasure: { opened: false, relicId: 'zero_capacitor', gold: 48 },
      },
    });
  };

  const launchCamp = () => {
    const base = createInitialRun('deepseek', 2026);
    onLaunch({
      kind: 'camp',
      run: { ...base, floor: 9, hp: 52, gold: 140, phase: 'camp', campDone: false },
    });
  };

  const launchCheckpoint = (seedVal = mapSeed) => {
    const base = createInitialRun('deepseek', seedVal);
    const entered = enterMapNode(base, 'f0_c0');
    onLaunch({
      kind: 'checkpoint',
      seed: seedVal,
      run: entered,
    });
  };

  const launchReward = () => {
    const base = createInitialRun('deepseek', 2026);
    onLaunch({
      kind: 'reward',
      run: {
        ...base,
        floor: 7,
        gold: 120,
        phase: 'reward',
        reward: {
          gold: 58,
          goldClaimed: false,
          cardChoices: ['ds_r1_zero_mode', 'ds_prometheus', 'ds_zero_collapse'],
          cardClaimed: false,
          relicId: 'mit_scroll',
          relicClaimed: false,
          rerollUsed: false,
        },
      },
    });
  };

  // ==================== FULL-SCREEN LIVE INTERACTIVE SANDBOX OVERLAY ====================
  if (activeSandbox) {
    const updateRun = (updater: (r: RunState) => RunState) => {
      onLaunch((prev) =>
        prev && 'run' in prev ? ({ ...prev, run: updater(prev.run) } as SandboxMode) : prev
      );
    };

    return (
      <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#F5EFE0]">
        {/* Compact floating Studio Sandbox toolbar positioned cleanly below top HUD bar so it never blocks plugins! */}
        <div className="fixed right-5 top-[62px] z-[80] flex items-center gap-2 border-[1.6px] border-[#181A1F] bg-[#181A1F]/95 px-3.5 py-1.5 text-[11px] font-bold text-[#FFFDF8] shadow-xl">
          <span className="h-2 w-2 bg-[#F0BE00]" />
          <span className="font-mono-ui text-[#F0BE00]">STUDIO SANDBOX</span>
          <span className="text-[#FFFDF8]/70">·</span>
          <span>
            {activeSandbox.kind === 'battle'
              ? activeSandbox.label
              : activeSandbox.kind === 'event'
                ? activeSandbox.label
                : activeSandbox.kind.toUpperCase()}
          </span>
          {activeSandbox.kind === 'treasure' && (
            <button
              onClick={launchTreasure}
              className="ml-1 cursor-pointer border border-[#F0BE00]/50 px-2 py-0.5 text-[10px] text-[#F0BE00] hover:bg-[#F0BE00] hover:text-[#181A1F]"
            >
              重置宝箱
            </button>
          )}
          {activeSandbox.kind === 'checkpoint' && (
            <button
              onClick={() => launchCheckpoint(Math.floor(Math.random() * 999999) + 1)}
              className="ml-1 cursor-pointer border border-[#F0BE00]/50 px-2 py-0.5 text-[10px] text-[#F0BE00] hover:bg-[#F0BE00] hover:text-[#181A1F]"
            >
              换先民 / 重掷三选一
            </button>
          )}
          {activeSandbox.kind === 'battle' && (
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className={`ml-1 cursor-pointer border px-2 py-0.5 text-[10px] font-black ${
                drawerOpen
                  ? 'border-[#F0BE00] bg-[#F0BE00] text-[#181A1F]'
                  : 'border-[#F0BE00]/60 text-[#F0BE00] hover:bg-[#F0BE00] hover:text-[#181A1F]'
              }`}
            >
              {drawerOpen ? '隐藏测试台' : '卡牌测试台'}
            </button>
          )}
          <button
            onClick={onClose}
            className="ml-2 flex cursor-pointer items-center gap-1 bg-[#E04832] px-2.5 py-0.5 text-[10.5px] font-black text-[#FFFFFF] hover:brightness-110"
          >
            <X size={12} /> 返回工作台
          </button>
        </div>

        {activeSandbox.kind === 'battle' && drawerOpen && (
          <StudioCardTestDrawer
            run={activeSandbox.run}
            onUpdateRun={updateRun}
            onResetBattle={() => {
              onLaunch({
                kind: 'battle',
                run: buildCardLabSandboxRun(),
                label: '卡牌实测实验室',
                openCardLab: true,
              });
            }}
            onClose={() => setDrawerOpen(false)}
          />
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {activeSandbox.kind === 'battle' && activeSandbox.run.battle && (
            <BattleScreen
              run={activeSandbox.run}
              battle={activeSandbox.run.battle}
              fullDeck={activeSandbox.run.deck}
              floor={activeSandbox.run.floor}
              gold={activeSandbox.run.gold}
              onPlayCard={(uid, target) => updateRun((r) => runPlayCard(r, uid, target))}
              onResolveHandChoice={(uids) => updateRun((r) => runResolvePendingHandChoice(r, uids))}
              onEndTurn={() => updateRun((r) => runEndTurn(r))}
              onBeginEndTurn={() => updateRun((r) => runBeginEndTurn(r))}
              onStepEnemyTurn={(enemyUid) => updateRun((r) => runStepEnemyTurn(r, enemyUid))}
              onFinishEnemyPhase={() => updateRun((r) => runFinishEnemyPhaseToNextTurn(r))}
              onReturnHome={onClose}
              onRestartRun={() => {
                const enc = secondEnemyId ? [selectedEnemyId, secondEnemyId] : [selectedEnemyId];
                const override = enemies.find((e) => e.id === selectedEnemyId);
                onLaunch({
                  kind: 'battle',
                  run: buildBattleSandboxRun(enc, presetKey, selectedRelics, override, extraHandCards),
                  label: activeSandbox.label,
                });
              }}
            />
          )}
          {activeSandbox.kind === 'checkpoint' && (
            <CheckpointScreen
              run={activeSandbox.run}
              onChoose={(optId, payload) => updateRun((r) => chooseCheckpointOption(r, optId, payload))}
              onLeave={onClose}
            />
          )}
          {activeSandbox.kind === 'event' && (
            <EventScreen
              run={activeSandbox.run}
              onChoose={(cid) => updateRun((r) => chooseEventOption(r, cid))}
              onLeave={onClose}
            />
          )}
          {activeSandbox.kind === 'shop' && (
            <ShopScreen
              run={activeSandbox.run}
              onBuyCard={(id) => updateRun((r) => buyShopCard(r, id))}
              onBuyGift={(id) => updateRun((r) => buyShopGiftCard(r, id))}
              onBuyRelic={(id) => updateRun((r) => buyShopRelic(r, id))}
              onPurgeCard={(uid) => updateRun((r) => purgeShopCard(r, uid))}
              onLeave={onClose}
            />
          )}
          {activeSandbox.kind === 'treasure' && (
            <TreasureScreen
              run={activeSandbox.run}
              onOpenChest={() => updateRun((r) => openTreasureChest(r))}
              onLeave={onClose}
            />
          )}
          {activeSandbox.kind === 'camp' && (
            <CampScreen
              run={activeSandbox.run}
              onRest={() => updateRun((r) => campRest(r))}
              onUpgrade={(uid) => updateRun((r) => campUpgradeCard(r, uid))}
              onPrune={(uid) => updateRun((r) => campPruneCard(r, uid))}
              onDraft={(defId) => updateRun((r) => campDraftCard(r, defId))}
              onLeave={onClose}
            />
          )}
          {activeSandbox.kind === 'map' && (
            <MapScreen
              run={activeSandbox.run}
              previewMode
              onEnterNode={() => {}}
              onOpenDeck={() => {}}
              onGoHome={onClose}
              onOpenSettings={onClose}
              onClosePreview={onClose}
            />
          )}
          {activeSandbox.kind === 'reward' && activeSandbox.run.reward && (
            <RewardModal
              reward={activeSandbox.run.reward}
              gold={activeSandbox.run.gold}
              onClaimRelic={() => updateRun((r) => claimRewardRelic(r))}
              onPickCard={(defId) => updateRun((r) => pickRewardCard(r, defId))}
              onSkipCards={() => updateRun((r) => skipRewardCards(r))}
              onReroll={() => updateRun((r) => rerollRewardCards(r))}
              onContinue={onClose}
            />
          )}
          {activeSandbox.kind === 'select' && (
            <CharacterSelectScreen
              selectedId={selChar}
              onSelect={setSelChar}
              onBack={onClose}
              onStartRun={onClose}
            />
          )}
          {activeSandbox.kind === 'knowledge' && <KnowledgeBaseScreen onBack={onClose} />}
          {activeSandbox.kind === 'victory' && (
            <RunEndScreen
              run={{ ...activeSandbox.run, phase: 'victory' }}
              onRestart={onClose}
              onHome={onClose}
            />
          )}
          {activeSandbox.kind === 'defeat' && (
            <RunEndScreen
              run={{ ...activeSandbox.run, phase: 'defeat' }}
              onRestart={onClose}
              onHome={onClose}
            />
          )}
        </div>
        {toastBatch && (
          <RunChangeToastOverlay batch={toastBatch} onDone={dismissToastBatch} />
        )}
        <ResourceFxOverlay events={resourceFxList} onDone={removeResourceFx} />
      </div>
    );
  }

  // ==================== SANDBOX LAUNCHPAD GRID ====================
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-5">
      {/* 1. Battle Encounter Sandbox (Normal / Elite / Boss) */}
      <div className="border-[1.6px] border-[#181A1F] bg-[#FFFDF8] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181A1F]/14 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center bg-[#E04832] text-[#FFFFFF]">
              <Swords size={18} />
            </span>
            <div>
              <h2 className="text-base font-black">战斗实战沙盒（小怪 / 精英 / BOSS）</h2>
              <p className="text-[11px] text-[#5B606B]">
                自由组合任意怪物 + 预设测试手牌 + 插件，实时加载你在「怪物编辑」里调整的数值与意图！
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-studio-open-card-lab="true"
              onClick={() => {
                setDrawerOpen(true);
                onLaunch({
                  kind: 'battle',
                  run: buildCardLabSandboxRun(),
                  label: '卡牌实测实验室',
                  openCardLab: true,
                });
              }}
              className="flex cursor-pointer items-center gap-2 border border-[#181A1F] bg-[#F0BE00] px-4 py-2.5 text-xs font-black text-[#181A1F] transition-transform hover:-translate-y-0.5"
            >
              <Play size={14} className="fill-current" /> 一键进入卡牌实测实验室
            </button>
            <button
              onClick={() => {
                const enc = secondEnemyId ? [selectedEnemyId, secondEnemyId] : [selectedEnemyId];
                const override = enemies.find((e) => e.id === selectedEnemyId);
                onLaunch({
                  kind: 'battle',
                  run: buildBattleSandboxRun(enc, presetKey, selectedRelics, override, extraHandCards),
                  label: `战斗测试：${override?.name ?? selectedEnemyId}`,
                });
              }}
              className="flex cursor-pointer items-center gap-2 bg-[#181A1F] px-5 py-2.5 text-xs font-black text-[#F0BE00] transition-transform hover:-translate-y-0.5"
            >
              <Play size={14} className="fill-current" /> 启动实战测试
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2 text-xs">
            <label className="flex flex-col gap-1 font-bold">
              主目标怪物 / 精英 / BOSS
              <select
                value={selectedEnemyId}
                onChange={(e) => setSelectedEnemyId(e.target.value)}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-2 font-bold"
              >
                {enemies.map((e) => (
                  <option key={e.id} value={e.id}>
                    [{e.tier.toUpperCase()}] {e.name} (HP {e.maxHp})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 font-bold">
              可选搭档怪物（双怪测试）
              <select
                value={secondEnemyId}
                onChange={(e) => setSecondEnemyId(e.target.value)}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-2"
              >
                <option value="">（单怪出战）</option>
                {enemies.map((e) => (
                  <option key={e.id} value={e.id}>
                    [{e.tier.toUpperCase()}] {e.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2 text-xs">
            <label className="flex flex-col gap-1 font-bold">
              测试手牌与算力预设
              <select
                value={presetKey}
                onChange={(e) => setPresetKey(e.target.value)}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-2 font-bold"
              >
                {Object.entries(HAND_PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="border border-[#181A1F]/14 bg-[#FAF6EC] p-2.5 text-[11px] leading-relaxed text-[#4A4F5A]">
              {HAND_PRESETS[presetKey]?.desc}
            </p>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="font-bold">携带测试插件 ({selectedRelics.length})</div>
            <div className="flex max-h-[110px] flex-wrap gap-1.5 overflow-y-auto border border-[#181A1F]/16 bg-[#FAF6EC] p-2">
              {Object.values(RELICS).map((r) => {
                const on = selectedRelics.includes(r.id);
                return (
                  <button
                    key={r.id}
                    onClick={() =>
                      setSelectedRelics((prev) =>
                        on ? prev.filter((id) => id !== r.id) : [...prev, r.id]
                      )
                    }
                    className={`cursor-pointer border px-2 py-0.5 text-[10.5px] font-bold ${
                      on
                        ? 'border-[#181A1F] bg-[#F0BE00] text-[#181A1F]'
                        : 'border-[#181A1F]/22 bg-[#FFFDF8] text-[#5B606B]'
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quick-append Mythic / Gift cards into starting sandbox hand */}
        <div className="mt-4 space-y-2 border-t border-[#181A1F]/12 pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">
              附加测试手牌（神话 / 礼品卡 · 已选 {extraHandCards.length} 张）
            </span>
            {extraHandCards.length > 0 && (
              <button
                type="button"
                onClick={() => setExtraHandCards([])}
                className="cursor-pointer border border-[#181A1F]/25 px-2 py-0.5 text-[10.5px] font-bold text-[#5B606B] hover:border-[#181A1F] hover:text-[#181A1F]"
              >
                清空附加手牌
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-none border border-[#BE123C]/25 bg-[#FFF1F2]/60 p-2">
            <span className="self-center px-1 font-mono-ui text-[10px] font-black text-[#9F1239]">
              神话:
            </span>
            {MYTHIC_CARD_IDS.map((id) => {
              const def = CARDS[id];
              if (!def) return null;
              const on = extraHandCards.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setExtraHandCards((prev) =>
                      on ? prev.filter((c) => c !== id) : [...prev, id]
                    )
                  }
                  className={`cursor-pointer border px-2 py-0.5 text-[10.5px] font-bold ${
                    on
                      ? 'border-[#9F1239] bg-[#BE123C] text-[#FDE047]'
                      : 'border-[#BE123C]/30 bg-[#FFFDF8] text-[#881337] hover:border-[#BE123C]'
                  }`}
                >
                  {def.name}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1.5 border border-[#0F766E]/25 bg-[#F0FDFA]/70 p-2">
            <span className="self-center px-1 font-mono-ui text-[10px] font-black text-[#0F766E]">
              礼品:
            </span>
            {GIFT_CARD_IDS.map((id) => {
              const def = CARDS[id];
              if (!def) return null;
              const on = extraHandCards.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setExtraHandCards((prev) =>
                      on ? prev.filter((c) => c !== id) : [...prev, id]
                    )
                  }
                  className={`cursor-pointer border px-2 py-0.5 text-[10.5px] font-bold ${
                    on
                      ? 'border-[#0F766E] bg-[#0F766E] text-[#FDE68A]'
                      : 'border-[#0F766E]/30 bg-[#FFFDF8] text-[#115E59] hover:border-[#0F766E]'
                  }`}
                >
                  {def.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. All Room & UI Screens Interactive Sandbox */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Event Screen Tester */}
        <div className="flex flex-col justify-between gap-3 border-[1.5px] border-[#181A1F]/28 bg-[#FFFDF8] p-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-black">
              <ScrollText size={16} className="text-[#0284C7]" />
              <span>事件界面测试 ({events.length} 个事件)</span>
            </div>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="mt-2.5 w-full border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 text-xs font-bold"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  [{ev.code}] {ev.title}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => {
              const ev = events.find((e) => e.id === selectedEventId);
              onLaunch({
                kind: 'event',
                run: buildEventSandboxRun(selectedEventId),
                label: `事件：${ev?.title ?? selectedEventId}`,
              });
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] py-2 text-xs font-black text-[#F0BE00]"
          >
            <Play size={13} className="fill-current" /> 启动事件界面
          </button>
        </div>

        {/* Shop Screen Tester */}
        <div className="flex flex-col justify-between gap-3 border-[1.5px] border-[#181A1F]/28 bg-[#FFFDF8] p-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-black">
              <Store size={16} className="text-[#D97706]" />
              <span>商店界面测试（开源集市）</span>
            </div>
            <p className="mt-2 text-xs text-[#4A4F5A]">
              携带 500 金币进入集市，测试 5 卡展架、插件采购、删牌服务与顶栏交互。
            </p>
          </div>
          <button
            onClick={launchShop}
            className="flex cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] py-2 text-xs font-black text-[#F0BE00]"
          >
            <Play size={13} className="fill-current" /> 启动商店界面
          </button>
        </div>

        {/* Treasure Screen Tester */}
        <div className="flex flex-col justify-between gap-3 border-[1.5px] border-[#181A1F]/28 bg-[#FFFDF8] p-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-black">
              <Package size={16} className="text-[#0D9488]" />
              <span>宝箱界面测试（中场补给舱）</span>
            </div>
            <p className="mt-2 text-xs text-[#4A4F5A]">
              测试第 8 轮中场补给箱开箱交互、免费插件展示与金币发放。
            </p>
          </div>
          <button
            onClick={launchTreasure}
            className="flex cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] py-2 text-xs font-black text-[#F0BE00]"
          >
            <Play size={13} className="fill-current" /> 启动宝箱界面
          </button>
        </div>

        {/* Camp Screen Tester */}
        <div className="flex flex-col justify-between gap-3 border-[1.5px] border-[#181A1F]/28 bg-[#FFFDF8] p-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-black">
              <Flame size={16} className="text-[#E04832]" />
              <span>营地界面测试（权重微调站）</span>
            </div>
            <p className="mt-2 text-xs text-[#4A4F5A]">
              模拟残血（52/76）进入微调站，测试休整校准与 SFT 卡牌精炼升级。
            </p>
          </div>
          <button
            onClick={launchCamp}
            className="flex cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] py-2 text-xs font-black text-[#F0BE00]"
          >
            <Play size={13} className="fill-current" /> 启动营地界面
          </button>
        </div>

        {/* Map Generator & Distribution Tester */}
        <div className="flex flex-col justify-between gap-3 border-[1.5px] border-[#181A1F]/28 bg-[#FFFDF8] p-4">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black">
                <MapIcon size={16} className="text-[#2563EB]" />
                <span>路线图种子与事件占比测试</span>
              </div>
              <button
                onClick={() => setMapSeed(Math.floor(Math.random() * 999999))}
                className="flex cursor-pointer items-center gap-1 border border-[#181A1F]/25 px-2 py-0.5 text-[10px] font-bold hover:bg-[#FEF9C3]"
              >
                <RefreshCw size={11} /> 随机种子
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className="font-mono-ui font-bold">SEED:</span>
              <input
                type="number"
                value={mapSeed}
                onChange={(e) => setMapSeed(Number(e.target.value) || 1)}
                className="w-28 border border-[#181A1F]/25 bg-[#FAF6EC] px-2 py-0.5 font-mono-ui font-bold"
              />
              <span className="font-mono-ui text-[10px] font-bold text-[#0D9488]">
                无死路瓶颈: {hasUnavoidableMidNode(mapPreview) ? 'FAIL' : 'OK'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 font-mono-ui text-[10px] font-bold">
              <span className="bg-[#FEF9C3] px-1.5 py-0.5 text-[#92400E]">
                事件 {mapCounts.event ?? 0} ({eventPct}%)
              </span>
              <span className="bg-[#F1F5F9] px-1.5 py-0.5">评测 {mapCounts.battle ?? 0}</span>
              <span className="bg-[#FEE2E2] px-1.5 py-0.5 text-[#991B1B]">
                红队 {mapCounts.elite ?? 0}
              </span>
              <span className="bg-[#E0F2FE] px-1.5 py-0.5 text-[#075985]">
                集市 {mapCounts.shop ?? 0}
              </span>
              <span className="bg-[#DCFCE7] px-1.5 py-0.5 text-[#166534]">
                补给 {mapCounts.treasure ?? 0}
              </span>
            </div>
          </div>
          <button
            onClick={() =>
              onLaunch({
                kind: 'map',
                seed: mapSeed,
                run: createInitialRun('deepseek', mapSeed),
              })
            }
            className="flex cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] py-2 text-xs font-black text-[#F0BE00]"
          >
            <Play size={13} className="fill-current" /> 预览该种子路线图
          </button>
        </div>

        {/* Misc UI Screens Quick Launch */}
        <div className="flex flex-col justify-between gap-3 border-[1.5px] border-[#181A1F]/28 bg-[#FFFDF8] p-4">
          <div className="flex items-center gap-2 text-sm font-black">
            <Award size={16} className="text-[#7C3AED]" />
            <span>其他全界面快速检视</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <button
              onClick={() => launchCheckpoint()}
              className="col-span-2 flex cursor-pointer items-center justify-center gap-1.5 border border-[#BE123C]/50 bg-[#FFF1F2] py-2 font-black text-[#9F1239] hover:bg-[#FFE4E6]"
            >
              <Play size={13} className="fill-current" /> 模型检查点（00 起点先民三选一）
            </button>
            <button
              onClick={launchReward}
              className="flex cursor-pointer items-center justify-center gap-1 border border-[#181A1F]/30 bg-[#FAF6EC] py-2 hover:bg-[#FEF9C3]"
            >
              <Award size={13} /> 战利品结算
            </button>
            <button
              onClick={() => onLaunch({ kind: 'select' })}
              className="flex cursor-pointer items-center justify-center gap-1 border border-[#181A1F]/30 bg-[#FAF6EC] py-2 hover:bg-[#FEF9C3]"
            >
              <Users size={13} /> 角色选择页
            </button>
            <button
              onClick={() => onLaunch({ kind: 'knowledge' })}
              className="flex cursor-pointer items-center justify-center gap-1 border border-[#181A1F]/30 bg-[#FAF6EC] py-2 hover:bg-[#FEF9C3]"
            >
              <BookOpen size={13} /> 知识库图鉴
            </button>
            <button
              onClick={() =>
                onLaunch({
                  kind: 'victory',
                  run: { ...createInitialRun('deepseek', 2026), floor: 15 },
                })
              }
              className="flex cursor-pointer items-center justify-center gap-1 border border-[#181A1F]/30 bg-[#FAF6EC] py-2 hover:bg-[#FEF9C3]"
            >
              <Play size={13} /> 通关/结算页
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

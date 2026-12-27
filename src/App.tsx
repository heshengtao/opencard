import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArkBootIntro, ArkTransitionCurtain } from './components/ArkMotion';
import { BattleScreen } from './components/BattleScreen';
import { CampScreen } from './components/CampScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { CheckpointScreen } from './components/CheckpointScreen';
import { DeckModal } from './components/DeckModal';
import { EventScreen } from './components/EventScreen';
import { GameShell } from './components/GameShell';
import { HomeScreen } from './components/HomeScreen';
import { KnowledgeBaseScreen } from './components/KnowledgeBaseScreen';
import { MapScreen } from './components/MapScreen';
import { RewardModal } from './components/RewardModal';
import { RunEndScreen } from './components/RunEndScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShopScreen } from './components/ShopScreen';
import { TreasureScreen } from './components/TreasureScreen';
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
  clearSave,
  createInitialRun,
  enterMapNode,
  finalizeBattleIfEnded,
  finishRewardToMap,
  loadRun,
  openTreasureChest,
  pickBossRewardRelic,
  pickRewardCard,
  purgeShopCard,
  rerollRewardCards,
  returnToMap,
  runBeginEndTurn,
  runEndTurn,
  runFinishEnemyPhaseToNextTurn,
  runPlayCard,
  runResolvePendingHandChoice,
  runStepEnemyTurn,
  saveRun,
  skipRewardCards,
} from './engine/run';
import type { CharacterId, PlayableCharacterId, RunState } from './engine/types';

const StudioApp = import.meta.env.DEV ? lazy(() => import('./studio/StudioApp')) : null;

function isStudioMode(): boolean {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('studio') === '1';
}

function buildDevSandboxRun(): RunState | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const mode = new URLSearchParams(window.location.search).get('sandbox');
  if (mode !== 'powers') return null;
  const fresh = createInitialRun('deepseek', 2026);
  const firstNode = fresh.map.find((n) => n.floor === 1);
  const originNode = fresh.map.find((n) => n.floor === 0);
  if (!firstNode) return null;
  const originNextIds = originNode?.nextIds ?? [];
  const targetNodeId =
    originNode && originNextIds.includes(firstNode.id) ? firstNode.id : originNextIds[0];
  if (!targetNodeId) return null;
  const inBattle = enterMapNode(
    originNode ? { ...fresh, currentNodeId: originNode.id } : fresh,
    targetNodeId
  );
  if (!inBattle.battle) return inBattle;
  const sandboxHand = [
    { uid: 'sb_1', defId: 'ds_zero_ping_power', upgraded: false },
    { uid: 'sb_2', defId: 'ds_r1_zero_mode', upgraded: false },
    { uid: 'sb_3', defId: 'ds_background_cluster', upgraded: false },
    { uid: 'sb_4', defId: 'ds_open_manifesto', upgraded: true },
    { uid: 'sb_5', defId: 'ds_cheap_api', upgraded: false },
  ];
  return {
    ...inBattle,
    battle: {
      ...inBattle.battle,
      players: [
        {
          ...inBattle.battle.players[0],
          energy: 8,
          maxEnergy: 8,
          hand: sandboxHand,
        },
      ],
    },
  };
}

export default function App() {
  if (isStudioMode() && StudioApp) {
    return (
      <Suspense
        fallback={
          <div className="ark-surface flex min-h-screen items-center justify-center font-mono-ui text-sm font-bold text-[#181A1F]">
            LOADING OPENCARD STUDIO...
          </div>
        }
      >
        <StudioApp />
      </Suspense>
    );
  }
  return <GameApp />;
}

function GameApp() {
  const [devSandbox] = useState<RunState | null>(() => buildDevSandboxRun());
  const [showBootIntro, setShowBootIntro] = useState<boolean>(() => !devSandbox);
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadRun());
  const [phase, setPhase] = useState<'home' | 'select' | 'knowledge' | 'run'>(() =>
    devSandbox ? 'run' : 'home'
  );
  const [selectedChar, setSelectedChar] = useState<CharacterId>('deepseek');
  const [run, setRun] = useState<RunState | null>(() => devSandbox);
  const [showDeck, setShowDeck] = useState(false);
  const [showMapSettings, setShowMapSettings] = useState(false);
  const [showHomeSettings, setShowHomeSettings] = useState(false);

  // Trigger Arknights diagonal shutter transition whenever major view changes!
  const activeViewKey = phase === 'run' && run ? run.phase : phase;
  const prevViewKeyRef = useRef<string>(activeViewKey);
  const [transitionState, setTransitionState] = useState<{ id: number; key: string }>({
    id: 0,
    key: activeViewKey,
  });

  useEffect(() => {
    if (prevViewKeyRef.current !== activeViewKey) {
      prevViewKeyRef.current = activeViewKey;
      setTransitionState((prev) => ({ id: prev.id + 1, key: activeViewKey }));
    }
  }, [activeViewKey]);

  useEffect(() => {
    if (run && !devSandbox) {
      // Avoid persisting a transient victory/defeat battle frame before death-shatter finishes
      if (run.phase === 'battle' && run.battle && run.battle.status !== 'ongoing') return;
      saveRun(run);
      if (run.phase === 'victory' || run.phase === 'defeat') {
        setSavedRun(null);
      } else {
        setSavedRun(run);
      }
    }
  }, [run, devSandbox]);

  const startNewRun = (charId: PlayableCharacterId) => {
    clearSave();
    const fresh = createInitialRun(charId);
    setRun(fresh);
    setPhase('run');
  };

  const updateRun = (updater: (prev: RunState) => RunState) => {
    setRun((prev) => (prev ? updater(prev) : prev));
  };

  const renderScreen = () => {
    if (phase === 'home') {
      return (
        <>
          <HomeScreen
            hasSave={Boolean(savedRun)}
            onStartNew={() => setPhase('select')}
            onContinue={() => {
              if (savedRun) {
                setRun(savedRun);
                setPhase('run');
              }
            }}
            onOpenKnowledge={() => setPhase('knowledge')}
            onOpenSettings={() => setShowHomeSettings(true)}
          />
          {showHomeSettings && (
            <SettingsModal
              hasSave={Boolean(savedRun)}
              onClose={() => setShowHomeSettings(false)}
            />
          )}
        </>
      );
    }

    if (phase === 'knowledge') {
      return <KnowledgeBaseScreen onBack={() => setPhase('home')} />;
    }

    if (phase === 'select' || !run) {
      return (
        <CharacterSelectScreen
          selectedId={selectedChar}
          onSelect={setSelectedChar}
          onBack={() => setPhase('home')}
          onStartRun={startNewRun}
        />
      );
    }

    if (run.phase === 'battle' && run.battle) {
      return (
        <BattleScreen
          run={run}
          battle={run.battle}
          fullDeck={run.deck}
          floor={run.floor}
          gold={run.gold}
          onPlayCard={(cardUid, targetUid) =>
            updateRun((r) => runPlayCard(r, cardUid, targetUid, true))
          }
          onResolveHandChoice={(uids) =>
            updateRun((r) => runResolvePendingHandChoice(r, uids, true))
          }
          onEndTurn={() => updateRun((r) => runEndTurn(r))}
          onBeginEndTurn={() => updateRun((r) => runBeginEndTurn(r, true))}
          onStepEnemyTurn={(enemyUid) =>
            updateRun((r) => runStepEnemyTurn(r, enemyUid, true))
          }
          onFinishEnemyPhase={() => updateRun((r) => runFinishEnemyPhaseToNextTurn(r))}
          onFinalizeBattle={() => updateRun((r) => finalizeBattleIfEnded(r))}
          onReturnHome={() => setPhase('home')}
          onRestartRun={() => {
            clearSave();
            setSavedRun(null);
            setRun(null);
            setPhase('select');
          }}
        />
      );
    }

    if (run.phase === 'reward' && run.reward) {
      return (
        <RewardModal
          reward={run.reward}
          gold={run.gold}
          freeReroll={
            run.relics.includes('free_reroll_chip') ||
            (run.blessings ?? []).some((b) => b.id === 'open_crowdfund')
          }
          noSkipGold={(run.blessings ?? []).some((b) => b.id === 'open_crowdfund')}
          onPickCard={(defId) => updateRun((r) => pickRewardCard(r, defId))}
          onSkipCards={() => updateRun((r) => skipRewardCards(r))}
          onReroll={() => updateRun((r) => rerollRewardCards(r))}
          onClaimRelic={() => updateRun((r) => claimRewardRelic(r))}
          onPickBossRelic={(relicId) => updateRun((r) => pickBossRewardRelic(r, relicId))}
          onContinue={() => updateRun((r) => finishRewardToMap(r))}
        />
      );
    }

    if (run.phase === 'checkpoint') {
      return (
        <CheckpointScreen
          run={run}
          onChoose={(id) => updateRun((r) => chooseCheckpointOption(r, id))}
          onLeave={() => updateRun((r) => returnToMap(r))}
        />
      );
    }

    if (run.phase === 'camp') {
      return (
        <CampScreen
          run={run}
          onRest={() => updateRun((r) => campRest(r))}
          onUpgrade={(uid) => updateRun((r) => campUpgradeCard(r, uid))}
          onPrune={(uid) => updateRun((r) => campPruneCard(r, uid))}
          onDraft={(defId) => updateRun((r) => campDraftCard(r, defId))}
          onLeave={() => updateRun((r) => returnToMap(r))}
        />
      );
    }

    if (run.phase === 'event') {
      return (
        <EventScreen
          run={run}
          onChoose={(id) => updateRun((r) => chooseEventOption(r, id))}
          onLeave={() => updateRun((r) => returnToMap(r))}
        />
      );
    }

    if (run.phase === 'shop') {
      return (
        <ShopScreen
          run={run}
          onBuyCard={(id) => updateRun((r) => buyShopCard(r, id))}
          onBuyGift={(id) => updateRun((r) => buyShopGiftCard(r, id))}
          onBuyRelic={(id) => updateRun((r) => buyShopRelic(r, id))}
          onPurgeCard={(uid) => updateRun((r) => purgeShopCard(r, uid))}
          onLeave={() => updateRun((r) => returnToMap(r))}
        />
      );
    }

    if (run.phase === 'treasure') {
      return (
        <TreasureScreen
          run={run}
          onOpenChest={() => updateRun((r) => openTreasureChest(r))}
          onLeave={() => updateRun((r) => returnToMap(r))}
        />
      );
    }

    if (run.phase === 'victory' || run.phase === 'defeat') {
      return (
        <RunEndScreen
          run={run}
          onRestart={() => {
            setRun(null);
            setPhase('select');
          }}
          onHome={() => {
            setRun(null);
            setPhase('home');
          }}
        />
      );
    }

    return (
      <>
        <MapScreen
          run={run}
          onEnterNode={(nodeId) => updateRun((r) => enterMapNode(r, nodeId))}
          onOpenDeck={() => setShowDeck(true)}
          onGoHome={() => setPhase('home')}
          onOpenSettings={() => setShowMapSettings(true)}
        />
        {showDeck && <DeckModal cards={run.deck} onClose={() => setShowDeck(false)} />}
        {showMapSettings && (
          <SettingsModal
            run={run}
            onClose={() => setShowMapSettings(false)}
            onReturnHome={() => {
              setShowMapSettings(false);
              setPhase('home');
            }}
            onRestartRun={() => {
              setShowMapSettings(false);
              clearSave();
              setSavedRun(null);
              setRun(null);
              setPhase('select');
            }}
          />
        )}
      </>
    );
  };

  return (
    <>
      <GameShell>
        <div key={activeViewKey} className="game-screen ark-enter-screen">
          {renderScreen()}
        </div>
      </GameShell>
      <ArkTransitionCurtain
        transitionId={transitionState.id}
        viewKey={transitionState.key}
      />
      {showBootIntro && <ArkBootIntro onDone={() => setShowBootIntro(false)} />}
    </>
  );
}

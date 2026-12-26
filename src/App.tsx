import { lazy, Suspense, useEffect, useState } from 'react';
import { BattleScreen } from './components/BattleScreen';
import { CampScreen } from './components/CampScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { DeckModal } from './components/DeckModal';
import { EventScreen } from './components/EventScreen';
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
  buyShopRelic,
  campRest,
  campUpgradeCard,
  chooseEventOption,
  claimRewardRelic,
  clearSave,
  createInitialRun,
  enterMapNode,
  finishRewardToMap,
  loadRun,
  openTreasureChest,
  pickRewardCard,
  purgeShopCard,
  rerollRewardCards,
  returnToMap,
  runEndTurn,
  runPlayCard,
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
  if (!firstNode) return null;
  const inBattle = enterMapNode(fresh, firstNode.id);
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
  const [devSandbox] = useState<RunState | null>(() => buildDevSandboxRun());
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadRun());
  const [phase, setPhase] = useState<'home' | 'select' | 'knowledge' | 'run'>(() =>
    devSandbox ? 'run' : 'home'
  );
  const [selectedChar, setSelectedChar] = useState<CharacterId>('deepseek');
  const [run, setRun] = useState<RunState | null>(() => devSandbox);
  const [showDeck, setShowDeck] = useState(false);
  const [showMapSettings, setShowMapSettings] = useState(false);
  const [showHomeSettings, setShowHomeSettings] = useState(false);

  useEffect(() => {
    if (run && !devSandbox) {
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

  const updateRun = (updater: (prev: RunState) => RunState) => {
    setRun((prev) => (prev ? updater(prev) : prev));
  };

  if (run.phase === 'battle' && run.battle) {
    return (
      <BattleScreen
        run={run}
        battle={run.battle}
        fullDeck={run.deck}
        floor={run.floor}
        gold={run.gold}
        onPlayCard={(cardUid, targetUid) => updateRun((r) => runPlayCard(r, cardUid, targetUid))}
        onEndTurn={() => updateRun((r) => runEndTurn(r))}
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
        onPickCard={(defId) => updateRun((r) => pickRewardCard(r, defId))}
        onSkipCards={() => updateRun((r) => skipRewardCards(r))}
        onReroll={() => updateRun((r) => rerollRewardCards(r))}
        onClaimRelic={() => updateRun((r) => claimRewardRelic(r))}
        onContinue={() => updateRun((r) => finishRewardToMap(r))}
      />
    );
  }

  if (run.phase === 'camp') {
    return (
      <CampScreen
        run={run}
        onRest={() => updateRun((r) => campRest(r))}
        onUpgrade={(uid) => updateRun((r) => campUpgradeCard(r, uid))}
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
      {showDeck && (
        <DeckModal
          cards={run.deck}
          onClose={() => setShowDeck(false)}
        />
      )}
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
}

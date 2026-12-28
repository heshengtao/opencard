import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArkBootIntro, ArkTransitionCurtain } from './components/ArkMotion';
import { BattleScreen } from './components/BattleScreen';
import { CampScreen } from './components/CampScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { CheckpointScreen } from './components/CheckpointScreen';
import { CoopLobbyScreen } from './components/CoopLobbyScreen';
import { CoopSessionView } from './components/CoopSessionView';
import { DeckModal } from './components/DeckModal';
import { EventScreen } from './components/EventScreen';
import { GameShell } from './components/GameShell';
import { HomeScreen } from './components/HomeScreen';
import { KnowledgeBaseScreen } from './components/KnowledgeBaseScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { MapScreen } from './components/MapScreen';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import { RewardModal } from './components/RewardModal';
import { ResourceFxOverlay, RunChangeToastOverlay } from './components/RunChangeToastOverlay';
import type { ResourceFxEvent, RunChangeBatch, RunChangeEvent } from './components/RunChangeToastOverlay';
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
  continueRunIntoEndless,
  createDailyRun,
  createEndlessRun,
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
import type { RunLeaderboardPayload } from './engine/modes';
import type { CharacterId, PlayableCharacterId, RunState } from './engine/types';
import {
  loadIdentityState,
  popPendingSubmission,
  recordCodenameUse,
  recordLocalRunStats,
  rollNewGuestCodename,
  selectHistoryCodename,
  type IdentityState,
} from './services/identity';
import {
  fetchAuthStatus,
  logoutGithub,
  type AuthUser,
} from './services/leaderboardApi';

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
  const [phase, setPhase] = useState<
    'home' | 'mode_select' | 'leaderboard' | 'coop_lobby' | 'coop_room' | 'select' | 'knowledge' | 'run'
  >(() => (devSandbox ? 'run' : 'home'));
  const [activeCoopRoomCode, setActiveCoopRoomCode] = useState<string | null>(null);
  const [pendingRunMode, setPendingRunMode] = useState<'standard' | 'endless'>('standard');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('deepseek');
  const [run, setRun] = useState<RunState | null>(() => devSandbox);
  const [showDeck, setShowDeck] = useState(false);
  const [showMapSettings, setShowMapSettings] = useState(false);
  const [showHomeSettings, setShowHomeSettings] = useState(false);
  const [identity, setIdentity] = useState<IdentityState>(() => loadIdentityState());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [githubOAuthEnabled, setGithubOAuthEnabled] = useState(false);
  const [lbState, setLbState] = useState<{
    mode: 'daily' | 'endless';
    date?: string;
    pendingSubmission: RunLeaderboardPayload | null;
    returnPhase: 'mode_select' | 'run' | 'home';
  }>({
    mode: 'daily',
    pendingSubmission: null,
    returnPhase: 'mode_select',
  });
  const prevRunRef = useRef<RunState | null>(null);
  const toastSeqRef = useRef(1);
  const [toastBatch, setToastBatch] = useState<RunChangeBatch | null>(null);
  const [resourceFxList, setResourceFxList] = useState<ResourceFxEvent[]>([]);

  useEffect(() => {
    fetchAuthStatus().then((res) => {
      setGithubOAuthEnabled(res.githubOAuthEnabled);
      setAuthUser(res.user);
    });
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      const cleaned = roomParam.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (cleaned.length >= 4) {
        setActiveCoopRoomCode(cleaned);
        setPhase('coop_room');
        setShowBootIntro(false);
      }
      params.delete('room');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
    const authFlag = params.get('auth');
    if (authFlag) {
      params.delete('auth');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
      if (authFlag === 'github_ok') {
        const stashed = popPendingSubmission();
        if (stashed) {
          setLbState({
            mode: stashed.mode,
            date: stashed.dailyDate,
            pendingSubmission: stashed,
            returnPhase: 'mode_select',
          });
          setPhase('leaderboard');
          setShowBootIntro(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    const prev = prevRunRef.current;
    prevRunRef.current = run;
    if (!run || !prev || prev.seed !== run.seed) return;

    const prevDeckMap = new Map(prev.deck.map((c) => [c.uid, c]));
    const nextDeckUids = new Set(run.deck.map((c) => c.uid));
    const prevRelics = new Set(prev.relics);
    const nextRelics = new Set(run.relics);
    const prevExhausted = new Set(prev.exhaustedRelics ?? []);

    const items: RunChangeEvent[] = [];
    for (const c of run.deck) {
      const prevCard = prevDeckMap.get(c.uid);
      if (!prevCard) {
        items.push({ id: toastSeqRef.current++, kind: 'card_gain', card: c });
      } else if (!prevCard.upgraded && c.upgraded) {
        items.push({ id: toastSeqRef.current++, kind: 'card_upgrade', card: c });
      }
    }
    for (const c of prev.deck) {
      if (!nextDeckUids.has(c.uid)) {
        items.push({ id: toastSeqRef.current++, kind: 'card_remove', card: c });
      }
    }
    for (const rid of run.relics) {
      if (!prevRelics.has(rid)) {
        items.push({ id: toastSeqRef.current++, kind: 'relic_gain', relicId: rid });
      }
    }
    for (const rid of prev.relics) {
      if (!nextRelics.has(rid)) {
        items.push({ id: toastSeqRef.current++, kind: 'relic_remove', relicId: rid });
      }
    }
    for (const rid of run.exhaustedRelics ?? []) {
      if (!prevExhausted.has(rid) && nextRelics.has(rid)) {
        items.push({ id: toastSeqRef.current++, kind: 'relic_exhaust', relicId: rid });
      }
    }

    if (items.length > 0) {
      setToastBatch({ id: toastSeqRef.current++, items });
    }

    const resItems: ResourceFxEvent[] = [];
    const prevEffGold = prev.gold + (prev.battle?.bonusGoldEarned ?? 0);
    const nextEffGold = run.gold + (run.battle?.bonusGoldEarned ?? 0);
    const goldDelta = nextEffGold - prevEffGold;
    if (goldDelta > 0) {
      resItems.push({ id: toastSeqRef.current++, kind: 'gold_gain', amount: goldDelta });
    } else if (goldDelta < 0) {
      resItems.push({ id: toastSeqRef.current++, kind: 'gold_spend', amount: -goldDelta });
    }

    const maxHpDelta = run.maxHp - prev.maxHp;
    if (maxHpDelta !== 0) {
      resItems.push({ id: toastSeqRef.current++, kind: 'max_hp_change', amount: maxHpDelta });
    }

    if (prev.phase !== 'battle' && run.phase !== 'battle') {
      const hpDelta = run.hp - prev.hp;
      if (hpDelta > 0) {
        resItems.push({ id: toastSeqRef.current++, kind: 'hp_heal', amount: hpDelta });
      } else if (hpDelta < 0) {
        resItems.push({ id: toastSeqRef.current++, kind: 'hp_loss', amount: -hpDelta });
      }
    }

    if (resItems.length > 0) {
      setResourceFxList((list) => [...list, ...resItems]);
    }
  }, [run]);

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
    const fresh =
      pendingRunMode === 'endless'
        ? createEndlessRun(charId)
        : createInitialRun(charId);
    setRun(fresh);
    setPhase('run');
  };

  const startDailyRun = (dateStr: string) => {
    clearSave();
    const fresh = createDailyRun(dateStr);
    setRun(fresh);
    setPhase('run');
  };

  const handleLinkGithub = () => {
    window.location.assign('/api/auth/github');
  };

  const handleLogoutGithub = async () => {
    await logoutGithub();
    setAuthUser(null);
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
            onStartNew={() => setPhase('mode_select')}
            onOpenCoop={() => setPhase('coop_lobby')}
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

    if (phase === 'coop_lobby') {
      return (
        <CoopLobbyScreen
          identity={identity}
          authUser={authUser}
          githubOAuthEnabled={githubOAuthEnabled}
          onBack={() => setPhase('home')}
          onEnterRoom={(code) => {
            setActiveCoopRoomCode(code);
            setPhase('coop_room');
          }}
          onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev))}
          onSelectHistoryCodename={(name) =>
            setIdentity((prev) => selectHistoryCodename(prev, name))
          }
          onLinkGithub={handleLinkGithub}
          onLogoutGithub={handleLogoutGithub}
        />
      );
    }

    if (phase === 'coop_room' && activeCoopRoomCode) {
      return (
        <CoopSessionView
          roomCode={activeCoopRoomCode}
          identity={identity}
          authUser={authUser}
          onExit={() => {
            setActiveCoopRoomCode(null);
            setPhase('coop_lobby');
          }}
        />
      );
    }

    if (phase === 'mode_select') {
      return (
        <ModeSelectScreen
          identity={identity}
          authUser={authUser}
          githubOAuthEnabled={githubOAuthEnabled}
          onBack={() => setPhase('home')}
          onSelectStandard={() => {
            setPendingRunMode('standard');
            setPhase('select');
          }}
          onStartDaily={startDailyRun}
          onSelectEndless={() => {
            setPendingRunMode('endless');
            setPhase('select');
          }}
          onOpenLeaderboard={(mode, date) => {
            setLbState({
              mode,
              date,
              pendingSubmission: null,
              returnPhase: 'mode_select',
            });
            setPhase('leaderboard');
          }}
          onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev))}
          onSelectHistoryCodename={(name) =>
            setIdentity((prev) => selectHistoryCodename(prev, name))
          }
          onLinkGithub={handleLinkGithub}
          onLogoutGithub={handleLogoutGithub}
        />
      );
    }

    if (phase === 'leaderboard') {
      return (
        <LeaderboardScreen
          initialMode={lbState.mode}
          initialDate={lbState.date}
          pendingSubmission={lbState.pendingSubmission}
          identity={identity}
          authUser={authUser}
          githubOAuthEnabled={githubOAuthEnabled}
          onBack={() => {
            if (lbState.returnPhase === 'run' && run) {
              setPhase('run');
            } else if (lbState.returnPhase === 'home') {
              setPhase('home');
            } else {
              setPhase('mode_select');
            }
          }}
          onClearPendingSubmission={() =>
            setLbState((prev) => ({ ...prev, pendingSubmission: null }))
          }
          onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev))}
          onSelectHistoryCodename={(name) =>
            setIdentity((prev) => selectHistoryCodename(prev, name))
          }
          onRecordCodenameUse={(name) =>
            setIdentity((prev) => recordCodenameUse(prev, name))
          }
          onLinkGithub={handleLinkGithub}
          onLogoutGithub={handleLogoutGithub}
        />
      );
    }

    if (phase === 'select' || !run) {
      return (
        <CharacterSelectScreen
          selectedId={selectedChar}
          mode={pendingRunMode}
          onSelect={setSelectedChar}
          onBack={() => setPhase('mode_select')}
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
            run.relics.includes('open_crowdfund')
          }
          noSkipGold={run.relics.includes('virus_skip_tax')}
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
            const nextMode = run.mode === 'daily' ? 'daily' : run.mode === 'endless' ? 'endless' : 'standard';
            if (nextMode === 'daily') {
              setRun(null);
              setPhase('mode_select');
            } else {
              setPendingRunMode(nextMode);
              setRun(null);
              setPhase('select');
            }
          }}
          onHome={() => {
            setRun(null);
            setPhase('home');
          }}
          onRecordLocalStats={(finishedRun, score) => {
            setIdentity((prev) => recordLocalRunStats(prev, finishedRun, score));
          }}
          onOpenSubmitLeaderboard={(payload) => {
            setLbState({
              mode: payload.mode,
              date: payload.dailyDate,
              pendingSubmission: payload,
              returnPhase: 'run',
            });
            setPhase('leaderboard');
          }}
          onContinueEndless={
            (run.mode ?? 'standard') === 'standard' && run.phase === 'victory'
              ? () => {
                  const endlessRun = continueRunIntoEndless(run);
                  setRun(endlessRun);
                  setPhase('run');
                }
              : undefined
          }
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
      {toastBatch && (
        <RunChangeToastOverlay batch={toastBatch} onDone={() => setToastBatch(null)} />
      )}
      <ResourceFxOverlay
        events={resourceFxList}
        onDone={(id) => setResourceFxList((list) => list.filter((e) => e.id !== id))}
      />
      {showBootIntro && <ArkBootIntro onDone={() => setShowBootIntro(false)} />}
    </>
  );
}

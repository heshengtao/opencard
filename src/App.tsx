import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArkBootIntro, ArkTransitionCurtain } from './components/ArkMotion';
import { BattleScreen } from './components/BattleScreen';
import { CampScreen } from './components/CampScreen';
import { CardSelectView } from './components/CardSelectView';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { CheckpointScreen } from './components/CheckpointScreen';
import { CoopLobbyScreen } from './components/CoopLobbyScreen';
import { CoopSessionView } from './components/CoopSessionView';
import { CookieConsentBanner } from './components/CookieConsentBanner';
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
import { RunEndScreen } from './components/RunEndScreen';
import { SettingsModalProvider, useSettingsModal } from './components/SettingsContext';
import { ShopScreen } from './components/ShopScreen';
import { TreasureScreen } from './components/TreasureScreen';
import { useRunChangeEffects } from './components/useRunChangeEffects';
import {
  applyShopAffixToCard,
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
  getRunForPersistence,
  hydrateRunForResume,
  loadRun,
  openTreasureChest,
  pickBossRewardRelic,
  pickRewardCard,
  purgeShopCard,
  rerollActMap,
  rerollRewardCards,
  resolveDegradedCheckpointChoice,
  resolvePendingRelicDeckPicker,
  returnToMap,
  runBeginEndTurn,
  runEndTurn,
  runFinishEnemyPhaseToNextTurn,
  runPlayCard,
  runResolvePendingHandChoice,
  runStepEnemyTurn,
  runTriggerKoTakeback,
  runTriggerTenuki,
  saveRun,
  skipRewardCards,
} from './engine/run';
import type { RunLeaderboardPayload } from './engine/modes';
import { applyCoopAction, createCoopRoomState, joinCoopRoom } from './engine/coop';
import { startCoopBattle } from './engine/battle';
import type { CoopRoomState } from './shared/coopTypes';
import type { CharacterId, PlayableCharacterId, RunState } from './engine/types';
import { useI18n } from './i18n';
import {
  deleteHistoryCodename,
  getUnlockedStressLevel,
  loadIdentityState,
  popPendingSubmission,
  recordCodenameUse,
  recordLocalRunStats,
  rollNewGuestCodename,
  selectHistoryCodename,
  setLastSelectedStressLevel,
  type IdentityState,
} from './services/identity';
import {
  fetchAuthStatus,
  logoutAuth,
  type AuthUser,
} from './services/leaderboardApi';
import {
  downloadCloudSave,
  fetchCloudProfile,
  mergeCareerStats,
  recordCloudRun,
  uploadCloudSave,
  type CloudProfileResponse,
} from './services/profileApi';

const StudioApp = import.meta.env.DEV ? lazy(() => import('./studio/StudioApp')) : null;

function isStudioMode(): boolean {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('studio') === '1';
}

function buildDevSandboxRun(): RunState | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const mode = new URLSearchParams(window.location.search).get('sandbox');
  if (mode === 'shop') {
    const fresh = createInitialRun('deepseek', 2026);
    const firstNode = fresh.map.find((n) => n.floor === 1);
    const originNode = fresh.map.find((n) => n.floor === 0);
    if (!firstNode || !originNode) return null;
    const mapped = fresh.map.map((n) =>
      n.id === originNode.id
        ? { ...n, nextIds: [firstNode.id] }
        : n.id === firstNode.id
          ? { ...n, type: 'shop' as const }
          : n
    );
    return enterMapNode(
      {
        ...fresh,
        gold: 350,
        relics: ['deep_weights', 'vip_api_key'],
        currentNodeId: originNode.id,
        map: mapped,
      },
      firstNode.id
    );
  }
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

function buildDevCoop4Sandbox(): { run: RunState; room: CoopRoomState; myPlayerId: string } | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('sandbox');
  if (mode !== 'coop4') return null;
  const demoPing = params.get('demoPing') === '1';

  const baseRun = createInitialRun('deepseek', 4092);
  const profiles = [
    { playerId: 'p_host', displayName: 'DeepSeekHost', authType: 'guest' as const },
    { playerId: 'p_ally1', displayName: 'AlphaZero', authType: 'guest' as const },
    { playerId: 'p_ally2', displayName: 'TokenHunter', authType: 'guest' as const },
    { playerId: 'p_ally3', displayName: 'PromptNinja', authType: 'guest' as const },
  ];
  let room = createCoopRoomState('COOP4X', profiles[0], true, 4092);
  for (let i = 1; i < profiles.length; i++) {
    room = joinCoopRoom(room, profiles[i]).state;
  }
  const hostRelics = ['deep_weights', 'think_crystal', 'zero_capacitor', 'mit_scroll', 'kv_cache'];
  const coopBattle = startCoopBattle({
    seed: 4092,
    rngState: 91234,
    act: 1,
    loop: 1,
    floor: 3,
    nodeType: 'elite',
    enemyDefIds: ['prompt_hydra', 'hallucination_crawler'],
    hpScale: 3.15,
    players: profiles.map((pr, idx) => ({
      playerId: pr.playerId,
      name: pr.displayName,
      characterId: 'deepseek' as PlayableCharacterId,
      hp: idx === 0 ? 64 : idx === 1 ? 58 : idx === 2 ? 41 : 70,
      maxHp: 72,
      baseEnergy: 4,
      deck: baseRun.deck,
      relics: idx === 0 ? hostRelics : ['deep_weights'],
    })),
  });
  coopBattle.turn = 3;
  coopBattle.players[0] = {
    ...coopBattle.players[0],
    energy: 3,
    maxEnergy: 4,
    block: 14,
    cardsPlayedThisTurn: 3,
    zeroCostPlayedThisTurn: 2,
    openSourceCount: 4,
    negateHits: 2,
    thornsThisTurn: 6,
    halveDamageTurns: 1,
    counterCardSources: {
      neg: 'ds_think_barrier',
      th: 'ds_quant_reflex',
      half: 'ds_thought_shield',
    },
    powers: {
      ...coopBattle.players[0].powers,
      zeroCostDmg: 4,
      openSourceBlock: 3,
      thinkThresholdReduce: 1,
    },
    hand: [
      { uid: 'c4_1', defId: 'coop_shield_link', upgraded: false },
      { uid: 'c4_2', defId: 'coop_compute_baton', upgraded: false },
      { uid: 'c4_3', defId: 'coop_sync_pulse', upgraded: true },
      { uid: 'c4_4', defId: 'ds_whale_leap', upgraded: false },
      { uid: 'c4_5', defId: 'ds_open_slash', upgraded: true, openSourced: true },
    ],
  };
  coopBattle.players[1] = { ...coopBattle.players[1], block: 18, energy: 1, maxEnergy: 4 };
  coopBattle.players[2] = { ...coopBattle.players[2], block: 6, energy: 3, maxEnergy: 4 };
  coopBattle.players[3] = { ...coopBattle.players[3], block: 0, energy: 2, maxEnergy: 4 };
  coopBattle.coopEndedTurn = { 1: true };
  coopBattle.coopEnemyTargets = {
    [coopBattle.enemies[0]?.uid ?? 'e_1']: 0,
    [coopBattle.enemies[1]?.uid ?? 'e_2']: 2,
  };

  room = {
    ...room,
    phase: 'battle',
    floor: 3,
    battle: coopBattle,
    cardQueue: [
      {
        seq: 1,
        slot: 1,
        playerName: 'AlphaZero',
        defId: 'coop_shield_link',
        cardName: '双人成盾',
        cost: 1,
        upgraded: true,
        summary: 'ALLY +12 ARMOR',
        timestamp: Date.now() - 1500,
      },
      {
        seq: 2,
        slot: 2,
        playerName: 'TokenHunter',
        defId: 'coop_shared_context',
        cardName: '共享上下文',
        cost: 1,
        upgraded: false,
        summary: 'ALL DRAW 2',
        timestamp: Date.now() - 900,
      },
      {
        seq: 3,
        slot: 3,
        playerName: 'PromptNinja',
        defId: 'ds_r1_think',
        cardName: 'R1 深思',
        cost: 1,
        upgraded: false,
        summary: 'THINK',
        timestamp: Date.now() - 300,
      },
    ],
    nextQueueSeq: 4,
    ...(demoPing
      ? {
          pings: [
            {
              id: 1,
              slot: 1,
              playerName: 'AlphaZero',
              pingId: 'lethal' as const,
              timestamp: Date.now(),
            },
          ],
          nextPingId: 2,
        }
      : {}),
  };

  return {
    run: {
      ...baseRun,
      floor: 3,
      phase: 'battle',
      relics: hostRelics,
      battle: coopBattle,
    },
    room,
    myPlayerId: 'p_host',
  };
}

export default function App() {
  if (isStudioMode() && StudioApp) {
    return (
      <SettingsModalProvider>
        <Suspense
          fallback={
            <div className="ark-surface flex min-h-screen items-center justify-center font-mono-ui text-sm font-bold text-[#181A1F]">
              LOADING OPENCARD STUDIO...
            </div>
          }
        >
          <StudioApp />
        </Suspense>
      </SettingsModalProvider>
    );
  }
  return (
    <SettingsModalProvider>
      <GameApp />
    </SettingsModalProvider>
  );
}

function GameApp() {
  const { locale, ui } = useI18n();
  const [devCoop4, setDevCoop4] = useState(() => buildDevCoop4Sandbox());
  const [devSandbox] = useState<RunState | null>(() => buildDevSandboxRun());
  const [showBootIntro, setShowBootIntro] = useState<boolean>(() => !devSandbox && !devCoop4);
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadRun());
  const [phase, setPhase] = useState<
    'home' | 'mode_select' | 'leaderboard' | 'coop_lobby' | 'coop_room' | 'select' | 'knowledge' | 'run'
  >(() => (devSandbox ? 'run' : 'home'));
  const [activeCoopRoomCode, setActiveCoopRoomCode] = useState<string | null>(null);
  const [pendingRunMode, setPendingRunMode] = useState<'standard' | 'endless'>('standard');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('deepseek');
  const [run, setRun] = useState<RunState | null>(() => devSandbox);
  const [showDeck, setShowDeck] = useState(false);
  const { openSettings, openLegal, updateRunHandlers } = useSettingsModal();
  const [identity, setIdentity] = useState<IdentityState>(() => loadIdentityState(locale));
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudProfileResponse | null>(null);
  const [githubOAuthEnabled, setGithubOAuthEnabled] = useState(false);
  const [googleOAuthEnabled, setGoogleOAuthEnabled] = useState(false);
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
  const { toastBatch, dismissToastBatch, resourceFxList, removeResourceFx } = useRunChangeEffects(run);

  const effectiveCareerStats = mergeCareerStats(identity.localStats.career, cloudProfile?.stats);

  useEffect(() => {
    if (!authUser) {
      setCloudProfile(null);
      return;
    }
    let active = true;
    fetchCloudProfile().then((res) => {
      if (active && res) setCloudProfile(res);
    });
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleUploadCloudSave = async (): Promise<boolean> => {
    if (!authUser || !run || devSandbox) return false;
    if (run.phase === 'victory' || run.phase === 'defeat') return false;
    if (run.phase === 'battle' && run.battle && run.battle.status !== 'ongoing') return false;
    const persisted = getRunForPersistence(run);
    saveRun(persisted);
    setSavedRun(persisted);
    const res = await uploadCloudSave(persisted);
    if (res.ok && res.summary) {
      setCloudProfile((prev) => ({
        authenticated: true,
        stats: prev?.stats ?? effectiveCareerStats,
        cloudSaveSummary: res.summary!,
      }));
      return true;
    }
    return false;
  };

  const handleLoadCloudSave = async (): Promise<boolean> => {
    if (!authUser) return false;
    const res = await downloadCloudSave();
    if (!res.ok || !res.run) return false;
    const hydrated = hydrateRunForResume(res.run);
    const persisted = getRunForPersistence(hydrated);
    saveRun(persisted);
    setSavedRun(persisted);
    setRun(hydrated);
    setPhase('run');
    if (res.summary) {
      setCloudProfile((prev) => ({
        authenticated: true,
        stats: prev?.stats ?? effectiveCareerStats,
        cloudSaveSummary: res.summary!,
      }));
    }
    return true;
  };

  const handleSaveExitHome = async () => {
    if (run && !devSandbox && run.phase !== 'victory' && run.phase !== 'defeat') {
      const persisted = getRunForPersistence(run);
      if (!(run.phase === 'battle' && run.battle && run.battle.status !== 'ongoing')) {
        saveRun(persisted);
        setSavedRun(persisted);
      }
      if (authUser) {
        await handleUploadCloudSave();
      }
    }
    setPhase('home');
  };

  useEffect(() => {
    const canManageRun =
      phase === 'run' &&
      run !== null &&
      !devSandbox &&
      run.phase !== 'victory' &&
      run.phase !== 'defeat';
    const commonIdentityHandlers = {
      identity,
      authUser,
      githubOAuthEnabled,
      googleOAuthEnabled,
      careerStats: effectiveCareerStats,
      cloudSaveSummary: cloudProfile?.cloudSaveSummary ?? null,
      onRerollGuest: () => setIdentity((prev) => rollNewGuestCodename(prev, locale)),
      onSelectHistoryCodename: (name: string) =>
        setIdentity((prev) => selectHistoryCodename(prev, name)),
      onDeleteHistoryCodename: (name: string) =>
        setIdentity((prev) => deleteHistoryCodename(prev, name, locale)),
      onLinkGithub: handleLinkGithub,
      onLinkGoogle: handleLinkGoogle,
      onLogout: handleLogout,
      onLoadCloudSave: authUser ? handleLoadCloudSave : undefined,
    };
    updateRunHandlers(
      canManageRun
        ? {
            ...commonIdentityHandlers,
            run,
            hasSave: Boolean(savedRun || (authUser && cloudProfile?.cloudSaveSummary)),
            onUploadCloudSave: authUser ? handleUploadCloudSave : undefined,
            onReturnHome: handleSaveExitHome,
            onRestartRun: () => {
              clearSave();
              setSavedRun(null);
              setRun(null);
              setPhase('select');
            },
          }
        : {
            ...commonIdentityHandlers,
            hasSave: Boolean(savedRun || (authUser && cloudProfile?.cloudSaveSummary)),
          }
    );
  }, [
    phase,
    run,
    savedRun,
    devSandbox,
    identity,
    authUser,
    githubOAuthEnabled,
    googleOAuthEnabled,
    locale,
    cloudProfile,
    updateRunHandlers,
  ]);

  useEffect(() => {
    fetchAuthStatus().then((res) => {
      setGithubOAuthEnabled(res.githubOAuthEnabled);
      setGoogleOAuthEnabled(res.googleOAuthEnabled);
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
      if (authFlag === 'github_ok' || authFlag === 'google_ok') {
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
      const persisted = getRunForPersistence(run);
      saveRun(persisted);
      if (run.phase === 'victory' || run.phase === 'defeat') {
        setSavedRun(null);
      } else {
        setSavedRun(persisted);
      }
    }
  }, [run, devSandbox]);

  const startNewRun = (charId: PlayableCharacterId) => {
    clearSave();
    const maxUnlocked = getUnlockedStressLevel(identity);
    const chosenStress = Math.min(maxUnlocked, identity.localStats.lastSelectedStressLevel ?? 0);
    const fresh =
      pendingRunMode === 'endless'
        ? createEndlessRun(charId)
        : createInitialRun(charId, undefined, { stressLevel: chosenStress });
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

  const handleLinkGoogle = () => {
    window.location.assign('/api/auth/google');
  };

  const handleLogout = async () => {
    await logoutAuth();
    setAuthUser(null);
    setCloudProfile(null);
  };

  const updateRun = (updater: (prev: RunState) => RunState) => {
    setRun((prev) => (prev ? updater(prev) : prev));
  };

  const renderScreen = () => {
    if (phase === 'home') {
      return (
        <>
          <HomeScreen
            hasSave={Boolean(savedRun || (authUser && cloudProfile?.cloudSaveSummary))}
            identity={identity}
            authUser={authUser}
            githubOAuthEnabled={githubOAuthEnabled}
            googleOAuthEnabled={googleOAuthEnabled}
            onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev, locale))}
            onSelectHistoryCodename={(name) =>
              setIdentity((prev) => selectHistoryCodename(prev, name))
            }
            onDeleteHistoryCodename={(name) =>
              setIdentity((prev) => deleteHistoryCodename(prev, name, locale))
            }
            onLinkGithub={handleLinkGithub}
            onLinkGoogle={handleLinkGoogle}
            onLogout={handleLogout}
            onStartNew={() => setPhase('mode_select')}
            onOpenCoop={() => setPhase('coop_lobby')}
            onContinue={() => {
              if (savedRun) {
                setRun(hydrateRunForResume(savedRun));
                setPhase('run');
              } else if (authUser && cloudProfile?.cloudSaveSummary) {
                void handleLoadCloudSave();
              }
            }}
            onOpenKnowledge={() => setPhase('knowledge')}
            onOpenSettings={openSettings}
          />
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
          googleOAuthEnabled={googleOAuthEnabled}
          onBack={() => setPhase('home')}
          onEnterRoom={(code) => {
            setActiveCoopRoomCode(code);
            setPhase('coop_room');
          }}
          onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev, locale))}
          onSelectHistoryCodename={(name) =>
            setIdentity((prev) => selectHistoryCodename(prev, name))
          }
          onDeleteHistoryCodename={(name) =>
            setIdentity((prev) => deleteHistoryCodename(prev, name, locale))
          }
          onLinkGithub={handleLinkGithub}
          onLinkGoogle={handleLinkGoogle}
          onLogout={handleLogout}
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
          googleOAuthEnabled={googleOAuthEnabled}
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
          onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev, locale))}
          onSelectHistoryCodename={(name) =>
            setIdentity((prev) => selectHistoryCodename(prev, name))
          }
          onDeleteHistoryCodename={(name) =>
            setIdentity((prev) => deleteHistoryCodename(prev, name, locale))
          }
          onLinkGithub={handleLinkGithub}
          onLinkGoogle={handleLinkGoogle}
          onLogout={handleLogout}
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
          googleOAuthEnabled={googleOAuthEnabled}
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
          onRerollGuest={() => setIdentity((prev) => rollNewGuestCodename(prev, locale))}
          onSelectHistoryCodename={(name) =>
            setIdentity((prev) => selectHistoryCodename(prev, name))
          }
          onDeleteHistoryCodename={(name) =>
            setIdentity((prev) => deleteHistoryCodename(prev, name, locale))
          }
          onRecordCodenameUse={(name) =>
            setIdentity((prev) => recordCodenameUse(prev, name))
          }
          onLinkGithub={handleLinkGithub}
          onLinkGoogle={handleLinkGoogle}
          onLogout={handleLogout}
        />
      );
    }

    if (phase === 'select' || !run) {
      const maxUnlockedStress = getUnlockedStressLevel(identity);
      const selectedStress = Math.min(
        maxUnlockedStress,
        identity.localStats.lastSelectedStressLevel ?? 0
      );
      return (
        <CharacterSelectScreen
          selectedId={selectedChar}
          mode={pendingRunMode}
          stressLevel={selectedStress}
          maxUnlockedStress={maxUnlockedStress}
          onChangeStress={(lv) => setIdentity((prev) => setLastSelectedStressLevel(prev, lv))}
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
          onTenuki={() => updateRun((r) => runTriggerTenuki(r))}
          onKoTakeback={() => updateRun((r) => runTriggerKoTakeback(r))}
          onReturnHome={() => {
            void handleSaveExitHome();
          }}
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
            run.relics.includes('open_crowdfund') ||
            run.relics.includes('cp_compute_tithe')
          }
          noSkipGold={run.relics.includes('virus_skip_tax')}
          disableSkip={run.relics.includes('cp_compute_tithe')}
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
          onChoose={(id, payload) => updateRun((r) => chooseCheckpointOption(r, id, payload))}
          onResolveDegradedChoice={(choice) =>
            updateRun((r) => resolveDegradedCheckpointChoice(r, choice))
          }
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
          onApplyAffix={(uid) => updateRun((r) => applyShopAffixToCard(r, uid))}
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
            if (authUser) {
              void recordCloudRun(finishedRun, true).then((res) => {
                if (res.ok && res.stats) {
                  setCloudProfile({
                    authenticated: true,
                    stats: res.stats,
                    cloudSaveSummary: null,
                  });
                }
              });
            }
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
          onRerollMap={() => updateRun((r) => rerollActMap(r))}
          onOpenDeck={() => setShowDeck(true)}
          onGoHome={() => {
            void handleSaveExitHome();
          }}
          onOpenSettings={openSettings}
        />
        {showDeck && <DeckModal cards={run.deck} onClose={() => setShowDeck(false)} />}
      </>
    );
  };

  return (
    <>
      <GameShell>
        <div key={activeViewKey} className="game-screen ark-enter-screen">
          {devCoop4 && devCoop4.room.battle ? (
            <BattleScreen
              run={devCoop4.run}
              battle={devCoop4.room.battle}
              fullDeck={devCoop4.run.deck}
              floor={devCoop4.room.floor}
              gold={devCoop4.run.gold}
              onPlayCard={(cardUid, targetEnemyUid, targetAllySlot) => {
                setDevCoop4((prev) => {
                  if (!prev) return prev;
                  const nextRoom = applyCoopAction(prev.room, prev.myPlayerId, {
                    type: 'play_card',
                    cardUid,
                    targetEnemyUid,
                    targetAllySlot,
                  });
                  return {
                    ...prev,
                    room: nextRoom,
                    run: { ...prev.run, battle: nextRoom.battle },
                  };
                });
              }}
              onEndTurn={() => {}}
              onReturnHome={() => {}}
              onRestartRun={() => {}}
              coop={{
                room: devCoop4.room,
                myPlayerId: devCoop4.myPlayerId,
                mySlot: 0,
                onAssistAlly: () => {},
                onRebootAlly: () => {},
                onSendPing: (pingId) => {
                  setDevCoop4((prev) => {
                    if (!prev) return prev;
                    const nextRoom = applyCoopAction(prev.room, prev.myPlayerId, {
                      type: 'send_ping',
                      pingId,
                    });
                    return { ...prev, room: nextRoom };
                  });
                },
                onToggleEndTurn: () => {},
              }}
            />
          ) : (
            renderScreen()
          )}
        </div>
      </GameShell>
      <ArkTransitionCurtain
        transitionId={transitionState.id}
        viewKey={transitionState.key}
      />
      {toastBatch && (
        <RunChangeToastOverlay batch={toastBatch} onDone={dismissToastBatch} />
      )}
      <ResourceFxOverlay
        events={resourceFxList}
        onDone={removeResourceFx}
      />
      {showBootIntro && <ArkBootIntro onDone={() => setShowBootIntro(false)} />}
      {!showBootIntro && <CookieConsentBanner onOpenLegal={openLegal} />}
      {run?.pendingRelicDeckPicker && (
        <CardSelectView
          variant="overlay"
          title={ui.shop.innatePickerTitle}
          enTag="// SYSTEM PIN"
          subtitle={ui.shop.innatePickerSub}
          items={run.deck.map((c) => ({ id: c.uid, card: c }))}
          min={1}
          max={1}
          onCancel={() => updateRun((r) => resolvePendingRelicDeckPicker(r, null))}
          onConfirm={(ids) => updateRun((r) => resolvePendingRelicDeckPicker(r, ids[0] ?? null))}
        />
      )}
    </>
  );
}

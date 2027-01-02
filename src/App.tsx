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
import { applyCoopAction } from './engine/coop';
import {
  applyShopAffixToCard,
  buyShopCard,
  refreshShop,
  buyShopGiftCard,
  buyShopRelic,
  campDraftCard,
  campPruneCard,
  campRest,
  campUpgradeCard,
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
import type { CoopRoomState } from './shared/coopTypes';
import type { CharacterId, PlayableCharacterId, RunState } from './engine/types';
import { clampStressLevel } from './engine/data/stress';
import { useI18n } from './i18n';
import {
  deleteHistoryCodename,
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
  const [devCoop4, setDevCoop4] = useState<{
    run: RunState;
    room: CoopRoomState;
    myPlayerId: string;
  } | null>(null);
  const [devSandbox, setDevSandbox] = useState<RunState | null>(null);
  const [showBootIntro, setShowBootIntro] = useState<boolean>(true);
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadRun());
  const [phase, setPhase] = useState<
    'home' | 'mode_select' | 'leaderboard' | 'coop_lobby' | 'coop_room' | 'select' | 'knowledge' | 'run'
  >(() => 'home');
  const [activeCoopRoomCode, setActiveCoopRoomCode] = useState<string | null>(null);
  const [pendingRunMode, setPendingRunMode] = useState<'standard' | 'endless'>('standard');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('deepseek');
  const [run, setRun] = useState<RunState | null>(null);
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

  // Dev-only sandbox routes (/?sandbox=shop|powers|coop4), stripped from production builds.
  useEffect(() => {
    if (import.meta.env.DEV) {
      let active = true;
      void (async () => {
        const mode = new URLSearchParams(window.location.search).get('sandbox');
        if (!mode) return;
        if (mode === 'shop' || mode === 'powers' || mode === 'claude') {
          const { buildDevSandboxRun } = await import('./dev/sandboxes');
          const sandbox = buildDevSandboxRun();
          if (active && sandbox) {
            setDevSandbox(sandbox);
            setRun(sandbox);
            setPhase('run');
            setShowBootIntro(false);
          }
        } else if (mode === 'coop4') {
          const { buildDevCoop4Sandbox } = await import('./dev/sandboxes');
          const coop4 = buildDevCoop4Sandbox();
          if (active && coop4) {
            setDevCoop4(coop4);
            setShowBootIntro(false);
          }
        }
      })();
      return () => {
        active = false;
      };
    }
    return undefined;
  }, []);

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
    const hasSave = Boolean(savedRun || (authUser && cloudProfile?.cloudSaveSummary));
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
            hasSave,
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
            hasSave,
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
    const chosenStress = clampStressLevel(identity.localStats.lastSelectedStressLevel ?? 0);
    const fresh =
      pendingRunMode === 'endless'
        ? createEndlessRun(charId)
        : createInitialRun(charId, undefined, { stressLevel: chosenStress });
    setRun(fresh);
    setPhase('run');
  };

  const startDailyRun = (dateStr: string) => {
    clearSave();
    setRun(createDailyRun(dateStr));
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

  const renderScreen = () => {
    if (phase === 'home') {
      return (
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
            const saved = savedRun ?? loadRun();
            if (saved) {
              setSavedRun(saved);
              setRun(hydrateRunForResume(saved));
              setPhase('run');
            } else if (authUser && cloudProfile?.cloudSaveSummary) {
              void handleLoadCloudSave();
            }
          }}
          onOpenKnowledge={() => setPhase('knowledge')}
          onOpenSettings={openSettings}
        />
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

    if (phase === 'select' || !run) {
      const selectedStress = clampStressLevel(identity.localStats.lastSelectedStressLevel ?? 0);
      return (
        <CharacterSelectScreen
          selectedId={selectedChar}
          mode={pendingRunMode}
          stressLevel={selectedStress}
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
          onPlayCard={(cardUid, targetUid, _targetAllySlot, targetAssistantSlot) =>
            setRun((prev) =>
              prev ? runPlayCard(prev, cardUid, targetUid, true, targetAssistantSlot) : prev
            )
          }
          onResolveHandChoice={(uids) =>
            setRun((prev) => (prev ? runResolvePendingHandChoice(prev, uids, true) : prev))
          }
          onEndTurn={() => setRun((prev) => (prev ? runEndTurn(prev) : prev))}
          onBeginEndTurn={() => setRun((prev) => (prev ? runBeginEndTurn(prev, true) : prev))}
          onStepEnemyTurn={(enemyUid) =>
            setRun((prev) => (prev ? runStepEnemyTurn(prev, enemyUid, true) : prev))
          }
          onFinishEnemyPhase={() =>
            setRun((prev) => (prev ? runFinishEnemyPhaseToNextTurn(prev) : prev))
          }
          onFinalizeBattle={() => setRun((prev) => (prev ? finalizeBattleIfEnded(prev) : prev))}
          onTenuki={() => setRun((prev) => (prev ? runTriggerTenuki(prev) : prev))}
          onKoTakeback={() => setRun((prev) => (prev ? runTriggerKoTakeback(prev) : prev))}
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
          onPickCard={(defId) => setRun((prev) => (prev ? pickRewardCard(prev, defId) : prev))}
          onSkipCards={() => setRun((prev) => (prev ? skipRewardCards(prev) : prev))}
          onReroll={() => setRun((prev) => (prev ? rerollRewardCards(prev) : prev))}
          onClaimRelic={() => setRun((prev) => (prev ? claimRewardRelic(prev) : prev))}
          onPickBossRelic={(relicId) =>
            setRun((prev) => (prev ? pickBossRewardRelic(prev, relicId) : prev))
          }
          onContinue={() => setRun((prev) => (prev ? finishRewardToMap(prev) : prev))}
        />
      );
    }

    if (run.phase === 'checkpoint') {
      return (
        <CheckpointScreen
          run={run}
          onChoose={(id, payload) =>
            setRun((prev) => (prev ? chooseCheckpointOption(prev, id, payload) : prev))
          }
          onResolveDegradedChoice={(choice) =>
            setRun((prev) => (prev ? resolveDegradedCheckpointChoice(prev, choice) : prev))
          }
          onLeave={() => setRun((prev) => (prev ? returnToMap(prev) : prev))}
        />
      );
    }

    if (run.phase === 'camp') {
      return (
        <CampScreen
          run={run}
          onRest={() => setRun((prev) => (prev ? campRest(prev) : prev))}
          onUpgrade={(uid) => setRun((prev) => (prev ? campUpgradeCard(prev, uid) : prev))}
          onPrune={(uid) => setRun((prev) => (prev ? campPruneCard(prev, uid) : prev))}
          onDraft={(defId) => setRun((prev) => (prev ? campDraftCard(prev, defId) : prev))}
          onLeave={() => setRun((prev) => (prev ? returnToMap(prev) : prev))}
        />
      );
    }

    if (run.phase === 'event') {
      return (
        <EventScreen
          run={run}
          onChoose={(id) => setRun((prev) => (prev ? chooseEventOption(prev, id) : prev))}
          onLeave={() => setRun((prev) => (prev ? returnToMap(prev) : prev))}
        />
      );
    }

    if (run.phase === 'shop') {
      return (
        <ShopScreen
          run={run}
          onBuyCard={(id) => setRun((prev) => (prev ? buyShopCard(prev, id) : prev))}
          onBuyGift={(id) => setRun((prev) => (prev ? buyShopGiftCard(prev, id) : prev))}
          onBuyRelic={(id) => setRun((prev) => (prev ? buyShopRelic(prev, id) : prev))}
          onPurgeCard={(uid) => setRun((prev) => (prev ? purgeShopCard(prev, uid) : prev))}
          onApplyAffix={(uid) => setRun((prev) => (prev ? applyShopAffixToCard(prev, uid) : prev))}
          onRefreshShop={() => setRun((prev) => (prev ? refreshShop(prev) : prev))}
          onLeave={() => setRun((prev) => (prev ? returnToMap(prev) : prev))}
        />
      );
    }

    if (run.phase === 'treasure') {
      return (
        <TreasureScreen
          run={run}
          onOpenChest={() => setRun((prev) => (prev ? openTreasureChest(prev) : prev))}
          onLeave={() => setRun((prev) => (prev ? returnToMap(prev) : prev))}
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
          onEnterNode={(nodeId) => setRun((prev) => (prev ? enterMapNode(prev, nodeId) : prev))}
          onRerollMap={() => setRun((prev) => (prev ? rerollActMap(prev) : prev))}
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
              onPlayCard={(cardUid, targetEnemyUid, targetAllySlot, targetAssistantSlot) => {
                setDevCoop4((prev) => {
                  if (!prev) return prev;
                  const nextRoom = applyCoopAction(prev.room, prev.myPlayerId, {
                    type: 'play_card',
                    cardUid,
                    targetEnemyUid,
                    targetAllySlot,
                    targetAssistantSlot,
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
      {resourceFxList.length > 0 && (
        <ResourceFxOverlay events={resourceFxList} onDone={removeResourceFx} />
      )}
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
          onCancel={() =>
            setRun((prev) => (prev ? resolvePendingRelicDeckPicker(prev, null) : prev))
          }
          onConfirm={(ids) =>
            setRun((prev) => (prev ? resolvePendingRelicDeckPicker(prev, ids[0] ?? null) : prev))
          }
        />
      )}
    </>
  );
}

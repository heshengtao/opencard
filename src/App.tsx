import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { ArkBootIntro, ArkTransitionCurtain } from './components/ArkMotion';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { GameShell } from './components/GameShell';
import { GameLoadingScreen } from './components/GameLoadingScreen';
import { HomeScreen } from './components/HomeScreen';
import { SettingsModalProvider, useSettingsModal } from './components/SettingsContext';
import { useRunChangeEffects } from './components/useRunChangeEffects';
import { getLoadedGameBundle, loadGameBundle, prefetchGameBundle, type GameBundle } from './game/loader';
import type { RunEngine } from './engine/lazy';

/**
 * Screens that are NOT part of a run (compendium / leaderboard / co-op) stay
 * separate on-demand chunks. They are prefetched in the background once the
 * game bundle is ready, so clicking them is normally instant too.
 */
function lazyNamed<K extends string, M extends Record<K, ComponentType<any>>>(
  loader: () => Promise<M>,
  name: K
) {
  return lazy(async () => ({ default: (await loader())[name] }));
}

const CoopLobbyScreen = lazyNamed(() => import('./components/CoopLobbyScreen'), 'CoopLobbyScreen');
const CoopSessionView = lazyNamed(() => import('./components/CoopSessionView'), 'CoopSessionView');
const KnowledgeBaseScreen = lazyNamed(
  () => import('./components/KnowledgeBaseScreen'),
  'KnowledgeBaseScreen'
);
const LeaderboardScreen = lazyNamed(
  () => import('./components/LeaderboardScreen'),
  'LeaderboardScreen'
);

/** Engine helpers backed by the single on-demand game bundle. */
const loadRunEngine = (): Promise<RunEngine> => loadGameBundle().then((bundle) => bundle.run);
const loadCoopEngine = () => loadGameBundle().then((bundle) => bundle.coop);
const getLoadedRunEngine = (): RunEngine | null => getLoadedGameBundle()?.run ?? null;

import { SAVE_KEY } from './engine/saveKey';
import { getStorageAdapter } from './engine/storage';
import type { RunLeaderboardPayload } from './engine/modes';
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
  const [game, setGame] = useState<GameBundle | null>(() => getLoadedGameBundle());
  const [savedRun, setSavedRun] = useState<RunState | null>(null);
  const [hasLocalSave] = useState<boolean>(() => {
    try {
      return Boolean(getStorageAdapter().getItem(SAVE_KEY));
    } catch {
      return false;
    }
  });
  const [saveHydrated, setSaveHydrated] = useState(false);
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

  // Prefetch the single game bundle right after the home screen paints.
  // - With a local save: hydrate it as soon as the bundle arrives so "resume" works immediately.
  // - Fresh visitors: the bundle still warms up in the background, so entering a run is instant.
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;
    const w = window as typeof window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const warm = () => {
      void loadGameBundle()
        .then((bundle) => {
          if (!active) return;
          setGame(bundle);
          if (hasLocalSave) {
            setSavedRun(bundle.run.loadRun());
            setSaveHydrated(true);
          }
        })
        .catch(() => {
          // Network hiccup: the next click / explicit load will retry.
        });
    };
    // Wait until the home page's own resources (fonts / hero art) finished
    // loading so the prefetch never steals bandwidth from the first paint.
    const schedule = () => {
      if (typeof w.requestIdleCallback === 'function') {
        idleId = w.requestIdleCallback(warm, { timeout: 600 });
      } else {
        timer = setTimeout(warm, 150);
      }
    };
    if (document.readyState === 'complete') {
      schedule();
    } else {
      window.addEventListener('load', schedule, { once: true });
    }
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      if (idleId !== null && typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(idleId);
      window.removeEventListener('load', schedule);
    };
  }, [hasLocalSave]);

  // Once the game bundle is in, quietly warm the side screens (compendium /
  // leaderboard / co-op / settings) so opening them never flashes a loader.
  useEffect(() => {
    if (!game) return;
    const timer = setTimeout(() => {
      prefetchGameBundle();
      void import('./components/KnowledgeBaseScreen').catch(() => {});
      void import('./components/LeaderboardScreen').catch(() => {});
      void import('./components/CoopLobbyScreen').catch(() => {});
      void import('./components/CoopSessionView').catch(() => {});
      void import('./components/SettingsModal').catch(() => {});
      void import('./components/LegalModal').catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [game]);

  // Dev-only sandbox routes (/?sandbox=shop|powers|coop4), stripped from production builds.
  useEffect(() => {
    if (import.meta.env.DEV) {
      let active = true;
      void (async () => {
        const mode = new URLSearchParams(window.location.search).get('sandbox');
        if (!mode) return;
        if (mode === 'shop' || mode === 'powers') {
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
    const eng = await loadRunEngine();
    const persisted = eng.getRunForPersistence(run);
    eng.saveRun(persisted);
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
    const eng = await loadRunEngine();
    const hydrated = eng.hydrateRunForResume(res.run);
    const persisted = eng.getRunForPersistence(hydrated);
    eng.saveRun(persisted);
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
      const eng = await loadRunEngine();
      const persisted = eng.getRunForPersistence(run);
      if (!(run.phase === 'battle' && run.battle && run.battle.status !== 'ongoing')) {
        eng.saveRun(persisted);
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
            hasSave: Boolean(savedRun || (!saveHydrated && hasLocalSave) || (authUser && cloudProfile?.cloudSaveSummary)),
            onUploadCloudSave: authUser ? handleUploadCloudSave : undefined,
            onReturnHome: handleSaveExitHome,
            onRestartRun: () => {
              void (async () => {
                const eng = await loadRunEngine();
                eng.clearSave();
                setSavedRun(null);
                setRun(null);
                setPhase('select');
              })();
            },
          }
        : {
            ...commonIdentityHandlers,
            hasSave: Boolean(savedRun || (!saveHydrated && hasLocalSave) || (authUser && cloudProfile?.cloudSaveSummary)),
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
    hasLocalSave,
    saveHydrated,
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
      const eng = getLoadedRunEngine();
      if (!eng) return;
      // Avoid persisting a transient victory/defeat battle frame before death-shatter finishes
      if (run.phase === 'battle' && run.battle && run.battle.status !== 'ongoing') return;
      const persisted = eng.getRunForPersistence(run);
      eng.saveRun(persisted);
      if (run.phase === 'victory' || run.phase === 'defeat') {
        setSavedRun(null);
      } else {
        setSavedRun(persisted);
      }
    }
  }, [run, devSandbox]);

  const startNewRun = (charId: PlayableCharacterId) => {
    void (async () => {
      const eng = await loadRunEngine();
      eng.clearSave();
      const maxUnlocked = getUnlockedStressLevel(identity);
      const chosenStress = Math.min(maxUnlocked, identity.localStats.lastSelectedStressLevel ?? 0);
      const fresh =
        pendingRunMode === 'endless'
          ? eng.createEndlessRun(charId)
          : eng.createInitialRun(charId, undefined, { stressLevel: chosenStress });
      setRun(fresh);
      setPhase('run');
    })();
  };

  const startDailyRun = (dateStr: string) => {
    void (async () => {
      const eng = await loadRunEngine();
      eng.clearSave();
      setRun(eng.createDailyRun(dateStr));
      setPhase('run');
    })();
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

  /** Apply a transition using the lazily loaded run engine. */
  const applyRun = async (fn: (prev: RunState, eng: RunEngine) => RunState) => {
    const eng = await loadRunEngine();
    setRun((prev) => (prev ? fn(prev, eng) : prev));
  };

  const renderScreen = () => {
    if (phase === 'home') {
      return (
        <>
          <HomeScreen
            hasSave={Boolean(savedRun || (!saveHydrated && hasLocalSave) || (authUser && cloudProfile?.cloudSaveSummary))}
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
              void (async () => {
                const eng = await loadRunEngine();
                const saved = savedRun ?? eng.loadRun();
                if (saved) {
                  setSavedRun(saved);
                  setRun(eng.hydrateRunForResume(saved));
                  setPhase('run');
                } else if (authUser && cloudProfile?.cloudSaveSummary) {
                  await handleLoadCloudSave();
                }
              })();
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

    // Every phase below this point belongs to the game bundle (mode select /
    // character select / run). If the background prefetch has not finished yet
    // (fast click on a slow link), show one loader until the bundle arrives.
    if (!game) return <GameLoadingScreen />;
    const G = game;

    if (phase === 'mode_select') {
      return (
        <G.ModeSelectScreen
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
      const maxUnlockedStress = getUnlockedStressLevel(identity);
      const selectedStress = Math.min(
        maxUnlockedStress,
        identity.localStats.lastSelectedStressLevel ?? 0
      );
      return (
        <G.CharacterSelectScreen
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
        <G.BattleScreen
          run={run}
          battle={run.battle}
          fullDeck={run.deck}
          floor={run.floor}
          gold={run.gold}
          onPlayCard={(cardUid, targetUid) =>
            void applyRun((r, eng) => eng.runPlayCard(r, cardUid, targetUid, true))
          }
          onResolveHandChoice={(uids) =>
            void applyRun((r, eng) => eng.runResolvePendingHandChoice(r, uids, true))
          }
          onEndTurn={() => void applyRun((r, eng) => eng.runEndTurn(r))}
          onBeginEndTurn={() => void applyRun((r, eng) => eng.runBeginEndTurn(r, true))}
          onStepEnemyTurn={(enemyUid) =>
            void applyRun((r, eng) => eng.runStepEnemyTurn(r, enemyUid, true))
          }
          onFinishEnemyPhase={() => void applyRun((r, eng) => eng.runFinishEnemyPhaseToNextTurn(r))}
          onFinalizeBattle={() => void applyRun((r, eng) => eng.finalizeBattleIfEnded(r))}
          onTenuki={() => void applyRun((r, eng) => eng.runTriggerTenuki(r))}
          onKoTakeback={() => void applyRun((r, eng) => eng.runTriggerKoTakeback(r))}
          onReturnHome={() => {
            void handleSaveExitHome();
          }}
          onRestartRun={() => {
            void (async () => {
              const eng = await loadRunEngine();
              eng.clearSave();
              setSavedRun(null);
              setRun(null);
              setPhase('select');
            })();
          }}
        />
      );
    }

    if (run.phase === 'reward' && run.reward) {
      return (
        <G.RewardModal
          reward={run.reward}
          gold={run.gold}
          freeReroll={
            run.relics.includes('free_reroll_chip') ||
            run.relics.includes('open_crowdfund') ||
            run.relics.includes('cp_compute_tithe')
          }
          noSkipGold={run.relics.includes('virus_skip_tax')}
          disableSkip={run.relics.includes('cp_compute_tithe')}
          onPickCard={(defId) => void applyRun((r, eng) => eng.pickRewardCard(r, defId))}
          onSkipCards={() => void applyRun((r, eng) => eng.skipRewardCards(r))}
          onReroll={() => void applyRun((r, eng) => eng.rerollRewardCards(r))}
          onClaimRelic={() => void applyRun((r, eng) => eng.claimRewardRelic(r))}
          onPickBossRelic={(relicId) => void applyRun((r, eng) => eng.pickBossRewardRelic(r, relicId))}
          onContinue={() => void applyRun((r, eng) => eng.finishRewardToMap(r))}
        />
      );
    }

    if (run.phase === 'checkpoint') {
      return (
        <G.CheckpointScreen
          run={run}
          onChoose={(id, payload) => void applyRun((r, eng) => eng.chooseCheckpointOption(r, id, payload))}
          onResolveDegradedChoice={(choice) =>
            void applyRun((r, eng) => eng.resolveDegradedCheckpointChoice(r, choice))
          }
          onLeave={() => void applyRun((r, eng) => eng.returnToMap(r))}
        />
      );
    }

    if (run.phase === 'camp') {
      return (
        <G.CampScreen
          run={run}
          onRest={() => void applyRun((r, eng) => eng.campRest(r))}
          onUpgrade={(uid) => void applyRun((r, eng) => eng.campUpgradeCard(r, uid))}
          onPrune={(uid) => void applyRun((r, eng) => eng.campPruneCard(r, uid))}
          onDraft={(defId) => void applyRun((r, eng) => eng.campDraftCard(r, defId))}
          onLeave={() => void applyRun((r, eng) => eng.returnToMap(r))}
        />
      );
    }

    if (run.phase === 'event') {
      return (
        <G.EventScreen
          run={run}
          onChoose={(id) => void applyRun((r, eng) => eng.chooseEventOption(r, id))}
          onLeave={() => void applyRun((r, eng) => eng.returnToMap(r))}
        />
      );
    }

    if (run.phase === 'shop') {
      return (
        <G.ShopScreen
          run={run}
          onBuyCard={(id) => void applyRun((r, eng) => eng.buyShopCard(r, id))}
          onBuyGift={(id) => void applyRun((r, eng) => eng.buyShopGiftCard(r, id))}
          onBuyRelic={(id) => void applyRun((r, eng) => eng.buyShopRelic(r, id))}
          onPurgeCard={(uid) => void applyRun((r, eng) => eng.purgeShopCard(r, uid))}
          onApplyAffix={(uid) => void applyRun((r, eng) => eng.applyShopAffixToCard(r, uid))}
          onLeave={() => void applyRun((r, eng) => eng.returnToMap(r))}
        />
      );
    }

    if (run.phase === 'treasure') {
      return (
        <G.TreasureScreen
          run={run}
          onOpenChest={() => void applyRun((r, eng) => eng.openTreasureChest(r))}
          onLeave={() => void applyRun((r, eng) => eng.returnToMap(r))}
        />
      );
    }

    if (run.phase === 'victory' || run.phase === 'defeat') {
      return (
        <G.RunEndScreen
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
                  void (async () => {
                    const eng = await loadRunEngine();
                    const endlessRun = eng.continueRunIntoEndless(run);
                    setRun(endlessRun);
                    setPhase('run');
                  })();
                }
              : undefined
          }
        />
      );
    }

    return (
      <>
        <G.MapScreen
          run={run}
          onEnterNode={(nodeId) => void applyRun((r, eng) => eng.enterMapNode(r, nodeId))}
          onRerollMap={() => void applyRun((r, eng) => eng.rerollActMap(r))}
          onOpenDeck={() => setShowDeck(true)}
          onGoHome={() => {
            void handleSaveExitHome();
          }}
          onOpenSettings={openSettings}
        />
        {showDeck && <G.DeckModal cards={run.deck} onClose={() => setShowDeck(false)} />}
      </>
    );
  };

  const GameUI = game;
  const DevCoopBattle = GameUI && devCoop4 && devCoop4.room.battle ? GameUI.BattleScreen : null;

  return (
    <>
      <GameShell>
        <div key={activeViewKey} className="game-screen ark-enter-screen">
          <Suspense fallback={<GameLoadingScreen />}>
            {devCoop4 && devCoop4.room.battle && DevCoopBattle ? (
              <DevCoopBattle
                run={devCoop4.run}
                battle={devCoop4.room.battle}
                fullDeck={devCoop4.run.deck}
                floor={devCoop4.room.floor}
                gold={devCoop4.run.gold}
                onPlayCard={(cardUid, targetEnemyUid, targetAllySlot) => {
                  void (async () => {
                    const { applyCoopAction } = await loadCoopEngine();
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
                  })();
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
                    void (async () => {
                      const { applyCoopAction } = await loadCoopEngine();
                      setDevCoop4((prev) => {
                        if (!prev) return prev;
                        const nextRoom = applyCoopAction(prev.room, prev.myPlayerId, {
                          type: 'send_ping',
                          pingId,
                        });
                        return { ...prev, room: nextRoom };
                      });
                    })();
                  },
                  onToggleEndTurn: () => {},
                }}
              />
            ) : (
              renderScreen()
            )}
          </Suspense>
        </div>
      </GameShell>
      <ArkTransitionCurtain
        transitionId={transitionState.id}
        viewKey={transitionState.key}
      />
      {GameUI && toastBatch && (
        <GameUI.RunChangeToastOverlay batch={toastBatch} onDone={dismissToastBatch} />
      )}
      {GameUI && resourceFxList.length > 0 && (
        <GameUI.ResourceFxOverlay events={resourceFxList} onDone={removeResourceFx} />
      )}
      {showBootIntro && <ArkBootIntro onDone={() => setShowBootIntro(false)} />}
      {!showBootIntro && <CookieConsentBanner onOpenLegal={openLegal} />}
      {GameUI && run?.pendingRelicDeckPicker && (
        <GameUI.CardSelectView
          variant="overlay"
          title={ui.shop.innatePickerTitle}
          enTag="// SYSTEM PIN"
          subtitle={ui.shop.innatePickerSub}
          items={run.deck.map((c) => ({ id: c.uid, card: c }))}
          min={1}
          max={1}
          onCancel={() => void applyRun((r, eng) => eng.resolvePendingRelicDeckPicker(r, null))}
          onConfirm={(ids) => void applyRun((r, eng) => eng.resolvePendingRelicDeckPicker(r, ids[0] ?? null))}
        />
      )}
    </>
  );
}

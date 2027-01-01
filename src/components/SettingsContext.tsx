import {
  Suspense,
  createContext,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { RunState } from '../engine/types';
import type { IdentityState } from '../services/identity';
import type { AuthUser } from '../services/leaderboardApi';
import type { CloudSaveSummary, PlayerCareerStats } from '../services/profileApi';
import type { LegalTab } from './LegalModal';

const SettingsModal = lazy(async () => ({
  default: (await import('./SettingsModal')).SettingsModal,
}));
const LegalModal = lazy(async () => ({
  default: (await import('./LegalModal')).LegalModal,
}));

export interface SettingsRunHandlers {
  run?: RunState;
  hasSave?: boolean;
  identity?: IdentityState;
  authUser?: AuthUser | null;
  githubOAuthEnabled?: boolean;
  googleOAuthEnabled?: boolean;
  careerStats?: PlayerCareerStats;
  cloudSaveSummary?: CloudSaveSummary | null;
  onRerollGuest?: () => void;
  onSelectHistoryCodename?: (name: string) => void;
  onDeleteHistoryCodename?: (name: string) => void;
  onLinkGithub?: () => void;
  onLinkGoogle?: () => void;
  onLogout?: () => void;
  onUploadCloudSave?: () => Promise<boolean>;
  onLoadCloudSave?: () => Promise<boolean>;
  onReturnHome?: () => void | Promise<void>;
  onRestartRun?: () => void;
}

interface SettingsModalContextValue {
  isOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  openLegal: (tab?: LegalTab) => void;
  updateRunHandlers: (handlers: SettingsRunHandlers) => void;
}

const DEFAULT_CONTEXT: SettingsModalContextValue = {
  isOpen: false,
  openSettings: () => {},
  closeSettings: () => {},
  openLegal: () => {},
  updateRunHandlers: () => {},
};

const SettingsModalContext = createContext<SettingsModalContextValue>(DEFAULT_CONTEXT);

/**
 * Owns the single application-wide SettingsModal & LegalModal instances so every screen
 * can open them via useSettingsModal() without duplicating modals or prop drilling.
 */
export function SettingsModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [runHandlers, setRunHandlers] = useState<SettingsRunHandlers>({});

  const openSettings = useCallback(() => setIsOpen(true), []);
  const closeSettings = useCallback(() => setIsOpen(false), []);
  const openLegal = useCallback((tab: LegalTab = 'terms') => setLegalTab(tab), []);
  const closeLegal = useCallback(() => setLegalTab(null), []);
  const updateRunHandlers = useCallback((handlers: SettingsRunHandlers) => {
    setRunHandlers(handlers);
  }, []);

  useEffect(() => {
    if (!isOpen && !legalTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (legalTab) closeLegal();
        else closeSettings();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, legalTab, closeSettings, closeLegal]);

  const value = useMemo<SettingsModalContextValue>(
    () => ({ isOpen, openSettings, closeSettings, openLegal, updateRunHandlers }),
    [isOpen, openSettings, closeSettings, openLegal, updateRunHandlers]
  );

  return (
    <SettingsModalContext.Provider value={value}>
      {children}
      {isOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            run={runHandlers.run}
            hasSave={runHandlers.hasSave}
            identity={runHandlers.identity}
            authUser={runHandlers.authUser}
            githubOAuthEnabled={runHandlers.githubOAuthEnabled}
            googleOAuthEnabled={runHandlers.googleOAuthEnabled}
            careerStats={runHandlers.careerStats}
            cloudSaveSummary={runHandlers.cloudSaveSummary}
            onRerollGuest={runHandlers.onRerollGuest}
            onSelectHistoryCodename={runHandlers.onSelectHistoryCodename}
            onDeleteHistoryCodename={runHandlers.onDeleteHistoryCodename}
            onLinkGithub={runHandlers.onLinkGithub}
            onLinkGoogle={runHandlers.onLinkGoogle}
            onLogout={runHandlers.onLogout}
            onUploadCloudSave={runHandlers.onUploadCloudSave}
            onLoadCloudSave={runHandlers.onLoadCloudSave}
            onOpenLegal={openLegal}
            onClose={closeSettings}
            onReturnHome={
              runHandlers.onReturnHome
                ? async () => {
                    await runHandlers.onReturnHome?.();
                    closeSettings();
                  }
                : undefined
            }
            onRestartRun={
              runHandlers.onRestartRun
                ? () => {
                    closeSettings();
                    runHandlers.onRestartRun?.();
                  }
                : undefined
            }
          />
        </Suspense>
      )}
      {legalTab && (
        <Suspense fallback={null}>
          <LegalModal initialTab={legalTab} onClose={closeLegal} />
        </Suspense>
      )}
    </SettingsModalContext.Provider>
  );
}

export function useSettingsModal(): SettingsModalContextValue {
  return useContext(SettingsModalContext);
}

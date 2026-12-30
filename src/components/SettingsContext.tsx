import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { RunState } from '../engine/types';
import type { AuthUser } from '../services/leaderboardApi';
import type { CloudSaveSummary, PlayerCareerStats } from '../services/profileApi';
import { LegalModal, type LegalTab } from './LegalModal';
import { SettingsModal } from './SettingsModal';

export interface SettingsRunHandlers {
  run?: RunState;
  hasSave?: boolean;
  authUser?: AuthUser | null;
  careerStats?: PlayerCareerStats;
  cloudSaveSummary?: CloudSaveSummary | null;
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
        <SettingsModal
          run={runHandlers.run}
          hasSave={runHandlers.hasSave}
          authUser={runHandlers.authUser}
          careerStats={runHandlers.careerStats}
          cloudSaveSummary={runHandlers.cloudSaveSummary}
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
      )}
      {legalTab && <LegalModal initialTab={legalTab} onClose={closeLegal} />}
    </SettingsModalContext.Provider>
  );
}

export function useSettingsModal(): SettingsModalContextValue {
  return useContext(SettingsModalContext);
}

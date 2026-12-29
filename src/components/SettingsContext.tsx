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
import { SettingsModal } from './SettingsModal';

export interface SettingsRunHandlers {
  run?: RunState;
  hasSave?: boolean;
  onReturnHome?: () => void;
  onRestartRun?: () => void;
}

interface SettingsModalContextValue {
  isOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  updateRunHandlers: (handlers: SettingsRunHandlers) => void;
}

const DEFAULT_CONTEXT: SettingsModalContextValue = {
  isOpen: false,
  openSettings: () => {},
  closeSettings: () => {},
  updateRunHandlers: () => {},
};

const SettingsModalContext = createContext<SettingsModalContextValue>(DEFAULT_CONTEXT);

/**
 * Owns the single application-wide SettingsModal instance so every screen can open
 * settings via useSettingsModal() without duplicating modals or prop drilling.
 */
export function SettingsModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [runHandlers, setRunHandlers] = useState<SettingsRunHandlers>({});

  const openSettings = useCallback(() => setIsOpen(true), []);
  const closeSettings = useCallback(() => setIsOpen(false), []);
  const updateRunHandlers = useCallback((handlers: SettingsRunHandlers) => {
    setRunHandlers(handlers);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSettings();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeSettings]);

  const value = useMemo<SettingsModalContextValue>(
    () => ({ isOpen, openSettings, closeSettings, updateRunHandlers }),
    [isOpen, openSettings, closeSettings, updateRunHandlers]
  );

  return (
    <SettingsModalContext.Provider value={value}>
      {children}
      {isOpen && (
        <SettingsModal
          run={runHandlers.run}
          hasSave={runHandlers.hasSave}
          onClose={closeSettings}
          onReturnHome={
            runHandlers.onReturnHome
              ? () => {
                  closeSettings();
                  runHandlers.onReturnHome?.();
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
    </SettingsModalContext.Provider>
  );
}

export function useSettingsModal(): SettingsModalContextValue {
  return useContext(SettingsModalContext);
}

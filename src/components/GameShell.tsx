import { useEffect, type ReactNode } from 'react';

/**
 * Fixed dynamic-viewport game shell. Locks document scrolling only while the game
 * (not Studio mode) is mounted, and isolates all fixed overlays from page content.
 */
export function GameShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('game-lock');
    return () => {
      root.classList.remove('game-lock');
    };
  }, []);

  return <div className="game-shell">{children}</div>;
}

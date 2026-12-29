import { useEffect, useState } from 'react';

export interface BeforeInstallPromptLike {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

export type ClientPlatform = 'ios' | 'android' | 'desktop';

export function detectClientPlatform(userAgent: string, maxTouchPoints = 0): ClientPlatform {
  const ua = userAgent || '';
  if (/iPhone|iPod/i.test(ua)) return 'ios';
  if (/iPad/i.test(ua)) return 'ios';
  // iPadOS 13+ reports a Macintosh UA but has multi-touch
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

let deferredPrompt: BeforeInstallPromptLike | null = null;
const listeners = new Set<(p: BeforeInstallPromptLike | null) => void>();
const attachedTargets = new WeakSet<object>();

function notifyListeners(): void {
  for (const cb of listeners) cb(deferredPrompt);
}

export function initPwaInstallCapture(target?: Window): void {
  const t =
    target ?? (typeof window !== 'undefined' ? (window as unknown as Window) : undefined);
  if (!t || attachedTargets.has(t as object)) return;
  attachedTargets.add(t as object);

  t.addEventListener('beforeinstallprompt', ((e: Event) => {
    e.preventDefault();
    deferredPrompt = e as unknown as BeforeInstallPromptLike;
    notifyListeners();
  }) as EventListener);

  t.addEventListener('appinstalled', (() => {
    deferredPrompt = null;
    notifyListeners();
  }) as EventListener);
}

export function getDeferredInstallPrompt(): BeforeInstallPromptLike | null {
  return deferredPrompt;
}

export function subscribeInstallPrompt(
  cb: (p: BeforeInstallPromptLike | null) => void
): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const p = deferredPrompt;
  if (!p) return 'unavailable';
  try {
    await p.prompt();
    const choice = await p.userChoice;
    if (deferredPrompt === p) {
      deferredPrompt = null;
      notifyListeners();
    }
    return choice.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    if (deferredPrompt === p) {
      deferredPrompt = null;
      notifyListeners();
    }
    return 'unavailable';
  }
}

export function usePwaInstallPrompt(): BeforeInstallPromptLike | null {
  const [prompt, setPrompt] = useState<BeforeInstallPromptLike | null>(() =>
    getDeferredInstallPrompt()
  );
  useEffect(() => {
    setPrompt(getDeferredInstallPrompt());
    return subscribeInstallPrompt(setPrompt);
  }, []);
  return prompt;
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;
  const register = () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // SW registration failure must never break the game itself
    });
  };
  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}

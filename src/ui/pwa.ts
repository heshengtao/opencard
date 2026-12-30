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

export const PWA_PROTOCOL_URL = 'web+opencard://open';

let deferredPrompt: BeforeInstallPromptLike | null = null;
let appInstalled = false;
const listeners = new Set<(p: BeforeInstallPromptLike | null) => void>();
const installedListeners = new Set<(installed: boolean) => void>();
const attachedTargets = new WeakSet<object>();

function notifyListeners(): void {
  for (const cb of listeners) cb(deferredPrompt);
}

function notifyInstalledListeners(): void {
  for (const cb of installedListeners) cb(appInstalled);
}

export function initPwaInstallCapture(target?: Window): void {
  const t =
    target ?? (typeof window !== 'undefined' ? (window as unknown as Window) : undefined);
  if (!t || attachedTargets.has(t as object)) return;
  attachedTargets.add(t as object);

  t.addEventListener('beforeinstallprompt', ((e: Event) => {
    e.preventDefault();
    deferredPrompt = e as unknown as BeforeInstallPromptLike;
    if (appInstalled) {
      appInstalled = false;
      notifyInstalledListeners();
    }
    notifyListeners();
  }) as EventListener);

  t.addEventListener('appinstalled', (() => {
    deferredPrompt = null;
    appInstalled = true;
    notifyListeners();
    notifyInstalledListeners();
  }) as EventListener);
}

export function getDeferredInstallPrompt(): BeforeInstallPromptLike | null {
  return deferredPrompt;
}

export function getPwaInstalledState(): boolean {
  return appInstalled;
}

export function subscribeInstallPrompt(
  cb: (p: BeforeInstallPromptLike | null) => void
): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function subscribePwaInstalled(cb: (installed: boolean) => void): () => void {
  installedListeners.add(cb);
  return () => {
    installedListeners.delete(cb);
  };
}

export async function checkPwaInstalled(nav?: unknown): Promise<boolean> {
  const n = (nav ?? (typeof navigator !== 'undefined' ? navigator : undefined)) as
    | { getInstalledRelatedApps?: () => Promise<Array<unknown>> }
    | null
    | undefined;
  if (!n || typeof n.getInstalledRelatedApps !== 'function') {
    return appInstalled;
  }
  try {
    const apps = await n.getInstalledRelatedApps();
    const detected = Array.isArray(apps) && apps.length > 0;
    if (detected && !appInstalled) {
      appInstalled = true;
      notifyInstalledListeners();
    }
    return detected || appInstalled;
  } catch {
    return appInstalled;
  }
}

export function launchInstalledPwa(win?: Pick<Window, 'location'> | null): boolean {
  const w = win ?? (typeof window !== 'undefined' ? window : null);
  if (!w || !w.location || typeof w.location.assign !== 'function') return false;
  try {
    w.location.assign(PWA_PROTOCOL_URL);
    return true;
  } catch {
    return false;
  }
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
    if (choice.outcome === 'accepted') {
      appInstalled = true;
      notifyInstalledListeners();
      return 'accepted';
    }
    return 'dismissed';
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

export function usePwaInstalled(): boolean {
  const [installed, setInstalled] = useState<boolean>(() => getPwaInstalledState());
  useEffect(() => {
    let active = true;
    setInstalled(getPwaInstalledState());
    const unsub = subscribePwaInstalled((next) => {
      if (active) setInstalled(next);
    });
    void checkPwaInstalled().then((detected) => {
      if (active && detected) setInstalled(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);
  return installed;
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

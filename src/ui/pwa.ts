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
export const PWA_WINDOW_ADJUSTED_KEY = 'opencard_pwa_window_adjusted_v1';

export function computeDesktopPwaTargetSize(
  availWidth: number,
  availHeight: number
): { width: number; height: number } | null {
  if (!Number.isFinite(availWidth) || !Number.isFinite(availHeight)) return null;
  if (availWidth < 1200 || availHeight < 680) return null;
  if (availWidth >= 1600) {
    const height = Math.min(1020, Math.round(availHeight * 0.84));
    const preferredWide = Math.min(1680, Math.round(availWidth * 0.78));
    const width = Math.min(Math.round(availWidth * 0.9), Math.max(preferredWide, Math.round(height * 1.55)));
    return { width, height };
  }
  return {
    width: Math.min(1360, Math.round(availWidth * 0.88)),
    height: Math.min(840, Math.round(availHeight * 0.88)),
  };
}

export function adjustDesktopPwaWindowSize(
  win?: unknown,
  nav?: unknown,
  doc?: unknown
): boolean {
  const w = (win ?? (typeof window !== 'undefined' ? window : null)) as
    | {
        outerWidth?: number;
        outerHeight?: number;
        screen?: { availWidth?: number; availHeight?: number; availLeft?: number; availTop?: number };
        resizeTo?: (width: number, height: number) => void;
        moveTo?: (x: number, y: number) => void;
        sessionStorage?: Storage;
        matchMedia?: (q: string) => { matches: boolean };
        document?: unknown;
      }
    | null;
  const n = (nav ?? (typeof navigator !== 'undefined' ? navigator : null)) as
    | { userAgent?: string; maxTouchPoints?: number; standalone?: boolean }
    | null;
  const d = doc ?? w?.document;
  if (!w || !n || !w.screen || typeof w.resizeTo !== 'function') return false;
  if (detectClientPlatform(n.userAgent ?? '', n.maxTouchPoints ?? 0) !== 'desktop') return false;

  // Inline standalone check matching src/ui/fullscreen.ts so pwa.ts stays zero-cycle
  let standalone = Boolean(n.standalone === true);
  if (!standalone && typeof w.matchMedia === 'function') {
    try {
      const hasFs = Boolean(
        d && ((d as Document).fullscreenElement || (d as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement)
      );
      standalone =
        w.matchMedia('(display-mode: standalone)').matches ||
        w.matchMedia('(display-mode: minimal-ui)').matches ||
        (w.matchMedia('(display-mode: fullscreen)').matches && !hasFs);
    } catch {
      standalone = false;
    }
  }
  if (!standalone) return false;

  try {
    if (w.sessionStorage?.getItem(PWA_WINDOW_ADJUSTED_KEY) === '1') return false;
  } catch {
    // ignore storage failures
  }

  const availW = w.screen.availWidth ?? 0;
  const availH = w.screen.availHeight ?? 0;
  const target = computeDesktopPwaTargetSize(availW, availH);
  if (!target) return false;

  const curW = w.outerWidth ?? 0;
  const curH = w.outerHeight ?? 0;
  if (curW >= target.width - 40 && curH >= target.height - 40) {
    try {
      w.sessionStorage?.setItem(PWA_WINDOW_ADJUSTED_KEY, '1');
    } catch {
      // ignore
    }
    return false;
  }

  try {
    w.resizeTo(target.width, target.height);
    if (typeof w.moveTo === 'function') {
      const left = (w.screen.availLeft ?? 0) + Math.max(0, Math.round((availW - target.width) / 2));
      const top = (w.screen.availTop ?? 0) + Math.max(0, Math.round((availH - target.height) / 2));
      w.moveTo(left, top);
    }
    w.sessionStorage?.setItem(PWA_WINDOW_ADJUSTED_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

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

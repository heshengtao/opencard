/**
 * Cross-browser fullscreen helpers with webkit fallback and safe detection for iOS Safari
 * (where arbitrary-element fullscreen API is unavailable and PWA standalone is the path).
 */

type FullscreenDocLike = {
  fullscreenElement?: Element | null;
  webkitFullscreenElement?: Element | null;
  documentElement?: (Element & FullscreenElementMethods) | null;
  exitFullscreen?: () => Promise<void>;
  webkitExitFullscreen?: () => Promise<void>;
};

type FullscreenElementMethods = {
  requestFullscreen?: (options?: { navigationUI?: 'hide' | 'show' | 'auto' }) => Promise<void>;
  webkitRequestFullscreen?: () => void;
};

export function isStandaloneDisplay(win: unknown, nav: unknown): boolean {
  const w = win as { matchMedia?: (q: string) => { matches: boolean } } | null | undefined;
  if (w && typeof w.matchMedia === 'function') {
    try {
      if (w.matchMedia('(display-mode: standalone)').matches) return true;
      if (w.matchMedia('(display-mode: fullscreen)').matches) return true;
      if (w.matchMedia('(display-mode: minimal-ui)').matches) return true;
    } catch {
      // ignore broken matchMedia implementations
    }
  }
  const n = nav as { standalone?: boolean } | null | undefined;
  return Boolean(n && n.standalone === true);
}

export function getFullscreenElement(doc: unknown): Element | null {
  const d = doc as FullscreenDocLike | null | undefined;
  if (!d) return null;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
}

export function supportsFullscreenApi(doc: unknown, el?: unknown): boolean {
  const d = doc as FullscreenDocLike | null | undefined;
  if (!d) return false;
  const target = (el ?? d.documentElement) as FullscreenElementMethods | null | undefined;
  const hasExit =
    typeof d.exitFullscreen === 'function' || typeof d.webkitExitFullscreen === 'function';
  const hasEnter =
    Boolean(target && typeof target.requestFullscreen === 'function') ||
    Boolean(target && typeof target.webkitRequestFullscreen === 'function');
  return hasExit && hasEnter;
}

/**
 * Toggles fullscreen on documentElement. Returns true when entering fullscreen, false when exiting.
 * Throws if the underlying browser rejects the fullscreen request so callers can show guidance.
 */
export async function toggleFullscreen(doc: Document): Promise<boolean> {
  const d = doc as unknown as FullscreenDocLike;
  if (getFullscreenElement(d)) {
    if (typeof d.exitFullscreen === 'function') {
      await d.exitFullscreen();
    } else if (typeof d.webkitExitFullscreen === 'function') {
      d.webkitExitFullscreen();
    }
    return false;
  }

  const el = d.documentElement as FullscreenElementMethods | null | undefined;
  if (!el) throw new Error('fullscreen-unavailable');
  if (typeof el.requestFullscreen === 'function') {
    try {
      await el.requestFullscreen({ navigationUI: 'hide' });
    } catch (err) {
      // Some mobile browsers reject the options object or navigationUI:'hide' — retry bare call.
      try {
        await el.requestFullscreen();
      } catch {
        throw err;
      }
    }
    return true;
  }
  if (typeof el.webkitRequestFullscreen === 'function') {
    el.webkitRequestFullscreen();
    return true;
  }
  throw new Error('fullscreen-unavailable');
}

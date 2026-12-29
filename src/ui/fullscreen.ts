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

export function isStandaloneDisplay(win: unknown, nav: unknown, doc?: unknown): boolean {
  const w = win as
    | { matchMedia?: (q: string) => { matches: boolean }; document?: unknown }
    | null
    | undefined;
  const targetDoc = doc ?? w?.document;
  if (w && typeof w.matchMedia === 'function') {
    try {
      if (w.matchMedia('(display-mode: standalone)').matches) return true;
      if (w.matchMedia('(display-mode: minimal-ui)').matches) return true;
      // Entering fullscreen via the Fullscreen API also flips (display-mode: fullscreen) in browsers.
      // Only treat it as a locked standalone display when no fullscreenElement is active.
      if (w.matchMedia('(display-mode: fullscreen)').matches && !getFullscreenElement(targetDoc)) {
        return true;
      }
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
 * Exits fullscreen mode if an element is currently fullscreen.
 * Returns true if an exit call was issued, false if not currently in fullscreen.
 */
export async function exitFullscreenIfActive(doc: Document): Promise<boolean> {
  const d = doc as unknown as FullscreenDocLike;
  if (!getFullscreenElement(d)) return false;
  if (typeof d.exitFullscreen === 'function') {
    await d.exitFullscreen();
    return true;
  }
  if (typeof d.webkitExitFullscreen === 'function') {
    await d.webkitExitFullscreen();
    return true;
  }
  return false;
}

/**
 * Toggles fullscreen on documentElement. Returns true when entering fullscreen, false when exiting.
 * Throws if the underlying browser rejects the fullscreen request so callers can show guidance.
 */
export async function toggleFullscreen(doc: Document): Promise<boolean> {
  const d = doc as unknown as FullscreenDocLike;
  if (getFullscreenElement(d)) {
    await exitFullscreenIfActive(doc);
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

export interface QuitGameResult {
  exitedFullscreen: boolean;
  attemptedClose: boolean;
}

/**
 * Attempts to leave the game cleanly: exits fullscreen if active, then asks the window to close.
 * Browsers often block window.close() on user-opened tabs, so callers should show a graceful hint
 * when the window stays open.
 */
export async function attemptQuitGame(
  win: Pick<Window, 'close'> | null | undefined,
  doc: Document | null | undefined
): Promise<QuitGameResult> {
  let exitedFullscreen = false;
  if (doc) {
    try {
      exitedFullscreen = await exitFullscreenIfActive(doc);
    } catch {
      // Proceed to close attempt even if exiting fullscreen fails.
    }
  }
  let attemptedClose = false;
  if (win && typeof win.close === 'function') {
    attemptedClose = true;
    try {
      win.close();
    } catch {
      // Ignore browser close restrictions.
    }
  }
  return { exitedFullscreen, attemptedClose };
}

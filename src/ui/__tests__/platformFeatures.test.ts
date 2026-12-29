import { afterEach, describe, expect, it } from 'vitest';
import { getUIMessages } from '../../i18n';
import {
  attemptQuitGame,
  exitFullscreenIfActive,
  getFullscreenElement,
  isStandaloneDisplay,
  supportsFullscreenApi,
  toggleFullscreen,
} from '../fullscreen';
import {
  getDeferredInstallPrompt,
  initPwaInstallCapture,
  promptPwaInstall,
  subscribeInstallPrompt,
} from '../pwa';

describe('fullscreen capability helpers', () => {
  it('detects standalone display modes from matchMedia and iOS navigator.standalone', () => {
    const winStandalone = {
      matchMedia: (q: string) => ({ matches: q.includes('standalone') }),
    };
    expect(isStandaloneDisplay(winStandalone, {})).toBe(true);

    const winIosStandalone = {
      matchMedia: () => ({ matches: false }),
    };
    expect(isStandaloneDisplay(winIosStandalone, { standalone: true })).toBe(true);
    expect(isStandaloneDisplay(winIosStandalone, { standalone: false })).toBe(false);

    // Entering fullscreen via Fullscreen API flips (display-mode: fullscreen) in browsers,
    // which must NOT be treated as a locked standalone PWA while fullscreenElement is active.
    const winFullscreenMode = {
      matchMedia: (q: string) => ({ matches: q.includes('fullscreen') }),
    };
    const fakeEl = {} as Element;
    expect(isStandaloneDisplay(winFullscreenMode, {}, { fullscreenElement: fakeEl })).toBe(false);
    expect(isStandaloneDisplay(winFullscreenMode, {}, { fullscreenElement: null })).toBe(true);
    expect(
      isStandaloneDisplay(
        { matchMedia: (q: string) => ({ matches: q.includes('standalone') }) },
        {},
        { fullscreenElement: fakeEl }
      )
    ).toBe(true);
  });

  it('exits active fullscreen safely for standard and webkit APIs and no-ops otherwise', async () => {
    let stdExited = 0;
    const stdDoc = {
      fullscreenElement: {} as Element,
      exitFullscreen: async () => {
        stdExited += 1;
        stdDoc.fullscreenElement = null as unknown as Element;
      },
    };
    expect(await exitFullscreenIfActive(stdDoc as unknown as Document)).toBe(true);
    expect(stdExited).toBe(1);
    expect(await exitFullscreenIfActive(stdDoc as unknown as Document)).toBe(false);

    let wkExited = 0;
    const wkDoc = {
      webkitFullscreenElement: {} as Element,
      webkitExitFullscreen: () => {
        wkExited += 1;
      },
    };
    expect(await exitFullscreenIfActive(wkDoc as unknown as Document)).toBe(true);
    expect(wkExited).toBe(1);
  });

  it('attemptQuitGame exits active fullscreen before calling window.close and provides i18n labels', async () => {
    const order: string[] = [];
    const doc = {
      fullscreenElement: {} as Element,
      exitFullscreen: async () => {
        order.push('exitFullscreen');
        doc.fullscreenElement = null as unknown as Element;
      },
    };
    const win = {
      close: () => {
        order.push('close');
      },
    };
    const res = await attemptQuitGame(win, doc as unknown as Document);
    expect(res).toEqual({ exitedFullscreen: true, attemptedClose: true });
    expect(order).toEqual(['exitFullscreen', 'close']);

    const zh = getUIMessages('zh-CN').settings;
    const en = getUIMessages('en').settings;
    expect(zh.fullscreenOn).toBe('退出全屏模式');
    expect(zh.quitGame).toBe('退出游戏');
    expect(zh.quitGameBlockedHint.length).toBeGreaterThan(0);
    expect(zh.quitGameExitedFullscreenHint.length).toBeGreaterThan(0);
    expect(en.fullscreenOn).toBe('Exit Fullscreen');
    expect(en.quitGame).toBe('Quit Game');
    expect(en.quitGameBlockedHint.length).toBeGreaterThan(0);
    expect(en.quitGameExitedFullscreenHint.length).toBeGreaterThan(0);
  });

  it('supports standard and webkit fullscreen element lookup and API detection', () => {
    const el = { requestFullscreen: async () => {} };
    expect(getFullscreenElement({ fullscreenElement: el })).toBe(el);
    expect(getFullscreenElement({ webkitFullscreenElement: el })).toBe(el);
    expect(getFullscreenElement({})).toBeNull();

    // iPhone Safari has exitFullscreen undefined or requestFullscreen missing on arbitrary elements
    expect(supportsFullscreenApi({ exitFullscreen: async () => {} }, {})).toBe(false);
    expect(supportsFullscreenApi({}, el)).toBe(false);
    expect(
      supportsFullscreenApi({ exitFullscreen: async () => {} }, { requestFullscreen: async () => {} })
    ).toBe(true);
    expect(
      supportsFullscreenApi(
        { webkitExitFullscreen: () => {} },
        { webkitRequestFullscreen: () => {} }
      )
    ).toBe(true);
  });

  it('toggles fullscreen state through real side effects and retries plain requestFullscreen when options are rejected', async () => {
    const doc: Record<string, unknown> = {
      documentElement: null as unknown,
      fullscreenElement: null,
    };
    let rejectOptionsOnce = true;
    doc.documentElement = {
      requestFullscreen: (opts?: unknown) => {
        if (opts !== undefined && rejectOptionsOnce) {
          rejectOptionsOnce = false;
          return Promise.reject(new Error('options not supported'));
        }
        doc.fullscreenElement = doc.documentElement;
        return Promise.resolve();
      },
    };
    doc.exitFullscreen = () => {
      doc.fullscreenElement = null;
      return Promise.resolve();
    };

    expect(await toggleFullscreen(doc as unknown as Document)).toBe(true);
    expect(doc.fullscreenElement).toBe(doc.documentElement);
    expect(await toggleFullscreen(doc as unknown as Document)).toBe(false);
    expect(doc.fullscreenElement).toBeNull();
  });
});

describe('client platform detection', () => {
  it('distinguishes iOS devices (including touch iPads with desktop UA) from Android and touch Windows PCs', async () => {
    const { detectClientPlatform } = await import('../pwa');
    expect(
      detectClientPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15', 5)
    ).toBe('ios');
    expect(
      detectClientPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15', 5)
    ).toBe('ios');
    expect(
      detectClientPlatform('Mozilla/5.0 (Linux; Android 14; 23113RKC6C) AppleWebKit/537.36 Chrome/120 Mobile', 5)
    ).toBe('android');
    expect(detectClientPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10)).toBe('desktop');
  });
});

describe('beforeinstallprompt capture store', () => {
  afterEach(async () => {
    // Reset store via a fresh install capture on a clean target and consume any leftover prompt
    const leftover = getDeferredInstallPrompt();
    if (leftover) await leftover.prompt().catch(() => {});
  });

  it('captures beforeinstallprompt, notifies subscribers and consumes prompt on install outcome', async () => {
    const target = new EventTarget() as unknown as Window & EventTarget;
    initPwaInstallCapture(target);

    const seen: Array<unknown> = [];
    const unsubscribe = subscribeInstallPrompt((p) => seen.push(p));

    let promptCalls = 0;
    const fakePrompt = Object.assign(new Event('beforeinstallprompt'), {
      preventDefault: () => {},
      prompt: async () => {
        promptCalls += 1;
      },
      userChoice: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
    });
    target.dispatchEvent(fakePrompt);

    const deferred = getDeferredInstallPrompt();
    expect(deferred).toBe(fakePrompt);
    expect(seen.length).toBeGreaterThanOrEqual(1);

    expect(await promptPwaInstall()).toBe('accepted');
    expect(promptCalls).toBe(1);
    expect(getDeferredInstallPrompt()).toBeNull();
    expect(await promptPwaInstall()).toBe('unavailable');
    unsubscribe();
  });

  it('returns dismissed when user rejects install prompt and clears it for next beforeinstallprompt', async () => {
    const target = new EventTarget() as unknown as Window & EventTarget;
    initPwaInstallCapture(target);

    const dismissedEvent = Object.assign(new Event('beforeinstallprompt'), {
      preventDefault: () => {},
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: 'dismissed' as const, platform: 'web' }),
    });
    target.dispatchEvent(dismissedEvent);
    expect(await promptPwaInstall()).toBe('dismissed');
    expect(getDeferredInstallPrompt()).toBeNull();
  });
});

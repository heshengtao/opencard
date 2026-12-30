import fs from 'node:fs';
import path from 'node:path';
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
  adjustDesktopPwaWindowSize,
  checkPwaInstalled,
  computeDesktopPwaTargetSize,
  getDeferredInstallPrompt,
  getPwaInstalledState,
  initPwaInstallCapture,
  launchInstalledPwa,
  promptPwaInstall,
  PWA_PROTOCOL_URL,
  PWA_WINDOW_ADJUSTED_KEY,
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

describe('installed PWA detection & desktop protocol launch', () => {
  it('detects installed PWA via getInstalledRelatedApps, tracks appinstalled, and resets on beforeinstallprompt', async () => {
    const target = new EventTarget() as unknown as Window & EventTarget;
    initPwaInstallCapture(target);

    target.dispatchEvent(new Event('appinstalled'));
    expect(getPwaInstalledState()).toBe(true);

    const promptEvent = Object.assign(new Event('beforeinstallprompt'), {
      preventDefault: () => {},
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: 'dismissed' as const, platform: 'web' }),
    });
    target.dispatchEvent(promptEvent);
    expect(getPwaInstalledState()).toBe(false);
    expect(await promptPwaInstall()).toBe('dismissed');

    expect(await checkPwaInstalled({})).toBe(false);
    expect(
      await checkPwaInstalled({
        getInstalledRelatedApps: async () => {
          throw new Error('blocked');
        },
      })
    ).toBe(false);
    expect(
      await checkPwaInstalled({
        getInstalledRelatedApps: async () => [],
      })
    ).toBe(false);
    expect(
      await checkPwaInstalled({
        getInstalledRelatedApps: async () => [{ platform: 'webapp', url: 'https://eval.superagentparty.com/manifest.webmanifest' }],
      })
    ).toBe(true);
    expect(getPwaInstalledState()).toBe(true);
  });

  it('launches local desktop PWA via protocol URL and handles unavailable/throwing location safely', () => {
    const seen: string[] = [];
    expect(
      launchInstalledPwa({
        location: { assign: (url: string) => seen.push(url) } as unknown as Location,
      })
    ).toBe(true);
    expect(seen).toEqual([PWA_PROTOCOL_URL]);
    expect(PWA_PROTOCOL_URL).toBe('web+opencard://open');

    expect(launchInstalledPwa(null)).toBe(false);
    expect(
      launchInstalledPwa({
        location: {
          assign: () => {
            throw new Error('denied');
          },
        } as unknown as Location,
      })
    ).toBe(false);
  });

  it('declares self-referencing related_applications, launch_handler, and protocol_handlers in manifest.webmanifest', () => {
    const manifestPath = path.resolve(process.cwd(), 'public', 'manifest.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      prefer_related_applications?: boolean;
      related_applications?: Array<{ platform: string; url: string }>;
      launch_handler?: { client_mode?: string[] };
      protocol_handlers?: Array<{ protocol: string; url: string }>;
    };
    expect(manifest.prefer_related_applications).toBe(false);
    expect(manifest.related_applications?.some((r) => r.platform === 'webapp' && r.url.includes('eval.superagentparty.com'))).toBe(true);
    expect(manifest.related_applications?.some((r) => r.platform === 'webapp' && r.url.includes('opencard.hst97.workers.dev'))).toBe(true);
    expect(manifest.launch_handler?.client_mode).toContain('focus-existing');
    expect(manifest.protocol_handlers?.some((p) => p.protocol === 'web+opencard')).toBe(true);

    for (const loc of ['zh-CN', 'en'] as const) {
      const s = getUIMessages(loc).settings;
      expect(s.pwaOpenDesktopBtn.length).toBeGreaterThan(0);
      expect(s.pwaOpenDesktopCompact.length).toBeGreaterThan(0);
      expect(s.pwaInstalledBtn.length).toBeGreaterThan(0);
      expect(s.pwaRunningInApp.length).toBeGreaterThan(0);
      expect(s.pwaOpenDesktopGuide.length).toBeGreaterThan(0);
      expect(s.pwaOpenDesktopLaunchedHint.length).toBeGreaterThan(0);
      expect(s.pwaAndroidInstalledGuide.length).toBeGreaterThan(0);
      const career = getUIMessages(loc).career;
      expect(career.uploadSaveBtn.length).toBeGreaterThan(0);
      expect(career.loadSaveBtn.length).toBeGreaterThan(0);
      const legal = getUIMessages(loc).legal;
      expect(legal.cookieTitle.length).toBeGreaterThan(0);
      expect(legal.termsSections.length).toBeGreaterThanOrEqual(3);
      expect(legal.privacySections.length).toBeGreaterThanOrEqual(3);
      expect(legal.copyrightSections.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('widescreen desktop PWA initial window sizing', () => {
  it('computes proportional target sizes for laptops and large widescreen monitors', () => {
    expect(computeDesktopPwaTargetSize(1024, 768)).toBeNull();
    const laptop = computeDesktopPwaTargetSize(1440, 900)!;
    expect(laptop.width).toBe(1267);
    expect(laptop.height).toBe(792);

    const fhd = computeDesktopPwaTargetSize(1920, 1080)!;
    expect(fhd.width).toBeGreaterThanOrEqual(1400);
    expect(fhd.height).toBe(907);

    const qhd = computeDesktopPwaTargetSize(2560, 1440)!;
    expect(qhd.width).toBe(1680);
    expect(qhd.height).toBe(1020);
  });

  it('resizes narrow standalone desktop PWA once per session and skips mobile or non-standalone tabs', () => {
    const store = new Map<string, string>();
    const sessionStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    } as unknown as Storage;
    const calls: Array<string> = [];
    const desktopWin = {
      outerWidth: 960,
      outerHeight: 720,
      screen: { availWidth: 2560, availHeight: 1440, availLeft: 0, availTop: 0 },
      resizeTo: (w: number, h: number) => calls.push(`resize:${w}x${h}`),
      moveTo: (x: number, y: number) => calls.push(`move:${x},${y}`),
      sessionStorage,
      matchMedia: (q: string) => ({ matches: q.includes('standalone') }),
    };

    // Non-standalone tab: skip
    expect(
      adjustDesktopPwaWindowSize(
        { ...desktopWin, matchMedia: () => ({ matches: false }) },
        { userAgent: 'Windows NT 10.0', maxTouchPoints: 0 }
      )
    ).toBe(false);
    expect(calls).toHaveLength(0);

    // Mobile UA: skip
    expect(
      adjustDesktopPwaWindowSize(desktopWin, { userAgent: 'Android 14 Mobile', maxTouchPoints: 5 })
    ).toBe(false);
    expect(calls).toHaveLength(0);

    // First launch in standalone desktop on 2560x1440: resize & center once
    expect(
      adjustDesktopPwaWindowSize(desktopWin, { userAgent: 'Windows NT 10.0', maxTouchPoints: 0 })
    ).toBe(true);
    expect(calls).toEqual(['resize:1680x1020', 'move:440,210']);
    expect(store.get(PWA_WINDOW_ADJUSTED_KEY)).toBe('1');

    // Second call in same session: skip
    expect(
      adjustDesktopPwaWindowSize(desktopWin, { userAgent: 'Windows NT 10.0', maxTouchPoints: 0 })
    ).toBe(false);
    expect(calls).toHaveLength(2);
  });
});

#!/usr/bin/env node
/**
 * Real Chromium verification for:
 *  - DeepSeek quote & Home GitHub issue/PR button
 *  - Mobile landscape map auto-centering on current node + finger swipe scrolling (+ rotation)
 *  - Uniformly scaled landscape battle (intent/HP/sprite grouping above hand) + touch/mouse casting + long-press zoom
 *  - Settings button + fullscreen/PWA controls reachable on every screen
 *  - Production PWA manifest/icons/meta, Service Worker install/control, offline reload, /api bypass
 *
 * Usage:
 *   node scripts/verify-mobile-ux-pwa.mjs [--skip-build]
 */
import { chromium } from 'playwright-core';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_BUILD = process.argv.includes('--skip-build');
const SHOT_DIR = path.join(ROOT, 'test-results', 'ux-pwa');
fs.mkdirSync(SHOT_DIR, { recursive: true });

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) if (fs.existsSync(p)) return p;
  throw new Error('Chrome binary not found; set CHROME_PATH.');
}

let passed = 0;
const failures = [];
async function runCase(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (err) {
    failures.push({ name, message: err?.message || String(err) });
    console.error(`FAIL ${name}\n  ${err?.message || err}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

if (!SKIP_BUILD) {
  console.log('Building production bundle for PWA checks...');
  const build = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (build.status !== 0) {
    console.error('Production build failed');
    process.exit(1);
  }
}

const { createServer, preview } = await import('vite');
const devPort = 4750 + Math.floor(Math.random() * 100);
const devServer = await createServer({
  root: ROOT,
  logLevel: 'error',
  appType: 'spa',
  server: { host: '127.0.0.1', port: devPort, strictPort: true, hmr: false, watch: { ignored: ['**/*'] } },
});
await devServer.listen();
const devBase = `http://127.0.0.1:${devPort}`;

const browser = await chromium.launch({ executablePath: findChrome(), headless: true });

async function dismissBoot(page) {
  if (await page.locator('.ark-boot-bar-fill').count()) {
    await page.touchscreen.tap(6, 6).catch(() => page.mouse.click(6, 6));
    await page.waitForTimeout(280);
  }
}

async function goHomeFresh(page) {
  await page.goto(`${devBase}/?fresh=${Date.now()}_${Math.random()}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await dismissBoot(page);
  await page.waitForSelector('[data-screen="home"]');
  await page.waitForTimeout(420);
}

async function seedScenario(page, scenario, floor = 6) {
  const nonce = `${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await page.goto(`${devBase}/?prep=${nonce}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    async ({ scenario, floor }) => {
      const R = await import('/src/engine/run.ts');
      const C = await import('/src/engine/data/cards.ts');
      const REL = await import('/src/engine/data/relics.ts');
      const EV = await import('/src/engine/data/events.ts');
      const defs = Object.values(C.CARDS);
      const resolve = (id) => C.resolveCard({ uid: `p_${id}`, defId: id, upgraded: false });
      const targetedDef = defs.find((d) => d.id === 'ds_whale_leap' && resolve(d.id).target === 'enemy') || defs.find((d) => resolve(d.id).target === 'enemy');

      const prepareNode = (type) => {
        const base = R.createInitialRun('deepseek', 20261226);
        const node = base.map.find((n) => n.floor === 1);
        const prev = base.map.find((n) => n.floor === 0);
        const mapped = base.map.map((n) =>
          n.id === prev.id
            ? { ...n, nextIds: [node.id] }
            : n.id === node.id
              ? { ...n, type, bossId: type === 'boss' ? n.bossId : undefined }
              : n
        );
        return R.enterMapNode({ ...base, currentNodeId: prev.id, map: mapped }, node.id);
      };

      let r = R.createInitialRun('deepseek', 20261226);
      if (scenario === 'map') {
        r.floor = floor;
        r.phase = 'map';
        const target = r.map.find((n) => n.floor === floor) || r.map[0];
        r.currentNodeId = target.id;
        r.map = r.map.map((n) => ({ ...n, cleared: n.floor < floor }));
      } else if (scenario === 'battle') {
        r = prepareNode('battle');
        r.battle = {
          ...r.battle,
          players: [{ ...r.battle.players[0], energy: 12, maxEnergy: 12 }],
        };
      } else if (scenario === 'gesture-battle') {
        r = prepareNode('battle');
        r.battle = {
          ...r.battle,
          players: [
            {
              ...r.battle.players[0],
              energy: 12,
              maxEnergy: 12,
              hand: [
                { uid: 'atk1', defId: targetedDef.id, upgraded: false },
                { uid: 'def1', defId: 'ds_deep_dive', upgraded: false },
                { uid: 'atk2', defId: targetedDef.id, upgraded: false },
              ],
            },
          ],
        };
      } else if (scenario === 'reward') {
        r = prepareNode('battle');
        const cardChoices = [targetedDef.id, 'ds_deep_dive'];
        r = {
          ...r,
          phase: 'reward',
          battle: null,
          reward: {
            gold: 42,
            goldClaimed: false,
            cardChoices,
            cardClaimed: false,
            rerollUsed: false,
            rerollsRemaining: 1,
            isBossReward: false,
          },
        };
      } else if (scenario === 'event') {
        r = prepareNode('event');
        r.activeEvent = { defId: EV.EVENTS[0].id };
      } else if (['checkpoint', 'shop', 'camp', 'treasure'].includes(scenario)) {
        r = prepareNode(scenario);
      } else if (scenario === 'victory') {
        r = { ...r, phase: 'victory', floor: 15, act: 3 };
      }
      localStorage.setItem(R.SAVE_KEY, JSON.stringify(r));
      return r;
    },
    { scenario, floor }
  );

  await page.goto(`${devBase}/?go=${nonce}`, { waitUntil: 'domcontentloaded' });
  await dismissBoot(page);
  await page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).click();
  const screenMap = {
    map: 'map',
    battle: 'battle',
    'gesture-battle': 'battle',
    reward: 'reward',
    checkpoint: 'checkpoint',
    shop: 'shop',
    camp: 'camp',
    treasure: 'treasure',
    event: 'event',
    victory: 'run-end',
  };
  await page.waitForSelector(`[data-screen="${screenMap[scenario] || scenario}"]`, { timeout: 10000 });
  await page.waitForTimeout(550);
}

async function swipeTouch(ctx, page, x, y, dx, dy, steps = 10) {
  const client = await ctx.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= steps; i++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + (dx * i) / steps, y: y + (dy * i) / steps }],
    });
    await page.waitForTimeout(18);
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

// =====================================================================================
// PART A: UI & touch behavior on dev server
// =====================================================================================

await runCase('Home quote + GitHub issue/PR button on desktop 1440x900', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await goHomeFresh(page);
  const info = await page.evaluate(() => {
    const a = document.querySelector('[data-home-github-link]');
    const r = a.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'),
      text: a.textContent, hasSvg: Boolean(a.querySelector('svg')),
      inViewport: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      clickable: Boolean(hit && a.contains(hit)),
      bodyText: document.querySelector('[data-screen="home"]').textContent,
    };
  });
  assert(info.href === 'https://github.com/heshengtao/opencard', `bad href ${info.href}`);
  assert(info.target === '_blank' && info.rel.includes('noopener') && info.rel.includes('noreferrer'), 'link must open new tab safely');
  assert(info.text.includes('去GitHub提issue和PR') && info.hasSvg, 'GitHub link text/icon missing');
  assert(info.inViewport && info.clickable, 'GitHub link not clickable in viewport');
  assert(info.bodyText.includes('今天服务器一点也不繁忙——因为所有算力都被我偷偷拿来想你啦～！'), 'new quote not shown');
  assert(!info.bodyText.includes('服务器偶尔繁忙'), 'old quote still shown');
  await page.screenshot({ path: path.join(SHOT_DIR, 'home-1440x900.png') });
  await ctx.close();
});

for (const vp of [{ name: '390x844', width: 390, height: 844 }, { name: 'land-844x390', width: 844, height: 390 }]) {
  await runCase(`Home GitHub button visible & clickable on mobile ${vp.name}`, async () => {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await goHomeFresh(page);
    const info = await page.evaluate(() => {
      const a = document.querySelector('[data-home-github-link]');
      const r = a.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        text: a.textContent, hasSvg: Boolean(a.querySelector('svg')),
        inViewport: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
        clickable: Boolean(hit && a.contains(hit)),
      };
    });
    assert(info.text.includes('去GitHub提issue和PR') && info.hasSvg && info.inViewport && info.clickable, `mobile GitHub button issue: ${JSON.stringify(info)}`);
    await page.screenshot({ path: path.join(SHOT_DIR, `home-${vp.name}.png`) });
    await ctx.close();
  });
}

for (const vp of [
  { name: 'land-844x390', width: 844, height: 390 },
  { name: 'land-915x327', width: 915, height: 327 },
  { name: 'port-390x844', width: 390, height: 844 },
]) {
  await runCase(`Map landscape/mobile auto-centers on player node & finger swipe works (${vp.name})`, async () => {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await seedScenario(page, 'map', 6);
    const info = await page.evaluate(() => {
      const el = document.querySelector('[data-scroll-region="map"]');
      const cs = getComputedStyle(el);
      const sr = el.getBoundingClientRect();
      const cur = document.querySelector('[data-map-node][aria-current="step"]');
      const cr = cur?.getBoundingClientRect();
      const header = document.querySelector('[data-map-header]').getBoundingClientRect();
      return {
        overflowY: cs.overflowY, touchAction: cs.touchAction,
        sh: el.scrollHeight, ch: el.clientHeight, st: el.scrollTop,
        focusId: el.getAttribute('data-map-focus-node'), currentId: cur?.getAttribute('data-map-node'),
        scroller: { t: sr.top, b: sr.bottom, l: sr.left, r: sr.right },
        node: cr ? { t: cr.top, b: cr.bottom, cy: cr.top + cr.height / 2 } : null,
        headerTop: header.top,
      };
    });
    assert(info.overflowY === 'auto', `map overflowY must be auto, got ${info.overflowY}`);
    assert(info.touchAction.includes('pan-y'), `map touchAction must allow pan-y, got ${info.touchAction}`);
    assert(info.sh > info.ch + 100, `map scroller must have scrollable content: ${JSON.stringify(info)}`);
    assert(info.focusId === info.currentId, `focus node ${info.focusId} != player current node ${info.currentId}`);
    assert(info.node && info.node.t >= info.scroller.t - 2 && info.node.b <= info.scroller.b + 2, `player current node not inside visible map scroller: ${JSON.stringify(info)}`);
    const relCenter = (info.node.cy - info.scroller.t) / (info.scroller.b - info.scroller.t);
    assert(relCenter > 0.3 && relCenter < 0.82, `player node not near center of view (ratio ${relCenter.toFixed(2)})`);

    // Real finger touch swipe downward (moves content down -> scrollTop decreases)
    const sx = (info.scroller.l + info.scroller.r) / 2;
    const sy = info.scroller.t + (info.scroller.b - info.scroller.t) * 0.35;
    await swipeTouch(ctx, page, sx, sy, 0, 120, 10);
    await page.waitForTimeout(350);
    const after = await page.evaluate(() => ({
      st: document.querySelector('[data-scroll-region="map"]').scrollTop,
      headerTop: document.querySelector('[data-map-header]').getBoundingClientRect().top,
    }));
    assert(after.st !== info.st && Math.abs(after.st - info.st) > 15, `touch swipe did not scroll map: ${info.st} -> ${after.st}`);
    assert(Math.abs(after.headerTop - info.headerTop) < 1, 'header moved while map scrolled');

    // Settings gear opens global settings with fullscreen controls
    await page.locator('[data-map-header] button[title="系统设置"], [data-map-header] button[aria-label="系统设置"]').first().click();
    await page.waitForSelector('[data-modal="settings"]');
    assert(await page.locator('[data-fullscreen-toggle]').count() === 1, 'map settings missing fullscreen toggle');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    assert((await page.locator('[data-modal="settings"]').count()) === 0, 'Escape did not close settings modal');

    await page.screenshot({ path: path.join(SHOT_DIR, `map-${vp.name}.png`) });
    await ctx.close();
  });
}

await runCase('Map re-centers on player node and stays touch-scrollable after portrait -> landscape rotation', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await seedScenario(page, 'map', 7);
  const before = await page.evaluate(() => document.querySelector('[data-scroll-region="map"]').scrollTop);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(700);
  const rotated = await page.evaluate(() => {
    const el = document.querySelector('[data-scroll-region="map"]');
    const sr = el.getBoundingClientRect();
    const cur = document.querySelector('[data-map-node][aria-current="step"]');
    const cr = cur.getBoundingClientRect();
    return {
      iw: innerWidth, ih: innerHeight, overflowY: getComputedStyle(el).overflowY,
      st: el.scrollTop, ch: el.clientHeight,
      nodeInView: cr.top >= sr.top - 2 && cr.bottom <= sr.bottom + 2,
    };
  });
  assert(rotated.iw === 844 && rotated.overflowY === 'auto' && rotated.nodeInView, `rotation map state wrong: ${JSON.stringify(rotated)}`);
  await swipeTouch(ctx, page, 320, 150, 0, -110, 10);
  await page.waitForTimeout(300);
  const afterSt = await page.evaluate(() => document.querySelector('[data-scroll-region="map"]').scrollTop);
  assert(afterSt !== rotated.st && before >= 0, `post-rotation swipe failed: ${rotated.st} -> ${afterSt}`);
  await ctx.close();
});

let desktopIntentHpRatio = null;
for (const vp of [
  { name: 'desk-1440x900', width: 1440, height: 900, desktop: true },
  { name: 'land-844x390', width: 844, height: 390 },
  { name: 'land-915x327', width: 915, height: 327 },
  { name: 'port-390x844', width: 390, height: 844 },
]) {
  await runCase(`Battle uniform scale & enemy group above hand (${vp.name})`, async () => {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: !vp.desktop, hasTouch: !vp.desktop, deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    await seedScenario(page, 'battle');
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => {
      const stage = document.querySelector('[data-battle-stage]');
      const m = new DOMMatrixReadOnly(getComputedStyle(stage).transform);
      const enemies = [...document.querySelectorAll('[data-enemy-uid]')].map((e) => {
        const ir = e.querySelector('[data-enemy-intent]')?.getBoundingClientRect();
        const hp = e.querySelector('[data-enemy-hp]');
        const hr = (hp || e.children[1])?.getBoundingClientRect();
        const sr = e.querySelector('[data-enemy-sprite]')?.getBoundingClientRect();
        const er = e.getBoundingClientRect();
        return { itemB: er.bottom, itemW: er.width, intentB: ir?.bottom, intentH: ir?.height, hpT: hr?.top, hpH: hr?.height, spB: sr?.bottom, spH: sr?.height };
      });
      const cardTops = [...document.querySelectorAll('[data-hand-card]')].map((c) => c.getBoundingClientRect().top);
      const cardRects = [...document.querySelectorAll('[data-hand-card]')].map((c) => c.getBoundingClientRect().toJSON());
      const topbar = document.querySelector('[data-battle-topbar]').getBoundingClientRect();
      const hud = document.querySelector('[data-desktop-player-hud], [data-player-hud-strip]')?.getBoundingClientRect();
      return {
        scaleX: m.a, scaleY: m.d, skewB: m.b, skewC: m.c,
        topbarB: topbar.bottom,
        enemies,
        minCardTop: cardTops.length ? Math.min(...cardTops) : innerHeight,
        cardsInViewport: cardRects.every((r) => r.left >= -3 && r.right <= innerWidth + 3 && r.bottom <= innerHeight + 2),
        hudTop: hud?.top ?? innerHeight,
        handScale: document.querySelector('[data-testid="battle-hand-zone"]').getAttribute('data-hand-scale'),
      };
    });

    // Uniform scale on X and Y with zero skew/rotation
    assert(Math.abs(info.scaleX - info.scaleY) < 1e-3 && Math.abs(info.skewB) < 1e-4 && Math.abs(info.skewC) < 1e-4, `stage not uniformly scaled: ${JSON.stringify(info)}`);
    assert(info.cardsInViewport, 'hand cards overflow viewport');
    if (!vp.desktop && vp.width > vp.height) {
      const expectedScale = Math.min(1, vp.width / 1024, vp.height / 720);
      assert(Math.abs(info.scaleX - expectedScale) < 0.01, `landscape stage scale ${info.scaleX} != expected ${expectedScale}`);
      assert(info.scaleX < 0.85, `landscape should scale down desktop composition, got ${info.scaleX}`);
    } else {
      assert(info.scaleX === 1, 'desktop/portrait stage should stay at scale 1');
    }

    for (const e of info.enemies) {
      if (e.intentB === undefined || e.hpT === undefined) continue;
      const gap = e.hpT - e.intentB;
      assert(gap >= -2 && gap <= 14, `intent and HP bar separated by ${gap.toFixed(1)}px on ${vp.name}`);
    }
    if (info.enemies[0]?.intentH && info.enemies[0]?.hpH) {
      const ratio = info.enemies[0].hpH / info.enemies[0].intentH;
      if (vp.desktop) desktopIntentHpRatio = ratio;
      else if (vp.width > vp.height && desktopIntentHpRatio !== null) {
        assert(Math.abs(ratio - desktopIntentHpRatio) / desktopIntentHpRatio < 0.2, `enemy intent/HP ratio ${ratio.toFixed(2)} diverged from desktop ${desktopIntentHpRatio.toFixed(2)} (non-uniform scale)`);
      }
    }

    if (!vp.desktop && vp.width > vp.height) {
      for (const e of info.enemies) {
        assert(e.spB <= info.minCardTop + 4, `enemy sprite bottom ${e.spB.toFixed(1)} overlaps hand top ${info.minCardTop.toFixed(1)}`);
        assert(e.itemB <= info.hudTop + 6, `enemy item bottom ${e.itemB.toFixed(1)} overlaps player HUD top ${info.hudTop.toFixed(1)}`);
      }
    }

    // Dock buttons not covered by hand cards
    const dockBtns = page.locator('[data-dock-control]');
    const n = await dockBtns.count();
    assert(n >= 3, `expected >=3 dock buttons, got ${n}`);
    for (let i = 0; i < n; i++) {
      const ok = await dockBtns.nth(i).evaluate((btn) => {
        const r = btn.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return Boolean(hit && btn.contains(hit));
      });
      assert(ok, `dock button ${i} covered on ${vp.name}`);
    }

    await page.screenshot({ path: path.join(SHOT_DIR, `battle-${vp.name}.png`) });
    await ctx.close();
  });
}

for (const vp of [
  { name: 'land-844x390', width: 844, height: 390 },
  { name: 'land-915x327', width: 915, height: 327 },
]) {
  await runCase(`Landscape touch/mouse drag-to-cast & long-press inspect geometry (${vp.name})`, async () => {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const client = await ctx.newCDPSession(page);

    // 1) Touch targeted drag to enemy
    await seedScenario(page, 'gesture-battle');
    const cb2 = await page.locator('[data-hand-card="atk1"]').boundingBox();
    const eb = await page.locator('[data-enemy-uid]').first().boundingBox();
    const sx = cb2.x + cb2.width / 2, sy = cb2.y + cb2.height * 0.45;
    const tx = eb.x + eb.width / 2, ty = eb.y + eb.height * 0.55;
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
    await page.waitForTimeout(50);
    for (let i = 1; i <= 10; i++) {
      const px = sx + (tx - sx) * (i / 10);
      const py = (sy - 55) + (ty - (sy - 55)) * (i / 10);
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: i < 3 ? sx : px, y: i < 3 ? sy - i * 20 : py }] });
      await page.waitForTimeout(20);
    }
    const arrowStart = await page.evaluate(() => {
      const d = document.querySelector('[data-target-arrow]')?.getAttribute('d') || '';
      const m = d.match(/M\s*([\d.]+)\s+([\d.]+)/);
      return m ? { x: +m[1], y: +m[2] } : null;
    });
    assert(arrowStart && arrowStart.y > 20 && arrowStart.y < vp.height - 40, `target arrow start off-screen: ${JSON.stringify(arrowStart)}`);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(450);
    const handAfterTarget = await page.evaluate(() => JSON.parse(localStorage.getItem('opencard_run_save_v4')).battle.players[0].hand.length);
    assert(handAfterTarget === 2, `targeted touch drag did not play card (hand=${handAfterTarget}, expected 2)`);

    // 2) Touch non-targeted card into arena
    await seedScenario(page, 'gesture-battle');
    const db = await page.locator('[data-hand-card="def1"]').boundingBox();
    await swipeTouch(ctx, page, db.x + db.width / 2, db.y + db.height * 0.45, 0, -110, 10);
    await page.waitForTimeout(400);
    const handAfterDef = await page.evaluate(() => JSON.parse(localStorage.getItem('opencard_run_save_v4')).battle.players[0].hand.map((c) => c.uid));
    assert(!handAfterDef.includes('def1'), `non-targeted touch cast failed: remaining ${JSON.stringify(handAfterDef)}`);

    // 3) Long-press inspect stays below scaled top bar and within viewport
    await seedScenario(page, 'gesture-battle');
    const lb = await page.locator('[data-hand-card="atk2"]').boundingBox();
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lb.x + lb.width / 2, y: lb.y + lb.height * 0.45 }] });
    await page.waitForTimeout(400);
    const zr = await page.locator('[data-hand-card="atk2"]').boundingBox();
    const topbarB = await page.evaluate(() => document.querySelector('[data-battle-topbar]').getBoundingClientRect().bottom);
    assert(zr.width > lb.width * 1.3, `long press did not zoom card: ${lb.width} -> ${zr.width}`);
    assert(zr.y >= topbarB - 2 && zr.y + zr.height <= vp.height - 8, `zoomed card outside safe area: y=${zr.y.toFixed(1)}, bottom=${(zr.y + zr.height).toFixed(1)}, topbarB=${topbarB.toFixed(1)}`);
    await page.screenshot({ path: path.join(SHOT_DIR, `inspect-${vp.name}.png`) });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await ctx.close();
  });
}

// Fullscreen toggle round-trip on desktop Chrome
await runCase('Settings fullscreen toggle enters & exits fullscreen via Fullscreen API (or shows graceful hint)', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await goHomeFresh(page);
  await page.getByRole('button', { name: /系统设置/ }).click();
  await page.waitForSelector('[data-modal="settings"]');
  await page.locator('[data-fullscreen-toggle]').scrollIntoViewIfNeeded();
  await page.locator('[data-fullscreen-toggle]').click();
  await page.waitForTimeout(600);
  const state1 = await page.evaluate(() => {
    const btn = document.querySelector('[data-fullscreen-toggle]');
    return {
      fs: Boolean(document.fullscreenElement),
      hint: Boolean(document.querySelector('[data-fullscreen-hint]')),
      disabled: btn.disabled,
      label: btn.textContent,
    };
  });
  if (state1.fs) {
    assert(!state1.disabled, 'fullscreen toggle button must remain enabled while in fullscreen');
    assert(state1.label.includes('退出全屏模式'), `fullscreen label did not update: ${state1.label}`);
    await page.locator('[data-fullscreen-toggle]').click();
    await page.waitForTimeout(500);
    const state2 = await page.evaluate(() => ({
      fs: Boolean(document.fullscreenElement),
      label: document.querySelector('[data-fullscreen-toggle]').textContent,
    }));
    assert(!state2.fs, 'second click did not exit fullscreen');
    assert(state2.label.includes('开启全屏模式'), `fullscreen label did not revert after exit: ${state2.label}`);
  } else {
    assert(state1.hint, `fullscreen neither entered nor explained: ${JSON.stringify(state1)}`);
  }

  // Also verify Home settings footer has both Save & Close and Quit Game buttons, and Quit shows hint when window.close is blocked
  const footer = await page.evaluate(() => {
    const closeBtn = document.querySelector('[data-settings-close]');
    const quitBtn = document.querySelector('[data-quit-game]');
    return {
      closeText: closeBtn?.textContent ?? '',
      quitText: quitBtn?.textContent ?? '',
    };
  });
  assert(footer.closeText.includes('保存并返回'), `missing close button text: ${footer.closeText}`);
  assert(footer.quitText.includes('退出游戏'), `missing quit button text: ${footer.quitText}`);
  await page.locator('[data-quit-game]').click();
  await page.waitForSelector('[data-quit-game-hint]', { timeout: 2000 });
  await ctx.close();
});

// Settings entry reachable & modal fits on EVERY screen (both portrait & landscape phone sizes)
for (const vp of [{ name: '390x844', width: 390, height: 844 }, { name: 'land-844x390', width: 844, height: 390 }]) {
  await runCase(`Settings button + fullscreen toggle present on EVERY screen (${vp.name})`, async () => {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();

    const verifyModal = async (label) => {
      await page.waitForSelector('[data-modal="settings"]', { timeout: 5000 });
      await page.locator('[data-fullscreen-toggle]').scrollIntoViewIfNeeded();
      const info = await page.evaluate(() => {
        const p = document.querySelector('[data-modal="settings"]');
        const r = p.getBoundingClientRect();
        const ft = document.querySelector('[data-fullscreen-toggle]').getBoundingClientRect();
        return {
          t: r.top, b: r.bottom, vh: innerHeight, ps: p.parentElement.scrollHeight,
          ftVisible: ft.width > 10 && ft.height > 10 && ft.bottom > 0 && ft.top < innerHeight,
          hasPwa: Boolean(document.querySelector('[data-pwa-install-section]')),
        };
      });
      assert(info.t >= -1 && info.b <= info.vh + 1, `${label}: settings modal outside viewport ${JSON.stringify(info)}`);
      assert(info.ps <= info.vh + 2, `${label}: settings backdrop scrollHeight ${info.ps} > vh ${info.vh}`);
      assert(info.ftVisible && info.hasPwa, `${label}: fullscreen toggle or PWA section not visible`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
      assert((await page.locator('[data-modal="settings"]').count()) === 0, `${label}: settings modal did not close`);
    };

    // Home: settings button via nav card (must be unique match for accessible name)
    await goHomeFresh(page);
    assert((await page.getByRole('button', { name: /系统设置/ }).count()) === 1, 'home settings accessible button must be unique');
    await page.getByRole('button', { name: /系统设置/ }).click();
    await page.waitForSelector('[data-modal="settings"]', { timeout: 5000 });
    const homeFooter = await page.evaluate(() => {
      const m = document.querySelector('[data-modal="settings"]').getBoundingClientRect();
      const cb = document.querySelector('[data-settings-close]')?.getBoundingClientRect();
      const qb = document.querySelector('[data-quit-game]')?.getBoundingClientRect();
      return {
        hasClose: Boolean(cb && cb.width > 40 && cb.right <= m.right + 1 && cb.bottom <= innerHeight + 1),
        hasQuit: Boolean(qb && qb.width > 40 && qb.right <= m.right + 1 && qb.bottom <= innerHeight + 1),
      };
    });
    assert(homeFooter.hasClose && homeFooter.hasQuit, `home settings footer buttons out of bounds: ${JSON.stringify(homeFooter)}`);
    await verifyModal('home');

    // Mode select
    await page.locator('[data-screen="home"] nav button').first().click();
    await page.waitForSelector('[data-screen="mode-select"]');
    await page.locator('[data-screen="mode-select"] [data-settings-btn]').first().click();
    await verifyModal('mode-select');

    // Leaderboard
    await page.locator('[data-mode-daily-rank]:visible').first().click();
    await page.waitForSelector('[data-screen="leaderboard"]');
    await page.locator('[data-screen="leaderboard"] [data-settings-btn]').first().click();
    await verifyModal('leaderboard');
    await page.locator('[data-screen="leaderboard"] header button').first().click();
    await page.waitForTimeout(300);

    // Select (from mode select or back)
    if (await page.locator('[data-mode-standard]:visible').count()) {
      await page.locator('[data-mode-standard]:visible').first().click();
      await page.waitForSelector('[data-screen="select"]');
      await page.locator('[data-screen="select"] [data-settings-btn]').first().click();
      await verifyModal('select');
    }

    // Knowledge & Coop lobby from home
    await goHomeFresh(page);
    await page.getByRole('button', { name: /知识库|Compendium/ }).first().click();
    await page.waitForSelector('[data-screen="knowledge"]');
    await page.locator('[data-screen="knowledge"] [data-settings-btn]').first().click();
    await verifyModal('knowledge');

    await goHomeFresh(page);
    await page.getByRole('button', { name: /联合盲测|Co-op/ }).first().click();
    await page.waitForSelector('[data-screen="coop-lobby"]');
    await page.locator('[data-screen="coop-lobby"] [data-settings-btn]').first().click();
    await verifyModal('coop-lobby');

    // Run phases
    for (const sc of ['map', 'battle', 'reward', 'checkpoint', 'shop', 'camp', 'treasure', 'event', 'victory']) {
      await seedScenario(page, sc);
      const btn = sc === 'map'
        ? page.locator('[data-map-header] button[title="系统设置"], [data-map-header] button[aria-label="系统设置"]').first()
        : sc === 'battle'
          ? page.locator('[data-battle-topbar] button[title="系统设置"], [data-battle-topbar] button[aria-label="系统设置"]').first()
          : page.locator('[data-screen] [data-settings-btn]:visible').first();
      await btn.click();
      await verifyModal(sc);
      await page.screenshot({ path: path.join(SHOT_DIR, `screen-${sc}-${vp.name}.png`) });
    }

    await ctx.close();
  });
}

// =====================================================================================
// PART B: Production PWA (manifest, icons, meta, SW install/control, offline, API bypass)
// =====================================================================================

const previewPort = 4900 + Math.floor(Math.random() * 100);
const previewServer = await preview({
  root: ROOT,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: previewPort, strictPort: true },
});
const prodBase = `http://127.0.0.1:${previewPort}`;

try {
  await runCase('Production PWA manifest, icons, meta tags and iOS fullscreen capability metadata', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(prodBase, { waitUntil: 'load' });
    await dismissBoot(page);

    const meta = await page.evaluate(() => {
      const content = (sel) => document.querySelector(sel)?.getAttribute('content') || document.querySelector(sel)?.getAttribute('href');
      return {
        manifest: content('link[rel="manifest"]'),
        theme: content('meta[name="theme-color"]'),
        appleCapable: content('meta[name="apple-mobile-web-app-capable"]'),
        mobileCapable: content('meta[name="mobile-web-app-capable"]'),
        appleTitle: content('meta[name="apple-mobile-web-app-title"]'),
        appleTouch: content('link[rel="apple-touch-icon"]'),
      };
    });
    assert(meta.manifest === '/manifest.webmanifest', `manifest link missing: ${meta.manifest}`);
    assert(meta.appleCapable === 'yes' && meta.mobileCapable === 'yes', 'standalone capable meta missing');
    assert(meta.appleTouch && meta.theme && meta.appleTitle, 'apple-touch-icon or theme meta missing');

    const mfRes = await page.request.get(`${prodBase}/manifest.webmanifest`);
    assert(mfRes.ok(), `manifest HTTP ${mfRes.status()}`);
    const manifest = await mfRes.json();
    assert(['standalone', 'fullscreen'].includes(manifest.display), `bad manifest display ${manifest.display}`);
    assert(Array.isArray(manifest.display_override) && manifest.display_override.includes('fullscreen'), 'manifest display_override should include fullscreen');
    assert(manifest.start_url === '/', 'manifest start_url must be /');
    assert(manifest.icons.length >= 2, 'manifest icons missing');
    for (const icon of manifest.icons) {
      const res = await page.request.get(`${prodBase}${icon.src}`);
      assert(res.ok(), `icon ${icon.src} HTTP ${res.status()}`);
      assert((res.headers()['content-type'] || '').includes('image/png'), `icon ${icon.src} not image/png`);
      const body = await res.body();
      assert(body.length > 500 && body[0] === 0x89 && body[1] === 0x50, `icon ${icon.src} is not a valid PNG`);
    }
    await ctx.close();
  });

  await runCase('Service Worker activates & controls page; offline reload works from precached shell; /api bypasses cache', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(prodBase, { waitUntil: 'load' });
    await dismissBoot(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
    });
    // Give activation/clients.claim a moment, then reload to ensure controlled client
    await page.waitForTimeout(800);
    await page.reload({ waitUntil: 'load' });
    await dismissBoot(page);
    await page.waitForSelector('[data-screen="home"]');
    await page.waitForTimeout(800);

    const swState = await page.evaluate(() => ({
      controlled: Boolean(navigator.serviceWorker.controller),
      caches: null,
    }));
    assert(swState.controlled, 'page is not controlled by service worker after reload');
    // Warm an asset fetch so it is cached
    await page.evaluate(() => fetch('/assets/characters/deepseek.webp').then((r) => r.arrayBuffer()).catch(() => null));
    await page.waitForTimeout(500);

    // Go offline and reload: must boot from SW cached shell + hashed JS bundles
    await ctx.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissBoot(page);
    await page.waitForSelector('[data-screen="home"]', { timeout: 10000 });
    const offlineHomeOk = await page.evaluate(() => Boolean(document.querySelector('[data-home-github-link]')));
    assert(offlineHomeOk, 'offline reload did not render full interactive home');

    // /api must never be served from SW cache while offline
    const apiOffline = await page.evaluate(async () => {
      try {
        const r = await fetch('/api/leaderboard/summary');
        return { resolved: true, status: r.status, headerSW: r.headers.get('x-sw-cache') };
      } catch (e) {
        return { resolved: false, err: String(e) };
      }
    });
    assert(!apiOffline.resolved || apiOffline.status >= 400, `/api request unexpectedly served while offline: ${JSON.stringify(apiOffline)}`);
    await ctx.setOffline(false);
    await ctx.close();
  });
} finally {
  await previewServer.httpServer.close();
  await browser.close();
  await devServer.close();
}

console.log(`\nUX & PWA QA summary: ${passed} passed, ${failures.length} failed.`);
if (failures.length > 0) {
  process.exit(1);
}

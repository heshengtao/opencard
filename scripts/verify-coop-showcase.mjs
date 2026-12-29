#!/usr/bin/env node
/**
 * Real-browser verification + showcase capture for the co-op support update.
 *
 * Prerequisites:
 *   - `npm run dev -- --host 127.0.0.1 --port 5173` is running in DEV mode
 *   - `npm run build:mobile-assets` has been run so mobile art mirrors exist
 *   - `SHOWCASE_BASE_URL` (default http://127.0.0.1:5173) points at the dev server
 *
 * What it checks:
 *   - portrait co-op HUD order: enemies → P-labeled teammates → own HUD → hand
 *   - mouse + touch friendly P-slot targeting via click and drag
 *   - the four teammate status bars stay inside the viewport at 360×640
 *   - knowledge-base coop filter count, interference jump, and compact elemental codex
 *
 * Screenshots are written to docs/screenshots/.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = (process.env.SHOWCASE_BASE_URL || 'http://127.0.0.1:5173').replace(/\/+$/, '');
const CHROME_PATH =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT_DIR = path.resolve(process.cwd(), 'docs/screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
const pageErrors = [];

async function newPage({ width, height, scale = 1, hasTouch = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    hasTouch,
    isMobile: hasTouch,
  });
  const page = await context.newPage();
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (route) => route.fulfill({ status: 200, body: '' }));
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  return { context, page };
}

async function gotoCoop(page) {
  await page.goto(`${BASE_URL}/?sandbox=coop4`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-screen="battle"]', { timeout: 15000 });
  await page.waitForTimeout(1450); // let the scripted demo's initial combat popups fade
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('[data-hand-card] img, [data-coop-teammates-hud] img')];
    await Promise.all(
      imgs.map((img) =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
            })
      )
    );
  });
}

async function boxes(page) {
  return page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    return {
      enemies: [...document.querySelectorAll('[data-enemy-uid]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
      }),
      teammates: rect('[data-coop-teammates-hud]'),
      playerHud: rect('[data-player-hud-strip], [data-desktop-player-hud]'),
      slotBadge: rect('[data-player-hud-strip] [data-player-slot-badge]'),
      hand: rect('[data-testid="battle-hand-zone"]'),
      queue: rect('[data-coop-queue]'),
      mode: document.querySelector('[data-screen="battle"]')?.getAttribute('data-layout-mode'),
      teammatePosition: document
        .querySelector('[data-coop-teammates-hud]')
        ?.getAttribute('data-coop-teammate-hud-position'),
    };
  });
}

async function openKnowledge(page) {
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-screen="home"]', { timeout: 15000 });
  for (let i = 0; i < 10; i++) {
    if (!(await page.locator('.ark-boot-bar-fill').count())) break;
    await page.mouse.click(8, 8);
    await page.waitForTimeout(250);
  }
  await page.getByText('知识库', { exact: true }).click({ force: true });
  await page.waitForSelector('[data-screen="knowledge"]', { timeout: 10000 });
  await page.waitForTimeout(350);
}

// ---------------------------------------------------------------------------
// 1) Portrait 390×844: real card art, P labels and ally-target screenshot
// ---------------------------------------------------------------------------
{
  const { context, page } = await newPage({ width: 390, height: 844, scale: 2 });
  await gotoCoop(page);
  const initial = await boxes(page);
  assert.equal(initial.mode, 'compact-portrait');
  assert.equal(initial.teammatePosition, 'between-enemy-and-player');
  const enemyBottom = Math.max(...initial.enemies.map((e) => e.bottom));
  assert.ok(enemyBottom < initial.teammates.top, `enemies (${enemyBottom}) must stay above teammate bars (${initial.teammates.top})`);
  assert.ok(initial.teammates.bottom < initial.playerHud.top, 'teammate bars must stay above own HUD');
  assert.ok(initial.playerHud.top < initial.hand.top, 'own HUD must stay above the hand fan');
  assert.ok(initial.slotBadge, 'own P1 badge should sit beside the compact status bar');
  assert.ok(
    initial.slotBadge.top >= initial.playerHud.top - 1 &&
      initial.slotBadge.bottom <= initial.playerHud.bottom + 1,
    'P1 badge must stay inside the own HUD band instead of overlapping teammate bars'
  );
  assert.ok(initial.slotBadge.top >= initial.teammates.bottom, 'P1 badge must not overlap teammate bars');
  await page.screenshot({ path: path.join(OUT_DIR, 'coop-mobile-layout.png') });

  const handCountBefore = await page.locator('[data-hand-card]').count();
  const p2BeforeText = await page
    .locator('[data-coop-teammates-hud] [data-ally-slot="1"]')
    .innerText();
  assert.ok(p2BeforeText.includes('18'), 'P2 should start with 18 Armor in the sandbox');
  await page.locator('[data-hand-card="c4_1"]').click();
  await page.waitForTimeout(200);
  const p2 = page.locator('[data-coop-teammates-hud] [data-ally-slot="1"]');
  const p2Box = await p2.boundingBox();
  assert.ok(p2Box, 'P2 target should have a bounding box');
  await page.mouse.move(p2Box.x + p2Box.width / 2, p2Box.y + p2Box.height / 2);
  await page.waitForTimeout(180);
  assert.ok((await page.locator('[data-ally-target-state="hover"]').count()) >= 1);
  await page.screenshot({ path: path.join(OUT_DIR, 'coop-mobile-targeting.png') });

  await p2.click();
  await page.waitForTimeout(260);
  assert.equal(await page.locator('[data-hand-card]').count(), handCountBefore - 1);
  const p2AfterText = await page
    .locator('[data-coop-teammates-hud] [data-ally-slot="1"]')
    .innerText();
  assert.ok(p2AfterText.includes('30'), 'P2 should gain +12 Armor (18 → 30)');
  await page.screenshot({ path: path.join(OUT_DIR, 'coop-mobile-card-queue.png') });
  await context.close();
  console.log('[showcase] portrait 390×844 layout + P targeting: OK');
}

// ---------------------------------------------------------------------------
// 2) Short portrait 360×640: everything must remain on-screen
// ---------------------------------------------------------------------------
{
  const { context, page } = await newPage({ width: 360, height: 640, scale: 1 });
  await gotoCoop(page);
  const b = await boxes(page);
  const enemyTop = Math.min(...b.enemies.map((e) => e.top));
  assert.ok(enemyTop >= 70, `short-screen enemies clipped at top: ${enemyTop}`);
  assert.ok(Math.max(...b.enemies.map((e) => e.bottom)) < b.teammates.top);
  assert.ok(b.teammates.top > 0 && b.teammates.bottom < b.playerHud.top);
  assert.ok(b.playerHud.top < b.hand.top);
  assert.ok(b.slotBadge && b.slotBadge.top >= b.teammates.bottom);
  await page.screenshot({ path: path.join(OUT_DIR, 'coop-mobile-360x640.png') });
  await context.close();
  console.log('[showcase] short portrait 360×640 viewport fit: OK');
}

// ---------------------------------------------------------------------------
// 3) Desktop 1440×900: teammate sprites get P badges + click/drag to target
// ---------------------------------------------------------------------------
{
  const { context, page } = await newPage({ width: 1440, height: 900, scale: 1 });
  await gotoCoop(page);
  await page.locator('[data-hand-card="c4_1"]').click();
  await page.waitForTimeout(200);
  const stage = page.locator('[data-coop-ally-stage="1"]');
  const sb = await stage.boundingBox();
  assert.ok(sb);
  // The lower part of a desktop ally figure sits behind the hand fan; aim at the head/badge area.
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height * 0.18);
  await page.waitForTimeout(180);
  assert.ok((await page.locator('[data-coop-ally-stage="1"]').getAttribute('data-ally-target-state')) === 'hover');
  const badges = await page.locator('[data-coop-slot-badge]').count();
  assert.ok(badges >= 4, 'P1-P4 badges must be visible on desktop');
  await page.screenshot({ path: path.join(OUT_DIR, 'coop-desktop-targeting.png') });
  await context.close();
  console.log('[showcase] desktop P-badge + ally targeting: OK');
}

// ---------------------------------------------------------------------------
// 4) Knowledge Base: plain-text element codex, coop filter and interference cards
// ---------------------------------------------------------------------------
{
  const { context, page } = await newPage({ width: 1440, height: 1050, scale: 1 });
  await openKnowledge(page);
  await page.getByRole('button', { name: '快捷指令' }).click();
  await page.waitForTimeout(300);
  await page.getByText('元素', { exact: true }).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const codex = await page.locator('[data-scroll-region="knowledge"]').innerText();
  for (const piece of ['双元素反应', '炸管融化', '死机短路', '机箱起火', '病毒扩散', '噪音', '胶水披萨', '+50%', '-50%', '50%概率丢失', '两两结算']) {
    assert.ok(codex.includes(piece), `element codex missing: ${piece}`);
  }
  await page.screenshot({ path: path.join(OUT_DIR, 'knowledge-element-codex.png') });

  await page.getByRole('button', { name: '提示词图鉴' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: '干扰', exact: true }).click();
  await page.waitForTimeout(350);
  const interferenceText = await page.locator('[data-scroll-region="knowledge"]').innerText();
  assert.ok(interferenceText.includes('噪音'), 'noise card should be visible in status filter');
  assert.ok(interferenceText.includes('胶水披萨'), 'glue pizza card should be visible in status filter');
  await page.screenshot({ path: path.join(OUT_DIR, 'knowledge-interference-cards.png') });

  // Re-enter with clean filters, then show the dedicated 12-card co-op filter.
  await openKnowledge(page);
  await page.locator('[data-knowledge-coop-filter]').click();
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('[data-knowledge-coop-filter]').getAttribute('aria-checked'),
    'true'
  );
  assert.match(
    await page.locator('[data-scroll-region="knowledge"]').innerText(),
    /DISPLAYING 12 \/ 155/
  );
  assert.equal(await page.locator('[data-coop-card-badge]').count(), 0);
  await page.screenshot({ path: path.join(OUT_DIR, 'knowledge-coop-cards.png') });
  await context.close();
  console.log('[showcase] knowledge-base element codex + interference + coop filter: OK');
}

// ---------------------------------------------------------------------------
// 5) Touch drag-and-drop on a 390×844 phone (CDP touch events)
// ---------------------------------------------------------------------------
{
  const { context, page } = await newPage({ width: 390, height: 844, scale: 1, hasTouch: true });
  await gotoCoop(page);
  const card = await page.locator('[data-hand-card="c4_2"]').boundingBox();
  const target = await page.locator('[data-coop-teammates-hud] [data-ally-slot="3"]').boundingBox();
  assert.ok(card && target);
  const before = await page.locator('[data-hand-card]').count();
  const cdp = await context.newCDPSession(page);
  const point = (x, y) => [{ x, y, radiusX: 3, radiusY: 3, force: 1, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: point(card.x + card.width / 2, card.y + card.height / 2),
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: point(card.x + card.width / 2, card.y + 16),
  });
  await page.waitForTimeout(120);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: point(target.x + target.width / 2, target.y + target.height / 2),
  });
  await page.waitForTimeout(180);
  const hoverCount = await page.locator('[data-ally-target-state="hover"]').count();
  assert.ok(hoverCount >= 1, 'touch drag should highlight P4 status bar');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  assert.equal(await page.locator('[data-hand-card]').count(), before - 1);
  await context.close();
  console.log('[showcase] touch drag-and-drop to P4: OK');
}

await browser.close();
if (pageErrors.length > 0) {
  console.error('[showcase] page errors:', pageErrors);
  process.exit(1);
}
console.log(`[showcase] screenshots written to ${OUT_DIR}`);

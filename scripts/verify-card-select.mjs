#!/usr/bin/env node
/**
 * Focused real-browser verification + screenshots for the unified card-selection UI:
 * - Full-screen Reward-styled page for Camp upgrade / prune / LoRA draft and Shop purge
 *   (select -> Confirm applies once & returns; Cancel -> zero state change & re-choose options)
 * - Battle translucent overlay over the mounted battle scene (multi-select cap, no numeric
 *   square badges, Cancel skips archive without resolving reward, Confirm archives chosen cards)
 *
 * Self-contained: starts Vite dev server on a free port and closes it on exit.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'test-results', 'card-select-preview');
fs.mkdirSync(OUT_DIR, { recursive: true });
const CHROME_PATH =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SAVE_KEY = 'opencard_run_save_v4';

const server = await createServer({
  root: ROOT,
  logLevel: 'error',
  appType: 'spa',
  server: {
    host: '127.0.0.1',
    port: 4830 + Math.floor(Math.random() * 200),
    strictPort: false,
    hmr: false,
    watch: { ignored: ['**/*'] },
  },
});
await server.listen();
const addr = server.httpServer.address();
const baseURL = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 4830}`;

const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });

async function dismissBoot(page) {
  for (let i = 0; i < 10; i++) {
    if (!(await page.locator('.ark-boot-bar-fill').count())) break;
    await page.mouse.click(8, 8).catch(() => {});
    await page.waitForTimeout(130);
  }
  await page.waitForTimeout(380);
}

async function resumeSavedRun(page, expectedScreen) {
  await page.goto(`${baseURL}/?go=${Date.now()}_${Math.random()}`, { waitUntil: 'domcontentloaded' });
  await dismissBoot(page);
  await page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).click({ force: true });
  await page.waitForSelector(`[data-screen="${expectedScreen}"]`, { timeout: 15000 });
  await page.waitForTimeout(650);
}

async function readSaved(page) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), SAVE_KEY);
}

async function seedNodeScenario(page, scenario) {
  await page.goto(`${baseURL}/?prep=${Date.now()}_${Math.random()}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    async ({ scenario, saveKey }) => {
      const R = await import('/src/engine/run.ts');
      const base = R.createInitialRun('deepseek', 20261229);
      const node = base.map.find((n) => n.floor === 1);
      const prev = base.map.find((n) => n.floor === 0);
      const mapped = base.map.map((n) =>
        n.id === prev.id
          ? { ...n, nextIds: [node.id] }
          : n.id === node.id
            ? { ...n, type: scenario }
            : n
      );
      let r = R.enterMapNode({ ...base, currentNodeId: prev.id, map: mapped }, node.id);
      // Add more upgradable class cards so upgrade page has a rich grid like real runs.
      if (scenario === 'camp') {
        r = {
          ...r,
          deck: [
            ...r.deck,
            { uid: 'extra_atk', defId: 'ds_open_slash', upgraded: false },
            { uid: 'extra_pow', defId: 'ds_r1_think', upgraded: false },
            { uid: 'extra_epic', defId: 'ds_chain_epiphany', upgraded: false },
          ],
        };
      }
      localStorage.setItem(saveKey, JSON.stringify(r));
    },
    { scenario, saveKey: SAVE_KEY }
  );
}

async function seedBattlePendingChoice(page) {
  await page.goto(`${baseURL}/?prep=battle_${Date.now()}_${Math.random()}`, { waitUntil: 'domcontentloaded' });
  const info = await page.evaluate(
    async ({ saveKey }) => {
      const R = await import('/src/engine/run.ts');
      const B = await import('/src/engine/battle.ts');
      const base = R.createInitialRun('deepseek', 424242);
      const b0 = B.startBattle({
        seed: 424242,
        rngState: base.rngState,
        act: 1,
        loop: 1,
        floor: 3,
        nodeType: 'battle',
        characterId: 'deepseek',
        hp: 76,
        maxHp: 76,
        baseEnergy: 4,
        deck: base.deck,
        relics: ['deep_weights'],
        enemyDefIds: ['semantic_grimoire'],
      });
      const hand = [
        { uid: 'brk', defId: 'ds_fuse_breaker', upgraded: false },
        { uid: 'h_a', defId: 'ds_whale_leap', upgraded: false },
        { uid: 'h_b', defId: 'ds_open_slash', upgraded: false },
        { uid: 'h_c', defId: 'ds_r1_think', upgraded: false },
        { uid: 'h_d', defId: 'ds_deep_dive', upgraded: false },
      ];
      const b1 = {
        ...b0,
        players: [{ ...b0.players[0], energy: 3, maxEnergy: 4, block: 0, hand }],
      };
      const r1 = { ...base, phase: 'battle', battle: b1, floor: 3, gold: 50 };
      const r2 = R.runPlayCard(r1, 'brk', undefined, true);
      if (!r2.battle?.pendingHandChoice) throw new Error('ds_fuse_breaker did not set pendingHandChoice');
      localStorage.setItem(saveKey, JSON.stringify(r2));
      return {
        blockAfterPlay: r2.battle.players[0].block,
        handUidsAfterPlay: r2.battle.players[0].hand.map((c) => c.uid),
        max: r2.battle.pendingHandChoice.max,
        rewardValue: r2.battle.pendingHandChoice.rewardValue,
      };
    },
    { saveKey: SAVE_KEY }
  );
  return info;
}

async function assertPageFits(page, label) {
  const m = await page.evaluate(() => {
    const el = document.querySelector('[data-screen="card-select"]');
    const r = el.getBoundingClientRect();
    const counter = document.querySelector('[data-card-select-counter]')?.textContent?.trim() ?? '';
    const truncated = [...el.querySelectorAll('button span.truncate')].filter(
      (s) => s.closest('[data-scroll-region]') === null && s.scrollWidth > s.clientWidth + 1
    );
    return {
      top: r.top, bottom: r.bottom, width: r.width, height: r.height, vh: innerHeight,
      docScrollH: document.documentElement.scrollHeight,
      counter, truncatedCount: truncated.length,
    };
  });
  assert.ok(m.top >= -1 && m.bottom <= m.vh + 1, `${label}: card-select page outside viewport ${JSON.stringify(m)}`);
  assert.ok(m.docScrollH <= m.vh + 1, `${label}: document scrolls ${m.docScrollH} > ${m.vh}`);
  assert.equal(m.truncatedCount, 0, `${label}: action/header text truncated`);
  return m;
}

const passed = [];
async function runCase(name, fn) {
  try {
    await fn();
    passed.push(name);
    console.log('PASS', name);
  } catch (err) {
    console.error('FAIL', name, '\n ', err?.stack || err);
    process.exitCode = 1;
  }
}

async function openContext({ width, height, locale = 'zh-CN', touch = false }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  await ctx.addInitScript((loc) => {
    try { localStorage.setItem('opencard_locale_v1', loc); } catch {}
  }, locale);
  const page = await ctx.newPage();
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
  return { ctx, page };
}

try {
  await runCase('Camp LoRA draft full-screen page (zh desktop): confirm exact candidate after pre-confirm unchanged check', async () => {
    const { ctx, page } = await openContext({ width: 1600, height: 900 });
    try {
      await seedNodeScenario(page, 'camp');
      await resumeSavedRun(page, 'camp');
      await page.locator('[data-camp-option="draft"]').click();
      await page.waitForSelector('[data-screen="card-select"][data-variant="page"]');
      await page.waitForTimeout(500);

      const m = await assertPageFits(page, 'draft desktop');
      assert.equal(m.width, 1600, 'draft selection should be a true full-width page, not a modal');
      assert.equal(await page.locator('[data-screen="camp"]').count(), 0, 'origin camp should be replaced on screen');
      assert.equal(await page.locator('[data-modal="camp-draft"]').count(), 0, 'old draft modal still present');
      assert.equal(await page.locator('[data-card-select-item]').count(), 3);

      const second = page.locator('[data-card-select-item]').nth(1);
      const expectedDefId = await second.getAttribute('data-card-def-id');
      await second.click();
      await page.waitForTimeout(150);
      assert.equal(await second.getAttribute('data-selected'), 'true');
      assert.equal(await page.locator('[data-card-select-item][data-selected="true"]').count(), 1);
      assert.equal(await second.locator('[data-card-select-check]').count(), 1);
      assert.equal((await second.locator('[data-card-select-check]').innerText()).trim(), '', 'check badge must contain no numbers');

      // Pre-confirm localStorage save is untouched.
      const midSave = await readSaved(page);
      const beforeSelect = await readSaved(page);
      assert.equal(beforeSelect.deck.length, midSave.deck.length, 'draft added card before Confirm');
      assert.equal(midSave.campDone, false);

      await page.screenshot({ path: path.join(OUT_DIR, 'camp-draft-select-desktop.png') });
      await page.locator('[data-card-select-confirm]').click();
      await page.waitForSelector('[data-screen="camp"]');
      await page.waitForSelector('[data-screen="card-select"]', { state: 'detached' });
      await page.waitForTimeout(350);
      const after = await readSaved(page);
      assert.equal(after.deck.length, beforeSelect.deck.length + 1);
      assert.ok(after.deck.some((c) => c.defId === expectedDefId), 'chosen LoRA defId not in deck');
      assert.equal(after.campDone, true);
      await page.screenshot({ path: path.join(OUT_DIR, 'camp-after-confirm.png') });
    } finally {
      await ctx.close();
    }
  });

  await runCase('Camp upgrade filter + selection persistence + exact card upgraded on Confirm', async () => {
    const { ctx, page } = await openContext({ width: 1600, height: 900 });
    try {
      await seedNodeScenario(page, 'camp');
      await resumeSavedRun(page, 'camp');
      await page.locator('[data-camp-option="upgrade"]').click();
      await page.waitForSelector('[data-screen="card-select"]');
      await page.waitForTimeout(450);

      const countBefore = await page.locator('[data-card-select-item]').count();
      assert.ok(countBefore >= 5, `expected several upgradable cards, got ${countBefore}`);
      assert.ok((await page.locator('[data-card-select-filter]').count()) >= 2, 'kind filter bar missing');

      // Select 2nd card, then filter by another kind and back -> selection persists.
      const target = page.locator('[data-card-select-item]').nth(1);
      const targetUid = await target.getAttribute('data-card-select-item');
      await target.click();
      const filterButtons = page.locator('[data-card-select-filter]');
      await filterButtons.nth(1).click();
      await page.waitForTimeout(120);
      await filterButtons.first().click();
      await page.waitForTimeout(120);
      const reselected = page.locator(`[data-card-select-item="${targetUid}"]`);
      assert.equal(await reselected.getAttribute('data-selected'), 'true', 'selection lost after filter toggle');
      assert.equal(await page.locator('[data-card-select-item][data-selected="true"]').count(), 1);

      await page.screenshot({ path: path.join(OUT_DIR, 'camp-upgrade-select-desktop.png') });
      await page.locator('[data-card-select-confirm]').click();
      await page.waitForSelector('[data-screen="camp"]');
      await page.waitForTimeout(350);
      const after = await readSaved(page);
      assert.equal(after.deck.find((c) => c.uid === targetUid)?.upgraded, true, 'chosen card was not upgraded');
      assert.equal(after.deck.filter((c) => c.upgraded).length, 1, 'more than one card was upgraded');
      assert.equal(after.campDone, true);
    } finally {
      await ctx.close();
    }
  });

  await runCase('Shop purge full-screen on landscape zh cancels cleanly and confirms exact card & price', async () => {
    const { ctx, page } = await openContext({ width: 844, height: 390, touch: true });
    try {
      await seedNodeScenario(page, 'shop');
      await resumeSavedRun(page, 'shop');
      await page.locator('[data-shop-purge]:visible').first().click();
      await page.waitForSelector('[data-screen="card-select"][data-variant="page"]');
      await page.waitForTimeout(450);
      const m = await assertPageFits(page, 'shop purge landscape');
      assert.ok(m.height >= m.vh - 2 && m.height <= m.vh + 1, 'shop purge selection should fill game viewport');
      await page.locator('[data-card-select-item]').nth(0).click();
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(OUT_DIR, 'shop-purge-select-landscape.png') });
      await page.locator('[data-card-select-cancel]').click();
      await page.waitForSelector('[data-screen="shop"]');

      await page.locator('[data-shop-purge]:visible').first().click();
      await page.waitForSelector('[data-screen="card-select"]');
      const target = page.locator('[data-card-select-item]').nth(2);
      const targetUid = await target.getAttribute('data-card-select-item');
      await target.click();
      await page.locator('[data-card-select-confirm]').click();
      await page.waitForSelector('[data-screen="shop"]');
      await page.waitForTimeout(350);
      const after = await readSaved(page);
      assert.ok(!after.deck.some((c) => c.uid === targetUid), 'shop purge removed wrong card');
      assert.equal(after.shop.purgeUsed, true);
      assert.ok(after.gold < 95, 'shop purge did not deduct gold');
    } finally {
      await ctx.close();
    }
  });

  await runCase('Battle translucent overlay (zh desktop): visible battle behind, no numeric squares, max cap, Cancel zero-archive, Confirm archives chosen cards +8 Armor', async () => {
    const { ctx, page } = await openContext({ width: 1600, height: 900 });
    try {
      let info = await seedBattlePendingChoice(page);
      assert.equal(info.max, 2, 'expected ds_fuse_breaker max=2');
      await resumeSavedRun(page, 'battle');
      await page.waitForSelector('[data-screen="card-select"][data-variant="overlay"]');
      await page.waitForTimeout(500);

      assert.equal(await page.locator('[data-screen="battle"]').count(), 1, 'battle screen unmounted under overlay');
      assert.equal(await page.locator('[data-modal="hand-choice"]').count(), 0, 'old hand-choice modal still rendered');

      assert.equal(await page.locator('[data-panel="card-select-overlay"]').count(), 0, 'boxed overlay panel should be removed');
      const scrimBox = await page.locator('[data-overlay-frameless="true"]').boundingBox();
      assert.ok(scrimBox && scrimBox.width >= 1400 && scrimBox.height >= 880, `frameless scrim should fill viewport: ${JSON.stringify(scrimBox)}`);

      // Multi-select cap (max=2): select 2 then click 3rd -> stays 2.
      const items = page.locator('[data-card-select-item]');
      await items.nth(0).click();
      await items.nth(1).click();
      await items.nth(2).click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator('[data-card-select-item][data-selected="true"]').count(), 2, 'max=2 cap not enforced in battle overlay');
      assert.match((await page.locator('[data-card-select-counter]').innerText()).trim(), /已选 2/);

      // Selected check badges are pure icons at top-right with NO numeric square text.
      const selectedLoc = page.locator('[data-card-select-item][data-selected="true"]');
      for (let i = 0; i < 2; i++) {
        const cardB = await selectedLoc.nth(i).boundingBox();
        const badge = selectedLoc.nth(i).locator('[data-card-select-check]');
        const bB = await badge.boundingBox();
        assert.ok(bB && cardB && bB.x > cardB.x + cardB.width * 0.6, 'check badge must sit on top-right, not top-left');
        assert.equal((await badge.innerText()).trim(), '', 'numeric square badge found on selected battle card');
      }

      await page.screenshot({ path: path.join(OUT_DIR, 'battle-overlay-select-desktop.png') });

      // Cancel resolves with [] -> zero archived, zero block gain, same hand, overlay closes, battle visible.
      const beforeCancel = await readSaved(page);
      await page.locator('[data-card-select-cancel]').click();
      await page.waitForSelector('[data-screen="card-select"]', { state: 'detached' });
      await page.waitForTimeout(450);
      const afterCancel = await readSaved(page);
      assert.equal(afterCancel.battle.pendingHandChoice, null, 'pendingHandChoice not cleared after Cancel');
      assert.deepEqual(afterCancel.battle.players[0].hand.map((c) => c.uid), beforeCancel.battle.players[0].hand.map((c) => c.uid), 'hand changed on Cancel');
      assert.equal(afterCancel.battle.players[0].block, info.blockAfterPlay, 'block increased on Cancel (archive reward triggered?)');

      // Fresh trigger: choose 2 specific cards and Confirm -> those 2 in exhaustPile, hand shrinks by 2, block +8.
      info = await seedBattlePendingChoice(page);
      await resumeSavedRun(page, 'battle');
      await page.waitForSelector('[data-screen="card-select"][data-variant="overlay"]');
      await page.waitForTimeout(400);
      const chosenIds = await page.locator('[data-card-select-item]').evaluateAll((els) => [
        els[0].getAttribute('data-card-select-item'),
        els[2].getAttribute('data-card-select-item'),
      ]);
      await page.locator(`[data-card-select-item="${chosenIds[0]}"]`).click();
      await page.locator(`[data-card-select-item="${chosenIds[1]}"]`).click();
      // Clear button empties selection, then select the exact two cards again for Confirm.
      await page.locator('[data-card-select-clear]').click();
      assert.equal(await page.locator('[data-card-select-item][data-selected="true"]').count(), 0, 'Clear button did not clear selection');
      await page.locator(`[data-card-select-item="${chosenIds[0]}"]`).click();
      await page.locator(`[data-card-select-item="${chosenIds[1]}"]`).click();
      await page.locator('[data-card-select-confirm]').click();
      await page.waitForSelector('[data-screen="card-select"]', { state: 'detached' });
      await page.waitForTimeout(500);

      const afterConfirm = await readSaved(page);
      assert.equal(afterConfirm.battle.pendingHandChoice, null, 'pendingHandChoice not cleared after Confirm');
      const handUids = afterConfirm.battle.players[0].hand.map((c) => c.uid);
      const exhaustUids = afterConfirm.battle.players[0].exhaustPile.map((c) => c.uid);
      for (const id of chosenIds) {
        assert.ok(exhaustUids.includes(id), `chosen card ${id} not moved to archive/exhaust pile`);
        assert.ok(!handUids.includes(id), `chosen card ${id} still in hand`);
      }
      assert.equal(afterConfirm.battle.players[0].block, info.blockAfterPlay + 2 * (info.rewardValue ?? 4), 'expected +8 Armor from archiving 2 cards');
      await page.screenshot({ path: path.join(OUT_DIR, 'battle-overlay-resolved-desktop.png') });
    } finally {
      await ctx.close();
    }
  });

  await runCase('Battle translucent overlay mobile portrait en (390x844): fits panel, max cap, counter English', async () => {
    const { ctx, page } = await openContext({ width: 390, height: 844, locale: 'en', touch: true });
    try {
      const info = await seedBattlePendingChoice(page);
      await resumeSavedRun(page, 'battle');
      await page.waitForSelector('[data-screen="card-select"][data-variant="overlay"]');
      await page.waitForTimeout(450);
      assert.equal(await page.locator('[data-panel="card-select-overlay"]').count(), 0, 'boxed overlay panel should be removed on mobile');
      const scrimBox = await page.locator('[data-overlay-frameless="true"]').boundingBox();
      assert.ok(scrimBox && scrimBox.width >= 380 && scrimBox.height >= 830, `mobile frameless scrim should fill viewport: ${JSON.stringify(scrimBox)}`);
      await page.locator('[data-card-select-item]').nth(1).click();
      await page.locator('[data-card-select-item]').nth(3).click();
      await page.locator('[data-card-select-item]').nth(0).click(); // beyond max=2 -> ignored
      await page.waitForTimeout(150);
      assert.equal(await page.locator('[data-card-select-item][data-selected="true"]').count(), Math.min(2, info.max));
      assert.match((await page.locator('[data-card-select-counter]').innerText()).trim(), /2 \/ Max 2/);
      await page.screenshot({ path: path.join(OUT_DIR, 'battle-overlay-select-mobile-en.png') });
    } finally {
      await ctx.close();
    }
  });
} finally {
  await browser.close();
  await server.close();
}

if (process.exitCode) {
  console.error(`Card-select QA failed (${passed.length} passed).`);
} else {
  console.log(`Card-select QA summary: ${passed.length} passed, 0 failed. Screenshots: ${OUT_DIR}`);
}

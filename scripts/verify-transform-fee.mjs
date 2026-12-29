#!/usr/bin/env node
/**
 * Real Chromium verification for:
 *  1. Cost-increase sticker & red cost badge (mixed comparison + real Token Siphon tax on turn start)
 *  2. Run-level card_transform animation (event transformRandomBasicCard & checkpoint t2_rewrite_basics)
 *     instead of card_gain + card_remove or no animation
 *  3. In-battle enemy morph_hand hand-card flip animation
 *
 * Usage: node scripts/verify-transform-fee.mjs
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'test-results', 'transform-fee');
fs.mkdirSync(OUT_DIR, { recursive: true });

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome/Chromium binary found. Set CHROME_PATH.');
}

async function startVite() {
  if (process.env.BASE_URL) {
    return { baseURL: process.env.BASE_URL.replace(/\/$/, ''), async stop() {} };
  }
  const { createServer } = await import('vite');
  const port = 4500 + Math.floor(Math.random() * 500);
  const server = await createServer({
    root: ROOT,
    logLevel: 'error',
    appType: 'spa',
    server: {
      host: '127.0.0.1',
      port,
      strictPort: true,
      hmr: false,
      watch: { ignored: ['**/*'] },
    },
  });
  await server.listen();
  return {
    baseURL: `http://127.0.0.1:${port}`,
    async stop() {
      await server.close();
    },
  };
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function seedRunAndResume(page, baseURL, scenario) {
  const nonce = `${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await page.goto(`${baseURL}/?prep=${nonce}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async (sc) => {
    const R = await import('/src/engine/run.ts');
    const B = await import('/src/engine/battle.ts');
    const localStorageKey = 'opencard_run_save_v4';

    const makeBattle = (seed) => {
      const base = R.createInitialRun('deepseek', seed);
      const origin = base.map.find((n) => n.floor === 0);
      const nextId = origin?.nextIds[0] ?? base.map.find((n) => n.floor === 1)?.id;
      const started = R.enterMapNode(origin ? { ...base, currentNodeId: origin.id } : base, nextId);
      if (!started.battle) {
        // Fallback: directly startBattle if map path isn't a normal battle
        const b = B.startBattle({
          seed,
          rngState: seed + 17,
          nodeType: 'battle',
          characterId: 'deepseek',
          hp: 70,
          maxHp: 70,
          baseEnergy: 3,
          deck: base.deck,
          relics: base.relics,
          enemyDefIds: ['overfit_sentinel'],
        });
        return { ...base, phase: 'battle', battle: b, currentNodeId: nextId };
      }
      return started;
    };

    let run;
    if (sc === 'cost-stickers') {
      run = makeBattle(7101);
      const hand = [
        { uid: 'fee_norm', defId: 'ds_whale_leap', upgraded: false },
        { uid: 'fee_plus1', defId: 'ds_deep_dive', upgraded: false, tempCostOverride: 2 },
        { uid: 'fee_plus2', defId: 'ds_r1_think', upgraded: false, tempCostOverride: 3 },
        { uid: 'fee_minus1', defId: 'ds_mit_license', upgraded: false, tempCostOverride: 0 },
        { uid: 'fee_heavy1', defId: 'ds_local_deploy', upgraded: false, tempCostOverride: 4 },
      ];
      run = {
        ...run,
        phase: 'battle',
        battle: {
          ...run.battle,
          players: [
            { ...run.battle.players[0], energy: 10, maxEnergy: 10, hand },
          ],
          enemies: run.battle.enemies.map((e) => ({ ...e, hp: 500, maxHp: 500 })),
        },
      };
    } else if (sc === 'cost-tax-turn') {
      run = makeBattle(7102);
      run = {
        ...run,
        phase: 'battle',
        battle: {
          ...run.battle,
          turn: 1,
          players: [
            {
              ...run.battle.players[0],
              energy: 8,
              counters: { ...run.battle.players[0].counters, siphonCostTax: 3 },
            },
          ],
          enemies: run.battle.enemies.map((e, i) => ({
            ...e,
            hp: 600,
            maxHp: 600,
            alive: true,
            currentIntent: { type: 'attack', value: 1, label: '轻击' },
            intents: [{ type: 'attack', value: 1, label: '轻击' }],
          })).slice(0, 1),
        },
      };
    } else if (sc === 'event-transform') {
      const base = R.createInitialRun('deepseek', 616);
      const created = R.createActiveEventForRun(
        { ...base, phase: 'event', floor: 5 },
        'tensor_mutation_pool'
      );
      run = {
        ...base,
        phase: 'event',
        floor: 5,
        rngState: created.rngState,
        activeEvent: created.activeEvent,
      };
    } else if (sc === 'checkpoint-transform') {
      const base = R.createInitialRun('deepseek', 909);
      run = R.enterMapNode({ ...base, currentNodeId: 'f0' }, 'f0_c0');
      if (run.phase !== 'checkpoint' || !run.activeCheckpoint) {
        run = {
          ...base,
          phase: 'checkpoint',
          floor: 0,
          activeCheckpoint: {
            pioneerId: 'turing_spark',
            options: [{ id: 't2_rewrite_basics', slot: 2 }],
          },
        };
      } else {
        run = {
          ...run,
          activeCheckpoint: {
            ...run.activeCheckpoint,
            pioneerId: 'turing_spark',
            options: [
              { id: 't1_tape_prune', slot: 1 },
              { id: 't2_rewrite_basics', slot: 2 },
              { id: 't1_axiom_preheat', slot: 1 },
            ],
          },
        };
      }
    } else if (sc === 'battle-morph-hand') {
      run = makeBattle(7103);
      run = {
        ...run,
        phase: 'battle',
        battle: {
          ...run.battle,
          players: [
            {
              ...run.battle.players[0],
              energy: 6,
              maxEnergy: 6,
              retainHandThisTurn: true,
            },
          ],
          enemies: run.battle.enemies
            .map((e, idx) => ({
              ...e,
              hp: 600,
              maxHp: 600,
              alive: idx === 0,
              currentIntent:
                idx === 0
                  ? { type: 'morph_hand', value: 4, secondaryValue: 0, label: 'AI 换脸变形' }
                  : e.currentIntent,
            }))
            .slice(0, 1),
        },
      };
    }

    localStorage.setItem(localStorageKey, JSON.stringify(run));
    localStorage.setItem('opencard_locale_v1', 'zh-CN');
  }, scenario);

  await page.waitForSelector('[data-screen]', { timeout: 30000 });
  await page.goto(`${baseURL}/?play=${nonce}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-screen="home"]', { timeout: 30000 });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const resumeBtn = page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).first();
  await resumeBtn.waitFor({ state: 'visible', timeout: 20000 });
  await resumeBtn.click();
}

const server = await startVite();
const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
});

const results = [];
const pageErrors = [];

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  // ---- 1. Mixed cost stickers on hand cards ----
  await seedRunAndResume(page, server.baseURL, 'cost-stickers');
  await page.waitForSelector('[data-screen="battle"]', { timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelectorAll('[data-hand-card] [data-card-status="cost_increased"]').length === 3,
    undefined,
    { timeout: 10000 }
  );
  const stickerTexts = await page.$$eval('[data-hand-card] [data-card-status]', (els) =>
    els.map((e) => `${e.getAttribute('data-card-status')}:${e.textContent?.trim()}`)
  );
  assert(stickerTexts.some((t) => t.includes('cost_increased:+1 费')), `Expected +1 费 sticker, got ${stickerTexts.join(', ')}`);
  assert(stickerTexts.some((t) => t.includes('cost_increased:+2 费')), `Expected +2 费 sticker, got ${stickerTexts.join(', ')}`);
  assert(stickerTexts.some((t) => t.includes('discounted:-1 费')), `Expected -1 费 sticker, got ${stickerTexts.join(', ')}`);
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(OUT_DIR, '01-cost-stickers-hand.png') });
  results.push('PASS 1: mixed cost-increase (+1/+2) & discount (-1) stickers render on hand cards');

  // ---- 2. Real Token Siphon tax on next turn start produces surcharge stickers ----
  await seedRunAndResume(page, server.baseURL, 'cost-tax-turn');
  await page.waitForSelector('[data-screen="battle"]', { timeout: 10000 });
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /结束回合/ }).first().click();
  await page.waitForFunction(
    () => document.querySelectorAll('[data-hand-card] [data-card-status="cost_increased"]').length >= 1,
    undefined,
    { timeout: 25000 }
  );
  const taxedCheck = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('opencard_run_save_v4') || 'null');
    const hand = saved?.battle?.players?.[0]?.hand ?? [];
    return hand
      .filter((c) => c.tempCostOverride !== undefined && c.tempCostOverride > 1)
      .map((c) => ({ uid: c.uid, defId: c.defId, override: c.tempCostOverride }));
  });
  assert(taxedCheck.length >= 1, `Expected taxed cards in saved battle state, got ${JSON.stringify(taxedCheck)}`);
  const taxedStickers = await page.$$eval('[data-hand-card] [data-card-status="cost_increased"]', (els) =>
    els.map((e) => e.textContent?.trim())
  );
  assert(taxedStickers.length >= 1, 'Expected cost_increased sticker DOM for taxed cards');
  await page.screenshot({ path: path.join(OUT_DIR, '02-cost-tax-real-turn.png') });
  results.push(`PASS 2: real Token Siphon tax produced surcharge stickers ${JSON.stringify(taxedStickers)}`);

  // ---- 3. Event transform triggers card_transform animation (no gain/remove) ----
  await seedRunAndResume(page, server.baseURL, 'event-transform');
  await page.waitForSelector('[data-screen="event"]', { timeout: 10000 });
  await page.locator('[data-event-choice="mutate_starter"]').first().click();

  const evToast = page.locator('[data-run-change-toast]');
  await evToast.waitFor({ timeout: 5000 });
  const evMode = await evToast.getAttribute('data-fx-mode');
  assert(evMode === 'transform', `Expected fx-mode transform for event, got ${evMode}`);
  const evKinds = await page.locator('[data-toast-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-toast-item')));
  assert(evKinds.every((k) => k === 'card_transform'), `Expected only card_transform items, got ${JSON.stringify(evKinds)}`);
  assert(evKinds.length === 1, `Expected exactly 1 transform item for event, got ${evKinds.length}`);

  // Before reveal: old card visible with 卡牌变形 label
  const preRevealed = await page.locator('[data-morph-stage]').getAttribute('data-morph-revealed');
  assert(preRevealed === 'false', `Expected pre-reveal old card stage initially, got ${preRevealed}`);
  await page.screenshot({ path: path.join(OUT_DIR, '03-event-transform-before.png') });

  // Revealed: new card + morph burst sparks & rings
  await page.waitForSelector('[data-morph-stage][data-morph-revealed="true"]', { timeout: 3000 });
  await page.waitForTimeout(170);
  const toDefId = await page.locator('[data-morph-to-card]').getAttribute('data-morph-to-card');
  const sparkCount = await page.locator('[data-fx-morph-spark]').count();
  assert(sparkCount >= 20, `Expected morph sparks in DOM, got ${sparkCount}`);
  assert(Boolean(toDefId), 'Expected data-morph-to-card on new card');
  await page.screenshot({ path: path.join(OUT_DIR, '04-event-transform-after.png') });

  await evToast.waitFor({ state: 'detached', timeout: 6000 });
  const afterEventDeck = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('opencard_run_save_v4') || 'null');
    return saved.deck.map((c) => ({ uid: c.uid, defId: c.defId }));
  });
  assert(afterEventDeck.some((c) => c.defId === toDefId), `Transformed card ${toDefId} not found in saved deck`);
  results.push(`PASS 3: event mutate_starter plays card_transform (old -> ${toDefId}) with zero gain/remove items`);

  // ---- 4. Checkpoint t2_rewrite_basics transforms multiple cards with morph animation ----
  await seedRunAndResume(page, server.baseURL, 'checkpoint-transform');
  await page.waitForSelector('[data-screen="checkpoint"]', { timeout: 10000 });
  await page.locator('[data-checkpoint-option="t2_rewrite_basics"]').first().click();

  const cpToast = page.locator('[data-run-change-toast]');
  await cpToast.waitFor({ timeout: 5000 });
  const cpMode = await cpToast.getAttribute('data-fx-mode');
  assert(cpMode === 'transform', `Expected fx-mode transform for checkpoint, got ${cpMode}`);
  const cpKinds = await page.locator('[data-toast-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-toast-item')));
  assert(cpKinds.every((k) => k === 'card_transform'), `Expected ONLY card_transform in checkpoint toast, got ${JSON.stringify(cpKinds)}`);
  assert(cpKinds.length >= 2, `Expected multiple transformed basic cards shown, got ${cpKinds.length}`);
  await page.screenshot({ path: path.join(OUT_DIR, '05-checkpoint-transform-before.png') });

  await page.waitForSelector('[data-morph-stage][data-morph-revealed="true"]', { timeout: 3000 });
  await page.waitForTimeout(210);
  const toDefIds = await page.locator('[data-morph-to-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-morph-to-card')));
  assert(toDefIds.every((id) => id && id !== 'ds_whale_leap'), `Expected non-basic transformed cards, got ${toDefIds.join(',')}`);
  await page.screenshot({ path: path.join(OUT_DIR, '06-checkpoint-transform-after.png') });
  results.push(`PASS 4: checkpoint t2_rewrite_basics transforms ${cpKinds.length} cards with card_transform animation (${toDefIds.join(', ')})`);

  // ---- 5. Enemy morph_hand triggers hand-card morph flip animation ----
  await seedRunAndResume(page, server.baseURL, 'battle-morph-hand');
  await page.waitForSelector('[data-screen="battle"]', { timeout: 10000 });
  await page.waitForTimeout(450);
  const handBefore = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('opencard_run_save_v4') || 'null');
    return saved.battle.players[0].hand.map((c) => ({ uid: c.uid, defId: c.defId }));
  });
  await page.getByRole('button', { name: /结束回合/ }).first().click();
  await page.waitForSelector('[data-hand-morph="true"]', { timeout: 25000 });
  const morphCount = await page.locator('[data-hand-morph="true"]').count();
  await page.screenshot({ path: path.join(OUT_DIR, '07-battle-hand-morph.png') });
  const handAfter = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('opencard_run_save_v4') || 'null');
    return saved.battle.players[0].hand.map((c) => ({ uid: c.uid, defId: c.defId }));
  });
  const changedSameUid = handAfter.filter(
    (c) => handBefore.some((b) => b.uid === c.uid && b.defId !== c.defId)
  ).length;
  assert(changedSameUid >= 1 && morphCount >= 1, `Expected same-uid defId morphs, got changed=${changedSameUid}, morphDom=${morphCount}`);
  results.push(`PASS 5: enemy morph_hand triggers animate-hand-morph on ${morphCount} hand cards in place`);

  await context.close();
} finally {
  await browser.close();
  await server.stop();
}

console.log(results.join('\n'));
if (pageErrors.length > 0) {
  console.error('PAGE ERRORS DETECTED:\n' + pageErrors.join('\n'));
  process.exit(1);
}
console.log(`All checks passed. Screenshots in ${OUT_DIR}`);

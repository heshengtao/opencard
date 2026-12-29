#!/usr/bin/env node
/**
 * Real Chromium mobile layout & touch gesture verification for OpenCard.
 * Uses playwright-core with an installed Chrome/Chromium/Edge binary (no browser download).
 *
 * Usage:
 *   npm run test:mobile
 *   node scripts/verify-mobile.mjs --only=shell,reward,battle
 *   node scripts/verify-mobile.mjs --viewports=360x640,375x667,390x844
 *   BASE_URL=http://127.0.0.1:4173 node scripts/verify-mobile.mjs
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argVal = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const MATCH = argVal('match', process.env.QA_MATCH || '');
const ONLY = new Set(
  String(argVal('only', 'shell,select,reward,screens,map,knowledge,modals,battle,battle-regress,studio,desktop,redesign,round3,gifts'))
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);
const LOCALE = argVal('locale', process.env.QA_LOCALE || 'zh');
const SHOT_DIR = path.resolve(
  ROOT,
  argVal('out', process.env.QA_OUT_DIR || path.join('test-results', 'mobile'))
);
fs.mkdirSync(SHOT_DIR, { recursive: true });

const ALL_VIEWPORTS = [
  { name: '360x640', width: 360, height: 640 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
  { name: 'landscape-844x390', width: 844, height: 390 },
];
const requestedViewports = new Set(
  String(argVal('viewports', ALL_VIEWPORTS.map((v) => v.name).join(',')))
    .split(',')
    .map((s) => s.trim())
);
const VIEWPORTS = ALL_VIEWPORTS.filter((v) => requestedViewports.has(v.name));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`No Chrome/Chromium binary found. Set CHROME_PATH. Tried: ${candidates.join(', ')}`);
}

async function startVite() {
  if (process.env.BASE_URL) {
    return { baseURL: process.env.BASE_URL.replace(/\/$/, ''), async stop() {} };
  }
  const { createServer } = await import('vite');
  const port = 4300 + Math.floor(Math.random() * 600);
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

const nonScrollScreens = [
  { scenario: 'home', screen: 'home', group: 'shell' },
  { scenario: 'select', screen: 'select', group: 'select' },
  { scenario: 'reward', screen: 'reward', group: 'reward' },
  { scenario: 'boss-reward', screen: 'reward', group: 'reward' },
  { scenario: 'checkpoint', screen: 'checkpoint', group: 'screens' },
  { scenario: 'event', screen: 'event', group: 'screens' },
  { scenario: 'shop', screen: 'shop', group: 'screens' },
  { scenario: 'camp', screen: 'camp', group: 'screens' },
  { scenario: 'treasure', screen: 'treasure', group: 'screens' },
  { scenario: 'victory', screen: 'run-end', group: 'screens' },
];

async function dismissBoot(page) {
  const boot = page.locator('.ark-boot-bar-fill');
  if (await boot.count()) {
    try {
      await page.touchscreen.tap(6, 6);
    } catch {
      await page.mouse.click(6, 6);
    }
    await page.waitForTimeout(240);
  }
}

async function seedScenario(page, baseURL, scenario) {
  const nonce = `${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await page.goto(`${baseURL}/?prep=${nonce}`, { waitUntil: 'domcontentloaded' });
  const seeded = await page.evaluate(async (scenario) => {
    const R = await import('/src/engine/run.ts');
    const C = await import('/src/engine/data/cards.ts');
    const REL = await import('/src/engine/data/relics.ts');
    const EV = await import('/src/engine/data/events.ts');

    let r = R.createInitialRun('deepseek', 20261226);
    const defs = Object.values(C.CARDS);
    const resolve = (id) => C.resolveCard({ uid: `probe_${id}`, defId: id, upgraded: false });
    const targetedDef =
      defs.find((d) => d.id === 'ds_whale_leap' && resolve(d.id).target === 'enemy') ||
      defs.find((d) => resolve(d.id).target === 'enemy' && resolve(d.id).cost === 1) ||
      defs.find((d) => resolve(d.id).target === 'enemy');
    const selfDef =
      defs.find((d) => d.name === '深潜' && resolve(d.id).target !== 'enemy') ||
      defs.find((d) => resolve(d.id).target === 'self' && d.kind === 'skill');
    const aoeDef = defs.find(
      (d) => (resolve(d.id).target === 'all_enemies' || resolve(d.id).target === 'self') && d.kind === 'skill' && resolve(d.id).cost <= 1
    );
    const expensiveDef = defs.find((d) => resolve(d.id).cost >= 3 && d.kind !== 'status');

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

    if (scenario === 'battle' || scenario === 'reward' || scenario === 'boss-reward') {
      r = prepareNode('battle');
      const handIds = [
        targetedDef.id,
        targetedDef.id,
        selfDef?.id ?? targetedDef.id,
        aoeDef?.id ?? selfDef?.id ?? targetedDef.id,
        expensiveDef?.id ?? targetedDef.id,
        targetedDef.id,
      ];
      r.battle = {
        ...r.battle,
        players: [
          {
            ...r.battle.players[0],
            energy: 12,
            maxEnergy: 12,
            hand: handIds.map((defId, idx) => ({ uid: `qa_hand_${idx}_${defId}`, defId, upgraded: false })),
          },
        ],
      };
      if (r.battle.enemies.filter((e) => e.alive).length < 2 && r.battle.enemies[0]) {
        const e0 = r.battle.enemies[0];
        r.battle = {
          ...r.battle,
          enemies: [
            e0,
            { ...e0, uid: `${e0.uid}_second`, hp: e0.hp, maxHp: e0.maxHp, alive: true },
          ],
        };
      }
      if (scenario === 'reward' || scenario === 'boss-reward') {
        const relicIds = Object.keys(REL.RELICS).filter((id) => REL.RELICS[id].rarity !== 'boss').slice(0, 3);
        const bossRelicIds = Object.keys(REL.RELICS)
          .filter((id) => REL.RELICS[id].rarity === 'boss')
          .slice(0, 3);
        const cardChoices = [targetedDef.id, selfDef?.id ?? targetedDef.id, aoeDef?.id ?? targetedDef.id];
        r = {
          ...r,
          phase: 'reward',
          battle: null,
          reward: {
            gold: 42,
            goldClaimed: false,
            cardChoices,
            cardClaimed: false,
            relicId: scenario === 'reward' ? relicIds[0] : undefined,
            relicClaimed: false,
            rerollUsed: false,
            rerollsRemaining: 1,
            isBossReward: scenario === 'boss-reward',
            bossRelicChoices: bossRelicIds.length === 3 ? bossRelicIds : relicIds,
            nextActNumber: 2,
            nextActHealPreview: 25,
          },
        };
      }
    } else if (scenario === 'event') {
      r = prepareNode('event');
      const three = [...EV.EVENTS].sort((a, b) => b.choices.length - a.choices.length)[0];
      r.activeEvent = { defId: three.id };
    } else if (['checkpoint', 'shop', 'camp', 'treasure'].includes(scenario)) {
      r = prepareNode(scenario);
    } else if (scenario === 'victory') {
      r = { ...r, phase: 'victory', floor: 15, act: 3 };
    }

    localStorage.setItem(R.SAVE_KEY, JSON.stringify(r));
    return {
      run: r,
      meta: {
        targetedDefId: targetedDef.id,
        selfDefId: selfDef?.id,
        aoeDefId: aoeDef?.id,
        expensiveDefId: expensiveDef?.id,
      },
    };
  }, scenario);

  await page.goto(`${baseURL}/?scenario=${scenario}&n=${nonce}`, { waitUntil: 'domcontentloaded' });
  await dismissBoot(page);

  if (scenario === 'home') {
    await page.evaluate(() => localStorage.removeItem('opencard_run_save_v4'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissBoot(page);
    await page.waitForSelector('[data-screen="home"]');
    return seeded;
  }

  if (scenario === 'knowledge') {
    await page.getByRole('button', { name: /知识库|Compendium/ }).first().click();
    await page.waitForSelector('[data-screen="knowledge"]');
    await page.waitForTimeout(480);
    return seeded;
  }

  await page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).click();
  await page.waitForTimeout(520);
  const expectedScreen =
    scenario === 'boss-reward' ? 'reward' : scenario === 'victory' ? 'run-end' : scenario;
  await page.waitForSelector(`[data-screen="${expectedScreen}"]`, { timeout: 10000 });
  return seeded;
}

async function waitForFanSettled(page) {
  await page.waitForFunction(
    () => document.querySelectorAll('.animate-draw-in').length === 0,
    undefined,
    { timeout: 5000 }
  ).catch(() => {});
  await page.waitForTimeout(60);
}

async function loadBattleRun(page, baseURL, run) {
  await page.evaluate(
    ({ run }) => {
      localStorage.setItem('opencard_run_save_v4', JSON.stringify(run));
    },
    { run }
  );
  const nonce = `${Date.now()}_${Math.random()}`;
  await page.goto(`${baseURL}/?battleReload=${nonce}`, { waitUntil: 'domcontentloaded' });
  await dismissBoot(page);
  await page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).click();
  await page.waitForSelector('[data-screen="battle"]');
  await page.waitForTimeout(460);
}

async function readSavedRun(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('opencard_run_save_v4') || 'null'));
}

async function measureScreen(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const de = document.documentElement;
    const body = document.body;
    const screen = document.querySelector('[data-screen]');
    const root = screen || de;
    const sr = root.getBoundingClientRect();

    const buttons = [...document.querySelectorAll('button')]
      .filter((el) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.08) return false;
        if (el.closest('[data-modal]') && !el.closest('[data-modal]:not([hidden])')) {
          // handled below by closest visible modal check
        }
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        // Exclude buttons clipped inside an intentional internal scroll container.
        let p = el.parentElement;
        while (p) {
          const ps = getComputedStyle(p);
          if (/(auto|scroll)/.test(ps.overflowY) && p.scrollHeight > p.clientHeight + 2) return false;
          p = p.parentElement;
        }
        return true;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          label: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36),
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          left: Math.round(r.left),
          right: Math.round(r.right),
          inside:
            r.top >= -2 && r.bottom <= vh + 2 && r.left >= -2 && r.right <= vw + 2 && r.width > 0 && r.height > 0,
        };
      });

    const fitContent = root.querySelector('[data-fit-content]');
    const fitRect = fitContent?.getBoundingClientRect();
    return {
      vw,
      vh,
      scrollY: window.scrollY,
      docScrollH: de.scrollHeight,
      docClientH: de.clientHeight,
      bodyScrollH: body.scrollHeight,
      docOverflowY: getComputedStyle(de).overflowY,
      bodyOverflowY: getComputedStyle(body).overflowY,
      rootFound: Boolean(screen),
      rootRect: { top: sr.top, bottom: sr.bottom, left: sr.left, right: sr.right, height: sr.height },
      rootScrollH: root.scrollHeight,
      rootClientH: root.clientHeight,
      outsideButtons: buttons.filter((b) => !b.inside),
      fitRect: fitRect ? { top: fitRect.top, bottom: fitRect.bottom, left: fitRect.left, right: fitRect.right } : null,
    };
  });
}

function assertScreenLocked(m, label, { allowRootOverflow = false } = {}) {
  const problems = [];
  if (!m.rootFound) problems.push('missing [data-screen] root');
  if (m.docScrollH > m.vh + 1 || m.bodyScrollH > m.vh + 1) {
    problems.push(`document scrolls: docH=${m.docScrollH}, bodyH=${m.bodyScrollH}, vh=${m.vh}`);
  }
  if (m.scrollY !== 0) problems.push(`window.scrollY=${m.scrollY}`);
  if (m.rootRect.height > m.vh + 2 || m.rootRect.top < -2 || m.rootRect.bottom > m.vh + 2) {
    problems.push(`screen root outside viewport: ${JSON.stringify(m.rootRect)}`);
  }
  if (!allowRootOverflow && m.rootScrollH > m.rootClientH + 2) {
    problems.push(`screen root content overflows vertically: ${m.rootScrollH} > ${m.rootClientH}`);
  }
  if (m.fitRect && (m.fitRect.bottom > m.vh + 2 || m.fitRect.top < -2)) {
    problems.push(`fit content outside viewport: ${JSON.stringify(m.fitRect)}`);
  }
  if (m.outsideButtons.length > 0) {
    problems.push(`buttons outside viewport: ${m.outsideButtons.slice(0, 5).map((b) => `${b.label}[${b.top}..${b.bottom}]`).join(', ')}`);
  }
  if (problems.length) throw new Error(`${label}: ${problems.join(' | ')}`);
}

async function assertButtonsFitContent(page, selector, label) {
  const clipped = await page.locator(selector).evaluateAll((els) =>
    els.map((el) => ({ sh: el.scrollHeight, ch: el.clientHeight })).filter((x) => x.sh > x.ch + 3)
  );
  if (clipped.length) throw new Error(`${label}: option text overflows its button box: ${JSON.stringify(clipped)}`);
}

async function screenshot(page, vpName, scenario) {
  await page.screenshot({ path: path.join(SHOT_DIR, `${vpName}-${scenario}.png`) });
}

async function runNonScrollScenario(page, baseURL, vp, item) {
  await seedScenario(page, baseURL, item.scenario);
  await page.waitForTimeout(120);
  const m = await measureScreen(page);
  assertScreenLocked(m, `${vp.name}/${item.scenario}`);
  await screenshot(page, vp.name, item.scenario);
  return m;
}

const cdpMap = new WeakMap();
async function getCdp(page) {
  if (!cdpMap.has(page)) cdpMap.set(page, await page.context().newCDPSession(page));
  return cdpMap.get(page);
}

async function cdpTap(page, x, y, touchId = 61) {
  const cdp = await getCdp(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: touchId, radiusX: 5, radiusY: 5, force: 1 }] });
  await page.waitForTimeout(24);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function cdpDrag(page, from, to, { steps = 14, beforeEnd, holdMs = 18 } = {}) {
  const cdp = await getCdp(page);
  const point = (x, y) => ({ x, y, id: 1, radiusX: 5, radiusY: 5, force: 1 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(from.x, from.y)] });
  let midResult;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [point(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)],
    });
    await page.waitForTimeout(holdMs);
    if (beforeEnd && i === Math.max(2, Math.floor(steps * 0.85))) {
      midResult = await beforeEnd();
    }
  }
  if (beforeEnd && midResult === undefined) midResult = await beforeEnd();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(180);
  return midResult;
}

async function exposedPointForCard(page, cardUid) {
  return page.evaluate((uid) => {
    const root = document.querySelector(`[data-hand-card="${CSS.escape(uid)}"]`);
    if (!root) throw new Error(`hand card ${uid} not found`);
    const r = root.getBoundingClientRect();
    for (const yf of [0.2, 0.28, 0.36, 0.45, 0.55, 0.65, 0.75]) {
      for (const xf of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const x = r.left + r.width * xf;
        const y = r.top + r.height * yf;
        const hit = document.elementFromPoint(x, y);
        if (hit && root.contains(hit)) return { x, y };
      }
    }
    return { x: r.left + r.width / 2, y: r.top + Math.min(28, r.height / 4) };
  }, cardUid);
}

async function runBattleGestures(page, baseURL, vp, seeded) {
  const baseRun = structuredClone(seeded.run);
  const meta = seeded.meta;
  const livingIds = baseRun.battle.enemies.filter((e) => e.alive).map((e) => e.uid);

  const makeHand = (defIds, energy = 12) => {
    const r = structuredClone(baseRun);
    r.battle.players[0].energy = energy;
    r.battle.players[0].maxEnergy = Math.max(12, energy);
    r.battle.players[0].hand = defIds.map((defId, idx) => ({ uid: `gesture_${idx}_${defId}`, defId, upgraded: false }));
    return r;
  };

  const results = [];

  // 1. Targeted touch drag onto second monster; arrow & highlight visible mid-drag, exact target hit.
  {
    const r = makeHand([meta.targetedDefId, meta.targetedDefId, meta.selfDefId].filter(Boolean));
    await loadBattleRun(page, baseURL, r);
    const cardUid = r.battle.players[0].hand[0].uid;
    const before = await readSavedRun(page);
    const targetUid = livingIds[1] || livingIds[0];
    const tInfo = await page.evaluate((uid) => {
      const el = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"]`);
      const r = el.getBoundingClientRect();
      const img = el.querySelector('img')?.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: (img ? img.top + img.height * 0.5 : r.top + r.height * 0.45), r: { top: r.top, bottom: r.bottom, left: r.left, right: r.right } };
    }, targetUid);
    const from = await exposedPointForCard(page, cardUid);
    const touchAction = await page.evaluate((uid) => getComputedStyle(document.querySelector(`[data-hand-card="${CSS.escape(uid)}"]`)).touchAction, cardUid);
    if (touchAction !== 'none') throw new Error(`card touch-action is ${touchAction}, expected none`);

    let mid = null;
    await cdpDrag(page, from, { x: tInfo.cx, y: tInfo.cy + 24 }, {
      beforeEnd: async () => {
        mid = await page.evaluate((uid) => {
          const enemy = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"]`);
          return {
            gesture: document.querySelector('[data-screen="battle"]')?.getAttribute('data-gesture'),
            arrow: Boolean(document.querySelector('[data-target-arrow]')),
            targetState: enemy?.getAttribute('data-target-state'),
          };
        }, targetUid);
        if (vp.name === '375x667') await screenshot(page, vp.name, 'battle-mid-drag');
        return mid;
      },
    });
    const after = await readSavedRun(page);
    const poolOf = (st, uid) => { const e = st.battle.enemies.find((x) => x.uid === uid); return e.hp + (e.block || 0); };
    const beforeTargetPool = poolOf(before, targetUid);
    const afterTargetPool = poolOf(after, targetUid);
    const otherUid = livingIds[1] ? livingIds.find((u) => u !== targetUid) : null;
    const beforeOtherPool = otherUid ? poolOf(before, otherUid) : null;
    const afterOtherPool = otherUid ? poolOf(after, otherUid) : null;

    if (!mid || mid.gesture !== 'dragging' || !mid.arrow) {
      throw new Error(`targeted drag mid-state invalid: ${JSON.stringify(mid)}`);
    }
    if (mid.targetState !== 'hover') throw new Error(`target enemy not highlighted mid-drag: ${JSON.stringify(mid)}`);
    if (!(afterTargetPool < beforeTargetPool) || after.hand?.players?.[0] !== undefined) {
      throw new Error(`drag onto target did not affect intended enemy pool: ${beforeTargetPool} -> ${afterTargetPool}`);
    }
    if (beforeOtherPool !== null && afterOtherPool !== beforeOtherPool) {
      throw new Error(`drag onto second enemy also hit first enemy (${beforeOtherPool}->${afterOtherPool})`);
    }
    if (vp.name === '375x667') await screenshot(page, vp.name, 'battle-after-drag');
    results.push('target-drag-hit');
  }

  // 2. Magnetic near-miss just above enemy rect snaps to target.
  {
    const r = makeHand([meta.targetedDefId, meta.selfDefId].filter(Boolean));
    await loadBattleRun(page, baseURL, r);
    const cardUid = r.battle.players[0].hand[0].uid;
    const before = await readSavedRun(page);
    const targetUid = livingIds[0];
    const tRect = await page.evaluate((uid) => {
      const r = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"]`).getBoundingClientRect();
      return { cx: r.left + r.width / 2, top: r.top };
    }, targetUid);
    // Aim point = finger y - 52; place aim point 16px above enemy outer box.
    const aimY = Math.max(62, tRect.top - 16);
    const fingerTo = { x: tRect.cx, y: aimY + 52 };
    const from = await exposedPointForCard(page, cardUid);
    let hoverState = null;
    await cdpDrag(page, from, fingerTo, {
      beforeEnd: async () => {
        hoverState = await page.evaluate((uid) => document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"]`)?.getAttribute('data-target-state'), targetUid);
      },
    });
    const after = await readSavedRun(page);
    const hpBefore = (() => { const e = before.battle.enemies.find((e) => e.uid === targetUid); return e.hp + (e.block || 0); })();
    const hpAfter = (() => { const e = after.battle.enemies.find((e) => e.uid === targetUid); return e.hp + (e.block || 0); })();
    if (hoverState !== 'hover' || !(hpAfter < hpBefore)) {
      throw new Error(`magnetic near-miss failed: hover=${hoverState}, hp=${hpBefore}->${hpAfter}, fingerTo=${JSON.stringify(fingerTo)}`);
    }
    results.push('magnetic-snap');
  }

  // 3. Non-target card released inside hand zone cancels (single consistent threshold).
  {
    const nonTargetId = meta.selfDefId || meta.aoeDefId;
    if (nonTargetId) {
      const r = makeHand([nonTargetId, meta.targetedDefId], 12);
      await loadBattleRun(page, baseURL, r);
      const cardUid = r.battle.players[0].hand[0].uid;
      const box = await page.evaluate((uid) => {
        const r = document.querySelector(`[data-hand-card="${CSS.escape(uid)}"]`).getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.78, top: r.top, bottom: r.bottom };
      }, cardUid);
      await cdpDrag(page, { x: box.x, y: box.y }, { x: box.x + 3, y: box.y - 18 }, { steps: 8 });
      const after = await readSavedRun(page);
      if (after.battle.players[0].hand.length !== 2) {
        throw new Error('non-target card cast while released inside hand zone');
      }
      results.push('hand-zone-cancel');
    }
  }

  // 4. Non-target card dragged into open arena casts.
  {
    const nonTargetId = meta.selfDefId || meta.aoeDefId;
    if (nonTargetId) {
      const r = makeHand([nonTargetId, meta.targetedDefId], 12);
      await loadBattleRun(page, baseURL, r);
      const cardUid = r.battle.players[0].hand[0].uid;
      const before = await readSavedRun(page);
      const from = await exposedPointForCard(page, cardUid);
      await cdpDrag(page, from, { x: page.viewportSize().width * 0.55, y: Math.max(90, page.viewportSize().height * 0.25) });
      const after = await readSavedRun(page);
      if (after.battle.players[0].hand.length !== before.battle.players[0].hand.length - 1) {
        throw new Error(`non-target arena drag did not cast: hand ${before.battle.players[0].hand.length} -> ${after.battle.players[0].hand.length}`);
      }
      results.push('non-target-arena-cast');
    }
  }

  // 5. Tap targeted card -> aiming mode -> tap enemy sprite casts.
  {
    const r = makeHand([meta.targetedDefId, meta.targetedDefId, meta.selfDefId].filter(Boolean));
    await loadBattleRun(page, baseURL, r);
    const cardUid = r.battle.players[0].hand[1].uid;
    const targetUid = livingIds[1] || livingIds[0];
    const before = await readSavedRun(page);
    const from = await exposedPointForCard(page, cardUid);
    await page.touchscreen.tap(from.x, from.y);
    await page.waitForTimeout(100);
    const gesture = await page.getAttribute('[data-screen="battle"]', 'data-gesture');
    if (gesture !== 'aiming') throw new Error(`tap on playable targeted card should enter aiming, got ${gesture}`);
    const spritePoint = await page.evaluate((uid) => {
      const el = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"] img`);
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 };
    }, targetUid);
    await page.touchscreen.tap(spritePoint.x, spritePoint.y);
    await page.waitForTimeout(220);
    const after = await readSavedRun(page);
    const hpBefore = (() => { const e = before.battle.enemies.find((e) => e.uid === targetUid); return e.hp + (e.block || 0); })();
    const hpAfter = (() => { const e = after.battle.enemies.find((e) => e.uid === targetUid); return e.hp + (e.block || 0); })();
    if (!(hpAfter < hpBefore)) throw new Error(`tap-to-aim + tap-enemy did not cast on selected enemy: ${hpBefore}->${hpAfter}`);
    results.push('tap-aim-cast');
  }

  // 6. Second finger cannot hijack or release the first finger's drag.
  {
    const r = makeHand([meta.targetedDefId, meta.targetedDefId], 12);
    await loadBattleRun(page, baseURL, r);
    const firstUid = r.battle.players[0].hand[0].uid;
    const secondUid = r.battle.players[0].hand[1].uid;
    const targetUid = livingIds[0];
    const before = await readSavedRun(page);
    const p1 = await exposedPointForCard(page, firstUid);
    const p2 = await exposedPointForCard(page, secondUid);
    const enemyPoint = await page.evaluate((uid) => {
      const r = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"] img`).getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, targetUid);

    const state = await page.evaluate(({ p1, p2, enemyPoint, secondUid }) => {
      const fire = (target, type, id, x, y) => {
        target.dispatchEvent(new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: id,
          pointerType: 'touch',
          isPrimary: id === 91,
          button: type === 'pointerup' ? 0 : 0,
          buttons: type === 'pointerup' ? 0 : 1,
          clientX: x,
          clientY: y,
        }));
      };
      const c1 = document.querySelector(`[data-hand-card]`);
      void secondUid;
      // Dispatch pointerdown directly on inner .card-shell (the element carrying React onPointerDown).
      const shell1 = c1.querySelector('.card-shell') || c1;
      const secondWrap = document.querySelectorAll('[data-hand-card]')[1];
      const shell2 = secondWrap.querySelector('.card-shell') || secondWrap;
      fire(shell1, 'pointerdown', 91, p1.x, p1.y);
      fire(window, 'pointermove', 91, enemyPoint.x, enemyPoint.y + 30);
      return new Promise((resolve) => setTimeout(() => {
        fire(shell2, 'pointerdown', 92, p2.x, p2.y);
        fire(window, 'pointermove', 92, p1.x + 30, p1.y - 120);
        fire(window, 'pointerup', 92, p1.x + 30, p1.y - 120);
        const during = document.querySelector('[data-screen="battle"]').getAttribute('data-gesture');
        fire(window, 'pointermove', 91, enemyPoint.x, enemyPoint.y + 24);
        setTimeout(() => {
          fire(window, 'pointerup', 91, enemyPoint.x, enemyPoint.y + 24);
          resolve(during);
        }, 40);
      }, 40));
    }, { p1, p2, enemyPoint, secondUid });
    await page.waitForTimeout(240);
    const after = await readSavedRun(page);
    const hpBefore = (() => { const e = before.battle.enemies.find((e) => e.uid === targetUid); return e.hp + (e.block || 0); })();
    const hpAfter = (() => { const e = after.battle.enemies.find((e) => e.uid === targetUid); return e.hp + (e.block || 0); })();
    if (state !== 'dragging' || !(hpAfter < hpBefore)) {
      throw new Error(`multi-finger isolation failed: during=${state}, hp=${hpBefore}->${hpAfter}`);
    }
    results.push('multi-finger-isolated');
  }

  // 7. Long-press keeps the real card lifted in its fan slot (NO special clone/overlay card); release does not cast.
  {
    const r = makeHand([meta.targetedDefId, meta.selfDefId || meta.targetedDefId, meta.targetedDefId].filter(Boolean), 12);
    await loadBattleRun(page, baseURL, r);
    const cardUid = r.battle.players[0].hand[0].uid;
    const rest = await page.evaluate((u) => {
      const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
      const r = el.getBoundingClientRect();
      return { w: r.width, t: r.top, tf: getComputedStyle(el).transform };
    }, cardUid);
    const from = await exposedPointForCard(page, cardUid);
    const cdp = await getCdp(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y, id: 7 }] });
    await page.waitForTimeout(430);
    const holdState = await page.evaluate((u) => {
      const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
      const r = el.getBoundingClientRect();
      return {
        specialOverlays: document.querySelectorAll('[data-card-inspect], [data-held-card-preview]').length,
        w: r.width, t: r.top,
        topZ: Math.max(...[...document.querySelectorAll('[data-hand-card]')].map((c) => parseInt(getComputedStyle(c).zIndex || '0', 10))),
        z: parseInt(getComputedStyle(el).zIndex || '0', 10),
      };
    }, cardUid);
    if (vp.name === '375x667') await screenshot(page, vp.name, 'battle-longpress-hold');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(260);
    const st = await page.evaluate((u) => {
      const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
      return {
        gesture: document.querySelector('[data-screen="battle"]')?.getAttribute('data-gesture'),
        specialOverlays: document.querySelectorAll('[data-card-inspect], [data-held-card-preview]').length,
        w: el.getBoundingClientRect().width,
      };
    }, cardUid);
    const after = await readSavedRun(page);
    if (holdState.specialOverlays !== 0 || st.specialOverlays !== 0) {
      throw new Error(`long-press spawned special card overlay (forbidden): ${JSON.stringify(holdState)}`);
    }
    if (holdState.w <= rest.w * 1.1 || holdState.t >= rest.t || holdState.z < holdState.topZ) {
      throw new Error(`long-press real card did not lift/enlarge at top layer in place: restW=${rest.w}, holdW=${holdState.w}`);
    }
    if (st.gesture !== 'idle' || after.battle.players[0].hand.length !== 3 || Math.abs(st.w - rest.w) > 2) {
      throw new Error(`long-press release did not cleanly return card to fan: ${JSON.stringify(st)}`);
    }
    results.push('long-press-no-special-card');
  }

  // 8. Native touchCancel mid-drag cleanly cancels with no stuck ghost/arrow or card loss.
  {
    const r = makeHand([meta.targetedDefId, meta.targetedDefId], 12);
    await loadBattleRun(page, baseURL, r);
    const cardUid = r.battle.players[0].hand[0].uid;
    const from = await exposedPointForCard(page, cardUid);
    const cdp = await getCdp(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y, id: 8 }] });
    for (let i = 1; i <= 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + i * 8, y: from.y - i * 26, id: 8 }] });
      await page.waitForTimeout(20);
    }
    const during = await page.getAttribute('[data-screen="battle"]', 'data-gesture');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await page.waitForTimeout(160);
    await page.waitForTimeout(120);
    const st = await page.evaluate((u) => ({
      gesture: document.querySelector('[data-screen="battle"]')?.getAttribute('data-gesture'),
      arrow: Boolean(document.querySelector('[data-target-arrow]')),
      ghost: Boolean(document.querySelector('[data-drag-ghost]')),
      realCardsWithUid: document.querySelectorAll(`[data-hand-card="${CSS.escape(u)}"]`).length,
      opacity: (() => { const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`); return el ? parseFloat(getComputedStyle(el).opacity) : 0; })(),
    }), cardUid);
    const after = await readSavedRun(page);
    if (during !== 'dragging' || st.gesture !== 'idle' || st.arrow || st.ghost || st.realCardsWithUid !== 1 || st.opacity < 0.98 || after.battle.players[0].hand.length !== 2) {
      throw new Error(`touchCancel cleanup failed: during=${during}, after=${JSON.stringify(st)}`);
    }
    results.push('touch-cancel-clean');
  }

  return results;
}


async function runNonTargetAimAndCheckModalBackdrop(page, baseURL, r, meta) {
  await loadBattleRun(page, baseURL, r);
  await waitForFanSettled(page);
  const cardUid = r.battle.players[0].hand[0].uid;
  const before = await readSavedRun(page);
  const from = await exposedPointForCard(page, cardUid);
  await page.touchscreen.tap(from.x, from.y);
  await page.waitForTimeout(100);
  if ((await page.getAttribute('[data-screen="battle"]', 'data-gesture')) !== 'aiming') {
    throw new Error('setup failed: non-target card tap did not enter aiming');
  }
  // Open Settings via compact top HUD (last aria-labelled header button = Settings).
  const settingsBtn = page.locator('[data-screen="battle"] > header button[aria-label]').nth(2);
  await settingsBtn.click();
  await page.waitForSelector('[data-modal="settings"]');
  await page.waitForTimeout(300);
  // Tap backdrop well outside the centered modal card (near top-left corner of screen).
  const bgPoint = await page.evaluate(() => {
    const bd = document.querySelector('[data-modal-backdrop="settings"]');
    for (const y of [20, 40, window.innerHeight - 20]) {
      for (const x of [window.innerWidth / 2, window.innerWidth * 0.2, window.innerWidth * 0.8]) {
        const el = document.elementFromPoint(x, y);
        if (el === bd) return { x, y };
      }
    }
    return null;
  });
  if (!bgPoint) throw new Error('test precondition failed: no direct backdrop point above/below visible settings card');
  await page.touchscreen.tap(bgPoint.x, bgPoint.y);
  await page.waitForTimeout(250);
  const after = await readSavedRun(page);
  const modalStillOpen = await page.locator('[data-modal="settings"]').count();
  if (modalStillOpen !== 0) throw new Error('settings modal did not close on backdrop tap');
  if (after.battle.players[0].hand.length !== before.battle.players[0].hand.length || after.battle.players[0].energy !== before.battle.players[0].energy) {
    throw new Error(`closing Settings backdrop while aiming cast the card! hand ${before.battle.players[0].hand.length}->${after.battle.players[0].hand.length}, modalOpen=${modalStillOpen}`);
  }

  // Also verify map preview cannot cast an aimed card behind it.
  await page.touchscreen.tap(from.x, from.y);
  await page.waitForTimeout(90);
  if ((await page.getAttribute('[data-screen="battle"]', 'data-gesture')) !== 'aiming') {
    // If previous close left idle and card layout shifted, re-query exposed point.
    const again = await exposedPointForCard(page, cardUid);
    await page.touchscreen.tap(again.x, again.y);
    await page.waitForTimeout(90);
  }
  const mapBtn = page.locator('[data-screen="battle"] > header button[aria-label]').nth(0);
  await mapBtn.click();
  await page.waitForSelector('[data-screen="map"]');
  await page.waitForTimeout(250);
  const blank = await page.evaluate(() => {
    const map = document.querySelector('[data-screen="map"]');
    for (let y = 110; y < window.innerHeight - 120; y += 11) {
      for (let x = 20; x < window.innerWidth - 20; x += 17) {
        const el = document.elementFromPoint(x, y);
        if (el && map.contains(el) && !el.closest('button, a, [data-enemy-uid]')) return { x, y };
      }
    }
    return { x: window.innerWidth / 2, y: 100 };
  });
  await page.touchscreen.tap(blank.x, blank.y);
  await page.waitForTimeout(250);
  const afterMap = await readSavedRun(page);
  if (afterMap.battle.players[0].hand.length !== before.battle.players[0].hand.length || afterMap.battle.players[0].energy !== before.battle.players[0].energy) {
    throw new Error('tapping inside route preview while aiming cast the card behind preview');
  }
  // Close preview cleanly via first header back button.
  await page.locator('[data-screen="map"] header button').first().click();
  await page.waitForTimeout(150);
}

async function registerBattleRegressionCases(runCase, page, baseURL, vp) {
  if (vp.name !== '375x667') return;

  await runCase(`${vp.name} modal backdrop & map preview never cast aiming card`, async () => {
    const seeded = await seedScenario(page, baseURL, 'battle');
    const nonTarget = seeded.meta.selfDefId || seeded.meta.aoeDefId;
    const r = structuredClone(seeded.run);
    r.battle.players[0].energy = 12;
    r.battle.players[0].maxEnergy = 12;
    r.battle.players[0].hand = [nonTarget, seeded.meta.targetedDefId].map((defId, i) => ({ uid: `reg_${i}_${defId}`, defId, upgraded: false }));
    await runNonTargetAimAndCheckModalBackdrop(page, baseURL, r, seeded.meta);
    return 'backdrop & preview clicks isolated';
  });

  await runCase(`${vp.name} touch intent badge tooltip opens, dismisses, never casts while aiming`, async () => {
    const seeded = await seedScenario(page, baseURL, 'battle');
    const r = structuredClone(seeded.run);
    r.battle.players[0].energy = 12;
    r.battle.players[0].maxEnergy = 12;
    r.battle.players[0].hand = [seeded.meta.targetedDefId, seeded.meta.targetedDefId].map((defId, i) => ({ uid: `tip_${i}_${defId}`, defId, upgraded: false }));
    await loadBattleRun(page, baseURL, r);
    await waitForFanSettled(page);
    const targetUid = r.battle.enemies.filter((e) => e.alive)[0].uid;
    const cardUid = r.battle.players[0].hand[0].uid;
    const before = await readSavedRun(page);
    const cFrom = await exposedPointForCard(page, cardUid);
    await page.touchscreen.tap(cFrom.x, cFrom.y);
    await page.waitForTimeout(100);
    if ((await page.getAttribute('[data-screen="battle"]', 'data-gesture')) !== 'aiming') throw new Error('setup: targeted tap did not aim');

    const badgePoint = await page.evaluate((uid) => {
      const enemy = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"]`);
      const badge = enemy.querySelector('.cursor-help');
      const b = badge.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, targetUid);
    await page.touchscreen.tap(badgePoint.x, badgePoint.y);
    await page.waitForTimeout(140);
    const tipCount = await page.evaluate(() =>
      [...document.querySelectorAll('body *')].filter((el) => {
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed' || cs.zIndex !== '150' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 40 && r.height > 20;
      }).length
    );
    const afterTap = await readSavedRun(page);
    const beforePool = (() => { const e = before.battle.enemies.find((x) => x.uid === targetUid); return e.hp + (e.block || 0); })();
    const afterPool = (() => { const e = afterTap.battle.enemies.find((x) => x.uid === targetUid); return e.hp + (e.block || 0); })();
    if (tipCount < 1) throw new Error('tapping intent badge on touch did not open its tooltip');
    await screenshot(page, vp.name, 'battle-intent-tooltip');
    if (afterPool !== beforePool || afterTap.battle.players[0].hand.length !== 2) {
      throw new Error(`tapping intent badge while aiming cast the card: pool ${beforePool}->${afterPool}`);
    }

    // Outside tap dismisses tooltip via outside-pointerdown capture.
    const outside = await page.evaluate(() => {
      for (let y = 90; y < window.innerHeight - 260; y += 15) {
        for (let x = 8; x < window.innerWidth - 8; x += 23) {
          const el = document.elementFromPoint(x, y);
          if (el && !el.closest('button, [data-enemy-uid], [data-hand-card], .cursor-help')) return { x, y };
        }
      }
      return { x: 6, y: window.innerHeight - 130 };
    });
    await page.touchscreen.tap(outside.x, outside.y);
    await page.waitForTimeout(140);
    const tipAfterOutside = await page.evaluate(() =>
      [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).position === 'fixed' && getComputedStyle(el).zIndex === '150' && el.getBoundingClientRect().width > 40).length
    );
    if (tipAfterOutside !== 0) throw new Error(`outside tap did not dismiss tooltip (remaining=${tipAfterOutside})`);
    return 'touch badge tooltip open/outside-dismiss/non-cast OK';
  });

  await runCase(`${vp.name} non-target fan-top boundary and targeted hand release both cancel`, async () => {
    const seeded = await seedScenario(page, baseURL, 'battle');
    const nonTarget = seeded.meta.selfDefId || seeded.meta.aoeDefId;
    const r = structuredClone(seeded.run);
    r.battle.players[0].energy = 12;
    r.battle.players[0].maxEnergy = 12;
    r.battle.players[0].hand = [nonTarget, seeded.meta.targetedDefId].map((defId, i) => ({ uid: `bnd_${i}_${defId}`, defId, upgraded: false }));
    await loadBattleRun(page, baseURL, r);
    await waitForFanSettled(page);

    // Non-target released with fingertip at handZone.top + 20 (inside fan band) must cancel.
    const hz = await page.locator('[data-testid="battle-hand-zone"]').evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { left: b.left, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
    });
    const lowStart = await page.evaluate((uid) => {
      const root = document.querySelector(`[data-hand-card="${CSS.escape(uid)}"]`);
      const r = root.getBoundingClientRect();
      let best = null;
      for (let y = r.bottom - 8; y >= r.top + 10; y -= 2) {
        for (const xf of [0.5, 0.35, 0.65, 0.2, 0.8]) {
          const x = r.left + r.width * xf;
          const hit = document.elementFromPoint(x, y);
          if (hit && root.contains(hit)) { best = { x, y }; break; }
        }
        if (best) break;
      }
      return best;
    }, r.battle.players[0].hand[0].uid);
    if (!lowStart) throw new Error('could not find exposed lower start point on non-target card');
    await cdpDrag(page, lowStart, { x: lowStart.x, y: hz.top + 20 }, { steps: 12 });
    const afterBoundary = await readSavedRun(page);
    if (afterBoundary.battle.players[0].hand.length !== 2) {
      throw new Error('non-target card cast when fingertip released inside fan band (handTop + 20)');
    }

    // Targeted card dragged and released over lower fan/hand space (no monster under aim) cancels cleanly.
    const tStart = await exposedPointForCard(page, r.battle.players[0].hand[1].uid);
    const beforeT = await readSavedRun(page);
    await cdpDrag(page, tStart, { x: page.viewportSize().width * 0.5, y: hz.bottom - 10 }, { steps: 12 });
    const afterTCancel = await readSavedRun(page);
    const gAfter = await page.getAttribute('[data-screen="battle"]', 'data-gesture');
    if (afterTCancel.battle.players[0].hand.length !== 2 || afterTCancel.battle.players[0].energy !== beforeT.battle.players[0].energy || gAfter !== 'idle') {
      throw new Error(`targeted release over hand/dock did not cleanly cancel: hand=${afterTCancel.battle.players[0].hand.length}, gesture=${gAfter}`);
    }
    return 'boundary cancel & targeted hand cancel OK';
  });
}


async function installDrawClassTracker(page) {
  await page.addInitScript(() => {
    window.__drawEvents = [];
    window.__handMountedAt = null;
    const active = new Set();
    let scheduled = false;
    const scan = () => {
      scheduled = false;
      const cards = document.querySelectorAll('[data-hand-card]');
      if (cards.length > 0 && window.__handMountedAt === null) window.__handMountedAt = performance.now();
      const now = new Set();
      document.querySelectorAll('[data-hand-card]').forEach((card) => {
        const uid = card.getAttribute('data-hand-card');
        if (card.querySelector('.animate-draw-in')) now.add(uid);
      });
      now.forEach((uid) => { if (!active.has(uid)) window.__drawEvents.push({ type: 'start', uid, t: performance.now() }); });
      active.forEach((uid) => { if (!now.has(uid)) window.__drawEvents.push({ type: 'end', uid, t: performance.now() }); });
      active.clear();
      now.forEach((uid) => active.add(uid));
    };
    const schedule = () => { if (!scheduled) { scheduled = true; queueMicrotask(scan); } };
    const start = () => {
      new MutationObserver(schedule).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    };
    if (document.documentElement) start();
    else document.addEventListener('readystatechange', start, { once: true });
  });
}

async function registerRedesignChecks(runCase, page, baseURL, vp) {
  if (vp.name !== '375x667' && vp.name !== 'landscape-844x390') return;

  if (vp.name === '375x667') {
    await runCase('redesign: Home primary button uses desktop bevel-nav-yellow and white title', async () => {
      await seedScenario(page, baseURL, 'home');
      const info = await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('[data-screen="home"] button')].filter((b) => b.getBoundingClientRect().width > 40);
        const solo = buttons.find((b) => /进入盲测|Enter Eval/.test(b.textContent || ''));
        if (!solo) return { found: false };
        const polygons = [...solo.querySelectorAll('svg polygon')];
        const hasYellowAccent = polygons.some((p) => (p.getAttribute('fill') || '').toUpperCase() === '#F0BE00');
        const titleLeaf = [...solo.querySelectorAll('*')].filter((el) => el.children.length === 0 && /进入盲测|Enter Eval/.test(el.textContent || ''))[0];
        const titleColor = titleLeaf ? getComputedStyle(titleLeaf).color : null;
        return { found: true, hasYellowAccent, titleColor, btnCount: buttons.length, texts: buttons.map((b) => (b.textContent || '').trim().slice(0, 14)) };
      });
      if (!info.found || !info.hasYellowAccent || info.titleColor !== 'rgb(255, 253, 248)') {
        throw new Error(`Home primary button style differs from desktop: ${JSON.stringify(info)}`);
      }
      // Desktop-style numbered secondary plaques should exist (02/03/04).
      const hasNums = await page.evaluate(() => {
        const t = [...document.querySelectorAll('[data-screen="home"] button')].map((b) => (b.textContent || '').trim());
        return ['02', '03', '04'].every((n) => t.some((x) => x.startsWith(n)));
      });
      if (!hasNums) throw new Error('Home compact secondary buttons lost desktop numbered plaque style');
      await screenshot(page, vp.name, 'redesign-home');
    });

    await runCase('redesign: Battle uses exact desktop HP/Energy and ArkFrame dock components', async () => {
      await seedScenario(page, baseURL, 'battle');
      await waitForFanSettled(page);
      const res = await page.evaluate(() => {
        // OrnateHpBar has a skewed 25px-tall bar with a heart SVG inside for player.
        const hudStrip = document.querySelector('[data-player-hud-strip]') || document.querySelector('[data-screen="battle"]');
        const bars = [...hudStrip.querySelectorAll('div')].filter((d) => {
          const r = d.getBoundingClientRect();
          return r.height >= 18 && r.height <= 28 && (d.style.transform || '').includes('skewX') && !!d.querySelector('svg');
        });
        // EnergyDisplay has yellow slanted energy cells (span skewX(-18deg)).
        const energyCells = [...(document.querySelector('[data-player-hud-strip]') || document.querySelector('[data-screen="battle"]')).querySelectorAll('span')].filter((s) => (s.style.transform || '').includes('skewX') && s.getBoundingClientRect().height > 8);
        const dockBtns = [...document.querySelectorAll('[data-dock-control]')].map((b) => ({ hasArkPolygon: Boolean(b.querySelector('svg polygon')), text: (b.textContent || '').trim() }));
        return { playerHpBars: bars.length, energyCells: energyCells.length, dockBtns };
      });
      if (res.playerHpBars < 1 || res.energyCells < 2) {
        throw new Error(`mobile player HUD is not using exact OrnateHpBar/EnergyDisplay: ${JSON.stringify(res)}`);
      }
      if (res.dockBtns.length < 4 || res.dockBtns.some((d) => !d.hasArkPolygon)) {
        throw new Error(`dock buttons are not desktop ArkFrame plaques: ${JSON.stringify(res.dockBtns)}`);
      }
      await screenshot(page, vp.name, 'redesign-battle');
    });

    await runCase('redesign: Turn-1 early plays never replay draw animation or leak classes', async () => {
      await installDrawClassTracker(page);
      const seeded = await seedScenario(page, baseURL, 'battle');
      // seedScenario left localStorage saved; override with 5 non-draw attack cards and reload directly.
      const r = structuredClone(seeded.run);
      r.battle.players[0].energy = 12;
      r.battle.players[0].maxEnergy = 12;
      r.battle.players[0].hand = Array.from({ length: 5 }, (_, i) => ({ uid: `drawbug_${i}`, defId: seeded.meta.targetedDefId, upgraded: false }));
      await page.evaluate((run) => localStorage.setItem('opencard_run_save_v4', JSON.stringify(run)), r);
      await page.goto(`${baseURL}/?drawbug=${Date.now()}`, { waitUntil: 'domcontentloaded' });
      await page.touchscreen.tap(6, 6);
      await page.waitForTimeout(260);
      await page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).click();
      await page.waitForSelector('[data-hand-card]');

      // Immediately play 3 non-draw cards via tap-to-aim while turn-1 draw animations are still running.
      const targetUid = r.battle.enemies.find((e) => e.alive).uid;
      for (let k = 0; k < 3; k++) {
        const pt = await page.evaluate(() => {
          const cards = [...document.querySelectorAll('[data-hand-card]')];
          if (!cards.length) return null;
          const card = cards[0];
          const r = card.getBoundingClientRect();
          for (const yf of [0.25, 0.4, 0.55]) {
            const x = r.left + r.width * 0.5, y = r.top + r.height * yf;
            if (card.contains(document.elementFromPoint(x, y))) return { x, y };
          }
          return { x: r.left + r.width * 0.5, y: r.top + 18 };
        });
        if (!pt) break;
        await page.touchscreen.tap(pt.x, pt.y);
        await page.waitForTimeout(35);
        const ep = await page.evaluate((uid) => {
          const img = document.querySelector(`[data-enemy-uid="${CSS.escape(uid)}"] img`);
          if (!img) return null;
          const b = img.getBoundingClientRect();
          return { x: b.left + b.width / 2, y: b.top + b.height * 0.5 };
        }, targetUid);
        if (ep) {
          await page.touchscreen.tap(ep.x, ep.y);
          await page.waitForTimeout(45);
        }
      }
      await page.waitForTimeout(2100);
      const analysis = await page.evaluate(() => {
        const byUid = {};
        for (const ev of window.__drawEvents || []) {
          if (ev.type !== 'start') continue;
          byUid[ev.uid] = (byUid[ev.uid] || 0) + 1;
        }
        const currentInHand = new Set([...document.querySelectorAll('[data-hand-card]')].map((e) => e.getAttribute('data-hand-card')));
        const survivors = ['drawbug_3', 'drawbug_4'].filter((uid) => currentInHand.has(uid));
        const stillAnimating = [...document.querySelectorAll('[data-hand-card] .animate-draw-in')].reduce((n, el) => n + el.getAnimations().filter((a) => a.playState === 'running' || a.playState === 'pending').length, 0);
        return { byUid, survivors, stillAnimating, events: (window.__drawEvents || []).length };
      });
      const replayed = analysis.survivors.filter((uid) => (analysis.byUid[uid] || 0) > 1);
      if (replayed.length || analysis.stillAnimating > 0 || (analysis.byUid.drawbug_0 || 0) > 1) {
        throw new Error(`turn-1 draw animation replayed/leaked: ${JSON.stringify(analysis)}`);
      }
    });
  }

  if (vp.name === '375x667') {
    await runCase('redesign: Map uses desktop hex topology + SVG connecting lines on mobile', async () => {
      await seedScenario(page, baseURL, 'map');
      const res = await page.evaluate(() => {
        const map = document.querySelector('[data-screen="map"]');
        const topology = map.querySelector('[data-map-topology]');
        const svgPaths = topology ? [...topology.querySelectorAll('svg path')].filter((p) => (p.getAttribute('d') || '').startsWith('M')).length : 0;
        const floorListSections = map.querySelectorAll('section[data-floor]').length;
        return { hasTopology: Boolean(topology), svgPaths, floorListSections };
      });
      if (!res.hasTopology || res.svgPaths < 20 || res.floorListSections !== 0) {
        throw new Error(`map is not desktop topology canvas on mobile: ${JSON.stringify(res)}`);
      }
      await screenshot(page, vp.name, 'redesign-map');
    });

    await runCase('redesign: Reward stack is compact with tight gaps above/below cards', async () => {
      await seedScenario(page, baseURL, 'reward');
      const gaps = await page.evaluate(() => {
        const loot = document.querySelector('[data-reward-loot-row]');
        const act = document.querySelector('[data-reward-actions]');
        const cards = [...document.querySelectorAll('[data-reward-card]')].map((c) => c.getBoundingClientRect());
        const lr = loot.getBoundingClientRect(), ar = act.getBoundingClientRect();
        return { above: cards[0].top - lr.bottom, below: ar.top - cards[cards.length - 1].bottom };
      });
      if (gaps.above > 36 || gaps.below > 44) {
        throw new Error(`reward gaps too large around cards: ${JSON.stringify(gaps)}`);
      }
      await screenshot(page, vp.name, 'redesign-reward');
    });

    await runCase('redesign: CharacterSelect has top options, half-body portrait, concise bio, no starter cards, desktop CTA', async () => {
      await seedScenario(page, baseURL, 'home');
      await page.getByRole('button', { name: /进入盲测|Enter Eval/ }).click();
      await page.waitForSelector('[data-screen="select"]');
      await page.waitForTimeout(250);
      const res = await page.evaluate(() => {
        const root = document.querySelector('[data-screen="select"]');
        const roster = root.querySelector('[data-model-roster]');
        const portrait = root.querySelector('[data-select-portrait]');
        const cta = root.querySelector('[data-select-start]');
        if (!roster || !portrait || !cta) return { missing: { roster: !!roster, portrait: !!portrait, cta: !!cta } };
        const rr = roster.getBoundingClientRect(), pr = portrait.getBoundingClientRect(), cr = cta.getBoundingClientRect();
        const leaf = [...cta.querySelectorAll('*')].filter((el) => el.children.length === 0 && el.textContent.trim().length > 2)[0];
        const ctaColor = leaf ? getComputedStyle(leaf).color : null;
        const yellowFold = [...cta.querySelectorAll('svg polygon')].some((p) => (p.getAttribute('fill') || '').toUpperCase() === '#F0BE00');
        return {
          cardViews: root.querySelectorAll('.card-shell').length,
          portraitBelowRoster: pr.top >= rr.bottom - 2,
          portraitAboveCta: pr.bottom <= cr.top + 2,
          portraitHeight: pr.height,
          ctaColor, yellowFold,
        };
      });
      if (res.cardViews !== 0 || !res.portraitBelowRoster || !res.portraitAboveCta || res.portraitHeight < 130 || res.ctaColor !== 'rgb(255, 255, 255)' && res.ctaColor !== 'rgb(255, 253, 248)' || !res.yellowFold) {
        throw new Error(`CharacterSelect layout/CTA contract mismatch: ${JSON.stringify(res)}`);
      }
      await screenshot(page, vp.name, 'redesign-select');
    });
  }

  // Both portrait and landscape: Checkpoint & Event full-bleed art + vertical horizontal bar options.
  await runCase(`${vp.name} redesign: Checkpoint & Event full-bleed art with vertical horizontal-bar options`, async () => {
    for (const sc of ['checkpoint', 'event']) {
      await seedScenario(page, baseURL, sc);
      const res = await page.evaluate((sc) => {
        const root = document.querySelector(`[data-screen="${sc}"]`);
        const bg = root.querySelector('[data-screen-bg]');
        const sel = sc === 'checkpoint' ? '[data-checkpoint-option]' : '[data-event-choice]';
        const opts = [...root.querySelectorAll(sel)].map((el) => { const r = el.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; });
        const bgr = bg?.getBoundingClientRect();
        return {
          bgCovers: bgr ? bgr.width >= window.innerWidth - 2 && bgr.height >= window.innerHeight - 2 && bgr.top <= 2 && bgr.left <= 2 : false,
          opts,
          vw: window.innerWidth, vh: window.innerHeight,
        };
      }, sc);
      const { opts } = res;
      const stacked = opts.length >= 2 && opts.every((o, i) => i === 0 || o.t >= opts[i - 1].b - 2);
      const bars = opts.every((o) => o.w >= o.h * 1.4 && o.w >= res.vw * 0.65);
      if (!res.bgCovers || !stacked || !bars) {
        throw new Error(`${sc} (${vp.name}) not full-bleed art + vertical horizontal bars: ${JSON.stringify(res)}`);
      }
      await screenshot(page, vp.name, `redesign-${sc}`);
    }
  });
}


async function registerRound3Checks(runCase, page, baseURL, vp) {
  const isPortrait = vp.name === '360x640' || vp.name === '375x667' || vp.name === '390x844';

  if (isPortrait || vp.name === 'landscape-844x390') {
    await runCase(`${vp.name} r3: Checkpoint/Event icon centered, larger intro close to shorter narrower bars`, async () => {
      for (const sc of ['checkpoint', 'event']) {
        await seedScenario(page, baseURL, sc);
        const res = await page.evaluate(({ sc }) => {
          const root = document.querySelector(`[data-screen="${sc}"]`);
          const sel = sc === 'checkpoint' ? '[data-checkpoint-option]' : '[data-event-choice]';
          const opts = [...root.querySelectorAll(sel)].map((el) => {
            const r = el.getBoundingClientRect();
            const icon = el.querySelector('[data-option-icon]');
            const ir = icon?.getBoundingClientRect();
            return { t: r.top, b: r.bottom, l: r.left, w: r.width, h: r.height, sh: el.scrollHeight, ch: el.clientHeight, iconCx: ir ? ir.left + ir.width / 2 : null, iconCy: ir ? ir.top + ir.height / 2 : null };
          });
          const intro = root.querySelector('[data-intro-block]');
          const body = root.querySelector('[data-intro-body]');
          const h1 = root.querySelector('h1');
          const ir = intro?.getBoundingClientRect();
          const bg = root.querySelector('[data-screen-bg]')?.getBoundingClientRect();
          return {
            vw: window.innerWidth, vh: window.innerHeight,
            bgCovers: bg ? bg.width >= window.innerWidth - 2 && bg.height >= window.innerHeight - 2 : false,
            introExists: Boolean(ir), bodyFont: body ? parseFloat(getComputedStyle(body).fontSize) : 0,
            h1Font: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
            gapAfterIntro: ir && opts[0] ? opts[0].t - ir.bottom : null,
            opts,
          };
        }, { sc });

        if (!res.bgCovers || !res.introExists) throw new Error(`${sc}: missing full-bleed bg or intro block`);
        if (res.bodyFont < (isPortrait ? 12.5 : 11)) throw new Error(`${sc} intro body text too small: ${res.bodyFont}px`);
        if (isPortrait && res.h1Font < 19) throw new Error(`${sc} intro title too small: ${res.h1Font}px`);
        if (res.gapAfterIntro === null || res.gapAfterIntro > 24 || res.gapAfterIntro < -2) {
          throw new Error(`${sc} intro too far from options: gap=${res.gapAfterIntro}`);
        }
        const { opts } = res;
        for (let i = 0; i < opts.length; i++) {
          const o = opts[i];
          if (i > 0 && o.t < opts[i - 1].b - 2) throw new Error(`${sc} options not vertically stacked`);
          if (o.t < -1 || o.b > res.vh + 2 || o.l < -1 || o.l + o.w > res.vw + 1) throw new Error(`${sc} option outside viewport: ${JSON.stringify(o)}`);
          if (o.sh > o.ch + 3) throw new Error(`${sc} option content overflows bar height: sh=${o.sh} ch=${o.ch}`);
          const maxH = isPortrait ? 92 : 80;
          const minH = isPortrait ? 62 : 58;
          if (o.h > maxH || o.h < minH) throw new Error(`${sc} option height disproportionate: h=${o.h}, expected ${minH}..${maxH}`);
          const marginL = o.l;
          const marginR = res.vw - (o.l + o.w);
          const maxAllowedMargin = isPortrait ? 22 : 32;
          if (marginL < 3 || marginR < 3 || marginL > maxAllowedMargin || marginR > maxAllowedMargin || Math.abs(marginL - marginR) > 2) {
            throw new Error(`${sc} option does not fill screen width within uniform gutters: marginL=${marginL.toFixed(1)}, marginR=${marginR.toFixed(1)}, w=${o.w}, vw=${res.vw}`);
          }
          if (o.w / o.h < 3.0) throw new Error(`${sc} option not wide-bar proportioned: w/h=${(o.w / o.h).toFixed(2)}`);
          if (sc === 'checkpoint') {
            if (o.iconCy === null) throw new Error('checkpoint compact card missing data-option-icon');
            const cy = (o.t + o.b) / 2;
            if (Math.abs(o.iconCy - cy) > 9) throw new Error(`checkpoint icon not vertically centered: iconCy=${o.iconCy} barCy=${cy}`);
          }
        }
        await screenshot(page, vp.name, `r3-${sc}`);
      }
    });
  }

  if (isPortrait) {
    await runCase(`${vp.name} r3: DeckModal & Knowledge cards show 3 per row and tap opens zoom modal`, async () => {
      // 1) DeckModal (full deck has 10 cards)
      await seedScenario(page, baseURL, 'battle');
      await page.locator(`button[aria-label="${await page.evaluate(() => document.documentElement.lang.startsWith('en') ? 'Deck' : '牌库')}"]`).first().click();
      await page.waitForSelector('[data-modal="deck"]');
      await page.waitForTimeout(300);

      const checkThreePerRow = async (scopeSelector, label) => {
        const g = await page.evaluate((scopeSel) => {
          const scope = document.querySelector(scopeSel);
          const cards = [...scope.querySelectorAll('.card-shell')].map((c) => { const r = c.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width, h: r.height }; });
          const grid = scope.querySelector('.grid') || scope;
          const sr = scope.getBoundingClientRect();
          return { count: cards.length, cards, sw: grid.scrollWidth, cw: grid.clientWidth, scopeL: sr.left, scopeR: sr.right };
        }, scopeSelector);
        if (g.count < 4) throw new Error(`${label}: expected >=4 cards, got ${g.count}`);
        const [c0, c1, c2, c3] = g.cards;
        const row1 = [c0, c1, c2].every((c) => Math.abs(c.t - c0.t) <= 2.5);
        const nextRow = c3.t > c0.t + c0.h * 0.5;
        if (!row1 || !nextRow || g.sw > g.cw + 2 || g.cards.some((c) => c.l < g.scopeL - 2 || c.r > g.scopeR + 2)) {
          throw new Error(`${label}: cards not 3-per-row fitting width: ${JSON.stringify({ row1, nextRow, count: g.count, c0t: c0.t, c2t: c2.t, c3t: c3.t })}`);
        }
        return c0.w;
      };

      const deckCardW = await checkThreePerRow('[data-modal="deck"] [data-scroll-region="deck-modal"]', 'DeckModal');
      const firstDeckCard = page.locator('[data-modal="deck"] [data-scroll-region="deck-modal"] .card-shell').first();
      const db = await firstDeckCard.boundingBox();
      await page.touchscreen.tap(db.x + db.width / 2, db.y + db.height * 0.3);
      await page.waitForSelector('[data-card-zoom-modal]', { timeout: 3000 });
      await page.waitForTimeout(200);
      const zoomW = await page.evaluate(() => document.querySelector('[data-card-zoom-modal] .card-shell')?.getBoundingClientRect().width || 0);
      if (zoomW < 175 || zoomW < deckCardW * 1.6) throw new Error(`zoom card not large: zoomW=${zoomW}, listW=${deckCardW}`);
      await screenshot(page, vp.name, 'r3-card-zoom');
      await page.locator('[data-card-zoom-close]').first().click();
      await page.waitForTimeout(200);
      if ((await page.locator('[data-card-zoom-modal]').count()) !== 0 || (await page.locator('[data-modal="deck"]').count()) !== 1) {
        throw new Error('closing zoom modal did not preserve underlying DeckModal');
      }
      await page.locator('[data-modal-close]').first().click();
      await page.waitForTimeout(200);

      // 2) KnowledgeBase card grid
      await page.goto(`${baseURL}/?kb3=${Date.now()}`, { waitUntil: 'domcontentloaded' });
      await page.touchscreen.tap(6, 6);
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: /知识库|Compendium/ }).first().click();
      await page.waitForSelector('[data-screen="knowledge"]');
      await page.waitForTimeout(500);
      await checkThreePerRow('[data-screen="knowledge"] [data-scroll-region="knowledge"]', 'KnowledgeBase');
      const kbFirst = page.locator('[data-screen="knowledge"] [data-scroll-region="knowledge"] .card-shell').first();
      const kb = await kbFirst.boundingBox();
      await page.touchscreen.tap(kb.x + kb.width / 2, kb.y + kb.height * 0.3);
      await page.waitForSelector('[data-card-zoom-modal]', { timeout: 3000 });
      await page.waitForTimeout(200);
      const kbZoomW = await page.evaluate(() => document.querySelector('[data-card-zoom-modal] .card-shell')?.getBoundingClientRect().width || 0);
      if (kbZoomW < 175) throw new Error(`KB zoom card too small: ${kbZoomW}`);
      // Backdrop click dismisses zoom, keeps knowledge screen open.
      await page.touchscreen.tap(8, 8);
      await page.waitForTimeout(200);
      if ((await page.locator('[data-card-zoom-modal]').count()) !== 0 || (await page.locator('[data-screen="knowledge"]').count()) !== 1) {
        throw new Error('backdrop dismiss of zoom modal failed or closed knowledge screen');
      }
    });

    await runCase(`${vp.name} r3: Mobile transparent player HUD with chamfer avatar, badges below avatar, above fan`, async () => {
      await seedScenario(page, baseURL, 'battle');
      await waitForFanSettled(page);
      const res = await page.evaluate(() => {
        const hud = document.querySelector('[data-player-hud-strip]');
        if (!hud) return { hasHud: false };
        const hr = hud.getBoundingClientRect();
        const av = hud.querySelector('[data-player-avatar]');
        const ar = av?.getBoundingClientRect();
        const badges = hud.querySelector('[data-player-status-badges]');
        const br = badges?.getBoundingClientRect();
        const hasHeartBar = [...hud.querySelectorAll('div')].some((d) => (d.style.transform || '').includes('skewX') && d.getBoundingClientRect().height >= 20 && d.querySelector('svg'));
        const hasEnergyCells = [...hud.querySelectorAll('span')].some((s) => (s.style.transform || '').includes('skewX') && s.getBoundingClientRect().height >= 10);
        const hasArkAvatarFrame = Boolean(av && av.querySelector('svg polygon'));
        const hudBg = getComputedStyle(hud).backgroundColor;
        // Detect any big light slab backing covering most of the HUD strip.
        let slabCount = 0;
        hud.querySelectorAll('*').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width >= hr.width * 0.88 && r.height >= hr.height * 0.85) {
            const bg = getComputedStyle(el).backgroundColor;
            const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            if (m && Number(m[1]) > 235 && Number(m[2]) > 230 && Number(m[3]) > 215 && (m[4] === undefined || Number(m[4]) > 0.5)) slabCount++;
          }
          // Also check large ArkFrame SVG fill polygons used as a backing plate.
          if (el.tagName.toLowerCase() === 'polygon') {
            const f = (el.getAttribute('fill') || '').toUpperCase();
            if (['#FFFDF8', '#FAF6EC', '#F5EFE0'].includes(f) && r.width >= hr.width * 0.88) slabCount++;
          }
        });
        const cardTops = [...document.querySelectorAll('[data-hand-card]')].map((c) => c.getBoundingClientRect().top);
        const minCardTop = cardTops.length ? Math.min(...cardTops) : window.innerHeight;
        const enemyBottoms = [...document.querySelectorAll('[data-enemy-uid]')].map((e) => e.getBoundingClientRect().bottom);
        const maxEnemyBottom = enemyBottoms.length ? Math.max(...enemyBottoms) : 0;
        // Key visible HUD parts must not be occluded by hand cards at rest.
        const hpW = hud.querySelector('[data-hud-hp-wrap]')?.getBoundingClientRect();
        const enW = hud.querySelector('[data-hud-energy-wrap]')?.getBoundingClientRect();
        const partsInX = Boolean(hpW && enW && hpW.left >= hr.left - 2 && hpW.right <= window.innerWidth - 2 && enW.right <= window.innerWidth - 2 && enW.left >= hr.left - 2);
        const keyParts = [av, badges, hud.querySelector('[data-hud-hp-wrap]'), hud.querySelector('[data-hud-energy-wrap]')].filter(Boolean);
        const uncovered = keyParts.every((part) => {
          const r = part.getBoundingClientRect();
          for (const xf of [0.2, 0.5, 0.8]) {
            for (const yf of [0.2, 0.5, 0.8]) {
              const hit = document.elementFromPoint(r.left + r.width * xf, r.top + r.height * yf);
              if (hit && (hud.contains(hit) || part.contains(hit))) return true;
            }
          }
          return false;
        });
        return {
          hasHud: true,
          hr: { t: hr.top, b: hr.bottom },
          ar: ar ? { t: ar.top, b: ar.bottom, w: ar.width, l: ar.left } : null,
          br: br ? { t: br.top, b: br.bottom, l: br.left } : null,
          maxPartBottom: Math.max(...keyParts.map((p) => p.getBoundingClientRect().bottom)),
          partsInX, hasHeartBar, hasEnergyCells, hasArkAvatarFrame,
          hudBg, slabCount,
          minCardTop, maxEnemyBottom, uncovered,
          spriteCount: document.querySelectorAll('[data-player-sprite]').length,
          vw: window.innerWidth, vh: window.innerHeight,
        };
      });
      if (!res.hasHud || !res.ar || res.ar.w < 30 || !res.hasHeartBar || !res.hasEnergyCells) {
        throw new Error(`HUD incomplete: ${JSON.stringify(res)}`);
      }
      if (res.spriteCount !== 0) throw new Error(`compact still renders full-body hero sprite: ${res.spriteCount}`);
      if (res.slabCount > 0 || !(res.hudBg === 'rgba(0, 0, 0, 0)' || res.hudBg === 'transparent')) {
        throw new Error(`HUD must not have a white backing slab: slabCount=${res.slabCount}, hudBg=${res.hudBg}`);
      }
      if (!res.hasArkAvatarFrame) throw new Error('Avatar frame is not the angled ArkFrame style (no SVG polygon frame)');
      if (res.br) {
        if (res.br.t < res.ar.b - 2 || res.br.l > res.ar.l + 16) {
          throw new Error(`Status badges must sit BELOW avatar (not on right): avatar=[t${res.ar.t},b${res.ar.b},l${res.ar.l}], badges=[t${res.br.t},l${res.br.l}]`);
        }
      }
      if (res.minCardTop < res.maxPartBottom - 1) throw new Error(`Resting hand cards overlap HUD parts: minCardTop=${res.minCardTop}, maxPartBottom=${res.maxPartBottom}`);
      if (res.maxEnemyBottom > res.hr.t + 4) throw new Error(`Monsters overlap player HUD group: maxEnemyBottom=${res.maxEnemyBottom}, hudTop=${res.hr.t}`);
      if (!res.partsInX) throw new Error(`HUD HP/energy overflow horizontally outside screen: ${JSON.stringify(res)}`);
      if (!res.uncovered) throw new Error('HUD key parts occluded by other layers at rest');
      await screenshot(page, vp.name, 'r3-battle-hud');
    });
  }

  if (vp.name === '375x667') {
    await runCase('375x667 r3: Real hand card lifts in place on press & drag (no clone/ghost), springs back on release', async () => {
      const seeded = await seedScenario(page, baseURL, 'battle');
      const r = structuredClone(seeded.run);
      r.battle.players[0].energy = 12;
      r.battle.players[0].maxEnergy = 12;
      r.battle.players[0].hand = [0, 1, 2].map((i) => ({ uid: `real_${i}`, defId: seeded.meta.targetedDefId, upgraded: false }));
      await loadBattleRun(page, baseURL, r);
      await waitForFanSettled(page);
      const uid = 'real_1';
      const rest = await page.evaluate((u) => {
        const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
        window.__pressCardNode = el;
        const r = el.getBoundingClientRect();
        return { l: r.left, t: r.top, w: r.width, h: r.height, tf: getComputedStyle(el).transform, opacity: parseFloat(getComputedStyle(el).opacity) };
      }, uid);
      const from = await exposedPointForCard(page, uid);
      const cdp = await getCdp(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y, id: 91, radiusX: 5, radiusY: 5, force: 1 }] });
      await page.waitForTimeout(120);

      const pressState = await page.evaluate((u) => {
        const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
        const r = el.getBoundingClientRect();
        return {
          sameDomNode: el === window.__pressCardNode,
          cloneCount: document.querySelectorAll('[data-held-card-preview], [data-card-inspect], [data-drag-ghost]').length,
          handDomCount: document.querySelectorAll('[data-hand-card]').length,
          w: r.width, t: r.top, opacity: parseFloat(getComputedStyle(el).opacity),
        };
      }, uid);
      if (!pressState.sameDomNode || pressState.cloneCount !== 0 || pressState.handDomCount !== 3 || pressState.opacity < 0.98 || pressState.w < rest.w * 1.1 || pressState.t >= rest.t - 2) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        throw new Error(`Press did not lift the actual card in place (or spawned clone): rest=${JSON.stringify(rest)}, press=${JSON.stringify(pressState)}`);
      }

      // Move finger up by 120px during drag: real card moves up with finger, NO ghost/clone at original position.
      const dragY = from.y - 120;
      for (let s = 1; s <= 8; s++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x, y: from.y + ((dragY - from.y) * s) / 8, id: 91 }] });
        await page.waitForTimeout(20);
      }
      await page.waitForTimeout(50);
      const dragState = await page.evaluate((u) => {
        const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
        const r = el.getBoundingClientRect();
        return {
          sameDomNode: el === window.__pressCardNode,
          cloneCount: document.querySelectorAll('[data-held-card-preview], [data-card-inspect], [data-drag-ghost]').length,
          handDomCount: document.querySelectorAll('[data-hand-card]').length,
          t: r.top, cx: r.left + r.width / 2, opacity: parseFloat(getComputedStyle(el).opacity),
        };
      }, uid);
      if (vp.name === '375x667') await screenshot(page, vp.name, 'r4-real-card-drag');

      // Cancel touch -> card springs back to exact initial fan position/transform with full opacity.
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      await page.waitForTimeout(280);
      const afterState = await page.evaluate((u) => {
        const el = document.querySelector(`[data-hand-card="${CSS.escape(u)}"]`);
        const r = el.getBoundingClientRect();
        return { l: r.left, t: r.top, w: r.width, h: r.height, tf: getComputedStyle(el).transform, opacity: parseFloat(getComputedStyle(el).opacity), gesture: document.querySelector('[data-screen="battle"]').getAttribute('data-gesture') };
      }, uid);

      if (!dragState.sameDomNode || dragState.cloneCount !== 0 || dragState.handDomCount !== 3 || dragState.opacity < 0.98 || dragState.t >= rest.t - 20) {
        throw new Error(`Drag left ghost or did not move real card: restTop=${rest.t}, dragTop=${dragState.t}, drag=${JSON.stringify(dragState)}`);
      }
      const posErr = Math.max(Math.abs(afterState.l - rest.l), Math.abs(afterState.t - rest.t), Math.abs(afterState.w - rest.w));
      if (posErr > 2 || afterState.opacity < 0.98 || afterState.gesture !== 'idle') {
        throw new Error(`Card did not spring back to initial fan position after release: posErr=${posErr}, rest=${JSON.stringify(rest)}, after=${JSON.stringify(afterState)}`);
      }
    });
  }
}

async function registerGiftAndDeathChecks(runCase, page, baseURL, vp) {
  await runCase(`${vp.name} map left ROUND label column removed and graph uses full width`, async () => {
    await seedScenario(page, baseURL, 'map');
    const info = await page.evaluate(() => {
      const top = document.querySelector('[data-map-topology]');
      const svg = top?.querySelector('svg');
      if (!top || !svg) return { found: false };
      const tr = top.getBoundingClientRect();
      const sr = svg.getBoundingClientRect();
      const roundNodes = [...top.querySelectorAll('span, div')].filter(
        (el) => el.children.length === 0 && /^ROUND\s*\d+/i.test((el.textContent || '').trim())
      ).length;
      return { found: true, topW: tr.width, svgW: sr.width, roundNodes };
    });
    if (!info.found || info.roundNodes !== 0 || Math.abs(info.svgW - info.topW) > 2) {
      throw new Error(`map left ROUND column not removed / graph not full width: ${JSON.stringify(info)}`);
    }
    await screenshot(page, vp.name, 'map-no-round-col');
  });

  await runCase(`${vp.name} enemy death stays in slot, HP=0, plays shatter FX without shake`, async () => {
    const seeded = await seedScenario(page, baseURL, 'battle');
    const r = structuredClone(seeded.run);
    const baseEnemy = r.battle.enemies[0];
    r.battle.enemies = [0, 1, 2].map((i) => ({
      ...structuredClone(baseEnemy),
      uid: `en_${i}`,
      hp: 30,
      maxHp: 60,
      block: 0,
      alive: true,
      phase: 1,
      traits: [],
      negateHits: 0,
    }));
    r.battle.players[0].energy = 6;
    r.battle.players[0].maxEnergy = 6;
    r.battle.players[0].hand = [
      { uid: 'kill_gift', defId: 'gift_game_topup', upgraded: false },
      { uid: 'fill_c', defId: 'gift_gym_pass', upgraded: false },
    ];
    await loadBattleRun(page, baseURL, r);
    await waitForFanSettled(page);
    await page.waitForTimeout(700);

    const rest = await page.evaluate(() => {
      const out = {};
      for (const uid of ['en_0', 'en_1', 'en_2']) {
        const el = document.querySelector(`[data-enemy-uid="${uid}"]`);
        const b = el.getBoundingClientRect();
        out[uid] = { cx: b.left + b.width / 2, left: b.left, w: b.width };
      }
      return out;
    });

    const from = await exposedPointForCard(page, 'kill_gift');
    await page.touchscreen.tap(from.x, from.y);
    await page.waitForTimeout(120);
    const st = await page.getAttribute('[data-screen="battle"]', 'data-gesture');
    if (st !== 'aiming') throw new Error(`expected aiming after tapping gift card, got ${st}`);
    const eb = await page.locator('[data-enemy-uid="en_0"] img').first().boundingBox();
    await page.touchscreen.tap(eb.x + eb.width / 2, eb.y + eb.height * 0.45);

    await page.waitForSelector('[data-dying-uid="en_0"]', { timeout: 1500 });
    await page.waitForTimeout(120);
    const mid = await page.evaluate(() => {
      const d = document.querySelector('[data-dying-uid="en_0"]');
      const b = d.getBoundingClientRect();
      const spans = [...d.querySelectorAll('span')].map((s) => (s.textContent || '').trim());
      const bEl = document.querySelector('[data-enemy-uid="en_1"]');
      const bRect = bEl ? bEl.getBoundingClientRect() : null;
      return {
        cx: b.left + b.width / 2,
        left: b.left,
        w: b.width,
        hpZeroText: spans.some((t) => t === '0 / 60'),
        dieAnim: d.querySelectorAll('.animate-enemy-die').length,
        slice: d.querySelectorAll('.animate-death-slice').length,
        shards: d.querySelectorAll('.animate-death-shard').length,
        hitShake: d.querySelectorAll('.animate-enemy-hit').length,
        livingCount: document.querySelectorAll('[data-enemy-uid]').length,
        en0StillLiving: Boolean(document.querySelector('[data-enemy-uid="en_0"]')),
        bCx: bRect ? bRect.left + bRect.width / 2 : null,
      };
    });
    await screenshot(page, vp.name, 'enemy-death-mid');

    if (mid.livingCount !== 2 || mid.en0StillLiving) {
      throw new Error(`dead enemy still counted as living target: ${JSON.stringify(mid)}`);
    }
    if (!mid.hpZeroText) throw new Error(`dying enemy HP text did not show 0 / 60: ${JSON.stringify(mid)}`);
    if (mid.dieAnim < 1 || mid.slice < 1 || mid.shards < 1) {
      throw new Error(`death FX missing on dying enemy: ${JSON.stringify(mid)}`);
    }
    if (mid.hitShake !== 0) throw new Error(`dying enemy played hit shake instead of clean death FX: ${JSON.stringify(mid.hitShake)}`);
    if (Math.abs(mid.cx - rest.en_0.cx) > 12 || Math.abs(mid.w - rest.en_0.w) > 2) {
      throw new Error(`dying enemy jumped position/size: rest=${JSON.stringify(rest.en_0)}, mid=${JSON.stringify(mid)}`);
    }
    if (mid.bCx !== null && Math.abs(mid.bCx - rest.en_1.cx) > 4) {
      throw new Error(`surviving enemy shifted horizontally during death animation: rest=${rest.en_1.cx}, mid=${mid.bCx}`);
    }

    await page.waitForSelector('[data-dying-uid="en_0"]', { state: 'detached', timeout: 2500 });
  });

  if (vp.name === '390x844' || vp.name === '375x667') {
    await runCase(`${vp.name} final kill shows 0 HP and death shatter before reward transition`, async () => {
      const seeded = await seedScenario(page, baseURL, 'battle');
      const r = structuredClone(seeded.run);
      r.battle.enemies = [
        {
          ...structuredClone(r.battle.enemies[0]),
          uid: 'last_e',
          hp: 30,
          maxHp: 60,
          block: 0,
          alive: true,
          phase: 1,
          traits: [],
          negateHits: 0,
        },
      ];
      r.battle.players[0].energy = 6;
      r.battle.players[0].hand = [
        { uid: 'final_gift', defId: 'gift_game_topup', upgraded: false },
      ];
      await loadBattleRun(page, baseURL, r);
      await waitForFanSettled(page);
      await page.waitForTimeout(650);

      const from = await exposedPointForCard(page, 'final_gift');
      await page.touchscreen.tap(from.x, from.y);
      await page.waitForTimeout(120);
      const eb = await page.locator('[data-enemy-uid="last_e"] img').first().boundingBox();
      await page.touchscreen.tap(eb.x + eb.width / 2, eb.y + eb.height * 0.45);

      await page.waitForSelector('[data-dying-uid="last_e"]', { timeout: 1500 });
      await page.waitForTimeout(180);
      const st = await page.evaluate(() => {
        const d = document.querySelector('[data-dying-uid="last_e"]');
        const spans = d ? [...d.querySelectorAll('span')].map((s) => (s.textContent || '').trim()) : [];
        return {
          screen: document.querySelector('[data-screen]')?.getAttribute('data-screen'),
          hpZeroText: spans.some((t) => t === '0 / 60'),
          dieAnim: d ? d.querySelectorAll('.animate-enemy-die').length : 0,
        };
      });
      await screenshot(page, vp.name, 'final-kill-hp-zero');
      if (st.screen !== 'battle' || !st.hpZeroText || st.dieAnim < 1) {
        throw new Error(`final kill did not linger on battlefield with 0 HP + death FX: ${JSON.stringify(st)}`);
      }
      await page.waitForSelector('[data-screen="reward"]', { timeout: 4500 });
    });
  }

  if (vp.height > vp.width) {
    await runCase(`${vp.name} portrait player HUD sits snugly above hand and well below enemies`, async () => {
      await seedScenario(page, baseURL, 'battle');
      await waitForFanSettled(page);
      await page.waitForTimeout(500);
      const res = await page.evaluate(() => {
        const hud = document.querySelector('[data-player-hud-strip]');
        if (!hud) return { ok: false };
        const parts = [
          hud.querySelector('[data-player-avatar]'),
          hud.querySelector('[data-player-status-badges]'),
          hud.querySelector('[data-hud-hp-wrap]'),
          hud.querySelector('[data-hud-energy-wrap]'),
        ].filter(Boolean);
        const maxPartBottom = Math.max(...parts.map((p) => p.getBoundingClientRect().bottom));
        const avTop = hud.querySelector('[data-player-avatar]').getBoundingClientRect().top;
        const cardTops = [...document.querySelectorAll('[data-hand-card]')].map((c) => c.getBoundingClientRect().top);
        const minCardTop = cardTops.length ? Math.min(...cardTops) : window.innerHeight;
        const ebs = [...document.querySelectorAll('[data-enemy-uid]')].map((e) => e.getBoundingClientRect().bottom);
        const maxEnemyBottom = ebs.length ? Math.max(...ebs) : 0;
        return { ok: true, maxPartBottom, minCardTop, avTop, maxEnemyBottom, vw: window.innerWidth, vh: window.innerHeight };
      });
      if (!res.ok) throw new Error('compact player HUD strip missing');
      if (res.minCardTop < res.maxPartBottom - 1) {
        throw new Error(`HUD overlaps resting hand cards: minCardTop=${res.minCardTop}, maxPartBottom=${res.maxPartBottom}`);
      }
      if (res.minCardTop - res.maxPartBottom > 22) {
        throw new Error(`HUD too far from hand cards: gap=${(res.minCardTop - res.maxPartBottom).toFixed(1)}px`);
      }
      if (res.avTop - res.maxEnemyBottom < 14) {
        throw new Error(`Player avatar too close to enemies: avatarTop=${res.avTop}, maxEnemyBottom=${res.maxEnemyBottom}`);
      }
      await screenshot(page, vp.name, 'hud-lowered-portrait');
      return `handGap=${(res.minCardTop - res.maxPartBottom).toFixed(1)}px, enemyGap=${(res.avTop - res.maxEnemyBottom).toFixed(1)}px`;
    });
  }
}

async function main() {
  const { baseURL, stop } = await startVite();
  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--disable-dev-shm-usage'],
  });

  const failures = [];
  const passes = [];
  const totalStart = Date.now();

  const runCase = async (name, fn) => {
    if (MATCH && !name.includes(MATCH)) return;
    try {
      const detail = await fn();
      passes.push(name);
      console.log(`PASS ${name}${detail ? ` — ${detail}` : ''}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failures.push({ name, msg });
      console.error(`FAIL ${name}\n  ${err instanceof Error && err.stack ? err.stack : msg}`);
    }
  };

  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      await context.route('https://fonts.googleapis.com/**', (route) => route.abort());
      await context.addInitScript((locale) => {
        try { localStorage.setItem('opencard_locale_v1', locale); } catch {}
      }, LOCALE);
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.setDefaultNavigationTimeout(20000);
      const jsErrors = [];
      page.on('pageerror', (e) => jsErrors.push(String(e)));

      if (ONLY.has('shell')) {
        await runCase(`${vp.name} home single-screen & nav`, async () => {
          await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
          await page.evaluate(() => localStorage.clear());
          await page.reload({ waitUntil: 'domcontentloaded' });
          await dismissBoot(page);
          await page.waitForSelector('[data-screen="home"]');
          await page.waitForTimeout(100);
          const m = await measureScreen(page);
          assertScreenLocked(m, `${vp.name}/home`);
          for (const re of [/进入盲测|Enter Eval/, /联合盲测|Co-op Eval/, /知识库|Compendium/, /系统设置|^Settings/]) {
            const b = page.getByRole('button', { name: re }).first();
            await b.waitFor({ state: 'visible' });
            const r = await b.boundingBox();
            if (!r || r.y < 0 || r.y + r.height > vp.height + 1) throw new Error(`nav button ${re} outside viewport: ${JSON.stringify(r)}`);
          }
          const hero = page.locator('[data-home-hero]').first();
          await hero.waitFor({ state: 'visible' });
          const hr = await hero.boundingBox();
          if (!hr || hr.height < 80) throw new Error(`home hero too small or hidden: ${JSON.stringify(hr)}`);
          await screenshot(page, vp.name, 'home');
          return `docH=${m.docScrollH}/${vp.height}`;
        });
      }

      if (ONLY.has('select')) {
        await runCase(`${vp.name} model select 14 chips + CTA single-screen`, async () => {
          await seedScenario(page, baseURL, 'home');
          await page.getByRole('button', { name: /进入盲测|Enter Eval/ }).click();
          await page.waitForSelector('[data-screen="select"]');
          await page.waitForTimeout(100);
          const m = await measureScreen(page);
          assertScreenLocked(m, `${vp.name}/select`);
          const chips = page.locator('[data-model-chip]');
          if ((await chips.count()) !== 14) throw new Error(`expected 14 model chips, got ${await chips.count()}`);
          const roster = await page.locator('[data-model-roster]').evaluate((el) => ({
            sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight,
          }));
          if (roster.sw > roster.cw + 1 || roster.sh > roster.ch + 1) {
            throw new Error(`model roster scrolls instead of showing all chips: ${JSON.stringify(roster)}`);
          }
          await page.locator('[data-select-start]').waitFor({ state: 'visible' });
          await screenshot(page, vp.name, 'select');
          return `chips=14, scroll=${roster.sh}/${roster.ch}`;
        });
      }

      if (ONLY.has('reward')) {
        for (const scenario of ['reward', 'boss-reward']) {
          await runCase(`${vp.name} ${scenario} three choices in one row`, async () => {
            await seedScenario(page, baseURL, scenario);
            const m = await measureScreen(page);
            assertScreenLocked(m, `${vp.name}/${scenario}`);
            if (scenario === 'boss-reward') await assertButtonsFitContent(page, '[data-boss-relic-option]', `${vp.name}/${scenario}`);
            const cards = await page.locator('[data-reward-card]').evaluateAll((els) =>
              els.map((el) => {
                const r = el.getBoundingClientRect();
                return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height };
              })
            );
            if (cards.length !== 3) throw new Error(`expected 3 reward cards, got ${cards.length}`);
            for (let i = 0; i < 3; i++) {
              if (cards[i].w > vp.width * 0.42) throw new Error(`reward card ${i} too wide: ${cards[i].w}`);
              if (Math.abs(cards[i].top - cards[0].top) > 4) throw new Error(`reward cards not in one row: ${JSON.stringify(cards.map((c) => c.top))}`);
              if (i > 0 && cards[i].left < cards[i - 1].right - 1) throw new Error(`reward cards overlap: ${JSON.stringify(cards)}`);
            }
            const descFont = await page.locator('[data-compact-desc]').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)).catch(() => 0);
            if (descFont < 10) throw new Error(`compact card description font too small: ${descFont}px`);
            await screenshot(page, vp.name, scenario);
            return cards.map((c) => `${Math.round(c.w)}x${Math.round(c.h)}`).join(',');
          });
        }

        if (['360x640', '375x667', '390x844'].includes(vp.name)) {
          await runCase(`${vp.name} 4-card axiom reward stays on one row`, async () => {
            const seeded = await seedScenario(page, baseURL, 'reward');
            const four = structuredClone(seeded.run);
            const extra = [...four.deck.map((c) => c.defId)].find((id) => !four.reward.cardChoices.includes(id)) || four.reward.cardChoices[0];
            four.reward.cardChoices = [...four.reward.cardChoices, extra];
            await page.evaluate((run) => localStorage.setItem('opencard_run_save_v4', JSON.stringify(run)), four);
            await page.reload({ waitUntil: 'domcontentloaded' });
            await dismissBoot(page);
            await page.getByRole('button', { name: /继续当期盲测|Resume Current Run/ }).click();
            await page.waitForSelector('[data-screen="reward"]');
            await page.waitForTimeout(450);
            const m = await measureScreen(page);
            assertScreenLocked(m, `${vp.name}/reward-4`);
            const cards = await page.locator('[data-reward-card]').evaluateAll((els) =>
              els.map((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top }; })
            );
            if (cards.length !== 4) throw new Error(`expected 4 reward cards, got ${cards.length}`);
            for (let i = 1; i < 4; i++) {
              if (Math.abs(cards[i].t - cards[0].t) > 4 || cards[i].l < cards[i - 1].r - 1) {
                throw new Error(`4-card reward wrapped or overlapped: ${JSON.stringify(cards)}`);
              }
            }
            await screenshot(page, vp.name, 'reward-4');
          });
        }
      }

      if (ONLY.has('screens')) {
        for (const item of nonScrollScreens.filter((s) => !['home', 'select', 'reward'].includes(s.screen) || s.scenario === 'boss-reward')) {
          if (item.group !== 'screens') continue;
          await runCase(`${vp.name} ${item.scenario} single-screen`, async () => {
            await runNonScrollScenario(page, baseURL, vp, item);
            if (item.scenario === 'checkpoint') await assertButtonsFitContent(page, '[data-checkpoint-option]', `${vp.name}/checkpoint`);
            if (item.scenario === 'shop') await assertButtonsFitContent(page, '[data-shop-relic-option]', `${vp.name}/shop-plugins`);
            // Flow smoke: checkpoint select/confirm and event choice remain operable without scrolling.
            if (item.scenario === 'checkpoint') {
              const first = page.locator('[data-checkpoint-option]').first();
              await first.click();
              await page.waitForTimeout(120);
              const confirm = page.locator('[data-checkpoint-confirm]');
              if (await confirm.count()) {
                await confirm.first().click();
                await page.waitForTimeout(250);
              }
              const leave = page.locator('[data-primary-cta]').last();
              await leave.waitFor({ state: 'visible', timeout: 5000 });
              const lm = await measureScreen(page);
              assertScreenLocked(lm, `${vp.name}/checkpoint-resolved`);
            } else if (item.scenario === 'event') {
              await page.locator('[data-event-choice]').first().click();
              await page.waitForTimeout(250);
              const leave = page.locator('[data-primary-cta]').last();
              await leave.waitFor({ state: 'visible', timeout: 5000 });
            }
          });
        }

        // Shop purchase smoke on top of single-screen check.
        await runCase(`${vp.name} shop buy flow stays single-screen`, async () => {
          await seedScenario(page, baseURL, 'shop');
          const priceButtons = page.locator('[data-shop-buy-price]');
          if ((await priceButtons.count()) !== 5) throw new Error(`expected 5 shop price buttons, found ${await priceButtons.count()}`);
          const goldBefore = await page.locator('[data-screen="shop"]').getAttribute('data-gold');
          const enabledPrice = page.locator('[data-shop-buy-price]:not([disabled])').first();
          if (!(await enabledPrice.count())) throw new Error('no affordable shop card price button with 95 starting gold');
          await enabledPrice.click();
          await page.waitForTimeout(220);
          const goldAfter = await page.locator('[data-screen="shop"]').getAttribute('data-gold');
          if (goldBefore !== null && goldAfter !== null && Number(goldAfter) >= Number(goldBefore)) {
            throw new Error(`buying card did not spend gold: ${goldBefore} -> ${goldAfter}`);
          }
          const m = await measureScreen(page);
          assertScreenLocked(m, `${vp.name}/shop-after-buy`);

          if (vp.name === '375x667') {
            await seedScenario(page, baseURL, 'shop');
            const purgeBtn = page.locator('[data-shop-purge]:visible').first();
            await purgeBtn.waitFor({ state: 'visible' });
            await purgeBtn.click();
            await page.waitForSelector('[data-screen="card-select"]', { timeout: 5000 });
            await page.waitForTimeout(220);
            if ((await page.locator('[data-modal="deck"]').count()) !== 0) throw new Error('purge opened old DeckModal instead of full-screen page');
            const beforePurge = await readSavedRun(page);
            const confirmBtn = page.locator('[data-card-select-confirm]');
            if (!(await confirmBtn.isDisabled())) throw new Error('confirm should start disabled before any card is selected');

            // Selecting alone must NOT mutate deck or gold in localStorage.
            await page.locator('[data-card-select-item]').first().click();
            await page.waitForTimeout(300);
            const midSelect = await readSavedRun(page);
            if (midSelect.deck.length !== beforePurge.deck.length || midSelect.gold !== beforePurge.gold) {
              throw new Error('selecting a card applied purge before Confirm');
            }
            if (await confirmBtn.isDisabled()) throw new Error('confirm should enable after selecting 1 card');

            // Cancel returns to shop with zero side effects.
            await page.locator('[data-card-select-cancel]').click();
            await page.waitForSelector('[data-screen="shop"]');
            await page.waitForSelector('[data-screen="card-select"]', { state: 'detached' });
            await page.waitForTimeout(250);
            const afterCancel = await readSavedRun(page);
            if (afterCancel.deck.length !== beforePurge.deck.length || afterCancel.gold !== beforePurge.gold || afterCancel.shop.purgeUsed) {
              throw new Error('cancel purge changed shop/deck state');
            }

            // Re-open purge, choose the 2nd card specifically, then Confirm.
            await page.locator('[data-shop-purge]:visible').first().click();
            await page.waitForSelector('[data-screen="card-select"]');
            const targetItem = page.locator('[data-card-select-item]').nth(1);
            const targetUid = await targetItem.getAttribute('data-card-select-item');
            await targetItem.click();
            await page.waitForTimeout(120);
            await page.locator('[data-card-select-confirm]').click();
            await page.waitForTimeout(350);
            const afterPurge = await readSavedRun(page);
            if (afterPurge.deck.length !== beforePurge.deck.length - 1 || afterPurge.deck.some((c) => c.uid === targetUid) || !afterPurge.shop.purgeUsed) {
              throw new Error('confirm purge did not remove the selected card and mark purgeUsed');
            }
            if ((await page.locator('[data-screen="card-select"]').count()) !== 0) throw new Error('card select page did not close after purge confirm');
            if (!(await page.locator('[data-screen="shop"]').isVisible())) throw new Error('shop screen not shown after purge confirm');
            const pm = await measureScreen(page);
            assertScreenLocked(pm, `${vp.name}/shop-after-purge`);
          }
        });

        await runCase(`${vp.name} gift voucher shelf buys into deck and stays single-screen`, async () => {
          await seedScenario(page, baseURL, 'shop');
          const giftBtns = page.locator('[data-shop-buy-gift]');
          if ((await giftBtns.count()) !== 2) throw new Error(`expected 2 gift voucher buttons, found ${await giftBtns.count()}`);
          const enabledGift = page.locator('[data-shop-buy-gift]:not([disabled])').first();
          if (!(await enabledGift.count())) throw new Error('no affordable gift voucher with 95 starting gold');
          const before = await readSavedRun(page);
          await enabledGift.click();
          await page.waitForTimeout(320);
          const after = await readSavedRun(page);
          if (!(after.gold < before.gold)) throw new Error(`buying gift did not spend gold: ${before.gold} -> ${after.gold}`);
          if (after.deck.length !== before.deck.length + 1) {
            throw new Error(`buying gift did not add 1 card to deck: ${before.deck.length} -> ${after.deck.length}`);
          }
          const m = await measureScreen(page);
          assertScreenLocked(m, `${vp.name}/shop-after-gift-buy`);
        });

        await runCase(`${vp.name} camp prune cancel/re-choose/confirm flow stays single-screen`, async () => {
          await seedScenario(page, baseURL, 'camp');
          const opts = page.locator('[data-camp-option]');
          if ((await opts.count()) !== 4) throw new Error(`expected 4 camp options, found ${await opts.count()}`);
          await page.locator('[data-camp-option="prune"]').click();
          await page.waitForSelector('[data-screen="card-select"]', { timeout: 5000 });
          await page.waitForTimeout(180);
          const before = await readSavedRun(page);
          if (await page.locator('[data-card-select-item]').count() === 0) throw new Error('prune picker has no candidate cards');

          // Select one card: nothing applied yet.
          await page.locator('[data-card-select-item]').first().click();
          await page.waitForTimeout(220);
          const mid = await readSavedRun(page);
          if (mid.hp !== before.hp || mid.deck.length !== before.deck.length || mid.campDone) {
            throw new Error('selecting prune target applied HP/deck change before Confirm');
          }

          // Cancel returns to camp with zero cost.
          await page.locator('[data-card-select-cancel]').click();
          await page.waitForSelector('[data-screen="camp"]');
          await page.waitForSelector('[data-screen="card-select"]', { state: 'detached' });
          await page.waitForTimeout(200);
          const afterCancel = await readSavedRun(page);
          if (afterCancel.hp !== before.hp || afterCancel.deck.length !== before.deck.length || afterCancel.campDone) {
            throw new Error('cancel prune mutated run state');
          }

          // Re-choose a different camp option (LoRA draft), cancel it too, camp still open and clean.
          await page.locator('[data-camp-option="draft"]').click();
          await page.waitForSelector('[data-screen="card-select"]');
          await page.locator('[data-card-select-cancel]').click();
          await page.waitForSelector('[data-screen="camp"]');
          await page.waitForTimeout(180);
          const afterSecondCancel = await readSavedRun(page);
          if (afterSecondCancel.campDone || afterSecondCancel.hp !== before.hp || afterSecondCancel.deck.length !== before.deck.length) {
            throw new Error('cancelled second camp choice altered state');
          }

          // Re-open prune and confirm a specific (2nd) card.
          await page.locator('[data-camp-option="prune"]').click();
          await page.waitForSelector('[data-screen="card-select"]');
          const pick = page.locator('[data-card-select-item]').nth(1);
          const pickedUid = await pick.getAttribute('data-card-select-item');
          await pick.click();
          await page.waitForTimeout(100);
          await page.locator('[data-card-select-confirm]').click();
          await page.waitForTimeout(350);
          const after = await readSavedRun(page);
          if (after.hp !== before.hp - 8) throw new Error(`prune HP cost mismatch after confirm: ${before.hp} -> ${after.hp} (expected -8)`);
          if (after.deck.length !== before.deck.length - 1 || after.deck.some((c) => c.uid === pickedUid)) {
            throw new Error('prune confirm did not remove the selected card');
          }
          if (!after.campDone) throw new Error('prune confirm did not complete campDone');
          if ((await page.locator('[data-screen="card-select"]').count()) !== 0) throw new Error('selection page stayed open after prune confirm');
          const m = await measureScreen(page);
          assertScreenLocked(m, `${vp.name}/camp-after-prune`);
        });

        if (vp.name === '390x844' || vp.name === 'landscape-844x390') {
          await runCase(`${vp.name} camp LoRA draft cancel then confirm specific card`, async () => {
            await seedScenario(page, baseURL, 'camp');
            await page.locator('[data-camp-option="draft"]').click();
            await page.waitForSelector('[data-screen="card-select"]', { timeout: 5000 });
            await page.waitForTimeout(180);
            if ((await page.locator('[data-card-select-item]').count()) !== 3) {
              throw new Error('LoRA draft did not show 3 candidate cards on selection page');
            }
            const before = await readSavedRun(page);

            // Select middle candidate then cancel: nothing added.
            await page.locator('[data-card-select-item]').nth(1).click();
            await page.waitForTimeout(200);
            const mid = await readSavedRun(page);
            if (mid.deck.length !== before.deck.length || mid.campDone) throw new Error('LoRA selection added card before confirm');
            await page.locator('[data-card-select-cancel]').click();
            await page.waitForSelector('[data-screen="camp"]');
            await page.waitForTimeout(180);

            // Re-open and confirm 3rd candidate specifically.
            await page.locator('[data-camp-option="draft"]').click();
            await page.waitForSelector('[data-screen="card-select"]');
            const third = page.locator('[data-card-select-item]').nth(2);
            const expectedDefId = await third.getAttribute('data-card-def-id');
            await third.click();
            await page.locator('[data-card-select-confirm]').click();
            await page.waitForTimeout(350);
            const after = await readSavedRun(page);
            if (after.deck.length !== before.deck.length + 1 || !after.deck.some((c) => c.defId === expectedDefId) || !after.campDone) {
              throw new Error(`LoRA confirm did not add chosen card ${expectedDefId} and complete: deck ${before.deck.length}->${after.deck.length}, campDone=${after.campDone}`);
            }
            if ((await page.locator('[data-screen="card-select"]').count()) !== 0) throw new Error('selection page did not close after LoRA confirm');
            const m = await measureScreen(page);
            assertScreenLocked(m, `${vp.name}/camp-after-draft`);
          });
        }
      }

      if (ONLY.has('map')) {
        await runCase(`${vp.name} map scrolls only inside route container`, async () => {
          await seedScenario(page, baseURL, 'map');
          const m = await measureScreen(page);
          if (m.docScrollH > vp.height + 1 || m.bodyScrollH > vp.height + 1) {
            throw new Error(`map document scrolls: doc=${m.docScrollH}, body=${m.bodyScrollH}, vh=${vp.height}`);
          }
          const scroller = page.locator('[data-scroll-region="map"]');
          await scroller.waitFor({ state: 'visible' });
          const before = await scroller.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, st: el.scrollTop }));
          const headerTop = await page.locator('[data-map-header]').first().evaluate((el) => el.getBoundingClientRect().top);
          await scroller.evaluate((el) => { el.scrollTop = Math.min(420, el.scrollHeight - el.clientHeight); });
          await page.waitForTimeout(120);
          const after = await scroller.evaluate((el) => ({ st: el.scrollTop }));
          const headerTopAfter = await page.locator('[data-map-header]').first().evaluate((el) => el.getBoundingClientRect().top);
          if (before.sh <= before.ch + 20) throw new Error(`map route container not scrollable: ${JSON.stringify(before)}`);
          if (after.st <= 0) throw new Error(`map route container scrollTop did not change: ${after.st}`);
          if (Math.abs(headerTopAfter - headerTop) > 1) throw new Error(`map header moved when inner container scrolled: ${headerTop} -> ${headerTopAfter}`);
          const mobileDock = page.locator('[data-map-mobile-dock]');
          if (vp.width < 1024) {
            await mobileDock.waitFor({ state: 'visible' });
            const db = await mobileDock.boundingBox();
            if (!db || db.y + db.height > vp.height + 1) throw new Error(`map mobile dock outside viewport: ${JSON.stringify(db)}`);
          }
          await screenshot(page, vp.name, 'map');
        });
      }

      if (ONLY.has('knowledge')) {
        await runCase(`${vp.name} knowledge scrolls only inside main container`, async () => {
          await seedScenario(page, baseURL, 'knowledge');
          const m = await measureScreen(page);
          if (m.docScrollH > vp.height + 1 || m.bodyScrollH > vp.height + 1) {
            throw new Error(`knowledge document scrolls: doc=${m.docScrollH}, body=${m.bodyScrollH}, vh=${vp.height}`);
          }
          const scroller = page.locator('[data-scroll-region="knowledge"]');
          await scroller.waitFor({ state: 'visible' });
          const header = page.locator('[data-knowledge-header]');
          const topBefore = await header.evaluate((el) => el.getBoundingClientRect().top);
          const dims = await scroller.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
          await scroller.evaluate((el) => { el.scrollTop = 600; });
          await page.waitForTimeout(120);
          const st = await scroller.evaluate((el) => el.scrollTop);
          const topAfter = await header.evaluate((el) => el.getBoundingClientRect().top);
          if (dims.sh <= dims.ch + 20 || st <= 0) throw new Error(`knowledge main not internally scrollable: ${JSON.stringify({ dims, st })}`);
          if (Math.abs(topAfter - topBefore) > 1) throw new Error('knowledge header scrolled away');
          await screenshot(page, vp.name, 'knowledge');
        });
      }

      if (ONLY.has('modals')) {
        await runCase(`${vp.name} settings & map-preview deck stack correctly`, async () => {
          await seedScenario(page, baseURL, 'camp');
          await page.getByRole('button', { name: /路线|Route/ }).first().click();
          await page.waitForSelector('[data-screen="map"]');
          await page.waitForTimeout(120);
          const deckBtn = page.locator('[data-map-preview-deck]:visible, [data-map-open-deck]:visible').first();
          await deckBtn.click();
          await page.waitForSelector('[data-modal="deck"]', { timeout: 5000 });
          const closeBtn = page.locator('[data-modal="deck"] [data-modal-close]').first();
          const r = await closeBtn.boundingBox();
          const onTop = await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('[data-modal="deck"]')), {
            x: r.x + r.width / 2,
            y: r.y + r.height / 2,
          });
          if (!onTop) throw new Error('DeckModal is hidden underneath map preview');
          await closeBtn.click();
          await page.locator('[data-screen="map"] header button').first().click();
          await page.waitForTimeout(100);
          // Open settings from battle/map preview or home settings button.
          await seedScenario(page, baseURL, 'home');
          await page.getByRole('button', { name: /系统设置|^Settings/ }).click();
          await page.waitForSelector('[data-modal="settings"]');
          await page.waitForTimeout(400);
          const sm = await page.locator('[data-modal="settings"]').evaluate((panel) => {
            const r = panel.getBoundingClientRect();
            const backdrop = panel.parentElement;
            return {
              top: r.top,
              bottom: r.bottom,
              height: r.height,
              vh: window.innerHeight,
              backdropScrollH: backdrop?.scrollHeight ?? 0,
            };
          });
          if (sm.top < 0 || sm.bottom > sm.vh + 1 || sm.backdropScrollH > sm.vh + 2) {
            throw new Error(`settings modal overflows viewport: ${JSON.stringify(sm)}`);
          }
          await screenshot(page, vp.name, 'settings');
        });
      }

      if (ONLY.has('battle')) {
        await runCase(`${vp.name} battle transparent hand fan, hero, docks, no page scroll`, async () => {
          const seeded = await seedScenario(page, baseURL, 'battle');
          const m = await measureScreen(page);
          if (m.docScrollH > vp.height + 1 || m.bodyScrollH > vp.height + 1 || m.scrollY !== 0) {
            throw new Error(`battle document scrolls: ${JSON.stringify(m)}`);
          }
          await waitForFanSettled(page);
          const handZone = page.locator('[data-testid="battle-hand-zone"]');
          await handZone.waitFor({ state: 'visible' });
          const hz = await handZone.evaluate((el) => {
            const cs = getComputedStyle(el);
            return { bg: cs.backgroundColor, borderTop: cs.borderTopWidth, left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right };
          });
          const transparent = hz.bg === 'rgba(0, 0, 0, 0)' || hz.bg === 'transparent';
          if (!transparent || hz.borderTop !== '0px') {
            throw new Error(`hand zone still has panel chrome: ${JSON.stringify(hz)}`);
          }
          // Portrait phones (<1024, H >= W) use compact avatar HUD; phone landscape uses uniformly scaled desktop stage.
          if (vp.width < 1024 && vp.height >= vp.width) {
            await page.locator('[data-player-avatar]').first().waitFor({ state: 'visible' });
            if ((await page.locator('[data-player-sprite]').count()) !== 0) throw new Error('compact battle should use avatar HUD, not full-body sprite');
          } else {
            await page.locator('[data-player-sprite]').first().waitFor({ state: 'visible' });
            const playerBox = await page.locator('[data-player-sprite]').first().boundingBox();
            if (!playerBox || playerBox.height < 50) throw new Error('player sprite too small or hidden');
          }
          const cardCount = seeded.run.battle.players[0].hand.length;
          if ((await page.locator('[data-hand-card]').count()) !== cardCount) throw new Error('hand card count mismatch');

          const fanFit = await page.locator('[data-hand-card]').evaluateAll((els) => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            return els.map((el) => {
              const r = el.getBoundingClientRect();
              return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, inX: r.left >= -2 && r.right <= vw + 2, inY: r.bottom <= vh + 2 };
            });
          });
          for (const c of fanFit) {
            if (!c.inX || !c.inY) throw new Error(`hand card overflows viewport: ${JSON.stringify(c)}`);
          }

          // No resting hand card may intercept the center or top strip of dock controls.
          const dockButtons = page.locator('[data-dock-control]');
          const dockCount = await dockButtons.count();
          if (dockCount < 3) throw new Error(`expected dock controls, found ${dockCount}`);
          for (let i = 0; i < dockCount; i++) {
            const ok = await dockButtons.nth(i).evaluate((btn) => {
              const r = btn.getBoundingClientRect();
              for (const yf of [0.3, 0.5, 0.7]) {
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * yf);
                if (!hit || !btn.contains(hit)) return false;
              }
              return true;
            });
            if (!ok) throw new Error(`dock button ${i} is covered by cards or overlay`);
          }
          await screenshot(page, vp.name, 'battle');
          return `hand=${cardCount}, fanScale=${await page.locator('[data-hand-scale]').first().getAttribute('data-hand-scale').catch(() => 'n/a')}`;
        });

        await runCase(`${vp.name} 10-card hand scales down inside fan budget`, async () => {
          const seeded = await seedScenario(page, baseURL, 'battle');
          const big = structuredClone(seeded.run);
          const baseHand = big.battle.players[0].hand;
          big.battle.players[0].hand = Array.from({ length: 10 }, (_, i) => ({
            ...baseHand[i % baseHand.length],
            uid: `ten_${i}_${baseHand[i % baseHand.length].defId}`,
          }));
          await loadBattleRun(page, baseURL, big);
          await waitForFanSettled(page);
          const fan = await page.locator('[data-testid="battle-hand-zone"]').evaluate((el) => {
            const s = parseFloat(el.getAttribute('data-hand-screen-scale') || el.getAttribute('data-hand-scale') || '1');
            const step = parseFloat(el.getAttribute('data-fan-screen-step') || el.getAttribute('data-fan-step') || '0');
            const cards = [...el.querySelectorAll('.card-shell')].map((c) => {
              const r = c.getBoundingClientRect();
              return { left: r.left, right: r.right, bottom: r.bottom, top: r.top };
            });
            return { s, step, cards, vw: window.innerWidth, vh: window.innerHeight };
          });
          if (fan.s >= 0.42 || fan.step < 24) throw new Error(`10-card hand did not shrink/space properly: scale=${fan.s}, step=${fan.step}`);
          for (const c of fan.cards) {
            if (c.left < -3 || c.right > fan.vw + 3 || c.bottom > fan.vh - 2 || c.top < 36) {
              throw new Error(`10-card fan card outside safe budget: ${JSON.stringify(c)}`);
            }
          }
          for (const btn of await page.locator('[data-dock-control]').all()) {
            const ok = await btn.evaluate((el) => {
              const r = el.getBoundingClientRect();
              const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return Boolean(hit && el.contains(hit));
            });
            if (!ok) throw new Error('10-card fan covers a dock button');
          }
          if (await page.locator('[data-testid="battle-hand-zone"]').evaluate((el) => getComputedStyle(el).backgroundColor) !== 'rgba(0, 0, 0, 0)') {
            throw new Error('10-card hand zone has a background panel');
          }
          await screenshot(page, vp.name, 'battle-10-cards');
          return `10 cards scale=${fan.s}`;
        });

        if (['375x667', '390x844'].includes(vp.name)) {
          await runCase(`${vp.name} one-hand touch drag, magnetic, tap-aim & multi-touch`, async () => {
            const seeded = await seedScenario(page, baseURL, 'battle');
            const done = await runBattleGestures(page, baseURL, vp, seeded);
            return done.join(',');
          });
        }

      }

      if (ONLY.has('battle-regress')) await registerBattleRegressionCases(runCase, page, baseURL, vp);

      if (ONLY.has('redesign')) await registerRedesignChecks(runCase, page, baseURL, vp);
      if (ONLY.has('round3')) await registerRound3Checks(runCase, page, baseURL, vp);
      if (ONLY.has('gifts')) await registerGiftAndDeathChecks(runCase, page, baseURL, vp);

      if (ONLY.has('studio') && vp.name === '360x640') {
        await runCase('studio mode does not receive game-lock', async () => {
          await page.goto(`${baseURL}/?studio=1`, { waitUntil: 'domcontentloaded' });
          await page.waitForTimeout(500);
          const locked = await page.evaluate(() => document.documentElement.classList.contains('game-lock'));
          if (locked) throw new Error('html.game-lock applied in Studio mode');
        });
      }

      if (jsErrors.length) {
        failures.push({ name: `${vp.name} uncaught page errors`, msg: jsErrors.join('\n') });
        console.error(`FAIL ${vp.name} uncaught page errors: ${jsErrors.join(' | ')}`);
      }
      await context.close();
    }

    // Desktop smoke check: no layout regression on primary screens.
    if (ONLY.has('desktop')) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      await context.route('https://fonts.googleapis.com/**', (route) => route.abort());
      await context.addInitScript((locale) => {
        try { localStorage.setItem('opencard_locale_v1', locale); } catch {}
      }, LOCALE);
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      await runCase('desktop 1440x900 shell lock, battle docks, modal & badge non-cast', async () => {
        for (const sc of ['home', 'select', 'reward', 'battle', 'map', 'knowledge']) {
          if (sc === 'select') {
            await seedScenario(page, baseURL, 'home');
            await page.getByRole('button', { name: /进入盲测|Enter Eval/ }).click();
            await page.waitForSelector('[data-screen="select"]');
            await page.waitForTimeout(350);
          } else {
            await seedScenario(page, baseURL, sc);
            await page.waitForTimeout(200);
          }
          const m = await measureScreen(page);
          if (m.docScrollH > 901 || m.bodyScrollH > 901) {
            throw new Error(`desktop ${sc} document scrolls: doc=${m.docScrollH}, body=${m.bodyScrollH}`);
          }
          if (!m.rootFound || m.rootRect.height > 901 || m.rootRect.top < -1) {
            throw new Error(`desktop ${sc} root outside viewport: ${JSON.stringify(m.rootRect)}`);
          }
          if (sc === 'battle') {
            await waitForFanSettled(page);
            const bg = await page.locator('[data-testid="battle-hand-zone"]').evaluate((el) => getComputedStyle(el).backgroundColor);
            if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') throw new Error(`desktop hand background ${bg}`);
            for (const btn of await page.locator('[data-dock-control]').all()) {
              const ok = await btn.evaluate((el) => {
                const r = el.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return Boolean(hit && el.contains(hit));
              });
              if (!ok) throw new Error('desktop dock button covered');
            }
            // Desktop click-to-aim then clicking enemy intent badge should NOT cast the card.
            const targetedShell = page.locator(`[data-card-target="enemy"] .card-shell`).first();
            await targetedShell.click();
            await page.waitForTimeout(100);
            const handBefore = (await readSavedRun(page)).battle.players[0].hand.length;
            await page.locator('[data-enemy-uid] .cursor-help').first().click();
            await page.waitForTimeout(150);
            const handAfter = (await readSavedRun(page)).battle.players[0].hand.length;
            if (handAfter !== handBefore) throw new Error(`desktop clicking intent badge cast aimed card (${handBefore}->${handAfter})`);
            await page.keyboard.press('Escape');
          }
          await screenshot(page, 'desktop-1440x900', sc);
        }
        return 'all 6 screens verified with assertions';
      });
      await context.close();

      const hyContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });
      await hyContext.route('https://fonts.googleapis.com/**', (route) => route.abort());
      const hyPage = await hyContext.newPage();
      hyPage.setDefaultTimeout(10000);
      await runCase('hybrid fine-pointer + touch device intent tap opens tooltip without casting', async () => {
        const seeded = await seedScenario(hyPage, baseURL, 'battle');
        const r = structuredClone(seeded.run);
        r.battle.players[0].energy = 12;
        r.battle.players[0].maxEnergy = 12;
        r.battle.players[0].hand = [seeded.meta.targetedDefId, seeded.meta.targetedDefId].map((defId, i) => ({ uid: `hy_${i}_${defId}`, defId, upgraded: false }));
        await loadBattleRun(hyPage, baseURL, r);
        await waitForFanSettled(hyPage);
        const isFine = await hyPage.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
        if (!isFine) throw new Error('expected hybrid context to report fine pointer');
        const c = await hyPage.locator('[data-hand-card]').first().boundingBox();
        await cdpTap(hyPage, c.x + c.width / 2, c.y + 28, 71);
        await hyPage.waitForTimeout(120);
        if ((await hyPage.getAttribute('[data-screen="battle"]', 'data-gesture')) !== 'aiming') throw new Error('setup: hybrid touch tap did not aim');
        const before = await readSavedRun(hyPage);
        const bp = await hyPage.evaluate(() => {
          const b = document.querySelector('[data-enemy-uid] .cursor-help').getBoundingClientRect();
          return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
        });
        await cdpTap(hyPage, bp.x, bp.y, 72);
        await hyPage.waitForTimeout(800);
        const tipCount = await hyPage.evaluate(() =>
          [...document.querySelectorAll('body *')].filter((el) => {
            const cs = getComputedStyle(el);
            return cs.position === 'fixed' && cs.zIndex === '150' && el.getBoundingClientRect().width > 40;
          }).length
        );
        const after = await readSavedRun(hyPage);
        if (tipCount < 1 || after.battle.players[0].hand.length !== before.battle.players[0].hand.length) {
          throw new Error(`hybrid touch intent tap failed: tooltips=${tipCount}, hand=${before.battle.players[0].hand.length}->${after.battle.players[0].hand.length}`);
        }
        return `finePointer=true, tooltips after 800ms=${tipCount}, no cast`;
      });
      await hyContext.close();

      // Desktop drag & gift/shop/camp/map verification with real mouse input
      const gCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      await gCtx.route('https://fonts.googleapis.com/**', (route) => route.abort());
      await gCtx.addInitScript((locale) => {
        try { localStorage.setItem('opencard_locale_v1', locale); } catch {}
      }, LOCALE);
      const gPage = await gCtx.newPage();
      gPage.setDefaultTimeout(10000);

      await runCase('desktop mouse drag moves real card (no ghost) and springs back on invalid release', async () => {
        const seeded = await seedScenario(gPage, baseURL, 'battle');
        const r = structuredClone(seeded.run);
        r.battle.players[0].energy = 12;
        r.battle.players[0].maxEnergy = 12;
        r.battle.players[0].hand = [0, 1, 2].map((i) => ({ uid: `dm_${i}`, defId: seeded.meta.selfDefId, upgraded: false }));
        await loadBattleRun(gPage, baseURL, r);
        await waitForFanSettled(gPage);
        await gPage.mouse.move(10, 200);
        await gPage.waitForTimeout(250);

        const uid = 'dm_1';
        const rest = await gPage.evaluate((u) => {
          const el = document.querySelector(`[data-hand-card="${u}"]`);
          window.__deskNode = el;
          const b = el.getBoundingClientRect();
          return { l: b.left, t: b.top, w: b.width, h: b.height };
        }, uid);
        const handTop = await gPage.locator('[data-testid="battle-hand-zone"]').evaluate((el) => el.getBoundingClientRect().top);
        const startX = rest.l + rest.w / 2;
        const startY = rest.t + rest.h * 0.5;
        await gPage.mouse.move(startX, startY);
        await gPage.waitForTimeout(80);
        await gPage.mouse.down();
        for (let i = 1; i <= 10; i++) {
          await gPage.mouse.move(startX, startY - (i * 160) / 10);
          await gPage.waitForTimeout(20);
        }
        await gPage.waitForTimeout(60);
        const drag = await gPage.evaluate((u) => {
          const el = document.querySelector(`[data-hand-card="${u}"]`);
          const b = el.getBoundingClientRect();
          return {
            sameNode: el === window.__deskNode,
            cx: b.left + b.width / 2,
            t: b.top,
            opacity: parseFloat(getComputedStyle(el).opacity),
            overlays: document.querySelectorAll('[data-drag-ghost], [data-card-inspect], [data-held-card-preview]').length,
            cards: document.querySelectorAll('[data-hand-card]').length,
          };
        }, uid);
        await gPage.screenshot({ path: path.join(SHOT_DIR, 'desktop-1440x900-real-drag-mid.png') });

        // Move back down into hand band (inCastZone = false, away from card's rest rect so not hovered) and release
        const handBox = await gPage.locator('[data-testid="battle-hand-zone"]').boundingBox();
        await gPage.mouse.move(handBox.x + 24, handTop + 60, { steps: 8 });
        await gPage.mouse.up();
        await gPage.waitForTimeout(320);
        const after = await gPage.evaluate((u) => {
          const el = document.querySelector(`[data-hand-card="${u}"]`);
          const b = el.getBoundingClientRect();
          return {
            l: b.left, t: b.top, w: b.width,
            opacity: parseFloat(getComputedStyle(el).opacity),
            gesture: document.querySelector('[data-screen="battle"]').getAttribute('data-gesture'),
          };
        }, uid);
        const saved = await readSavedRun(gPage);
        if (!drag.sameNode || drag.overlays !== 0 || drag.cards !== 3 || drag.opacity < 0.98 || drag.t >= rest.t - 40) {
          throw new Error(`Desktop drag left ghost or failed to move real card: rest=${JSON.stringify(rest)}, drag=${JSON.stringify(drag)}`);
        }
        if (Math.abs(drag.cx - startX) > 40) {
          throw new Error(`Desktop non-target card did not follow pointer horizontally: cardCx=${drag.cx}, pointerX=${startX}`);
        }
        const posErr = Math.max(Math.abs(after.l - rest.l), Math.abs(after.t - rest.t), Math.abs(after.w - rest.w));
        if (posErr > 2 || after.opacity < 0.98 || after.gesture !== 'idle' || saved.battle.players[0].hand.length !== 3) {
          throw new Error(`Desktop release did not spring back to initial fan position: posErr=${posErr}, rest=${JSON.stringify(rest)}, after=${JSON.stringify(after)}`);
        }
      });

      await runCase('desktop targeted drag onto enemy still plays card', async () => {
        const seeded = await seedScenario(gPage, baseURL, 'battle');
        const r = structuredClone(seeded.run);
        r.battle.players[0].energy = 12;
        r.battle.players[0].maxEnergy = 12;
        r.battle.players[0].hand = [0, 1].map((i) => ({ uid: `dt_${i}`, defId: seeded.meta.targetedDefId, upgraded: false }));
        await loadBattleRun(gPage, baseURL, r);
        await waitForFanSettled(gPage);
        await gPage.mouse.move(10, 200);
        await gPage.waitForTimeout(200);
        const uid = 'dt_0';
        const box = await gPage.locator(`[data-hand-card="${uid}"]`).boundingBox();
        const eb = await gPage.locator('[data-enemy-uid]').first().locator('img').first().boundingBox();
        const sx = box.x + box.width / 2;
        const sy = box.y + box.height * 0.55;
        await gPage.mouse.move(sx, sy);
        await gPage.mouse.down();
        await gPage.mouse.move(eb.x + eb.width / 2, eb.y + eb.height * 0.45, { steps: 12 });
        await gPage.waitForTimeout(80);
        await gPage.mouse.up();
        await gPage.waitForTimeout(350);
        const saved = await readSavedRun(gPage);
        if (saved.battle.players[0].hand.length !== 1) {
          throw new Error(`Desktop targeted drag did not play card: hand=${saved.battle.players[0].hand.length}`);
        }
      });

      await runCase('desktop shop gift shelf, camp 4 options and map render on one screen', async () => {
        for (const sc of ['shop', 'camp', 'map']) {
          await seedScenario(gPage, baseURL, sc);
          await gPage.waitForTimeout(300);
          const m = await measureScreen(gPage);
          if (m.docScrollH > 901 || m.bodyScrollH > 901) {
            throw new Error(`desktop ${sc} document scrolls: doc=${m.docScrollH}, body=${m.bodyScrollH}`);
          }
          if (m.outsideButtons.length > 0) {
            throw new Error(`desktop ${sc} buttons outside viewport: ${JSON.stringify(m.outsideButtons.slice(0, 3))}`);
          }
          if (sc === 'shop') {
            const shelf = gPage.locator('[data-gift-shelf]').first();
            await shelf.screenshot({ path: path.join(SHOT_DIR, 'desktop-gift-shelf-closeup.png') });
            await gPage.locator('[data-shop-buy-gift]:not([disabled])').first().click();
            await gPage.waitForTimeout(250);
            const after = await readSavedRun(gPage);
            if (after.deck.length !== 11) throw new Error(`desktop gift buy failed: deck=${after.deck.length}`);
          }
          if (sc === 'camp') {
            if ((await gPage.locator('[data-camp-option]').count()) !== 4) throw new Error('desktop camp options != 4');
          }
          await screenshot(gPage, 'desktop-1440x900', `${sc}-gifts`);
        }
      });
      await gCtx.close();
    }
  } finally {
    await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
    await Promise.race([stop(), new Promise((r) => setTimeout(r, 5000))]);
  }

  console.log(`\nMobile QA summary: ${passes.length} passed, ${failures.length} failed in ${((Date.now() - totalStart) / 1000).toFixed(1)}s`);
  console.log(`Screenshots: ${SHOT_DIR}`);
  process.exit(failures.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

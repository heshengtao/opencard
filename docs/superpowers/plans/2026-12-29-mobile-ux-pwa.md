# Mobile Landscape Fix, Global Settings/Fullscreen & PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the cute DeepSeek quote, Home GitHub issue/PR button, touch-scrollable auto-centered landscape map, uniformly scaled desktop-composition landscape battle with exact drag/arrow coordinates, settings entry on every screen with fullscreen/PWA install controls, and a full installable PWA.

**Architecture:** Pure geometry/platform helpers in `src/ui/*` are unit-tested with Vitest in node env. Battle renders its desktop tree inside one uniformly scaled stage wrapper (`[data-battle-stage]`) while FX/modals stay outside in viewport coordinates. One `SettingsModalProvider` near the app root owns the single modal instance and exposes `useSettingsModal()` to all screens.

**Tech Stack:** React 19, TypeScript 5.8 (strict + noUnusedLocals/Parameters), Tailwind v4, lucide-react (`Github`, `Settings`, etc.), Vitest (node env, `src/**/*.test.ts`), `playwright-core` + system Chrome.

## Global Constraints

- Do NOT run `git commit` or `git add`: the working tree contains unrelated uncommitted user changes. Make targeted edits only; never revert unrelated modifications.
- Keep exact modal selectors `data-modal="settings"`, `data-modal-backdrop="settings"`.
- Do NOT add a second button on Home matching accessible name `/系统设置|^Settings/` (Home's `04 系统设置` nav card is Home's settings button).
- Service worker must never intercept or cache `/api/*`, non-GET requests, or cross-origin requests. Register SW only when `import.meta.env.PROD`.
- GitHub URL is `https://github.com/heshengtao/opencard`, label `去GitHub提issue和PR` (zh).
- Quote zh is exactly `今天服务器一点也不繁忙——因为所有算力都被我偷偷拿来想你啦～！`.

---

### Task 1: Pure helpers (stage scale, enemy layout, map scroll, fullscreen, PWA) — TDD

**Files:**
- Modify: `src/ui/mobileLayout.ts`
- Create: `src/ui/fullscreen.ts`, `src/ui/pwa.ts`
- Test: `src/ui/__tests__/battleStage.test.ts`, `src/ui/__tests__/platformFeatures.test.ts`

**Interfaces:**
- Produces:
  - `computeBattleStageMetrics(viewportW: number, viewportH: number, isCompact: boolean, refWidth?: number, refHeight?: number): { scale: number; width: number; height: number; isScaled: boolean }`
  - `computeBattleEnemyLayout(input: { stageWidth: number; stageHeight: number; topReservePx: number; handFanTopPx: number; enemyCount: number; hasBoss?: boolean; minSpriteH?: number }): { topPx: number; bottomPx: number; widthPx: number; rightPx: number; colCount: number; rowCount: number; slotWidthPx: number; rowGapPx: number; spriteMaxH: number }`
  - `computeMapScrollTarget(input: { nodeContentCenterY: number; clientHeight: number; scrollHeight: number; ratio?: number }): number`
  - `fullscreen.ts`: `isStandaloneDisplay(win: unknown, nav: unknown): boolean`, `getFullscreenElement(doc: unknown): Element | null`, `supportsFullscreenApi(doc: unknown, el?: unknown): boolean`, `toggleFullscreen(doc: Document): Promise<boolean>` (returns new fullscreen state boolean; throws on failure)
  - `pwa.ts`: `detectClientPlatform(userAgent: string, maxTouchPoints?: number): 'ios' | 'android' | 'desktop'`, `initPwaInstallCapture(target?: Window): void`, `getDeferredInstallPrompt(): BeforeInstallPromptLike | null`, `subscribeInstallPrompt(cb: (p: BeforeInstallPromptLike | null) => void): () => void`, `promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'>`, `usePwaInstallPrompt(): BeforeInstallPromptLike | null`, `registerServiceWorker(): void`

- [ ] **Step 1: Write failing tests** in `src/ui/__tests__/battleStage.test.ts` and `src/ui/__tests__/platformFeatures.test.ts` covering:
  - `computeBattleStageMetrics(1440, 900, false).scale === 1`, `(1280, 720, false).scale === 1`, `(844, 390, false)` has `scale = 390/720`, `width * scale ≈ 844`, `height === 720`; `(915, 327, false)` scale `327/720`; `(390, 844, true)` scale 1.
  - `computeBattleEnemyLayout` at stage 1558×720 with topReserve 64 and handFanTopPx 495 returns `topPx >= 64`, `bottomPx <= 495 - 4` (bottom measured as Y coordinate from top OR as bottom offset — standardize return: `bottomOffsetPx` = distance from stage bottom so it can be passed straight into CSS `bottom`! Use `{ topPx, bottomOffsetPx, rightPx, widthPx, colCount, rowCount, slotWidthPx, rowGapPx, spriteMaxH }` consistently), `spriteMaxH >= 60`, and `spriteMaxH + hudBudget * rowCount + rowGapPx * (rowCount - 1) <= bandHeight` (check with exported or documented `HUD_BUDGET = 118` -> use inline assertion with `118`).
  - `computeMapScrollTarget` clamps `[0, scrollHeight - clientHeight]` and centers node at `ratio` (`0.56` default).
  - `isStandaloneDisplay` with mock matchMedia / `navigator.standalone`, `getFullscreenElement` for `fullscreenElement` / `webkitFullscreenElement`, `supportsFullscreenApi` false on iPhone-like doc.
  - `detectClientPlatform`: iPhone UA → `ios`, iPad UA with 5 touch points → `ios`, Android UA → `android`, Mac UA 0 touch → `desktop`.
- [ ] **Step 2: Run `npx vitest run src/ui/__tests__/battleStage.test.ts src/ui/__tests__/platformFeatures.test.ts` → verify RED.**
- [ ] **Step 3: Implement helpers** in `src/ui/mobileLayout.ts`, `src/ui/fullscreen.ts`, `src/ui/pwa.ts` (note: `usePwaInstallPrompt` uses `react` `useSyncExternalStore` or `useEffect`+`useState`, import only what is used so `noUnusedLocals` passes).
- [ ] **Step 4: Re-run vitest → verify GREEN.**

### Task 2: Quote & Home GitHub button — TDD

**Files:**
- Modify: `src/engine/data/characters.ts:43`, `src/i18n/contentEn.ts:2842`, `src/i18n/ui.ts` (UIMessages.home + zh + en), `src/components/HomeScreen.tsx` (compact top-right badge ~433, desktop top-right badge ~546)
- Test: `src/components/__tests__/homeBranding.test.ts`

- [ ] **Step 1: Write failing SSR test** using `renderToStaticMarkup(createElement(I18nProvider, null, createElement(HomeScreen, { hasSave: false, onStartNew(){}, onOpenSettings(){}, onOpenKnowledge(){} })))` asserting `href="https://github.com/heshengtao/opencard"`, `target="_blank"`, `rel="noopener noreferrer"`, `去GitHub提issue和PR`, `<svg`, and new quote string present while old quote absent. Also `getCharacterDef('deepseek').quote` equals new quote.
- [ ] **Step 2: Run vitest → verify RED.**
- [ ] **Step 3: Implement**: update quote zh/en, add `ui.home.githubCta` (`去GitHub提issue和PR` / `Issues & PRs on GitHub`) to `UIMessages.home` interface and both packs, export a shared `HomeGithubLink` (or inline JSX) rendered in both Home top-right spots (replace `EVAL ∞ // LOCAL` badge, keep decorative dot matrix on desktop). Ensure link has `data-home-github-link="true"`, `pointer-events-auto`, `touch-safe-button`, and `onClick={(e) => e.stopPropagation()}`.
- [ ] **Step 4: Re-run vitest → verify GREEN.**

### Task 3: Global settings modal context + SettingsButton + fullscreen/PWA block in SettingsModal

**Files:**
- Create: `src/components/SettingsContext.tsx`, `src/components/SettingsButton.tsx`
- Modify: `src/components/SettingsModal.tsx` (bounded height + scrollable middle + fullscreen/PWA section), `src/App.tsx` (wrap tree in `SettingsModalProvider`; GameApp syncs run context via `useSyncSettingsRun(...)`; remove local `showHomeSettings`/`showMapSettings` modal instances and wire `onOpenSettings` to `openSettings()`), `src/components/BattleScreen.tsx` (use context for `showSettings`, remove bottom `<SettingsModal>`), `src/components/MapScreen.tsx` (default `onOpenSettings` to context `openSettings`), `src/components/RunTopBar.tsx`, `src/components/ModeSelectScreen.tsx`, `src/components/CoopLobbyScreen.tsx`, `src/components/LeaderboardScreen.tsx`, `src/components/KnowledgeBaseScreen.tsx`, `src/components/CharacterSelectScreen.tsx`, `src/components/RewardModal.tsx`, `src/components/RunEndScreen.tsx`, `src/components/CoopSessionView.tsx` (connecting screen only).
- Modify: `src/i18n/ui.ts` (`settings` keys: `displaySectionTitle`, `displaySectionHint`, `fullscreenOn`, `fullscreenOff`, `fullscreenStandalone`, `fullscreenHint`, `fullscreenUnsupportedHint`, `pwaInstallTitle`, `pwaInstallBtn`, `pwaInstalledLabel`, `pwaIosGuide`, `pwaGenericGuide`, `pwaInstallSuccess`, `pwaInstallDismissed`, `pwaInstallError` — both zh and en).

- [ ] **Step 1: Implement `SettingsContext.tsx`** with `SettingsModalProvider` and `useSettingsModal()` + `useSyncSettingsRun(info)` hook. `MapScreen` props `onOpenSettings?: () => void` — internally compute `const handleOpenSettings = onOpenSettings ?? openSettings;` and render gear buttons unconditionally on `!previewMode || true` (keep `onOpenSettings &&` replaced with `handleOpenSettings &&` — since context always supplies it, gear renders in map preview too; when `MapScreen` is inside Studio it opens global settings cleanly).
- [ ] **Step 2: Update `SettingsModal.tsx`**:
  - Panel `[data-modal="settings"]` style `maxHeight: 'calc(100dvh - 28px)'` and inner layout `flex max-h-[inherit] flex-col`.
  - Fixed header (close X), scrollable body (`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5`) containing `languageBlock`, `displayAndPwaBlock`, `snapshotBlock`, fixed footer `shrink-0 pt-2.5` containing `actionRows`. Verify `[data-modal="settings"]` panel parent's `scrollHeight` stays `<= viewportH` on landscape by running browser check later.
  - `displayAndPwaBlock`: fullscreen toggle button (`data-fullscreen-toggle`), status label, hint line (`data-fullscreen-hint` when shown), and PWA section (`data-pwa-install-section`) with install button (`data-pwa-install-btn`) when prompt available or guide text. Listen to `fullscreenchange` + `webkitfullscreenchange` + `resize` to refresh fullscreen state; use `usePwaInstallPrompt()`.
- [ ] **Step 3: Wire `SettingsButton` into all non-battle/map headers & corners** as specified in design. In `BattleScreen` replace `useState(false)` for `showSettings` with `useSettingsModal()` (`showSettings = isOpen`, `setShowSettings = (next: boolean) => next ? openSettings() : closeSettings()`) and delete local `<SettingsModal>` block & unused import. In `App.tsx` remove `showMapSettings`/`showHomeSettings` state & modals, pass `onOpenSettings={() => openSettings()}` to Home & Map, and mount `<SettingsModalProvider>` around `<GameShell>` / whole `GameApp` return — cleanest: wrap in `App()` around `<StudioApp>` and `<GameApp>` so Studio also has modal access. Inside `GameApp`, call `useSyncSettingsRun(...)` with run and callbacks when `phase === 'run'` and run is active (not victory/defeat, not devSandbox).
- [ ] **Step 4: Run `npx tsc -b` to verify types.**

### Task 4: MapScreen landscape scroll + touch + current-node centering

**Files:**
- Modify: `src/components/MapScreen.tsx`

- [ ] **Step 1:** In `MapScreen`, derive `const { width, height } = useViewportSize();` and `const isCompact = width < 1024;` (local variable shadowing previous hook field — keep `height` for `isTightHeight`, `legendScale`, `isShortDesktop`). Update `isShortDesktop` to `!isCompact && (width < 1024 || height < 640)` (width `<1024` is already false there).
- [ ] **Step 2:** Scroll container `className` use `game-scroll overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y` + `(isCompact ? 'px-2 py-3' : 'px-8 py-6')` and keep `'relative z-10 min-h-0 flex-1'` (`game-scroll` sets overflow-y auto; inline `overflowY: 'auto'` can be added to guarantee computed style).
- [ ] **Step 3:** Replace auto-scroll `useEffect` to find `focusNode` = `run.map.find(n => n.id === run.currentNodeId)` ?? origin floor-0 node (when `run.currentNodeId === null` or not found) ?? first selectable floor node; compute `nodeContentCenterY = topoOffsetTop + (focusNode.y / 100) * activeCanvasH` using `topologyRef.current?.offsetTop ?? 0`; call `el.scrollTo({ top: computeMapScrollTarget({ nodeContentCenterY, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight }), behavior: 'auto' })`; set `el.dataset.mapFocusNode = focusNode.id`. Dependencies: `[run.currentNodeId, run.floor, run.map, activeCanvasH, hasOriginFloor, isCompact, width, height, selectable, totalFloors]` and use a `requestAnimationFrame` re-check on mount/resize so post-layout height is used (cancel RAF on cleanup).

### Task 5: BattleScreen uniform desktop stage scaling

**Files:**
- Modify: `src/components/BattleScreen.tsx`

- [ ] **Step 1:** Compute `stage = computeBattleStageMetrics(viewportW, viewportH, isCompact)`. `layoutW = stage.width`, `layoutH = stage.height`, `s = stage.scale`. Set `isShortDesktop = !isCompact && (layoutW < 1200 || layoutH < 680)`, remove `desktopUiScale` and `dockScale` (<1 branches) so desktop inside stage uses canonical desktop sizes (`dockScale = 1` for shared expressions or inline directly).
- [ ] **Step 2:** Hand fan geometry uses `layoutW`, `layoutH` (`leftReserve`/`rightReserve` canonical desktop based on `layoutW`, `handBoxCssHeight` for desktop `Math.round(Math.max(200, Math.min(300, layoutH * 0.32)))` — verify at `layoutH=720` gives 230 and leaves enemy band ample room). `fanVisualTopRef.current = fanLayout.visualTopFromBottom * s`.
- [ ] **Step 3:** Wrap stage children (lines ~1437–2872 excluding `CoopCardQueue` which moves outside) in `<div data-battle-stage="true" style={{ position: 'absolute', left: 0, top: 0, width: `${layoutW}px`, height: `${layoutH}px`, transformOrigin: '0 0', transform: s !== 1 ? `scale(${s})` : undefined, zIndex: 1 }}>` — note background `<img>` full-bleed should stay OUTSIDE stage as direct child of `.battle-root` so it always covers 100% of real viewport even if rounding differs; gradient overlay too. Move `CoopCardQueue` below closing stage tag.
- [ ] **Step 4:** Inside stage:
  - Topbar `isShortDesktop` already stage-based; hero stage `style` explicit px: `bottom: Math.round(layoutH * 0.055)`, `left: '2.5%'`, `width: Math.min(390, Math.round(layoutW * 0.32))`, inner sprite box `height: Math.min(455, Math.round(layoutH * 0.53))`; remove `desktopUiScale` scale transforms on hero HUD.
  - Enemy container uses `computeBattleEnemyLayout` (`handFanTopPx = layoutH - desktopHandBottomPx - fanLayout.visualTopFromBottom` where `desktopHandBottomPx = 20` in stage coords) returning `topPx`, `bottomOffsetPx`, `rightPx`, `widthPx`, `slotWidthPx`, `spriteMaxH`; render clean desktop items (`style={{ width: slotWidthPx }}`) with `EnemyIntentBadge compact={false}` (desktop native) and HP block with NO scale transform, sprite `maxHeight: ${spriteMaxH}px`.
  - Docks (`!isCompact`) positioned `bottom: 20`, `left: 24` / `right: 24` with `dockScale = 1` (remove `ScaledBox` scale branches or set scale 1); desktop player HUD `bottom: 110, right: 24` no transform; `leftReserve`/`rightReserve` consistent with hand zone.
  - Hand fan `style` desktop branch: `left: leftReserve, right: rightReserve, bottom: desktopHandBottomPx (20), height: handBoxCssHeight`; `data-hand-screen-scale={fanLayout.scale * s}` added alongside existing `data-hand-scale`.
  - Card motion: `mScreen = desktopCardMotion(...)` (screen px); in card CSS `translate3d(${(mScreen.dx / s).toFixed(2)}px, ${(mScreen.ty / s).toFixed(2)}px, 0)`; `arrowGeo` computes `anchorX`, `anchorBottomY`, `visualH` multiplied by `s` and uses `mScreen` (`ty: mScreen.ty`) directly. `isAiming` arrow `topY` uses `(activeHandPos.bottom + AIM_LIFT) * s` and `visualH = fanLayout.cardHeight * AIM_SCALE * s`.
  - `isTouchPressZoom`: compute in screen space (`screenRestCenterX`, `screenRestBottomY`, `visWScreen`, `visHScreen`, `targetScreenScale`) and divide final `inspectDxScreen`/`inspectTyScreen` by `s` for stage CSS `translate3d` (for `isCompact` `s === 1` so compact formula unchanged). Verify sign/direction empirically in Playwright.

### Task 6: Full PWA assets, manifest, service worker, meta, headers

**Files:**
- Create: `public/manifest.webmanifest`, `public/sw.js`, `public/icons/*.png` (generated via Pillow script in `/tmp`, not committed to src), `scripts/generate-pwa-icons.py` (optional keep in repo for reproducibility)
- Modify: `index.html`, `src/main.tsx` (call `initPwaInstallCapture()` and `registerServiceWorker()`), `public/_headers`

- [ ] **Step 1:** Write manifest and icons (192/512 any, 192/512 maskable, 180 apple-touch-icon).
- [ ] **Step 2:** Write `public/sw.js` with cache version `opencard-shell-v1` and `opencard-assets-v1`, network-first navigations with offline fallback to cached `/index.html`, SWR for same-origin `/assets/`, `/assets-m/`, `/icons/`, `/manifest.webmanifest` with LRU trim (max 300 entries), bypass `/api/` and non-GET and cross-origin. `public/_headers` add `Cache-Control: no-cache` for `/sw.js` and `/manifest.webmanifest`.
- [ ] **Step 3:** Update `index.html` meta/links and `src/main.tsx` registration; run `npm run build` and verify `dist/manifest.webmanifest`, `dist/sw.js`, `dist/icons/*` exist.

### Task 7: Verification & E2E contract updates

**Files:**
- Create: `scripts/verify-mobile-ux-pwa.mjs` (also add npm script `"test:ux-pwa": "node scripts/verify-mobile-ux-pwa.mjs"` to `package.json`)
- Modify: `scripts/verify-mobile.mjs` (update landscape-only assertions that encoded e0a9eed compact-landscape avatar HUD to the user-approved uniformly-scaled desktop-composition contract; leave portrait assertions untouched)

- [ ] **Step 1:** Run `npm test` and `npm run build` → all pass.
- [ ] **Step 2:** Run `scripts/verify-mobile-ux-pwa.mjs` → verify every check passes on real Chrome, inspect saved screenshots at `test-results/ux-pwa/` visually with `read_image`.
- [ ] **Step 3:** Run `node scripts/verify-mobile.mjs --viewports=390x844,landscape-844x390` and compare against baseline (`/tmp/baseline-verify-mobile.log`): `landscape-844x390 map scrolls only inside route container` and `landscape-844x390 battle ...` now PASS, no new failures beyond pre-existing unrelated baseline failures (or fewer failures if fixed ones like death-slot stability pass). Update README mobile/PWA notes briefly if helpful.

# Mobile Game Shell and Moon-Night-Inspired Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make OpenCard mobile play a locked, single-screen, one-hand-friendly game experience with a transparent shared hand fan, reliable drag-to-target casting, and 《月圆之夜》-inspired layouts.

**Architecture:** Wrap the main game (never Studio) in a fixed `GameShell` that locks document scrolling. Use one unified `BattleScreen` stage DOM for desktop and compact layouts, powered by pure fan/gesture geometry functions and one stable Pointer Events controller. Give non-battle screens explicit compact mobile compositions (plus bounded `FitStage` safety scaling on extreme aspect ratios), while Map, Knowledge, and list-modal interiors scroll only inside bounded containers.

**Tech Stack:** React 19, TypeScript strict mode, Tailwind CSS v4 + project CSS, Vitest (node env), Playwright Core with system Chrome for real touch/scroll viewport tests.

## Global Constraints

- Work in the current dirty workspace; preserve all user uncommitted changes and WebP conversions. Do not run `git checkout`, `git reset`, or commit anything.
- Keep `?studio=1` window scrolling unchanged.
- Desktop `>=1024px` visual composition remains intact except fixing broken viewport height/overlay containment and GameShell internal scrolling.
- Only Map topology, Knowledge `<main>`, and collection/choice-list modal interiors scroll vertically. Home, Select, Battle, Reward, Checkpoint, Event, Shop, Camp, Treasure, Run End, and Settings never scroll at page or screen-root level.
- Targeted cards can never call `onPlayCard` without a verified living `targetEnemyUid`.
- Preserve i18n (`useI18n`), existing run callbacks, and all engine rules.
- TDD: write unit/E2E tests, run and observe failure, implement minimal production change, re-run green. Do not assert on source text; assert pure function outputs and browser behavior.

---

## File map

- Modify `index.html`: `viewport-fit=cover`.
- Modify `.gitignore`: ignore `test-results/`.
- Modify `package.json`: add `playwright-core` devDependency and `test:mobile` script.
- Create `src/ui/mobileLayout.ts`: pure layout, fan, fit-scale, and release-decision helpers.
- Create `src/ui/pointerEnv.ts`: fine-pointer detection and touch-safe hover guard.
- Create `src/ui/__tests__/mobileLayout.test.ts`: unit tests for pure helpers.
- Create `src/components/GameShell.tsx`: scoped `game-lock` and fixed flex shell.
- Create `src/components/FitStage.tsx`: measured non-scrolling bounded scale-to-fit container for compact mobile layouts.
- Create `src/hooks/useViewportSize.ts` (or keep in `src/ui/useViewportSize.ts`): shared resize/orientation viewport hook.
- Modify `src/App.tsx`: wrap main game in `GameShell`, `.game-screen` wrapper.
- Modify `src/index.css`: root chain, `game-lock`/`game-shell`/`game-screen`/`game-scroll`, safe-area helpers, animation `backwards` fill, battle touch classes and responsive stage CSS, compact CardView styles, reduced-motion coverage.
- Modify `src/components/CardView.tsx`: `compact`, `nativeTitle` props; fine-pointer tooltip guard; keyboard semantics on compact clickable cards.
- Modify `src/components/GameArtUI.tsx`: touch-safe hover guards and touch tap toggle + outside dismiss + propagation stop for badges.
- Modify `src/components/BattleScreen.tsx`: one unified stage DOM, shared fan/hand/VFX/FX overlays, single pointer controller with capture/pointerId/magnetic targeting/aiming fallback, responsive portrait and landscape layout, bounded modals.
- Modify `src/components/HomeScreen.tsx`, `CharacterSelectScreen.tsx`, `RewardModal.tsx`, `CheckpointScreen.tsx`, `EventScreen.tsx`, `ShopScreen.tsx`, `CampScreen.tsx`, `TreasureScreen.tsx`, `RunEndScreen.tsx`: desktop JSX preserved under responsive wrapper classes or explicit `isCompact` composition where structural change is needed; all compact screens fit one screen with no scrolling.
- Modify `src/components/MapScreen.tsx`, `KnowledgeBaseScreen.tsx`, `RunTopBar.tsx`: container-only scrolling, fixed mobile headers/docks, map auto-scroll fix, preview z-index fix.
- Modify `src/components/DeckModal.tsx`, `RelicsModal.tsx`, `SettingsModal.tsx`: body portals, fixed bounded non-scrolling backdrops, fixed headers, internal list-only scroll (Settings fits via `FitStage`).
- Modify `src/studio/StudioSandboxPanel.tsx`: bounded sandbox host (`min-h-0`, `overflow-hidden`) so battle `h-full` works cleanly.
- Create `scripts/verify-mobile.mjs`: self-contained real-Chromium E2E suite and screenshot capture.

---

### Task 1: Pure mobile layout and release helpers (TDD)

**Files:**
- Create: `src/ui/mobileLayout.ts`
- Test: `src/ui/__tests__/mobileLayout.test.ts`

**Interfaces:**
- `type LayoutMode = 'desktop' | 'compact-portrait' | 'compact-landscape'`
- `computeHandFanLayout(input: { count: number; availableWidth: number; availableHeight: number; mode: LayoutMode }): { scale: number; cardWidth: number; cardHeight: number; stepX: number; boxHeight: number; cards: Array<{ x: number; y: number; rotation: number; zIndex: number }> }` where `x` is card center relative to fan center and `y` is top-edge relative to fan box top (or bottom offset—implementation and tests use one documented convention: `x` offset from center, `y` offset from fan bottom upward, negative/down positive? Use `bottomOffset` explicitly to avoid sign ambiguity).
  - Use exact return card shape `{ x: number; bottom: number; rotation: number; zIndex: number }`, `bottom` relative to fan container bottom. Card style positions `left: calc(50% + ${x}px)`, `bottom: ${bottom}px`, `transform: translateX(-50%) rotate(${rotation}deg)` with `transform-origin: 50% 85%`.
- `computeFitScale(availWidth: number, availHeight: number, designWidth: number, designHeight: number): number`
- `computeArrowGeometry(origin: { x: number; y: number; width: number; height: number }, aim: { x: number; y: number }): { startX: number; startY: number; endX: number; endY: number; ctrlX: number; ctrlY: number }`
- `getTouchAimPoint(x: number, y: number, pointerType: string): { x: number; y: number }` (`y - 52` for touch, unchanged for mouse/pen? Pen should use mouse point; only `touch` lifts).
- `pickMagneticEnemy(point: { x: number; y: number }, rects: Array<{ uid: string; left: number; top: number; right: number; bottom: number; alive: boolean }>, radius = 44): string | null` — direct point inclusion first; otherwise closest center to an expanded rect/center within `radius` of rect edge.
- `resolveCardRelease(input: { target: 'enemy' | 'all_enemies' | 'self'; playable: boolean; gesture: 'drag' | 'tap'; inCastZone: boolean; targetEnemyUid: string | null }): { play: boolean; targetEnemyUid?: string }`

- [ ] **Step 1: Write failing unit tests** covering:
  - literal expected touch aim lift (`touch: y-52`, `mouse: y`), arrow start at card top center and bounded control lift, fit-scale ratios (e.g. `(180, 100, 360, 200) -> 0.5`, large available -> `1`).
  - literal release cases: enemy target on valid enemy casts; enemy target with `null` target never casts even when `inCastZone: true`; non-target casts in cast zone, cancels in hand zone; tap enemy requires target; tap non-target requires explicit `inCastZone`; unplayable never plays.
  - magnetic targeting: point inside rect returns its uid; point 20px outside an enemy rect returns that uid when radius=44; point far from all returns null; dead enemy never returned; overlapping direct rects choose containing top/nearest deterministically.
  - fan geometry for `count` 0..12, modes and budgets (`375×667` fan `351×220`, `360×640` fan `336×200`, `390×844` fan `366×270`, landscape `844×390` fan `480×150`, desktop `900×420`): for every card compute rotated half-extents `hx = |cw/2*cosθ| + |ch/2*sinθ|`, `hy = |cw/2*sinθ| + |ch/2*cosθ|` around anchor center `(x, H - bottom - ch/2)` or clearly documented anchor; assert horizontal extent within `availableWidth + 0.5` and bottom extent above reserved dock (`bottom >= -1` and card bottom never below fan baseline). Assert 3-card portrait scale >= 0.42 on 375 width.
- [ ] **Step 2: Run `npx vitest run src/ui/__tests__/mobileLayout.test.ts`** and verify failure (module missing).
- [ ] **Step 3: Implement pure helpers minimally** to satisfy contracts (iterative solver over scale/spread for fan geometry is fine; deterministic and bounded).
- [ ] **Step 4: Re-run unit tests** and verify pass.

### Task 2: GameShell, global viewport lock, animation containment, pointer env

**Files:**
- Modify: `index.html`, `.gitignore`, `package.json` (via `npm install -D playwright-core` and script edit)
- Create: `src/components/GameShell.tsx`, `src/components/FitStage.tsx`, `src/ui/pointerEnv.ts`, `src/ui/useViewportSize.ts`
- Modify: `src/App.tsx`, `src/index.css`, `src/studio/StudioSandboxPanel.tsx`

**Interfaces:**
- `<GameShell><div className="game-screen ...">...</div></GameShell>` toggles `document.documentElement.classList` `game-lock` in `useEffect`.
- `isFinePointer(): boolean` returns true only when `window.matchMedia('(hover: hover) and (pointer: fine)').matches`.
- `<FitStage enabled={isCompact} className=...>` measures available box and child natural content size via `ResizeObserver`, applies `scale = computeFitScale(...)` to a centered child with fixed natural width (default mobile design width ~`360` or measured `min(availW, 520)`), no scrollbars. Expose `data-fit-scale={scale.toFixed(3)}` for tests.

- [ ] Write E2E script skeleton (`scripts/verify-mobile.mjs`) that starts Vite on an isolated port (or uses `BASE_URL`), launches system Chrome (`CHROME_PATH` or macOS Chrome/Edge or Linux chromium), creates touch context, checks Home and Reward no page scroll and viewport lock -> run now, confirm FAIL on baseline.
- [ ] Implement `GameShell`, CSS lock, `viewport-fit=cover`, animation `backwards` fill (remove `>=1280` `both`), `App.tsx` integration, bounded `FitStage`, pointer env hook, sandbox host `min-h-0`.
- [ ] Run E2E smoke and confirm shell lock no longer allows window scrolling (screens may still overflow internally until later tasks—E2E checks full screen contracts per task).

### Task 3: CardView compact variant and touch-safe tooltips

**Files:**
- Modify: `src/components/CardView.tsx`, `src/components/GameArtUI.tsx`, `src/components/EventScreen.tsx`, `src/components/CheckpointScreen.tsx` (hover guards)

**Interfaces:**
- `CardView` new optional props: `compact?: boolean` (default `false`), `nativeTitle?: boolean` (default `true`), `inspectLabel?: string` optional aria label override.
- In compact mode outer `.card-shell` gets `width: 100%`, responsive flow markup, `data-compact-card="true"`, `touch-action: manipulation` unless parent supplies drag `onPointerDown`? Add class `touch-manipulation` default; battle passes `className` with `touch-none` (Tailwind conflict order not guaranteed—set inline `style.touchAction` only via a new prop `touchAction?: 'none' | 'manipulation'` or wrapper handles `touch-none` and CardView root inherits? CSS touch-action intersects ancestors, so wrapper `touch-none` is enough for browser gesture prevention; CardView root `touch-manipulation` intersected with `none` = `none`). Good: wrapper `touch-none` guarantees none.

- [ ] Add E2E checks for compact reward 3-across + computed font size >= 10px + no sticky popovers on touch -> run against baseline (fails).
- [ ] Implement `compact` branch and `nativeTitle`, guard all `onMouseEnter` tooltip handlers with `isFinePointer()`.
- [ ] Implement GameArtUI badge touch behavior: on `pointerdown`/`click` with `pointerType === 'touch'` (or `!isFinePointer()`), stop propagation, toggle tooltip; register outside `pointerdown` capture to dismiss. Keep desktop mouse hover identical.
- [ ] Verify unit tests + tsc pass.

### Task 4: Unified BattleScreen stage, fan, gesture controller, and VFX

**Files:**
- Modify: `src/components/BattleScreen.tsx`, `src/index.css`

**Interfaces / DOM contract:**
- Root `.battle-root` with `data-layout-mode={layoutMode}` and `data-gesture={gesturePhase}` (`'idle' | 'pressing' | 'dragging' | 'aiming'`), `h-full min-h-0 overflow-hidden`.
- One set of shared elements (single `[data-testid="battle-hand-zone"]` with `background-color: rgba(0,0,0,0)`, `border-top-width: 0px`, `pointer-events: none`, plus `[data-hand-card]` wrappers each `touch-none`).
- `drawPileRef`, `discardPileRef`, `heroStageRef`, `handZoneRef` all attached once.
- `[data-cast-zone="arena"]` bounded arena region above hand fan for non-target release/confirm and click handling.
- Enemy outer nodes `[data-enemy-uid]` (living only) include shared VFX, `previewCardDamage` when hovered/aimed (targeted hovered enemy or AoE all living enemies), target reticle, and intent badge outside any click-to-play button or with badge stopping propagation.
- Player full sprite (`[data-player-sprite]`) visible in compact layouts; hero HUD compact and non-overlapping.
- Shared overlays outside layout-specific placement: flying cards, transfer arcs, turn banner with `.animate-turn-banner`, drop/aim hint pill, drag/aim layer (`[data-drag-layer]`, `[data-target-arrow]`), card inspect overlay for unplayable/hold inspection (fixed centered card at scale fitting viewport + close on pointerup or tap).

**Implementation notes:**
- Keep all non-JSX battle logic/animations/timers (lines ~118–1015) but replace fan computation with `computeHandFanLayout` measured against `handZoneRef` (`ResizeObserver` updates `handBoxSize`) and mode.
- Replace `selectedCardUid`/`selectedAnchor`/`dragState` fragmented listeners with one interaction state + `interactionRef` + latest-props ref. A single mount-once window listener effect reads refs and dispatches `pointermove`, `pointerup`, `pointercancel`, `keydown`, `blur` (no rebind per frame). Use `setPointerCapture` on pointerdown target where available (catch errors in synthetic tests).
- For smooth drag UI at pointer rates: store latest coords in ref immediately; schedule `requestAnimationFrame` to commit React state if dirty (cancel frame on cleanup/up).
- Render targeted card arrow continuously during drag (source card preview near origin or lifted smoothly with finger offset—choose continuous lifted card preview at `aimPoint` offset or above fan that never snaps; simplest commercial pattern: for targeted cards card lifts smoothly from fan and follows finger with `y` offset `-90px` while arrow goes from card top/center to `aimPoint`—but arrow then tiny when card near finger. Better Moon Night/Hearthstone pattern: **card stays anchored at its fan slot (lifted slightly and enlarged modestly 1.06×), arrow shoots from card top to lifted finger aimPoint**. No ghost jump, target unobstructed, one hand natural. For non-target cards, follow-finger ghost card at `(x, y - 70)` at consistent `ghostScale = max(layout.scale, compact ? 0.56 : 0.68)` with smooth transition on scale only). This is clean, continuous, and Moon Night-like.
- `executePlayCard` hard-validates living target for `target === 'enemy'` and uses source card rect for fly animation origin. Calls `clearInteraction()`.
- `handleEndTurnClick` calls `clearInteraction()` and `cancelAnimationFrame`.
- Pending hand-choice modal bounded `inset-0 flex flex-col` with internal grid scroll and responsive CardView scale; map preview `fixed inset-0 z-[60] flex overflow-hidden`.

- [ ] Extend `scripts/verify-mobile.mjs` with battle layout + real touch/CDP gesture tests and run to watch fail on current code.
- [ ] Implement unified stage and controller, CSS responsive stage rules for portrait, landscape, and desktop.
- [ ] Run unit + mobile E2E battle checks until green; inspect screenshots at 375×667, 390×844, 844×390.

### Task 5: Single-screen Home and Character Select

**Files:**
- Modify: `src/components/HomeScreen.tsx`, `src/components/CharacterSelectScreen.tsx`

- [ ] Add E2E assertions at 360×640, 375×667, 390×844, 844×390:
  - Home body/document unscrollable, all 4 nav buttons inside viewport, character image visible.
  - Select body/document unscrollable, all 14 roster buttons inside viewport (`rect.top >= 0`, `rect.bottom <= innerHeight`, no horizontal overflow container scrolling needed), Start CTA inside viewport and visible. Run to watch fail.
- [ ] Implement compact Home composition (`isCompact` branch or responsive classes; explicit compact branch acceptable for non-battle screens if clean and small, desktop branch preserved) using `FitStage` for extreme heights, 3-column secondary nav, prominent hero art.
- [ ] Implement compact CharacterSelect with 7×2 roster grid, compact portrait/dossier, starter relic + scaled starter cards, flow footer CTA (`shrink-0`), safe-area padding; preserve all `onSelect`, `onBack`, `onStartRun` behaviors and WIP switch action.
- [ ] Verify E2E for both screens green and visually inspect screenshots.

### Task 6: Reward, Checkpoint, Event, Camp, Treasure, RunEnd single-screen layouts

**Files:**
- Modify: `src/components/RewardModal.tsx`, `CheckpointScreen.tsx`, `EventScreen.tsx`, `CampScreen.tsx`, `TreasureScreen.tsx`, `RunEndScreen.tsx`, `RunTopBar.tsx`

**DOM contracts for E2E:**
- Add `data-screen="reward|checkpoint|event|camp|treasure|run-end"` on page roots and `data-primary-cta` on primary forward/choice actions (choice cards can each carry `data-choice-card`).
- Reward card choice container `[data-reward-card-row]` is a 3-column grid/flex with 3 `[data-reward-card]` children; pairwise horizontal non-overlap and top alignment.

- [ ] Extend E2E to seed real run states via Vite module imports (`enterMapNode` with a floor-1 node selectable from floor-0 predecessor `nextIds`, reward object constructed from engine battle/run, victory/defeat object), assert no page/root vertical overflow, primary controls in viewport, reward 3 cards aligned in one row and scaled (`height < 310`, font readable in compact mode), boss reward 3 relics + 3 cards all visible. Run to watch fail on baseline.
- [ ] Compact `RunTopBar` mobile header to one main row + inline compact HP/relics/route/deck icons (height ~52px + safe top, not two tall rows). Fix map preview wrapper `z-[60] flex flex-col overflow-hidden` and map Deck stacking. Keep desktop header unchanged.
- [ ] Implement each screen's compact mobile layout as designed in spec (Checkpoint direct single-tap choose (Moon Night style) with sibling Info detail overlay, plus untruncated benefit and tradeoff text; Event 3-column choice cards; Shop handled in Task 7; Treasure/Camp/RunEnd bounded FitStage).
- [ ] Run E2E until all non-shop screens green; inspect screenshots for text overlap/truncation that hides essential rules.

### Task 7: Shop single-screen shelf and purchase/purge flows

**Files:**
- Modify: `src/components/ShopScreen.tsx`, `src/components/DeckModal.tsx`

- [ ] Add E2E assertions for Shop (5 cards, 3 relics, purge, leave) at all portrait sizes and 844×390: all shelf cards and price buttons visible inside viewport, all 3 plugin items reachable/visible (compact grid), purge button and leave button visible, zero page/main vertical scroll. Run red.
- [ ] Implement compact shop stage with `FitStage` safety:
  - 5 cards in one overlapped fan row (computed scale/overlap or negative margin with fixed container height) + compact price buttons directly underneath. All 5 visible.
  - Card click opens bounded inspect modal (`CardView` scale fitting viewport, Buy button if affordable, Close); price click directly buys.
  - 3 plugin items in 3 columns showing `RelicBadge`, short name, price button; direct buy on price / card tap opens compact confirm popover or buys directly (preserve clear affordance). Keep purchase logic and lock states (`turing_axiom_draft`, `async_context_box`, gold, sold).
  - Compact purge strip opens existing `DeckModal` (inner list scroll allowed).
- [ ] Verify E2E and purchase smoke (buying affordable card decreases gold and marks item sold without page overflow).

### Task 8: Map and Knowledge container-only scrolling, modals portal

**Files:**
- Modify: `src/components/MapScreen.tsx`, `KnowledgeBaseScreen.tsx`, `DeckModal.tsx`, `RelicsModal.tsx`, `SettingsModal.tsx`, `src/index.css`

- [ ] Add E2E assertions:
  - Map and Knowledge: `document`/`body` unscrollable (`scrollHeight <= innerHeight + 1`), header fixed before/after scrolling internal `[data-scroll-region]` (assert `getBoundingClientRect().top` unchanged), internal scroller `scrollHeight > clientHeight` and `scrollTop` changes when scrolled.
  - Map mobile bottom Deck and Plugins controls fixed and visible before/after internal scroll. Clicking Deck inside a map preview opened from RunTopBar shows DeckModal **above** preview (`elementFromPoint` at modal close button belongs to modal).
  - `?studio=1` does not get `html.game-lock` and remains window-scrollable (if content tall).
  Run red on baseline.
- [ ] Update Map root/header/split/scroller/aside/bottom dock, descending `floorGroups` + `data-floor` + mobile auto-scroll offset, `RunTopBar` map preview z-index/wrapper.
- [ ] Update Knowledge root/header/main scroll container + inner max-width wrapper + tab scroll reset + compact mobile header styling.
- [ ] Portal `DeckModal`, `RelicsModal`, `SettingsModal` to `document.body`; fixed centered backdrops `overflow-hidden overscroll-contain`; inner panels bounded; Deck/Relics only inner lists scroll; Settings content inside `FitStage` so full settings fit small screens without scrolling.

### Task 9: Full matrix verification, visual critique loop, and desktop regression check

**Files:**
- Modify: `scripts/verify-mobile.mjs` (complete matrix, screenshots, failure messages, non-zero exit on failure).

- [ ] Run `npm test`, `npm run build`, `npm run test:mobile`.
- [ ] Inspect screenshots via `read_image` for every key mobile page at `375×667`, `390×844`, and landscape `844×390` (home, select, battle idle, battle targeting, reward, boss reward, checkpoint, event, shop, camp, treasure, map, knowledge, settings, deck modal) plus desktop `1440×900` home/select/battle/reward/map/knowledge.
- [ ] Fix visual issues found in screenshots (overlap, tiny illegible copy, excessive empty space, clipped chamfers/shadows, safe-area gaps, fan covering targets), re-run tests after each fix.
- [ ] Run fresh final verification (`npm test`, `npm run build`, `npm run test:mobile`) and record exact pass counts. Do not commit git changes.

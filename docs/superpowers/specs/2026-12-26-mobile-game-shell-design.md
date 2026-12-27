# OpenCard Mobile Game Shell & One-Hand Battle Design

**Date:** 2026-12-26  
**Status:** Approved by direct user instruction (`开始改吧`)  
**Reference:** 《月圆之夜》 official App Store portrait screenshots and classic portrait gameplay UI.

## 1. Product goal and reference lessons

OpenCard is a single-player card battler whose primary mobile posture is **one-handed portrait play** (also usable on short phones and landscape phones). The single job of every screen is to let the player understand the situation and perform the next action **without scrolling the page or paging through choices**.

From 《月圆之夜》, we borrow layout and interaction grammar, not its gothic skin:

1. **One living scene fills the viewport.** Background art runs edge-to-edge; UI floats above it.
2. **Thin top status layer.** No thick opaque header cutting the battlefield in half. Relics, currency, route, deck, and settings collapse into compact icons/badges.
3. **Enemies dominate the upper battlefield.** Large silhouettes, legible HP/intent/status, generous touch/hit regions.
4. **Hand floats directly on the scene.** Transparent fan, no cream hand container, no top divider line, no permanent instruction strip. Fan cards overlap and tilt like 《月圆之夜》 and OpenCard desktop.
5. **Shallow bottom action edge.** Draw/discard/archive, player HP/energy, and End Turn sit in compact edge-anchored clusters above safe-area insets; cards never cover these buttons.
6. **Three-choice decisions are three simultaneous cards/plates.** Official 《月圆之夜》 presents three portrait options side-by-side over the scene; OpenCard uses the same 3-up composition with its own cream/ink/yellow industrial frames.
7. **One-finger drag-to-target.** Press a card, drag upward toward a monster with a curved arrow and target preview, release on the monster to cast; drag non-targeted cards into the battlefield to cast. Tap-to-select → tap-target remains a fallback.

### Visual direction (existing OpenCard identity retained)

- Palette: Paper Cream `#F5EFE0`, Frost Ivory `#FFFDF8`, Obsidian `#181A1F`, Signal Yellow `#F0BE00`, Vermilion `#E04832`, Cobalt `#2563EB`.
- Type: Chakra Petch + Noto Sans SC for display, Noto Sans SC for body, JetBrains Mono for telemetry/stat labels.
- Signature: a floating, luminous hand fan over unobstructed battle art, with a crisp quadratic targeting arc and magnetic enemy reticle. Playable cards keep their gold/cyan edge identity; locked targets turn vermilion.
- Self-critique: a generic web dashboard would put every section in a rounded white card. We deliberately remove those mobile section boxes and reserve frames for actionable cards, modal sheets, and floating HUD capsules.

## 2. Global GameShell and scrolling contract

- `index.html` viewport adds `viewport-fit=cover` (no `user-scalable=no`).
- A `GameShell` component wraps only the main game, never `?studio=1`. It toggles `html.game-lock`, uses `position: fixed; inset: 0; display: flex; flex-direction: column; overflow: hidden`, and contains `.game-screen` (`flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column`).
- `html`, `body`, `#root` no longer use `min-height: 100vh` + `overflow-x: hidden`. `html.game-lock, html.game-lock body` use `height: 100%; overflow: hidden; overscroll-behavior: none`.
- `.ark-enter-screen` and `.ark-enter-top/left/right/up` use `animation-fill-mode: backwards` (remove desktop `both`), so finished animations leave `transform: none` and never hijack `position: fixed` children.
- **Only permitted vertical scrolling on mobile:**
  1. Map route viewport inside `MapScreen` (headers and mobile bottom deck/status dock fixed outside it).
  2. Knowledge Base `<main>` result area (title/tabs fixed outside it; filter strip may scroll with results so the card viewport stays tall).
  3. True collection/choice-list modal interiors (`DeckModal`, `RelicsModal`, pending hand-choice card grid). Their backdrops never scroll.
- **Forbidden vertical scrolling:** Home, Character Select, Battle, Reward (including boss relic choices), Checkpoint, Event, Shop, Camp, Treasure, Run End, Settings modal. These screens compose a compact responsive layout and, as a final safety net on extreme aspect ratios, scale their bounded stage uniformly with a pure `computeFitScale` helper (`min(1, availW/designW, availH/designH)`), never by making the page scrollable.
- Safe-area padding uses `env(safe-area-inset-top/right/bottom/left)` on headers, edge docks, and bottom CTAs. Inner scrollers use `overscroll-behavior: contain`.
- Generic overlays (`SettingsModal`, `DeckModal`, `RelicsModal`) portal to `document.body` and lock at `z-[70]`; map previews live at `z-[60]` in an `overflow-hidden` flex wrapper so DeckModal opens above them.

## 3. Battle architecture and unified stage

Remove the divergent `!isCompact` vs `isCompact` subtrees. Render **one stage DOM** containing background, top HUD, player hero, enemies, hand fan, floating docks, VFX, turn banner, drag/aim layer, and modals.

- Breakpoint/layout mode is explicit: `desktop` (`viewportW >= 1024`), `compact-portrait` (`< 1024` and `H >= W`), `compact-landscape` (`< 1024` and `W > H`).
- Desktop keeps its existing composition at `>=1024px`, adapted to `h-full` inside GameShell and shared helpers.
- Mobile portrait:
  - slim translucent top HUD (safe-area aware, ~44px);
  - large enemies across upper-middle stage with shared intent/HP/traits, target brackets, `previewCardDamage`, hit shake, lunge, slash, death shatter, popups, and intent tooltips protected from tap-to-play;
  - full character sprite anchored lower-left behind/beside the fan (partial atmospheric overlap like Moon Night character art), with compact HP/energy HUD;
  - transparent `battle-hand-zone` (`pointer-events: none` outer, `pointer-events: auto` only on cards), absolute-positioned fan cards using a single pure geometry function. No section background, no top border, no persistent hint row.
  - compact floating bottom-left draw/HP/energy cluster and bottom-right discard/archive/end-turn cluster; cards end above button hit boxes.
- Mobile landscape: transparent bottom-center fan with smaller height budget, large central/right enemies above it, compact player anchor left, edge docks at corners; no split cream hand panel.

### Pure hand fan geometry

`computeHandFanLayout({ count, availableWidth, availableHeight, mode })` returns `scale`, `cardWidth`, `cardHeight`, `stepX` (center-to-center spacing), `boxHeight`, and per-card `{ x, y, rotation, zIndex }` (offsets relative to fan center/baseline).

Contract:
- Applies to **all** hand counts (no `count >= 5` gate) and has no artificial `0.44` minimum; allowed range `[0.24, modeMaxScale]`.
- Solves scale and spacing simultaneously so rotated card corners (`abs(w*sinθ)+abs(h*cosθ)`) fit inside `availableWidth` with a small margin, and card bottoms never overlap the bottom dock reservation.
- Small hands are generous and readable (portrait max scale ~`0.56` on ≥390px width, ~`0.50` on 360px); 5–7 cards overlap progressively; 10+ cards compress step and scale smoothly.
- Drag-source placeholder never scales up; it keeps fan geometry and fades to `opacity: 0.24`, `pointer-events: none`.

## 4. Single pointer controller and release rules

Use Pointer Events only (no HTML5 DnD). Attach a **single stable set** of listeners during an active gesture (or persistent controller reading refs), never rebind per `pointermove`.

- CSS on card hit wrappers: `touch-action: none; -webkit-touch-callout: none; user-select: none`.
- Track `pointerId`, `pointerType`, `startX/Y`, `lastX/Y`, `originRect`, and `phase`: `'pressing' | 'dragging' | 'aiming'`.
- Capture pointer on card wrapper (`setPointerCapture` with try/catch); handle `pointercancel`, `lostpointercapture`, `window.blur`, `Escape`, context menu, and End Turn by cancelling cleanly. Ignore additional fingers while one gesture is active.
- Single drag threshold `DRAG_SLOP_PX = 8`; release preview and release action call the **same pure function** `resolveCardRelease`.
- Touch aim point is lifted `TOUCH_AIM_LIFT_PX = 52` above the finger so the fingertip does not cover the target/arrow tip; mouse aim point equals pointer coordinates. Arrow tip, target highlight, damage preview, and release resolution all use this same `aimPoint`.
- Target resolution:
  1. `document.elementFromPoint(aimPoint.x, aimPoint.y)?.closest('[data-enemy-uid]')` if it is a living enemy;
  2. otherwise, magnetic assist: nearest living enemy whose center or expanded bounding box (`TARGET_MAGNET_RADIUS_PX = 44`) contains the aim point, measured from cached per-gesture/target rects or live rects.
- Pure `resolveCardRelease({ target, inCastZone, targetEnemyUid, pointerDistance, phase, playable })`:
  - Target `'enemy'`: playable and `targetEnemyUid !== null` (and aim point in upper cast/battle area or on a living enemy). Dragging onto the monster casts directly; releasing over empty hand/dock space cancels. In `aiming` phase, only an explicit living target click casts.
  - Target `'self' | 'all_enemies'`: in drag phase, `inCastZone` (above the hand fan band) casts. In tap/`aiming` phase, clicking the dedicated arena drop zone or confirm pill casts.
- Hard guard in `executePlayCard`: for `target === 'enemy'`, require `targetEnemyUid` to be a currently living enemy uid. Never pass `undefined` and trigger the engine's fallback to `livingEnemies[0]`.
- Tap without drag enters `aiming` (no 1.45× flash): targeted cards prompt "点击怪物释放" and tap enemy casts; non-targeted cards show a floating confirm pill (also clickable) and tap arena casts. Unplayable card hold enlarges in an inspect overlay/preview and never casts; release dismisses.
- Swallow the synthesized `click` immediately after a drag (`suppressClickRef` + root `onClickCapture`), so a drag never also triggers enemy/arena clicks.
- Smooth visuals: `requestAnimationFrame`-throttled React position updates (ref always holds latest coordinates for `pointerup`), no jump from follow-card to fixed-anchor card. For targeted cards, show a lifted source preview anchored smoothly above the fan and a curved quadratic arrow from card top to `aimPoint`; distance-scaled control point (`min(96, distance * 0.24)`) avoids U-loops in short/landscape drags.

## 5. CardView and tooltip behavior

- `CardView` adds optional `compact?: boolean` and `nativeTitle?: boolean = true` (default false usage in battle):
  - `compact` renders a responsive flow-layout card face (width 100%, min height tuned for 3-up mobile columns): cost badge + legible 12px title, art window, kind pill, 10.5–11px effect text. It remains a `.card-shell` and uses the exact same resolved card art, colors, rarity theme, and upgraded state. Desktop `compact=false` DOM is untouched.
  - Root element stays a `<div>` with the same `.card-shell` / `onClick` contract as canonical CardView (preserves external button-role selectors and avoids nested-button markup); callers needing native button semantics wrap or place sibling native buttons.
- Hover tooltips (`CardView`, `RelicBadge`, `EnemyIntentBadge`, `AllyStatusChip`, `ActivePowerBadge`, `BlessingBadge`, Checkpoint/Event hover previews) only open when `window.matchMedia('(hover: hover) and (pointer: fine)').matches` is true. Touch never leaves sticky `mouseenter` popovers on screen. Enemy intent touch tap stops propagation so inspecting intent never casts a selected card.
- GameArtUI badges allow touch tap to toggle their tooltip with outside-tap dismissal and `stopPropagation`.

## 6. Non-battle mobile single-screen layouts

All `max 3` choices (verified from `EVENTS`) are visible simultaneously.

- **Home:** Moon Night cover composition. Top-left title/tagline; DeepSeek character becomes a large central/right cover illustration; one large primary Start plaque; Continue run slim bar when a save exists; three secondary actions (`联合盲测 / 知识库 / 系统设置`) in one 3-column bottom row; quote reduced to a small single-line caption. Landscape uses left menu / right art columns.
- **Character Select ("模型选择"):** single book/dossier page. Compact header with back + archive index; **all 14 model avatars visible in a 7×2 grid** (no horizontal roster scrolling) at ~42–48px tiles; compact main dossier with large character portrait on left and name/positioning/archetypes/stats/relic on right; 4 distinct starter cards in one scaled horizontal preview row (`CardView`, small responsive scale) or compact strip; bottom Start CTA in normal flex flow (`shrink-0`, safe-area bottom), not fixed over content. WIP models remain selectable to view and show switch-to-DeepSeek action in the same footer.
- **Reward:** full-screen stage (not a giant modal card inside a page), slim header with title and gold/relic loot strip; reward cards in one single-row grid (`repeat(N, minmax(0,1fr))` for both 3 cards and 4 cards under the Axiom contract, never wrapping or horizontally scrolling) using `CardView compact` on phones. Bottom row has Skip and Reroll plaques plus direct return. Boss reward: compact 3-column boss plugin selector with icon + rarity on the top row and full-width name + complete untruncated description below, shown simultaneously with the compact reward cards in two tight bands with top/bottom action rows, scaled by bounded `FitStage` if needed; once cards are claimed, show clean Continue state while leaving unclaimed plugin loot accessible. No `min-h-screen`.
- **Checkpoint:** compact top context banner (pioneer backdrop art strip with name/code/quote snippet + prompt) over a faint full-stage pioneer backdrop. Three `grid-cols-3` vertical blessing cards show slot number, full tier pill, emblem/visual, full-width title, untruncated benefit and untruncated tradeoff/penalty text. Like Moon Night, tapping the main card button chooses it immediately (`onChoose`). A sibling (non-nested) top-right `ⓘ` button opens a bounded detail overlay showing full benefit, tradeoff, associated cards/relics/keywords and explicit choose/close actions. Resolved state shows outcome + optional reward card(s) scaled to fit + Return CTA (`data-primary-cta`). No hover-only information requirement.
- **Event:** compact scene banner (~112–136px) with title/code/subtitle over art; story/outcome copy below in `12px` readable type; all 3 choice plaques in `grid-cols-3` vertical cards (number ribbon, label 13px, detail 11px, effect pills stacked/wrapped). Resolved state uses same compact scene + centered outcome panel + Return CTA. Desktop unchanged.
- **Shop:** compact `RunTopBar` (single row with compact icon Leave button and icon buttons, HP/gold inline). Card shelf shows **all 5 shop cards in one opaque overlapped horizontal fan** (never translucent `opacity` that bleeds underlying cards) with **non-overlapping price plaques** (width capped below center-to-center step) beneath each card. Tapping a card opens an in-screen inspect overlay with larger CardView and Buy button; tapping its price plaque buys directly. Lower section shows 3 plugin modules with complete untruncated descriptions and full-width names: 3 columns on portrait, 3 horizontal rows on landscape; unaffordable items remain opaque/readable with grey price bars while keeping native `disabled` purchase rules. Compact one-line Purge terminal uses `DeckModal` with internal list scrolling.
- **Camp:** compact operator header row (hero portrait left ~150–180px tall, stability/upgradable chips + HP bar + intro right); 2 large side-by-side action cards (`休整校准` and `精炼提示词`) with icon, title, badge and concise description; when done, centered completion panel with Return. Desktop unchanged.
- **Treasure:** scale crate stage to viewport height (`clamp(120px, 24dvh, 230px)`), compact reward card and bottom action; fits 360×640 and short landscape.
- **Run End:** compact plaque with 4-column stats on mobile (`grid-cols-4` with smaller labels), smaller portrait and margins, buttons in one row; bounded `FitStage` for landscape safety.
- **SettingsModal:** fixed bounded sheet (`max-h` within safe viewport) with tighter mobile spacing, header and controls scaled/fit so backdrop never scrolls. **DeckModal / RelicsModal:** fixed bounded sheet, compact header/filter row fixed, only inner card/relic grid scrolls. Pending hand-choice modal follows same pattern with responsive card scale.

## 7. Map and Knowledge container behavior

- **MapScreen** root `flex-1 min-h-0 h-full overflow-hidden`.
  - Mobile header fixed `shrink-0`, safe-area aware.
  - Split container `flex-1 min-h-0 overflow-hidden`.
  - Mobile left topology scroller gets `overflow-y-auto overflow-x-hidden overscroll-contain` at all widths (`lg:overflow-auto` on desktop).
  - `<aside>` operator dossier becomes desktop-only (`hidden lg:flex`); mobile gets a fixed bottom command bar with HP/gold summary, Plugins button (opens `RelicsModal`), and Deck button (`检视牌库`) so primary actions are first-screen reachable.
  - Mobile `floorGroups` sorted descending (`Boss 15 → Origin 00`, climb upward); add `data-floor` to sections and fix auto-scroll to use actual `getBoundingClientRect` offset inside the scroller on `<1024px` (never `scrollIntoView`, never desktop `avgY` formula on mobile).
  - Map preview wrappers (`RunTopBar` and `BattleScreen`) are `fixed inset-0 z-[60] flex flex-col overflow-hidden` so map internal scroll works and `z-[70]` modals sit above.
- **KnowledgeBaseScreen** root `flex-1 min-h-0 overflow-hidden`; fixed non-sticky header (`shrink-0`) with compact mobile spacing and horizontal tab row; `<main>` is full-width `game-scroll` (`flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain`), inner wrapper keeps `mx-auto max-w-[1400px]` padding. Filter strip stays at top of `<main>` so it scrolls away naturally while browsing cards; switching tabs resets `<main>` scroll position. Touch tooltips disabled.

## 8. Testing and acceptance

1. **Unit tests (Vitest, written red first):**
   - `computeHandFanLayout` fits width and height budgets for counts 0–12 across 320/360/375/390/430px portrait and 667/844px landscape, never overlaps reserved bottom dock, and keeps rotated cards on screen.
   - `resolveCardRelease` handles targeted enemy hit vs empty-space release, non-targeted in-cast-zone vs hand-zone release, tap/aim semantics, unplayable cards, and rejects invalid target fallback.
   - `computeArrowGeometry` starts at card top, aims at `aimPoint`, and scales curve height sanely on short distances.
   - `computeFitScale` never exceeds 1 and fits bounded content without negative/NaN values.
   - Target magnetic resolution helper selects expanded-rect/nearest living enemy deterministically and ignores dead/unknown targets.
2. **Real Chromium mobile E2E (`npm run test:mobile`, Playwright Core driving system Chrome with touch enabled):**
   - Viewports: `360×640`, `375×667`, `390×844`, `430×932`, landscape `844×390` (and desktop `1440×900` smoke).
   - Every non-map/non-knowledge screen: `document.documentElement.scrollHeight <= innerHeight + 1`, `body.scrollHeight <= innerHeight + 1`, `window.scrollY === 0`, root bounded within viewport, primary CTAs visible inside viewport, and no non-allowed element vertical overflow.
   - Reward: exactly 3 card elements with pairwise non-overlapping horizontal boxes and same row (`|top1 - top2| < 4`), all above action buttons.
   - Character Select: all 14 roster buttons visible without horizontal/vertical scrolling, Start button visible, body unscrollable.
   - Map & Knowledge: body scrollHeight equals viewport height; designated `.game-scroll`/`[data-scroll-region]` exists, is vertically scrollable where content exceeds its box, header/footer remain fixed after scrolling; map bottom Deck/Plugins controls stay fixed and Deck opens above map preview.
   - Battle touch gestures using CDP/Playwright touchscreen pointer sequence with `pointerType: 'touch'`:
     - Drag targeted card onto a living enemy -> HP/enemy state changes or card leaves hand, arrow visible mid-drag, target highlighted mid-drag.
     - Drag targeted card slightly upward inside hand/empty dock space -> cancels, card remains in hand.
     - Drag targeted card near (within magnetic margin of) a monster -> snaps and casts.
     - Drag non-targeted card above fan -> casts; release inside fan -> cancels.
     - Tap targeted card then tap enemy -> casts.
     - Second finger movement/up does not move or release first finger's card.
     - No `pointercancel` from browser pan during normal card drag (`touch-action: none` computed).
     - Hand zone computed background is transparent and border-top width is `0px`; no persistent hand hint bar; player sprite and draw/discard/end-turn buttons visible and non-overlapping with resting card hit boxes.
   - Capture review screenshots for every screen at `375×667` and `390×844`, plus battle mid-drag and `844×390` landscape.
3. `npm test` and `npm run build` pass. Desktop screenshots checked for no regression.

---

## 附：第二轮竖屏反馈修正基线（最终生效，覆盖前文冲突条款）

针对用户验收反馈，确立以下最终规则，优先级高于前文对应设计：

1. **直接复用桌面原版组件，禁止重画简化样式**：
   - 战斗玩家血量使用桌面原版 `OrnateHpBar`（含白心形与斜切盾牌护甲标），算力使用 `EnergyDisplay`（斜切黄色格子 + 算力铭牌，标签 `whitespace-nowrap`）；敌人血条在手机端同样使用原版 `OrnateHpBar`（不再另画纯色血条）。手机端通过 `ScaledBox` 等比缩放桌面原始像素尺寸的外框，保证 SVG 切角、黄色翼片、字体比例与桌面完全一致。
   - 底部抽牌堆、弃牌堆、归档区、结束回合按钮全部共用桌面同一份 `ArkFrame` JSX（含黄色斜翼、`DRAW PILE` / `END TURN` 副标）。牌堆坞在手机端置于最底行两侧，手牌扇形在其上方透明悬浮，互不遮挡。
   - 首页主入口恢复桌面 `bevel-nav` + `cornerAccent="bevel-nav-yellow"`（黄色斜楔、黄色 `01`、白字标题、白色分隔线、`ChevronsRight`），次级入口恢复 `02 / 03 / 04` 编号奶油切角横牌；模型选择出发按钮完全复用桌面 `yellow-br` 切角白字 ArkFrame 参数；顶栏/地图底坞图标按钮统一使用桌面切角 `ArkFrame` 框。营地、战利品继续按钮统一使用 `OrnatePlaqueButton variant="primary"`。
2. **地图全端共用桌面拓扑画布**：删除手机端竖向楼层卡片列表；手机与桌面渲染同一段 `[data-map-topology]` 拓扑树（SVG 连线、菱形 junction、六边形 `ArkFrame` 节点、类型配色与可选角框）。手机画布宽度适配屏幕，层间距 ~88px，在锁定页面内的地图容器纵向拖动（`data-scroll-region="map"`），自动定位当前焦点层节点，顶栏与底坞固定。
3. **检查点与事件 vs 战利品明确区分**：
   - **检查点与随机事件**：满屏大图铺底（`<img data-screen-bg>` `object-cover` 覆盖整屏视口）+ 上部紧凑标题/剧情说明 + **竖向叠放的多个横条选项**（复用桌面 `CheckpointChoiceCard` / `EventChoicePlaque` 的 `ArkFrame` 参数、编号斜标、收益与代价徽章；横屏采用左侧标题叙事、右侧竖向横条）。单击直接选择，结果态提供原版主按钮返回。
   - **只有战利品选牌（Reward）保持横向三选一**（特殊契约 4 卡仍单行）：标题、战利品、卡牌行与跳过/重采样按钮以自然高度和统一 `gap-2.5` 紧凑成组居中，禁止用固定高度 + `flex-1` 把上下文字拉远。
4. **模型选择移动端信息层级**：顶部 14 模型选项网格 → 中部偏下大号半身像主视觉（`PORTRAIT_CROP` 半身裁切）+ 简短定位/背景简介（名字、一句话定位、首段背景）→ 流内底部桌面原版出发按钮。**不显示初始卡牌**，不放冗长参数表与初始插件大卡。
5. **第一回合发牌动画修复（定时器移除，改键控出现代号）**：不再用 `setTimeout` 清理动画类（StrictMode 双重挂载会导致定时器被清而“已见”标记残留，引发首回合出牌反复重播/卡死动画）。改为追踪手牌 uid 集合 diff，仅对“新进入手牌”的 uid 分配递增 `gen` 并作为动画内层元素的 `key`；同一张牌留在手中时 `key`/class/delay 不变，拖拽 `gesture` 状态也不参与 `isDrawing` 判断，保留手牌跨回合不误播。CSS 终帧为恒等变换，动画结束后视觉与普通牌完全一致。

---

## 附二：第三轮竖屏细节修正基线（最终生效，覆盖前文冲突条款）

1. **检查点 / 事件横条比例与图标居中**：
   - 检查点 compact 选项左侧图标槽使用全高居中（`data-option-icon` 挂在图标包裹层，图标中心 Y 与横条中心 Y 偏差 <= 9px，实测约 0px），黄色 `01` 斜标绝对定位左上角不再推偏图标。
   - 竖屏选项列改为居中收窄的 `w-[84vw] max-w-[320px]`，横条高度降为 ~80px（`<640px` 高时 76px），横屏列 `w-[92%]` 高 ~70px，严格竖向叠放、单行横条比例 `w/h >= 3`。
   - 上方说明文字加大（竖屏 `<h1>` ~20px、正文 `data-intro-body` >= 13px；横屏正文 >= 11.5px），说明块（`data-intro-block`）与横条组包在同一个自然高度容器里在 `<main>` 内居中，说明块底到首个选项顶间距控制在 ~10px（断言 -2..24px），消除中间大空白。背景大图继续整屏铺底。
2. **牌堆与知识库卡牌三列 + 点击放大**：
   - `DeckModal` 在宽度 `<640px` 时固定 3 列，`KnowledgeBaseScreen` 卡牌 tab 在 compact 下固定 3 列（移除 0.52 最小缩放强顶导致的超宽），列表内卡片全彩显示。
   - 新增 `CardZoomModal.tsx`（Portal `z-[80]`，大号 `CardView` 宽约 230px）：浏览模式点击卡片打开，点遮罩空白、`data-card-zoom-close` 按钮或 Escape 仅关闭放大层而保留底层弹窗/知识库。`DeckModal` 在带 `onSelectCard` 的选牌执行模式（商店删牌、营地升级）保持点击直接执行原操作，不弹放大层。
3. **移动端战斗玩家状态台（取代全身立绘与悬浮血条）**：
   - 紧凑端**不再渲染主角全身立绘**（`data-player-sprite` 仅在桌面渲染）；卡牌转移特效 `heroStageRef` 挂到玩家状态台上，受击数字飘字改锚在状态条上方。
   - 手牌盒正上方（竖屏间距 ~8px）固定一条奶油色 `ArkFrame` 玩家状态条 `[data-player-hud-strip]`：左侧 `data-player-avatar` 角色头像（52×52，`PORTRAIT_CROP` 脸部裁切）跨两行，右侧第一行为**原生未缩小高度 25px 的桌面 `OrnateHpBar`**（宽度参数 116）与紧凑 `AllyStatusChip` / `ActivePowerBadge` 状态徽章，第二行为整行宽度等比缩放的 `EnergyDisplay`。横屏将状态条放在左下抽牌坞上方、手牌盒左侧（水平错开）。
   - 怪物区整体收在状态条上方，扇形盒在状态条下方，依靠 `computeHandFanLayout` 旋转包围盒不越盒保证**不碰牌时任何手机比例手牌都绝不盖住状态条**。
4. **两阶段炉石式手势反馈**：
   - **静止按住 / 长按检视**（`pressing` / `inspectOpen`）：大卡从手牌位置向上拔起并放大（`data-held-card-preview`，`pointer-events-none`，`z-index: 54` 高于状态条的 35，允许覆盖血条算力，卡底高于指尖、原手牌位留 0.28 透明度虚位，无全屏暗色遮罩；`inspectOpen` 时带 `data-card-inspect`）。松手规则不变（普通点按仍进 `aiming` 点选瞄准，长按松手收起不出牌）。
   - **拖动瞄准**（`dragging` 且目标为敌方）：大卡切换为适中型悬停牌并**固定在扇形上方、状态条下方的底部锚点**（水平跟随手指列），弯曲箭头改从该悬停牌的位置射向 `aimX/aimY`，使箭头长弧线完整显示在牌顶上方不被卡牌遮挡，状态条同时保持可见。非指向牌拖拽继续使用跟随手指的 `data-drag-ghost`。


---

## 附三：第四轮“真实手牌”与状态台修正基线（最终生效，覆盖附二中冲突的手牌与横条宽度描述）

1. **取消一切特殊放大复制卡逻辑**：删除 `[data-held-card-preview]` 复制预览层、紧凑端 `[data-card-inspect]` 长按居中检视浮层、紧凑端 `[data-drag-ghost]` 跟随假牌。长按不再弹出任何跳到屏幕中央的大卡（`[data-card-inspect]` 仅桌面保留）。
2. **同一张真牌自身变换与松手回弹**：手牌 DOM 只有一份（每个 `data-hand-card` 始终唯一），点击/按住（`pressing`）与拖动（`dragging`）统一使用同一个放大倍率 `COMPACT_PRESS_SCALE = 1.26`，`transformOrigin: '50% 100%'`（以底边为支点向上长高）、旋转摆正 `rotate(0)`、卡片 `opacity` 恒为 1（**原位没有任何灰色虚影**），拖动时手牌容器层级升至 `z-46`、活动牌 `z-98` 位于状态条/牌堆之上：
   - 指向牌（带箭头）：按住和拖动统一 `ty: -24px` 悬停（`dx` 仅轻微跟手 0.2 倍），箭头起点跟随该真牌当前牌顶位置射向目标，不插进牌里也不遮挡箭头。
   - 非指向牌（无箭头）：真牌本身跟随手指位移拖动至战区释放，原位不留虚影。
   - 松手取消 / `touchCancel` / 长按原地松开未打出：CSS `transform 190ms` 过渡将同一张牌顺滑回弹到扇形初始 `transform` 与 `bottom` 位置。普通快速轻点仍按原规则进入 `aiming` 点选瞄准。
3. **检查点 / 事件横条填满宽度**：去掉 `w-[84vw] max-w-[320px]` 和 `w-[92%]` 收窄，竖屏与横屏选项列均 `w-full` 填满 `<main>` 内宽（页面仅留统一 `10px` 左右边距），保留图标垂直居中、上方大字号说明文字紧贴选项组（间距 ~10px）和降低后的横条高度。
4. **透明玩家状态台（无白底、切角头像、状态徽章在头像下方）**：玩家状态区外层 `backgroundColor: transparent` 且无白色 `ArkFrame` 底板；左侧 50px 宽竖列，上方头像使用斜切缺角 `ArkFrame`（`chamfer {tl:9,tr:3,br:9,bl:3}` + 内层同形 `clipPath` 裁图），**状态计数/徽章行（`data-player-status-badges`）直接排在头像正下方**；右侧与头像顶部对齐放置原版 `OrnateHpBar`（`data-hud-hp-wrap`）与 `EnergyDisplay`（`data-hud-energy-wrap`），组件右边缘严格限制在屏幕内。所有状态元素底部都在手牌扇形最高边缘之上、怪物底部在状态组顶部之上。

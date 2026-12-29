# 移动端体验修复、全局设置/全屏与 PWA 设计规格

日期：2026-12-29  
仓库：`https://github.com/heshengtao/opencard`  
域名：`https://eval.superagentparty.com`

## 背景与根因（已通过 Chrome + Playwright 实测复现）

1. **横屏地图不可滚动、不自动定位**
   - `useViewportSize` 中 `isCompact = width < 1024 && !isLandscape`，手机横屏（宽 844–932px）被当成桌面端。
   - `MapScreen` 桌面分支滚动容器 class 为 `lg:overflow-auto`，在宽度 `<1024px` 时 `overflow-y: visible`（实测 `scrollHeight=1693, clientHeight=348, scrollTop=0`，触摸滑动后 `scrollTop` 仍为 `0`），`scrollTo` 完全无效。
   - 原自动定位在非紧凑分支聚焦 `floor + 1` 的平均 `y` 坐标，且 `behavior: 'smooth'` 在挂载/旋转时不可靠。
2. **横屏战斗敌人比例失真、意图与血条间距过大**
   - 手机横屏走桌面布局，但并未真正使用 `FitStage`，而是零散给 HP 块加 `scale(max(0.64, desktopUiScale))`（`transform-origin: 50% 100%` 且不缩小布局盒高度，在血条上方顶出空白）、意图徽章/特性徽章不缩放、精灵 `maxHeight` 另算、敌人容器无 `bottom` 约束，矮横屏下精灵沉到手牌与玩家血条附近。
3. **设置入口不全、缺少全屏开关与 PWA**
   - 目前只有 Home、Map、Battle 能打开 `SettingsModal`；Reward、RunTopBar 下的 Shop/Camp/Event/Checkpoint/Treasure、模式选择、角色选择、知识库、排行榜、联机大厅、结算页均无设置入口。
   - 无全屏切换、无 PWA manifest / Service Worker / 图标 / iOS 主屏全屏 meta。

## 用户已确认的决策

1. **DeepSeek 娘台词**改为：`今天服务器一点也不繁忙——因为所有算力都被我偷偷拿来想你啦～！`
   - 英文同步更新（`src/i18n/contentEn.ts`）。
2. **手机横屏战斗**：保留桌面构图（左侧全身立绘、桌面顶栏、桌面四角坞站），采用**整个舞台统一等比缩放**；敌人立绘与意图/血条作为一个整体等比缩放并位于手牌区上方。
3. **主界面右上角 GitHub 按钮**：跳转 `https://github.com/heshengtao/opencard`，文字「去GitHub提issue和PR」，带 GitHub 图标，新标签页打开（`rel="noopener noreferrer"`）。替换 Home 桌面与紧凑布局右上角的 `EVAL ∞ // LOCAL` 版本徽章。Home 保留原有 `04 系统设置` 导航卡作为设置入口（不再额外加同名 `aria-label` 的齿轮，避免 `getByRole('button', { name: /系统设置/ })` 严格模式冲突）。
4. **一并实现完整 PWA**，并在设置弹窗加入全屏开关与安装引导/一键安装。

## 平台事实约束

- **Android Chrome / 桌面 Chrome/Edge**：Fullscreen API（`document.documentElement.requestFullscreen`）可直接隐藏地址栏与浏览器标签栏；安装 PWA 后 manifest 的 `display_override: ["fullscreen", "standalone"]`（`display` 回退为 `"standalone"`）使桌面图标打开即为无浏览器 UI 的独立窗口。
- **iPhone Safari**：不支持网页内 Fullscreen API 隐藏地址栏。必须提供清晰的安装引导（「分享 → 添加到主屏幕」）；配置 `apple-mobile-web-app-capable=yes`、`apple-mobile-web-app-status-bar-style=black-translucent`、`apple-touch-icon` 后，从主屏幕图标打开的 PWA 是无 Safari 地址栏/标签栏的全屏独立窗口。
- **Service Worker 缓存边界**：仅处理同源 `GET`；导航请求 network-first（离线回退缓存的 `/index.html`）；`/assets/`、`/assets-m/`、`/icons/`、`/manifest.webmanifest` 使用 stale-while-revalidate 并做缓存条目上限裁剪；**绝不拦截/缓存 `/api/`**（排行榜、GitHub OAuth、联机房间与 WebSocket `/api/coop/rooms/*/ws`）及非 GET 请求。仅在生产构建（`import.meta.env.PROD`）注册 SW，避免影响开发 HMR。

## 详细设计

### 1. 战斗舞台整体等比缩放（`BattleScreen` + `src/ui/mobileLayout.ts`）

- 纯函数 `computeBattleStageMetrics(viewportW, viewportH, isCompact, refWidth = 1024, refHeight = 720)`：
  - `isCompact`（竖屏 `<1024`）：`scale = 1, width = viewportW, height = viewportH, isScaled = false`。
  - 非紧凑：`scale = min(1, viewportW / refWidth, viewportH / refHeight)`，`width = viewportW / scale`，`height = viewportH / scale`，`isScaled = scale < 0.999`。
  - 保证舞台布局坐标系 `width >= 1024` 且 `height >= 720`，同时 `width * scale === viewportW`、`height * scale === viewportH` —— **铺满屏幕无黑边，且缩放严格等比（无拉伸）**。普通桌面（≥1024 且高 ≥720）`scale === 1`，像素级保持现状。
- DOM 结构：`.battle-root`（不加 transform）保持视口坐标系；内部新增 `<div data-battle-stage="true">`（`position:absolute; left:0; top:0; width:${stageW}px; height:${stageH}px; transformOrigin:'0 0'; transform: scale(...)`）包裹舞台元素（顶栏、紧凑遗物条、英雄立绘、敌人容器、状态条、施法区标记、坞站、玩家 HUD、手牌扇、联机队友状态卡等）。
- 弹窗与特效（`flyingCards`、`transferCards`、`turnBanner`、拖拽箭头 SVG、`CoopCardQueue`、牌堆弹窗、地图预览、抉择弹窗、`RelicsModal`）放在舞台 wrapper **之外**，作为 `.battle-root` 直接子元素，全部维持视口屏幕坐标（`position: fixed` 正常工作）。`SettingsModal` 改为全局 Provider 渲染（portal 到 `document.body`）。
- 舞台内部布局计算使用 `layoutW = stage.width`、`layoutH = stage.height`（替代原先 `viewportW/viewportH` 计算的桌面分支值）：
  - 移除桌面 HP 块与 HUD 上的零散 `transform: scale(...)` 和 `desktopUiScale` 计算（`desktopUiScale` 与 `dockScale` 在舞台内恒为 1），让意图徽章、血条、名字、特性徽章、精灵处于同一个未缩放的 `flex flex-col items-center` 列中，由舞台统一 `scale(stage.scale)`。
  - 所有 `vw/vh` 类尺寸（如英雄 `w-[32vw]`、`h-[53vh]`）改为基于 `layoutW/layoutH` 显式计算的 px（保证 `scale=1` 时与原桌面一致，舞台内不受浏览器真实视口单位干扰）。
  - 纯函数 `computeBattleEnemyLayout(...)` 根据可用纵向空间（顶栏下方到手牌扇视觉最高点上方）计算敌人容器 `top/bottom`、槽位宽 `slotWidthPx`（固定槽宽，死亡时宽度不变，避免死亡抖动位移）、列数/行数、`rowGapPx` 和 `spriteMaxH`，保证任何敌人数量与特性徽章数下都不溢出顶栏或压到手牌。敌人行对齐到底部（`content-end items-end`），紧贴手牌区上方。
- 屏幕坐标与舞台坐标换算（设 `s = stage.scale`）：
  - `getBoundingClientRect()` 与 `e.clientX/clientY` 都是屏幕坐标 -> `useBattleCardInteraction` 的敌人命中、磁吸、手牌区判定（`handZoneRef.getBoundingClientRect()`）无需修改。
  - `getHandVisualTop`：`r.bottom - fanVisualTopRef.current`，其中 `fanVisualTopRef.current = fanLayout.visualTopFromBottom * s`（转换为屏幕 px）。
  - 出牌箭头 `arrowGeo`（屏幕坐标）：`anchorX = handRect.left + handRect.width/2 + activeHandPos.x * s`，`anchorBottomY = handRect.bottom - activeHandPos.bottom * s`，卡高乘 `s`；拖拽位移使用屏幕位移 `mScreen`（`desktopCardMotion` 原公式）。
  - 卡牌 CSS `translate3d`（舞台内部）：使用 `mStage = { dx: mScreen.dx / s, ty: mScreen.ty / s }`，屏幕实际位移即为 `mScreen`，实现 1:1 跟手。
  - 长按放大检查（`isTouchPressZoom`）：先在屏幕坐标系算出目标缩放与位移，再将平移量除以 `s` 写入舞台内 CSS `translate3d`。

### 2. 地图修复（`MapScreen.tsx` + `computeMapScrollTarget`）

- `MapScreen` 内部以 `width < 1024` 作为紧凑地图断点（覆盖手机横屏与竖屏；平板/桌面 `>=1024` 走桌面侧栏布局）。
  - 手机横屏因此获得 50px 紧凑顶栏（含设置齿轮）+ 58px 紧凑底部干员 Dock（`data-map-mobile-dock`），与 `verify-mobile.mjs` 中 `vp.width < 1024` 需显示 `mobileDock` 的既有契约一致。
- 滚动容器（`data-scroll-region="map"`）所有分支统一具备：`overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y`（并加 `game-scroll` 获得 `-webkit-overflow-scrolling: touch`），确保任何宽度下容器自身可纵向滚动且支持手指滑动。
- 纯函数 `computeMapScrollTarget({ nodeContentCenterY, clientHeight, scrollHeight, ratio = 0.56 })`：`target = nodeContentCenterY - clientHeight * ratio`，夹在 `[0, max(0, scrollHeight - clientHeight)]`。
- 自动定位 focus 节点优先级：`run.currentNodeId` 对应节点（玩家当前所在节点）→ 00 层起点节点 → 下一层可选节点。
  - 使用舞台拓扑 `offsetTop + (node.y / 100) * activeCanvasH` 计算节点内容坐标（不受平滑滚动中间帧 `getBoundingClientRect` 干扰），`scrollTo({ top, behavior: 'auto' })` 立即落位。
  - 依赖包含 `width, height, isCompact`：竖屏旋转为横屏、进出全屏时都会重新定位到玩家当前节点，并暴露 `data-map-focus-node={focusNode.id}` 便于测试断言。

### 3. 全局唯一设置弹窗与全界面入口

- 新增 `src/components/SettingsContext.tsx`：
  - `SettingsModalProvider` 包裹 `App` 内的 Studio 与 `GameApp` 全部内容，持有 `isOpen`、`runInfo`（由 `GameApp` 通过 `setSettingsRunInfo` 同步当前可管理的 `run` 及 `onReturnHome`/`onRestartRun`），在 Provider 内统一渲染唯一的 `<SettingsModal>`（portal 到 body，`z-[90]`）。
  - `useSettingsModal()` 返回 `{ isOpen, openSettings, closeSettings }`。
- `BattleScreen` 删除本地 `<SettingsModal>` 渲染，`showSettings` 改为绑定 `useSettingsModal()` 的 `isOpen`（保留原有暂停出牌手势的 `useEffect` 行为），顶栏设置齿轮继续工作。
- 新增通用小按钮 `src/components/SettingsButton.tsx`（`ArkFrame` 切角齿轮，`data-settings-btn="true"`，点击 `openSettings`）放置于：
  - `RunTopBar`（紧凑与桌面右端各一个）→ 自动覆盖 Shop、Camp、Event、Checkpoint、Treasure，以及地图预览入口所在的场景。
  - `ModeSelectScreen`、`CoopLobbyScreen`、`LeaderboardScreen` 顶栏右端（与 `IdentityBar` 包在一个 flex 容器中）。
  - `KnowledgeBaseScreen` 顶栏右端；`CharacterSelectScreen` 共享的 `topHeader` 右端。
  - `RewardModal`（两种 return 根节点内右上角 `absolute right-3 top-3`）、`RunEndScreen`（根节点内右上角 `absolute right-3 top-3`）。
  - `MapScreen` 的 `onOpenSettings` 未传时默认回退到 `useSettingsModal().openSettings`（覆盖 `RunTopBar` 内嵌地图预览、`CoopSessionView` 地图、`Studio` 地图等）。
  - `CoopSessionView` 连接中页面右上角加 `<SettingsButton />`。
  - `HomeScreen` 使用原有 `04 系统设置` 卡片（调用 `onOpenSettings` → `openSettings`），`MapScreen` 与 `BattleScreen` 顶栏已有设置齿轮。
- `SettingsModal` 结构升级：
  - 面板根节点（`data-modal="settings"`）限制 `max-height: calc(100dvh - 28px)`，内部 `flex flex-col`：标题与关闭按钮 `shrink-0` 固定、中部（语言 + 全屏/安装 + 存档快照）`flex-1 min-h-0 overflow-y-auto`、底部动作按钮（继续/返回封面/放弃）`shrink-0` 固定。
  - 这样既保证矮横屏也能一键关闭/继续游戏，又保证 `FitStage` 外层面板高度不超过视口（通过现有 E2E 的 `backdropScrollH <= vh + 2` 断言）。

### 4. 全屏开关与 PWA 安装引导（`src/ui/fullscreen.ts`、`src/ui/pwa.ts`、`SettingsModal`）

- `src/ui/fullscreen.ts`（纯函数 + 薄封装，node 环境可单测）：
  - `isStandaloneDisplay(win, nav)`、`getFullscreenElement(doc)`、`supportsFullscreenApi(doc)`、`toggleFullscreen(doc)`（支持标准 API 与 `webkit` 前缀回退，`navigationUI: 'hide'` 不支持时无参重试，Promise reject 时抛出中文可读错误供 UI 展示提示）。
- `src/ui/pwa.ts`：
  - `detectClientPlatform(userAgent, maxTouchPoints)` → `'ios' | 'android' | 'desktop'`（iPad 触屏 UA 判为 iOS）。
  - `beforeinstallprompt` 全局捕获与订阅（在 `main.tsx` 中于渲染前调用 `initPwaInstallCapture()` 捕获早期事件），提供 `promptPwaInstall()` 与订阅 hook `usePwaInstallPrompt()`；`registerServiceWorker()` 仅在 `import.meta.env.PROD` 与 `'serviceWorker' in navigator` 时注册 `/sw.js`。
- `SettingsModal` 新增「全屏与安装」区块（`data-fullscreen-toggle`、`data-pwa-install-section`）：
  - 全屏按钮：显示当前状态（已开启 / 未开启 / 已在独立窗口运行），点击切换；不支持 API 时展示当前平台对应的安装提示文案。
  - PWA 安装区：
    - 已是 standalone 模式：显示「已以全屏独立窗口运行」状态。
    - 有 `beforeinstallprompt`：显示「安装到桌面 / 主屏幕」按钮直接触发系统安装弹窗。
    - 无 prompt 时：iOS 显示 Safari「分享 → 添加到主屏幕」步骤说明；其他平台显示浏览器菜单/地址栏安装图标说明。
  - 新增文案全部走 `src/i18n/ui.ts`（`UIMessages.settings` 接口 + zh + en 三处同步）。

### 5. PWA 文件与图标

- `public/manifest.webmanifest`：`name: "无限盲测 · EVAL ∞"`、`short_name: "无限盲测"`、`start_url: "/"`、`scope: "/"`、`display: "standalone"`、`display_override: ["fullscreen", "standalone"]`、`orientation: "any"`、`background_color: "#F5EFE0"`、`theme_color: "#F5EFE0"`、`icons` 含 192/512 `any` 与 192/512 `maskable`。
- 图标生成（Pillow 4x 超采样抗锯齿绘制，风格与 favicon 一致：深黑 `#181A1F` 底、几何黄色 `#F0BE00` 三角与白色/黄色细节）：
  - `public/icons/icon-192.png`、`icon-512.png`
  - `public/icons/icon-maskable-192.png`、`icon-maskable-512.png`（安全区内缩）
  - `public/icons/apple-touch-icon.png`（180×180）
- `index.html` 增加 `manifest`、`theme-color`、`mobile-web-app-capable`、`apple-mobile-web-app-capable`、`apple-mobile-web-app-status-bar-style`、`apple-mobile-web-app-title`、`apple-touch-icon`。
- `public/sw.js`：纯 JS Service Worker（安装时尽力缓存壳资源、`skipWaiting`；激活清理旧版本缓存、`clients.claim()`；fetch 按上述缓存边界处理，运行时缓存上限裁剪）。
- `public/_headers`：确认 `/manifest.webmanifest` 与 `/sw.js` 不被长缓存（`/assets/index-*` 的 immutable 规则只匹配带 hash 的 JS/CSS，不影响根路径 `sw.js`；可显式为 `/sw.js` 与 `/manifest.webmanifest` 设置 `Cache-Control: no-cache` 或短缓存，保证更新及时）。

## 测试与验收

1. Vitest 单测（TDD：先写测试看失败，再实现）：
   - `computeBattleStageMetrics`（桌面 scale=1、手机横屏铺满无黑边且严格等比、矮横屏）。
   - `computeBattleEnemyLayout`（小高度/多敌人/BOSS 下 spriteMaxH ≥ 最小值，容器底在手牌上方，槽位宽固定）。
   - `computeMapScrollTarget`（夹在可滚范围内、当前节点落在视口目标比例处）。
   - `fullscreen.ts` 纯函数（standalone 检测、API 支持检测、`webkit` 回退）。
   - `pwa.ts` 平台识别（iPhone、iPad 触屏、Android、桌面）。
   - Home GitHub 按钮 SSR 渲染测试（href、target、rel、文字、`Github` SVG）。
2. 新增 Playwright 真实浏览器验收脚本 `scripts/verify-mobile-ux-pwa.mjs`（临时 Vite dev server 用于 UI 测试；`npm run build` + `vite preview` 用于 PWA 测试）：
   - Home 新台词与 GitHub 按钮在桌面/竖屏/横屏可见且属性正确。
   - 横屏地图：`overflowY: auto`、加载/横竖屏切换自动定位到玩家当前节点（当前节点落在滚动容器可视区内）、CDP 真实触摸滑动改变 `scrollTop` 且顶栏不动。
   - 横屏战斗：`data-battle-stage` 矩阵 scaleX=scaleY=s 且平移为 0；每个敌人意图底紧贴血条顶、精灵底在手牌上方；1440×900 桌面正常；在 844×390 与 915×327 下触摸/鼠标拖牌到敌人能正常出牌（验证坐标换算！）。
   - 所有界面均能找到设置按钮并打开含全屏开关的设置弹窗，弹窗在 390×844 与 844×390 下完整落在视口内。
   - 生产预览下：manifest/icons 200 且类型正确；SW 激活并控制页面；断网刷新仍能从缓存加载游戏；`/api/` 不被 SW 缓存。
3. 回归验证：
   - `npm test`（现有 103 项单测 + 新增单测全绿）。
   - `npm run build`（`tsc -b` 严格无 unused 报错 + Vite 构建通过）。
   - `scripts/verify-mobile.mjs`：对比基线（19 项既有失败），不新增失败；其中横屏地图滚动测试应从 FAIL 转为 PASS；与“横屏必须紧凑头像 HUD”这一旧横屏契约绑定的断言按用户已确认的“横屏桌面构图整体缩放”设计同步更新为更强的新契约检查（验证桌面立绘存在、舞台严格等比缩放、敌人与手牌不重叠）。

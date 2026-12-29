# 统一卡牌选择界面设计说明

## 目标

把非战斗牌库/候选选牌入口统一为战利品（`RewardModal`）视觉风格的全屏跳转选牌页，支持单选/多选、显式确认后生效返回原界面、取消后无副作用返回原界面；把战斗中的选牌效果改成半透明遮罩上的同风格选牌层，保留战场可见。

## 已确认范围

- **全屏跳转选牌页（`variant="page"`）**：
  1. 微调站 `提示词微调`（升级牌库中 1 张未精炼牌）。
  2. 微调站 `剪枝`（删除牌库中 1 张牌，扣 8 点生命）。
  3. 微调站 `LORA 微调`（从 3 张候选新卡中选 1 张加入牌库）。
  4. 开源集市 `权重清理站`（支付金币永久移除牌库中 1 张牌）。
- **半透明遮罩选牌层（`variant="overlay"`）**：
  - 战斗内 `battle.pendingHandChoice`（目前为 `archive_any` 多选手牌归档效果），复用同一选牌组件与视觉语言。
- **不在范围内（明确保持不变）**：
  - 事件中的随机精炼/删牌/重铸/复制/随机获得新卡保持原有随机结算逻辑与文案，不新增事件选牌流程。
  - 纯查看性质的牌库/抽牌堆/弃牌堆/归档堆弹窗 `DeckModal`（无 `onSelectCard`）保持弹窗不变。
  - 不改 `run.phase`、`RunState` 结构或引擎存档 schema（仍为 `version: 4`）。

## 交互契约

### 通用选择规则（纯函数 `src/ui/cardSelection.ts`）

- `SelectionBounds = { min: number; max: number }`，由 `normalizeSelectionBounds({ min?, max })` 规范化：`max = max(0, floor(max))`，`min = clamp(floor(min ?? 0), 0, max)`。
- 单选（`max === 1`）采用单选替换语义：点未选卡牌替换当前选中为 `[id]`，再次点已选卡牌取消选中为 `[]`。
- 多选（`max > 1`）点未选卡牌追加到末尾；达到 `max` 上限后忽略新的加选；点已选卡牌移除该项，保留其余项的先后顺序。
- `canConfirmSelection(count, bounds)` 仅在 `min <= count <= max` 时返回 `true`（未选满 `min` 或空选时确认按钮禁用，不允许点牌即生效）。
- `pruneSelectionToAvailable(selected, availableIds, bounds)` 剔除已不在候选集中的 id 并截断到 `max`，防止过滤或手牌变化后引用失效。

### 全屏跳转页（微调站、商店）

- 在 `CampScreen` / `ShopScreen` 内用本地状态控制是否渲染 `<CardSelectView variant="page">` 替换原屏幕整页内容（保持在所有 hooks 之后 return）。单人和联机 `CoopSessionView` 节点共用组件，自动生效。
- **选择中**：`run`（牌组、HP、金币、`campDone`、`shop.purgeUsed`、`rngState`）完全不变，因此本地 `localStorage` 自动存档内容也不变；提供牌型筛选胶囊过滤显示，筛选不会清空已选 id。
- **取消**：直接清空本地选牌状态并返回原界面，不调用任何引擎回调；支持 `Esc` 取消（若全局设置弹窗打开则只关设置）。返回微调站后 4 个方案可重新任意选择。
- **确认**：达到 `min` 后点击 `确认选择`，仅调用一次原有回调（`onUpgrade` / `onPrune` / `onDraft` / `onPurgeCard`）并在同一批更新中关闭选牌页，回到原界面展示结果（微调站 `donePanel`，商店更新后的货架）。
- LoRA 候选卡以 `${index}:${defId}` 作为唯一选中 key，确认时映射回真实 `defId` 传给 `onDraft`，绝不把展示用临时 uid 当成牌库 uid。

### 战斗半透明遮罩选牌层

- 替换 `BattleScreen` 底部的 `data-modal="hand-choice"` 弹窗为 `CardSelectView` `variant="overlay"`。
- 外层 `fixed inset-0` 覆盖全屏并拦截底层点击（防止误打出手牌），背景 `bg-[#181A1F]/42`，让角色、敌人血条/意图、底部 HUD 隐约可见；`[data-screen="battle"]` 继续在 DOM 中挂载在底层。
- 面板为半透明奶油底（约 90% 不透明度）+ 顶部黄黑条 + 2px 深色切角边框，战利品风格页眉（黄三角 + `ui.battle.archiveChoiceTitle` + `已选 n / max` 徽章）、中部手牌网格（桌面单行最多 6 张、竖屏每行 3 张，按可用宽高自适应 scale 不溢出）。
- 选中态：**黄色四角框 + 上浮 + 右上角小勾徽章**，左上角绝不放方形数字 `1`/`2` 角标（保留卡牌自身费用框）。
- 多选上限取自 `choice.max`（`choice.max <= 0` 视为当前手牌数上限），按钮为 `清空`（多选时显示，未选时禁用）、`取消`（调用 `onResolveHandChoice([])`，等价于原「跳过不归档」：不触发归档、不撤销已打出并扣费的来源牌，直接回到战斗）、`确认选择`（调用 `onResolveHandChoice(selectedIds)` 按选择归档结算并回到战斗）。点击遮罩空白不触发跳过，避免误触。

## 视觉对齐（战利品风格）

复用与 `RewardModal` 一致的视觉元素：36px/32px 米色网格、左上灰色直角三角、右下黄色直角三角、四角十字定位线、黄三角页眉、黄色计数胶囊、切角 `ArkFrame` 按钮（取消石板蓝灰 `#5C6D82`、清空浅米色 `#E5DFD0`、确认青绿 `#0D9488`，禁用态 `#D6D3C9`）。不修改 `RewardModal.tsx` 内部结构以免引起回归。

## 验收标准

1. 纯函数单测覆盖单选替换、多选上限、min/max 确认门禁、失效 id 清理，按红绿 TDD 编写。
2. 真实浏览器端到端：微调站升级/剪枝/LoRA 与商店删牌均进入 `[data-screen="card-select"]` 且无旧弹窗；选中未确认时本地存档完全不变；取消后状态逐项不变且能改选其他微调方案；确认后精确按所选牌生效并返回原界面。
3. 战斗中真实打出 `ds_fuse_breaker`（至多归档 2 张，每张 +4 护甲）触发遮罩页：底层战斗可见且在 DOM 中、选中牌无左上角数字方块；取消后手牌数与护甲不变（仅保留来源牌本身已结算效果）并回到战斗；再次触发后选 2 张确认，2 张牌进入归档堆、护甲按预期增加、选牌层关闭。
4. `npm run build`、`npm test`、官方 `verify-mobile-ux-pwa.mjs` 与更新后的 `verify-mobile.mjs` 全部通过。

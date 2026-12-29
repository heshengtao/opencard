# 检查点奇遇全量重做设计说明

> 状态：**待用户审表确认**（v2.1 平衡、通用性与删牌代价铁律修订版；本文档只落方案，不改代码；确认后按第 9 节分批实施）。
> 日期：2026-12-29
> 关联文档：[统一卡牌选择界面设计说明](./2026-12-29-card-select-page-design.md)

## 0. v2.1 修订摘要

相对 v1/v2，本版针对真实卡池、战斗规则、联机共享状态、不重复性审计以及**构筑游戏删牌代价铁律**做了以下关键修订：

1. **修复 5 处结合真实数据会翻车的设计**：
   - `s2_fp4_blood`：基础费用 ≥3 的全卡池牌仅 2 张，改为基础费用 ≥2 且对未来新入库牌生效的常驻规则。
   - `s1_scale_shift`：原版在 Act 1 全 1 费初始牌库下选了即毁档，重做为正向重炮增益「参数尺度增益」。
   - `s3_pretrain_lock`：避免把 2 费神话卡改成 4 费「系统」死牌，改为保持原费 + 赋予「系统」，代价改为最大生命 -10 与病毒「首帧延迟蠕虫」。
   - `a1_autoregressive`：修复回合初抽牌前手牌恒为 0 的时机 bug，改为按**上一回合结束弃牌前剩余手牌数**结算。
   - 补回 **开源布道者（FOSS-89）** 的 2 张神话卡交付（`f3_open_mythic`），实现 **14 / 14 神话卡全覆盖**。
2. **消除隐性多牌/0 费流偏向与重复撞车**：
   - `s3_emergence_phase` 改为跨回合累计第 12 张牌；`a3_bounded_decode` 改为每回合每第 3 张牌；`a2_thread_lock` 上限收紧至 4 张；移除重复的干扰牌 0 费与首牌复制条。
   - 打破「首牌超模」「回合末留牌」「精炼且永久 -1 费」「Boss 级卡池奖励」几组内部撞车。
   - 盘活既有全英雄通用机制：**四象元素反应**（`a2_multimodal_fusion`、`b2_gradient_revenge`）、**反击**（`g1_thick_shape`）、**大地图事件路线**（`f1_hackathon`）、**关键词附魔**（`g1_spirit_stone`）。
3. **平衡性配平**：
   - 收敛超模项（`g1_thick_shape`、`a1_full_attention`、`b1_last_relay`、`t3_turn_limit_oath`、`f3_compute_tithe`、`b2_overflow_nuke`）。
   - 修复前中后期割裂与偏弱项（`g3_titan_go` 改为相对 8 杀计数、`t1_tape_order` 均衡起手+首洗牌奖励、`a1_self_attention` 增加同名检索、`g2_handicap` 无甲兜底、`b2_loss_inversion` 放宽至 70% 血量并移除双惩罚、`s1_moore` 改为指数节奏、`t1_undecidable_prune` 与 `f2_pr_storm` 增强质变）。
4. **补充联机（Co-op）兼容规则**：共享地图/共享战斗下不兼容的 3 条（`g2_map_mcts`、`b3_checkpoint_restore`、`g3_ko_takeback`）在联机模式运行时从候选池过滤，对应槽位仍保留 2 个候选。
5. **明确标杆保留项**：`f3_crowdfund`（全网众筹引擎）保留原有 `-10 最大生命` + 「零和众筹枷锁」病毒代价。
6. **修正删牌代价方向（v2.1 核心修订）**：
   - 明确**构筑游戏删牌铁律**：指定删牌（自选移除）是强正面收益，绝不可作为代价；随机删牌（优先波及非基础/已精炼牌）、锁死未来删牌权限、强制加牌膨胀才是真正的代价。
   - 修正检查点中把“自选删牌”误写为代价的 `t3_incompleteness`、`f2_merge_conflict`，并将 1 槽无代价的 `t1_undecidable_prune` 从“自选删 1～2 张 + 精炼 1～2 张”收敛为“自选删 1 张 + 同类型精炼 1 张”。
   - 同步完成全量 42 个事件（`events.ts` / `contentEn.ts`）的删牌/献祭排查，将 4 处漏标「随机」的高阶献祭文案问题一并纳入实施计划（第 8.2 节）。

## 1. 背景与目标

现有 36 个检查点选项（6 位古代先驱 × 稳健/过载/神话 3 槽 × 每槽 2 候选）被反馈**重复、单调**：神话槽全是“随机 1 张神话卡 + 扣血/金币/塞牌”，稳健槽大量是删牌/升级/发钱/随机普通插件换皮，过载槽出现“给抽牌又砍抽牌”的互扯组合；每槽仅 2 候选，在无基础牌/失去初始插件时还会被过滤成唯一指定。

目标：

1. 重做检查点候选池：**保留 5 个标杆选项原样**（其中 `推倒重构` 只修正金币代价文案），其余 49 条全部新写，总计 **54 条**。
2. 每先驱每槽 **3 个候选**（6 × 3 × 3 = 54），槽内 A/B/C 属于不同机制族；消除“只剩 1 个候选”的过滤坍缩。
3. **所有选项必须对全部英雄通用**——不能依赖任何单个英雄的专属关键词或专属牌，也不能只服务于单一极端的 0 费/多牌流派。
4. 保持现有检查点交互：进入 00 层检查点后三档（稳健/过载/神话）各出一个候选，玩家挑 1 条生效。
5. 彻底清除单调模具：不再有纯随机神话盲盒、纯金币 + 随机普通插件、永久塞垃圾牌（保留标杆 `缩放定律核心` 原有病毒除外）、立刻回当前生命。

## 2. 硬性通用性约束（本版核心修订）

### 2.1 必须遵守

- **只用所有英雄共有的资源与规则**：生命/最大生命、当前生命、算力（能量）、最大算力、卡牌基础费用/当前费用、卡牌类型（攻击/技能/能力/干扰）、卡牌稀有度、精炼(+)、移除、复制、牌库/手牌/抽牌堆/弃牌堆、洗牌、回合数、每回合出牌数、抽牌数、手牌上限、伤害、护甲、护甲穿透、护栏、**反击（Counter）**、金币、奖励选牌、商店（集市）价格、微调站、地图节点。
- **敌方/通用状态只用通用项**：眩晕、暴露、**四象元素与元素反应（过热/冰冻/触电/病毒）**、敌方过载（每次攻击伤害 +N）、敌方护甲。**“注意力”只允许由检查点自身效果施加**（如 `全连接注意力` 的插件效果），不得要求英雄牌库/技能先有注意力来源；`注意力` 的结算规则是通用的（每打出一张牌按敌人当前层数追加伤害）。
- **全英雄实战通用性（杜绝隐性多牌/0 费偏向与 Act 1 死选项）**：不设“单回合第 10 张牌”或“基础费用 ≥3 的现有牌”这类只服务单一流派或空卡池的门槛；所有选项在 Act 1 00 层至 Act 3 00 层均须有明确的正向构筑价值，且不会因初始卡组全为 1 费牌而在 Act 1 选完即崩盘。
- **不依赖初始牌/初始插件**：新 49 条全部无条件进入候选池；`Fork 分支副本` 自选任意非神话牌（不再限定普通/稀有），`本手点金` 自选任意 1 张牌；任何“选牌页”都不会因候选为空而无法继续。
- **不依赖任何英雄专属机制**：不得出现「深思(X)」「开源状态」「服务器繁忙」「白饭」「归档触发」「梯度」「某英雄专属资源」作为生效条件。卡牌本身带有的既有通用关键词（如「系统」「归档」「干扰」「常驻」）只作为卡牌属性或附魔目标存在，不作为检查点插件的英雄专属触发门槛。
- **神话卡来源限定为本先驱的中立神话卡**：`不完备证明`、`双倍上下文蒸馏`、`开源分叉秘卷`、`零样本过拟合`、`预训练权重固化`、`棋圣全谱` 给的都是中立的先驱神话卡，任何英雄可持有，**6 位先驱 14 张神话卡全部可达**；且全部为**自选或固定给**，不再随机盲盒。
- **代价多样**：以规则约束/构筑代价为主，不再堆“最大生命 -X”和“塞噪音/限流阻塞”。
- **构筑代价方向铁律（指定删牌 = 收益，随机删牌 = 代价）**：自选移除卡牌（压缩牌库）属于高价值正面收益，严禁作为 2/3 槽的代价项；若以移牌作为代价，必须为**随机移除**（且优先随机波及非基础牌与已精炼牌，避免在 Act 1 退化为免费压缩基础牌）或附带禁用未来删牌/金币损失等真实代价。
- **检查点绝不立刻回当前生命**：角色到达检查点时已满血，54 条中无任何选项在检查点瞬间回复当前生命。

### 2.2 明确禁止的词条（用于后续 review 与测试断言）

选项的 `benefitTemplate` / `tradeoffText` / 实际引擎条件中不得出现以下依赖：

| 禁止依赖 | 原因 | 本版替代示例 |
| --- | --- | --- |
| 深思 / 慢思考 / 深思门槛 | DeepSeek 专属 | 同费用返还算力、每回合第 3 张起减费 |
| 开源状态 / 开源减费 | DeepSeek 专属机制（“开源”仅可作先驱主题名/风味） | 事件节点赏金、同名入库精炼+赏金、黑客松免费清理 |
| 服务器繁忙 / 繁忙 | DeepSeek 专属衍生牌 | 通用「限流阻塞」临时牌 |
| 白饭 | DeepSeek 专属衍生牌 | 无 |
| 归档触发 / 梯度 | 依赖归档体系 | 掉血换算力抽牌、受击积攒「误差」增伤附魔 |
| 注意力施加加成（需要已有注意力牌） | 依赖特定牌 | 自注意力回路（同名检索+双发） |
| 必须拥有初始牌 / 初始插件 / 某职业牌才能触发 | 英雄或进度依赖 | 自选任意当前牌、无条件被动 |
| 单回合 ≥10 张牌 / 仅限 ≥3 费卡池的门槛 | 隐性单流派偏向 / 空卡池死选项 | 跨回合累计 12 张牌、基础费用 ≥2 全覆盖 |

> 说明：以 `梯度爆炸`、`反向传播重写`、`开源分叉宇宙` 等**既有中立神话卡名**作为可选奖励是允许的（它们本来就是所有英雄可获取的中立牌）；若后续要将 `开源分叉宇宙` 卡牌本身的“开源”词条解耦为通用减费，可在独立卡牌调整批次中处理（见 3.2 节与 10 节）。

## 3. 范围

### 3.1 保留的 5 个标杆（原 ID、原槽位、原机制）

| 先驱 | ID | 名称 | 备注 |
| --- | --- | --- | --- |
| 图灵 2 槽 | `t2_cold_start_1hp` | 停机冷启动 | 原样；写清“进入普通战斗节点时消耗 1 次充能” |
| 图灵 2 槽 | `t2_rewrite_basics` | 推倒重构 | 机制原样；**代价文案改为「清空全部当前金币，并失去 8 点生命」**（引擎本就 `gold = 0`） |
| 图灵 3 槽 | `t3_axiom_draft` | 极简公理核心 | 原样 |
| 开源 3 槽 | `f3_crowdfund` | 全网众筹引擎 | 原样；**保留原有 `-10 最大生命` + 「零和众筹枷锁」病毒代价**（战后永久免费重采样会大幅削弱“跳过无金币”约束，且每场 +25 金币经济滚雪球极强，需保留生命上限代价平衡） |
| 缩放 3 槽 | `s3_scaling_law_pact` | 缩放定律核心 | 原样 |

### 3.2 不在本次范围

- 不改检查点进入规则（每章 00 层、先驱轮换与未访问优先）、不改地图基础结构、不改事件/商店/微调站基础玩法。
- 不改英雄池与英雄机制。
- 不修改神话卡文本/效果（`开源分叉宇宙` 卡牌自身的“开源”词条如需解耦为通用减费，将在独立卡牌批次处理）与既有插件数值。
- 已完成的「章节过关回满生命 + `b1_loss_calibration` 反向梯度预热」改动保持不动（但见 8 节旧存档/测试协调：`b1_loss_calibration` 将不在新的 54 条池中）。

## 4. 完整 54 条方案（v2.1）

> 记号：
> **D1** 插件声明式 `powers` 合并（排除已耗尽插件）+ 新通用数值槽 `allCardsCostDelta` / `lateTurnDiscount` / `baseDrawDelta` / `heavyCardPowerPct` / `heavyBaseCostToOne`；
> **D2** 卡牌实例 `costDelta` / `forceInnate`（游戏内「系统」）；
> **D3** `runCounters`（含相对击杀 `titanKills` 等）/ `retrySnapshot`；
> **K1** 通用充能契约（按胜利/进入普通战扣次）；**K2** 牌序、抽牌节奏与战斗内临时牌；**K3** 费用/出牌/抽牌上限；**K4** 出牌/伤害/状态/元素/反击钩子；**K5** 阈值触发；**K6** 回合/地图/重开/按钮；**K7** 奖励与经济。
> 数值均为 v2.1 配平值，审表时可微调。

### 4.1 图灵初火 TURING-0（3 标杆 + 6 全新）

| 槽·候选 | 名称（ID） | 收益（通用机制） | 代价 / 限制 | 钩子 |
| --- | --- | --- | --- | --- |
| 1·A | 递归公理 `t1_recursive_axiom` | 插件「递归公理」：每回合你打出的牌若与上一张牌基础费用相同，该牌返还 1 点算力（每回合最多 2 次） | 无 | K4 `sameCostRefund`（复用现成 `lastCardBaseCostThisTurn`） |
| 1·B | 确定性磁带 `t1_tape_order` | 插件「确定性磁带」：每场战斗第 1 回合起手牌优先均衡抽取（至少 2 张攻击牌与 2 张技能牌，不足则正常补齐），且每场战斗首次洗牌时额外抽 1 张牌并获得 1 点算力 | 无 | K2 `balancedOpening` + `firstShuffleBonus` |
| 1·C | 停机裁剪 `t1_undecidable_prune` | 选牌页：自选移除牌库中 1 张牌，并随机精炼(+) 牌库中 1 张与它同类型且未升级的牌 | 无（取消回三选一） | 选牌页 + 同类型精炼 |
| 2·A | 停机冷启动 `t2_cold_start_1hp`【标杆】 | 插件（3 次）：接下来 3 场普通战斗，所有敌人初始生命变为 1 | 最大生命 -8 | K1 迁移 |
| 2·B | 推倒重构 `t2_rewrite_basics`【标杆·改文案】 | 牌库所有「基础」牌重铸为随机稀有/史诗职业牌（保留精炼状态） | 清空全部当前金币，并失去 8 点生命 | 原 `transformCards` |
| 2·C | 零值不动点 `t2_zero_fixed_point` | 4 场充能契约（胜利扣次）：每打 1 张 0 费牌获得 4 护甲；每累计打出 2 张 0 费牌抽 1 张牌 | 契约期间：原始基础费用 ≥2 的牌算力消耗 +1 | D1 + K1 + K3 `baseCostMin2CostUp` |
| 3·A | 极简公理核心 `t3_axiom_draft`【标杆】 | 插件：战后选牌数 +1，奖励新牌自动精炼(+) | 感染病毒「集市封禁」：集市无法购买卡牌和礼品卡 | 原样 |
| 3·B | 不完备证明 `t3_incompleteness` | 选牌页：从图灵 3 张神话卡中自选 1 张加入牌库 | 随机永久移除牌库中 2 张非神话牌（优先随机波及非基础牌与已精炼牌）；并感染病毒「公理残缺」：本局禁用开源集市清理与微调站剪枝 | 选牌页 + 优先高阶随机删牌 + 病毒 `virus_purge_ban` |
| 3·C | 限时停机契约 `t3_turn_limit_oath` | 本局规则：普通战斗第 4 回合（含）内、精英/首领战斗第 6 回合（含）内获胜时，本场奖励选牌按 Boss 级卡池抽取并额外 +35 金币 | 超过上述回合数仍未结束战斗：此后每个敌方回合结束时，所有存活敌人过载 +3 | K5 回合阈值 + K7 |

### 4.2 注意力始祖 ATTN-17（9 全新）

| 槽·候选 | 名称（ID） | 收益（通用机制） | 代价 / 限制 | 钩子 |
| --- | --- | --- | --- | --- |
| 1·A | 自注意力回路 `a1_self_attention` | 插件：每回合你打出的第 1 张牌，若抽牌堆中存在同名牌，立刻将其 1 张抽入手牌；每回合你打出的牌若与上一张牌同名（同卡牌 ID），该牌触发两次（每回合最多 1 次） | 无 | K2 `selfAttentionFetch` + K4 `selfNameDouble` |
| 1·B | 全连接注意力 `a1_full_attention` | 插件：每回合你打出的前 3 张牌，均对所有敌人施加 注意力(1)（每回合最多施加 3 次） | 无 | K4 `attentionOnPlayCap:3` |
| 1·C | 自回归解码器 `a1_autoregressive` | 插件：按**上一回合结束弃牌前剩余的手牌数**决定本回合抽牌：若上回合末余牌 ≤1 张，本回合额外抽 2 张；若 ≥4 张，本回合少抽 1 张（第 1 回合正常抽牌） | 无 | K2 `autoregressiveDraw`（记录上回合弃牌前余牌） |
| 2·A | 多线程锁频 `a2_thread_lock` | 插件：每回合第 1 张牌触发两次 | 每回合最多打出 4 张牌 | D1 + K3 `maxCardsPerTurn:4` |
| 2·B | 多模态融合头 `a2_multimodal_fusion` | 插件：每回合你打出的第 1 张攻击牌，对目标随机施加 1 层四象元素（过热/冰冻/触电/病毒）；每当你触发一次元素反应，抽 1 张牌并对所有敌人造成 8 点伤害 | 战后选牌数 -1（三选一变二选一） | K4 `firstAttackRandomElement` + `onElementReactionDrawAoE` + K7 `rewardChoiceDelta:-1` |
| 2·C | 多头散射矩阵 `a2_scatter_matrix` | 插件：单体攻击牌命中主目标时，对其余存活敌人造成该次伤害 50% 的溅射 | 最大生命 -5；每场战斗开始时自身获得触电(1)（下次获得护甲减半） | K4 `splashSinglePct:50` + 玩家元素 |
| 3·A | 受限解码窗口 `a3_bounded_decode` | 规则：每回合你打出的每第 3 张牌（第 3、6、9… 张）费用变为 0 且触发两次 | 手牌上限固定为 6；每回合最多抽 5 张牌 | K4 `everyNthCardFreeDouble:3` + K3 |
| 3·B | 双倍上下文蒸馏 `a3_dual_distill` | 选牌页：从注意力 3 张神话卡中自选 2 张加入牌库 | 最大生命 -16；感染病毒「内存溢出」：手牌上限 -2 | 多选选牌页 + D1 |
| 3·C | 流式上下文缓存 `a3_streaming_cache` | 规则：回合结束不弃置手牌（手牌上限 12）；留在手中的牌下回合费用 -1（最低 0） | 每场战斗第 1 回合少抽 2 张；敌方回合结束时所有存活敌人 +2 护甲 | D1 `infiniteContextHandMax:12` + K6 |

### 4.3 开源布道者 FOSS-89（1 标杆 + 8 全新）

| 槽·候选 | 名称（ID） | 收益（通用机制） | 代价 / 限制 | 钩子 |
| --- | --- | --- | --- | --- |
| 1·A | 开源黑客松 `f1_hackathon` | 插件「社区黑客松」：此后每进入 1 个『事件』节点额外获得 +30 金币；且你在集市首次清理卡牌免费 | 无 | K7 `eventNodeBonusGold:30` + `freeShopPurgeAvailable` |
| 1·B | Fork 分支副本 `f1_git_fork` | 选牌页：自选牌库中 1 张非神话牌，加入 1 张其已精炼(+) 且永久费用 -1 的副本 | 无 | 选牌页 + D2 |
| 1·C | 合并审查机制 `f1_code_review` | 规则：此后每张新牌加入牌库时，若牌库已有同名卡，则新牌以已精炼(+) 入库并额外为你提供 +20 金币社区赏金 | 无 | K7 `duplicateReviewBounty` |
| 2·A | PR 合并风暴 `f2_pr_storm` | 4 场充能契约（胜利扣次）：每场战斗开始向抽牌堆洗入 2 张随机已精炼(+) 的稀有/史诗攻击牌（仅本场有效、带归档、费用 -1） | 同时向抽牌堆洗入 1 张「限流阻塞」（仅本场有效） | K1 + K2 临时牌注入 |
| 2·B | GPL 强著佐权 `f2_gpl_copyleft` | 插件「Copyleft 协议」：所有牌算力消耗 -1（最低 0） | 每回合最多打出 4 张牌 | D1 `allCardsCostDelta:-1` + K3 `maxCardsPerTurn:4` |
| 2·C | 分支合并解冲突 `f2_merge_conflict` | 获得 1 张预掷的已精炼(+) 随机史诗或传说职业牌 | 随机永久移除牌库中 2 张非神话牌（优先随机波及非基础牌与已精炼牌），并失去 50 金币 | 预掷高稀有牌 + 优先高阶随机删牌 + 扣金币 |
| 3·A | 全网众筹引擎 `f3_crowdfund`【标杆】 | 插件：战后重采样免费，每场胜利额外 +25 金币 | 最大生命 -10；感染病毒「零和众筹枷锁」：跳过选牌不再得金币 | 原样 |
| 3·B | 开源分叉秘卷 `f3_open_mythic` | 选牌页：从开源 2 张神话卡（`Git Reset --hard` / `开源分叉宇宙`）中自选 1 张以已精炼(+) 状态加入牌库，并立即获得 +60 金币 | 本局战斗胜利掉落金币 -50% | 选牌页 + K7 `rewardGoldMult:0.5` |
| 3·C | 算力供养什一税 `f3_compute_tithe` | 规则：所有战斗战后选牌按高阶卡池（Boss 级稀有度权重）抽取，且每场奖励额外 +1 次免费重采样 | 战后选牌不可跳过（必须选 1 张）；此后每有 1 张新牌加入牌库（任意来源），立即失去 5 点当前生命（最低保留 1） | K7 `rewardBossTier` + `freeExtraReroll` + `noSkipReward` + `hpTaxPerNewCard:5` |

### 4.4 反向传播先驱 BACKPROP-86（9 全新）

| 槽·候选 | 名称（ID） | 收益（通用机制） | 代价 / 限制 | 钩子 |
| --- | --- | --- | --- | --- |
| 1·A | 误差回传引擎 `b1_error_backprop` | 插件：战斗中你每实际失去 5 点生命（护甲吸收后），获得 1 点算力并抽 1 张牌（每回合最多 2 次） | 无（要用实战掉血换） | K4 `damageLossEnergy` |
| 1·B | 反向缓存回放 `b1_last_relay` | 插件：回合结束时，将本回合最后打出的 1 张非能力牌从弃牌堆移至**抽牌堆顶** | 每回合限 1 张 | K6 `recycleLastNonPowerToDrawTop` |
| 1·C | 动量优化 `b1_momentum` | 插件：每回合从第 3 张牌起，后续打出的牌费用 -1（最低 0） | 无（需先打 2 张铺垫） | D1 `lateTurnDiscount:1` |
| 2·A | 溢出反噬矩阵 `b2_overflow_nuke` | 插件：手牌已满时，每多抽 1 张牌（该牌仍弃置），对全体敌人造成 **6** 点伤害 | 手牌上限 -4 | K2 `overflowAoE:6` + 手牌上限惩罚 |
| 2·B | 损失函数反转 `b2_loss_inversion` | 5 场充能契约（胜利扣次）：期间每场战斗首次生命跌至 70%（含）以下时，本回合所有手牌费用变为 0，并对所有敌人施加冰冻(2) | 期间每场战斗开始时，无视护甲失去 5 点生命（最低保留 1） | K1 + K5 + K4 |
| 2·C | 梯度反向爆破 `b2_gradient_revenge` | 插件：战斗中每当你受到敌人攻击（即使被护甲完全格挡），积累 1 层「误差」；你打出的下一张攻击牌消耗全部误差，每层额外造成 +6 点伤害并随机施加 1 层四象元素（仅附加 1 次元素） | 每回合第 1 张牌费用 +1 | K4 `errorStackOnHit` + K3 `firstCardCostUp:1` |
| 3·A | 训练断点重训 `b3_checkpoint_restore` | 本局一次性契约：任意战斗中阵亡时，消耗契约并整场重打该节点（生命/金币/牌库/牌堆回到进入该节点前，敌人满血重开） | 契约存在期间战斗胜利金币 -35%；触发重打并获胜后永久最大生命 -6（**联机模式下不进入候选池**） | D3 `retrySnapshot` + K6 + K7 |
| 3·B | 双相学习率 `b3_biphasic_lr` | 规则：奇数回合【爆炸相】最大算力 +2、攻击牌伤害 +25%；偶数回合【收敛相】手牌不弃置、护甲 100% 保留 | 偶数回合最大算力 -1（最低 1） | K6 按 `battle.turn` 奇偶 |
| 3·C | 零样本过拟合 `b3_overfit_zero` | 选牌页：从反传 2 张神话卡中自选 1 张，永久费用 -1（最低 0） | 感染病毒「过拟合枷锁」：每回合基础抽牌数 -1（5→4） | 选牌页 + D2 + D1 `baseDrawDelta:-1` |

### 4.5 博弈棋圣 ALPHAGO-16（9 全新）

| 槽·候选 | 名称（ID） | 收益（通用机制） | 代价 / 限制 | 钩子 |
| --- | --- | --- | --- | --- |
| 1·A | 棋形厚势 `g1_thick_shape` | 插件：每场战斗第 1 回合开始获得 1 层护栏，且每回合开始获得反击(3)；每当护栏抵消敌人伤害时，对所有敌人造成 8 点伤害 | 无 | D1 现成字段 + K4 |
| 1·B | 叫吃 `g1_atari` | 插件：每场战斗中，每个敌人首次生命低于 50% 时，立即眩晕并获得暴露(2) | 每个敌人每场只触发 1 次 | K4 `atariHalfHp` |
| 1·C | 本手点金 `g1_spirit_stone` | 选牌页：自选牌库中任意 1 张牌，永久精炼(+) 并赋予「系统」（每场战斗必定进入起手手牌） | 无 | 选牌页 + D2 `forceInnate` |
| 2·A | 星阵重算 `g2_map_mcts` | 立即重排当前章节未探索地图；地图页新增「重算星图」按钮 2 次（可手动再重排） | 每重算 1 次（含本次），本局精英敌人最大生命 +8%（可叠加，本局永久；**联机模式下不进入候选池**） | K6 地图重算 + `runCounters` |
| 2·B | 让先·提子棋谱 `g2_handicap` | 插件：每场战斗第 1 回合开始获得 1 层护栏；单体攻击牌命中敌人时，吸取目标最多 6 点护甲归己方（若目标无护甲，改为你获得 4 点护甲） | 每场战斗第 1 回合不能打出攻击牌 | K4 `armorStealOrGain` + K3 `t1AttackLock` |
| 2·C | 脱先 `g2_tenuki` | 战斗内按钮「脱先」（每场 1 次）：立即结束本回合；下回合最大算力 +2、抽牌 +2，且下回合第 1 张牌触发两次 | 放弃本回合剩余行动；敌人照常行动 | K6 按钮 + 回合开始加成 |
| 3·A | 劫争回提 `g3_ko_takeback` | 战斗内按钮「悔棋」（每场 1 次）：把整场战斗完整回滚到本回合开始时的快照 | 本局集市所有商品价格永久 +25%（**联机模式下不进入候选池**） | K6 回合初快照 + K7 `marketPriceMult:1.25` |
| 3·B | 提子屠龙 `g3_titan_go` | 规则：此后每击杀 1 名敌人，战斗结算时永久最大生命 +2（并同步提升当前生命 +2）；获得本规则后累计击杀满 **8** 名敌人时达成「屠龙成势」，永久每回合最大算力 +1 | 达成 8 杀前：每场战斗所有敌人初始获得 +6 护甲且你第 1 回合少抽 1 张牌（达 8 杀后解除惩罚） | K6 + `runCounters.titanKills`（相对击杀计数，不读全局历史 `stats.enemiesDefeated`） |
| 3·C | 棋圣全谱 `g3_shusaku_scroll` | 固定获得棋圣 2 张神话卡（「第 37 手·神之一手」+「蒙特卡洛推演」） | 最大生命 -8；这两张卡永久费用 +1 | 固定发 2 卡 + D2 `costDelta:+1` |

### 4.6 缩放预言家 SCALING-20（1 标杆 + 8 全新）

| 槽·候选 | 名称（ID） | 收益（通用机制） | 代价 / 限制 | 钩子 |
| --- | --- | --- | --- | --- |
| 1·A | 参数尺度增益 `s1_scale_shift` | 插件：每当你打出原始基础费用 ≥2 的牌时，该牌的伤害与护甲效果 +35%（向下取整） | 无 | K4 `heavyCardPowerPct:35` |
| 1·B | ReLU 门控激活 `s1_relu_gate` | 插件：每回合累计造成 ≥25 点伤害后，本回合打出的下一张攻击牌触发两次（每回合最多 1 次） | 无（需先铺垫 25 伤害） | K5 伤害阈值 + `nextCardDouble` |
| 1·C | 摩尔指数律 `s1_moore` | 插件：每场战斗的第 2、4、6 回合开始时，你本回合打出的第 1 张攻击牌伤害依次 +50% / +100% / +200%（第 6 回合后每偶数回合固定 +200%） | 无 | K4 `mooreExponentialTurn` |
| 2·A | 过参数化扩容 `s2_overparam` | 牌库中所有非衍生、非干扰、非礼品牌各复制 1 份（保留精炼状态）加入牌库；每回合最大算力 +2 | 最大生命 -8；牌库翻倍稀释单卡抽取率 | 复制循环 + D1 |
| 2·B | INT4 极限量化 `s2_fp4_blood` | 规则：本局所有原始基础费用 ≥2 的牌（含未来新入库的牌），战斗中基础算力消耗均压缩为 1 | 每打出 1 张原始基础费用 ≥2 的牌，无视护甲失去 2 点当前生命（最低保留 1） | K3 `heavyBaseCostToOne` + K4 `bloodTaxMinDefCost:2` |
| 2·C | 万卡冲刺集群 `s2_supercluster_sprint` | 5 场充能契约（胜利扣次）：期间每回合最大算力 +2，每回合基础抽牌 +1 | 契约期间每场战斗所有敌人初始过载 +4（每次攻击 +4 伤害） | K1 + D1 + 敌人初始化 |
| 3·A | 缩放定律核心 `s3_scaling_law_pact`【标杆】 | 插件：每回合最大算力 +1；牌库每满 12 张首回合多抽 1 张 | 感染病毒「冷启动阻塞木马」：战斗开始向弃牌堆塞入 1 张「限流阻塞」 | 原样 |
| 3·B | 智能涌现相变 `s3_emergence_phase` | 规则：**本场战斗每累计打出第 12 张牌时**（可跨回合累计，每场可多次触发）：本回合所有手牌费用变为 0，抽牌至手牌上限，对全体敌人造成 35 点无视护甲伤害 | 触发过涌现的回合结束时（若战斗尚未结束），你无视护甲失去 8 点当前生命（最低保留 1） | K5 跨回合出牌累计阈值 + 回合末自燃 |
| 3·C | 预训练权重固化 `s3_pretrain_lock` | 选牌页：从缩放 2 张神话卡中自选 1 张加入牌库，并赋予其「系统」（每场战斗必定进入起手手牌，保持原费用） | 最大生命 -10；感染病毒「首帧延迟蠕虫」：每场战斗第 1 回合少抽 1 张牌 | 选牌页 + D2 `forceInnate` + `virus_t1_lag` |

## 5. 检查点交互契约

### 5.1 候选生成

- `buildActiveCheckpoint(run)` 仍按先驱每槽抽 1 个候选（共 3 个）。
- 每槽候选池为 3 条；运行时过滤规则仅两条：
  1. `t2_rewrite_basics` 依赖牌库存在基础牌（`starter` 标记）时才会进入候选；缺失时该槽仍有 `t2_cold_start_1hp`、`t2_zero_fixed_point` 两条。
  2. **联机模式（`coop`）**下过滤 `g2_map_mcts`（共享地图）、`b3_checkpoint_restore`（共享战斗整场重打）与 `g3_ko_takeback`（共享战斗回滚到回合初）；受影响的每个槽位仍保留 2 个候选，绝不坍缩为唯一指定。
- 旧过滤条件（无初始插件/无基础牌时剔除若干旧 ID）随旧选项一并删除。
- 无随机盲盒需求的新选项不需要预掷内容；仍需要展示“将获得的随机牌”的条目（如 `f2_merge_conflict` 的融合产物）在生成候选时预掷并写入 `roll.cardIds` 供悬浮预览；实际结算使用同一 `roll`，保证预览与所得一致（`f2_merge_conflict` 现为直接确认选项，无选牌步骤）。

### 5.2 选牌类协议（`[选]`）

- 点击候选卡 → 若该协议需要选牌，则进入全屏 `CardSelectView`（`variant="page"`，与已完成的统一选牌页一致）。所有选牌类协议均为简洁的单步选牌。
- **选择过程中 `run` 完全不变**（不写存档、不消耗检查点、不修改牌库）。
- **取消**：直接返回检查点三选一界面，`run` 无任何变化，可改选其他两条协议。
- **确认**：一次性调用引擎结算并写回 `run`；检查点随即进入已结算状态。
- 选牌页的 `min/max`：
  - `t1_undecidable_prune`：现有牌库，删除 1 张（`min=1,max=1`）；结算时自动随机精炼(+) 牌库中 1 张与它同类型且未升级的牌。
  - `t3_incompleteness`：从图灵 3 张神话卡中选 1（`min=1,max=1`）；确认后同步执行优先高阶随机移除 2 张非神话牌并感染病毒「公理残缺」。
  - `a3_dual_distill`：注意力 3 张神话卡中选 2（`min=2,max=2`）。
  - `f1_git_fork`：现有非神话牌中选 1，生成已精炼(+) 且永久费用 -1 的副本。
  - `f3_open_mythic`：开源 2 张神话卡（`Git Reset --hard` / `开源分叉宇宙`）中选 1，以已精炼(+) 状态入库并立刻 +60 金币。
  - `b3_overfit_zero`：反传 2 张神话卡中选 1，永久费用 -1。
  - `g1_spirit_stone`：现有任意牌中选 1，永久精炼(+) 并赋予「系统」（`forceInnate`）。
  - `s3_pretrain_lock`：缩放 2 张神话卡中选 1，保持原费用并赋予「系统」（`forceInnate`）。
  - 其余无选牌的选项：点击候选即弹出原确认/预览流程（保持现有 `onChoose` 行为）。

### 5.3 引擎接口与联机同步

- `chooseCheckpointOption(run, optionId, payload?)` 增加可选的确定性选择载荷（所选牌 `uid`、所选神话卡 `defId` 等）。无人为选择时保持旧行为（选牌页不会调用无载荷的版本）。
- 所有随机性（`f2_pr_storm` 临时牌、融合产物、`a2_multimodal_fusion`/`b2_gradient_revenge` 随机元素、同类型精炼对象等）只使用 `run.rngState` / `battle.rngState` 的确定性推进，不调用 `Math.random()`；联机各端结算一致。
- 单人调用点：`App.tsx` 的 `onChoose` 透传 payload；`StudioSandboxPanel.tsx` 同步更新。
- 联机调用点：`CoopSessionView` 的 `updateMyNode` 只在最终确认时调用一次 `chooseCheckpointOption` 并经 `update_node_run` 同步（取消/中间步骤不发网络请求）；候选生成时传入联机模式标记以过滤 3 条共享地图/战斗回滚冲突项。

## 6. 数据与引擎底座

### 6.1 新增/调整的数据结构（全部可选字段，`version` 保持 4）

- `RelicDef`：
  - `powers?: Partial<PlayerPowers>`：声明式战斗被动；
  - `chargeTrigger?: 'victory' | 'enter_normal'`：充能契约扣减时机（`one_hp_opener` 为 `enter_normal`，`gradient_descent` / `f2_pr_storm` / `b2_loss_inversion` / `s2_supercluster_sprint` 为 `victory`）；
  - `battleStartHpLoss?: number`、`enemyStartBlock?: number`、`enemyStartOverclock?: number`（供 `损失函数反转`、`提子屠龙` 未满 8 杀阶段、`万卡冲刺集群`）；
  - `shopPriceMult?: number`（`劫争回提` 可用该字段，或走 `runCounters` 全局开关）。
- 新增病毒插件 `virus_purge_ban`（**公理残缺**）：本局禁用开源集市「权重清理」与微调站「剪枝」；`ShopScreen`、`CampScreen`、`purgeShopCard`、`campPruneCard` 均复用类似 `quant_core` / `virus_market_ban` 的锁定检查。
- `PlayerPowers` 新增数值/布尔槽（在出牌/伤害/费用/抽牌/元素处各 2–3 行接入）：
  - `allCardsCostDelta`、`lateTurnDiscount`、`baseDrawDelta`、`heavyCardPowerPct`、`heavyBaseCostToOne`；
  - 其余全部复用既有字段（如 `firstAnyCardDouble`、`zeroCostBlock`、`zeroCostDrawEvery2`、`infiniteContextHandMax`、`retainBlockPercent`、`mctsTurnGuardrail`、`mctsGuardrailAoE`、`handLimitPenalty`、`allCardsZeroThisTurn`、`nextCardDouble`、`counterOnTurnStart` 等）。
- `CardInstance`：`costDelta?: number`、`forceInnate?: boolean`。
- `BattleState` / `PlayerBattleState` 轻量运行字段（均随 `cloneBattle` 克隆）：
  - `prevTurnRemainingHandCount`（供 `a1_autoregressive`）、`firstShuffleBonusUsed`（供 `t1_tape_order`）、`attentionOnPlayCountThisTurn`（供 `a1_full_attention`）、`errorStacks`（供 `b2_gradient_revenge`）、`battleCardsPlayed`（供 `s3_emergence_phase` 跨回合累计）、`emergenceTriggeredThisTurn`。
- `RunState`：`runCounters?: Record<string, number>`（含 `titanKills`、`mapMctsCharges`、`mapMctsStacks`、`retryTriggered` 等）、`retrySnapshot?: RunState`。
  - 旧存档迁移：`loadRun` 读取后若 `activeCheckpoint` 未结算且候选含已移除 ID，以同一 `pioneerId` 重新生成该检查点候选（保持未选）；若已结算且 `resolvedOptionId` 已不存在，则保留 `resolvedSummary` 供结算页显示（不执行旧逻辑），`CheckpointScreen` 现成逻辑已容忍 `resolvedDef === undefined`。
  - 写 `retrySnapshot` 前清掉快照对象自身的 `retrySnapshot`（防嵌套）并克隆可变集合（deck/relics/piles）。

### 6.2 新增共享钩子（D/K 编号见第 4 节图例）

| 编号 | 内容 | 代码落点 |
| --- | --- | --- |
| D1 | 插件声明式 `powers` 合并 + 5 个新数值槽 | `startBattle` 合并未耗尽插件的 `powers`（数值加、布尔或）；费用/伤害/抽牌函数接入 `allCardsCostDelta`、`lateTurnDiscount`、`baseDrawDelta`、`heavyCardPowerPct`、`heavyBaseCostToOne` |
| D2 | 卡牌实例 `costDelta` / `forceInnate` | `resolveCard`：`cost = max(0, base + costDelta)`、`innate = base || forceInnate`；卡面与起手逻辑共用 |
| D3 | `runCounters` / `retrySnapshot` | `RunState` 定义、`loadRun` 保留、`cloneRun` 相关处同步；`titanKills` 按获得后相对击杀计数（不读全局 `stats.enemiesDefeated`） |
| K1 | 通用充能契约 | 入普通战节点（`enterMapNode`/`enterNormalBattle`）按 `enter_normal` 扣次；战斗胜利结算按 `victory` 扣次；归 0 进入 `exhaustedRelics`，`powers`/触发检查统一排除已耗尽插件；旧 `one_hp_opener`/`gradient_descent` 硬编码迁移 |
| K2 | 牌序/抽牌/临时牌 | `balancedOpening`（第 1 回合优先 2 攻 2 技）、`firstShuffleBonus`（首次洗牌 +1 抽 +1 算力）、`selfAttentionFetch`（首牌若抽牌堆有同名则抽 1）、`autoregressiveDraw`（读 `prevTurnRemainingHandCount`）、`overflowAoE`（满手多抽转全体 6 伤）、战斗开始时注入临时牌到抽/弃牌堆（战后消失，不入 `run.deck`） |
| K3 | 费用与上限 | `getCardEffectiveCost`（`allCardsCostDelta`、`firstCardCostUp`、`baseCostMin2CostUp`、`heavyBaseCostToOne`、条件减费）、`canPlayCard`（`maxCardsPerTurn`、`t1AttackLock`）、手牌上限、单回合抽牌上限 |
| K4 | 出牌/伤害/状态/元素/反击钩子 | `playCard` 前后：同名双发、`sameCostRefund`、`attentionOnPlayCap:3`、`everyNthCardFreeDouble:3`、`firstAttackRandomElement`、`onElementReactionDrawAoE`（接 `elements.ts` 反应事件）、`heavyCardPowerPct:35`、`mooreExponentialTurn`；`dealDamage*`：溅射、`armorStealOrGain`、半血叫吃（眩晕+暴露）、受击掉血换算力抽牌、`errorStackOnHit`、血税（≥2 费扣 2 血）、护栏反伤 AOE 8 与反击(3)、敌方初始 +overclock/护甲 |
| K5 | 阈值触发 | 统一配置 `{ everyTurnAt?, damageThreshold?, hpBelowPct?, turnAt?, battleCardsPlayedThreshold?, oncePerTurn }` + 结算束（给能量/抽牌/0 费手牌/穿甲 AOE/`nextCardDouble`/冰冻） |
| K6 | 回合/地图/重开/按钮 | `recycleLastNonPowerToDrawTop`（移至抽牌堆顶）、留牌下回合减费、敌回合末叠甲、奇偶回合双相（`battle.turn % 2`）、节点重打（`retryNode`，含触发获胜后 maxHp -6）、回合内悔棋（`cloneBattle` 快照）、脱先按钮、「重算星图」按钮与地图重排、相对击杀计数 `titanKills` 与 8 杀解封/永久 +1 算力 |
| K7 | 奖励与经济 | `rewardChoiceDelta`、`rewardGoldMult`、`rewardBossTier`、`freeExtraReroll`、`noSkipReward`、`marketPriceMult`、`eventNodeBonusGold`、`hpTaxPerNewCard`、`duplicateReviewBounty`、`virus_purge_ban` 锁删牌、以及共享确定性助手 `removeRandomCardsPreferringNonBasic(run, count, excludeMythic)`（将候选按 Tier 1：`!starter || upgraded` 与 Tier 2：未精炼 `starter` 分层，通过 `run.rngState` 优先随机移除 Tier 1，耗尽后再回退 Tier 2） |

## 7. 自检（针对 v2.1 54 条）

| 检查项 | 结果 |
| --- | --- |
| 依赖 DeepSeek 专属机制（深思/开源状态/繁忙/白饭/归档触发/梯度/注意力联动） | 0 / 54 |
| 依赖某英雄专属牌/技能才能生效 | 0 / 54 |
| 隐性单流派偏向 / 空卡池死选项（单回合 10 牌、仅 ≥3 费卡池、Act 1 变 2 费毁档等） | 0 / 54 |
| 6 位先驱 14 张神话卡覆盖率 | **14 / 14（100%）** |
| 依赖初始牌/初始插件或联机不兼容导致某槽只剩 1 候选 | 0 / 54（单人仅 `推倒重构` 无基础牌时过滤，仍剩 2 条；联机过滤 3 条冲突项，受影响槽位均仍剩 2 条） |
| 把「指定删牌」误当作代价（违反卡组构筑常识） | **0 / 54**（指定删牌仅用于 1 槽正面收益 `t1_undecidable_prune`；以删牌作为代价的 `t3_incompleteness`、`f2_merge_conflict` 均改为优先波及高阶牌的随机移除 + 额外真实代价） |
| 立刻回当前生命 | 0 / 54 |
| 随机神话卡盲盒 | 0 / 54（全部自选或固定给） |
| “高级卡 ×2 + 永久垃圾牌”卡包 | 0 / 54 |
| 永久向牌库塞噪音/限流阻塞 | 0 / 54（仅保留标杆 `缩放定律核心` 原有病毒） |
| 纯金币/随机普通插件包 | 0 / 54 |
| 固定最大生命代价 | 7 / 54（13%：`停机冷启动` -8、`多头散射矩阵` -5、`双倍上下文蒸馏` -16、`全网众筹引擎` -10、`棋圣全谱` -8、`过参数化扩容` -8、`预训练权重固化` -10；另 `训练断点重训` 仅在触发重打并获胜后 -6） |
| 新增通用机制覆盖维度 | 四象元素反应（`a2_multimodal_fusion`、`b2_gradient_revenge`、`b2_loss_inversion`、`a2_scatter_matrix`）、反击（`g1_thick_shape`）、大地图事件路线（`f1_hackathon`、`g2_map_mcts`）、关键词附魔（`g1_spirit_stone`、`s3_pretrain_lock`） |
| 候选数量 | 每槽 3 条；同槽 A/B/C 为不同机制族 |

## 8. 与当前工作区未提交改动的协调 & 事件系统删牌整改

### 8.1 工作区未提交改动协调

当前工作区已实现并验证（未提交）：“章节过关回满生命”（单人/联机 + 战利品文案）与 `b1_loss_calibration` 改为「反向梯度预热（最大生命 +6 + 随机精炼 2 张）」。

本次检查点重做实施时：

- **保留**章节过关回满生命、`RewardModal` 的「补满生命值」/「Full HP Restore」文案、联机满血逻辑。
- **新 54 条池不包含 `b1_loss_calibration`**；旧 `chooseCheckpointOption` 中 `b1_loss_calibration` 分支随旧选项移除，`checkpoints.ts` / `contentEn.ts` 中其定义删除（推荐直接删除数据，避免误用）。
- `src/engine/__tests__/checkpointFullHeal.test.ts`：测试 1–3（单人/联机满血与预览）保留；测试 4–5（`反向梯度预热` 名称与效果）改为针对新 54 条中相应选项的测试（例如 `t1_undecidable_prune` 的选牌删除+同类型精炼、`b3_checkpoint_restore` 等），不再断言已移除选项。
- 旧的 36 条中除 5 标杆外全部从 `CHECKPOINT_OPTIONS` 移除，相关单测（`engine.test.ts` 中检查点段落等）按新 ID 重写，而不是保留兼容分支。

### 8.2 事件系统删牌/献祭全面排查与联动整改

已对全量 42 个事件（`src/engine/data/events.ts`、`src/i18n/contentEn.ts`）完成删牌与献祭审计，结果与本次联动整改如下：

- **引擎逻辑确认无「指定删牌当成代价」的倒置问题**：
  - 6 条正面删牌选项（`EV-02 prune_old`、`EV-09 self_audit`、`EV-11 polish_draft`、`EV-13 slerp_merge`、`EV-24 prune_dup_pool`、`EV-27 deck_bloat_trim`）删除的都是「重复初始基础牌」，定位为正面收益。
  - 微调站「剪枝」（扣 8 生命自选删 1 牌）与集市「权重清理」（支付金币自选删 1 牌）均正确把指定删牌定位为需付费的正面收益。
- **本次一并纳入整改的 4 处事件文案漏洞**（引擎本就执行随机移除代价，但中英文文案漏写了「随机 / random」，甚至漏写了删牌本身，极易让玩家误判为指定移除/指定交付）：
  1. `EV-21 frontier_kpi_mandate` → `kpi_distill_prune`（`removeRandomRareOrEpicCard`）：
     - 中文 `label` 改为「随机砍掉重磅项目（随机献祭稀有/史诗牌）」，`detail` 改为「随机移除 1 张非初始稀有/史诗牌，获 +120 金币与最大生命 +10；解锁后续」。
     - 英文同步补充 `Randomly remove 1 non-starter Rare/Epic card`。
  2. `EV-26 weight_sacrifice_altar` → `sacrifice_rare_card`（`removeRandomRareOrEpicCard`）：
     - 当前 `detail` 甚至漏写了删牌代价本身！中文 `label` 改为「随机投喂 1 张稀有/史诗牌改写目标」，`detail` 改为「随机移除 1 张非初始稀有/史诗牌；最大生命 +10、恢复 25 生命，并获 1 件稀有插件！」。
     - 英文同步补全 `Randomly remove 1 non-starter Rare/Epic card for ...`。
  3. `CH-02 black_market_collector` → `pawn_relic`（`removeRandomNonStarterRelic`）：
     - 中文 `detail` 改为「随机移除 1 件非初始插件，安全脱身并解锁终章」。
     - 英文同步补充 `Randomly surrender 1 non-starter Plugin`。
  4. `EV-27 blue_option_pawnshop` → `pawn_two_for_mythic`（`removeRandomNonStarterRelic`）：
     - 中文 `detail` 改为「随机失去 1 件非初始插件，换取 1 张随机神话卡牌！」。
     - 英文同步补充 `Randomly surrender 1 non-starter Plugin`。
- **6 条正面删重复基础牌事件文案一致性**：以上 6 条当前走 `removeRandomBasicCard`（随机移除 1 张重复基础牌），可保持随机并统一注明「随机移除 1 张重复初始基础牌」（`Randomly remove 1 duplicate starter card`）。
- **铁律约束注释**：未来若将正面删牌事件升级为选牌页，**严禁**把 `kpi_distill_prune` 与 `sacrifice_rare_card` 这两条作为高阶代价的随机献祭改为自选删牌，否则会把高风险献祭扭曲为白嫖指定精简废牌。

## 9. 实施顺序与验收

按 TDD 分批（每批先写失败测试 → 最小实现 → 单测转绿 → 全量回归）：

1. **底座批**：D1–D3、K1–K7 钩子 + 单测（费用、抽牌、上回合余牌记录、出牌上限、弃牌/临时牌、元素反应回调、充能扣次、联机过滤、`virus_purge_ban` 锁删牌、`removeRandomCardsPreferringNonBasic` 优先高阶随机移除、存档迁移）。
2. **图灵批** → **注意力批** → **开源批** → **反传批** → **棋圣批** → **缩放批**（每批：`checkpoints.ts` 数据、新插件/病毒 `relics.ts`、中英文 `contentEn.ts`、`run.ts` 分支、检查点单步选牌接入；已取消不需要的 `SequencePicker`）。
3. **清理与事件联动批**：删除旧选项数据/分支与旧过滤条件，更新旧测试；同步完成第 8.2 节中 `src/engine/data/events.ts` 与 `src/i18n/contentEn.ts` 的 4 处高阶随机献祭文案修正（以及 6 条重复基础牌删牌文案「随机」标注统一）。
4. **完整验证**：
   - `npm test` 全量通过（含新增与重写测试）；
   - `npx tsc -b` 无错误；
   - `npm run build` 通过；
   - 官方 `verify-mobile-ux-pwa.mjs --skip-build` 全通过；
   - 真实浏览器 E2E：每个先驱至少覆盖 1 条非选牌选项与 1 条选牌页选项（确认生效 / 取消零变化 / 联机最终确认只发一次同步且排除 3 条冲突项）；截图存 `test-results/checkpoint-overhaul/`。
5. 报告结果后，按用户指示决定是否 commit / push / `npm run deploy`。

## 10. 待用户确认

1. 是否确认本 **v2.1 完整 54 条表格**（含 `t1_undecidable_prune` / `t3_incompleteness` / `f2_merge_conflict` 删牌代价修正与第 8.2 节事件文案整改）并准备进入第 9 节「第 1 批底座」实施（如有个别条目想微调，请按「先驱 + 槽位 + 字母」指出）。
2. 关于既有神话卡 **`开源分叉宇宙`（`myth_fork_universe`）**：本版保留原卡面与效果，通过 `f3_open_mythic` 交付；是否需要另开一个小批次把该卡自身的“开源”词条也解耦为通用减费？
3. 联机模式（Co-op）对 `g2_map_mcts`、`b3_checkpoint_restore`、`g3_ko_takeback` 采取**运行时从候选池过滤**（受影响槽位仍各剩 2 条）：确认采用过滤方案，还是希望后续单独设计联机版降级效果？
4. 数值层是否接受本版 v2.1 值（如 `t3_turn_limit_oath` 4/6 回合、`a2_thread_lock` 限 4 张、`g3_titan_go` 相对 8 杀、`s3_emergence_phase` 跨回合 12 张、`t3_incompleteness` 与 `f2_merge_conflict` 优先高阶随机移除 2 张等），或在实施前一次性调整。

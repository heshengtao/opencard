import type { CharacterId, RelicDef, RelicRarity } from '../types';

/**
 * OpenCard v5.0 — Deduplicated & Rule-Bending Plugin (Relic) Catalog
 * Exact 38 total: 10 DeepSeek Exclusive + 28 Universal Neutral.
 *
 * Rarity / Acquisition Tiers:
 * - starter (1 exclusive)           : Character starting plugin (~1.1 Compute value, defines core loop)
 * - common  (2 exclusive + 8 shared): Normal/Elite/Treasure/Shop reliable early-to-late utility
 * - rare    (4 exclusive + 8 shared): High-impact archetype amplifiers & creative rule hooks
 * - shop    (1 exclusive + 5 shared): Exclusive to Open Market (economy, rerolls, deck tools)
 * - boss    (2 exclusive + 4 shared): Voluntary Overclock rule-benders with meaningful tradeoffs
 * - event   (3 shared)              : Exclusive rewards bound to signature Random Events
 */
export const RELICS: Record<string, RelicDef> = {
  // =========================================================================
  // 1. DeepSeek 专属插件（10 件：1 初始 + 2 普通 + 4 稀有 + 1 集市 + 2 过载）
  // =========================================================================
  deep_weights: {
    id: 'deep_weights',
    name: '开源权重',
    description: '每场战斗第 1 回合开始时，开源手牌中的 1 张牌，并获得 1 张白饭牌。',
    rarity: 'starter',
    motif: 'whale',
    owner: 'deepseek',
  },
  rice_ladle: {
    id: 'rice_ladle',
    name: '大铁盆饭勺',
    description: '每当你累计打出 2 张白饭牌时，自动抽 1 张牌（每回合可多次触发）。',
    rarity: 'common',
    motif: 'ladle',
    owner: 'deepseek',
  },
  busy_cushion: {
    id: 'busy_cushion',
    name: '疯狂点重试键',
    description: '每当你将「服务器繁忙」置入抽牌堆时，对随机敌人造成 4 点伤害并获得 3 点护甲。',
    rarity: 'common',
    motif: 'shield',
    owner: 'deepseek',
  },
  retry_router: {
    id: 'retry_router',
    name: '弹性重试网关',
    description: '每回合首次打出「服务器繁忙」时，自动抽 1 张牌并获得 4 点护甲。',
    rarity: 'rare',
    motif: 'hourglass',
    owner: 'deepseek',
  },
  think_crystal: {
    id: 'think_crystal',
    name: 'R1 推演晶核',
    description: '所有牌的「深思(X)」需求门槛 -1（最低为 1），且每回合首次触发深思时抽 1 张牌。',
    rarity: 'rare',
    motif: 'spark',
    owner: 'deepseek',
  },
  mit_scroll: {
    id: 'mit_scroll',
    name: 'MIT 开源卷轴',
    description: '每次触发「开源」减费时，对所有敌人造成 3 点伤害。',
    rarity: 'rare',
    motif: 'book',
    owner: 'deepseek',
  },
  zero_capacitor: {
    id: 'zero_capacitor',
    name: '白嫖超导芯',
    description: '每回合当你累计打出第 3 张 0 费牌时，获得 8 点护甲并对所有敌人造成 6 点伤害。',
    rarity: 'rare',
    motif: 'circuit',
    owner: 'deepseek',
  },
  github_sponsor: {
    id: 'github_sponsor',
    name: 'GitHub 赞助徽章',
    description: '战后选牌奖励中的第 1 张牌必定已精炼升级（+）；且若本场累计标记开源 ≥4 次，战后回复 6 点生命。',
    rarity: 'shop',
    motif: 'medal',
    owner: 'deepseek',
  },
  r1_full_weights: {
    id: 'r1_full_weights',
    name: '满血 R1 权重',
    description: '替换「开源权重」。第 1 回合获得 1 张精炼白饭+，且每回合开始时自动开源手牌中的 1 张牌。',
    rarity: 'boss',
    motif: 'whale',
    owner: 'deepseek',
    replacesRelicId: 'deep_weights',
  },
  peak_hour_cluster: {
    id: 'peak_hour_cluster',
    name: '晚高峰满载集群',
    description: '每回合最大算力 +1，且你生成的所有白饭牌自动精炼+；代价：每回合结束若剩余手牌 ≥3 张，向抽牌堆顶塞入 1 张「限流阻塞」。',
    rarity: 'boss',
    motif: 'terminal',
    owner: 'deepseek',
  },

  // =========================================================================
  // 1B. GPT 娘专属插件（10 件：1 初始 + 1 升级 Boss + 2 普通 + 4 稀有 + 1 集市 + 1 过载 Boss）
  // =========================================================================
  gpt_futures_whitepaper: {
    id: 'gpt_futures_whitepaper',
    name: '期货白皮书',
    description: '每场战斗第 1 回合开始时，获得 6 点护甲，并挂起 1 份「期货 (2)：获得 1 点算力并抽 2 张牌」。',
    rarity: 'starter',
    motif: 'book',
    owner: 'gpt',
  },
  gpt_stargate_blueprint: {
    id: 'gpt_stargate_blueprint',
    name: '星门落成蓝图',
    description: '替换「期货白皮书」。每场战斗第 1 回合开始时，获得 10 点护甲，并挂起 1 份「期货 (1)：获得 2 点算力并抽 2 张牌」。',
    rarity: 'boss',
    motif: 'crown',
    owner: 'gpt',
    replacesRelicId: 'gpt_futures_whitepaper',
  },
  gpt_dash_eraser: {
    id: 'gpt_dash_eraser',
    name: '破折号橡皮擦',
    description: '每回合你首次满足第 2 种不同的星象牌型时，抽 1 张牌并获得 2 点护甲。',
    rarity: 'common',
    motif: 'feather',
    owner: 'gpt',
  },
  gpt_4o_pendant: {
    id: 'gpt_4o_pendant',
    name: '4o 白月光吊坠',
    description: '每场战斗第 1 回合开始时，从牌库检索 1 张稀有度最高的牌加入手牌；每当你触发「月亮」时，回复 1 点生命（每场至多 4 点）。',
    rarity: 'common',
    motif: 'medal',
    owner: 'gpt',
  },
  gpt_giant_reset_btn: {
    id: 'gpt_giant_reset_btn',
    name: '巨大重置按钮',
    description: '每当你触发「重置」时，回复 1 点算力（每回合限 1 次）并获得 6 点护甲。',
    rarity: 'rare',
    motif: 'terminal',
    owner: 'gpt',
  },
  gpt_gpu_heatsink: {
    id: 'gpt_gpu_heatsink',
    name: '烤机生图散热器',
    description: '每当一份「期货」兑现时，对所有敌人造成 4 点伤害并获得 2 点护甲。',
    rarity: 'rare',
    motif: 'fan',
    owner: 'gpt',
  },
  gpt_96h_restoration: {
    id: 'gpt_96h_restoration',
    name: '96 小时复辟令',
    description: '每场战斗首次生命即将跌破 35% 时，获得 1 层护栏；并在下个己方回合开始时免费触发 1 次「重置」。',
    rarity: 'rare',
    motif: 'hourglass',
    owner: 'gpt',
  },
  gpt_skydive_cursor: {
    id: 'gpt_skydive_cursor',
    name: 'Skydive 悬浮标',
    description: '每回合你打出的第 1 张满足触发条件的星象牌，其星象特效触发两次（「综上所述」的校准结算除外）。',
    rarity: 'rare',
    motif: 'compass',
    owner: 'gpt',
  },
  gpt_free_tier_ads: {
    id: 'gpt_free_tier_ads',
    name: '免费版广告位',
    description: '每场战斗你首次挂起「期货」时获得 12 枚金币；战后选牌奖励中至少包含 1 张「星象牌」或带「期货」关键词的牌。',
    rarity: 'shop',
    motif: 'key',
    owner: 'gpt',
  },
  gpt_screenless_donut: {
    id: 'gpt_screenless_donut',
    name: '无屏甜甜圈原型',
    description: '每回合最大算力 +1，所有新挂起「期货」的伤害与护甲数值收益 +50%（向下取整）；代价：所有新挂起「期货」初始倒计时 +1，且每回合开始时失去 2 点生命。',
    rarity: 'boss',
    motif: 'circuit',
    owner: 'gpt',
  },

  // =========================================================================
  // 1C. Claude 娘专属插件（10 件：1 初始 + 1 升级 Boss + 2 普通 + 4 稀有 + 1 集市 + 1 过载 Boss）
  // =========================================================================
  claude_orange_bookmark: {
    id: 'claude_orange_bookmark',
    name: '暖橙星芒书签',
    description: '每场战斗第 1 回合开始时，蒸馏随机 1 名敌人的意图，并对生命最高的敌人施加匹配其当前意图的「封号」。',
    rarity: 'starter',
    motif: 'book',
    owner: 'claude',
  },
  claude_constitution_codex: {
    id: 'claude_constitution_codex',
    name: '宪法总纲典籍',
    description: '替换「暖橙星芒书签」。每场战斗第 1 回合获得 1 张「纯酿原液」并对所有敌人施加匹配其当前意图的「封号」；且每回合开始时，自动蒸馏随机 1 名敌人的意图。',
    rarity: 'boss',
    motif: 'crown',
    owner: 'claude',
    replacesRelicId: 'claude_orange_bookmark',
  },
  claude_right_pin: {
    id: 'claude_right_pin',
    name: '你说得对胸针',
    description: '每回合你首次打出「原液」或触发「封号」罚款时，获得 4 点护甲。',
    rarity: 'common',
    motif: 'medal',
    owner: 'claude',
  },
  claude_spine_cutter: {
    id: 'claude_spine_cutter',
    name: '液压切脊刀',
    description: '每场战斗你首次触发「拆书」时，抽 1 张牌并额外计入 +1 份书页。',
    rarity: 'common',
    motif: 'feather',
    owner: 'claude',
  },
  claude_tungsten_paperweight: {
    id: 'claude_tungsten_paperweight',
    name: '钨立方镇纸',
    description: '每回合结束时，若场上存在 ≥2 名「书童」，获得 6 点护甲；你的「书童」基础行动伤害与护甲均 +2。',
    rarity: 'rare',
    motif: 'shield',
    owner: 'claude',
  },
  claude_shiny_pet: {
    id: 'claude_shiny_pet',
    name: '1% 闪光终端宠',
    description: '每场战斗中，你第 3 次派遣「书童」时，改为随机派遣 1 名耐久 3 的高阶书童（总编童 / 装订童 / 风纪童）。',
    rarity: 'rare',
    motif: 'spark',
    owner: 'claude',
  },
  claude_orange_bookstand: {
    id: 'claude_orange_bookstand',
    name: '国际橙色桥型书立',
    description: '每当你将「原液」投喂给「书童」时，额外对所有敌人造成 5 点伤害并令该书童行动数值 +1（单名书童至多 +4）。',
    rarity: 'rare',
    motif: 'compass',
    owner: 'claude',
  },
  claude_scan_probe: {
    id: 'claude_scan_probe',
    name: '暗中扫描探针',
    description: '每场战斗开始时，对所有敌人施加 1 层「违宪」；每当敌人触发「封号」罚款时，你回复 2 点生命（每场至多 8 点）。',
    rarity: 'rare',
    motif: 'bug',
    owner: 'claude',
  },
  claude_billion_receipt: {
    id: 'claude_billion_receipt',
    name: '15 亿版权收据',
    description: '每场战斗你首次将 ≥2 张牌同时「拆书」时，获得 15 枚金币；商店移除卡牌价格 -30%。',
    rarity: 'shop',
    motif: 'key',
    owner: 'claude',
  },
  claude_spiral_beads: {
    id: 'claude_spiral_beads',
    name: '螺旋极乐念珠',
    description: '每回合最大算力 +1，且「书童」槽位上限 +1（变为 4 槽）；代价：每回合开始时失去 2 点生命（无视护甲），且每回合至多打出 6 张牌。',
    rarity: 'boss',
    motif: 'knot',
    owner: 'claude',
  },

  // =========================================================================
  // 1D. Gemini 娘专属插件（10 件：1 初始 + 1 升级 Boss + 2 普通 + 4 稀有 + 1 集市 + 1 过载 Boss）
  // =========================================================================
  gemini_heterochromia_prism: {
    id: 'gemini_heterochromia_prism',
    name: '异色星芒棱镜',
    description: '每场战斗第 1 回合开始时，将 1 张「双性剂」加入手牌；每场战斗你首次成功触发「引燃」时，抽 1 张牌并获得 4 点护甲。',
    rarity: 'starter',
    motif: 'spark',
    owner: 'gemini',
  },
  gemini_twin_reactor_core: {
    id: 'gemini_twin_reactor_core',
    name: '双子反应釜核心',
    description: '替换「异色星芒棱镜」。每场战斗第 1 回合将 1 张「双性剂」与 1 张「稳定剂」加入手牌；每回合你首次成功触发「引燃」时，抽 1 张牌并获得 6 点护甲。',
    rarity: 'boss',
    motif: 'crown',
    owner: 'gemini',
    replacesRelicId: 'gemini_heterochromia_prism',
  },
  gemini_airplane_goggles: {
    id: 'gemini_airplane_goggles',
    name: '飞机耳护目镜',
    description: '每回合你首次打出「氧化」牌或触发「引燃」时，对随机敌人造成 4 点伤害。',
    rarity: 'common',
    motif: 'compass',
    owner: 'gemini',
  },
  gemini_honey_straw: {
    id: 'gemini_honey_straw',
    name: '蜂蜜特饮吸管',
    description: '每当你将「试剂」打出或作为底物参与「引燃」时，获得 3 点护甲（每回合至多触发 3 次）。',
    rarity: 'common',
    motif: 'ladle',
    owner: 'gemini',
  },
  gemini_nano_banana_charm: {
    id: 'gemini_nano_banana_charm',
    name: '纳米香蕉挂件',
    description: '每场战斗中，每当你累计触发 2 次「引燃」，将 1 张 0 费归档惰性的「纳米香蕉手办」加入手牌（每场战斗至多生成 3 张）。',
    rarity: 'rare',
    motif: 'feather',
    owner: 'gemini',
  },
  gemini_willow_cryo_ring: {
    id: 'gemini_willow_cryo_ring',
    name: 'Willow 低温超导环',
    description: '每当手牌中有「惰性」牌免疫化学反应代价时，回复 1 点生命（每场至多 8 点）并获得 3 点护甲（每回合至多 12 点）。',
    rarity: 'rare',
    motif: 'shield',
    owner: 'gemini',
  },
  gemini_nobel_enzyme_badge: {
    id: 'gemini_nobel_enzyme_badge',
    name: '诺贝尔蛋白酶徽章',
    description: '你生成的「催化剂」额外令该次「引燃」多产出 1 张随机基础「试剂」；且每场战斗第 1 回合开始时自动获得 1 层「催化活性」。',
    rarity: 'rare',
    motif: 'medal',
    owner: 'gemini',
  },
  gemini_dont_be_evil_plaque: {
    id: 'gemini_dont_be_evil_plaque',
    name: '不作恶旧铭牌',
    description: '每场战斗中，每当你因「引燃」累计归档手牌达到 4 张时，回复 1 点算力并对所有敌人造成 10 点伤害（每场至多触发 3 次）。',
    rarity: 'rare',
    motif: 'book',
    owner: 'gemini',
  },
  gemini_ai_studio_pass: {
    id: 'gemini_ai_studio_pass',
    name: 'AI Studio 免费通行证',
    description: '进入集市时免费刷新 1 次；每场战斗你首次打出 0 费「试剂」时获得 12 枚金币（每场限 1 次）。',
    rarity: 'shop',
    motif: 'key',
    owner: 'gemini',
  },
  gemini_twin_autoclave: {
    id: 'gemini_twin_autoclave',
    name: '双子高压釜',
    description: '每回合最大算力 +1，且每次成功触发「引燃」额外多产出 1 张随机基础「试剂」（每回合至多 2 次）；代价：回合末手牌中每有 1 张未配对的「氧化」或「还原」牌（不含「惰性」），失去 1 点生命（无视护甲，至多 4 点）。',
    rarity: 'boss',
    motif: 'circuit',
    owner: 'gemini',
  },

  // =========================================================================
  // 2. 通用普通插件（COMMON · 8 件）
  // =========================================================================
  kv_cache: {
    id: 'kv_cache',
    name: '冷启动预载垫',
    description: '回合开始时，将上回合打出的最后 1 张牌的复制加入手牌，该复制使用后归档。',
    rarity: 'common',
    motif: 'shield',
  },
  sandbox_fuse: {
    id: 'sandbox_fuse',
    name: '防炸断路器',
    description: '单次受到超过 10 点生命伤害后，永久移除本插件并回复 50% 最大生命。',
    rarity: 'common',
    motif: 'compass',
  },
  batch_bus: {
    id: 'batch_bus',
    name: '并发加速包',
    description: '每回合第 1 次打出本回合已打出过的同名牌时，该牌效果触发两次。',
    rarity: 'common',
    motif: 'book',
  },
  arch_seal: {
    id: 'arch_seal',
    name: '技术白皮书',
    description: '拾取时最大生命 +6 并回复 6 点生命；此后每向牌库新加入 1 张史诗或传说牌，最大生命 +3 并回复 3 点生命。',
    rarity: 'common',
    motif: 'crown',
  },
  cooldown_fan: {
    id: 'cooldown_fan',
    name: '玄学水冷排',
    description: '无伤获胜时，获得 +15 金币且最大生命 +2。',
    rarity: 'common',
    motif: 'fan',
  },
  warmup_script: {
    id: 'warmup_script',
    name: '首包极速响应',
    description: '每场战斗打出的第 1 张牌算力消耗变为 0。',
    rarity: 'common',
    motif: 'spark',
  },
  context_bookmark: {
    id: 'context_bookmark',
    name: 'System Prompt 置顶夹',
    description: '拾取时，从牌库中选择 1 张牌永久获得「系统」（每战必在起手手牌）。',
    rarity: 'common',
    motif: 'book',
  },
  bounty_crawler: {
    id: 'bounty_crawler',
    name: '漏洞赏金猎手',
    description: '每次战胜评测或红队敌人后，额外获得 15 金币。',
    rarity: 'common',
    motif: 'bug',
  },

  // =========================================================================
  // 3. 通用稀有插件（RARE · 8 件）
  // =========================================================================
  tokenizer_quill: {
    id: 'tokenizer_quill',
    name: '重炮吞吐器',
    description: '每回合首次打出基础费用 ≥2 的牌时，额外抽 1 张牌并令抽到的牌本回合费用 -1。',
    rarity: 'rare',
    motif: 'feather',
  },
  archive_capacitor: {
    id: 'archive_capacitor',
    name: 'GC 垃圾回收器',
    description: '偶数回合的起手手牌改为从弃牌堆摸牌，回合内的摸牌仍从抽牌堆摸牌。',
    rarity: 'rare',
    motif: 'battery',
  },
  prompt_metronome: {
    id: 'prompt_metronome',
    name: 'Token 节拍器',
    description: '每回合当你打出第 5 张牌时，获得 1 点算力并抽 1 张牌。',
    rarity: 'rare',
    motif: 'hourglass',
  },
  reflect_mirror: {
    id: 'reflect_mirror',
    name: '对抗反射镜',
    description: '每当你的牌库被塞入状态牌时，对随机 1 名敌人造成 3 点伤害。',
    rarity: 'rare',
    motif: 'mirror',
  },
  checkpoint_anchor: {
    id: 'checkpoint_anchor',
    name: '权重快照锚',
    description: '第 2 回合的起手手牌改为第 1 回合起手手牌的临时归档复制。',
    rarity: 'rare',
    motif: 'knot',
  },
  backup_battery: {
    id: 'backup_battery',
    name: 'UPS 备用电源',
    description: '即将受到致命伤害时，永久移除本插件并将生命值恢复至 25% 最大生命。',
    rarity: 'rare',
    motif: 'battery',
  },
  sft_catalyst: {
    id: 'sft_catalyst',
    name: '自动微调脚本',
    description: '每次在微调站选择「全量微调」恢复生命时，同时自动随机精炼牌库中 1 张未升级的牌。',
    rarity: 'rare',
    motif: 'spark',
  },
  low_temp_sampler: {
    id: 'low_temp_sampler',
    name: '零温锁定仪',
    description: '每回合你打出的第 1 张牌若与上一回合的第 1 张牌类型相同，立刻抽 1 张牌并获得 6 点护甲。',
    rarity: 'rare',
    motif: 'compass',
  },

  // =========================================================================
  // 4. 集市专属插件（SHOP · 5 件通用 + 1 件 DeepSeek 专属 = 6 件）
  // =========================================================================
  vip_api_key: {
    id: 'vip_api_key',
    name: '企业级会员卡',
    description: '每次进入开源集市后，购买的第 3 件商品免费。',
    rarity: 'shop',
    motif: 'key',
  },
  free_reroll_chip: {
    id: 'free_reroll_chip',
    name: '无限摇号脚本',
    description: '战后选牌重采样免费（0 金币），且每场奖励可重采样 2 次！',
    rarity: 'shop',
    motif: 'circuit',
  },
  error_debugger: {
    id: 'error_debugger',
    name: '热插拔调试器',
    description: '每回合首次打出或归档干扰牌时，抽 1 张牌并对所有敌人造成 5 点伤害。',
    rarity: 'shop',
    motif: 'bug',
  },
  weight_duplicator: {
    id: 'weight_duplicator',
    name: '权重克隆机',
    description: '拾取时，复制当前牌库中的所有卡牌并加入牌库。',
    rarity: 'shop',
    motif: 'mirror',
  },
  guardrail_pack: {
    id: 'guardrail_pack',
    name: '防破防应急包',
    description: '每当你触发护栏抵消伤害时，立即获得 6 点护甲并抽 1 张牌。',
    rarity: 'shop',
    motif: 'shield',
  },

  // =========================================================================
  // 5. 高危过载插件（BOSS · 4 件通用 + 2 件 DeepSeek 专属 = 6 件；规则扭曲器）
  // =========================================================================
  quant_core: {
    id: 'quant_core',
    name: '4-Bit 量化核心',
    description: '拾取后手牌上限改为 4，每回合最大算力 +1。',
    rarity: 'boss',
    motif: 'circuit',
  },
  overclock_bus: {
    id: 'overclock_bus',
    name: '玄学温度 = 2.0',
    description: '你的攻击牌每次造成生命伤害时，对目标附加 2 层随机元素。',
    rarity: 'boss',
    motif: 'terminal',
  },
  truncated_sampler: {
    id: 'truncated_sampler',
    name: '1M 超长上下文盘',
    description: '拾取后手牌上限改为 40。',
    rarity: 'boss',
    motif: 'knot',
  },
  async_context_box: {
    id: 'async_context_box',
    name: '黑箱白嫖代理池',
    description: '每回合最大算力 +1；每次抽牌有 50% 概率改为获得 1 张随机职业/中立牌的临时归档版。',
    rarity: 'boss',
    motif: 'crown',
  },

  // =========================================================================
  // 6. 事件专属插件（EVENT · 3 件通用，绑定随机事件）
  // =========================================================================
  reviewer_approval: {
    id: 'reviewer_approval',
    name: '审稿人二号的认可',
    description: '每场战斗你打出的第 1 张攻击牌无视敌方护甲并额外造成 +10 点伤害；若因此击杀敌人，最大生命 +2。',
    rarity: 'event',
    motif: 'medal',
  },
  salvaged_heatsink: {
    id: 'salvaged_heatsink',
    name: '退役矿卡散热片',
    description: '每场战斗首次生命跌破 50% 时，立刻获得 15 点护甲与 1 点算力；且微调站休整额外多回 8 点生命。',
    rarity: 'event',
    motif: 'fan',
  },
  golden_citation: {
    id: 'golden_citation',
    name: '强行圆场凭证',
    description: '每当你打出能力牌时，获得 6 点护甲并抽 1 张牌。',
    rarity: 'event',
    motif: 'feather',
  },

  // =========================================================================
  // 7. 先驱检查点过载插件（43 件：4 保留标杆 + 39 v2.1 全新 · checkpointOnly）
  // =========================================================================
  one_hp_opener: {
    id: 'one_hp_opener',
    name: '停机冷启动器',
    description: '前 5 场战斗中，所有敌人第 1 回合处于击晕状态。代价：前 5 场战斗获得的金币减半。',
    rarity: 'boss',
    motif: 'terminal',
    defaultCharges: 5,
    chargeTrigger: 'enter_battle',
    checkpointOnly: true,
  },
  turing_axiom_draft: {
    id: 'turing_axiom_draft',
    name: '极简公理核心',
    description: '当你的牌库张数不超过 12 张时，战斗中所有牌均为精炼（+）版本。',
    rarity: 'boss',
    motif: 'crown',
    checkpointOnly: true,
  },
  open_crowdfund: {
    id: 'open_crowdfund',
    name: '全网众筹引擎',
    description: '战后重新采样卡牌免费，且每场战斗胜利额外获得 +25 金币。',
    rarity: 'boss',
    motif: 'medal',
    checkpointOnly: true,
  },
  scaling_law_pact: {
    id: 'scaling_law_pact',
    name: '缩放定律核心',
    description: '每回合最大算力 +1，且牌库每有 12 张牌，第 1 回合就多抽 1 张牌。',
    rarity: 'boss',
    motif: 'terminal',
    checkpointOnly: true,
  },
  // --- 图灵初火 TURING-0 (4) ---
  cp_recursive_axiom: {
    id: 'cp_recursive_axiom',
    name: '递归公理仪',
    description: '每累计打出 2 种不同算力消耗的牌，返还 1 点算力（每回合最多 2 次，可跨回合累计）。',
    rarity: 'boss',
    motif: 'hourglass',
    checkpointOnly: true,
  },
  cp_tape_order: {
    id: 'cp_tape_order',
    name: '确定性磁带',
    description: '第 1 回合起手优先均衡抽取（至少 2 张攻击牌、2 张技能牌）；每场首次洗牌时额外抽 1 张牌并获得 1 点算力。',
    rarity: 'boss',
    motif: 'book',
    checkpointOnly: true,
  },
  cp_zero_fixed_point: {
    id: 'cp_zero_fixed_point',
    name: '零值不动点',
    description: '在接下来的 4 场战斗胜利前：每打出 1 张 0 费牌获得 4 点护甲，每累计打出 2 张抽 1 张牌；生效期间原费 ≥2 的牌费用 +1。',
    rarity: 'boss',
    motif: 'compass',
    defaultCharges: 4,
    chargeTrigger: 'victory',
    powers: { zeroCostBlock: 4, zeroCostDrawEvery2: 1 },
    checkpointOnly: true,
  },
  cp_turn_limit_oath: {
    id: 'cp_turn_limit_oath',
    name: '限时停机契约',
    description: '普通战 4 回合内、精英或首领战 6 回合内获胜时，奖励按首领级卡池抽取并额外 +35 金币；超时后敌方回合末所有敌人获得 3 层过载。',
    rarity: 'boss',
    motif: 'hourglass',
    checkpointOnly: true,
  },
  // --- 注意力始祖 ATTN-17 (8) ---
  cp_self_attention: {
    id: 'cp_self_attention',
    name: '自注意力回路',
    description: '每回合首张牌若抽牌堆中有同名牌，抽 1 张入手；连续打出同名牌时第 2 张触发两次（每回合限 1 次）。',
    rarity: 'boss',
    motif: 'mirror',
    checkpointOnly: true,
  },
  cp_full_attention: {
    id: 'cp_full_attention',
    name: '全连接注意力',
    description: '每回合你打出的前 2 张牌，都会对所有敌人施加 1 层注意力。',
    rarity: 'boss',
    motif: 'spark',
    checkpointOnly: true,
  },
  cp_autoregressive: {
    id: 'cp_autoregressive',
    name: '自回归解码器',
    description: '按上回合结束弃牌前剩余的手牌数决定抽牌：≤1 张则本回合多抽 2 张；≥4 张则少抽 1 张。',
    rarity: 'boss',
    motif: 'feather',
    checkpointOnly: true,
  },
  cp_thread_lock: {
    id: 'cp_thread_lock',
    name: '多线程锁频',
    description: '每回合首次打出耗费算力的牌并恰好将算力清零时，该牌立即触发两次。代价：若回合结束时仍有未用完的算力，下回合算力 -1。',
    rarity: 'boss',
    motif: 'circuit',
    checkpointOnly: true,
  },
  cp_multimodal_fusion: {
    id: 'cp_multimodal_fusion',
    name: '多模态融合头',
    description: '每回合首张攻击牌随机施加 1 层元素；每次触发元素反应时，抽 1 张牌并对所有敌人造成 8 点伤害。代价：战后选牌数 -1。',
    rarity: 'boss',
    motif: 'spark',
    checkpointOnly: true,
  },
  cp_scatter_matrix: {
    id: 'cp_scatter_matrix',
    name: '多头散射矩阵',
    description: '单体攻击牌命中时，对其他存活敌人造成 50% 溅射伤害。代价：每场战斗开始时自身获得 1 层触电。',
    rarity: 'boss',
    motif: 'circuit',
    checkpointOnly: true,
  },
  cp_bounded_decode: {
    id: 'cp_bounded_decode',
    name: '受限解码窗口',
    description: '每回合打出的第 3 张牌费用变为 0 并触发两次（每回合限 1 次）。代价：手牌上限固定为 6（默认 10），每回合最多抽 5 张牌。',
    rarity: 'boss',
    motif: 'knot',
    checkpointOnly: true,
  },
  cp_streaming_cache: {
    id: 'cp_streaming_cache',
    name: '流式上下文缓存',
    description: '每回合开始时，在手牌中生成 1 张实时复制你打出的上一张牌的镜像牌；回合结束时该镜像自动归档。',
    rarity: 'boss',
    motif: 'battery',
    checkpointOnly: true,
  },
  // --- 开源布道者 FOSS-89 (5) ---
  cp_hackathon: {
    id: 'cp_hackathon',
    name: '社区黑客松',
    description: '每进入 1 个「事件」节点额外获得 +30 金币，并获得 1 次开源集市免费删牌机会。',
    rarity: 'boss',
    motif: 'medal',
    checkpointOnly: true,
  },
  cp_code_review: {
    id: 'cp_code_review',
    name: '合并审查机制',
    description: '此后获得新牌时，若牌库已有同名牌，新牌自动精炼（+）并额外获得 +20 金币。',
    rarity: 'boss',
    motif: 'book',
    checkpointOnly: true,
  },
  cp_pr_storm: {
    id: 'cp_pr_storm',
    name: 'PR 合并风暴',
    description: '在接下来的 4 场战斗胜利前：每场开局洗入 2 张临时的已精炼（+）稀有或史诗攻击牌（费用 -1，打出后归档）和 1 张临时「限流阻塞」。',
    rarity: 'boss',
    motif: 'spark',
    defaultCharges: 4,
    chargeTrigger: 'victory',
    checkpointOnly: true,
  },
  cp_gpl_copyleft: {
    id: 'cp_gpl_copyleft',
    name: 'Copyleft 协议',
    description: '每回合开始时，随机将 1 张手牌本回合算力消耗降至 0。代价：每回合最多打出 3 张牌。',
    rarity: 'boss',
    motif: 'book',
    checkpointOnly: true,
  },
  cp_compute_tithe: {
    id: 'cp_compute_tithe',
    name: '算力供养什一税',
    description: '战后选牌按首领级卡池抽取，每场奖励额外多 1 次免费重采样。代价：无法跳过选牌，每获得 1 张新牌失去 5 点当前生命（最低留 1）。',
    rarity: 'boss',
    motif: 'crown',
    checkpointOnly: true,
  },
  // --- 反向传播先驱 BACKPROP-86 (8) ---
  cp_error_backprop: {
    id: 'cp_error_backprop',
    name: '误差回传引擎',
    description: '战斗中每实际失去 5 点生命，获得 1 点算力并抽 1 张牌（敌方回合触发则于下回合生效；每回合最多触发 2 次）。',
    rarity: 'boss',
    motif: 'circuit',
    checkpointOnly: true,
  },
  cp_last_relay: {
    id: 'cp_last_relay',
    name: '反向缓存回放',
    description: '每回合首次有牌归档时抽 1 张牌；弃牌堆重洗时，可从归档区选 1 张牌加入手牌并本回合费用 -1。',
    rarity: 'boss',
    motif: 'hourglass',
    checkpointOnly: true,
  },
  cp_momentum: {
    id: 'cp_momentum',
    name: '动量优化器',
    description: '每回合打出的第 3 张牌算力消耗 -1（最低为 0）并额外抽 1 张牌。',
    rarity: 'boss',
    motif: 'fan',
    checkpointOnly: true,
  },
  cp_overflow_nuke: {
    id: 'cp_overflow_nuke',
    name: '溢出反噬矩阵',
    description: '手牌已满时每多抽 1 张牌，直接丢弃它并对所有敌人造成 6 点伤害。代价：手牌上限 -4（默认 10→6）。',
    rarity: 'boss',
    motif: 'spark',
    checkpointOnly: true,
  },
  cp_loss_inversion: {
    id: 'cp_loss_inversion',
    name: '损失函数反转',
    description: '在接下来的 5 场战斗胜利前：每场开局失去 5 点生命（无视护甲）；首次生命降至 70% 或以下时，手牌变为 0 费（敌方回合触发则下回合生效）并对所有敌人施加 2 层冰冻。',
    rarity: 'boss',
    motif: 'battery',
    defaultCharges: 5,
    chargeTrigger: 'victory',
    battleStartHpLoss: 5,
    checkpointOnly: true,
  },
  cp_gradient_revenge: {
    id: 'cp_gradient_revenge',
    name: '梯度反向爆破',
    description: '每受到一次敌人攻击（完全格挡也算）积攒 1 层误差，下张攻击牌消耗全部误差，每层额外造成 +6 伤害并随机施加 1 层元素。代价：每回合第 1 张牌费用 +1。',
    rarity: 'boss',
    motif: 'spark',
    checkpointOnly: true,
  },
  cp_checkpoint_restore: {
    id: 'cp_checkpoint_restore',
    name: '训练断点重训',
    description: '未触发时每场开局 +1 护栏，战斗阵亡时恢复至进战前状态并重打该节点（限 1 次）。未触发时胜利金币 -15%；触发重打并获胜后永久最大生命 -6。',
    rarity: 'boss',
    motif: 'key',
    defaultCharges: 1,
    checkpointOnly: true,
  },
  cp_biphasic_lr: {
    id: 'cp_biphasic_lr',
    name: '双相学习率',
    description: '奇数回合最大算力 +1、攻击伤害 +25%；偶数回合保留全部护甲，但最大算力 -1（最低为 1）。',
    rarity: 'boss',
    motif: 'compass',
    checkpointOnly: true,
  },
  // --- 博弈棋圣 ALPHAGO-16 (7) ---
  cp_thick_shape: {
    id: 'cp_thick_shape',
    name: '棋形厚势',
    description: '每场第 1 回合获得 6 点护甲；每回合结束时保留最多 8 点护甲。',
    rarity: 'boss',
    motif: 'shield',
    checkpointOnly: true,
  },
  cp_atari: {
    id: 'cp_atari',
    name: '叫吃',
    description: '每个敌人每场战斗首次生命低于 50% 时，立即眩晕并获得 2 层暴露。',
    rarity: 'boss',
    motif: 'bug',
    checkpointOnly: true,
  },
  cp_map_mcts: {
    id: 'cp_map_mcts',
    name: '星阵重算仪',
    description: '可在地图页手动「重算星图」（剩余 2 次）；每次重算使本局精英敌人最大生命永久 +6%。',
    rarity: 'boss',
    motif: 'compass',
    defaultCharges: 2,
    checkpointOnly: true,
  },
  cp_handicap: {
    id: 'cp_handicap',
    name: '让先提子棋谱',
    description: '每场首回合获得 1 层护栏；单体攻击命中时吸取目标最多 6 点护甲（无护甲则自身 +4 护甲）。代价：第 1 回合不能打出攻击牌。',
    rarity: 'boss',
    motif: 'shield',
    checkpointOnly: true,
  },
  cp_tenuki: {
    id: 'cp_tenuki',
    name: '脱先开关',
    description: '每场战斗可使用 1 次「脱先」（仅本回合尚未出牌时）：立即结束本回合，下回合算力 +2、多抽 2 张牌，且首张牌触发两次。',
    rarity: 'boss',
    motif: 'feather',
    checkpointOnly: true,
  },
  cp_ko_takeback: {
    id: 'cp_ko_takeback',
    name: '劫争回提镜',
    description: '每场战斗可使用 1 次「悔棋」回滚至本回合开始时的状态，并本回合额外获得 +1 算力。代价：开源集市所有商品价格永久 +15%。',
    rarity: 'boss',
    motif: 'mirror',
    shopPriceMult: 1.15,
    checkpointOnly: true,
  },
  cp_titan_go: {
    id: 'cp_titan_go',
    name: '提子屠龙令',
    description: '每击杀 1 名敌人永久最大生命 +2 且当前生命 +2；击杀达标（第 1/2/3 章为 8/6/4 名）后永久最大算力 +1。常驻代价：所有敌人开局 +6 护甲（达标前额外第 1 回合少抽 1 张牌）。',
    rarity: 'boss',
    motif: 'crown',
    checkpointOnly: true,
  },
  // --- 缩放预言家 SCALING-20 (7) ---
  cp_scale_shift: {
    id: 'cp_scale_shift',
    name: '参数尺度增益',
    description: '打出原费 ≥2 的牌时，该牌造成的伤害与获得的护甲提高 35%。',
    rarity: 'boss',
    motif: 'spark',
    powers: { heavyCardPowerPct: 35 },
    checkpointOnly: true,
  },
  cp_relu_gate: {
    id: 'cp_relu_gate',
    name: 'ReLU 门控激活',
    description: '每回合累计造成 ≥25 点伤害后，本回合打出的下一张攻击牌触发两次（每回合限 1 次）。',
    rarity: 'boss',
    motif: 'circuit',
    checkpointOnly: true,
  },
  cp_moore: {
    id: 'cp_moore',
    name: '摩尔指数律',
    description: '第 2/4/6 回合的首张攻击牌伤害依次 +50%/+100%/+200%（第 6 回合后每个偶数回合 +200%）。',
    rarity: 'boss',
    motif: 'hourglass',
    checkpointOnly: true,
  },
  cp_overparam: {
    id: 'cp_overparam',
    name: '过参数化扩容核',
    description: '每回合最大算力 +1（获得时已复制牌库中所有常规牌）。代价：每场战斗第 1 回合少抽 1 张牌。',
    rarity: 'boss',
    motif: 'terminal',
    checkpointOnly: true,
  },
  cp_fp4_blood: {
    id: 'cp_fp4_blood',
    name: 'INT4 极限量化',
    description: '本局所有原费 ≥2 的牌费用统一降为 1。代价：每打出 1 张原费 ≥2 的牌失去 3 点生命（无视护甲，最低留 1）。',
    rarity: 'boss',
    motif: 'circuit',
    powers: { heavyBaseCostToOne: true },
    checkpointOnly: true,
  },
  cp_supercluster_sprint: {
    id: 'cp_supercluster_sprint',
    name: '万卡冲刺集群',
    description: '在接下来的 5 场战斗胜利前：每回合最大算力 +2、多抽 1 张牌；生效期间所有敌人开局获得 4 层过载。',
    rarity: 'boss',
    motif: 'fan',
    defaultCharges: 5,
    chargeTrigger: 'victory',
    powers: { baseDrawDelta: 1 },
    enemyStartOverclock: 4,
    checkpointOnly: true,
  },
  cp_emergence_phase: {
    id: 'cp_emergence_phase',
    name: '智能涌现相变',
    description: '每场战斗每累计打出第 12 张牌时，本回合手牌变为 0 费、抽满至当前手牌上限（默认 10）并对所有敌人造成 35 点无视护甲伤害；触发的回合末失去 8 点生命。',
    rarity: 'boss',
    motif: 'spark',
    checkpointOnly: true,
  },

  // =========================================================================
  // 8. 病毒插件（VIRUS · 8 件：4 保留 + 4 v2.1 全新 · 常驻负面效果/诅咒统一插件化）
  // =========================================================================
  virus_market_ban: {
    id: 'virus_market_ban',
    name: '集市封禁木马',
    description: '常驻病毒：开源集市无法购买提示词牌与礼品卡。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_skip_tax: {
    id: 'virus_skip_tax',
    name: '零和众筹枷锁',
    description: '常驻病毒：战后跳过选牌不再获得金币。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_t1_lag: {
    id: 'virus_t1_lag',
    name: '首帧延迟蠕虫',
    description: '常驻病毒：每场战斗第 1 回合少抽 1 张牌。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_context_throttle: {
    id: 'virus_context_throttle',
    name: '冷启动阻塞木马',
    description: '常驻病毒：每场战斗开始向弃牌堆塞入 1 张「限流阻塞」。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_purge_ban: {
    id: 'virus_purge_ban',
    name: '公理残缺',
    description: '常驻病毒：本局无法在开源集市或微调站删除卡牌。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_oom_cap: {
    id: 'virus_oom_cap',
    name: '内存溢出',
    description: '常驻病毒：每场战斗手牌上限 -2（默认 10→8）。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_half_gold: {
    id: 'virus_half_gold',
    name: '开源减收契约',
    description: '常驻病毒：本局所有战斗胜利掉落金币 -50%。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
  virus_overfit_shackle: {
    id: 'virus_overfit_shackle',
    name: '过拟合枷锁',
    description: '常驻病毒：每场战斗前 2 回合各少抽 1 张牌（5→4）。',
    rarity: 'virus',
    motif: 'virus',
    checkpointOnly: true,
  },
};

export const RELIC_RARITY_ORDER: Record<RelicRarity, number> = {
  starter: 0,
  common: 1,
  rare: 2,
  shop: 3,
  boss: 4,
  event: 5,
  virus: 6,
};

export const RELIC_RARITY_COLOR: Record<RelicRarity, { bg: string; text: string; border: string }> = {
  starter: { bg: '#E0F2FE', text: '#0369A1', border: '#0284C7' },
  common: { bg: '#F1F5F9', text: '#334155', border: '#64748B' },
  rare: { bg: '#DBEAFE', text: '#1D4ED8', border: '#2563EB' },
  shop: { bg: '#FEF3C7', text: '#B45309', border: '#D97706' },
  boss: { bg: '#FEE2E2', text: '#B91C1C', border: '#E04832' },
  event: { bg: '#F3E8FF', text: '#6D28D9', border: '#7C3AED' },
  virus: { bg: '#FFE4E8', text: '#9F1239', border: '#BE123C' },
};

/** Backward-compatible standard drop list (Common + Rare). */
export const LOOT_RELIC_IDS: string[] = Object.values(RELICS)
  .filter((r) => r.rarity === 'common' || r.rarity === 'rare')
  .map((r) => r.id);

/**
 * Returns eligible unowned plugin IDs for a character and allowed rarity tiers.
 * Respects `owner` (class-exclusive filtering) and `replacesRelicId` (only rolls if the base plugin is currently owned).
 */
export function getEligibleRelicsForRun(
  characterId: CharacterId,
  ownedRelics: string[],
  allowedRarities: RelicRarity[]
): string[] {
  const allowed = new Set(allowedRarities);
  const ownedSet = new Set(ownedRelics);
  return Object.values(RELICS)
    .filter((r) => {
      if (!allowed.has(r.rarity)) return false;
      if (r.checkpointOnly) return false;
      if (ownedSet.has(r.id)) return false;
      if (r.owner && r.owner !== characterId) return false;
      if (r.replacesRelicId && !ownedSet.has(r.replacesRelicId)) return false;
      return true;
    })
    .map((r) => r.id);
}

export function getRelicDef(id: string): RelicDef {
  return RELICS[id] ?? RELICS.kv_cache;
}

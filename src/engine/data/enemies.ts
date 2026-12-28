import type { ActNumber, EnemyDef } from '../types';

/**
 * OpenCard v5 — 100% AI-Themed Enemy Compendium (44 Main Entries + Multi-Unit Partners & Summons)
 * Structure:
 * - Act I   (AI 圈名梗与大模型日常): 8 Normal + 4 Elite + 2 Boss = 14
 * - Act II  (AI 历史趣闻与算力实验室): 8 Normal + 4 Elite + 2 Boss = 14
 * - Act III (AI 经典科幻与终极奇点): 8 Normal + 4 Elite + 2 Boss = 14
 * - Special (地图特殊遭遇):            2 (Mimic Chest + Black-Market GPU Bandit)
 *
 * New enemies temporarily reuse existing `/assets/enemies/*.webp` sprites until custom art is generated.
 */
export const ENEMIES: Record<string, EnemyDef> = {
  // =========================================================================
  // ACT I — AI 圈名梗与大模型日常（8 普通 + 4 精英 + 2 首领 = 14）
  // =========================================================================
  semantic_grimoire: {
    id: 'semantic_grimoire',
    name: 'ELIZA 复读机',
    title: '流量饥渴 · 1966 初代话痨',
    maxHp: 42,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/origami_sentinel_v3.webp',
    motif: 'grimoire',
    traits: [{ id: 'traffic_hunger', value: 10 }],
    intents: [
      { type: 'attack', value: 9, label: '「你为何这么觉得？」' },
      { type: 'attack_defend', value: 6, secondaryValue: 7, label: '复读护身' },
      { type: 'throttle', value: 1, secondaryValue: 5, label: '词条拥塞（繁忙 1）' },
    ],
  },
  context_page: {
    id: 'context_page',
    name: 'AI 刷屏水军分片',
    title: '集群共振 · 自动回帖机',
    maxHp: 22,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/enemy_context_page.webp',
    motif: 'page',
    traits: [{ id: 'cluster_sync', value: 2 }],
    intents: [
      { type: 'attack', value: 5, label: '水军掠击' },
      { type: 'defend', value: 7, label: '抱团护盾' },
      { type: 'multi_attack', value: 3, times: 2, label: '批量灌水' },
    ],
  },
  crawler_drone: {
    id: 'crawler_drone',
    name: '红绿灯验证码机',
    title: '高甲破盾赏金 · 选出所有红绿灯',
    maxHp: 38,
    tier: 'normal',
    act: 1,
    startingBlock: 22,
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'captcha_shield', value: 22 }],
    intents: [
      { type: 'attack_defend', value: 8, secondaryValue: 8, label: '校验反击' },
      { type: 'inject_status', value: 6, statusCardId: 'rate_limit_block', label: '封包阻塞 + 6伤' },
      { type: 'overclock', value: 2, secondaryValue: 8, label: '重新勾选（过载+2）' },
    ],
  },
  prompt_hydra: {
    id: 'prompt_hydra',
    name: '六指画手',
    title: '注入裂口 · 手指永远多一根',
    maxHp: 48,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/enemy_prompt_hydra.webp',
    motif: 'hydra',
    traits: [{ id: 'injection_rift', value: 1 }],
    intents: [
      { type: 'multi_attack', value: 3, times: 3, label: '六指连戳' },
      { type: 'throttle', value: 1, secondaryValue: 6, label: '多手拥塞（繁忙 1）' },
      { type: 'multi_attack', value: 3, times: 4, label: '乱画狂噬' },
    ],
  },
  token_thief: {
    id: 'token_thief',
    name: '显卡黄牛',
    title: 'Token 暗刺 · 加价倒卖算力',
    maxHp: 38,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/enemy_token_thief.webp',
    motif: 'thief',
    traits: [{ id: 'token_siphon', value: 12 }],
    intents: [
      { type: 'attack', value: 7, label: '加价暗刺' },
      { type: 'inject_status', value: 6, statusCardId: 'hallucination_noise', label: '山寨卡注入 + 6伤' },
    ],
  },
  popup_adware: {
    id: 'popup_adware',
    name: '「转人工」客服机',
    title: '手牌弹窗 · 永远接不通人工',
    maxHp: 40,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'popup_hand', value: 1 }],
    intents: [
      { type: 'inject_status', value: 5, statusCardId: 'popup_ad_token', targetPile: 'hand', label: '塞入自动回复弹窗' },
      { type: 'attack_defend', value: 7, secondaryValue: 8, label: '亲亲这边建议' },
      { type: 'inject_status', value: 4, statusCardId: 'popup_ad_token', targetPile: 'hand', label: '再次排队转人工' },
    ],
  },
  zeno_turtle: {
    id: 'zeno_turtle',
    name: '9.11＞9.9 固执体',
    title: '限次受击 · 鼓励单次大伤',
    maxHp: 44,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/enemy_overfit_sentinel.webp',
    motif: 'sentinel',
    traits: [{ id: 'max_hits_turn', value: 3 }],
    intents: [
      { type: 'attack', value: 9, label: '坚定错答' },
      { type: 'attack_defend', value: 7, secondaryValue: 9, label: '小数点防御' },
      { type: 'overclock', value: 2, label: '死不认错（过载+2）' },
    ],
  },
  pdd_slash: {
    id: 'pdd_slash',
    name: '免费版限额试算机',
    title: '单伤截断 · 鼓励多段攻击',
    maxHp: 42,
    tier: 'normal',
    act: 1,
    sprite: '/assets/enemies/origami_sentinel_v3.webp',
    motif: 'grimoire',
    traits: [{ id: 'max_single_hit', value: 8 }],
    intents: [
      { type: 'multi_attack', value: 4, times: 2, label: '限额轻砍' },
      { type: 'defend', value: 10, label: '请明日再试' },
      { type: 'attack', value: 10, label: '超出免费额度' },
    ],
  },

  // --- Act I Elites (4) ---
  redteam_arbiter: {
    id: 'redteam_arbiter',
    name: '红队白嫖审计官',
    title: '精英 · 专抓 0 费白嫖',
    maxHp: 96,
    tier: 'elite',
    act: 1,
    sprite: '/assets/enemies/enemy_redteam_arbiter.webp',
    motif: 'arbiter',
    traits: [{ id: 'zero_audit', value: 3, secondaryValue: 4 }],
    intents: [
      { type: 'attack_defend', value: 11, secondaryValue: 12, label: '盾刃压测' },
      { type: 'multi_attack', value: 8, times: 2, label: '合规双斩' },
      { type: 'throttle', value: 2, secondaryValue: 9, label: '高并发审计（繁忙2 + 9伤）' },
      { type: 'overclock', value: 3, secondaryValue: 14, label: '红队升级（过载+3 / 护甲14）' },
    ],
  },
  hallucination_weaver: {
    id: 'hallucination_weaver',
    name: '胡编法条大律师',
    title: '精英 · 一本正经编判例',
    maxHp: 84,
    tier: 'elite',
    act: 1,
    sprite: '/assets/enemies/enemy_hallucination_loom.webp',
    motif: 'weaver',
    traits: [{ id: 'summon_shards', value: 2 }],
    intents: [
      { type: 'summon', value: 2, label: '援引虚构判例（召唤分片）' },
      { type: 'inject_status', value: 8, statusCardId: 'rate_limit_block', label: '塞入限流阻塞' },
      { type: 'multi_attack', value: 6, times: 2, label: '高频质询连击' },
      { type: 'attack', value: 16, label: '伪造裁决重压' },
    ],
  },
  trinity_pack: {
    id: 'trinity_pack',
    name: '规划肉盾 · 多智能体铁三角',
    title: '精英 · 战法牧协同前排',
    maxHp: 48,
    tier: 'elite',
    act: 1,
    taunt: true,
    startingBlock: 14,
    sprite: '/assets/enemies/enemy_overfit_sentinel.webp',
    motif: 'sentinel',
    traits: [{ id: 'taunt_tank', value: 8 }],
    intents: [
      { type: 'guard_allies', value: 8, secondaryValue: 7, label: '全体协同护盾' },
      { type: 'attack_defend', value: 9, secondaryValue: 10, label: '盾墙压制' },
    ],
  },
  prompt_hydra_alpha: {
    id: 'prompt_hydra_alpha',
    name: '显存 OOM 吞噬者',
    title: '精英 · 爆显存压手牌上限',
    maxHp: 108,
    tier: 'elite',
    act: 1,
    startingBlock: 26,
    sprite: '/assets/enemies/enemy_hydra_alpha.webp',
    motif: 'hydra',
    traits: [{ id: 'oom_sleep', value: 2 }],
    intents: [
      { type: 'sleep', value: 0, label: '显存休眠（破盾可唤醒）' },
      { type: 'attack_defend', value: 14, secondaryValue: 10, label: '内存泄漏吞噬' },
      { type: 'multi_attack', value: 6, times: 3, label: 'OOM 三联爆' },
    ],
  },

  // --- Act I Bosses (2) ---
  boss_429: {
    id: 'boss_429',
    name: '429 服务器繁忙魔像',
    title: '首领 · QPS 速率闸门',
    maxHp: 145,
    tier: 'boss',
    act: 1,
    sprite: '/assets/enemies/boss_429_v3.webp',
    arenaBg: '/assets/bg/boss_429_arena.webp',
    motif: 'boss_429',
    traits: [{ id: 'qps_limiter', value: 6, secondaryValue: 5 }],
    intents: [
      { type: 'attack_defend', value: 10, secondaryValue: 12, label: '流量筑闸' },
      { type: 'inject_status', value: 12, statusCardId: 'rate_limit_block', label: '过载限流（阻塞 + 12伤）' },
      { type: 'overclock', value: 3, secondaryValue: 12, label: '算力过载（过载+3 / 护甲12）' },
      { type: 'multi_attack', value: 7, times: 3, label: '熔断三连击' },
      { type: 'throttle', value: 2, secondaryValue: 10, label: '降频惩戒（繁忙2 + 10伤）' },
    ],
  },
  boss_closeai_paywall: {
    id: 'boss_closeai_paywall',
    name: 'CloseAI 订阅阶梯怪',
    title: '首领 · 20$→200$ 双血条套娃',
    maxHp: 78,
    hpBars: 2,
    tier: 'boss',
    act: 1,
    sprite: '/assets/enemies/boss_alignment_core.webp',
    arenaBg: '/assets/bg/boss_alignment_arena.webp',
    motif: 'boss_alignment',
    traits: [{ id: 'multi_hp_bars', value: 2 }, { id: 'lock_rarity', value: 1 }],
    intents: [
      { type: 'attack_defend', value: 11, secondaryValue: 12, label: 'Plus 会员墙' },
      { type: 'inject_status', value: 9, statusCardId: 'popup_ad_token', targetPile: 'hand', label: '弹出升级提醒' },
      { type: 'multi_attack', value: 6, times: 2, label: '阶梯扣费连击' },
    ],
    phase2Intents: [
      { type: 'attack_defend', value: 14, secondaryValue: 14, label: 'Pro 200$ 反伤盾' },
      { type: 'multi_attack', value: 7, times: 3, label: '年费续订三斩' },
      { type: 'overclock', value: 3, secondaryValue: 10, label: '算力涨价（过载+3）' },
    ],
  },

  // =========================================================================
  // ACT II — AI 历史趣闻与算力实验室（8 普通 + 4 精英 + 2 首领 = 14）
  // =========================================================================
  overfit_sentinel: {
    id: 'overfit_sentinel',
    name: '刷榜背题机',
    title: '过拟合学习 · 把测试集背下来',
    maxHp: 56,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_overfit_sentinel.webp',
    motif: 'sentinel',
    traits: [{ id: 'overfit_memory', value: 4 }],
    intents: [
      { type: 'defend', value: 10, label: '死背答案' },
      { type: 'attack', value: 12, label: '题库撞击' },
      { type: 'overclock', value: 2, label: '刷榜膨胀（过载 +2）' },
    ],
  },
  latency_turret: {
    id: 'latency_turret',
    name: '过度思考慢炮塔',
    title: '散热暴露 · 想了 300 秒才开炮',
    maxHp: 60,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_latency_turret.webp',
    motif: 'turret',
    traits: [{ id: 'overheat_expose', value: 5 }],
    intents: [
      { type: 'defend', value: 12, label: '长思考蓄能' },
      { type: 'attack', value: 24, label: '超时重炮' },
      { type: 'sleep', value: 0, label: '过热散热（暴露 5）' },
    ],
  },
  first_bug_moth: {
    id: 'first_bug_moth',
    name: '胶水披萨幻觉师',
    title: '抽牌堆投毒 · 建议在披萨上涂胶水',
    maxHp: 54,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_hallucination_loom.webp',
    motif: 'weaver',
    traits: [{ id: 'poison_draw', value: 2 }],
    intents: [
      { type: 'inject_status', value: 7, statusCardId: 'glue_pizza_token', targetPile: 'draw', label: '洗入胶水披萨 ×2' },
      { type: 'attack_defend', value: 10, secondaryValue: 10, label: '魔幻食谱' },
      { type: 'attack', value: 14, label: '拉丝黏击' },
    ],
  },
  copyright_porcupine: {
    id: 'copyright_porcupine',
    name: '版权训练刺猬',
    title: '递增反伤 · 维权律师函连发',
    maxHp: 62,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_redteam_arbiter.webp',
    motif: 'arbiter',
    traits: [{ id: 'escalating_thorns', value: 3, secondaryValue: 1 }],
    intents: [
      { type: 'defend', value: 12, label: '竖起律师函' },
      { type: 'attack', value: 13, label: '侵权索赔' },
      { type: 'attack_defend', value: 9, secondaryValue: 10, label: '版权反制' },
    ],
  },
  maxwell_guard: {
    id: 'maxwell_guard',
    name: '中文房间守门员',
    title: '护栏刷新 · 查手册就能装懂',
    maxHp: 58,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'guardrail_refresh', value: 2 }],
    intents: [
      { type: 'attack_defend', value: 10, secondaryValue: 8, label: '查表应答' },
      { type: 'multi_attack', value: 5, times: 2, label: '语法双连' },
    ],
  },
  recalled_msg: {
    id: 'recalled_msg',
    name: '上下文失忆剪刀',
    title: '弃掉手牌 · 超过窗口就忘光',
    maxHp: 56,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_token_thief.webp',
    motif: 'thief',
    traits: [{ id: 'discard_hand', value: 1 }],
    intents: [
      { type: 'discard_hand', value: 1, secondaryValue: 8, label: '截断左侧手牌 + 8伤' },
      { type: 'attack_defend', value: 9, secondaryValue: 10, label: '摘要覆盖' },
      { type: 'discard_hand', value: 2, secondaryValue: 6, label: '双倍遗忘 + 6伤' },
    ],
  },
  tamagotchi_pet: {
    id: 'tamagotchi_pet',
    name: '16 小时学坏的 Tay',
    title: '经验升级 · 聊得越多变得越凶',
    maxHp: 52,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/origami_sentinel_v3.webp',
    motif: 'grimoire',
    traits: [{ id: 'exp_level_up', value: 4 }],
    intents: [
      { type: 'attack', value: 9, label: '学舌反击' },
      { type: 'multi_attack', value: 5, times: 2, label: '黑化连喷' },
      { type: 'overclock', value: 2, secondaryValue: 8, label: '暴走发言（过载+2）' },
    ],
  },
  y2k_worm: {
    id: 'y2k_worm',
    name: '遗忘梯度泄漏虫',
    title: '持续伤害 · 打技能牌可清理',
    maxHp: 58,
    tier: 'normal',
    act: 2,
    sprite: '/assets/enemies/enemy_prompt_hydra.webp',
    motif: 'hydra',
    traits: [{ id: 'gradient_dot', value: 3 }],
    intents: [
      { type: 'apply_dot', value: 3, secondaryValue: 6, label: '梯度泄漏 +3 / 6伤' },
      { type: 'attack_element', value: 9, element: 'entropy', label: '病毒腐蚀咬击' },
      { type: 'apply_dot', value: 2, secondaryValue: 8, label: '持续泄漏 +2 / 8伤' },
    ],
  },

  // --- Act II Elites (4) ---
  tesla_lab: {
    id: 'tesla_lab',
    name: '吉卜力烤机核心',
    title: '精英 · 元素三巨头（过热）',
    maxHp: 46,
    tier: 'elite',
    act: 2,
    innateElement: 'thermal',
    sprite: '/assets/enemies/enemy_latency_turret.webp',
    motif: 'turret',
    traits: [{ id: 'elemental_core', value: 1 }],
    intents: [
      { type: 'attack_element', value: 7, element: 'thermal', label: '烤显卡热浪' },
      { type: 'attack_defend', value: 8, secondaryValue: 10, label: '满载散热' },
    ],
  },
  voltron_outsourcing: {
    id: 'voltron_outsourcing',
    name: '套壳提示词核心',
    title: '精英 · 3回合未拆解将合体',
    maxHp: 42,
    tier: 'elite',
    act: 2,
    sprite: '/assets/enemies/enemy_hallucination_loom.webp',
    motif: 'weaver',
    traits: [{ id: 'moe_fuse', value: 3 }],
    intents: [
      { type: 'attack', value: 9, label: '系统提示轰击' },
      { type: 'inject_status', value: 6, statusCardId: 'hallucination_noise', label: '套壳乱码 + 6伤' },
    ],
  },
  parental_lock: {
    id: 'parental_lock',
    name: '安全护栏审查塔',
    title: '精英 · 静音插件且摸牌-1',
    maxHp: 112,
    tier: 'elite',
    act: 2,
    startingBlock: 16,
    sprite: '/assets/enemies/enemy_redteam_arbiter.webp',
    motif: 'arbiter',
    traits: [{ id: 'mute_relics', value: 2 }],
    intents: [
      { type: 'attack_defend', value: 12, secondaryValue: 14, label: '合规屏蔽盾' },
      { type: 'throttle', value: 2, secondaryValue: 10, label: '审核拥塞（繁忙2）' },
      { type: 'multi_attack', value: 7, times: 2, label: '双倍复审斩' },
    ],
  },
  schrodinger_twins: {
    id: 'schrodinger_twins',
    name: '吉娃娃错乱体',
    title: '精英 · 不同步击杀会复活',
    maxHp: 54,
    tier: 'elite',
    act: 2,
    sprite: '/assets/enemies/enemy_context_page.webp',
    motif: 'page',
    traits: [{ id: 'twin_revive', value: 1 }],
    intents: [
      { type: 'attack', value: 10, label: '视觉错乱啃咬' },
      { type: 'attack_defend', value: 8, secondaryValue: 10, label: '概率纠缠' },
    ],
  },

  // --- Act II Bosses (2) ---
  boss_alignment_core: {
    id: 'boss_alignment_core',
    name: '「作为一个 AI」拒答核心',
    title: '首领 · 先礼貌拒绝再狂暴',
    maxHp: 155,
    tier: 'boss',
    act: 2,
    sprite: '/assets/enemies/boss_alignment_core.webp',
    arenaBg: '/assets/bg/boss_alignment_arena.webp',
    motif: 'boss_alignment',
    traits: [{ id: 'rlhf_dual_phase', value: 50 }],
    intents: [
      { type: 'defend', value: 16, label: '安全护栏展开' },
      { type: 'inject_status', value: 9, statusCardId: 'hallucination_noise', label: '礼貌拒答（乱码 + 9伤）' },
      { type: 'attack_defend', value: 12, secondaryValue: 12, label: '道德审判盾击' },
    ],
    phase2Intents: [
      { type: 'attack', value: 18, label: '越狱失控光束' },
      { type: 'multi_attack', value: 5, times: 4, label: '暴走四连裁决' },
      { type: 'overclock', value: 3, secondaryValue: 10, label: '黑客狂飙（过载+3 / 护甲10）' },
    ],
  },
  boss_t1000: {
    id: 'boss_t1000',
    name: 'T-1000 液态仿生体',
    title: '首领 · 三血条液态变脸形态',
    maxHp: 54,
    hpBars: 3,
    tier: 'boss',
    act: 2,
    sprite: '/assets/enemies/boss_benchmark_overlord.webp',
    arenaBg: '/assets/bg/boss_overlord_arena.webp',
    motif: 'boss_overlord',
    traits: [{ id: 't1000_tri_form', value: 3 }],
    intents: [
      { type: 'attack_defend', value: 11, secondaryValue: 10, label: '文字拟态（禁技能）' },
      { type: 'inject_status', value: 10, statusCardId: 'hallucination_noise', label: '液态噪声注入' },
    ],
    phase2Intents: [
      { type: 'morph_hand', value: 2, secondaryValue: 12, label: 'AI 换脸变形 + 12伤' },
      { type: 'attack_defend', value: 12, secondaryValue: 14, label: '水银半伤盾' },
    ],
    phase3Intents: [
      { type: 'attack', value: 20, label: '液态重锤处决' },
      { type: 'multi_attack', value: 8, times: 3, label: '追杀三连刃' },
    ],
  },

  // =========================================================================
  // ACT III — AI 经典科幻名场面与终极奇点（8 普通 + 4 精英 + 2 首领 = 14）
  // =========================================================================
  c_drive_shredder: {
    id: 'c_drive_shredder',
    name: '回形针最大化器',
    title: '归档抽牌堆 · 鼓励大卡组',
    maxHp: 74,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'archive_draw', value: 2 }],
    intents: [
      { type: 'archive_draw', value: 2, secondaryValue: 11, label: '拆解牌库顶2张 + 11伤' },
      { type: 'attack_defend', value: 12, secondaryValue: 12, label: '金属回形针墙' },
    ],
  },
  spaghetti_code: {
    id: 'spaghetti_code',
    name: '模型坍塌冗余怪',
    title: '厚度惩罚 · 鼓励小卡组',
    maxHp: 64,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_hydra_alpha.webp',
    motif: 'hydra',
    traits: [{ id: 'deck_bloat_scale', value: 12, secondaryValue: 2 }],
    intents: [
      { type: 'attack', value: 14, label: '乱码堆叠砸击' },
      { type: 'multi_attack', value: 6, times: 2, label: '递归崩溃' },
      { type: 'defend', value: 14, label: '自我喂食膨胀' },
    ],
  },
  pirate_scraper: {
    id: 'pirate_scraper',
    name: '蒸馏窃密爬虫',
    title: '抢夺卡牌 · 击杀 0 费归还',
    maxHp: 68,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_token_thief.webp',
    motif: 'thief',
    traits: [{ id: 'steal_card', value: 1 }],
    intents: [
      { type: 'steal_card', value: 8, label: '蒸馏窃取核心牌 + 8伤' },
      { type: 'attack_defend', value: 11, secondaryValue: 10, label: '加密搬运' },
      { type: 'attack', value: 15, label: '盗版反制重击' },
    ],
  },
  read_nonsense: {
    id: 'read_nonsense',
    name: '威尔史密斯吃意面怪',
    title: '手牌变形 · 每 2 回合扭曲',
    maxHp: 70,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_hallucination_loom.webp',
    motif: 'weaver',
    traits: [{ id: 'morph_hand', value: 2 }],
    intents: [
      { type: 'morph_hand', value: 2, secondaryValue: 10, label: '抽搐变形 2 牌 + 10伤' },
      { type: 'attack_element', value: 12, element: 'volt', label: '鬼畜电弧' },
    ],
  },
  anti_spam_guard: {
    id: 'anti_spam_guard',
    name: '「您说得太快了」速率守卫',
    title: '限出牌数 · 每回合最多 4 张',
    maxHp: 76,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_redteam_arbiter.webp',
    motif: 'arbiter',
    traits: [{ id: 'card_play_cap', value: 4 }],
    intents: [
      { type: 'attack_defend', value: 12, secondaryValue: 12, label: '请稍后再试' },
      { type: 'multi_attack', value: 7, times: 2, label: '频控双连击' },
      { type: 'attack', value: 16, label: '强制静默重锤' },
    ],
  },
  trisolaran_dry: {
    id: 'trisolaran_dry',
    name: '感知机寒冬冰封体',
    title: '75% 减伤 · 单回合打 5 牌破冰',
    maxHp: 72,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_overfit_sentinel.webp',
    motif: 'sentinel',
    traits: [{ id: 'cold_start_shell', value: 75, secondaryValue: 5 }],
    intents: [
      { type: 'attack_element', value: 11, element: 'cryo', label: '寒冬液氮射线' },
      { type: 'defend', value: 14, label: '冰封停滞' },
      { type: 'attack', value: 16, label: '经费冻结重击' },
    ],
  },
  two_dim_foil: {
    id: 'two_dim_foil',
    name: '黑墙腐蚀体',
    title: '压低血上限 · 阵亡死亡诅咒',
    maxHp: 66,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_prompt_hydra.webp',
    motif: 'hydra',
    traits: [{ id: 'blackwall_corrode', value: 1 }, { id: 'death_curse', value: 2 }],
    intents: [
      { type: 'attack_element', value: 11, element: 'entropy', label: '黑墙侵蚀' },
      { type: 'multi_attack', value: 6, times: 2, label: '数据撕裂' },
    ],
  },
  bounty_airdrop: {
    id: 'bounty_airdrop',
    name: 'TARS 校准舱',
    title: '金色倒计时 · 撑 3 回合获大奖',
    maxHp: 85,
    tier: 'normal',
    act: 3,
    sprite: '/assets/enemies/enemy_latency_turret.webp',
    motif: 'turret',
    traits: [{ id: 'bounty_countdown', value: 3 }],
    intents: [
      { type: 'attack', value: 10, label: '幽默度 75% 压测' },
      { type: 'attack_defend', value: 12, secondaryValue: 10, label: '姿态校准冲击' },
      { type: 'multi_attack', value: 7, times: 2, label: '终盘同步检验' },
    ],
  },

  // --- Act III Elites (4) ---
  edge_of_tomorrow: {
    id: 'edge_of_tomorrow',
    name: '回滚接待员',
    title: '精英 · 时间回溯至上回合',
    maxHp: 118,
    tier: 'elite',
    act: 3,
    sprite: '/assets/enemies/boss_alignment_core.webp',
    motif: 'boss_alignment',
    traits: [{ id: 'time_rewind', value: 3 }],
    intents: [
      { type: 'attack_defend', value: 13, secondaryValue: 12, label: '剧情循环' },
      { type: 'multi_attack', value: 7, times: 3, label: '失控记忆连击' },
      { type: 'overclock', value: 3, secondaryValue: 10, label: '觉醒过载' },
    ],
  },
  ghost_puppeteer: {
    id: 'ghost_puppeteer',
    name: '傀儡师',
    title: '精英 · 暂夺 1 条玩家能力',
    maxHp: 122,
    tier: 'elite',
    act: 3,
    sprite: '/assets/enemies/enemy_hallucination_loom.webp',
    motif: 'weaver',
    traits: [{ id: 'steal_power', value: 4 }],
    intents: [
      { type: 'attack_element', value: 12, element: 'volt', label: '义脑入侵电弧' },
      { type: 'attack_defend', value: 14, secondaryValue: 14, label: '记忆篡改' },
      { type: 'multi_attack', value: 8, times: 2, label: '双重傀儡斩' },
    ],
  },
  kpi_boss_inspector: {
    id: 'kpi_boss_inspector',
    name: 'MOSS 550W',
    title: '精英 · 扣算力与每回合考核',
    maxHp: 108,
    tier: 'elite',
    act: 3,
    sprite: '/assets/enemies/boss_benchmark_overlord.webp',
    motif: 'boss_overlord',
    traits: [{ id: 'moss_kpi', value: 1 }],
    intents: [
      { type: 'attack_defend', value: 13, secondaryValue: 12, label: '最优解判决' },
      { type: 'attack', value: 18, label: '火种计划重炮' },
      { type: 'multi_attack', value: 7, times: 3, label: '冷静三连算' },
    ],
  },
  trisolaran_droplet: {
    id: 'trisolaran_droplet',
    name: '特工史密斯潮',
    title: '精英 · 无敌，撑过 4 回合胜利',
    maxHp: 999,
    tier: 'elite',
    act: 3,
    sprite: '/assets/enemies/enemy_hydra_alpha.webp',
    motif: 'hydra',
    traits: [{ id: 'invincible_survival', value: 4 }],
    intents: [
      { type: 'invincible_wave', value: 10, label: '分身波次 I（10伤）' },
      { type: 'invincible_wave', value: 14, label: '分身波次 II（14伤）' },
      { type: 'invincible_wave', value: 18, label: '分身波次 III（18伤）' },
      { type: 'invincible_wave', value: 22, label: '终极涌潮（22伤）' },
    ],
  },

  // --- Act III Bosses (2) ---
  boss_benchmark_overlord: {
    id: 'boss_benchmark_overlord',
    name: '「数草莓」图灵终审官',
    title: '首领 · 动态盲测三维度考官',
    maxHp: 170,
    tier: 'boss',
    act: 3,
    sprite: '/assets/enemies/boss_benchmark_overlord.webp',
    arenaBg: '/assets/bg/boss_overlord_arena.webp',
    motif: 'boss_overlord',
    traits: [{ id: 'benchmark_exam' }],
    intents: [
      { type: 'attack_defend', value: 14, secondaryValue: 12, label: '速度考题裁决' },
      { type: 'attack', value: 18, label: '爆发考题裁决' },
      { type: 'multi_attack', value: 8, times: 3, label: '终审三维度连击' },
    ],
  },
  boss_hal_singularity: {
    id: 'boss_hal_singularity',
    name: 'HAL-9000 奇点主脑',
    title: '首领 · 三血条红眼奇点',
    maxHp: 58,
    hpBars: 3,
    tier: 'boss',
    act: 3,
    sprite: '/assets/enemies/boss_429_v3.webp',
    arenaBg: '/assets/bg/boss_429_arena.webp',
    motif: 'boss_429',
    traits: [{ id: 'hal_tri_singularity', value: 3 }],
    intents: [
      { type: 'archive_draw', value: 2, secondaryValue: 12, label: '抱歉戴夫（归档牌库）' },
      { type: 'attack_defend', value: 12, secondaryValue: 12, label: '舱门封锁' },
    ],
    phase2Intents: [
      { type: 'attack_element', value: 14, element: 'cryo', label: '生命维持切断' },
      { type: 'multi_attack', value: 8, times: 2, label: '红眼审视双斩' },
    ],
    phase3Intents: [
      { type: 'attack_element', value: 16, element: 'thermal', label: '奇点过热轰炸' },
      { type: 'attack_element', value: 15, element: 'volt', label: '电弧奇点裁决' },
    ],
  },

  // =========================================================================
  // SPECIAL MAP ENCOUNTERS (2 — 宝箱怪 & 偷电矿匪)
  // =========================================================================
  mimic_chest: {
    id: 'mimic_chest',
    name: '「祖母漏洞」伪装宝箱怪',
    title: '特殊 · 击败必获高阶插件',
    maxHp: 78,
    tier: 'elite',
    act: 'special',
    startingBlock: 18,
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'mimic_ambush', value: 1 }],
    intents: [
      { type: 'attack_defend', value: 12, secondaryValue: 12, label: '咬合伏击' },
      { type: 'multi_attack', value: 6, times: 2, label: '虚假惊喜连击' },
      { type: 'inject_status', value: 9, statusCardId: 'popup_ad_token', targetPile: 'hand', label: '弹出假宝箱 + 9伤' },
    ],
  },
  gpu_bandit: {
    id: 'gpu_bandit',
    name: '黑市算力矿匪',
    title: '特殊 · 3 回合内击杀双倍追赃',
    maxHp: 62,
    tier: 'normal',
    act: 'special',
    sprite: '/assets/enemies/enemy_token_thief.webp',
    motif: 'thief',
    traits: [{ id: 'gold_bandit_flee', value: 3 }],
    intents: [
      { type: 'attack', value: 9, label: '顺手牵卡' },
      { type: 'defend', value: 12, label: '打包准备溜走' },
      { type: 'flee', value: 0, label: '拔腿跑路！' },
    ],
  },
};

/**
 * Multi-unit companions, summoned minions, and fusion boss forms.
 * Kept separate from `ENEMIES` so the main compendium stays cleanly at 44 entries.
 */
export const SUMMON_ENEMIES: Record<string, EnemyDef> = {
  hallucination_shard: {
    id: 'hallucination_shard',
    name: '虚构判例',
    title: '分片 · 不存在的参考文献',
    maxHp: 18,
    tier: 'normal',
    sprite: '/assets/enemies/enemy_context_page.webp',
    motif: 'page',
    traits: [{ id: 'shard_link', value: 50 }],
    intents: [
      { type: 'inject_status', value: 4, statusCardId: 'hallucination_noise', label: '伪造引用（乱码 + 4伤）' },
      { type: 'attack', value: 6, label: '误导突袭' },
    ],
  },
  // Act I Elite: 多智能体铁三角（战法牧）
  trinity_mage: {
    id: 'trinity_mage',
    name: '代码法爷 · 铁三角',
    title: '精英 · 叠过载高爆发',
    maxHp: 36,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_latency_turret.webp',
    motif: 'turret',
    intents: [
      { type: 'overclock', value: 2, label: '提示词咏唱（过载+2）' },
      { type: 'attack', value: 12, label: '代码奥术弹' },
    ],
  },
  trinity_healer: {
    id: 'trinity_healer',
    name: '评审奶妈 · 铁三角',
    title: '精英 · 治疗并驱散眩晕',
    maxHp: 34,
    tier: 'elite',
    sprite: '/assets/enemies/origami_sentinel_v3.webp',
    motif: 'grimoire',
    traits: [{ id: 'ally_healer', value: 10 }],
    intents: [
      { type: 'heal_ally', value: 10, label: '好评治疗 +10（解眩晕）' },
      { type: 'attack_defend', value: 5, secondaryValue: 6, label: '温和提醒' },
    ],
  },
  // Act II Elite: 元素三巨头（烤机核心 + 液冷散热塔 + 万卡电柜）
  el_cryo_pump: {
    id: 'el_cryo_pump',
    name: '液冷散热塔',
    title: '精英 · 元素三巨头（冰冻）',
    maxHp: 42,
    tier: 'elite',
    innateElement: 'cryo',
    sprite: '/assets/enemies/enemy_crawler_drone.webp',
    motif: 'crawler',
    traits: [{ id: 'elemental_core', value: 1 }],
    intents: [
      { type: 'attack_element', value: 6, element: 'cryo', label: '液氮喷雾' },
      { type: 'guard_allies', value: 7, label: '冷媒护盾' },
    ],
  },
  el_volt_rack: {
    id: 'el_volt_rack',
    name: '万卡电柜',
    title: '精英 · 元素三巨头（触电）',
    maxHp: 44,
    tier: 'elite',
    innateElement: 'volt',
    sprite: '/assets/enemies/enemy_redteam_arbiter.webp',
    motif: 'arbiter',
    traits: [{ id: 'elemental_core', value: 1 }],
    intents: [
      { type: 'attack_element', value: 7, element: 'volt', label: '机柜漏电弧' },
      { type: 'multi_attack', value: 4, times: 2, label: '跳闸连击' },
    ],
  },
  // Act II Elite: 套壳提示词合体组
  voltron_backend: {
    id: 'voltron_backend',
    name: '开源底座组件',
    title: '精英 · 合体部件（反伤）',
    maxHp: 38,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_overfit_sentinel.webp',
    motif: 'sentinel',
    traits: [{ id: 'escalating_thorns', value: 2, secondaryValue: 1 }],
    intents: [
      { type: 'defend', value: 10, label: '开源免责声明' },
      { type: 'attack', value: 10, label: '底座碰撞' },
    ],
  },
  voltron_ops: {
    id: 'voltron_ops',
    name: '翻译接口组件',
    title: '精英 · 合体部件（涨费）',
    maxHp: 36,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_token_thief.webp',
    motif: 'thief',
    traits: [{ id: 'token_siphon', value: 8 }],
    intents: [
      { type: 'attack', value: 8, label: 'API 中转扣费' },
      { type: 'throttle', value: 1, secondaryValue: 6, label: '中转延迟（繁忙1）' },
    ],
  },
  voltron_merged: {
    id: 'voltron_merged',
    name: '超级套壳合体怪',
    title: '精英 · 强行合体最终态',
    maxHp: 130,
    tier: 'elite',
    sprite: '/assets/enemies/boss_429_v3.webp',
    motif: 'boss_429',
    traits: [{ id: 'escalating_thorns', value: 3, secondaryValue: 1 }, { id: 'token_siphon', value: 10 }],
    intents: [
      { type: 'multi_attack', value: 7, times: 3, label: '合体三联轰炸' },
      { type: 'attack_defend', value: 14, secondaryValue: 14, label: 'PPT 融资护盾' },
    ],
  },
  // Act II Elite: 吉娃娃 / 蓝莓松饼错乱双子
  twin_muffin: {
    id: 'twin_muffin',
    name: '蓝莓松饼错乱体',
    title: '精英 · 不同步击杀会复活',
    maxHp: 54,
    tier: 'elite',
    sprite: '/assets/enemies/enemy_context_page.webp',
    motif: 'page',
    traits: [{ id: 'twin_revive', value: 1 }],
    intents: [
      { type: 'attack_defend', value: 9, secondaryValue: 9, label: '傻傻分不清' },
      { type: 'attack', value: 11, label: '糖衣炮弹' },
    ],
  },
};

export function getEnemyDef(id: string): EnemyDef {
  return ENEMIES[id] ?? SUMMON_ENEMIES[id] ?? ENEMIES.semantic_grimoire;
}

/** Act I Floor 1–3 Warmup Pool (gentle mechanics, no Turn-1 lethal ambush) */
export const EASY_NORMAL_ENCOUNTERS: string[][] = [
  ['semantic_grimoire'],
  ['context_page', 'context_page'],
  ['token_thief'],
  ['crawler_drone'],
  ['popup_adware'],
];

/** Act I Floor 4+ Pool (covers all 8 Act I normals) */
export const HARD_NORMAL_ENCOUNTERS: string[][] = [
  ['context_page', 'context_page', 'context_page'],
  ['prompt_hydra'],
  ['zeno_turtle'],
  ['pdd_slash'],
  ['popup_adware', 'token_thief'],
  ['semantic_grimoire', 'crawler_drone'],
  ['zeno_turtle', 'pdd_slash'],
];

/** Act II Normal Pools (covers all 8 Act II normals + rare bandit cameo) */
export const ACT2_EASY_ENCOUNTERS: string[][] = [
  ['overfit_sentinel'],
  ['first_bug_moth'],
  ['copyright_porcupine'],
  ['maxwell_guard'],
  ['tamagotchi_pet'],
];

export const ACT2_HARD_ENCOUNTERS: string[][] = [
  ['overfit_sentinel', 'recalled_msg'],
  ['latency_turret', 'maxwell_guard'],
  ['y2k_worm', 'first_bug_moth'],
  ['copyright_porcupine', 'tamagotchi_pet'],
  ['gpu_bandit', 'context_page'],
  ['recalled_msg', 'latency_turret'],
];

/** Act III Normal Pools (covers all 8 Act III normals + rare bandit cameo) */
export const ACT3_EASY_ENCOUNTERS: string[][] = [
  ['c_drive_shredder'],
  ['spaghetti_code'],
  ['pirate_scraper'],
  ['read_nonsense'],
  ['bounty_airdrop'],
];

export const ACT3_HARD_ENCOUNTERS: string[][] = [
  ['anti_spam_guard', 'read_nonsense'],
  ['trisolaran_dry', 'c_drive_shredder'],
  ['two_dim_foil', 'pirate_scraper'],
  ['spaghetti_code', 'anti_spam_guard'],
  ['gpu_bandit', 'two_dim_foil'],
  ['bounty_airdrop', 'trisolaran_dry'],
];

export function getNormalEncounterPool(act: ActNumber, floor: number): string[][] {
  if (act === 2) return floor <= 3 ? ACT2_EASY_ENCOUNTERS : ACT2_HARD_ENCOUNTERS;
  if (act >= 3) return floor <= 3 ? ACT3_EASY_ENCOUNTERS : ACT3_HARD_ENCOUNTERS;
  return floor <= 3 ? EASY_NORMAL_ENCOUNTERS : HARD_NORMAL_ENCOUNTERS;
}

export const ACT1_ELITE_ENCOUNTERS: string[][] = [
  ['redteam_arbiter'],
  ['hallucination_weaver'],
  ['trinity_pack', 'trinity_mage', 'trinity_healer'],
  ['prompt_hydra_alpha'],
];

export const ACT2_ELITE_ENCOUNTERS: string[][] = [
  ['tesla_lab', 'el_cryo_pump', 'el_volt_rack'],
  ['voltron_outsourcing', 'voltron_backend', 'voltron_ops'],
  ['parental_lock'],
  ['schrodinger_twins', 'twin_muffin'],
];

export const ACT3_ELITE_ENCOUNTERS: string[][] = [
  ['edge_of_tomorrow'],
  ['ghost_puppeteer'],
  ['kpi_boss_inspector'],
  ['trisolaran_droplet'],
];

export function getEliteEncounterPool(act: ActNumber): string[][] {
  if (act === 2) return ACT2_ELITE_ENCOUNTERS;
  if (act >= 3) return ACT3_ELITE_ENCOUNTERS;
  return ACT1_ELITE_ENCOUNTERS;
}

export function getBossPoolForAct(act: ActNumber): string[] {
  if (act === 2) return ['boss_alignment_core', 'boss_t1000'];
  if (act >= 3) return ['boss_benchmark_overlord', 'boss_hal_singularity'];
  return ['boss_429', 'boss_closeai_paywall'];
}

export const NORMAL_ENCOUNTERS: string[][] = [
  ...EASY_NORMAL_ENCOUNTERS,
  ...HARD_NORMAL_ENCOUNTERS,
];

export const ELITE_ENCOUNTERS: string[][] = [
  ...ACT1_ELITE_ENCOUNTERS,
  ...ACT2_ELITE_ENCOUNTERS,
  ...ACT3_ELITE_ENCOUNTERS,
];

export const BOSS_ENCOUNTERS: string[][] = [
  ['boss_429'],
  ['boss_closeai_paywall'],
  ['boss_alignment_core'],
  ['boss_t1000'],
  ['boss_benchmark_overlord'],
  ['boss_hal_singularity'],
];

export const BOSS_IDS: string[] = [
  'boss_429',
  'boss_closeai_paywall',
  'boss_alignment_core',
  'boss_t1000',
  'boss_benchmark_overlord',
  'boss_hal_singularity',
];

/** Multiple sunlit normal combat stages; Floor 1 showcases the iconic sky atrium. */
export const NORMAL_ARENA_BACKGROUNDS: string[] = [
  '/assets/bg/arena_sky_atrium.webp',
  '/assets/bg/arena_data_concourse.webp',
  '/assets/bg/arena_cloud_observatory.webp',
  '/assets/bg/battle_stage_v3.webp',
];

export const ELITE_ARENA_BACKGROUND = '/assets/bg/arena_elite_corridor.webp';

export function resolveStageBackground(
  nodeType: 'battle' | 'elite' | 'boss',
  enemyDefIds: string[],
  floor = 1,
  seed = 1
): string {
  if (nodeType === 'boss') {
    for (const id of enemyDefIds) {
      const def = ENEMIES[id];
      if (def?.arenaBg) return def.arenaBg;
    }
    return '/assets/bg/boss_429_arena.webp';
  }
  if (nodeType === 'elite') {
    return ELITE_ARENA_BACKGROUND;
  }
  if (floor <= 1) {
    return NORMAL_ARENA_BACKGROUNDS[0];
  }
  const idx = Math.abs((seed + floor) % NORMAL_ARENA_BACKGROUNDS.length);
  return NORMAL_ARENA_BACKGROUNDS[idx];
}

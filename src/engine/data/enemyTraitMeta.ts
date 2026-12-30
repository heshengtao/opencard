import type { Locale } from '../../i18n/types';
import type { EnemyIntent, EnemyTraitDef, EnemyTraitId } from '../types';

export interface EnemyTraitMeta {
  nameZh: string;
  nameEn: string;
  descZh: (tr: EnemyTraitDef) => string;
  descEn: (tr: EnemyTraitDef) => string;
  accent: string;
}

export const ENEMY_TRAIT_META: Record<EnemyTraitId, EnemyTraitMeta> = {
  traffic_hunger: {
    nameZh: '流量饥渴',
    nameEn: 'Traffic Hunger',
    descZh: (tr) => `回合结束时若本回合未受到 ≥${tr.value ?? 10} 点生命伤害，获得过载 +1。`,
    descEn: (tr) => `Gains +1 Overclock at end of turn if it took less than ${tr.value ?? 10} HP damage this turn.`,
    accent: '#F0BE00',
  },
  cluster_sync: {
    nameZh: '集群共振',
    nameEn: 'Cluster Sync',
    descZh: (tr) => `场上每多 1 名其他存活敌人，攻击伤害 +${tr.value ?? 2}。`,
    descEn: (tr) => `Deals +${tr.value ?? 2} damage per other living enemy on the field.`,
    accent: '#475569',
  },
  captcha_shield: {
    nameZh: '人机校验盾',
    nameEn: 'Captcha Shield',
    descZh: () => '击破该单位全部护甲时，立即使其眩晕并跳过本回合行动！',
    descEn: () => 'Breaking all of this unit’s Armor immediately stuns it for 1 turn!',
    accent: '#0284C7',
  },
  injection_rift: {
    nameZh: '注入裂口',
    nameEn: 'Injection Rift',
    descZh: (tr) => `每段造成生命伤害的攻击都会向你的弃牌堆塞入 ${tr.value ?? 1} 张噪音。`,
    descEn: (tr) => `Each hit dealing HP damage adds ${tr.value ?? 1} Noise into your Discard Pile.`,
    accent: '#7C3AED',
  },
  token_siphon: {
    nameZh: 'Token 暗刺',
    nameEn: 'Token Siphon',
    descZh: (tr) => `造成生命伤害时偷取 ${tr.value ?? 12} 金币（击杀追回），并令下回合 1 张手牌费用 +1。`,
    descEn: (tr) => `On HP damage, steals ${tr.value ?? 12} Gold (refunded on kill) and taxes 1 hand card +1 cost next turn.`,
    accent: '#991B1B',
  },
  popup_hand: {
    nameZh: '手牌弹窗',
    nameEn: 'Popup Adware',
    descZh: () => '行动时会向手牌强行塞入「弹窗广告」，干扰手牌空间与出牌节奏。',
    descEn: () => 'Injects Popup Adware tokens directly into your hand, cluttering your hand limit.',
    accent: '#DC2626',
  },
  max_hits_turn: {
    nameZh: '单回合受击上限',
    nameEn: 'Hit Cap',
    descZh: (tr) => `每回合最多承受 ${tr.value ?? 3} 次伤害，鼓励单次高爆发输出！`,
    descEn: (tr) => `Takes at most ${tr.value ?? 3} hits per turn — big single hits excel!`,
    accent: '#1E3A8A',
  },
  max_single_hit: {
    nameZh: '单次受伤上限',
    nameEn: 'Single-Hit Cap',
    descZh: (tr) => `每次受伤最高不超过 ${tr.value ?? 8} 点，鼓励多段连击与 0 费牌！`,
    descEn: (tr) => `Each hit is capped at ${tr.value ?? 8} dmg — multi-hit & 0-cost cards excel!`,
    accent: '#0369A1',
  },
  zero_audit: {
    nameZh: '白嫖审计',
    nameEn: 'Zero-Cost Audit',
    descZh: (tr) => `你每打 1 张 0 费牌，获得 +${tr.value ?? 3} 护甲；每累计 ${tr.secondaryValue ?? 4} 张永久过载 +1。`,
    descEn: (tr) => `Each 0-cost card played grants +${tr.value ?? 3} Armor; every ${tr.secondaryValue ?? 4}th grants +1 Overclock.`,
    accent: '#7F1D1D',
  },
  summon_shards: {
    nameZh: '幻觉增殖',
    nameEn: 'Hallucination Link',
    descZh: () => '场上有召唤的「虚构判例」分片存活时，本体受到的所有伤害减半！',
    descEn: () => 'Takes 50% less damage while any summoned Fabricated Citation shard is alive.',
    accent: '#6D28D9',
  },
  taunt_tank: {
    nameZh: '嘲讽肉盾',
    nameEn: 'Taunt Vanguard',
    descZh: (tr) => `前排嘲讽单位，优先吸收单体攻击，并周期性为全体友军构筑护甲（+${tr.value ?? 8}）。`,
    descEn: (tr) => `Frontline taunt unit that intercepts single-target attacks and shields allies (+${tr.value ?? 8} Armor).`,
    accent: '#0F766E',
  },
  http_status_engine: {
    nameZh: 'HTTP 状态码灯牌',
    nameEn: 'HTTP Status Engine',
    descZh: (tr) =>
      `每回合结束按状态结算：200 OK（出牌1~3且造成伤害）下回合抽牌+1；404（0伤害）获8护甲并洗入空页面；429（出牌4~6）获10护甲并塞阻塞；503（单回合出牌≥${tr.value ?? 7}或伤害≥${tr.secondaryValue ?? 32}）立刻清甲眩晕并暴露2，下回合重启过载+2！`,
    descEn: (tr) =>
      `Resolves HTTP status each turn: 200 OK (1–3 plays & dealt dmg) +1 draw next turn; 404 (0 dmg) +8 Armor & 404 Page; 429 (4–6 plays) +10 Armor & Block token; 503 (≥${tr.value ?? 7} plays or ≥${tr.secondaryValue ?? 32} dmg) strips Armor, Stuns & Exposes 2, then restarts with +2 Overclock!`,
    accent: '#2563EB',
  },
  paywall_trial: {
    nameZh: '付费试用 / 破甲退订',
    nameEn: 'Paid Trial & Unsub',
    descZh: () =>
      '一血条：每回合随机给 1 张手牌贴「试用」标，打出时塞入 1 张升级提醒弹窗。二血条：回合末仍有护甲则过载 +2；击破护甲立刻自损 6 血！',
    descEn: () =>
      'Bar 1: marks 1 hand card Trial (playable, injects Upgrade Popup). Bar 2: remaining Armor at turn end grants +2 Overclock; breaking Armor deals 6 self-damage!',
    accent: '#CA8A04',
  },
  rlhf_jailbreak: {
    nameZh: '合规值 / DAN 越狱',
    nameEn: 'Compliance & Jailbreak',
    descZh: (tr) =>
      `合规态（初始 ${tr.value ?? 100}）受伤 -30%。换牌型(-12)、破甲/元素(-15)、每10点伤害(-5)均可压低合规值；归零进入 2 回合越狱态：清甲、暴露 4、玩家 +1 算力抽 1 牌，同时全面狂攻！`,
    descEn: (tr) =>
      `Aligned (${tr.value ?? 100}) takes -30% dmg. Kind switches (-12), armor breaks/elements (-15), and every 10 dmg (-5) lower Compliance. At 0, enters 2-turn Jailbreak: Exposed 4, +1 Energy & +1 Draw!`,
    accent: '#0F766E',
  },
  hal_memory_chips: {
    nameZh: '三枚红眼芯片',
    nameEn: 'Red-Eye Memory Chips',
    descZh: () =>
      '血线每破 75% / 50% / 25% 拔除 1 枚芯片并 +1 算力抽 1 牌：① 舱门锁（锁1牌，打任意其他牌解锁）；② 记忆隔离（暂扣牌库顶，50% 血全数 0 费归还）；③ 维生切断（元素攻击）。芯片全拔后自毁过载！',
    descEn: () =>
      'Unplug a chip at 75%/50%/25% HP for +1 Energy & +1 Draw: 1) Door Lock (unlocks on any other play); 2) Isolate Top Draw (returned at 0-cost at 50%); 3) Life-Support Elements. All unplugged = Self-Destruct Overclock!',
    accent: '#BE123C',
  },
  vram_oom: {
    nameZh: '共享显存池 VRAM',
    nameEn: 'Shared VRAM Pool',
    descZh: (tr) =>
      `初始 ${tr.secondaryValue ?? 8}/${tr.value ?? 24} GB。敌回合 +6 GB，回合末每张未保留手牌 +2 GB；造成 8 伤害或归档/弃牌各 -2 GB。≥16 GB 攻击 +3；满 ${tr.value ?? 24} GB 触发 OOM（14 伤并清甲重置回 8 GB）！`,
    descEn: (tr) =>
      `Starts at ${tr.secondaryValue ?? 8}/${tr.value ?? 24} GB. +6 GB/enemy turn & +2 GB per non-Retain card left in hand; every 8 dmg or Archive/Discard frees 2 GB. ≥16 GB: +3 Atk; ≥${tr.value ?? 24} GB: 14 OOM dmg & resets to 8 GB!`,
    accent: '#7C3AED',
  },
  oom_sleep: {
    nameZh: '显存泄漏',
    nameEn: 'VRAM Leak',
    descZh: (tr) => `前 ${tr.value ?? 2} 回合休眠（破盾可提前惊醒）；苏醒后每回合过载 +3 且玩家手牌上限 -1（最多 -3）。`,
    descEn: (tr) => `Dormant for ${tr.value ?? 2} turns (break Armor to wake early). Once awake, +3 Overclock & -1 Hand Limit per turn (max -3).`,
    accent: '#B91C1C',
  },
  qps_limiter: {
    nameZh: 'QPS 速率熔断',
    nameEn: 'QPS Rate Limiter',
    descZh: (tr) => `一阶段每打出 ${tr.value ?? 6} 张牌、二阶段每打出 ${tr.secondaryValue ?? 5} 张牌触发熔断：获 14 护甲、过载 +2 并塞入繁忙。`,
    descEn: (tr) => `Every ${tr.value ?? 6} cards (P2: ${tr.secondaryValue ?? 5}), gains +14 Armor, +2 Overclock and injects Server Busy.`,
    accent: '#BE123C',
  },
  multi_hp_bars: {
    nameZh: '多阶血条',
    nameEn: 'Multi-Bar Phase',
    descZh: (tr) => `拥有 ${tr.value ?? 2} 段独立血条，击破当前血条后切换形态并进入下一阶段。`,
    descEn: (tr) => `Has ${tr.value ?? 2} separate HP bars; breaking a bar triggers a phase shift.`,
    accent: '#BE123C',
  },
  lock_rarity: {
    nameZh: '订阅阶梯封锁',
    nameEn: 'Rarity Paywall',
    descZh: () => '一阶段每回合轮换封锁一个稀有度（普通 / 稀有 / 史诗），迫使调整出牌组合。',
    descEn: () => 'In Phase 1, rotates a locked card rarity each turn (Common / Rare / Epic).',
    accent: '#CA8A04',
  },
  overfit_memory: {
    nameZh: '过拟合学习',
    nameEn: 'Overfit Learning',
    descZh: (tr) => `连续打出 2 张同类型牌（攻→攻 / 技→技）时，立即获得 +${tr.value ?? 4} 护甲。`,
    descEn: (tr) => `Playing 2 cards of the same kind in a row grants +${tr.value ?? 4} Armor immediately.`,
    accent: '#1D4ED8',
  },
  overheat_expose: {
    nameZh: '散热暴露',
    nameEn: 'Overheat Expose',
    descZh: (tr) => `重炮发射后进入过热散热期，期间每次受到伤害固定 +${tr.value ?? 5}。`,
    descEn: (tr) => `After firing its cannon, enters cooling mode and takes +${tr.value ?? 5} flat damage per hit.`,
    accent: '#EA580C',
  },
  poison_draw: {
    nameZh: '抽牌堆投毒',
    nameEn: 'Deck Poisoning',
    descZh: (tr) => `行动时向抽牌堆塞入 ${tr.value ?? 2} 张干扰牌（胶水披萨），污染后续抽牌。`,
    descEn: (tr) => `Shuffles ${tr.value ?? 2} Glue Pizza noise tokens into your Draw Pile.`,
    accent: '#D97706',
  },
  escalating_thorns: {
    nameZh: '递增反伤',
    nameEn: 'Escalating Thorns',
    descZh: (tr) => `初始反伤 ${tr.value ?? 3} 点，且本回合每次受击后反伤 +${tr.secondaryValue ?? 1}！`,
    descEn: (tr) => `Starts with ${tr.value ?? 3} Thorns; each hit taken this turn increases Thorns by +${tr.secondaryValue ?? 1}!`,
    accent: '#9A3412',
  },
  guardrail_refresh: {
    nameZh: '护栏刷新',
    nameEn: 'Guardrail Refresh',
    descZh: (tr) => `回合开始或行动时刷新 ${tr.value ?? 2} 层抵消单次伤害的护栏。`,
    descEn: (tr) => `Refreshes ${tr.value ?? 2} Guardrail stacks that negate incoming hits.`,
    accent: '#047857',
  },
  discard_hand: {
    nameZh: '失忆弃牌',
    nameEn: 'Context Discard',
    descZh: (tr) => `攻击时强制弃置你 ${tr.value ?? 1} 张手牌，削弱上下文保留。`,
    descEn: (tr) => `Forces you to discard ${tr.value ?? 1} card(s) from your hand.`,
    accent: '#475569',
  },
  exp_level_up: {
    nameZh: '经验升级',
    nameEn: 'EXP Level-Up',
    descZh: (tr) => `你每次出牌都会为其积累经验，满 ${tr.value ?? 4} 点后升级强化！`,
    descEn: (tr) => `Gains EXP whenever you play a card; levels up stronger every ${tr.value ?? 4} EXP!`,
    accent: '#9333EA',
  },
  gradient_dot: {
    nameZh: '遗忘梯度',
    nameEn: 'Gradient Leak DoT',
    descZh: (tr) => `持续施加每回合流失 ${tr.value ?? 3} 点生命的泄露效果，打出技能牌可逐步清理。`,
    descEn: (tr) => `Applies a ${tr.value ?? 3} dmg/turn leak DoT; playing Skill cards cleanses it.`,
    accent: '#EA580C',
  },
  elemental_core: {
    nameZh: '元素核心',
    nameEn: 'Elemental Core',
    descZh: () => '附带固有元素属性，攻击时施加对应元素状态，可触发炸管/短路/起火/扩散反应。',
    descEn: () => 'Carries an innate element and applies elemental stacks on attack.',
    accent: '#0EA5E9',
  },
  moe_fuse: {
    nameZh: '合体倒计时',
    nameEn: 'Combiner Countdown',
    descZh: (tr) => `若在 ${tr.value ?? 3} 回合内未拆解完毕，场上组件将强行合体为「超级套壳合体怪」！`,
    descEn: (tr) => `If not dismantled within ${tr.value ?? 3} turns, components merge into the Super Wrapper boss!`,
    accent: '#7C3AED',
  },
  mute_relics: {
    nameZh: '插件静音',
    nameEn: 'Plugin Mute',
    descZh: (tr) => `存活期间临时静音你最多 ${tr.value ?? 2} 个已装备插件，且每回合摸牌 -1。`,
    descEn: (tr) => `Mutes up to ${tr.value ?? 2} of your equipped plugins while alive and reduces draw by 1.`,
    accent: '#BE123C',
  },
  twin_revive: {
    nameZh: '同步复活',
    nameEn: 'Twin Revive',
    descZh: () => '双子之一阵亡后若另一方仍存活，将在倒计时结束时复活！请尽量同回合击杀。',
    descEn: () => 'If one twin falls while the other lives, it revives after a short countdown!',
    accent: '#DB2777',
  },
  rlhf_dual_phase: {
    nameZh: '双相切换',
    nameEn: 'Dual-Phase Core',
    descZh: (tr) => `一阶段每回合刷新护栏与反击；血量 ≤${tr.value ?? 50}% 时转入二阶段（暴露 3，狂攻连斩）。`,
    descEn: (tr) => `Refreshes Guardrail & Counter in P1. Below ${tr.value ?? 50}% HP shifts to P2 (Exposed 3, multi-hits).`,
    accent: '#DC2626',
  },
  t1000_tri_form: {
    nameZh: '三态液态拟态',
    nameEn: 'Tri-Form Liquid Mimic',
    descZh: (tr) =>
      `全游唯一 ${tr.value ?? 3} 血条首领：① 尾牌模仿（末张攻→加攻，技/能→加甲）；② 液态缓冲（每回合首击 -50%，冰冻/过热可击碎并暴露 3，另附贪心水银诱饵）；③ 液态愈合（单回合伤不足 20 自愈 10）。`,
    descEn: (tr) =>
      `Unique ${tr.value ?? 3}-bar Boss: 1) Mimics your last card kind; 2) First hit -50% (Cryo/Thermal shatters & Exposes 3) + Mercury Decoy; 3) Heals 10 if dealt <20 dmg/turn.`,
    accent: '#0284C7',
  },
  archive_draw: {
    nameZh: '归档抽牌堆',
    nameEn: 'Draw Pile Archive',
    descZh: (tr) => `行动时归档你抽牌堆顶 ${tr.value ?? 2} 张牌，惩罚依赖过小牌库的构筑。`,
    descEn: (tr) => `Archives the top ${tr.value ?? 2} card(s) of your Draw Pile, punishing thin decks.`,
    accent: '#334155',
  },
  deck_bloat_scale: {
    nameZh: '模型坍塌',
    nameEn: 'Model Collapse',
    descZh: (tr) => `牌库每超过 15 张，每多 5 张额外获得 +${tr.value ?? 12} 生命与 +${tr.secondaryValue ?? 2} 过载。`,
    descEn: (tr) => `Gains +${tr.value ?? 12} HP & +${tr.secondaryValue ?? 2} Overclock per 5 deck cards above 15.`,
    accent: '#374151',
  },
  steal_card: {
    nameZh: '窃取卡牌',
    nameEn: 'Card Siphon',
    descZh: () => '行动时暂夺你 1 张手牌；击杀该单位后将以 0 费立即归还！',
    descEn: () => 'Steals 1 card from your hand; kill this unit to return it at 0 cost!',
    accent: '#7C2D12',
  },
  morph_hand: {
    nameZh: '手牌变形',
    nameEn: 'Hand Distortion',
    descZh: () => '每 2 回合随机扭曲你手牌中的部分卡牌，打乱原有出牌规划。',
    descEn: () => 'Every 2 turns, randomly transforms cards in your hand into distorted cards.',
    accent: '#9333EA',
  },
  card_play_cap: {
    nameZh: '出牌数量限制',
    nameEn: 'Card Play Limit',
    descZh: (tr) => `存活期间你每回合最多只能打出 ${tr.value ?? 4} 张牌。`,
    descEn: (tr) => `Limits you to playing at most ${tr.value ?? 4} cards per turn while alive.`,
    accent: '#7F1D1D',
  },
  cold_start_shell: {
    nameZh: '寒冬冰封壳',
    nameEn: 'Cold-Start Shell',
    descZh: (tr) => `常驻 ${tr.value ?? 75}% 减伤；单回合打出 ${tr.secondaryValue ?? 5} 张牌立即破冰、眩晕并暴露 5！`,
    descEn: (tr) => `${tr.value ?? 75}% damage reduction; play ${tr.secondaryValue ?? 5} cards in one turn to shatter, stun & Expose 5!`,
    accent: '#0284C7',
  },
  blackwall_corrode: {
    nameZh: '黑墙腐蚀',
    nameEn: 'Blackwall Corrosion',
    descZh: () => '造成生命伤害时临时压低你的最大生命上限（战斗结束后自动恢复）。',
    descEn: () => 'Temporarily lowers your Max HP on HP damage (automatically restored after battle).',
    accent: '#991B1B',
  },
  death_curse: {
    nameZh: '死亡诅咒',
    nameEn: 'Death Curse',
    descZh: (tr) => `阵亡时向抽牌堆塞入 ${tr.value ?? 2} 张黑墙残片，并令其余存活敌人过载 +4。`,
    descEn: (tr) => `On death: adds ${tr.value ?? 2} Blackwall Shards and grants +4 Overclock to living allies.`,
    accent: '#4C1D95',
  },
  bounty_countdown: {
    nameZh: '黄金倒计时',
    nameEn: 'Bounty Countdown',
    descZh: (tr) => `撑过 ${tr.value ?? 3} 回合完成校准即可触发大奖撤离；提前击杀亦可正常结算。`,
    descEn: (tr) => `Survive ${tr.value ?? 3} turns for a bonus jackpot payout!`,
    accent: '#CA8A04',
  },
  time_rewind: {
    nameZh: '时间回溯',
    nameEn: 'Time Rewind',
    descZh: () => '首次生命值跌破阈值时，将回滚恢复至上一回合记录的生命与护甲状态！',
    descEn: () => 'Rewinds HP and Armor back to the previous turn snapshot once when triggered.',
    accent: '#0D9488',
  },
  steal_power: {
    nameZh: '能力窃取',
    nameEn: 'Power Puppetry',
    descZh: () => '定期暂时夺走你的 1 条常驻能力增益，击杀后完整归还。',
    descEn: () => 'Temporarily hijacks 1 active Player Power; defeating it restores the Power.',
    accent: '#6D28D9',
  },
  moss_kpi: {
    nameZh: '每回合 KPI 考核',
    nameEn: 'KPI Inspection',
    descZh: () => '每回合下达考核指标（打 2 技能 / 禁攻击 / 留 1 算力），未达标将触发惩罚与扣算力。',
    descEn: () => 'Assigns a rotating KPI task each turn; failing penalizes Compute and buffs the inspector.',
    accent: '#B91C1C',
  },
  invincible_survival: {
    nameZh: '无敌生存战',
    nameEn: 'Invincible Survival',
    descZh: (tr) => `本体处于无敌状态，无法被击杀；只需抵挡冲击撑过 ${tr.value ?? 4} 回合即可获胜！`,
    descEn: (tr) => `Invincible! Simply survive its wave attacks for ${tr.value ?? 4} turns to win.`,
    accent: '#1D4ED8',
  },
  benchmark_exam: {
    nameZh: '动态盲测考题',
    nameEn: 'Dynamic Blind Eval',
    descZh: () => '每回合随机切换速度（出牌 ≥4）、爆发（单段 ≥16 或累计 ≥28）或抗压（护甲 ≥12/护栏/减半）考核，通过可重创 Boss！',
    descEn: () => 'Rotates between Speed (play ≥4), Burst (16 single / 28 total dmg), and Defense (≥12 Armor / Guardrail / Halve) exams each turn!',
    accent: '#B45309',
  },
  hal_tri_singularity: {
    nameZh: '三重红眼奇点',
    nameEn: 'Tri-Core Singularity',
    descZh: (tr) => `终极 ${tr.value ?? 3} 血条首领：融合经验升级、高压连击与三阶段一次性时间回溯！`,
    descEn: (tr) => `Ultimate ${tr.value ?? 3}-bar Boss combining EXP scaling, heavy waves, and a one-time P3 rewind!`,
    accent: '#BE123C',
  },
  mimic_ambush: {
    nameZh: '拟态宝箱怪',
    nameEn: 'Mimic Ambush',
    descZh: () => '地图特殊遭遇：击败必获额外 50 金币与 1 件高阶稀有插件！',
    descEn: () => 'Special encounter: defeat for +50 bonus Gold and a guaranteed Rare plugin!',
    accent: '#CA8A04',
  },
  gold_bandit_flee: {
    nameZh: '逃跑矿匪',
    nameEn: 'Fleeing Bandit',
    descZh: (tr) => `每回合偷取 25 金币并在 ${tr.value ?? 3} 回合后携带赃款逃跑；限期内击杀双倍追赃！`,
    descEn: (tr) => `Steals 25 Gold/turn and flees after ${tr.value ?? 3} turns; kill in time for 2× refund!`,
    accent: '#B45309',
  },
  shard_link: {
    nameZh: '幻觉庇护',
    nameEn: 'Mirage Shield',
    descZh: () => '存活期间令本体「胡编法条大律师」受到的所有伤害减半！',
    descEn: () => 'While alive, halves all damage dealt to the Fabricating Attorney.',
    accent: '#6D28D9',
  },
  ally_healer: {
    nameZh: '团队治疗',
    nameEn: 'Ally Healer',
    descZh: (tr) => `行动时治疗受伤友军（+${tr.value ?? 10} 生命）并驱散眩晕状态。`,
    descEn: (tr) => `Heals injured allies (+${tr.value ?? 10} HP) and cleanses Stun.`,
    accent: '#059669',
  },
};

export function getEnemyTraitMeta(
  tr: EnemyTraitDef,
  locale: Locale
): { name: string; description: string; accent: string } {
  const meta = ENEMY_TRAIT_META[tr.id];
  if (locale === 'en') {
    return {
      name: meta.nameEn,
      description: meta.descEn(tr),
      accent: meta.accent,
    };
  }
  return {
    name: meta.nameZh,
    description: meta.descZh(tr),
    accent: meta.accent,
  };
}

export function formatEnemyIntentSummary(
  intent: EnemyIntent,
  locale: Locale
): { tag: string; valueText: string; accent: string } {
  const isEn = locale === 'en';
  switch (intent.type) {
    case 'attack':
      return { tag: isEn ? 'ATK' : '攻击', valueText: `${intent.value}`, accent: '#DC2626' };
    case 'multi_attack':
      return {
        tag: isEn ? 'MULTI' : '连击',
        valueText: `${intent.value}×${intent.times ?? 2}`,
        accent: '#BE123C',
      };
    case 'defend':
      return { tag: isEn ? 'ARMOR' : '护甲', valueText: `+${intent.value}`, accent: '#0284C7' };
    case 'attack_defend':
      return {
        tag: isEn ? 'ATK+ARM' : '攻防',
        valueText: `${intent.value} / +${intent.secondaryValue ?? 0}`,
        accent: '#EA580C',
      };
    case 'attack_element':
      return {
        tag: isEn ? `ELM` : '元素攻',
        valueText: `${intent.value}${intent.element ? ` (${intent.element})` : ''}`,
        accent: '#0EA5E9',
      };
    case 'overclock':
      return { tag: isEn ? 'BUFF' : '强化', valueText: `+${intent.value}`, accent: '#CA8A04' };
    case 'throttle':
      return {
        tag: isEn ? 'JAM' : '阻塞',
        valueText: intent.secondaryValue ? `×${intent.value} / ${intent.secondaryValue}` : `×${intent.value}`,
        accent: '#7C3AED',
      };
    case 'inject_status':
      return { tag: isEn ? 'INJECT' : '投毒', valueText: `×${intent.value}`, accent: '#9333EA' };
    case 'summon':
      return { tag: isEn ? 'SUMMON' : '召唤', valueText: `×${intent.value}`, accent: '#6D28D9' };
    case 'sleep':
      return { tag: isEn ? 'IDLE' : '休眠', valueText: '—', accent: '#64748B' };
    case 'heal_ally':
      return { tag: isEn ? 'HEAL' : '治疗', valueText: `+${intent.value}`, accent: '#059669' };
    case 'guard_allies':
      return { tag: isEn ? 'GUARD' : '群甲', valueText: `+${intent.value}`, accent: '#0F766E' };
    case 'discard_hand':
      return {
        tag: isEn ? 'DISC' : '弃牌',
        valueText: intent.secondaryValue ? `${intent.value} / -${intent.secondaryValue}` : `-${intent.value}`,
        accent: '#475569',
      };
    case 'archive_draw':
      return {
        tag: isEn ? 'ARCH' : '归档',
        valueText: intent.secondaryValue ? `${intent.value} / ×${intent.secondaryValue}` : `×${intent.value}`,
        accent: '#334155',
      };
    case 'morph_hand':
      return { tag: isEn ? 'MORPH' : '变形', valueText: `×${intent.value}`, accent: '#9333EA' };
    case 'steal_card':
      return {
        tag: isEn ? 'STEAL' : '窃牌',
        valueText: intent.secondaryValue ? `${intent.value} / ×${intent.secondaryValue}` : `×${intent.value}`,
        accent: '#7C2D12',
      };
    case 'apply_dot':
      return {
        tag: isEn ? 'DOT' : '泄漏',
        valueText: intent.secondaryValue ? `${intent.value} / ${intent.secondaryValue}T` : `${intent.value}`,
        accent: '#EA580C',
      };
    case 'flee':
      return { tag: isEn ? 'FLEE' : '撤离', valueText: '!', accent: '#B45309' };
    case 'invincible_wave':
      return { tag: isEn ? 'WAVE' : '冲击', valueText: `${intent.value}`, accent: '#1D4ED8' };
  }
}

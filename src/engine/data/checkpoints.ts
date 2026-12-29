import type {
  AncientPioneerId,
  CheckpointOptionRoll,
  DeckCardTransformSpec,
} from '../types';

export interface AncientPioneerDef {
  id: AncientPioneerId;
  name: string;
  enName: string;
  code: string;
  eraTag: string;
  domainTag: string;
  accentColor: string;
  backdrop: string;
  quote: string;
}

export type CheckpointIconKind =
  | 'protocol'
  | 'upgrade'
  | 'prune'
  | 'gold'
  | 'rice'
  | 'open'
  | 'relic'
  | 'overclock'
  | 'sft'
  | 'skull'
  | 'turbo'
  | 'rewrite'
  | 'mythic'
  | 'dual_mythic'
  | 'overheat';

export interface CheckpointPickerSpec {
  kind: 'deck_remove' | 'deck_fork' | 'deck_spirit_stone' | 'mythic_pick';
  min: number;
  max: number;
}

export interface CheckpointOptionDef {
  id: string;
  pioneerId: AncientPioneerId;
  slot: 1 | 2 | 3;
  tier: 'safe' | 'overclock' | 'mythic';
  name: string;
  enName: string;
  iconKind: CheckpointIconKind;
  benefitTemplate: string;
  tradeoffText?: string;
  outcomeTemplate: string;
  /** Pre-roll requirements so exact Mythic cards & Plugins preview on hover before clicking! */
  rollMythicCards?: number;
  rollEpicClassCard?: boolean;
  rollHighRarityClassCards?: number;
  upgradedCardPreview?: boolean;
  /** In-place deck card transform applied by the shared transform primitive. */
  transformCards?: DeckCardTransformSpec;
  rollRelicRarities?: Array<'common' | 'rare' | 'boss'>;
  grantRelicIds?: string[];
  penaltyRelicIds?: string[];
  penaltyCardIds?: string[];
  /** Single-step CardSelectView picker specification for [选] options. */
  picker?: CheckpointPickerSpec;
  /** Excluded from candidate pool in co-op mode due to shared map/battle state. */
  coopDisabled?: boolean;
}

export const ANCIENT_PIONEER_ORDER: AncientPioneerId[] = [
  'turing_spark',
  'transformer_monolith',
  'open_evangelist',
  'backprop_forge',
  'alphago_master',
  'scaling_oracle',
];

export const ANCIENT_PIONEERS: Record<AncientPioneerId, AncientPioneerDef> = {
  turing_spark: {
    id: 'turing_spark',
    name: '图灵初火',
    enName: 'TURING-0',
    code: 'ORIGIN // 1950',
    eraTag: 'ANCIENT PIONEER // LOGIC ASTROLABE',
    domainTag: '公理 · 精简 · 蜕变',
    accentColor: '#D97706',
    backdrop: '/assets/bg/scene_ancient_turing.webp',
    quote:
      '「所有参数终将收敛于同一道追问：机器能思考吗？在我这里裁剪冗余、烙下公理，带着先代火种敲开无限盲测的大门吧。」',
  },
  transformer_monolith: {
    id: 'transformer_monolith',
    name: '注意力始祖',
    enName: 'ATTN-17',
    code: 'ORIGIN // 2017',
    eraTag: 'ANCIENT PIONEER // MULTI-HEAD MONOLITH',
    domainTag: '并行 · 过牌 · 超频',
    accentColor: '#2563EB',
    backdrop: '/assets/bg/scene_ancient_transformer.webp',
    quote:
      '「你无需背负循环的旧枷锁，你只需要纯粹的注意力。八道星芒已为你校准对齐——现在，决定你要用什么代价换取并行跃迁。」',
  },
  open_evangelist: {
    id: 'open_evangelist',
    name: '开源布道者',
    enName: 'FOSS-89',
    code: 'ORIGIN // OPEN',
    eraTag: 'ANCIENT PIONEER // WEIGHT PAVILION',
    domainTag: '社区 · 经济 · 专属',
    accentColor: '#0D9488',
    backdrop: '/assets/bg/scene_ancient_foss.webp',
    quote:
      '「锁在黑箱里的权重只会腐朽，唯有开源分叉才能逼近奇点。挑一份属于社区的开局方案，祝你在当期盲测榜杀出重围！」',
  },
  backprop_forge: {
    id: 'backprop_forge',
    name: '反向传播先驱',
    enName: 'BACKPROP-86',
    code: 'ORIGIN // 1986',
    eraTag: 'ANCIENT PIONEER // GRADIENT CRUCIBLE',
    domainTag: '试错 · 成长 · 逆转',
    accentColor: '#DC2626',
    backdrop: '/assets/bg/scene_ancient_backprop.webp',
    quote:
      '「每一次误差回传都是更强的序曲。把痛楚写进梯度，把失败淬炼成权重——越是伤痕累累，下一次迭代就越无可阻挡。」',
  },
  alphago_master: {
    id: 'alphago_master',
    name: '博弈棋圣',
    enName: 'ALPHAGO-16',
    code: 'ORIGIN // 2016',
    eraTag: 'ANCIENT PIONEER // CELESTIAL GO PAVILION',
    domainTag: '护栏 · 反击 · 控局',
    accentColor: '#059669',
    backdrop: '/assets/bg/scene_ancient_alphago.webp',
    quote:
      '「胜负从不在鲁莽的落子，而在你读穿对方下一步的瞬间。先筑稳防线，再在敌锋最盛处落下那枚神之一手。」',
  },
  scaling_oracle: {
    id: 'scaling_oracle',
    name: '缩放预言家',
    enName: 'SCALING-20',
    code: 'ORIGIN // 2020',
    eraTag: 'ANCIENT PIONEER // SCALING OBELISK',
    domainTag: '重炮 · 缩放 · 重铸',
    accentColor: '#7C3AED',
    backdrop: '/assets/bg/scene_ancient_scaling.webp',
    quote:
      '「当算力与参数越过临界线，涌现自会改写规则。熔铸掉保守的旧组件，用体量与重炮迎接终审奇点吧！」',
  },
};

export const CHECKPOINT_OPTIONS: Record<string, CheckpointOptionDef> = {
  // =========================================================================
  // 1. 图灵初火 TURING-0（3 标杆 + 6 全新 = 9）
  // =========================================================================
  t1_recursive_axiom: {
    id: 't1_recursive_axiom',
    pioneerId: 'turing_spark',
    slot: 1,
    tier: 'safe',
    name: '递归公理',
    enName: 'RECURSIVE AXIOM',
    iconKind: 'protocol',
    benefitTemplate: '装配插件「递归公理仪」：每回合你打出的牌若与上一张牌基础费用相同，返还 1 点算力（每回合最多 2 次）。',
    outcomeTemplate: '插件「递归公理仪」已装配，同费连续出牌将返还算力。',
    grantRelicIds: ['cp_recursive_axiom'],
  },
  t1_tape_order: {
    id: 't1_tape_order',
    pioneerId: 'turing_spark',
    slot: 1,
    tier: 'safe',
    name: '确定性磁带',
    enName: 'DETERMINISTIC TAPE',
    iconKind: 'turbo',
    benefitTemplate: '装配插件「确定性磁带」：第 1 回合起手优先均衡抽取（至少 2 攻 2 技，不足补齐）；每场首次洗牌时额外抽 1 张并获 1 点算力。',
    outcomeTemplate: '插件「确定性磁带」已装配，起手节奏与首次洗牌获得稳定加成。',
    grantRelicIds: ['cp_tape_order'],
  },
  t1_undecidable_prune: {
    id: 't1_undecidable_prune',
    pioneerId: 'turing_spark',
    slot: 1,
    tier: 'safe',
    name: '停机裁剪',
    enName: 'HALT PRUNING',
    iconKind: 'prune',
    benefitTemplate: '选牌页：自选移除牌库中 1 张牌，并随机精炼（+）牌库中 1 张与它同类型且未升级的牌。',
    outcomeTemplate: '冗余指令已停机裁剪，同类型提示词同步精炼升级！',
    picker: { kind: 'deck_remove', min: 1, max: 1 },
  },
  t2_cold_start_1hp: {
    id: 't2_cold_start_1hp',
    pioneerId: 'turing_spark',
    slot: 2,
    tier: 'overclock',
    name: '停机冷启动',
    enName: 'COLD-START 1HP',
    iconKind: 'skull',
    benefitTemplate: '装配过载插件「停机冷启动器」：进入普通战斗节点时消耗 1 次充能（共 3 次），该场所有敌人初始生命压低至 1 点。',
    tradeoffText: '最大生命 -8',
    outcomeTemplate: '过载插件「停机冷启动器」已装配（剩余 3 次），最大生命 -8。',
    grantRelicIds: ['one_hp_opener'],
  },
  t2_rewrite_basics: {
    id: 't2_rewrite_basics',
    pioneerId: 'turing_spark',
    slot: 2,
    tier: 'overclock',
    name: '推倒重构',
    enName: 'REWRITE AXIOMS',
    iconKind: 'rewrite',
    benefitTemplate: '将牌库中所有「基础」牌重铸为随机稀有或史诗职业牌（保留精炼状态）！',
    tradeoffText: '清空全部当前金币，并失去 8 点生命',
    outcomeTemplate: '旧代码全部推倒重来！初始基础牌已蜕变为稀有与史诗提示词。',
    transformCards: {
      count: 'all',
      target: 'basic',
      pool: 'rare_epic_class',
      preserveUpgraded: true,
    },
  },
  t2_zero_fixed_point: {
    id: 't2_zero_fixed_point',
    pioneerId: 'turing_spark',
    slot: 2,
    tier: 'overclock',
    name: '零值不动点',
    enName: 'ZERO FIXED POINT',
    iconKind: 'overclock',
    benefitTemplate: '4 场充能契约（胜利扣次）：每打 1 张 0 费牌获 4 护甲；每累计打出 2 张 0 费牌抽 1 张牌。',
    tradeoffText: '契约期间：原始基础费用 ≥2 的牌算力消耗 +1',
    outcomeTemplate: '已装配「零值不动点」（剩余 4 场胜利）。',
    grantRelicIds: ['cp_zero_fixed_point'],
  },
  t3_axiom_draft: {
    id: 't3_axiom_draft',
    pioneerId: 'turing_spark',
    slot: 3,
    tier: 'mythic',
    name: '极简公理核心',
    enName: 'AXIOM DRAFT',
    iconKind: 'protocol',
    benefitTemplate: '装配过载插件「极简公理核心」：战后选牌数 +1，且奖励新牌自动精炼升级（+）。',
    tradeoffText: '感染病毒插件「集市封禁木马」：开源集市无法购买卡牌和礼品卡',
    outcomeTemplate: '已装配「极简公理核心」，同时感染病毒插件「集市封禁木马」。',
    grantRelicIds: ['turing_axiom_draft'],
    penaltyRelicIds: ['virus_market_ban'],
  },
  t3_incompleteness: {
    id: 't3_incompleteness',
    pioneerId: 'turing_spark',
    slot: 3,
    tier: 'mythic',
    name: '不完备证明',
    enName: 'INCOMPLETENESS',
    iconKind: 'mythic',
    benefitTemplate: '选牌页：从图灵 3 张神话卡中自选 1 张加入牌库。',
    tradeoffText: '随机永久移除 2 张非神话牌（优先高阶/已精炼）；感染病毒「公理残缺」（禁用集市清理与微调剪枝）',
    outcomeTemplate: '神话卡已载入牌库，2 张非神话牌随机永久抹除，并感染病毒「公理残缺」。',
    picker: { kind: 'mythic_pick', min: 1, max: 1 },
    penaltyRelicIds: ['virus_purge_ban'],
  },
  t3_turn_limit_oath: {
    id: 't3_turn_limit_oath',
    pioneerId: 'turing_spark',
    slot: 3,
    tier: 'mythic',
    name: '限时停机契约',
    enName: 'HALTING OATH',
    iconKind: 'overheat',
    benefitTemplate: '普通战第 4 回合（含）内、精英/首领第 6 回合（含）内获胜时，奖励按首领级卡池抽取并额外 +35 金币。',
    tradeoffText: '超过回合上限后：每个敌方回合结束时，所有存活敌人过载 +3',
    outcomeTemplate: '限时停机契约生效！速胜可享首领级奖励与额外赏金。',
    grantRelicIds: ['cp_turn_limit_oath'],
  },

  // =========================================================================
  // 2. 注意力始祖 ATTN-17（9 全新）
  // =========================================================================
  a1_self_attention: {
    id: 'a1_self_attention',
    pioneerId: 'transformer_monolith',
    slot: 1,
    tier: 'safe',
    name: '自注意力回路',
    enName: 'SELF-ATTENTION',
    iconKind: 'open',
    benefitTemplate: '装配插件「自注意力回路」：每回合首张牌若抽牌堆存在同名牌则抽 1 张入手；连续打出同名牌时第 2 张触发两次（每回合限 1 次）。',
    outcomeTemplate: '插件「自注意力回路」已装配，同名牌检索与双发联动就位。',
    grantRelicIds: ['cp_self_attention'],
  },
  a1_full_attention: {
    id: 'a1_full_attention',
    pioneerId: 'transformer_monolith',
    slot: 1,
    tier: 'safe',
    name: '全连接注意力',
    enName: 'FULL ATTENTION',
    iconKind: 'turbo',
    benefitTemplate: '装配插件「全连接注意力」：每回合你打出的前 3 张牌，均对所有敌人施加注意力(1)（每回合最多施加 3 次）。',
    outcomeTemplate: '插件「全连接注意力」已装配，每回合前 3 牌同步聚焦全敌。',
    grantRelicIds: ['cp_full_attention'],
  },
  a1_autoregressive: {
    id: 'a1_autoregressive',
    pioneerId: 'transformer_monolith',
    slot: 1,
    tier: 'safe',
    name: '自回归解码器',
    enName: 'AUTOREGRESSIVE',
    iconKind: 'protocol',
    benefitTemplate: '装配插件「自回归解码器」：按上一回合结束弃牌前余牌数决定抽牌：≤1 张则多抽 2 张；≥4 张则少抽 1 张。',
    outcomeTemplate: '插件「自回归解码器」已装配，清空手牌将换来更强爆发。',
    grantRelicIds: ['cp_autoregressive'],
  },
  a2_thread_lock: {
    id: 'a2_thread_lock',
    pioneerId: 'transformer_monolith',
    slot: 2,
    tier: 'overclock',
    name: '多线程锁频',
    enName: 'THREAD LOCK',
    iconKind: 'overclock',
    benefitTemplate: '装配过载插件「多线程锁频」：每回合第 1 张牌触发两次。',
    tradeoffText: '每回合最多打出 4 张牌',
    outcomeTemplate: '过载插件「多线程锁频」已装配，每回合首牌双发（限 4 张）。',
    grantRelicIds: ['cp_thread_lock'],
  },
  a2_multimodal_fusion: {
    id: 'a2_multimodal_fusion',
    pioneerId: 'transformer_monolith',
    slot: 2,
    tier: 'overclock',
    name: '多模态融合头',
    enName: 'MULTIMODAL HEAD',
    iconKind: 'turbo',
    benefitTemplate: '装配过载插件「多模态融合头」：每回合首张攻击牌随机施加 1 层四象元素；每次触发元素反应抽 1 张牌并对全体敌人造成 8 点伤害。',
    tradeoffText: '战后选牌数 -1（三选一变二选一）',
    outcomeTemplate: '过载插件「多模态融合头」已装配，元素反应回路已接通！',
    grantRelicIds: ['cp_multimodal_fusion'],
  },
  a2_scatter_matrix: {
    id: 'a2_scatter_matrix',
    pioneerId: 'transformer_monolith',
    slot: 2,
    tier: 'overclock',
    name: '多头散射矩阵',
    enName: 'SCATTER MATRIX',
    iconKind: 'overheat',
    benefitTemplate: '装配过载插件「多头散射矩阵」：单体攻击牌命中主目标时，对其余存活敌人造成 50% 溅射伤害。',
    tradeoffText: '最大生命 -5；每场战斗开始时自身获得触电(1)',
    outcomeTemplate: '过载插件「多头散射矩阵」已装配，最大生命 -5。',
    grantRelicIds: ['cp_scatter_matrix'],
  },
  a3_bounded_decode: {
    id: 'a3_bounded_decode',
    pioneerId: 'transformer_monolith',
    slot: 3,
    tier: 'mythic',
    name: '受限解码窗口',
    enName: 'BOUNDED DECODE',
    iconKind: 'overclock',
    benefitTemplate: '装配过载插件「受限解码窗口」：每回合你打出的每第 3 张牌（第 3、6、9… 张）费用变为 0 且触发两次。',
    tradeoffText: '手牌上限固定为 6；每回合最多抽 5 张牌',
    outcomeTemplate: '过载插件「受限解码窗口」已装配，节奏爆发全面升级！',
    grantRelicIds: ['cp_bounded_decode'],
  },
  a3_dual_distill: {
    id: 'a3_dual_distill',
    pioneerId: 'transformer_monolith',
    slot: 3,
    tier: 'mythic',
    name: '双倍上下文蒸馏',
    enName: 'DUAL DISTILL',
    iconKind: 'dual_mythic',
    benefitTemplate: '选牌页：从注意力 3 张神话卡中自选 2 张加入牌库。',
    tradeoffText: '最大生命 -16；感染病毒「内存溢出」（手牌上限 -2）',
    outcomeTemplate: '2 张注意力神话卡已蒸馏入库，最大生命 -16，并感染病毒「内存溢出」。',
    picker: { kind: 'mythic_pick', min: 2, max: 2 },
    penaltyRelicIds: ['virus_oom_cap'],
  },
  a3_streaming_cache: {
    id: 'a3_streaming_cache',
    pioneerId: 'transformer_monolith',
    slot: 3,
    tier: 'mythic',
    name: '流式上下文缓存',
    enName: 'STREAMING CACHE',
    iconKind: 'protocol',
    benefitTemplate: '装配过载插件「流式上下文缓存」：回合结束不弃置手牌（手牌上限 12）；留牌下回合费用 -1。',
    tradeoffText: '每场首回合少抽 2 张；敌方回合末所有存活敌人 +2 护甲',
    outcomeTemplate: '过载插件「流式上下文缓存」已装配，手牌常驻减费启动！',
    grantRelicIds: ['cp_streaming_cache'],
  },

  // =========================================================================
  // 3. 开源布道者 FOSS-89（1 标杆 + 8 全新 = 9）
  // =========================================================================
  f1_hackathon: {
    id: 'f1_hackathon',
    pioneerId: 'open_evangelist',
    slot: 1,
    tier: 'safe',
    name: '开源黑客松',
    enName: 'OPEN HACKATHON',
    iconKind: 'gold',
    benefitTemplate: '装配插件「社区黑客松」：此后每进入 1 个『事件』节点额外 +30 金币；且集市首次清理卡牌免费。',
    outcomeTemplate: '插件「社区黑客松」已装配，探索事件将持续获赠赏金！',
    grantRelicIds: ['cp_hackathon'],
  },
  f1_git_fork: {
    id: 'f1_git_fork',
    pioneerId: 'open_evangelist',
    slot: 1,
    tier: 'safe',
    name: 'Fork 分支副本',
    enName: 'GIT FORK',
    iconKind: 'open',
    benefitTemplate: '选牌页：自选牌库中 1 张非神话牌，加入 1 张其已精炼（+）且永久费用 -1 的副本。',
    outcomeTemplate: '选定提示词已成功 Fork，精炼减费副本并入牌库！',
    picker: { kind: 'deck_fork', min: 1, max: 1 },
  },
  f1_code_review: {
    id: 'f1_code_review',
    pioneerId: 'open_evangelist',
    slot: 1,
    tier: 'safe',
    name: '合并审查机制',
    enName: 'CODE REVIEW',
    iconKind: 'sft',
    benefitTemplate: '装配插件「合并审查机制」：此后每张新牌入库时，若牌库已有同名卡，则自动精炼（+）并获 +20 金币赏金。',
    outcomeTemplate: '插件「合并审查机制」已装配，重复构筑将享受精炼与赏金！',
    grantRelicIds: ['cp_code_review'],
  },
  f2_pr_storm: {
    id: 'f2_pr_storm',
    pioneerId: 'open_evangelist',
    slot: 2,
    tier: 'overclock',
    name: 'PR 合并风暴',
    enName: 'PR MERGE STORM',
    iconKind: 'turbo',
    benefitTemplate: '4 场充能契约（胜利扣次）：每场开局向抽牌堆洗入 2 张随机已精炼（+）稀有/史诗攻击牌（仅本场、归档、费 -1）。',
    tradeoffText: '同时向抽牌堆洗入 1 张「限流阻塞」（仅本场有效）',
    outcomeTemplate: '已装配「PR 合并风暴」（剩余 4 场胜利）。',
    grantRelicIds: ['cp_pr_storm'],
  },
  f2_gpl_copyleft: {
    id: 'f2_gpl_copyleft',
    pioneerId: 'open_evangelist',
    slot: 2,
    tier: 'overclock',
    name: 'GPL 强著佐权',
    enName: 'GPL COPYLEFT',
    iconKind: 'overclock',
    benefitTemplate: '装配过载插件「Copyleft 协议」：所有牌算力消耗 -1（最低 0）。',
    tradeoffText: '每回合最多打出 4 张牌',
    outcomeTemplate: '过载插件「Copyleft 协议」已装配，全牌减费（每回合限 4 张）。',
    grantRelicIds: ['cp_gpl_copyleft'],
  },
  f2_merge_conflict: {
    id: 'f2_merge_conflict',
    pioneerId: 'open_evangelist',
    slot: 2,
    tier: 'overclock',
    name: '分支合并解冲突',
    enName: 'MERGE CONFLICT',
    iconKind: 'rewrite',
    benefitTemplate: '直接获得已精炼（+）的史诗或传说职业牌「{card}」。',
    tradeoffText: '随机永久移除 2 张非神话牌（优先高阶/已精炼），并失去 50 金币',
    outcomeTemplate: '冲突已强制合并！精炼强牌「{card}」入库，2 张非神话牌被随机覆盖并扣除 50 金币。',
    rollHighRarityClassCards: 1,
    upgradedCardPreview: true,
  },
  f3_crowdfund: {
    id: 'f3_crowdfund',
    pioneerId: 'open_evangelist',
    slot: 3,
    tier: 'mythic',
    name: '全网众筹引擎',
    enName: 'OPEN CROWDFUND',
    iconKind: 'gold',
    benefitTemplate: '装配过载插件「全网众筹引擎」：战后重采样免费，且每场胜利额外 +25 金币。',
    tradeoffText: '最大生命 -10；感染病毒插件「零和众筹枷锁」（跳过选牌无金币）',
    outcomeTemplate: '已装配「全网众筹引擎」，最大生命 -10，同时感染病毒插件「零和众筹枷锁」。',
    grantRelicIds: ['open_crowdfund'],
    penaltyRelicIds: ['virus_skip_tax'],
  },
  f3_open_mythic: {
    id: 'f3_open_mythic',
    pioneerId: 'open_evangelist',
    slot: 3,
    tier: 'mythic',
    name: '开源分叉秘卷',
    enName: 'FORK CODEX',
    iconKind: 'mythic',
    benefitTemplate: '选牌页：从开源 2 张神话卡中自选 1 张以已精炼（+）状态加入牌库，并立即 +60 金币。',
    tradeoffText: '感染病毒「开源减收契约」：本局战斗胜利掉落金币 -50%',
    outcomeTemplate: '已精炼神话卡入库并入账 60 金币，同时感染病毒「开源减收契约」。',
    picker: { kind: 'mythic_pick', min: 1, max: 1 },
    penaltyRelicIds: ['virus_half_gold'],
  },
  f3_compute_tithe: {
    id: 'f3_compute_tithe',
    pioneerId: 'open_evangelist',
    slot: 3,
    tier: 'mythic',
    name: '算力供养什一税',
    enName: 'COMPUTE TITHE',
    iconKind: 'protocol',
    benefitTemplate: '装配过载插件「算力供养什一税」：所有战斗战后选牌按首领级卡池抽取，每场奖励 +1 次免费重采样。',
    tradeoffText: '战后选牌不可跳过；每有 1 张新牌加入牌库失去 5 点当前生命（最低保留 1）',
    outcomeTemplate: '过载插件「算力供养什一税」已装配，高阶卡池已永久开启。',
    grantRelicIds: ['cp_compute_tithe'],
  },

  // =========================================================================
  // 4. 反向传播先驱 BACKPROP-86（9 全新）
  // =========================================================================
  b1_error_backprop: {
    id: 'b1_error_backprop',
    pioneerId: 'backprop_forge',
    slot: 1,
    tier: 'safe',
    name: '误差回传引擎',
    enName: 'ERROR BACKPROP',
    iconKind: 'sft',
    benefitTemplate: '装配插件「误差回传引擎」：战斗中每实际失去 5 点生命，获得 1 点算力并抽 1 张牌（每回合最多 2 次）。',
    outcomeTemplate: '插件「误差回传引擎」已装配，每次受损都将转化为算力与过牌。',
    grantRelicIds: ['cp_error_backprop'],
  },
  b1_last_relay: {
    id: 'b1_last_relay',
    pioneerId: 'backprop_forge',
    slot: 1,
    tier: 'safe',
    name: '反向缓存回放',
    enName: 'CACHE REPLAY',
    iconKind: 'protocol',
    benefitTemplate: '装配插件「反向缓存回放」：回合结束时，将本回合最后打出的 1 张非能力牌从弃牌堆移至抽牌堆顶。',
    outcomeTemplate: '插件「反向缓存回放」已装配，下回合首抽更加可控。',
    grantRelicIds: ['cp_last_relay'],
  },
  b1_momentum: {
    id: 'b1_momentum',
    pioneerId: 'backprop_forge',
    slot: 1,
    tier: 'safe',
    name: '动量优化',
    enName: 'MOMENTUM OPT',
    iconKind: 'turbo',
    benefitTemplate: '装配插件「动量优化器」：每回合从第 3 张牌起，后续打出的牌费用 -1（最低 0）。',
    outcomeTemplate: '插件「动量优化器」已装配，连段越多费用越低！',
    grantRelicIds: ['cp_momentum'],
  },
  b2_overflow_nuke: {
    id: 'b2_overflow_nuke',
    pioneerId: 'backprop_forge',
    slot: 2,
    tier: 'overclock',
    name: '溢出反噬矩阵',
    enName: 'OVERFLOW NUKE',
    iconKind: 'overheat',
    benefitTemplate: '装配过载插件「溢出反噬矩阵」：手牌已满时每多抽 1 张牌，对全体敌人造成 6 点伤害。',
    tradeoffText: '手牌上限 -4',
    outcomeTemplate: '过载插件「溢出反噬矩阵」已装配，爆牌将化作全屏轰炸。',
    grantRelicIds: ['cp_overflow_nuke'],
  },
  b2_loss_inversion: {
    id: 'b2_loss_inversion',
    pioneerId: 'backprop_forge',
    slot: 2,
    tier: 'overclock',
    name: '损失函数反转',
    enName: 'LOSS INVERSION',
    iconKind: 'overclock',
    benefitTemplate: '5 场充能契约（胜利扣次）：每场首次生命 ≤70% 时，本回合所有手牌费用变为 0 并对全体敌人施加冰冻(2)。',
    tradeoffText: '契约期间每场战斗开始：无视护甲失去 5 点生命（最低保留 1）',
    outcomeTemplate: '已装配「损失函数反转」（剩余 5 场胜利）。',
    grantRelicIds: ['cp_loss_inversion'],
  },
  b2_gradient_revenge: {
    id: 'b2_gradient_revenge',
    pioneerId: 'backprop_forge',
    slot: 2,
    tier: 'overclock',
    name: '梯度反向爆破',
    enName: 'GRADIENT REVENGE',
    iconKind: 'overheat',
    benefitTemplate: '装配过载插件「梯度反向爆破」：每受到敌人攻击（含完全格挡）积攒 1 层误差；下张攻击牌消耗全部误差每层 +6 伤并随机施加 1 层四象元素。',
    tradeoffText: '每回合第 1 张牌费用 +1',
    outcomeTemplate: '过载插件「梯度反向爆破」已装配，以守转攻一击爆发！',
    grantRelicIds: ['cp_gradient_revenge'],
  },
  b3_checkpoint_restore: {
    id: 'b3_checkpoint_restore',
    pioneerId: 'backprop_forge',
    slot: 3,
    tier: 'mythic',
    name: '训练断点重训',
    enName: 'RETRY SNAPSHOT',
    iconKind: 'relic',
    benefitTemplate: '本局一次性契约：任意战斗阵亡时，消耗契约并整场重打该节点（恢复至进入节点前状态）。',
    tradeoffText: '契约存在期间胜利金币 -35%；触发重打并获胜后永久最大生命 -6',
    outcomeTemplate: '「训练断点重训」契约已就绪，关键时刻可免死重来一次。',
    grantRelicIds: ['cp_checkpoint_restore'],
    coopDisabled: true,
  },
  b3_biphasic_lr: {
    id: 'b3_biphasic_lr',
    pioneerId: 'backprop_forge',
    slot: 3,
    tier: 'mythic',
    name: '双相学习率',
    enName: 'BIPHASIC LR',
    iconKind: 'overclock',
    benefitTemplate: '奇数回合【爆炸相】最大算力 +2、攻击伤害 +25%；偶数回合【收敛相】手牌不弃置、护甲 100% 保留。',
    tradeoffText: '偶数回合最大算力 -1（最低 1）',
    outcomeTemplate: '过载插件「双相学习率」已装配，攻防节奏交替爆发！',
    grantRelicIds: ['cp_biphasic_lr'],
  },
  b3_overfit_zero: {
    id: 'b3_overfit_zero',
    pioneerId: 'backprop_forge',
    slot: 3,
    tier: 'mythic',
    name: '零样本过拟合',
    enName: 'ZERO-SHOT OVERFIT',
    iconKind: 'mythic',
    benefitTemplate: '选牌页：从反传 2 张神话卡中自选 1 张，永久费用 -1（最低 0）。',
    tradeoffText: '感染病毒「过拟合枷锁」：每回合基础抽牌数 -1（5→4）',
    outcomeTemplate: '减费神话卡已载入牌库，同时感染病毒「过拟合枷锁」。',
    picker: { kind: 'mythic_pick', min: 1, max: 1 },
    penaltyRelicIds: ['virus_overfit_shackle'],
  },

  // =========================================================================
  // 5. 博弈棋圣 ALPHAGO-16（9 全新）
  // =========================================================================
  g1_thick_shape: {
    id: 'g1_thick_shape',
    pioneerId: 'alphago_master',
    slot: 1,
    tier: 'safe',
    name: '棋形厚势',
    enName: 'THICK SHAPE',
    iconKind: 'protocol',
    benefitTemplate: '装配插件「棋形厚势」：每场首回合获 1 层护栏，每回合开始获反击(3)；护栏抵消伤害时对全体敌人造成 8 点伤害。',
    outcomeTemplate: '插件「棋形厚势」已装配，稳固先手护栏与反击防线！',
    grantRelicIds: ['cp_thick_shape'],
  },
  g1_atari: {
    id: 'g1_atari',
    pioneerId: 'alphago_master',
    slot: 1,
    tier: 'safe',
    name: '叫吃',
    enName: 'ATARI',
    iconKind: 'open',
    benefitTemplate: '装配插件「叫吃」：每场战斗中，每个敌人首次生命低于 50% 时立即眩晕并获得暴露(2)。',
    outcomeTemplate: '插件「叫吃」已装配，压低敌血即可触发强力控制！',
    grantRelicIds: ['cp_atari'],
  },
  g1_spirit_stone: {
    id: 'g1_spirit_stone',
    pioneerId: 'alphago_master',
    slot: 1,
    tier: 'safe',
    name: '本手点金',
    enName: 'SPIRIT STONE',
    iconKind: 'upgrade',
    benefitTemplate: '选牌页：自选牌库中任意 1 张牌，永久精炼（+）并赋予「系统」（每场必进起手手牌）。',
    outcomeTemplate: '选定核心牌已点金精炼，并永久获得「系统」固有起手！',
    picker: { kind: 'deck_spirit_stone', min: 1, max: 1 },
  },
  g2_map_mcts: {
    id: 'g2_map_mcts',
    pioneerId: 'alphago_master',
    slot: 2,
    tier: 'overclock',
    name: '星阵重算',
    enName: 'MCTS MAP REROLL',
    iconKind: 'relic',
    benefitTemplate: '立即重排当前章节未探索地图；地图页新增「重算星图」按钮（剩余 2 次）。',
    tradeoffText: '每重算 1 次（含本次），本局精英敌人最大生命 +8%（永久叠加）',
    outcomeTemplate: '星图已重新推演！地图页已解锁 2 次「重算星图」特权。',
    grantRelicIds: ['cp_map_mcts'],
    coopDisabled: true,
  },
  g2_handicap: {
    id: 'g2_handicap',
    pioneerId: 'alphago_master',
    slot: 2,
    tier: 'overclock',
    name: '让先·提子棋谱',
    enName: 'HANDICAP CAPTURE',
    iconKind: 'protocol',
    benefitTemplate: '每场首回合获 1 层护栏；单体攻击命中吸取目标至多 6 点护甲归己方（目标无护甲则自身获 4 点护甲）。',
    tradeoffText: '每场战斗第 1 回合不能打出攻击牌',
    outcomeTemplate: '过载插件「让先提子棋谱」已装配，先守后攻稳步夺势！',
    grantRelicIds: ['cp_handicap'],
  },
  g2_tenuki: {
    id: 'g2_tenuki',
    pioneerId: 'alphago_master',
    slot: 2,
    tier: 'overclock',
    name: '脱先',
    enName: 'TENUKI',
    iconKind: 'turbo',
    benefitTemplate: '战斗内按钮「脱先」（每场 1 次）：立即结束本回合，下回合算力 +2、抽牌 +2，且首牌触发两次。',
    tradeoffText: '放弃本回合剩余行动，敌人照常行动',
    outcomeTemplate: '已装配「脱先开关」，可在战斗中择机放弃本手抢占先机。',
    grantRelicIds: ['cp_tenuki'],
  },
  g3_ko_takeback: {
    id: 'g3_ko_takeback',
    pioneerId: 'alphago_master',
    slot: 3,
    tier: 'mythic',
    name: '劫争回提',
    enName: 'KO TAKEBACK',
    iconKind: 'open',
    benefitTemplate: '战斗内按钮「悔棋」（每场 1 次）：将整场战斗完整回滚到本回合开始时的快照。',
    tradeoffText: '本局集市所有商品价格永久 +25%',
    outcomeTemplate: '过载插件「劫争回提镜」已装配，集市价格永久 +25%。',
    grantRelicIds: ['cp_ko_takeback'],
    coopDisabled: true,
  },
  g3_titan_go: {
    id: 'g3_titan_go',
    pioneerId: 'alphago_master',
    slot: 3,
    tier: 'mythic',
    name: '提子屠龙',
    enName: 'DRAGON SLAYER',
    iconKind: 'protocol',
    benefitTemplate: '此后每击杀 1 名敌人永久最大生命 +2 且当前生命 +2；累计击杀满 8 名后永久最大算力 +1。',
    tradeoffText: '满 8 杀前：所有敌人初始 +6 护甲且你第 1 回合少抽 1 张牌（达标解除）',
    outcomeTemplate: '已装配「提子屠龙令」！屠龙 8 敌即可解除限制并永久 +1 算力。',
    grantRelicIds: ['cp_titan_go'],
  },
  g3_shusaku_scroll: {
    id: 'g3_shusaku_scroll',
    pioneerId: 'alphago_master',
    slot: 3,
    tier: 'mythic',
    name: '棋圣全谱',
    enName: 'SHUSAKU SCROLL',
    iconKind: 'dual_mythic',
    benefitTemplate: '固定获得棋圣 2 张神话卡（「第 37 手·神之一手」+「蒙特卡洛推演」）。',
    tradeoffText: '最大生命 -8；这两张卡永久费用 +1',
    outcomeTemplate: '棋圣全谱入囊！2 张神话卡已加费入库，最大生命 -8。',
  },

  // =========================================================================
  // 6. 缩放预言家 SCALING-20（1 标杆 + 8 全新 = 9）
  // =========================================================================
  s1_scale_shift: {
    id: 's1_scale_shift',
    pioneerId: 'scaling_oracle',
    slot: 1,
    tier: 'safe',
    name: '参数尺度增益',
    enName: 'SCALE GAIN',
    iconKind: 'turbo',
    benefitTemplate: '装配插件「参数尺度增益」：每当你打出原始基础费用 ≥2 的牌时，该牌伤害与护甲效果 +35%（向下取整）。',
    outcomeTemplate: '插件「参数尺度增益」已装配，高费重炮威力显著提升！',
    grantRelicIds: ['cp_scale_shift'],
  },
  s1_relu_gate: {
    id: 's1_relu_gate',
    pioneerId: 'scaling_oracle',
    slot: 1,
    tier: 'safe',
    name: 'ReLU 门控激活',
    enName: 'RELU GATE',
    iconKind: 'overclock',
    benefitTemplate: '装配插件「ReLU 门控激活」：每回合累计造成 ≥25 点伤害后，本回合下一张攻击牌触发两次（每回合最多 1 次）。',
    outcomeTemplate: '插件「ReLU 门控激活」已装配，铺垫伤害后迎接双倍重击！',
    grantRelicIds: ['cp_relu_gate'],
  },
  s1_moore: {
    id: 's1_moore',
    pioneerId: 'scaling_oracle',
    slot: 1,
    tier: 'safe',
    name: '摩尔指数律',
    enName: 'MOORE LAW',
    iconKind: 'sft',
    benefitTemplate: '装配插件「摩尔指数律」：每场战斗第 2/4/6 回合起，首张攻击牌伤害依次 +50%/+100%/+200%（此后每偶数回合 +200%）。',
    outcomeTemplate: '插件「摩尔指数律」已装配，偶数回合迎来指数爆发！',
    grantRelicIds: ['cp_moore'],
  },
  s2_overparam: {
    id: 's2_overparam',
    pioneerId: 'scaling_oracle',
    slot: 2,
    tier: 'overclock',
    name: '过参数化扩容',
    enName: 'OVERPARAM',
    iconKind: 'relic',
    benefitTemplate: '将牌库所有常规牌（非衍生/干扰/礼品）各复制 1 份（保留精炼），且每回合最大算力 +2。',
    tradeoffText: '最大生命 -8；牌库翻倍稀释单卡抽取率',
    outcomeTemplate: '牌库已全量双倍扩容并装配「过参数化扩容核」，最大生命 -8。',
    grantRelicIds: ['cp_overparam'],
  },
  s2_fp4_blood: {
    id: 's2_fp4_blood',
    pioneerId: 'scaling_oracle',
    slot: 2,
    tier: 'overclock',
    name: 'INT4 极限量化',
    enName: 'INT4 QUANT',
    iconKind: 'overheat',
    benefitTemplate: '本局所有原始基础费用 ≥2 的牌（含未来新入库牌），战斗中基础算力消耗均压缩为 1。',
    tradeoffText: '每打出 1 张原始基础费用 ≥2 的牌，无视护甲失去 2 点当前生命（最低留 1）',
    outcomeTemplate: '已装配「INT4 极限量化」，重炮全面压缩为 1 费！',
    grantRelicIds: ['cp_fp4_blood'],
  },
  s2_supercluster_sprint: {
    id: 's2_supercluster_sprint',
    pioneerId: 'scaling_oracle',
    slot: 2,
    tier: 'overclock',
    name: '万卡冲刺集群',
    enName: 'CLUSTER SPRINT',
    iconKind: 'turbo',
    benefitTemplate: '5 场充能契约（胜利扣次）：期间每回合最大算力 +2，每回合基础抽牌 +1。',
    tradeoffText: '契约期间每场战斗所有敌人初始过载 +4（每次攻击 +4 伤害）',
    outcomeTemplate: '已装配「万卡冲刺集群」（剩余 5 场胜利）。',
    grantRelicIds: ['cp_supercluster_sprint'],
  },
  s3_scaling_law_pact: {
    id: 's3_scaling_law_pact',
    pioneerId: 'scaling_oracle',
    slot: 3,
    tier: 'mythic',
    name: '缩放定律核心',
    enName: 'SCALING LAW',
    iconKind: 'turbo',
    benefitTemplate: '装配过载插件「缩放定律核心」：每回合最大算力 +1，牌库每满 12 张首回合多抽 1 张。',
    tradeoffText: '感染病毒插件「冷启动阻塞木马」：战斗开始弃牌堆塞入 1 张「限流阻塞」',
    outcomeTemplate: '已装配「缩放定律核心」，同时感染病毒插件「冷启动阻塞木马」。',
    grantRelicIds: ['scaling_law_pact'],
    penaltyRelicIds: ['virus_context_throttle'],
  },
  s3_emergence_phase: {
    id: 's3_emergence_phase',
    pioneerId: 'scaling_oracle',
    slot: 3,
    tier: 'mythic',
    name: '智能涌现相变',
    enName: 'EMERGENCE PHASE',
    iconKind: 'overheat',
    benefitTemplate: '本场战斗每累计打出第 12 张牌时（可跨回合）：本回合手牌 0 费、抽满手牌并对全体造成 35 点穿甲伤害。',
    tradeoffText: '触发过涌现的回合结束时（若战斗未结束），无视护甲失去 8 点当前生命（最低留 1）',
    outcomeTemplate: '过载插件「智能涌现相变」已装配，蓄力迎来临界涌现！',
    grantRelicIds: ['cp_emergence_phase'],
  },
  s3_pretrain_lock: {
    id: 's3_pretrain_lock',
    pioneerId: 'scaling_oracle',
    slot: 3,
    tier: 'mythic',
    name: '预训练权重固化',
    enName: 'PRETRAIN LOCK',
    iconKind: 'mythic',
    benefitTemplate: '选牌页：从缩放 2 张神话卡中自选 1 张加入牌库，并赋予其「系统」（每场必进起手手牌，保持原费）。',
    tradeoffText: '最大生命 -10；感染病毒「首帧延迟蠕虫」（第 1 回合少抽 1 张牌）',
    outcomeTemplate: '缩放神话卡已固化「系统」入库，最大生命 -10，并感染病毒「首帧延迟蠕虫」。',
    picker: { kind: 'mythic_pick', min: 1, max: 1 },
    penaltyRelicIds: ['virus_t1_lag'],
  },
};

export const CHECKPOINT_OPTIONS_BY_SLOT: Record<1 | 2 | 3, CheckpointOptionDef[]> = {
  1: Object.values(CHECKPOINT_OPTIONS).filter((o) => o.slot === 1),
  2: Object.values(CHECKPOINT_OPTIONS).filter((o) => o.slot === 2),
  3: Object.values(CHECKPOINT_OPTIONS).filter((o) => o.slot === 3),
};

export function getCheckpointOptionsForPioneerAndSlot(
  pioneerId: AncientPioneerId,
  slot: 1 | 2 | 3
): CheckpointOptionDef[] {
  return Object.values(CHECKPOINT_OPTIONS).filter(
    (o) => o.pioneerId === pioneerId && o.slot === slot
  );
}

export function getAncientPioneerDef(id: AncientPioneerId): AncientPioneerDef {
  return ANCIENT_PIONEERS[id] ?? ANCIENT_PIONEERS.turing_spark;
}

export function getCheckpointOptionDef(id: string): CheckpointOptionDef {
  return CHECKPOINT_OPTIONS[id] ?? CHECKPOINT_OPTIONS.t1_recursive_axiom;
}

export function formatCheckpointText(
  template: string,
  roll: CheckpointOptionRoll,
  getCardName: (id: string) => string,
  getRelicName: (id: string) => string
): string {
  return template
    .replace(/\{card\}/g, roll.cardIds?.[0] ? getCardName(roll.cardIds[0]) : '???')
    .replace(/\{card2\}/g, roll.cardIds?.[1] ? getCardName(roll.cardIds[1]) : '???')
    .replace(/\{relic\}/g, roll.relicIds?.[0] ? getRelicName(roll.relicIds[0]) : '???')
    .replace(/\{relic2\}/g, roll.relicIds?.[1] ? getRelicName(roll.relicIds[1]) : '???');
}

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
    benefitTemplate: '每累计打出 2 种不同算力消耗的牌，返还 1 点算力（每回合最多 2 次，可跨回合累计）。',
    outcomeTemplate: '已获得「递归公理仪」，每累计打出 2 种不同消耗的牌可返还 1 点算力。',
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
    benefitTemplate: '第 1 回合起手优先均衡抽取（至少 2 张攻击牌、2 张技能牌）；每场首次洗牌时额外抽 1 张牌并获得 1 点算力。',
    outcomeTemplate: '已获得「确定性磁带」，开局手牌与首次洗牌更加稳定。',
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
    benefitTemplate: '自选永久移除牌库中的 1 张牌，并随机精炼（+）1 张与它同类型且未升级的牌。',
    outcomeTemplate: '已移除选定卡牌，并随机精炼了 1 张同类型卡牌！',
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
    benefitTemplate: '前 5 场战斗中，所有敌人第 1 回合处于击晕状态。',
    tradeoffText: '前 5 场战斗获得的金币减半',
    outcomeTemplate: '已获得「停机冷启动器」（剩余 5 场战斗）。',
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
    benefitTemplate: '将牌库中所有初始基础牌原地重铸为随机稀有或史诗职业牌（保留精炼状态）。',
    tradeoffText: '失去 50 金币与 8 点当前生命（最低保留 1）',
    outcomeTemplate: '所有初始基础牌已重铸为稀有/史诗职业牌，扣除 50 金币与 8 点生命！',
    transformCards: {
      target: 'starter',
      count: 'all',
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
    benefitTemplate: '在接下来的 4 场战斗胜利前：每打出 1 张 0 费牌获得 4 点护甲；每累计打出 2 张 0 费牌抽 1 张牌。',
    tradeoffText: '生效期间：原费 ≥2 的牌费用 +1',
    outcomeTemplate: '已获得「零值不动点」（持续 4 场胜利）。',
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
    benefitTemplate: '当你的牌库张数不超过 12 张时，战斗中所有牌均为精炼（+）版本。',
    tradeoffText: '感染病毒「集市封禁木马」：开源集市无法购买卡牌和礼品卡',
    outcomeTemplate: '已获得「极简公理核心」，同时感染病毒「集市封禁木马」。',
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
    benefitTemplate: '从图灵的 3 张神话牌中自选 1 张加入牌库。',
    tradeoffText: '最大生命 -10；感染病毒「公理残缺」（无法在集市或微调站删牌）',
    outcomeTemplate: '神话牌已加入牌库，最大生命 -10，同时感染病毒「公理残缺」。',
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
    benefitTemplate: '普通战 4 回合内、精英或首领战 6 回合内获胜时，奖励按首领级卡池抽取并额外 +35 金币。',
    tradeoffText: '超过回合限制后：每个敌方回合结束时，所有存活敌人获得 3 层过载',
    outcomeTemplate: '限时停机契约已生效！速胜可获得首领级奖励与额外金币。',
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
    benefitTemplate: '每回合首张牌若抽牌堆中有同名牌，抽 1 张入手；连续打出同名牌时，第 2 张触发两次（每回合限 1 次）。',
    outcomeTemplate: '已获得「自注意力回路」，同名牌检索与双发联动已就绪。',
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
    benefitTemplate: '每回合你打出的前 2 张牌，都会对所有敌人施加 1 层注意力。',
    outcomeTemplate: '已获得「全连接注意力」，每回合前 2 张牌会波及所有敌人。',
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
    benefitTemplate: '按上回合结束弃牌前剩余的手牌数决定抽牌：≤1 张则本回合多抽 2 张；≥4 张则少抽 1 张。',
    outcomeTemplate: '已获得「自回归解码器」，尽量打空手牌就能换来更多抽牌。',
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
    benefitTemplate: '每回合首次打出耗费算力的牌并恰好将算力清零时，该牌立即触发两次。',
    tradeoffText: '若回合结束时仍有未用完的算力，下回合算力 -1',
    outcomeTemplate: '已获得「多线程锁频」，精准清零算力即可双发！',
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
    benefitTemplate: '每回合首张攻击牌会随机施加 1 层元素；每次触发元素反应时，抽 1 张牌并对所有敌人造成 8 点伤害。',
    tradeoffText: '战后选牌数 -1（三选一变二选一）',
    outcomeTemplate: '已获得「多模态融合头」，元素反应连锁已启动！',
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
    benefitTemplate: '单体攻击牌命中时，对其他存活敌人造成 50% 溅射伤害。',
    tradeoffText: '最大生命 -5；每场战斗开始时自身获得 1 层触电',
    outcomeTemplate: '已获得「多头散射矩阵」，最大生命 -5。',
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
    benefitTemplate: '每回合打出的第 3 张牌费用变为 0 并触发两次（每回合限 1 次）。',
    tradeoffText: '手牌上限固定为 6（默认 10）；每回合最多抽 5 张牌',
    outcomeTemplate: '已获得「受限解码窗口」，每回合第 3 张牌将迎来爆发！',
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
    benefitTemplate: '从注意力的 3 张神话牌中自选 2 张加入牌库。',
    tradeoffText: '最大生命 -16；感染病毒「内存溢出」（手牌上限 -2，默认 10→8）',
    outcomeTemplate: '2 张注意力神话牌已加入牌库，最大生命 -16，同时感染病毒「内存溢出」。',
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
    benefitTemplate: '每回合开始时，在手牌中生成 1 张实时复制你打出的上一张牌的镜像牌；回合结束时该镜像自动归档。',
    tradeoffText: '最大生命 -8；感染病毒「首帧延迟蠕虫」（每场第 1 回合少抽 1 张牌）',
    outcomeTemplate: '已获得「流式上下文缓存」，最大生命 -8，同时感染病毒「首帧延迟蠕虫」。',
    grantRelicIds: ['cp_streaming_cache'],
    penaltyRelicIds: ['virus_t1_lag'],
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
    benefitTemplate: '此后每进入 1 个「事件」节点额外获得 +30 金币；且下次在开源集市删牌免费（限 1 次）。',
    outcomeTemplate: '已获得「社区黑客松」，探索事件将额外获得金币奖励！',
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
    benefitTemplate: '自选牌库中的 1 张非神话牌，复制 1 张已精炼（+）且永久费用 -1 的副本加入牌库。',
    outcomeTemplate: '已复制选定卡牌并赋予精炼与永久减费！',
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
    benefitTemplate: '此后获得新牌时，若牌库已有同名牌，新牌自动精炼（+）并额外获得 +20 金币。',
    outcomeTemplate: '已获得「合并审查机制」，重复获取卡牌可享受精炼与金币奖励！',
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
    benefitTemplate: '在接下来的 4 场战斗胜利前：每场开局向抽牌堆洗入 2 张临时的已精炼（+）稀有或史诗攻击牌（费用 -1，打出后归档）。',
    tradeoffText: '生效期间：每场开局同时向抽牌堆洗入 1 张临时「限流阻塞」',
    outcomeTemplate: '已获得「PR 合并风暴」（持续 4 场胜利）。',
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
    benefitTemplate: '每回合开始时，随机将 1 张手牌本回合算力消耗降至 0。',
    tradeoffText: '每回合最多打出 3 张牌',
    outcomeTemplate: '已获得「Copyleft 协议」，每回合将随机赋予 1 张 0 费牌（每回合限出 3 张）！',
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
    tradeoffText: '最大生命 -6，并失去 60 金币',
    outcomeTemplate: '冲突已强制合并！已精炼的「{card}」加入牌库，最大生命 -6 并扣除 60 金币。',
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
    benefitTemplate: '战后重新采样卡牌免费，且每场战斗胜利额外获得 +25 金币。',
    tradeoffText: '最大生命 -10；感染病毒「零和众筹枷锁」（跳过选牌不再获得金币）',
    outcomeTemplate: '已获得「全网众筹引擎」，最大生命 -10，同时感染病毒「零和众筹枷锁」。',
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
    benefitTemplate: '从开源的 2 张神话牌中自选 1 张（自动精炼+）加入牌库，并立即获得 +60 金币。',
    tradeoffText: '感染病毒「开源减收契约」：战斗胜利掉落的金币减少 50%',
    outcomeTemplate: '已精炼的神话牌已加入牌库并入账 60 金币，同时感染病毒「开源减收契约」。',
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
    benefitTemplate: '所有战后选牌按首领级卡池抽取，且每场奖励额外多 1 次免费重采样。',
    tradeoffText: '无法跳过战后选牌；每获得 1 张新牌失去 5 点当前生命（最低保留 1）',
    outcomeTemplate: '已获得「算力供养什一税」，高阶战后卡池已永久开启。',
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
    benefitTemplate: '战斗中每实际失去 5 点生命，获得 1 点算力并抽 1 张牌（敌方回合触发则于下回合生效；每回合最多触发 2 次）。',
    outcomeTemplate: '已获得「误差回传引擎」，受伤将转化为算力与抽牌。',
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
    benefitTemplate: '每回合首次有牌归档时抽 1 张牌；弃牌堆重洗时，可从归档区选 1 张牌加入手牌并本回合费用 -1。',
    outcomeTemplate: '已获得「反向缓存回放」，归档与洗牌收益已提升！',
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
    benefitTemplate: '每回合打出的第 3 张牌算力消耗 -1（最低为 0）并额外抽 1 张牌。',
    outcomeTemplate: '已获得「动量优化器」，每回合第 3 张牌减费并抽牌！',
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
    benefitTemplate: '手牌已满时每多抽 1 张牌，直接丢弃它并对所有敌人造成 6 点伤害。',
    tradeoffText: '手牌上限 -4（默认 10→6）',
    outcomeTemplate: '已获得「溢出反噬矩阵」，爆牌将化作群体轰炸。',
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
    benefitTemplate: '在接下来的 5 场战斗胜利前：每场首次生命降至 70% 或以下时，手牌变为 0 费（敌方回合触发则下回合生效），并对所有敌人施加 2 层冰冻。',
    tradeoffText: '生效期间：每场战斗开始时失去 5 点生命（无视护甲，最低留 1）',
    outcomeTemplate: '已获得「损失函数反转」（持续 5 场胜利）。',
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
    benefitTemplate: '每受到一次敌人攻击（完全格挡也算）积攒 1 层误差；下张攻击牌消耗全部误差，每层额外造成 +6 伤害并随机施加 1 层元素。',
    tradeoffText: '每回合第 1 张牌费用 +1',
    outcomeTemplate: '已获得「梯度反向爆破」，挨打蓄力、一击爆发！',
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
    benefitTemplate: '未触发时每场开局 +1 护栏；本局可免死重来 1 次，任意战斗阵亡时自动恢复至进战前状态并整场重打。',
    tradeoffText: '尚未触发时战斗胜利金币 -15%；触发重打并获胜后永久最大生命 -6',
    outcomeTemplate: '「训练断点重训」已就绪，未触发时每战自带 1 层护栏！',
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
    benefitTemplate: '奇数回合最大算力 +1、攻击伤害 +25%；偶数回合保留全部护甲。',
    tradeoffText: '偶数回合最大算力 -1（最低为 1）',
    outcomeTemplate: '已获得「双相学习率」，奇偶回合攻守节奏交替！',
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
    benefitTemplate: '从反向传播的 2 张神话牌中自选 1 张以已精炼（+）加入牌库，并使其永久费用 -1（最低为 0）。',
    tradeoffText: '感染病毒「过拟合枷锁」：每场战斗前 2 回合各少抽 1 张牌（5→4）',
    outcomeTemplate: '已精炼的减费神话牌已加入牌库，同时感染病毒「过拟合枷锁」。',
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
    benefitTemplate: '每场第 1 回合获得 6 点护甲；每回合结束时保留最多 8 点护甲。',
    outcomeTemplate: '已获得「棋形厚势」，开局护甲与回合末留甲已就绪！',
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
    benefitTemplate: '每个敌人每场战斗首次生命低于 50% 时，立即眩晕并获得 2 层暴露。',
    outcomeTemplate: '已获得「叫吃」，压低敌方血线即可打断控制！',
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
    benefitTemplate: '自选牌库中的 1 张非神话牌，永久精炼（+）并附加「镜像衍生」（每战首打生成 0 费临时镜像）。',
    outcomeTemplate: '选定卡牌已永久精炼并附加「镜像衍生」词条！',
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
    benefitTemplate: '立即获得 +40 金币，并在地图页解锁 2 次手动「重算星图」。',
    tradeoffText: '每次手动重算星图，本局精英敌人最大生命永久 +6%',
    outcomeTemplate: '已入账 40 金币并解锁 2 次「重算星图」！',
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
    benefitTemplate: '每场首回合获得 1 层护栏；单体攻击命中时吸取目标最多 6 点护甲归己方（目标无护甲则自身获得 4 点护甲）。',
    tradeoffText: '每场战斗第 1 回合不能打出攻击牌',
    outcomeTemplate: '已获得「让先提子棋谱」，先守后攻稳步夺势！',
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
    benefitTemplate: '战斗内可使用 1 次「脱先」（仅本回合尚未出牌时）：立即结束本回合，下回合算力 +2、多抽 2 张牌，且首张牌触发两次。',
    tradeoffText: '仅限本回合未出牌时发动，放弃本回合全部行动且敌人照常行动',
    outcomeTemplate: '已获得「脱先开关」，可在未出牌的回合择机抢占下回合先手。',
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
    benefitTemplate: '战斗内可使用 1 次「悔棋」：将整场战斗完整回滚到本回合开始时的状态，并本回合额外获得 +1 算力。',
    tradeoffText: '本局开源集市所有商品价格永久 +15%',
    outcomeTemplate: '已获得「劫争回提镜」，集市商品价格永久 +15%。',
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
    benefitTemplate: '此后每击杀 1 名敌人永久最大生命 +2 且当前生命 +2；击杀达标（第 1/2/3 章分别为 8/6/4 名）后永久最大算力 +1。',
    tradeoffText: '常驻：所有敌人开局获得 6 点护甲；达标前你第 1 回合少抽 1 张牌',
    outcomeTemplate: '已获得「提子屠龙令」！达标后永久最大算力 +1（敌方开局 +6 护甲常驻）。',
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
    benefitTemplate: '直接获得棋圣的 2 张神话牌：「第 37 手·神之一手」与「蒙特卡洛推演」。',
    tradeoffText: '最大生命 -8；这两张牌永久费用 +1',
    outcomeTemplate: '已获得 2 张棋圣神话牌（费用均 +1），最大生命 -8。',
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
    benefitTemplate: '打出原费 ≥2 的牌时，该牌造成的伤害与获得的护甲提高 35%。',
    outcomeTemplate: '已获得「参数尺度增益」，高费牌的威力大幅提升！',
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
    benefitTemplate: '每回合累计造成 ≥25 点伤害后，本回合打出的下一张攻击牌触发两次（每回合限 1 次）。',
    outcomeTemplate: '已获得「ReLU 门控激活」，累计伤害达标后可打出双倍重击！',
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
    benefitTemplate: '第 2/4/6 回合的首张攻击牌伤害依次 +50%/+100%/+200%（第 6 回合后每个偶数回合 +200%）。',
    outcomeTemplate: '已获得「摩尔指数律」，偶数回合将迎来伤害爆发！',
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
    benefitTemplate: '将牌库中所有常规牌（不含衍生牌、干扰牌、礼品卡）各复制 1 份，且每回合最大算力 +1。',
    tradeoffText: '最大生命 -10；每场战斗第 1 回合少抽 1 张牌，且牌库变厚稀释单卡抽取率',
    outcomeTemplate: '常规牌已全部复制 1 份，并获得「过参数化扩容核」（最大生命 -10，首回合少抽 1 张）。',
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
    benefitTemplate: '本局所有原费 ≥2 的牌费用统一降为 1。',
    tradeoffText: '每打出 1 张原费 ≥2 的牌，失去 3 点生命（无视护甲，最低留 1）',
    outcomeTemplate: '已获得「INT4 极限量化」，所有原费 ≥2 的牌现仅需 1 费！',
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
    benefitTemplate: '在接下来的 5 场战斗胜利前：每回合最大算力 +2，每回合多抽 1 张牌。',
    tradeoffText: '生效期间：每场战斗所有敌人开局获得 4 层过载（每次攻击伤害 +4）',
    outcomeTemplate: '已获得「万卡冲刺集群」（持续 5 场胜利）。',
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
    benefitTemplate: '每回合最大算力 +1，且牌库每有 12 张牌，第 1 回合就多抽 1 张牌。',
    tradeoffText: '感染病毒「冷启动阻塞木马」：每场战斗开始向弃牌堆塞入 1 张「限流阻塞」',
    outcomeTemplate: '已获得「缩放定律核心」，同时感染病毒「冷启动阻塞木马」。',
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
    benefitTemplate: '每场战斗每累计打出第 12 张牌时（可跨回合）：本回合手牌变为 0 费、抽满至当前手牌上限（默认 10），并对所有敌人造成 35 点无视护甲伤害。',
    tradeoffText: '触发涌现的回合结束时（若战斗未结束），失去 8 点生命（无视护甲，最低留 1）',
    outcomeTemplate: '已获得「智能涌现相变」，蓄力即可迎来临界爆发！',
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
    benefitTemplate: '从缩放的 2 张神话牌中自选 1 张加入牌库，并赋予「系统」（每场战斗必在起手手牌中）。',
    tradeoffText: '最大生命 -10；感染病毒「首帧延迟蠕虫」（每场第 1 回合少抽 1 张牌）',
    outcomeTemplate: '选定的缩放神话牌已赋予「系统」并加入牌库，最大生命 -10，同时感染病毒「首帧延迟蠕虫」。',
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

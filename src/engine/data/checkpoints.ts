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
  // 1. 图灵初火 TURING-0 (公理 · 精简 · 蜕变) — 6 专属选项
  // =========================================================================
  t1_tape_prune: {
    id: 't1_tape_prune',
    pioneerId: 'turing_spark',
    slot: 1,
    tier: 'safe',
    name: '纸带裁剪',
    enName: 'TAPE PRUNING',
    iconKind: 'prune',
    benefitTemplate: '移除牌库中的 2 张初始基础牌，并立刻获得 +35 金币。',
    outcomeTemplate: '2 张冗余基础提示词已被纸带裁剪，同时入账 35 金币！',
  },
  t1_axiom_preheat: {
    id: 't1_axiom_preheat',
    pioneerId: 'turing_spark',
    slot: 1,
    tier: 'safe',
    name: '公理预热',
    enName: 'AXIOM PREHEAT',
    iconKind: 'upgrade',
    benefitTemplate: '随机精炼升级 2 张初始核心牌，并获得 +30 金币。',
    outcomeTemplate: '公理预热完毕！2 张核心提示词已精炼为 + 版本，同时入账 30 金币。',
  },
  t2_cold_start_1hp: {
    id: 't2_cold_start_1hp',
    pioneerId: 'turing_spark',
    slot: 2,
    tier: 'overclock',
    name: '停机冷启动',
    enName: 'COLD-START 1HP',
    iconKind: 'skull',
    benefitTemplate: '装配过载插件「停机冷启动器」：接下来 3 场普通评测战斗，所有敌人初始生命压低至 1 点。',
    tradeoffText: '最大生命 -8',
    outcomeTemplate: '过载插件「停机冷启动器」已装配（剩余 3 场普通战），最大生命 -8。',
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
    benefitTemplate: '将牌库中所有「基础」牌重铸为随机稀有或史诗职业牌！',
    tradeoffText: '失去全部初始金币，并失去 8 点生命',
    outcomeTemplate: '旧代码全部推倒重来！初始基础牌已蜕变为稀有与史诗提示词。',
    transformCards: {
      count: 'all',
      target: 'basic',
      pool: 'rare_epic_class',
      preserveUpgraded: true,
    },
  },
  t3_turing_mythic: {
    id: 't3_turing_mythic',
    pioneerId: 'turing_spark',
    slot: 3,
    tier: 'mythic',
    name: '图灵公理献祭',
    enName: 'TURING SACRIFICE',
    iconKind: 'mythic',
    benefitTemplate: '获得图灵专属神话卡「{card}」',
    tradeoffText: '最大生命 -12，塞入 1 张「噪音」',
    outcomeTemplate: '先代逻辑之火回应了你的献祭——神话卡「{card}」已正式载入牌库！',
    rollMythicCards: 1,
    penaltyCardIds: ['hallucination_noise'],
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
    tradeoffText: '感染病毒插件「集市封禁木马」：开源集市无法购买卡牌',
    outcomeTemplate: '已装配「极简公理核心」，同时感染病毒插件「集市封禁木马」。',
    grantRelicIds: ['turing_axiom_draft'],
    penaltyRelicIds: ['virus_market_ban'],
  },

  // =========================================================================
  // 2. 注意力始祖 ATTN-17 (并行 · 过牌 · 超频) — 6 专属选项
  // =========================================================================
  a1_multihead_preload: {
    id: 'a1_multihead_preload',
    pioneerId: 'transformer_monolith',
    slot: 1,
    tier: 'safe',
    name: '多头注意力预载',
    enName: 'MULTI-HEAD ATTN',
    iconKind: 'turbo',
    benefitTemplate: '装配过载插件「多头预载器」：每场战斗首回合对所有敌人施加注意力(3)，并额外抽 1 张牌。',
    outcomeTemplate: '过载插件「多头预载器」已装配，接下来每场开局都将锁定全部目标。',
    grantRelicIds: ['multihead_preload'],
  },
  a1_rare_airdrop: {
    id: 'a1_rare_airdrop',
    pioneerId: 'transformer_monolith',
    slot: 1,
    tier: 'safe',
    name: '算力空投舱',
    enName: 'RARE PLUGIN DROP',
    iconKind: 'relic',
    benefitTemplate: '立刻预览并装配稀有插件「{relic}」。',
    outcomeTemplate: '空投舱顺利解锁，你已稳健装配稀有插件「{relic}」！',
    rollRelicRarities: ['rare'],
  },
  a2_overclock_slot: {
    id: 'a2_overclock_slot',
    pioneerId: 'transformer_monolith',
    slot: 2,
    tier: 'overclock',
    name: '暴力超频插槽',
    enName: 'OVERCLOCK SLOT',
    iconKind: 'overclock',
    benefitTemplate: '开局直接装配过载插件「{relic}」',
    tradeoffText: '最大生命 -10',
    outcomeTemplate: '超频插槽轰鸣启动！你已装配「{relic}」，代价是最大生命降低 10 点。',
    rollRelicRarities: ['boss'],
  },
  a2_focus_retain: {
    id: 'a2_focus_retain',
    pioneerId: 'transformer_monolith',
    slot: 2,
    tier: 'overclock',
    name: '焦点锁存',
    enName: 'FOCUS LOCK',
    iconKind: 'open',
    benefitTemplate: '装配过载插件「焦点锁存器」：每回合末保留 1 张最高费非干扰牌，下回合费用 -1。',
    tradeoffText: '感染病毒插件「带宽限流寄生虫」：每回合基础抽牌 -1（5→4）',
    outcomeTemplate: '已装配「焦点锁存器」，同时感染病毒插件「带宽限流寄生虫」。',
    grantRelicIds: ['focus_retain'],
    penaltyRelicIds: ['virus_bandwidth_cap'],
  },
  a3_attn_mythic: {
    id: 'a3_attn_mythic',
    pioneerId: 'transformer_monolith',
    slot: 3,
    tier: 'mythic',
    name: '注意力跃迁',
    enName: 'ATTENTION LEAP',
    iconKind: 'mythic',
    benefitTemplate: '获得注意力专属神话卡「{card}」',
    tradeoffText: '最大生命 -12，失去 50 金币',
    outcomeTemplate: '八道星芒骤然汇聚——神话卡「{card}」已并入你的核心架构！',
    rollMythicCards: 1,
  },
  a3_high_heat: {
    id: 'a3_high_heat',
    pioneerId: 'transformer_monolith',
    slot: 3,
    tier: 'mythic',
    name: '高热注意力核',
    enName: 'HIGH-HEAT ATTN',
    iconKind: 'overheat',
    benefitTemplate: '装配过载插件「高热注意力核」：每回合首张费用 ≥1 的牌变为 0 费并额外抽 1 张牌。',
    tradeoffText: '感染病毒插件「过热泄漏蠕虫」：每回合末过热失去 2 点生命（无视护甲）',
    outcomeTemplate: '已装配「高热注意力核」，同时感染病毒插件「过热泄漏蠕虫」。',
    grantRelicIds: ['high_heat_attention'],
    penaltyRelicIds: ['virus_thermal_leak'],
  },

  // =========================================================================
  // 3. 开源布道者 FOSS-89 (社区 · 经济 · 专属) — 6 专属选项
  // =========================================================================
  f1_angel_funding: {
    id: 'f1_angel_funding',
    pioneerId: 'open_evangelist',
    slot: 1,
    tier: 'safe',
    name: '社区天使轮',
    enName: 'SERIES-A GRANT',
    iconKind: 'gold',
    benefitTemplate: '立刻获得 +150 金币，且本局首次在开源集市清理卡牌免费。',
    outcomeTemplate: '150 金币研发经费到账，同时获得 1 次开源集市免费清理特权！',
  },
  f1_class_gift: {
    id: 'f1_class_gift',
    pioneerId: 'open_evangelist',
    slot: 1,
    tier: 'safe',
    name: '开源权重模块',
    enName: 'OPEN WEIGHTS GIFT',
    iconKind: 'open',
    benefitTemplate: '装配过载插件「开源权重模块」：每场战斗第 1 回合开始时，自动开源 2 张手牌。',
    outcomeTemplate: '过载插件「开源权重模块」已装配，每场开局都将自动开源 2 张手牌。',
    grantRelicIds: ['foss_class_gift'],
  },
  f2_starter_swap_mythic: {
    id: 'f2_starter_swap_mythic',
    pioneerId: 'open_evangelist',
    slot: 2,
    tier: 'overclock',
    name: '以旧换新·社区魔改',
    enName: 'COMMUNITY FORK',
    iconKind: 'mythic',
    benefitTemplate: '获得开源神话卡「{card}」与普通插件「{relic}」',
    tradeoffText: '失去初始插件「开源权重」',
    outcomeTemplate: '你交出了初始插件，换来了社区魔改的神话卡「{card}」与「{relic}」！',
    rollMythicCards: 1,
    rollRelicRarities: ['common'],
  },
  f2_pawn_hp_dual: {
    id: 'f2_pawn_hp_dual',
    pioneerId: 'open_evangelist',
    slot: 2,
    tier: 'overclock',
    name: '典当血量换双件',
    enName: 'BLOOD FOR SILICON',
    iconKind: 'relic',
    benefitTemplate: '一次性装配「{relic}」与「{relic2}」两件插件',
    tradeoffText: '立刻失去当前 25% 生命值',
    outcomeTemplate: '以算力损耗为抵押，你一口气装上了「{relic}」和「{relic2}」！',
    rollRelicRarities: ['common', 'rare'],
  },
  f3_fork_mythic_epic: {
    id: 'f3_fork_mythic_epic',
    pioneerId: 'open_evangelist',
    slot: 3,
    tier: 'mythic',
    name: '开源狂潮·双倍分叉',
    enName: 'FORK FRENZY',
    iconKind: 'dual_mythic',
    benefitTemplate: '获得开源神话卡「{card}」，并额外获赠史诗职业牌「{card2}」',
    tradeoffText: '最大生命 -10，塞入 1 张「限流阻塞」与 1 张「噪音」',
    outcomeTemplate: '「{card}」与史诗核心「{card2}」同时并入牌库！记得在集市清理干扰牌。',
    rollMythicCards: 1,
    rollEpicClassCard: true,
    penaltyCardIds: ['rate_limit_block', 'hallucination_noise'],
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

  // =========================================================================
  // 4. 反向传播先驱 BACKPROP-86 (试错 · 成长 · 逆转) — 6 专属选项
  // =========================================================================
  b1_loss_calibration: {
    id: 'b1_loss_calibration',
    pioneerId: 'backprop_forge',
    slot: 1,
    tier: 'safe',
    name: '反向梯度预热',
    enName: 'BACKPROP PREHEAT',
    iconKind: 'upgrade',
    benefitTemplate: '最大生命 +6，并随机精炼升级 2 张未升级的牌。',
    outcomeTemplate: '反向梯度预热完成！最大生命 +6，已随机精炼未升级的提示词（至多 2 张）。',
  },
  b1_gradient_step: {
    id: 'b1_gradient_step',
    pioneerId: 'backprop_forge',
    slot: 1,
    tier: 'safe',
    name: '稳步梯度迭代',
    enName: 'GRADIENT DESCENT',
    iconKind: 'sft',
    benefitTemplate: '装配过载插件「梯度校准模块」：接下来 4 场胜利后，自动精炼 1 张随机牌并回复 4 血。',
    outcomeTemplate: '过载插件「梯度校准模块」已装配（剩余 4 场胜利）。',
    grantRelicIds: ['gradient_descent'],
  },
  b2_error_signal: {
    id: 'b2_error_signal',
    pioneerId: 'backprop_forge',
    slot: 2,
    tier: 'overclock',
    name: '反向梯度芯片',
    enName: 'GRADIENT CALIBRATION',
    iconKind: 'overheat',
    benefitTemplate: '装配过载插件「反向梯度芯片」：每场战斗开始获得梯度(2)（掉血或归档时攻击 +2）。',
    tradeoffText: '立刻失去 12 点生命（至少留 1）',
    outcomeTemplate: '过载插件「反向梯度芯片」已装配，同时失去 12 点生命。',
    grantRelicIds: ['backprop_rage'],
  },
  b2_weight_mutation: {
    id: 'b2_weight_mutation',
    pioneerId: 'backprop_forge',
    slot: 2,
    tier: 'overclock',
    name: '权重突变强化',
    enName: 'WEIGHT MUTATION',
    iconKind: 'rewrite',
    benefitTemplate: '获得已精炼升级（+）的职业强牌「{card}」与「{card2}」',
    tradeoffText: '最大生命 -8，塞入 1 张「噪音」',
    outcomeTemplate: '精炼强牌「{card}」与「{card2}」已突变为你的核心战力！',
    rollHighRarityClassCards: 2,
    upgradedCardPreview: true,
    penaltyCardIds: ['hallucination_noise'],
  },
  b3_backprop_mythic: {
    id: 'b3_backprop_mythic',
    pioneerId: 'backprop_forge',
    slot: 3,
    tier: 'mythic',
    name: '反向传播秘卷',
    enName: 'BACKPROP MYTHIC',
    iconKind: 'mythic',
    benefitTemplate: '获得先驱专属神话卡「{card}」',
    tradeoffText: '最大生命 -10，失去 20% 当前生命',
    outcomeTemplate: '炽热的梯度逆流而上——神话卡「{card}」已正式刻入牌库！',
    rollMythicCards: 1,
  },
  b3_overfit_gamble: {
    id: 'b3_overfit_gamble',
    pioneerId: 'backprop_forge',
    slot: 3,
    tier: 'mythic',
    name: '残差跳连模块',
    enName: 'RESIDUAL SKIP',
    iconKind: 'protocol',
    benefitTemplate: '装配过载插件「残差跳连模块」：每回合第 4 张牌回 2 血获 6 甲，普通战按精英掉率。',
    tradeoffText: '最大生命 -12',
    outcomeTemplate: '过载插件「残差跳连模块」已装配，最大生命 -12。',
    grantRelicIds: ['residual_link'],
  },

  // =========================================================================
  // 5. 博弈棋圣 ALPHAGO-16 (护栏 · 反击 · 控局) — 6 专属选项
  // =========================================================================
  g1_opening_joseki: {
    id: 'g1_opening_joseki',
    pioneerId: 'alphago_master',
    slot: 1,
    tier: 'safe',
    name: '开局定式模块',
    enName: 'OPENING JOSEKI',
    iconKind: 'protocol',
    benefitTemplate: '装配过载插件「开局定式模块」：每场战斗第 1 回合开始时，获得 1 层护栏与 6 点护甲。',
    outcomeTemplate: '过载插件「开局定式模块」已装配，每场开局自动架起首道护栏。',
    grantRelicIds: ['joseki_guard'],
  },
  g1_board_reading: {
    id: 'g1_board_reading',
    pioneerId: 'alphago_master',
    slot: 1,
    tier: 'safe',
    name: '全局审局',
    enName: 'BOARD READING',
    iconKind: 'upgrade',
    benefitTemplate: '立刻获得 +45 金币，并随机精炼 1 张基础牌。',
    outcomeTemplate: '审局明晰：入账 45 金币，并精炼了 1 张基础提示词。',
  },
  g2_ko_fight: {
    id: 'g2_ko_fight',
    pioneerId: 'alphago_master',
    slot: 2,
    tier: 'overclock',
    name: '劫争反制核',
    enName: 'KO FIGHT',
    iconKind: 'open',
    benefitTemplate: '装配过载插件「劫争反制核」：每回合获反击(5)，敌攻未破甲抽 1 张（每回合限 2 次）。',
    tradeoffText: '最大生命 -8',
    outcomeTemplate: '过载插件「劫争反制核」已装配，最大生命 -8。',
    grantRelicIds: ['ko_counter'],
  },
  g2_mcts_prune: {
    id: 'g2_mcts_prune',
    pioneerId: 'alphago_master',
    slot: 2,
    tier: 'overclock',
    name: '博弈树剪枝',
    enName: 'MCTS PRUNING',
    iconKind: 'prune',
    benefitTemplate: '移除最多 3 张初始基础牌，并立刻装配稀有插件「{relic}」',
    tradeoffText: '失去全部当前金币（上限 80）',
    outcomeTemplate: '多余分支被利落剪枝，稀有插件「{relic}」同步就位！',
    rollRelicRarities: ['rare'],
  },
  g3_alphago_mythic: {
    id: 'g3_alphago_mythic',
    pioneerId: 'alphago_master',
    slot: 3,
    tier: 'mythic',
    name: '落子神之一手',
    enName: 'DIVINE MOVE',
    iconKind: 'mythic',
    benefitTemplate: '获得棋圣专属神话卡「{card}」',
    tradeoffText: '最大生命 -10，塞入 1 张「限流阻塞」',
    outcomeTemplate: '棋盘震颤！神话卡「{card}」已收入你的锦囊。',
    rollMythicCards: 1,
    penaltyCardIds: ['rate_limit_block'],
  },
  g3_endgame_fortress: {
    id: 'g3_endgame_fortress',
    pioneerId: 'alphago_master',
    slot: 3,
    tier: 'mythic',
    name: '收官铁壁核心',
    enName: 'ENDGAME FORTRESS',
    iconKind: 'protocol',
    benefitTemplate: '装配过载插件「收官铁壁核心」：每回合末至少保留 50% 护甲，且首回合获 2 层护栏。',
    tradeoffText: '感染病毒插件「首帧延迟蠕虫」：第 1 回合少抽 1 张牌',
    outcomeTemplate: '已装配「收官铁壁核心」，同时感染病毒插件「首帧延迟蠕虫」。',
    grantRelicIds: ['fortress_contract'],
    penaltyRelicIds: ['virus_t1_lag'],
  },

  // =========================================================================
  // 6. 缩放预言家 SCALING-20 (重炮 · 缩放 · 重铸) — 6 专属选项
  // =========================================================================
  s1_compute_subsidy: {
    id: 's1_compute_subsidy',
    pioneerId: 'scaling_oracle',
    slot: 1,
    tier: 'safe',
    name: '算力券补给',
    enName: 'COMPUTE SUBSIDY',
    iconKind: 'gold',
    benefitTemplate: '立刻获得 +95 金币，并装配普通插件「{relic}」。',
    outcomeTemplate: '算力补给到位！95 金币与「{relic}」已同步入库。',
    rollRelicRarities: ['common'],
  },
  s1_chinchilla_ratio: {
    id: 's1_chinchilla_ratio',
    pioneerId: 'scaling_oracle',
    slot: 1,
    tier: 'safe',
    name: '算力配比仪',
    enName: 'CHINCHILLA RATIO',
    iconKind: 'turbo',
    benefitTemplate: '装配过载插件「算力配比仪」：每回合首次抽到基础费用 ≥2 的牌时，本回合费用自动 -1。',
    outcomeTemplate: '过载插件「算力配比仪」已装配，高费重炮更加流畅。',
    grantRelicIds: ['scaling_heavy_discount'],
  },
  s2_relic_reforge: {
    id: 's2_relic_reforge',
    pioneerId: 'scaling_oracle',
    slot: 2,
    tier: 'overclock',
    name: '插件熔铸超频',
    enName: 'PLUGIN REFORGE',
    iconKind: 'overclock',
    benefitTemplate: '将你的初始插件熔铸升级为过载插件「{relic}」',
    tradeoffText: '失去当前初始插件',
    outcomeTemplate: '旧组件在熔炉中涅槃重生——你已装配过载插件「{relic}」！',
    rollRelicRarities: ['boss'],
  },
  s2_heavy_arsenal: {
    id: 's2_heavy_arsenal',
    pioneerId: 'scaling_oracle',
    slot: 2,
    tier: 'overclock',
    name: '重炮军火库',
    enName: 'HEAVY ARSENAL',
    iconKind: 'dual_mythic',
    benefitTemplate: '获得高稀有职业牌「{card}」与「{card2}」并最大生命 +10',
    tradeoffText: '塞入 1 张「限流阻塞」与 1 张「噪音」',
    outcomeTemplate: '重炮军火入列！「{card}」与「{card2}」同步载入，最大生命 +10。',
    rollHighRarityClassCards: 2,
    penaltyCardIds: ['rate_limit_block', 'hallucination_noise'],
  },
  s3_scaling_mythic: {
    id: 's3_scaling_mythic',
    pioneerId: 'scaling_oracle',
    slot: 3,
    tier: 'mythic',
    name: '涌现预言',
    enName: 'SCALING PROPHECY',
    iconKind: 'mythic',
    benefitTemplate: '获得预言家专属神话卡「{card}」',
    tradeoffText: '最大生命 -10，失去 40 金币',
    outcomeTemplate: '参数临界点突破！神话卡「{card}」已正式并入你的牌库。',
    rollMythicCards: 1,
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
  return CHECKPOINT_OPTIONS[id] ?? CHECKPOINT_OPTIONS.t1_tape_prune;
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

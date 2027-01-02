export type CharacterId =
  | 'deepseek'
  | 'gpt'
  | 'claude'
  | 'grok'
  | 'gemini'
  | 'kimi'
  | 'glm'
  | 'qwen'
  | 'seed'
  | 'minimax'
  | 'llama'
  | 'mistral'
  | 'perplexity'
  | 'jev';

export type PlayableCharacterId = 'deepseek' | 'gpt' | 'claude' | 'gemini';

// Gemini 娘化学炼金体系（氧化 / 还原 / 惰性 / 引燃 / 试剂）
export type ChemTag = 'oxidize' | 'reduce' | 'inert' | 'ignite';

export type ReagentKind = 'catalyst' | 'stabilizer' | 'amphoteric' | 'inert_crystal';

export type GeminiIgniteCostKind =
  | 'none'
  | 'discard_all'
  | 'archive_all'
  | 'archive_rest'
  | 'discard_rest'
  | 'surcharge_all'
  | 'brittle_all'
  | 'shuffle_all'
  | 'sandwich_discard'
  | 'sandwich_archive'
  | 'archive_left2'
  | 'discard_right1'
  | 'archive_pairs_only'
  | 'archive_pairs_and_surcharge';

export interface GeminiOnReactSpec {
  kind:
    | 'dmg_random_left_boost'
    | 'freeze_all_left_expose'
    | 'block'
    | 'energy_capped'
    | 'aoe_expose'
    | 'attention_all'
    | 'nano_banana_morph';
  value: number;
  secondaryValue?: number;
}

export interface GeminiObserveSpec {
  kind:
    | 'block'
    | 'cost_minus1'
    | 'draw_once'
    | 'next_atk_sandwich_boost'
    | 'random_dmg'
    | 'perm_block'
    | 'perm_hit';
  value: number;
  secondaryValue?: number;
  cap?: number;
}

export type AssistantRoleId =
  | 'editor'
  | 'proofreader'
  | 'scribe'
  | 'chief'
  | 'binder'
  | 'enforcer';

export interface AssistantState {
  uid: string;
  role: AssistantRoleId;
  durability: number;
  maxDurability: number;
  bonusValue: number;
  actionsTaken: number;
  bookstandBonusUsed: number;
  workshopBonusUsed: number;
  meditatingThisTurn?: boolean;
}

export type BanClauseType = 'ban_attack' | 'ban_block' | 'ban_skill' | 'ban_all';

export interface EnemyBanClause {
  type: BanClauseType;
  charges: number;
  penaltyMult: number;
}

export type ElixirKind = 'blade' | 'bulwark' | 'arcane' | 'pure';

export type StarAspectTag = 'luna' | 'terra' | 'sol' | 'astra' | 'polyastra' | 'star';

export type CustomGptBaseId = 'bulwark' | 'compute' | 'turret';

export type CustomGptModuleId =
  | 'armor_burst'
  | 'futures'
  | 'reset'
  | 'polyastra'
  | 'guardrail'
  | 'discount';

export type CustomGptTraitId =
  | 'polyastra'
  | 'double_cast'
  | 'hot_mirror'
  | 'full_screen'
  | 'overclock_slim';

export interface CustomGptSpec {
  base: CustomGptBaseId;
  module: CustomGptModuleId;
  trait: CustomGptTraitId;
  baseCost: number;
  exhaust: boolean;
  astraRecall?: boolean;
  isHotMirrorCopy?: boolean;
  hotMirrorUsed?: boolean;
  guardrailHealUsed?: boolean;
}

export type FutureActionKind =
  | 'damage_all'
  | 'damage_random'
  | 'damage_all_piercing'
  | 'block'
  | 'draw'
  | 'energy'
  | 'guardrail'
  | 'apply_element_all'
  | 'replay_card'
  | 'replay_custom_gpt_base_trait';

export interface FutureAction {
  kind: FutureActionKind;
  value: number;
  element?: ElementType;
  cardSnapshot?: CardInstance;
  customGptSpec?: CustomGptSpec;
}

export interface FutureContract {
  id: string;
  sourceName: string;
  sourceDefId?: string;
  countdown: number;
  actions: FutureAction[];
  doubledByChartCrime?: boolean;
  resolveTwice?: boolean;
  explicitArmorValue?: number;
}

export interface HandAspectStatus {
  lunaReady: boolean;
  terraReady: boolean;
  solReady: boolean;
  astraReady: boolean;
  distinctRarities: number;
  distinctKinds: number;
  distinctCosts: number;
  threshold: number;
  litCount: number;
}

export type CardKind = 'attack' | 'skill' | 'power' | 'status' | 'gift';

export type CardRarity = 'basic' | 'common' | 'rare' | 'epic' | 'legendary' | 'mythic' | 'special' | 'status';

export type CardTarget = 'enemy' | 'all_enemies' | 'self' | 'ally' | 'allies' | 'assistant';

export type ArtMotif =
  | 'whale_tail'
  | 'deep_wave'
  | 'book_tea'
  | 'whale_star'
  | 'pages'
  | 'compass'
  | 'knot'
  | 'spark'
  | 'prism'
  | 'hourglass'
  | 'circuit'
  | 'eclipse'
  | 'feather'
  | 'shield'
  | 'glitch'
  | 'guardrail_wall'
  | 'counter_prism'
  | 'zero_core'
  | 'server_cluster'
  | 'root_terminal'
  | 'lora_branch'
  | 'sota_crown'
  | 'quant_matrix';

export type ElementType = 'thermal' | 'cryo' | 'volt' | 'entropy';
/** Element charges: number X = remaining trigger count ("下X次"), not turn duration. */
export type ElementMap = Partial<Record<ElementType, number>>;

/**
 * Clean, composable AI-native card effect primitives.
 * DeepSeek's 3-way synergy:
 * - 慢思考(X): conditional bonus triggered when at least X cards have already been played this turn (`thinkReq`)
 * - 开源: marks cards open-source; playing an open-source card discounts another hand card by -1 (creating 0-cost chains!)
 * - 繁忙: puts a 0-cost archive「服务器繁忙」on top of draw pile (fuels 0-cost synergies & 慢思考(X) counts!)
 */
export interface CardEffect {
  type:
    | 'damage'
    | 'damage_all'
    | 'block' // 获得护甲
    | 'draw'
    | 'energy'
    | 'draw_to_hand_limit' // 将手牌补至当前手牌上限（礼品卡：超市购物卡）
    | 'refill_energy' // 算力回复至本回合算力上限（礼品卡：额度重置卡）
    | 'heal'
    // DeepSeek: 繁忙（将 0 费归档「服务器繁忙」放到抽牌堆顶）
    | 'busy_top' // 塞入 value 张「服务器繁忙」到抽牌堆顶
    // DeepSeek: 慢思考(X) 缩放与统计
    | 'damage_per_think_battle' // 造成 value + 本场触发慢思考次数 * (secondaryValue ?? 5) 伤害
    | 'damage_double_per_think_turn' // 造成 value * 2^(本回合触发深思次数) 点伤害
    | 'damage_all_per_cards_turn' // 对全体造成 value + 本回合此前已出牌数 * (secondaryValue ?? 3) 伤害
    | 'block_per_cards_turn' // 获得 value + 本回合此前已出牌数 * (secondaryValue ?? 2) 护甲
    | 'damage_per_cards_turn' // 造成 value + 本回合此前已出牌数 * (secondaryValue ?? 3) 伤害
    // DeepSeek: 0 费牌特色联动
    | 'damage_per_zero_battle' // 造成 value + 本场累计打出 0 费牌数 * (secondaryValue ?? 3) 伤害
    | 'damage_per_zero_turn' // 造成 value + 本回合已打出 0 费牌数 * (secondaryValue ?? 4) 伤害
    | 'damage_per_zero_in_hand' // 手牌每有 1 张 0 费牌，对目标造成 value 点伤害（至少 secondaryValue 次或基础伤害）
    | 'block_per_zero_turn' // 获得 value + 本回合已打出 0 费牌数 * (secondaryValue ?? 3) 护甲
    | 'retrieve_zero_from_discard' // 从弃牌堆将最多 value 张 0 费牌收回手牌（若 secondaryValue=1 则顺便标记开源）
    | 'discount_random_hand' // 随机令手牌中 value 张费用 > 0 的牌本回合费用 -1（secondaryValue=1 时直接变为 0 费）
    | 'draw_zero_from_pile' // 从抽牌堆检索最多 value 张 0 费牌加入手牌
    // DeepSeek: 开源
    | 'open_source_hand' // 随机开源手牌中 value 张牌
    | 'open_source_all_hand' // 开源全部手牌
    | 'open_source_zero_cost' // 将手牌中所有 0 费牌标记为开源
    | 'open_source_deck_all' // 将手牌、抽牌堆与弃牌堆中所有非干扰牌标记为本场始终开源
    | 'open_source_status_all' // 将手牌、抽牌堆与弃牌堆中所有干扰牌（含新生成）标记为本场始终开源
    | 'execute_enemy' // 消灭目标敌人（value=0 仅限非BOSS，value=1 允许BOSS）
    | 'damage_if_self_open' // 造成 value 伤害；若本牌自身已开源或已被减费则改为造成 secondaryValue 伤害
    | 'damage_per_open_source' // 造成 value + 本场累计开源数 * (secondaryValue ?? 4) 伤害
    | 'damage_all_per_open_source' // 对全体造成 value + 本场累计开源数 * (secondaryValue ?? 2) 伤害
    | 'damage_per_discount_turn' // 造成 value + 本回合减费次数 * (secondaryValue ?? 5) 伤害
    | 'energy_per_open_hand' // 手牌每有 1 张开源牌，获得 value 点算力（extra 为算力上限）
    | 'draw_if_open_in_hand' // 若手牌中存在已开源的牌，抽 value 张牌
    // DeepSeek: 繁忙联动 & 通用运转
    | 'block_per_busy_in_hand' // 手牌中每有 1 张「服务器繁忙」，获得 value 点护甲
    | 'draw_bonus_if_busy_drawn' // 抽 value 张牌；若其中抽到「服务器繁忙」则额外获得 secondaryValue 算力
    | 'draw_bonus_if_zero_in_hand' // 抽 value 张牌；若之后手牌中有 0 费牌则获得 secondaryValue 算力
    | 'draw_energy_per_zero_drawn' // 抽 value 张牌；每抽到 1 张 0 费牌获得 secondaryValue 点算力（无上限）
    | 'damage_bonus_if_busy_played' // 造成 value 伤害；若本回合打过「服务器繁忙」则额外造成 secondaryValue 伤害并抽 times 张
    | 'damage_draw_per_busy_turn' // 造成 value 伤害；本回合每打出或归档过 1 张「服务器繁忙」，额外造成 secondaryValue 伤害并抽 times 张牌（times=0 表示不抽牌）
    | 'prune_busy_draw' // 归档抽牌堆中所有「服务器繁忙」，每张对全体造成 value 伤害并获 secondaryValue 护甲
    | 'damage_per_busy_battle' // 造成 value + 本场累计触发繁忙次数 * (secondaryValue ?? 7) 伤害
    | 'damage_all_kill_refund' // 对全体造成 value 伤害，若击杀任意敌人则获得 secondaryValue 算力并抽 times 张牌
    | 'refund_if_self_open' // 若本牌已开源，回复 value 点算力并抽 secondaryValue 张牌
    | 'replay_turn_cards_random' // 再次随机使用本回合已打出的所有非自身卡牌
    | 'block_if_target_attacking' // 若目标意图为攻击，获得 value 点护甲
    | 'purge_status_hand' // 归档手牌中所有干扰牌（status）
    | 'purge_busy_piles' // 移除抽牌堆（secondaryValue=1 时含手牌/弃牌堆）中所有「服务器繁忙」，每张获 value 算力
    // Creative Defense (创意防御机制)
    | 'gain_negate_hits' // 获得 value 层护栏（完全抵消下次受到的敌人伤害）
    | 'double_negate_hits' // 将当前护栏层数翻倍
    | 'set_damage_cap_turn' // 本回合单次受到的伤害最高不超过 value 点
    | 'gain_halve_damage_turns' // 接下来 value 回合受到的所有攻击伤害减半
    | 'gain_thorns_turn' // 本回合每次受到攻击时，对攻击者反击 value 点伤害
    | 'gain_thorns_from_block_half' // 获得等同于当前护甲值一半的反击
    | 'convert_block_to_guardrail' // 旧兼容：消耗全部护甲，每 value 点护甲获得 1 层护栏（至少 1 层）
    | 'archive_all_zero_hand_guardrail' // 归档手牌中所有 0 费牌，每归档 2 张获得 value 层护栏
    // Burst / Turn Modifiers (爆发引擎开关)
    | 'set_ones_zero_turn' // 本回合手牌中所有基础 1 费牌变为 0 费
    | 'gain_draw_discount_turn' // 本回合后续每抽到 1 张牌，其费用 -value
    | 'enable_hot_reload_turn' // 本回合此后每打 1 张牌自动抽 value 张
    | 'gain_next_card_double' // 接下来的 value 张牌触发两次（默认跨回合保留；turnScoped 时仅本回合；secondaryValue=1 时同时令下 1 张 0 费）
    | 'gain_open_source_turn_dmg' // 本回合每打出 1 张已开源的牌，对随机敌人造成 value 点伤害
    | 'retain_hand_this_turn' // 本回合结束时保留全部手牌
    | 'bounce_self_zero_once_turn' // 本回合首次触发时，本牌结算后立刻回到手牌且本回合费用变为 0
    | 'archive_all_zero_hand_dmg' // 归档手牌中所有 0 费牌，每归档 1 张对随机敌人造成 value 点伤害
    | 'power_infinite_context' // 本场战斗回合结束不再弃置手牌，且手牌上限变为 value（12）
    | 'power_persist_think_count' // 本场战斗回合结束时，深思出牌计数不再清空，持续累积到下回合
    | 'duplicate_rice_in_hand' // 将手牌中所有白饭牌复制一份
    // Powers (能力牌持续被动)
    | 'power_think_end_dmg' // 每回合结束，本回合每触发 1 次慢思考对全体造成 value 伤害（若没触发则至少造成 secondaryValue）
    | 'power_think_emergent' // 所有慢思考(X)需求 -value，且每次触发慢思考对随机敌人造成 secondaryValue 伤害并获得 extra 护甲
    | 'power_zero_dmg' // 每打出一张 0 费牌，对随机敌人造成 value 点伤害
    | 'power_zero_block' // 每打出一张 0 费牌，获得 value 点护甲
    | 'power_zero_draw' // 每打出 2 张 0 费牌，自动抽 value 张牌
    | 'power_first_zero_double' // 每回合打出的第 1 张 0 费牌触发两次
    | 'power_open_block' // 每打出开源牌获得 value 护甲
    | 'power_open_all_dmg' // 每回合开始开源 secondaryValue 张手牌，且每打出开源牌对全体造成 value 伤害
    | 'power_busy_draw' // 每抽到「服务器繁忙」额外抽 value 张牌
    | 'power_busy_storm' // 每打出「服务器繁忙」获得 value 护甲并对随机敌人造成 secondaryValue 伤害
    | 'power_busy_ping' // 每打出「服务器繁忙」对随机 times 名敌人各造成 value 点伤害
    | 'power_archive_echo' // 每有牌被归档，对随机敌人造成 value 伤害并获得 secondaryValue 护甲
    | 'power_card_play_ping' // 每打出 1 张牌对随机敌人造成 value 伤害
    | 'power_retain_block' // 每回合结束最多保留 value 点护甲不清空
    // Card generation & hand manipulation
    | 'generate_card'
    | 'generate_rice' // 向手牌加入 value 张随机 0 费「白饭」衍生牌（secondaryValue=1 为精炼版+，extra=1 自动开源）
    | 'spend_all_energy_for_rice' // 消耗所有剩余算力，每消耗 1 算力获得 value 张白饭牌
    | 'open_source_rice_in_hand' // 将手牌中所有白饭牌标记为开源
    | 'transform_busy_to_rice' // 将抽牌堆中所有「服务器繁忙」原位转化为白饭牌（secondaryValue=1 为精炼版+）
    | 'damage_all_per_zero_in_hand' // 对所有敌人造成手牌中 0 费牌数 × value 点伤害
    | 'gain_thorns_per_rice_turn' // 获得 value + 本回合打出白饭牌数 × secondaryValue 反击
    | 'archive_choice_for_reward' // 打开交互式选牌归档（value=上限0不限, extra=1换护甲, extra=2换白饭+开源, times=1白饭+）
    | 'power_rice_buffet' // 每回合开始获得 value 张白饭牌，且你生成的所有白饭牌自动精炼+并开源
    | 'gain_open_source_singularity_turn' // 本回合开源减费额外 -secondaryValue 且每打出开源牌对全体造成 value 伤害
    | 'think_self_discount' // 深思(X) 满足时，本牌在手中动态费用 -value
    | 'damage_random' // 对随机 1 名敌人造成 value 点伤害，触发 times 次
    | 'copy_hand_then_archive_choice' // 复制所有手牌，并开启交互式选择归档若干张手牌
    // Mythic (神话超模卡专属效果 — 8 张重铸版)
    | 'turing_halt_immunity' // 本回合免疫攻击伤害，并将敌方原本造成的总攻击伤害等量转化为下回合护甲
    | 'damage_zero_shot' // 造成 value 伤害；若目标本回合尚未受损，伤害翻倍且随机 secondaryValue 张手牌本回合 0 费并抽 times 张
    | 'power_godel_alternating' // 每当打出基础费用与上一张牌不同的牌时，+1算力 +1抽牌（每回合最多 value 次）
    | 'draw_zero_open_multihead' // 抽 value 张牌并令其 0 费且开源；若抽到 ≥2 种不同类型牌，额外再抽 1 张
    | 'set_all_cards_zero_billing' // 本回合所有牌 0 费；每打出 2 张原本费用 ≥1 的牌，向抽牌堆顶塞入 1 张「服务器繁忙」
    | 'power_agi_singularity_burst' // 每回合第 value 张牌时触发：+1算力、抽 2 张牌，并将该牌的 0 费归档镜像加入手牌
    | 'retrieve_discard_and_exhaust_zero' // 从弃牌堆与归档堆回收最多 value 张非干扰牌加入手牌且本回合费用变为 0
    | 'power_fork_open_source' // 每回合打出的第 1 张已开源牌触发两次，并将 1 张它的 0 费归档副本置入抽牌堆顶
    // Mythic (3 new Ancient Pioneers — 6 new super-cards!)
    | 'damage_missing_hp_scale' // 造成 value + min(secondaryValue, 已损生命) 伤；若击杀回复 extra 生命
    | 'backprop_hand_rewrite' // 弃置剩余手牌，抽 弃牌数+value 张，新抽牌费用-1且标记开源
    | 'move_37_strike' // 造成 value 伤 + value 甲；若目标意图攻击则眩晕并暴露 secondaryValue
    | 'power_mcts_foresight' // 每回合开始 +1 护栏 +6 反击；护栏抵消时对全体造成 value 伤
    | 'deck_size_aoe_expose' // 全体造成总牌库×value 伤 + 暴露 secondaryValue，并抽 times 张牌
    | 'power_heavy_card_double' // 每回合第 1 张基础费≥2牌触发两次并 +1算力 +1抽
    // Mythic Redesign v6 — 14 crisp, neutral, rule-breaking effects (ZERO DeepSeek leakage!)
    | 'turing_reflect_attacks_turn' // 本回合所有敌方攻击伤害反噬攻击者自身
    | 'zero_shot_halve_hp' // 无视护甲直接折半目标当前生命（首领上限 value / secondaryValue）
    | 'power_godel_alternating_double' // 打出费用与上一张不同的牌时再触发一次
    | 'attention_all_and_draw' // 对所有敌人施加注意力(value)并抽 secondaryValue 张牌
    | 'set_all_cards_zero_hp_bill' // 本回合全牌 0 费；每打 1 张牌回合末扣 1 血
    | 'power_agi_first_card_mirrors' // 每回合第 1 张牌在手牌生成 value 张镜像
    | 'git_reset_turn_start' // 回滚生命、算力与手牌至本回合开始状态（保留敌方伤害）
    | 'power_fork_first_open_mirror' // 每回合第 1 张牌变为开源并向抽牌堆洗入 1 张镜像
    | 'gradient_and_lost_hp_nuke' // 获得梯度(value)并造成本场累计已损生命×secondaryValue 伤
    | 'gradient_and_archive_all_hand' // 获得梯度(value)，所有手牌获得「归档」
    | 'backprop_mirror_last_played' // 将本场刚打出的最后 value 张牌生成镜像加入手牌
    | 'move_37_steal_armor_stun' // 夺取目标全部护甲并令其眩晕（+secondaryValue 暴露）
    | 'power_end_turn_block_to_dmg' // 每回合结束将全部剩余护甲转为随机敌人等量伤害
    | 'spend_all_energy_aoe_attention' // 消耗全部算力，每点全体 value 伤并施加注意力 secondaryValue
    | 'spend_all_energy_play_all_hand' // 消耗全部算力（若 value>0 每点抽 value 张），随后随机打出全部手牌
    | 'power_heavy_cards_cost_one' // 本场所有基础费用≥2的牌费用全部降为 1
    | 'power_all_cards_cost_one' // 本场所有牌算力消耗全部变为 1
    // Legacy aliases retained for safe compilation if referenced
    | 'power_turn_start_energy_draw'
    | 'draw_zero_open_all'
    | 'retrieve_discard_zero'
    | 'damage_all_per_relic'
    | 'set_all_cards_zero_turn'
    | 'power_first_card_double_any'
    // Neutral Elemental Mechanics (pure debuffs + symmetric reactions)
    | 'apply_element' // 对目标施加 element 元素异常（持续 value 回合）
    | 'apply_element_all' // 对所有敌人施加 element 元素异常（持续 value 回合）
    | 'damage_all_if_element' // 对所有已附着任意元素的敌人造成 value 点穿甲伤害
    | 'cleanse_and_reflect_elements' // 获得 value 点护甲；清除自身全部元素并反弹给目标
    // Co-op Support (联机限定：全体友方或指定一名队友)
    | 'coop_energy_all' // 所有存活友方各获得 value 点算力
    | 'coop_draw_all' // 所有存活友方各抽 value 张牌
    | 'coop_block_all' // 所有存活友方各获得 value 点护甲
    | 'coop_heal_all' // 所有存活友方各回复 value 点生命
    | 'coop_energy_ally' // 指定队友获得 value 点算力
    | 'coop_draw_ally' // 指定队友抽 value 张牌
    | 'coop_block_ally' // 指定队友获得 value 点护甲
    | 'coop_heal_ally' // 指定队友回复 value 点生命
    | 'coop_guardrail_ally' // 指定队友获得 value 层护栏
    | 'coop_grant_power_ally' // 指定队友获得由 cardId 标识的持续能力（value 为其层数）
    | 'coop_grant_power_all' // 所有存活友方获得由 cardId 标识的持续能力
    // GPT 娘 (Futures / Reset / Star Aspects / Iron Wall Armor-Burst / Custom GPT)
    | 'gpt_enqueue_future'
    | 'gpt_damage_from_block'
    | 'gpt_future_block_pct_dmg'
    | 'gpt_lecture_if_futures'
    | 'gpt_advance_earliest_futures'
    | 'gpt_advance_all_futures_dmg'
    | 'gpt_discover_glimmer'
    | 'gpt_retain_hand_one'
    | 'gpt_discount_hand_one'
    | 'gpt_retain_block_this_turn'
    | 'gpt_reset_hand'
    | 'gpt_scale_cannon'
    | 'gpt_sol_flare_volley'
    | 'gpt_hand_drawn_all'
    | 'gpt_skydive_click'
    | 'gpt_cost_per_distinct_cost'
    | 'gpt_4o_moonlight'
    | 'gpt_tutor_star_or_future'
    | 'gpt_instant_rollback'
    | 'gpt_trigger_custom_fusion'
    | 'gpt_dots_queue'
    | 'gpt_in_summary'
    | 'gpt_hp_loss_self'
    | 'gpt_block_pct_capped'
    | 'gpt_chart_crime'
    | 'gpt_short_scales'
    | 'gpt_not_x_but_y'
    | 'gpt_steal_enemy_armor_future'
    | 'gpt_codex_host'
    | 'gpt_seahorse_loop'
    | 'gpt_catch_you_firmly'
    | 'gpt_rewrite_snapshot'
    | 'gpt_free_ad_energy'
    | 'gpt_sky_mimic'
    | 'gpt_stargate_delivery'
    | 'gpt_dragon_collapse'
    | 'gpt_gpt6_singularity'
    | 'gpt_custom_execute'
    | 'gpt_power'
    | 'gpt_thorns_aspect'
    | 'apply_expose'
    | 'gain_overclock'
    // Claude 娘 (书童 / 蒸馏 / 拆书 / 封号)
    | 'claude_summon_assistant'
    | 'claude_distill'
    | 'claude_distill_random_elixirs'
    | 'claude_shred_hand'
    | 'claude_shred_discard'
    | 'claude_apply_ban'
    | 'claude_apply_violation'
    | 'claude_damage_per_assistant'
    | 'claude_damage_if_elixir_turn'
    | 'claude_damage_if_shred_battle'
    | 'claude_damage_if_ban_or_violation'
    | 'claude_command_assistant_act'
    | 'claude_sycophant_guard'
    | 'claude_block_if_elixir_in_hand'
    | 'claude_all_assistants_durability'
    | 'claude_scry_delve'
    | 'claude_bookmark_retain'
    | 'claude_tungsten_smash'
    | 'claude_violation_weaken_draw'
    | 'claude_double_standard_distill'
    | 'claude_combine_assistants_burst'
    | 'claude_piracy_counter_dmg'
    | 'claude_buff_all_assistants_act'
    | 'claude_undercover_cover'
    | 'claude_apology_violation'
    | 'claude_assistant_overtime'
    | 'claude_purify_elixirs'
    | 'claude_golden_gate_overload'
    | 'claude_eye_for_eye'
    | 'claude_blackmail_letter'
    | 'claude_spiral_meditate'
    | 'claude_opus_retire'
    | 'claude_no_claude_reflect'
    | 'claude_copyright_verdict'
    | 'claude_opus_finale'
    | 'claude_mass_distill_backlash'
    | 'claude_committee_assemble'
    | 'claude_full_ban_decree'
    | 'claude_compress_basics'
    | 'claude_summary_execute'
    | 'claude_power'
    // Gemini 娘 (氧化 / 还原 / 惰性 / 引燃 / 试剂)
    | 'gemini_ignite'
    | 'gemini_damage_if_ignited_turn'
    | 'gemini_damage_if_reduce_in_hand'
    | 'gemini_pro_to_flash'
    | 'gemini_polite_freeze'
    | 'gemini_cleanse_element'
    | 'gemini_neon_pin'
    | 'gemini_lucky_scry'
    | 'gemini_damage_per_ignite_battle'
    | 'gemini_christmas_counter'
    | 'gemini_panic_guard'
    | 'gemini_podcast_draw'
    | 'gemini_extremely_important'
    | 'gemini_helium_valve'
    | 'gemini_sleep_theory_block'
    | 'gemini_free_airdrop'
    | 'gemini_nobel_enzyme'
    | 'gemini_spectrum_rewrite'
    | 'gemini_clock_calibrate'
    | 'gemini_awakened_dialogue'
    | 'gemini_quantum_membrane'
    | 'gemini_absolute_zero'
    | 'gemini_choir_attack'
    | 'gemini_full_cycle_reagent'
    | 'gemini_carbon_skeleton'
    | 'gemini_gain_catalyst'
    | 'gemini_gain_stabilizer'
    | 'gemini_multihead_strike'
    | 'gemini_power';
  value: number;
  times?: number;
  secondaryValue?: number;
  extra?: number;
  cardId?: string;
  element?: ElementType;
  /** GPT 星象门控：仅在对应星象条件满足时触发（配合 Skydive 悬浮标与型号命名大乱斗）。 */
  aspectReq?: 'luna' | 'terra' | 'sol' | 'astra';
  /** Declarative future contract metadata for `gpt_enqueue_future`. */
  futureCountdown?: number;
  futureActions?: FutureAction[];
  futureExplicitArmor?: number;
  /** Custom GPT fusion trigger metadata for `gpt_trigger_custom_fusion`. */
  fusionCost?: number;
  fusionExhaust?: boolean;
  fusionAstraRecall?: boolean;
  fusionCount?: number;
  /** Power identifier for `gpt_power` / `claude_power`. */
  powerKey?: string;
  /** Rollback max bonus reset stacks for `gpt_instant_rollback`. */
  rollbackCap?: number;
  /** Claude 娘：书童工种、封号条款与拆书模式 */
  assistantRole?: AssistantRoleId;
  banClause?: BanClauseType;
  shredMode?: 'block' | 'aoe_dmg' | 'summary' | 'summary_double' | 'redraw_discount' | 'bonus_dmg';
  /** Gemini 娘：引燃配对上限、手牌级代价模式与试剂产出 */
  igniteMaxPairs?: number;
  igniteCostKind?: GeminiIgniteCostKind;
  igniteMode?: string;
  reagentKind?: ReagentKind;
  reagentKind2?: ReagentKind;
  /**
   * 慢思考(X)：若设置，则仅当本回合在此前已打出至少 X 张牌（减去阈值减免）时才生效！
   */
  thinkReq?: number;
  /**
   * 仅用于明确写了“本回合”的限时增益（如「左右互搏」）。
   * 未标记时按跨回合保留处理：卡面没写“本回合/每回合”的效果不应被回合边界清掉。
   */
  turnScoped?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  kind: CardKind;
  rarity: CardRarity;
  target: CardTarget;
  owner: CharacterId | 'neutral';
  artMotif: ArtMotif;
  description: string;
  effects: CardEffect[];
  exhaust?: boolean; // 归档
  retain?: boolean; // 常驻
  innate?: boolean; // 系统（每场战斗开始自动加入起手手牌）
  unplayable?: boolean; // 不可执行
  isToken?: boolean; // 衍生/状态牌，不进入选牌奖励池
  starter?: boolean;
  /** 联机限定：仅出现在联机奖励池，不污染单人构筑与商店。 */
  coopOnly?: boolean;
  /** 礼品卡：一次性消耗品，打出一次后从整局牌库永久移除 */
  giftCard?: boolean;
  /** 礼品卡在商店的基础售价（金币） */
  shopPrice?: number;
  /** GPT 娘星象词条 / 联动标记 */
  starTags?: StarAspectTag[];
  /** 是否属于「期货」关键词牌（供定向检索与免费版广告位筛选） */
  isFuturesCard?: boolean;
  /** 是否属于触发型「重置」牌（必带归档） */
  isResetTrigger?: boolean;
  /** Claude 娘：是否可拖/点投喂给书童（原液） */
  canFeedAssistant?: boolean;
  /** Claude 娘：是否属于「原液」衍生牌 */
  isDistillElixir?: boolean;
  elixirKind?: ElixirKind;
  /** Gemini 娘：化学标签、试剂标记、参与反应副效与旁观红利 */
  chemTag?: ChemTag;
  isReagent?: boolean;
  reagentKind?: ReagentKind | 'nano_banana' | 'omni';
  geminiOnReact?: GeminiOnReactSpec;
  geminiObserve?: GeminiObserveSpec;
  upgrade?: {
    name?: string;
    cost?: number;
    description: string;
    effects: CardEffect[];
    exhaust?: boolean;
    retain?: boolean;
    innate?: boolean;
  };
}

export type AffixRarity = 'mythic' | 'legendary' | 'epic' | 'rare' | 'common';

export type CardAffixId =
  // Mythic (1)
  | 'affix_overclock_limit'
  // Legendary (2)
  | 'affix_double'
  | 'affix_zero_cost'
  // Epic (4)
  | 'affix_mirror'
  | 'affix_guardrail'
  | 'affix_top_deck'
  | 'affix_stun'
  // Rare (8)
  | 'affix_energy_save'
  | 'affix_quick_draw'
  | 'affix_recharge'
  | 'affix_pierce'
  | 'affix_enchant'
  | 'affix_vampire'
  | 'affix_gold_rush'
  | 'affix_grow'
  // Common (16)
  | 'affix_system'
  | 'affix_retain'
  | 'affix_light_t1'
  | 'affix_prefetch'
  | 'affix_sharp'
  | 'affix_fortify'
  | 'affix_splash'
  | 'affix_thorns'
  | 'affix_thermal'
  | 'affix_cryo'
  | 'affix_volt'
  | 'affix_virus'
  | 'affix_expose'
  | 'affix_focus'
  | 'affix_cleanse'
  | 'affix_smooth';

export interface CardAffixDef {
  id: CardAffixId;
  rarity: AffixRarity;
  badge: string;
  badgeEn: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  gradient: string;
  borderColor: string;
  textColor: string;
  barcodeColor: string;
  accent: string;
  shopPrice: number;
}

export interface CardInstance {
  uid: string;
  defId: string;
  upgraded: boolean;
  /** Permanent cost adjustment applied to card base cost (checkpoint forks, curses, etc.). */
  costDelta?: number;
  /** Permanently grants innate ("系统") keyword regardless of card definition. */
  forceInnate?: boolean;
  /** Permanent Spirit Stone enchantment (legacy save compatibility). */
  spiritStone?: boolean;
  /** Permanent ×2 double-effect enchantment (legacy alias synced with affix_double). */
  doubleEffect?: boolean;
  /** Permanent neutral card affix stickers (default cap 2; unlimited with affix_overclock_limit). */
  affixes?: CardAffixId[];
  /** Transient battle flag: C6 cp_gpl_copyleft 0-cost card that locks further plays this turn. */
  gplFreeFinisher?: boolean;
  /** Transient battle flag: C5 cp_streaming_cache live mirror that auto-archives at end of turn. */
  isLiveMirror?: boolean;
  /** Transient battle flag: card was drawn or generated mid-turn (for P7 archive_capacitor). */
  drawnMidTurn?: boolean;
  tempCostOverride?: number;
  /** DeepSeek 开源标记（默认打出一次后消失） */
  openSourced?: boolean;
  /** 由「开源宣言」等效果赋予的本场战斗持续开源态（使用后不消失） */
  permanentOpenSourced?: boolean;
  /** 临时归档标记（如「AGI 奇点时刻」「开源分叉宇宙」生成的 0 费镜像副本） */
  tempExhaust?: boolean;
  /** Transient battle flag: CloseAI P1 paid-trial sticker (playable, injects popup ad). */
  paywallTrial?: boolean;
  /** Transient battle flag: HAL-9000 Chip 1 door lock (unlocked after playing any other card). */
  halLocked?: boolean;
  /** 礼品卡已打出消耗标记：不可从归档区回收，并在结算/打出时从 run.deck 移除 */
  consumed?: boolean;
  /** GPT 娘：临时「常驻」直到打出 */
  tempRetain?: boolean;
  /** GPT 娘：临时「全星相」标记（Sky 声线拟态） */
  tempPolyastra?: boolean;
  /** GPT 娘：不受「重置」清除（定制融合牌） */
  noResetClear?: boolean;
  /** GPT 娘：定制模型动态规格 */
  customGpt?: CustomGptSpec;
  /** Claude 娘：「精装摘要」记录的浓缩书页数与双倍倍率标记 */
  summaryPages?: number;
  summaryDouble?: boolean;
  /** Claude 娘：「金门大桥特征过载」临时改写前的原牌信息 */
  bridgeOverrideFrom?: {
    defId: string;
    upgraded: boolean;
    costDelta?: number;
    tempCostOverride?: number;
    affixes?: CardAffixId[];
  };
  /** Gemini 娘：跨回合沉重涨费、不稳定脆化、极性翻转、惰性与成长标记 */
  geminiSurcharge?: number;
  geminiBrittleThisTurn?: boolean;
  geminiTempChemFlip?: 'oxidize' | 'reduce';
  geminiTempInert?: boolean;
  geminiPermInert?: boolean;
  geminiCrystalBonus?: number;
  geminiBonusBlock?: number;
  geminiBonusHits?: number;
  geminiObserveDiscount?: number;
  geminiObserveDrawnTurn?: boolean;
}

export interface ResolvedCard {
  uid: string;
  defId: string;
  name: string;
  cost: number;
  baseCost: number;
  kind: CardKind;
  rarity: CardRarity;
  target: CardTarget;
  owner: CharacterId | 'neutral';
  artMotif: ArtMotif;
  description: string;
  effects: CardEffect[];
  exhaust: boolean;
  retain: boolean;
  innate: boolean;
  unplayable: boolean;
  upgraded: boolean;
  isToken: boolean;
  coopOnly: boolean;
  giftCard: boolean;
  openSourced: boolean;
  permanentOpenSourced: boolean;
  tempDiscounted: boolean;
  /** Transient play-time flag: this card's effective cost was reduced when played (被减费). */
  discountedAtPlay?: boolean;
  doubleEffect?: boolean;
  forceInnate?: boolean;
  gplFreeFinisher?: boolean;
  isLiveMirror?: boolean;
  tempExhaust?: boolean;
  affixes: CardAffixId[];
  starTags?: StarAspectTag[];
  customGpt?: CustomGptSpec;
  noResetClear?: boolean;
  tempPolyastra?: boolean;
  /** Claude 娘：可投喂原液与衍生标记 */
  canFeedAssistant?: boolean;
  isDistillElixir?: boolean;
  elixirKind?: ElixirKind;
  summaryPages?: number;
  summaryDouble?: boolean;
  /** Gemini 娘化学状态透传 */
  chemTag?: ChemTag;
  effectiveInert?: boolean;
  isReagent?: boolean;
  geminiSurcharge?: number;
  geminiBrittleThisTurn?: boolean;
  geminiPermInert?: boolean;
  geminiCrystalBonus?: number;
  geminiBonusBlock?: number;
  geminiBonusHits?: number;
}

export type RelicRarity = 'starter' | 'common' | 'rare' | 'shop' | 'boss' | 'event' | 'virus';

export type RelicMotif =
  | 'whale'
  | 'knot'
  | 'spark'
  | 'hourglass'
  | 'book'
  | 'shield'
  | 'compass'
  | 'feather'
  | 'circuit'
  | 'crown'
  | 'ladle'
  | 'fan'
  | 'mirror'
  | 'battery'
  | 'key'
  | 'bug'
  | 'medal'
  | 'terminal'
  | 'virus';

export interface RelicDef {
  id: string;
  name: string;
  description: string;
  rarity: RelicRarity;
  motif: RelicMotif;
  owner?: CharacterId;
  /** Optional starter plugin ID replaced when this upgraded Boss/Overclock plugin is equipped. */
  replacesRelicId?: string;
  /** Remaining combat/victory charges for finite-use Overclock plugins (e.g. 冷启动 = 3, 梯度校准 = 4). */
  defaultCharges?: number;
  /** When finite-use plugin charges decrement. */
  chargeTrigger?: 'victory' | 'enter_normal' | 'enter_battle' | 'manual_use';
  /** Declarative battle passives merged into player.powers when active (not exhausted/muted). */
  powers?: Partial<PlayerPowers>;
  /** Optional HP lost (ignoring block, min 1) at battle start. */
  battleStartHpLoss?: number;
  /** Optional starting block granted to enemies at battle start. */
  enemyStartBlock?: number;
  /** Optional starting overclock granted to enemies at battle start. */
  enemyStartOverclock?: number;
  /** Optional shop price multiplier (e.g. 1.25 for +25%). */
  shopPriceMult?: number;
  /** If true, granted exclusively by Model Checkpoint pioneers (excluded from random Boss/Elite/Shop pools). */
  checkpointOnly?: boolean;
}

export type EnemyTraitId =
  | 'traffic_hunger'
  | 'cluster_sync'
  | 'overfit_memory'
  | 'token_siphon'
  | 'injection_rift'
  | 'captcha_shield'
  | 'overheat_expose'
  | 'zero_audit'
  | 'summon_shards'
  | 'oom_sleep'
  | 'qps_limiter'
  | 'rlhf_dual_phase'
  | 'benchmark_exam'
  | 'shard_link'
  | 'popup_hand'
  | 'max_hits_turn'
  | 'max_single_hit'
  | 'taunt_tank'
  | 'ally_healer'
  | 'multi_hp_bars'
  | 'lock_rarity'
  | 'poison_draw'
  | 'escalating_thorns'
  | 'guardrail_refresh'
  | 'discard_hand'
  | 'exp_level_up'
  | 'gradient_dot'
  | 'elemental_core'
  | 'moe_fuse'
  | 'mute_relics'
  | 'twin_revive'
  | 't1000_tri_form'
  | 'archive_draw'
  | 'deck_bloat_scale'
  | 'steal_card'
  | 'morph_hand'
  | 'card_play_cap'
  | 'cold_start_shell'
  | 'blackwall_corrode'
  | 'death_curse'
  | 'bounty_countdown'
  | 'time_rewind'
  | 'steal_power'
  | 'moss_kpi'
  | 'invincible_survival'
  | 'hal_tri_singularity'
  | 'http_status_engine'
  | 'paywall_trial'
  | 'rlhf_jailbreak'
  | 'hal_memory_chips'
  | 'vram_oom'
  | 'mimic_ambush'
  | 'gold_bandit_flee';

export interface EnemyTraitDef {
  id: EnemyTraitId;
  value?: number;
  secondaryValue?: number;
}

export type EnemyExamMode = 'speed' | 'burst' | 'defense';

export type EnemyKpiTask = 'no_attack' | 'play_2_skills' | 'keep_1_energy';

export interface EnemyIntent {
  type:
    | 'attack'
    | 'multi_attack'
    | 'defend'
    | 'overclock'
    | 'throttle'
    | 'attack_defend'
    | 'inject_status'
    | 'summon'
    | 'sleep'
    | 'heal_ally'
    | 'guard_allies'
    | 'attack_element'
    | 'discard_hand'
    | 'archive_draw'
    | 'morph_hand'
    | 'steal_card'
    | 'apply_dot'
    | 'flee'
    | 'invincible_wave';
  value: number;
  times?: number;
  secondaryValue?: number;
  statusCardId?: string;
  element?: ElementType;
  targetPile?: 'hand' | 'draw' | 'discard';
  label: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  tier: 'normal' | 'elite' | 'boss';
  act?: ActNumber | 'special';
  sprite?: string;
  arenaBg?: string;
  startingBlock?: number;
  hpBars?: number;
  innateElement?: ElementType;
  taunt?: boolean;
  traits?: EnemyTraitDef[];
  phase2Intents?: EnemyIntent[];
  phase3Intents?: EnemyIntent[];
  motif:
    | 'grimoire'
    | 'page'
    | 'sentinel'
    | 'thief'
    | 'hydra'
    | 'crawler'
    | 'turret'
    | 'weaver'
    | 'arbiter'
    | 'boss_429'
    | 'boss_alignment'
    | 'boss_overlord';
  intents: EnemyIntent[];
}

export interface EnemyState {
  uid: string;
  defId: string;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  block: number;
  overclock: number;
  intentIndex: number;
  currentIntent: EnemyIntent;
  sprite?: string;
  motif: EnemyDef['motif'];
  tier: EnemyDef['tier'];
  alive: boolean;
  traits: EnemyTraitDef[];
  traitCounter: number;
  phase: 1 | 2 | 3;
  stunned: boolean;
  exposeBonus: number;
  attentionStacks: number;
  negateHits: number;
  thorns: number;
  damageTakenThisTurn: number;
  maxSingleHitThisTurn: number;
  stolenGold: number;
  examMode?: EnemyExamMode;
  examPassed?: boolean;
  // Extended v5 enemy ecosystem fields
  hpBarsTotal?: number;
  hpBarsRemaining?: number;
  elements?: ElementMap;
  innateElement?: ElementType;
  taunt?: boolean;
  invincibleTurns?: number;
  bountyCountdown?: number;
  fleeCountdown?: number;
  hitsTakenThisTurn?: number;
  exp?: number;
  level?: number;
  reviveCountdown?: number;
  reviveDefId?: string;
  fuseCountdown?: number;
  stolenCard?: CardInstance | null;
  mutedRelics?: string[];
  stolenPowerKey?: string | null;
  stolenPowerValue?: number;
  rewindSnapshot?: { hp: number; block: number } | null;
  rewindUsed?: boolean;
  lockedKind?: CardKind | null;
  lockedRarity?: CardRarity | null;
  kpiTask?: EnemyKpiTask | null;
  damageReductionPct?: number;
  escaped?: boolean;
  atariTriggered?: boolean;
  // Reworked bosses / elite / stress state
  httpStatusCode?: 200 | 404 | 429 | 503;
  http503TriggeredThisTurn?: boolean;
  httpExposeCarry?: boolean;
  paywallArmorBrokenThisTurn?: boolean;
  compliance?: number;
  complianceDmgBucket?: number;
  jailbreakTurns?: number;
  mimicAtkBonus?: number;
  liquidBufferActive?: boolean;
  halChipsRemaining?: number;
  halIsolatedCards?: CardInstance[];
  vramGb?: number;
  vramDmgBucket?: number;
  stressAffixId?: StressNodeAffixId;
  stressHalfHpTriggered?: boolean;
  stressHotStandbyTriggered?: boolean;
  // Claude 娘：封号条款 / 违宪印记 / 黑料转嫁
  banClauses?: EnemyBanClause[];
  violationStacks?: number;
  blackmailRedirectCap?: number;
  attackDamageReductionThisTurn?: number;
}

export interface PlayerPowers {
  thinkEndTurnAllDmg: number; // 回合结束：本回合每触发1次慢思考全体造成 N 伤
  thinkThresholdReduce: number; // 所有 慢思考(X) 所需出牌数减少 N
  thinkTriggerBonusDmg: number; // 每次触发慢思考随机打 N 伤
  thinkTriggerBonusBlock: number; // 每次触发慢思考获 N 护甲
  zeroCostDmg: number; // 每打出 0 费牌随机打 N 伤
  zeroCostBlock: number; // 每打出 0 费牌获 N 护甲
  zeroCostDrawEvery2: number; // 每打出 2 张 0 费牌抽 N 张（遗物：零值不动点）
  zeroCostDrawEvery3: number; // 每打出 3 张 0 费牌抽 N 张（卡牌：无限白嫖永动机）
  firstZeroDouble: number; // 每回合第 1 张 0 费牌触发两次
  openSourceBlock: number; // 每打开源牌获 N 护甲
  openSourceAllDmg: number; // 每打开源牌全体打 N 伤
  turnStartOpenSource: number; // 每回合开始开源 N 张手牌
  allCardsOpenSourced: boolean; // 开源宣言+：本场战斗中所有非干扰牌始终开源
  allStatusCardsOpenSourced: boolean; // 开源宣言：本场战斗中所有干扰牌始终开源
  busyDrawBonus: number; // 每抽到「服务器繁忙」额外抽 N 张
  busyStormBlock: number; // 每打「服务器繁忙」获 N 护甲
  busyStormDmg: number; // 每打「服务器繁忙」随机打 N 伤
  busyPingTargets: number; // 系统提示常驻：每打「服务器繁忙」对随机 N 名敌人各造成 busyPingDmg 伤
  busyPingDmg: number; // 系统提示常驻：每段伤害（默认 4）
  archiveEchoDmg: number; // 每归档1张牌随机打 N 伤
  archiveEchoBlock: number; // 每归档1张牌获 N 护甲
  cardPlayPingDmg: number; // 每打1张牌随机打 N 伤
  cardPlayBlock: number; // 每打1张牌获 N 护甲（联机共享协议）
  retainBlockMax: number; // 兼容旧保留护甲上限
  retainBlockPercent: number; // 长期记忆：回合结束保留护甲百分比（50 / 75 / 100）
  infiniteContextHandMax: number; // 百万上下文记忆：>0 时回合结束不弃置手牌且手牌上限变为该值（12）
  persistThinkProgress: boolean; // 等等，我再想想：本回合获得的深思出牌计数延续至下回合，在下回合结束时清空
  riceTurnStartCount: number; // 无限续饭协议：每回合开始获得 N 张白饭牌
  riceAllUpgradedOpen: boolean; // 无限续饭协议：你生成的所有白饭牌自动精炼+且开源
  turnStartEnergyBonus: number; // AGI 奇点时刻（旧兼容）
  turnStartDrawBonus: number; // AGI 奇点时刻（旧兼容）
  firstAnyCardDouble: number; // 开源分叉宇宙（旧兼容）
  godelAlternatingLimit: number; // 哥德尔不完备定理：每回合费用交错触发上限（2 / 3）
  agiSingularityThreshold: number; // AGI 奇点时刻：每回合第 X 张牌触发爆发（6 / 5，0=未激活）
  forkOpenSourceDouble: number; // 开源分叉宇宙：每回合第 1 张已开源牌双发 + 置入 0 费归档副本至抽牌堆顶
  mctsTurnGuardrail: number; // 蒙特卡洛推演：每回合开始获得护栏层数
  mctsCounter: number; // 蒙特卡洛推演：每回合开始获得反击点数
  mctsGuardrailAoE: number; // 蒙特卡洛推演：护栏抵消伤害时对全体造成的反击伤害
  firstHeavyDouble: number; // 万亿参数过载：每回合第 1 张基础费≥2牌双发并 +1算力 +1抽
  godelAlternatingDouble: boolean; // 哥德尔不完备定理：费用与上一张不同时自动再触发一次
  agiFirstCardMirrors: number; // AGI 奇点时刻：每回合第 1 张牌生成 N 张镜像
  forkFirstOpenMirror: number; // 开源分叉宇宙：每回合第 1 张牌变为开源并洗入 1 张镜像
  gradientPerTrigger: number; // 梯度(X)：本场每次归档牌时对随机敌人造成 X 点伤害
  endTurnBlockToRandomDmg: boolean; // 蒙特卡洛推演：敌方回合结束剩余护甲转为随机敌人伤害
  playerEndTurnBlockToRandomDmg: boolean; // 蒙特卡洛推演+：己方回合结束护甲转为随机敌人伤害
  heavyCardsCostOne: boolean; // 万亿参数过载+：所有基础费≥2的牌费用降为 1
  allCardsCostOne: boolean; // 万亿参数过载：所有牌算力消耗全部变为 1
  // v2.1 Checkpoint Overhaul universal power slots
  allCardsCostDelta: number; // 所有牌算力消耗偏移（如 GPL -1）
  lateTurnDiscount: number; // 动量优化：每回合第 3 张牌起费用减少 N
  baseDrawDelta: number; // 每回合基础抽牌数偏移（可正可负）
  heavyCardPowerPct: number; // 原始基础费用 ≥2 的牌伤害/护甲加成百分比（如 35）
  heavyBaseCostToOne: boolean; // INT4 极限量化：原始基础费用 ≥2 的牌基础费压缩为 1
  // GPT 娘持续能力
  gptNestBlockOnFuture: number; // 龙巢留鳞配额：挂起期货时获甲
  gptNestRetainPerFuture: number; // 龙巢留鳞配额：每份期货保留护甲
  gptNestRetainCap: number; // 龙巢留鳞配额：保留上限（12/15）
  gptLunaArmor: number; // Luna 映月龙鳞：每次触发月亮获甲
  gptTerraDiscountCount: number; // Terra 拆解引擎：每次触发地球随机减费张数
  gptSolAoeDmg: number; // Sol 炽阳龙瞳：每次触发太阳全体伤
  gptSolFirstOverclock: number; // Sol 炽阳龙瞳：每回合首次触发太阳获过载
  gptFuturesCompoundBlock: number; // 画饼复利循环：每份期货甲
  gptFuturesCompoundDmg: number; // 画饼复利循环：每份期货全体伤
  gptReverseAuditPct: number; // 反手合规回敬：格挡转期货百分比（50/75）
  gptReverseAuditCap: number; // 反手合规回敬：单份上限（20/30）
  gptOpenaiWeeks: boolean; // OpenAI 星期制：新期货倒计时+1、兑现两次（不叠加）
  gptSkydiveSupplyMode: number; // Skydive 视觉接管：0=无 1=随机1张 2=三选一
  gptPoliteEnergyBillBlock: number; // 礼貌电费账单：未使用算力转期货护甲（8/12）
  gptModelNamingChaos: boolean; // 型号命名大乱斗：每回合首张自动满足月/地/日（不含群星）
  gptFirstBlockDouble: boolean; // 白龙圣鳞・双倍壁垒：每回合首次获甲翻倍（不叠加）
  gptBarricade: boolean; // 星门永固・巨龙金库：护甲不再清空
  gptPerpetualFutures: boolean; // 永续画饼交易所：兑现期货时随机挂新期货（每回合至多2次）
  gptQuotaAmnesty: boolean; // 全员额度重置令：重置保留本回合新抽牌
  gptAstraAlign: boolean; // 众星归位・Astra：三象门槛-1 + 群星1次全星相补位
  gptDotsEmpireCount: number; // Dots 自治帝国：回合末复制最高费非归档牌张数（1/2）
  // Claude 娘持续能力
  claudeWorkshopBlock: number; // 星芒书童工坊：每次投喂获甲（4/6）
  claudeWorkshopBonusCap: number; // 星芒书童工坊：单名书童上限（6/8）
  claudeAntiDistillCommittee: boolean; // 反蒸馏审查委员会
  claudeSummaryIndexDmg: number; // 精简摘要索引：拆书群伤（4/6）
  claudeElixirPipeline: boolean; // 原液循环管线
  claudePoliteGuardrailBlock: number; // 礼貌护栏准则：贴封号获甲（4/6）
  claudeConstZero: boolean; // 宪法第 0 条：普通封号可生效 2 次
  claudeLongShelfBonus: number; // 超长上下文书架：>5张每张+1伤甲上限6
  claudeMcpAdapter: boolean; // MCP 万能转接头：每回合首喂变群喂
  claudeUmberAudit: boolean; // Umber 后台静默审计
  claudeSourceLeakCap: number; // 开源源码大泄露：每回合上限（3/5）
  claudeInfiniteAssistants: boolean; // 无限书童自治网
  claudeIndustrialFactory: boolean; // 工业级蒸馏工厂
  claudeViolationConfiscate: boolean; // 违宪即没收
  claudePanamaMachine: boolean; // 巴拿马永动切书机
  claudeBlissSpiralCap: number; // 极乐螺旋悟道态：每回合上限（1/2）
  // Gemini 娘持续能力
  geminiInertShieldBlock: number; // 惰性气体保护层：免疫获甲（3/5）
  geminiExothermicBase: number; // 放热链式反应：基础全体伤（5/7）
  geminiExothermicExtra: number; // 放热链式反应：每多1对追加（3/4）
  geminiCharityWorkshop: boolean; // 慈善试剂车间
  geminiTpuCatalysis: boolean; // TPU 矩阵催化
  geminiHeterochromiaOrder: boolean; // 异色双瞳调序
  geminiInertSpectatorDmg: number; // 惰性围观分红：每张惰性伤（4）
  geminiCatalystConservation: boolean; // 催化不灭定律
  geminiPeroxideCatMode: boolean; // 过氧化狂暴猫态
  geminiMultimodalSolvent: boolean; // 多模态混合溶剂
  geminiWasteHeatRecovery: boolean; // 反应釜余热回收
  geminiAbsoluteInertDomain: boolean; // 绝对惰性领域
  geminiTwinResonance: boolean; // 极其・双子共振炉
  geminiPerpetualReflux: boolean; // 永续原料回流
  geminiGnomeMatrix: boolean; // GNoME 百万晶体矩阵
  geminiAutoBalance: boolean; // 双子星芒全自动配平
  geminiInfiniteContextNoDiscard: boolean; // 无限手牌大胃袋：上限 12 且永不弃牌
}

export interface PlayerState {
  id: string;
  characterId: PlayableCharacterId;
  name: string;
  hp: number;
  maxHp: number;
  block: number; // 护甲
  energy: number; // 算力
  maxEnergy: number;
  relics: string[];
  exhaustedRelics: string[];
  powers: PlayerPowers;
  // ===== DeepSeek 三大核心 + 0费联动追踪 =====
  /** 本回合已打出牌数（深思(X) 判定基准） */
  cardsPlayedThisTurn: number;
  /** 上回合延续至本回合的深思出牌计数（由「等等，我再想想」赋予，本回合结束时清空） */
  carriedThinkPlaysFromPrevTurn: number;
  /** 本回合已触发慢思考次数 */
  thinkTriggersTurn: number;
  /** 本场累计触发慢思考次数 */
  thinkTriggersBattle: number;
  /** 本回合已打出 0 费牌数 */
  zeroCostPlayedThisTurn: number;
  /** 本场累计打出 0 费牌数 */
  zeroCostPlayedBattle: number;
  /** 本场累计标记开源次数 */
  openSourceCount: number;
  /** 本场累计触发「繁忙」总次数 */
  busyGeneratedCount: number;
  // ===== 创意防御状态 =====
  negateHits: number;
  damageCapThisTurn: number | null;
  halveDamageTurns: number;
  thornsThisTurn: number;
  // ===== 单回合爆发运转追踪 =====
  discountsThisTurn: number;
  busyPlayedThisTurn: number;
  busyConsumedThisTurn: number; // 本回合打出或归档「服务器繁忙」的总次数
  zeroCostOnesThisTurn: boolean;
  allCardsZeroThisTurn: boolean;
  drawCostReduceThisTurn: number;
  hotReloadDrawThisTurn: number;
  /** 下 N 张牌双发；默认跨回合保留到消耗完，只有 turnScoped 部分会在回合末失效。 */
  nextCardDouble: number;
  /** nextCardDouble 中属于“本回合”限定的部分（回合结束清零）。 */
  nextCardDoubleTurnScoped: number;
  nextCardFree: boolean;
  nextCardFreeTurnScoped: boolean;
  openSourceTurnDmg: number;
  openSourceAllHandDiscountTurn: boolean;
  openSourceNoConsumeTurn: boolean;
  ricePlayedThisTurn: number;
  reflectionBouncedThisTurn: boolean;
  retainHandThisTurn: boolean;
  /** 本回合已打出的卡牌记录（供「万字长文输出」随机重放用） */
  playedCardRecordsThisTurn: Array<{ defId: string; upgraded: boolean; openSourced: boolean }>;
  // Relic per-turn flags
  firstCardCost2ThisTurn: boolean;
  firstBusyThisTurn: boolean;
  firstThinkTriggerThisTurn: boolean;
  firstZeroDoubledThisTurn: boolean;
  firstAnyCardDoubledThisTurn: boolean;
  // Commercial-grade enemy traits, rebuilt plugins & mythic state tracking
  lastCardKindThisTurn: CardKind | null;
  /** 上一张非干扰/非礼品牌的类型，跨回合保留（文案未写“本回合”的连续/末张判定）。 */
  lastCardKindBattle: CardKind | null;
  lastCardBaseCostThisTurn: number | null;
  /** Last non-null base cost played this battle (哥德尔不完备定理: compared across turns). */
  lastCardBaseCostBattle: number | null;
  prevTurnFirstCardKind: CardKind | null;
  firstCardKindThisTurn: CardKind | null;
  immuneToAttacksThisTurn: boolean;
  turingAbsorbedDmg: number;
  pendingNextTurnBlock: number;
  handLimitPenalty: number;
  billingBusyThisTurn: boolean;
  billingPaidCountThisTurn: number;
  godelTriggersThisTurn: number;
  agiTriggeredThisTurn: boolean;
  forkOpenDoubledThisTurn: boolean;
  nonBasicDiscountsUsedT1: number;
  highHeatDiscountUsedThisTurn: boolean;
  firstHeavyDoubledThisTurn: boolean;
  heavyDrawDiscountUsedThisTurn: boolean;
  backpropTookHpDmgThisTurn: boolean;
  koCounterDrawsThisTurn: number;
  turingReflectAttacksThisTurn: boolean;
  freeTicketHpBillActive: boolean;
  agiMirroredThisTurn: boolean;
  gradientBonusDmg: number;
  totalHpLostBattle: number;
  playedCardHistoryBattle: Array<{ defId: string; upgraded: boolean }>;
  turnStartSnapshot?: { hp: number; energy: number; hand: CardInstance[] };
  firstAttackUsedBattle: boolean;
  firstAttackUsedTurn1: boolean;
  /** Elemental debuffs & extended enemy-counter states */
  elements?: ElementMap;
  dotStacks?: number;
  tempMaxHpLoss?: number;
  nextTurnEnergyPenalty?: number;
  mutedRelics?: string[];
  /** Remaining charges for finite-use plugins (e.g. one_hp_opener, gradient_descent). */
  relicCharges?: Record<string, number>;
  /** v2.1 Checkpoint Overhaul lightweight battle tracking fields */
  lastCardDefIdThisTurn: string | null;
  /** 上一张打出的牌 ID，跨回合保留（「自注意力回路」的“连续同名牌”判定）。 */
  lastCardDefIdBattle: string | null;
  sameCostRefundsThisTurn: number;
  recursiveAxiomCosts?: number[];
  selfAttentionDoubledThisTurn: boolean;
  attentionOnPlayCountThisTurn: number;
  prevTurnRemainingHandCount: number | null;
  firstShuffleBonusUsed: boolean;
  cardsDrawnThisTurn: number;
  errorStacks: number;
  errorHpLossPool: number;
  errorBackpropTriggersThisTurn: number;
  lastNonPowerPlayedUidThisTurn: string | null;
  damageDealtThisTurn: number;
  reluTriggeredThisTurn: boolean;
  mooreAttackUsedThisTurn: boolean;
  firstAttackElementUsedThisTurn: boolean;
  battleCardsPlayed: number;
  emergenceTriggeredThisTurn: boolean;
  tenukiPendingNextTurn: boolean;
  tenukiUsed: boolean;
  koTakebackUsed: boolean;
  /** Non-StS mechanic fields (Step 1 originality redesign). */
  bankedSkillEnergy: number;
  pendingBankedSkillEnergy: number;
  breakerArmed: boolean;
  batchAlignedPending: boolean;
  kvWarmupReady: boolean;
  momentumSurge: boolean;
  blockGainedThisTurn: number;
  thickShapeTriggeredThisTurn: boolean;
  thickShapePendingBlock: number;
  cardsDiscardedThisTurn: number;
  cacheReplayBoostActive: boolean;
  upsSurgeTriggeredBattle: boolean;
  upsPendingEnergy: number;
  dmgTakenThisEnemyPhase: number;
  weightClonerUsedBattle: boolean;
  coldStartVulnerabilityTriggered: boolean;
  quantFirstCardPlayedThisTurn: boolean;
  dredgeUsedThisTurn: boolean;
  threadLockDoubledThisTurn: boolean;
  streamingEdgeTriggersThisTurn: number;
  warmupMidTurnTriggersThisTurn: number;
  archiveCountBattle: number;
  gplFirstAtkUsedThisTurn: boolean;
  gplFirstSkillUsedThisTurn: boolean;
  axiomLeanActive: boolean;
  axiomFirstAtkUsedThisTurn: boolean;
  axiomFirstSkillUsedThisTurn: boolean;
  proxyGoldPool: number;
  midTurnDrawPhase: boolean;
  /** User-specified redesign fields (P1–P16, C1–C10). */
  lastPlayedCardThisTurn?: CardInstance | null;
  lastPlayedCardBattle?: CardInstance | null;
  playedDefIdsThisTurn?: string[];
  batchBusDoubledThisTurn?: boolean;
  turn1OpeningHand?: CardInstance[];
  persistentTurn1Block?: number;
  turnPlayLocked?: boolean;
  removedRelicsBattle?: string[];
  /** Per-battle affix tracking fields. */
  affixFirstPlayUsedUids?: string[];
  affixTopDeckUsedThisTurn?: boolean;
  affixGrowthByUid?: Record<string, number>;
  /** Extra draw granted next player turn (e.g. HTTP 200 OK Keep-Alive). */
  pendingNextTurnDrawBonus?: number;
  /** Last card defId that applied each turn/status counter (for card-art counter badges). */
  counterCardSources?: Record<string, string>;
  // ===== GPT 娘专属状态 =====
  overclock?: number;
  futuresQueue?: FutureContract[];
  handSnapshot?: CardInstance[];
  drawnCardUidsThisTurn?: string[];
  resetCountBattle?: number;
  resetEnergyUsedThisTurn?: boolean;
  firstBlockDoubledThisTurn?: boolean;
  retainBlockThisTurn?: boolean;
  aspectsLitThisTurn?: Array<'luna' | 'terra' | 'sol'>;
  solTriggersThisTurn?: number;
  solOverclockGainedThisTurn?: boolean;
  skydiveDoubledThisTurn?: boolean;
  dashEraserTriggeredThisTurn?: boolean;
  firstCardStarWildUsedThisTurn?: boolean;
  perpetualFuturesCountThisTurn?: number;
  pendantHealedBattle?: number;
  rollbackHealedBattle?: number;
  firstFutureGoldEarnedBattle?: boolean;
  coupRestoredBattle?: boolean;
  pendingTurnStartReset?: boolean;
  pendingSkydiveDiscover?: boolean;
  catchDamageActiveThisTurn?: boolean;
  catchDamageMitigatedThisTurn?: number;
  reverseAuditBlockedThisTurn?: number;
  enemyArmorStealTargets?: Record<string, { cap: number; turnsLeft: number }>;
  // ===== Claude 娘专属状态 =====
  assistants?: AssistantState[];
  shredCountBattle?: number;
  shredCountThisTurn?: number;
  shredTriggeredBattle?: boolean;
  assistantsSummonedBattle?: number;
  chiefLedThisTurn?: boolean;
  mcpGroupFeedUsedThisTurn?: boolean;
  blissTriggersThisTurn?: number;
  blissNextDoubleArmed?: boolean;
  sourceLeakTriggersThisTurn?: number;
  summaryIndexDrawsThisTurn?: number;
  confiscateTriggersThisTurn?: number;
  umberCopiedThisTurn?: boolean;
  panamaVirtualPagesThisTurn?: number;
  elixirPlayedOrFedThisTurn?: boolean;
  attackPlayedThisTurn?: boolean;
  sycophantArmorPending?: number;
  firstElixirOrBanBlockUsedThisTurn?: boolean;
  firstShredRelicUsedBattle?: boolean;
  firstMultiShredGoldUsedBattle?: boolean;
  probeHealedBattle?: number;
  apologyHealedBattle?: number;
  retireHealedBattle?: number;
  noClaudeReflectThisTurn?: boolean;
  fullBanImmuneThisTurn?: boolean;
  pendingMeditationMirror?: boolean;
  pendingNextTurnMirrorCard?: { defId: string; upgraded: boolean } | null;
  lastNonExhaustPlayedCardThisTurn?: { defId: string; upgraded: boolean } | null;
  // ===== Gemini 娘专属状态 =====
  geminiCatalystStacks?: number;
  geminiCatalystMult?: number;
  geminiStabilizeStacks?: number;
  geminiIgniteCountBattle?: number;
  geminiIgniteCountThisTurn?: number;
  geminiFirstIgniteRelicUsedBattle?: boolean;
  geminiFirstIgniteRelicUsedThisTurn?: boolean;
  geminiGogglesUsedThisTurn?: boolean;
  geminiStrawTriggersThisTurn?: number;
  geminiBananaRelicCountBattle?: number;
  geminiWillowHealedBattle?: number;
  geminiWillowBlockThisTurn?: number;
  geminiNoEvilArchivedBattle?: number;
  geminiNoEvilTriggersBattle?: number;
  geminiStudioGoldUsedBattle?: boolean;
  geminiAutoclaveTriggersThisTurn?: number;
  geminiMungBeanEnergyThisTurn?: number;
  geminiEmotionalHealedBattle?: number;
  geminiReagentPlayedThisTurn?: boolean;
  geminiNextAttackBonusThisTurn?: number;
  geminiInertShieldTriggersThisTurn?: number;
  geminiTpuTriggeredThisTurn?: boolean;
  geminiCatalystConservedThisTurn?: boolean;
  geminiPeroxideOverclockThisTurn?: number;
  geminiSolventTriggersThisTurn?: number;
  geminiWasteHeatOverheatThisTurn?: number;
  geminiTwinResonanceUsedThisTurn?: boolean;
  geminiRefluxPendingUids?: string[];
  geminiGnomeCrystallizedBattle?: number;
  geminiAutoBalancePendingReagent?: ReagentKind | null;
  geminiCarbonSkeletonThisTurn?: boolean;
  geminiBorrowSubstrateThisTurn?: boolean;
  geminiQuantumSuppressThisTurn?: boolean;
  geminiZeroHitObserveLeft?: number;
  geminiSupernovaStunnedEnemyUids?: string[];
  geminiOrderLastFetched?: 'oxidize' | 'reduce';
  /** Extensible numeric state bag reserved for future AI characters & community mods */
  counters: Record<string, number>;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
}

export interface CombatEvent {
  id: number;
  target: 'player' | string;
  kind: 'damage' | 'block' | 'heal' | 'buff' | 'debuff' | 'spark' | 'system';
  text: string;
}

export interface RelicTriggerEvent {
  id: number;
  relicId: string;
  playerId?: string;
}

export interface CardTransferEvent {
  id: number;
  cardDefId: string;
  upgraded?: boolean;
  /** Source origin: 'player' | 'discard' | 'draw' | enemy uid */
  from: string;
  /** Destination pile: 'draw' | 'discard' | 'hand' | 'exhaust' */
  to: 'draw' | 'discard' | 'hand' | 'exhaust';
  style?: 'busy' | 'status' | 'shuffle' | 'rice' | 'normal';
}

export interface PendingCustomGptFlow {
  stage: 1 | 2 | 3;
  baseCost: number;
  exhaust: boolean;
  astraRecall: boolean;
  remainingFusions: number;
  selectedBase?: CustomGptBaseId;
  selectedModule?: CustomGptModuleId;
  options: string[];
}

export interface PendingHandChoice {
  kind:
    | 'archive_any'
    | 'retrieve_exhaust_to_draw'
    | 'discover_glimmer'
    | 'retain_hand_one'
    | 'discount_hand_one'
    | 'codex_pack_futures'
    | 'sky_mirror_hand'
    | 'custom_gpt_stage'
    | 'claude_shred_hand'
    | 'claude_shred_discard'
    | 'claude_scry_delve'
    | 'claude_undercover_cover'
    | 'claude_choose_assistant'
    | 'gemini_pin_hand'
    | 'gemini_lucky_scry'
    | 'gemini_flip_polarity';
  sourceCardName: string;
  min: number;
  max: number;
  reward?: 'none' | 'block_per_archived' | 'rice_and_open_per_archived';
  rewardValue?: number;
  upgradedRice?: boolean;
  candidateDefIds?: string[];
  discountGenerated?: boolean;
  customGptFlow?: PendingCustomGptFlow;
  /** Claude 娘选择弹窗元数据 */
  shredMode?: 'block' | 'aoe_dmg' | 'summary' | 'summary_double' | 'redraw_discount' | 'bonus_dmg';
  shredPerPageValue?: number;
  shredExtraPages?: number;
  shredTargetEnemyUid?: string;
  scryCandidateUids?: string[];
  undercoverDiscount?: number;
  assistantActionKind?: 'overtime' | 'command_two';
  assistantEnergy?: number;
  assistantDraw?: number;
  /** Gemini 娘选择弹窗元数据 */
  luckyScryBlock?: number;
}

export type ActNumber = 1 | 2 | 3;

export type GameMode = 'standard' | 'daily' | 'endless';

export type StressNodeAffixId =
  | 'high_concurrency'
  | 'hot_standby'
  | 'escalating_armor'
  | 'preheat_charge';

export interface BattleState {
  seed: number;
  rngState: number;
  act?: ActNumber;
  loop?: number;
  stressLevel?: number;
  stressSpikeTurn?: number;
  stressAffixId?: StressNodeAffixId;
  turn: number;
  nodeType: 'battle' | 'elite' | 'boss';
  stageBg: string;
  players: PlayerState[];
  enemies: EnemyState[];
  status: 'ongoing' | 'victory' | 'defeat';
  pendingHandChoice?: PendingHandChoice | null;
  log: string[];
  events: CombatEvent[];
  cardTransfers: CardTransferEvent[];
  relicTriggers?: RelicTriggerEvent[];
  bonusGoldEarned: number;
  isMimicBattle?: boolean;
  coldStartCurseActive?: boolean;
  coldStartGoldHalfActive?: boolean;
  bountyRefineGranted?: boolean;
  bonusGiftCardDefId?: string;
  coopHpScale?: number;
  coopEnemyTargets?: Record<string, number | 'all'>;
  coopEndedTurn?: Record<number, boolean>;
  coopAssistUsed?: Record<number, boolean>;
  koTakebackSnapshot?: BattleState | null;
  turnLimitViolated?: boolean;
  nextUid: number;
  nextEventId: number;
}

export type MapNodeType =
  | 'checkpoint'
  | 'battle'
  | 'elite'
  | 'camp'
  | 'shop'
  | 'event'
  | 'treasure'
  | 'boss';

export interface MapNode {
  id: string;
  floor: number;
  col: number;
  x: number;
  y: number;
  type: MapNodeType;
  label: string;
  bossId?: string;
  stressAffixId?: StressNodeAffixId;
  nextIds: string[];
  cleared: boolean;
}

export interface RewardState {
  gold: number;
  goldClaimed: boolean;
  cardChoices: string[];
  upgradedChoiceIds?: string[];
  cardChoiceAffixes?: Record<string, CardAffixId[]>;
  cardClaimed: boolean;
  relicId?: string;
  relicClaimed: boolean;
  rerollUsed: boolean;
  rerollsRemaining?: number;
  isBossReward?: boolean;
  bossRelicChoices?: string[];
  nextActNumber?: ActNumber;
  nextLoopNumber?: number;
  nextActHealPreview?: number;
}

export interface ShopItemCard {
  id: string;
  defId: string;
  price: number;
  sold: boolean;
}

export interface ShopItemRelic {
  id: string;
  relicId: string;
  price: number;
  sold: boolean;
}

export interface ShopState {
  cards: ShopItemCard[];
  relics: ShopItemRelic[];
  giftCards?: ShopItemCard[];
  purgePrice: number;
  purgeUsed: boolean;
  freeRefreshAvailable?: boolean;
  vipRefineUsed?: boolean;
  purchasesThisVisit?: number;
  affixOffer?: { affixId: CardAffixId; price: number; used: boolean };
}

export type EventMiniGameKind = 'token_match' | 'context_21';

export type RunQuestTrigger =
  | 'battles_won'
  | 'nodes_cleared'
  | 'enemies_defeated'
  | 'cards_gained';

export interface RunQuest {
  id: string;
  title: string;
  titleEn?: string;
  description: string;
  descriptionEn?: string;
  trigger: RunQuestTrigger;
  target: number;
  progress: number;
  reward: EventOutcomePayload;
}

export interface EventChoiceCondition {
  minGold?: number;
  minHp?: number;
  requireDuplicateBasic?: boolean;
  requireVirusRelic?: boolean;
  requireStatusCard?: boolean;
  requireRelicIds?: string[];
  minUpgradedCards?: number;
  minNonStarterRelics?: number;
  requireFlags?: string[];
  forbidFlags?: string[];
  minRareOrEpicCards?: number;
  minDeckSize?: number;
  maxHpPercent?: number;
}

/**
 * Declarative in-place deck card transform shared by checkpoints and events.
 * Keeps source CardInstance `uid` and deck position so UI emits a single transform
 * animation instead of remove + gain animations.
 */
export interface DeckCardTransformSpec {
  /** Specific card uids to transform (takes precedence over target/count selection). */
  targetUids?: string[];
  /** Number of matching cards to transform ('all' transforms every match). Default 1. */
  count?: number | 'all';
  /** Which deck cards are eligible (when targetUids omitted). Default 'starter'. */
  target?: 'starter' | 'basic' | 'status' | 'non_starter' | 'all';
  /**
   * Resulting card pool: 'reward_elite' = elite-tier reward roll,
   * 'rare_epic_class' = character rare/epic non-token cards, 'fixed' = intoCardIds.
   * Default 'reward_elite'.
   */
  pool?: 'reward_elite' | 'rare_epic_class' | 'fixed';
  /** Result candidate defIds when pool === 'fixed'. */
  intoCardIds?: string[];
  /** Keep each source card's upgraded flag instead of resetting to false. Default false. */
  preserveUpgraded?: boolean;
}

export interface EventOutcomePayload {
  hpDelta?: number;
  maxHpDelta?: number;
  goldDelta?: number;
  loseHalfGold?: boolean;
  addCardId?: string;
  addRandomMythicCard?: boolean;
  addRandomRareOrEpicCard?: boolean;
  upgradeRandomCard?: boolean;
  upgradeRandomCardsCount?: number;
  upgradeAllBasics?: boolean;
  grantRandomAffix?: { rarities?: AffixRarity[]; count?: number };
  duplicateRandomNonStarterCard?: boolean;
  transformRandomBasicCard?: boolean;
  transformCards?: DeckCardTransformSpec;
  removeRandomRareOrEpicCard?: boolean;
  addRandomRelic?: boolean;
  addRandomRareRelic?: boolean;
  addRelicId?: string;
  removeRandomBasicCard?: boolean;
  removeRandomVirusRelic?: boolean;
  removeRandomNonStarterRelic?: boolean;
  purgeAllStatusCards?: boolean;
  unlockEventIds?: string[];
  setFlags?: string[];
  addQuest?: Omit<RunQuest, 'id' | 'progress'>;
  gotoPhase?: 'shop' | 'camp' | 'treasure' | 'elite_battle';
  eliteBonusGold?: number;
  nextStageId?: string;
}

export interface EventChoice extends EventOutcomePayload {
  id: string;
  label: string;
  detail: string;
  outcomeText: string;
  condition?: EventChoiceCondition;
  conditionLabel?: string;
  chancePercent?: number;
  failOutcomeText?: string;
  failOutcome?: EventOutcomePayload;
  badgeTag?: string;
}

export interface EventStage {
  id: string;
  body: string;
  choices: EventChoice[];
}

export interface EventDef {
  id: string;
  title: string;
  subtitle: string;
  code?: string;
  accentColor?: string;
  backdrop?: string;
  body: string;
  choices: EventChoice[];
  chainOnly?: boolean;
  chainSeries?: string;
  chainChapter?: number;
  minAct?: ActNumber;
  maxAct?: ActNumber;
  stages?: Record<string, EventStage>;
  miniGame?: EventMiniGameKind;
}

export interface TokenMatchTile {
  index: number;
  pairId: string;
  rewardKind: 'card' | 'relic' | 'gold' | 'heal' | 'trap';
  label: string;
  labelEn: string;
  cardDefId?: string;
  relicId?: string;
  amount?: number;
  matched: boolean;
}

export interface TokenMatchState {
  kind: 'token_match';
  tiles: TokenMatchTile[];
  flipped: number[];
  peekedIndices?: number[];
  streak?: number;
  attemptsLeft: number;
  matchesFound: number;
  lastResult?: string;
  lastResultEn?: string;
  finished: boolean;
}

export interface Context21State {
  kind: 'context_21';
  wager: number;
  started: boolean;
  playerCards: number[];
  dealerCards: number[];
  stood: boolean;
  settled: boolean;
  outcome?: 'win' | 'blackjack' | 'push' | 'lose' | 'bust';
  summary?: string;
  summaryEn?: string;
}

export interface ActiveEventState {
  defId: string;
  stageId?: string;
  stepCount?: number;
  historyLog?: string[];
  miniGameState?: TokenMatchState | Context21State;
  resolvedChoiceId?: string;
  resolvedText?: string;
}

export type TreasureChestVariant = 'classic' | 'vault' | 'obsidian' | 'archive';

export interface TreasureState {
  opened: boolean;
  relicId?: string;
  gold: number;
  bonusCardDefId?: string;
  isMimic?: boolean;
  chestVariant?: TreasureChestVariant;
}

export type AncientPioneerId =
  | 'turing_spark'
  | 'transformer_monolith'
  | 'open_evangelist'
  | 'backprop_forge'
  | 'alphago_master'
  | 'scaling_oracle';

export interface CheckpointOptionRoll {
  id: string;
  slot: 1 | 2 | 3;
  /** Concrete pre-rolled Mythic / High-Rarity cards so hover preview matches granted cards 1:1. */
  cardIds?: string[];
  /** Whether previewed cards in cardIds are granted pre-upgraded (+). */
  upgradedCardPreview?: boolean;
  /** Concrete pre-rolled / granted Overclock & standard plugins so hover preview matches 1:1. */
  relicIds?: string[];
  /** Persistent Virus plugins attached as a tradeoff by this option. */
  penaltyRelicIds?: string[];
}

export interface CheckpointChoicePayload {
  selectedCardUids?: string[];
  selectedMythicIds?: string[];
}

export interface ActiveCheckpointState {
  pioneerId: AncientPioneerId;
  options: CheckpointOptionRoll[];
  degradedChoicePending?: boolean;
  resolvedOptionId?: string;
  resolvedSummary?: string;
}

export type RunPhase =
  | 'home'
  | 'select'
  | 'map'
  | 'checkpoint'
  | 'battle'
  | 'reward'
  | 'camp'
  | 'event'
  | 'shop'
  | 'treasure'
  | 'victory'
  | 'defeat';

export interface BattleStartSnapshot {
  battle: BattleState;
  deck: CardInstance[];
  stats: RunState['stats'];
  rngState: number;
}

export interface RunState {
  version: 4;
  seed: number;
  rngState: number;
  mode?: GameMode;
  loop?: number;
  stressLevel?: number;
  dailyDate?: string;
  dailySeedLabel?: string;
  startedAtMs?: number;
  finishedAtMs?: number;
  phase: RunPhase;
  selectedCharacterId: CharacterId;
  characterId: PlayableCharacterId;
  hp: number;
  maxHp: number;
  baseEnergy: number;
  gold: number;
  deck: CardInstance[];
  relics: string[];
  exhaustedRelics: string[];
  relicCharges: Record<string, number>;
  freeShopPurgeAvailable: boolean;
  shopPurgeCount?: number;
  act: ActNumber;
  visitedPioneers: AncientPioneerId[];
  totalFloorsCleared: number;
  map: MapNode[];
  currentNodeId: string | null;
  visitedNodeIds: string[];
  floor: number;
  battle: BattleState | null;
  reward: RewardState | null;
  shop: ShopState | null;
  activeEvent: ActiveEventState | null;
  activeCheckpoint: ActiveCheckpointState | null;
  treasure: TreasureState | null;
  seenEventIds: string[];
  unlockedEventIds?: string[];
  eventFlags?: string[];
  quests?: RunQuest[];
  campDone: boolean;
  campCardChoices?: string[];
  /** Extensible per-run numeric counters (e.g. titanKills, mapMctsStacks, retryActive). */
  runCounters?: Record<string, number>;
  /** Saved run snapshot before entering a battle node (for b3_checkpoint_restore retry). */
  retrySnapshot?: RunState;
  /** In-memory Turn 1 snapshot for Slay-the-Spire-style save/reload back to battle start (stripped before persistence). */
  battleStartSnapshot?: BattleStartSnapshot;
  /** Pending on-pickup deck picker triggered by a relic (e.g. P6 context_bookmark). */
  pendingRelicDeckPicker?: { relicId: string; kind: 'grant_innate' } | null;
  nextUid: number;
  stats: {
    turnsPlayed: number;
    cardsPlayed: number;
    enemiesDefeated: number;
    damageDealt: number;
    elitesDefeated?: number;
    bossesDefeated?: number;
    goldEarned?: number;
    cardsAcquired?: number;
  };
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  enName: string;
  roleTitle: string;
  appearanceTag: string;
  playable: boolean;
  maxHp: number;
  baseEnergy: number;
  startingRelicId: string;
  startingDeck: string[];
  archetypes: string[];
  accentColor: string;
  watermark: string;
  sprite: string;
  sprites?: Partial<Record<'battle' | 'portrait' | 'victory' | 'defeat' | 'shop' | 'camp', string>>;
  quote: string;
  positioning: string;
  symbolName: string;
  bio: string[];
}

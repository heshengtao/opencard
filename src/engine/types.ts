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

export type PlayableCharacterId = 'deepseek';

export type CardKind = 'attack' | 'skill' | 'power' | 'status';

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'status';

export type CardTarget = 'enemy' | 'all_enemies' | 'self';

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
    | 'heal'
    // DeepSeek: 繁忙（将 0 费归档「服务器繁忙」放到抽牌堆顶）
    | 'busy_top' // 塞入 value 张「服务器繁忙」到抽牌堆顶
    // DeepSeek: 慢思考(X) 缩放与统计
    | 'damage_per_think_battle' // 造成 value + 本场触发慢思考次数 * (secondaryValue ?? 5) 伤害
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
    | 'damage_if_self_open' // 造成 value 伤害；若本牌自身已开源则改为造成 secondaryValue 伤害
    | 'damage_per_open_source' // 造成 value + 本场累计开源数 * (secondaryValue ?? 4) 伤害
    | 'damage_per_discount_turn' // 造成 value + 本回合减费次数 * (secondaryValue ?? 5) 伤害
    | 'energy_per_open_hand' // 手牌每有 1 张开源牌，获得 value 点算力
    | 'draw_if_open_in_hand' // 若手牌中存在已开源的牌，抽 value 张牌
    // DeepSeek: 繁忙联动 & 通用运转
    | 'draw_bonus_if_busy_drawn' // 抽 value 张牌；若其中抽到「服务器繁忙」则额外获得 secondaryValue 算力
    | 'draw_bonus_if_zero_in_hand' // 抽 value 张牌；若之后手牌中有 0 费牌则获得 secondaryValue 算力
    | 'damage_bonus_if_busy_played' // 造成 value 伤害；若本回合打过「服务器繁忙」则额外造成 secondaryValue 伤害并抽 times 张
    | 'prune_busy_hand' // 归档手牌中所有「服务器繁忙」，每张对全体造成 value 伤害并获 secondaryValue 护甲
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
    // Burst / Turn Modifiers (爆发引擎开关)
    | 'set_ones_zero_turn' // 本回合手牌中所有基础 1 费牌变为 0 费
    | 'gain_draw_discount_turn' // 本回合后续每抽到 1 张牌，其费用 -value
    | 'enable_hot_reload_turn' // 本回合已打 ≥3 张牌后，后续每打 1 张牌自动抽 value 张
    | 'gain_next_card_double' // 本回合接下来的 value 张牌触发两次（secondaryValue=1 时同时令下 1 张 0 费）
    | 'gain_open_source_turn_dmg' // 本回合每打出 1 张已开源的牌，对随机敌人造成 value 点伤害
    | 'retain_hand_this_turn' // 本回合结束时保留全部手牌
    // Powers (能力牌持续被动)
    | 'power_think_end_dmg' // 每回合结束，本回合每触发 1 次慢思考对全体造成 value 伤害（若没触发则至少造成 secondaryValue）
    | 'power_think_emergent' // 所有慢思考(X)需求 -value，且每次触发慢思考对随机敌人造成 secondaryValue 伤害并获得 extra 护甲
    | 'power_zero_dmg' // 每打出一张 0 费牌，对随机敌人造成 value 点伤害
    | 'power_zero_block' // 每打出一张 0 费牌，获得 value 点护甲
    | 'power_zero_draw' // 每打出 2 张 0 费牌，自动抽 value 张牌
    | 'power_open_block' // 每打出开源牌获得 value 护甲
    | 'power_open_all_dmg' // 每回合开始开源 secondaryValue 张手牌，且每打出开源牌对全体造成 value 伤害
    | 'power_busy_draw' // 每抽到「服务器繁忙」额外抽 value 张牌
    | 'power_busy_storm' // 每打出「服务器繁忙」获得 value 护甲并对随机敌人造成 secondaryValue 伤害
    | 'power_busy_ping' // 每打出「服务器繁忙」对随机 times 名敌人各造成 value 点伤害
    | 'power_archive_echo' // 每有牌被归档，对随机敌人造成 value 伤害并获得 secondaryValue 护甲
    | 'power_card_play_ping' // 每打出 1 张牌对随机敌人造成 value 伤害
    | 'power_retain_block' // 每回合结束最多保留 value 点护甲不清空
    // Card generation
    | 'generate_card';
  value: number;
  times?: number;
  secondaryValue?: number;
  extra?: number;
  cardId?: string;
  /**
   * 慢思考(X)：若设置，则仅当本回合在此前已打出至少 X 张牌（减去阈值减免）时才生效！
   */
  thinkReq?: number;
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
  unplayable?: boolean; // 不可执行
  isToken?: boolean; // 衍生/状态牌，不进入选牌奖励池
  starter?: boolean;
  upgrade?: {
    name?: string;
    cost?: number;
    description: string;
    effects: CardEffect[];
    exhaust?: boolean;
    retain?: boolean;
  };
}

export interface CardInstance {
  uid: string;
  defId: string;
  upgraded: boolean;
  tempCostOverride?: number;
  /** DeepSeek 开源标记（默认打出一次后消失） */
  openSourced?: boolean;
  /** 由「开源宣言」等效果赋予的本场战斗持续开源态（使用后不消失） */
  permanentOpenSourced?: boolean;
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
  unplayable: boolean;
  upgraded: boolean;
  isToken: boolean;
  openSourced: boolean;
  permanentOpenSourced: boolean;
  tempDiscounted: boolean;
}

export interface RelicDef {
  id: string;
  name: string;
  description: string;
  motif: 'whale' | 'knot' | 'spark' | 'hourglass' | 'book' | 'shield' | 'compass' | 'feather' | 'circuit' | 'crown';
  owner?: CharacterId;
}

export interface EnemyIntent {
  type:
    | 'attack'
    | 'multi_attack'
    | 'defend'
    | 'overclock'
    | 'throttle'
    | 'attack_defend'
    | 'inject_status';
  value: number;
  times?: number;
  secondaryValue?: number;
  statusCardId?: string;
  label: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  tier: 'normal' | 'elite' | 'boss';
  sprite?: string;
  arenaBg?: string;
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
}

export interface PlayerPowers {
  thinkEndTurnAllDmg: number; // 回合结束：本回合每触发1次慢思考全体造成 N 伤
  thinkThresholdReduce: number; // 所有 慢思考(X) 所需出牌数减少 N
  thinkTriggerBonusDmg: number; // 每次触发慢思考随机打 N 伤
  thinkTriggerBonusBlock: number; // 每次触发慢思考获 N 护甲
  zeroCostDmg: number; // 每打出 0 费牌随机打 N 伤
  zeroCostBlock: number; // 每打出 0 费牌获 N 护甲
  zeroCostDrawEvery2: number; // 每打出 2 张 0 费牌抽 N 张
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
  retainBlockMax: number; // 每回合结束最多保留 N 点护甲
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
  powers: PlayerPowers;
  // ===== DeepSeek 三大核心 + 0费联动追踪 =====
  /** 本回合已打出牌数（慢思考(X) 判定基准） */
  cardsPlayedThisTurn: number;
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
  zeroCostOnesThisTurn: boolean;
  drawCostReduceThisTurn: number;
  hotReloadDrawThisTurn: number;
  nextCardDouble: number;
  nextCardFree: boolean;
  openSourceTurnDmg: number;
  retainHandThisTurn: boolean;
  /** 本回合已打出的卡牌记录（供「万字长文输出」随机重放用） */
  playedCardRecordsThisTurn: Array<{ defId: string; upgraded: boolean; openSourced: boolean }>;
  // Relic per-turn flags
  firstCardCost2ThisTurn: boolean;
  firstBusyThisTurn: boolean;
  firstThinkTriggerThisTurn: boolean;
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

export interface BattleState {
  seed: number;
  rngState: number;
  turn: number;
  nodeType: 'battle' | 'elite' | 'boss';
  stageBg: string;
  players: PlayerState[];
  enemies: EnemyState[];
  status: 'ongoing' | 'victory' | 'defeat';
  log: string[];
  events: CombatEvent[];
  bonusGoldEarned: number;
  nextUid: number;
  nextEventId: number;
}

export type MapNodeType = 'battle' | 'elite' | 'camp' | 'shop' | 'event' | 'treasure' | 'boss';

export interface MapNode {
  id: string;
  floor: number;
  col: number;
  x: number;
  y: number;
  type: MapNodeType;
  label: string;
  bossId?: string;
  nextIds: string[];
  cleared: boolean;
}

export interface RewardState {
  gold: number;
  goldClaimed: boolean;
  cardChoices: string[];
  cardClaimed: boolean;
  relicId?: string;
  relicClaimed: boolean;
  rerollUsed: boolean;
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
  purgePrice: number;
  purgeUsed: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  detail: string;
  outcomeText: string;
  hpDelta?: number;
  maxHpDelta?: number;
  goldDelta?: number;
  addCardId?: string;
  upgradeRandomCard?: boolean;
  addRandomRelic?: boolean;
  removeRandomBasicCard?: boolean;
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
}

export interface ActiveEventState {
  defId: string;
  resolvedChoiceId?: string;
  resolvedText?: string;
}

export interface TreasureState {
  opened: boolean;
  relicId?: string;
  gold: number;
  bonusCardDefId?: string;
}

export type RunPhase =
  | 'home'
  | 'select'
  | 'map'
  | 'battle'
  | 'reward'
  | 'camp'
  | 'event'
  | 'shop'
  | 'treasure'
  | 'victory'
  | 'defeat';

export interface RunState {
  version: 4;
  seed: number;
  rngState: number;
  phase: RunPhase;
  selectedCharacterId: CharacterId;
  characterId: PlayableCharacterId;
  hp: number;
  maxHp: number;
  baseEnergy: number;
  gold: number;
  deck: CardInstance[];
  relics: string[];
  map: MapNode[];
  currentNodeId: string | null;
  visitedNodeIds: string[];
  floor: number;
  battle: BattleState | null;
  reward: RewardState | null;
  shop: ShopState | null;
  activeEvent: ActiveEventState | null;
  treasure: TreasureState | null;
  seenEventIds: string[];
  campDone: boolean;
  nextUid: number;
  stats: {
    turnsPlayed: number;
    cardsPlayed: number;
    enemiesDefeated: number;
    damageDealt: number;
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
  quote: string;
  positioning: string;
  symbolName: string;
  bio: string[];
}

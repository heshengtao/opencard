import type { RelicDef } from '../types';

export const RELICS: Record<string, RelicDef> = {
  // DeepSeek 专属初始插件
  deep_weights: {
    id: 'deep_weights',
    name: '开源权重',
    description: '每场战斗第 1 回合开始时，额外 +1 算力，并开源手牌中的 1 张牌。',
    motif: 'whale',
    owner: 'deepseek',
  },
  // DeepSeek 专属进阶插件
  retry_router: {
    id: 'retry_router',
    name: '弹性重试网关',
    description: '每回合首次打出「服务器繁忙」时，自动抽 1 张牌并获得 4 点护甲。',
    motif: 'hourglass',
    owner: 'deepseek',
  },
  think_crystal: {
    id: 'think_crystal',
    name: 'R1 推演晶核',
    description: '每回合首次触发「深思」效果时，获得 1 点算力并抽 1 张牌。',
    motif: 'spark',
    owner: 'deepseek',
  },
  mit_scroll: {
    id: 'mit_scroll',
    name: 'MIT 开源卷轴',
    description: '每回合首次触发「开源」减费时，对所有敌人造成 5 点伤害。',
    motif: 'book',
    owner: 'deepseek',
  },
  zero_capacitor: {
    id: 'zero_capacitor',
    name: '零费电容',
    description: '每回合当你累计打出第 3 张 0 费牌时，获得 8 点护甲并对所有敌人造成 6 点伤害。',
    motif: 'circuit',
    owner: 'deepseek',
  },
  // 通用底层工程插件
  kv_cache: {
    id: 'kv_cache',
    name: 'KV 缓存器',
    description: '每场战斗开始时，立即构筑 7 点护甲。',
    motif: 'shield',
  },
  sandbox_fuse: {
    id: 'sandbox_fuse',
    name: '零信任保险丝',
    description: '每场战斗开始时获得 1 层护栏（抵消首次受到的敌人伤害）。',
    motif: 'compass',
  },
  tokenizer_quill: {
    id: 'tokenizer_quill',
    name: '分词羽笔',
    description: '每回合首次打出费用 ≥ 2 的提示词牌时，额外抽 1 张牌。',
    motif: 'feather',
  },
  quant_core: {
    id: 'quant_core',
    name: '4-Bit 量化核心',
    description: '每回合自动恢复的最大算力 +1（基础变为 4/4）。',
    motif: 'circuit',
  },
  batch_bus: {
    id: 'batch_bus',
    name: '批处理总线',
    description: '每场战斗第 1 回合开始时，额外抽 2 张牌。',
    motif: 'book',
  },
  arch_seal: {
    id: 'arch_seal',
    name: '架构师火漆',
    description: '拾取时立即恢复 12 点生命，且最大生命 +8。',
    motif: 'crown',
  },
};

export const LOOT_RELIC_IDS = [
  'retry_router',
  'think_crystal',
  'mit_scroll',
  'zero_capacitor',
  'kv_cache',
  'sandbox_fuse',
  'tokenizer_quill',
  'quant_core',
  'batch_bus',
  'arch_seal',
];

export function getRelicDef(id: string): RelicDef {
  return RELICS[id] ?? RELICS.kv_cache;
}

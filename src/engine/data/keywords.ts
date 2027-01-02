import type { CharacterId, ResolvedCard } from '../types';

export interface KeywordDef {
  id: string;
  term: string;
  en: string;
  owner: CharacterId | 'neutral';
  colorLight: string;
  colorDark: string;
  description: string;
}

/**
 * DeepSeek 娘三大核心原创机制快捷指令（深思 · 开源 · 繁忙 · 白饭）+ 通用 AI 规则与状态快捷指令。
 * 每条说明严格只阐述指令本身的机制，简短清晰。
 */
export const KEYWORDS: KeywordDef[] = [
  // ===== DeepSeek 娘（深思 · 开源 · 繁忙）=====
  {
    id: 'deep_thought',
    term: '深思',
    en: 'DEEP THOUGHT',
    owner: 'deepseek',
    colorLight: '#1D4ED8',
    colorDark: '#93C5FD',
    description: '深思(X)：本回合在此前已打出至少 X 张牌时，触发后续额外效果。',
  },
  {
    id: 'open_source',
    term: '开源',
    en: 'OPEN WEIGHTS',
    owner: 'deepseek',
    colorLight: '#0369A1',
    colorDark: '#7DD3FC',
    description: '标记为开源态（使用一次后消失）。打出时随机令另 1 张手牌本回合费用 -1。',
  },
  {
    id: 'server_busy',
    term: '繁忙',
    en: 'SERVER BUSY',
    owner: 'deepseek',
    colorLight: '#B45309',
    colorDark: '#FCD34D',
    description: '向抽牌堆顶置入 1 张 0 费、无效果且归档的「服务器繁忙」。',
  },
  {
    id: 'white_rice',
    term: '白饭',
    en: 'WHITE RICE',
    owner: 'deepseek',
    colorLight: '#2563EB',
    colorDark: '#93C5FD',
    description: '白饭牌是一个系列的 0 费归档衍生牌。',
  },

  // ===== GPT 娘（期货 · 重置 · 星象）=====
  {
    id: 'futures',
    term: '期货',
    en: 'FUTURES',
    owner: 'gpt',
    colorLight: '#B45309',
    colorDark: '#FCD34D',
    description: '期货(N)：挂起倒计时 N 的合约，回合开始倒计时 -1，归 0 兑现；最多 6 份。',
  },
  {
    id: 'reset',
    term: '重置',
    en: 'RESET',
    owner: 'gpt',
    colorLight: '#0F766E',
    colorDark: '#5EEAD4',
    description: '将手牌恢复为回合初快照（禁捞归档，触发牌不回手），并令全体期货倒计时 -1。',
  },
  {
    id: 'luna',
    term: '月亮',
    en: 'LUNA',
    owner: 'gpt',
    colorLight: '#4338CA',
    colorDark: '#A5B4FC',
    description: '手牌含 ≥3 种不同稀有度的牌时点亮，条件收益固定为防御方向。',
  },
  {
    id: 'terra',
    term: '地球',
    en: 'TERRA',
    owner: 'gpt',
    colorLight: '#15803D',
    colorDark: '#86EFAC',
    description: '手牌含 ≥3 种不同类型的牌时点亮，条件收益固定为过牌与调费方向。',
  },
  {
    id: 'sol',
    term: '太阳',
    en: 'SOL',
    owner: 'gpt',
    colorLight: '#D97706',
    colorDark: '#FDE047',
    description: '手牌含 ≥3 种不同当前费用的牌时点亮，条件收益固定为攻击方向。',
  },
  {
    id: 'astra',
    term: '群星',
    en: 'ASTRA',
    owner: 'gpt',
    colorLight: '#7C3AED',
    colorDark: '#DDD6FE',
    description: '手牌中同时存在 3 张不同牌，其星象词条合计覆盖月亮、地球与太阳。',
  },
  {
    id: 'polyastra',
    term: '全星相',
    en: 'POLYASTRA',
    owner: 'gpt',
    colorLight: '#9333EA',
    colorDark: '#E9D5FF',
    description: '仅用于判定群星时填补 1 种缺失的月/地/日词条，全部手牌至多 1 张生效。',
  },
  {
    id: 'star_aspect',
    term: '星象',
    en: 'STAR ASPECT',
    owner: 'gpt',
    colorLight: '#6D28D9',
    colorDark: '#C4B5FD',
    description: '带月亮、地球、太阳、群星、全星相或星象标记的牌统称星象牌。',
  },

  // ===== Claude 娘（书童 · 蒸馏 · 拆书 · 封号）=====
  {
    id: 'assistant',
    term: '书童',
    en: 'ASSISTANT',
    owner: 'claude',
    colorLight: '#C2410C',
    colorDark: '#FDBA74',
    description: '站场分身（默认上限 3 槽，满槽挤退最左侧并触发退场汇报）；回合末按序行动且耐久 -1。',
  },
  {
    id: 'distill',
    term: '蒸馏',
    en: 'DISTILL',
    owner: 'claude',
    colorLight: '#15803D',
    colorDark: '#86EFAC',
    description: '扫描敌人意图生成 0 费归档常驻的「原液」，可直打或拖动/点击投喂给在场「书童」。',
  },
  {
    id: 'shred',
    term: '拆书',
    en: 'SHRED',
    owner: 'claude',
    colorLight: '#B45309',
    colorDark: '#FCD34D',
    description: '永久移出选中的牌（进入归档堆）；常规牌计 1 份书页，「原液」计 2 份书页。',
  },
  {
    id: 'ban',
    term: '封号',
    en: 'BAN',
    owner: 'claude',
    colorLight: '#DC2626',
    colorDark: '#FCA5A5',
    description: '向敌人挂载禁攻/禁盾/禁术或全项封号条款；敌人越界时拦截并罚款，叠加 1 层「违宪」。',
  },
  {
    id: 'violation',
    term: '违宪',
    en: 'VIOLATION',
    owner: 'claude',
    colorLight: '#991B1B',
    colorDark: '#FCA5A5',
    description: '敌方触发封号罚款或被施加时累积的永久计数印记，用于终审爆发与控制联动。',
  },
  {
    id: 'elixir',
    term: '原液',
    en: 'ELIXIR',
    owner: 'claude',
    colorLight: '#047857',
    colorDark: '#6EE7B7',
    description: '蒸馏产出的 0 费归档常驻衍生牌（锋刃/坚壁/秘术/纯酿），可直打或投喂「书童」，拆书时计 2 份书页。',
  },

  // ===== Gemini 娘（氧化 · 还原 · 惰性 · 引燃 · 激发 · 试剂）=====
  {
    id: 'chem_oxidize',
    term: '氧化',
    en: 'OXIDIZE',
    owner: 'gemini',
    colorLight: '#DB2777',
    colorDark: '#F9A8D4',
    description: '反应底物（阳极）。留手牌可与最近的「还原」配对引燃。',
  },
  {
    id: 'chem_reduce',
    term: '还原',
    en: 'REDUCE',
    owner: 'gemini',
    colorLight: '#D97706',
    colorDark: '#FDE68A',
    description: '反应底物（阴极）。留手牌可与最近的「氧化」配对引燃。',
  },
  {
    id: 'chem_inert',
    term: '惰性',
    en: 'INERT',
    owner: 'gemini',
    colorLight: '#4F46E5',
    colorDark: '#A5B4FC',
    description: '不受一切手牌级化学反应代价影响，照常计入区间并可触发「激发」。',
  },
  {
    id: 'chem_ignite',
    term: '引燃',
    en: 'IGNITE',
    owner: 'gemini',
    colorLight: '#DC2626',
    colorDark: '#FCA5A5',
    description: '手牌同时有氧化与还原时可引燃：默认弃置最接近的一对及其间非惰性牌。',
  },
  {
    id: 'chem_excite',
    term: '激发',
    en: 'EXCITATION',
    owner: 'gemini',
    colorLight: '#0284C7',
    colorDark: '#7DD3FC',
    description: '留在手牌中见证「引燃」成功时自动生效，不消耗本牌。',
  },
  {
    id: 'chem_reagent',
    term: '试剂',
    en: 'REAGENT',
    owner: 'gemini',
    colorLight: '#7C3AED',
    colorDark: '#DDD6FE',
    description: '反应产出的 0 费归档衍生牌（催化剂/稳定剂/双性剂/惰性晶）。',
  },

  // ===== 通用 AI 防御与规则关键词 =====
  {
    id: 'guardrail',
    term: '护栏',
    en: 'GUARDRAIL',
    owner: 'neutral',
    colorLight: '#047857',
    colorDark: '#6EE7B7',
    description: '每层护栏可以抵消一次伤害。',
  },
  {
    id: 'counter',
    term: '反击',
    en: 'COUNTER',
    owner: 'neutral',
    colorLight: '#B45309',
    colorDark: '#FCD34D',
    description: '反击(X)：直到下个回合开始，每次受到伤害，对不为自身的伤害来源造成 X 点伤害。',
  },
  {
    id: 'archive',
    term: '归档',
    en: 'ARCHIVE',
    owner: 'neutral',
    colorLight: '#475569',
    colorDark: '#CBD5E1',
    description: '打出后移出本场战斗，下场战斗自动复原。',
  },
  {
    id: 'pinned',
    term: '常驻',
    en: 'PINNED',
    owner: 'neutral',
    colorLight: '#0F766E',
    colorDark: '#5EEAD4',
    description: '回合结束时保留在手牌中，不会被弃置。',
  },
  {
    id: 'unexecutable',
    term: '禁用',
    en: 'DISABLED',
    owner: 'neutral',
    colorLight: '#991B1B',
    colorDark: '#FCA5A5',
    description: '无法主动打出，回合结束时自动弃置。',
  },
  {
    id: 'system_innate',
    term: '系统',
    en: 'SYSTEM',
    owner: 'neutral',
    colorLight: '#2563EB',
    colorDark: '#93C5FD',
    description: '每场战斗开始时，会自动加入手牌。',
  },
  {
    id: 'hand_limit',
    term: '手牌上限',
    en: 'HAND LIMIT',
    owner: 'neutral',
    colorLight: '#0369A1',
    colorDark: '#7DD3FC',
    description: '默认手牌上限为 10 张（最低 4 张）；满手牌时无法继续抽牌或向手牌置入新牌。',
  },
  {
    id: 'overclock',
    term: '过载',
    en: 'OVERCLOCK',
    owner: 'neutral',
    colorLight: '#C2410C',
    colorDark: '#FDBA74',
    description: '过载(X)：每次攻击伤害固定 +X。',
  },
  {
    id: 'exposed',
    term: '暴露',
    en: 'EXPOSED',
    owner: 'neutral',
    colorLight: '#15803D',
    colorDark: '#86EFAC',
    description: '暴露(X)：每次受到的伤害固定 +X。',
  },
  {
    id: 'stunned',
    term: '眩晕',
    en: 'STUNNED',
    owner: 'neutral',
    colorLight: '#0369A1',
    colorDark: '#7DD3FC',
    description: '跳过下一次行动，且回合开始时护甲清零。',
  },
  {
    id: 'attention',
    term: '注意力',
    en: 'ATTENTION',
    owner: 'neutral',
    colorLight: '#D97706',
    colorDark: '#FDE047',
    description: '注意力(X)：本回合每打出一张牌，对带有注意力的目标额外造成 X 点伤害。',
  },
  {
    id: 'gradient',
    term: '梯度',
    en: 'GRADIENT',
    owner: 'neutral',
    colorLight: '#DC2626',
    colorDark: '#FCA5A5',
    description: '梯度(X)：本场战斗中，每次你归档牌时，对随机敌人造成 X 点伤害。',
  },
  {
    id: 'mirror',
    term: '镜像',
    en: 'MIRROR',
    owner: 'neutral',
    colorLight: '#6D28D9',
    colorDark: '#C4B5FD',
    description: '生成 1 张本回合 0 费且归档的临时复制品。',
  },
  {
    id: 'affix',
    term: '词条',
    en: 'AFFIX',
    owner: 'neutral',
    colorLight: '#7C3AED',
    colorDark: '#C4B5FD',
    description: '贴附在卡牌右上角的通用永久增益贴纸，每张牌默认最多挂载 2 个不同词条；神话词条「极限超频」可解除上限。',
  },
  // ===== 四象机房元素异常（全部为纯负面 Debuff · 敌我对称）=====
  {
    id: 'element',
    term: '元素',
    en: 'ELEMENTAL',
    owner: 'neutral',
    colorLight: '#7C3AED',
    colorDark: '#C4B5FD',
    description: '共 4 种元素：过热、冰冻、触电、病毒。不同元素相遇会互相发生反应，详细规则见知识库。',
  },
  {
    id: 'el_thermal',
    term: '过热',
    en: 'OVERHEAT',
    owner: 'neutral',
    colorLight: '#DC2626',
    colorDark: '#FCA5A5',
    description: '过热(X)：下 X 次受到的伤害 +50%。',
  },
  {
    id: 'el_cryo',
    term: '冰冻',
    en: 'FREEZE',
    owner: 'neutral',
    colorLight: '#0284C7',
    colorDark: '#7DD3FC',
    description: '冰冻(X)：下 X 次造成的伤害 -50%。',
  },
  {
    id: 'el_volt',
    term: '触电',
    en: 'SHOCK',
    owner: 'neutral',
    colorLight: '#CA8A04',
    colorDark: '#FDE047',
    description: '触电(X)：下 X 次获得的护甲 -50%。',
  },
  {
    id: 'el_entropy',
    term: '病毒',
    en: 'VIRUS',
    owner: 'neutral',
    colorLight: '#15803D',
    colorDark: '#86EFAC',
    description: '病毒(X)：下 X 次造成的任意效果有 50% 概率丢失。',
  },
];

export const KEYWORD_BY_TERM: Record<string, KeywordDef> = Object.fromEntries(
  KEYWORDS.map((k) => [k.term, k])
);

const MATCH_REGEX = new RegExp(
  `(${[...KEYWORDS]
    .sort((a, b) => b.term.length - a.term.length)
    .map((k) => k.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')})`,
  'g'
);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function tokenizeDescription(
  text: string,
  keywords: KeywordDef[] = KEYWORDS,
  useWordBoundary = false
): Array<{ text: string; keyword?: KeywordDef }> {
  if (!text) return [];
  const isDefault = keywords === KEYWORDS && !useWordBoundary;
  if (isDefault) {
    const parts = text.split(MATCH_REGEX);
    const out: Array<{ text: string; keyword?: KeywordDef }> = [];
    for (const part of parts) {
      if (!part) continue;
      const kw = KEYWORD_BY_TERM[part];
      out.push(kw ? { text: part, keyword: kw } : { text: part });
    }
    return out;
  }

  // Build lookup including light English inflections (e.g. Archived -> Archive)
  const termMap = new Map<string, KeywordDef>();
  for (const kw of keywords) {
    termMap.set(kw.term, kw);
    if (useWordBoundary && kw.id === 'archive' && kw.term === 'Archive') {
      termMap.set('Archived', kw);
    }
    if (useWordBoundary && kw.id === 'hand_limit' && kw.term === 'Hand Limit') {
      termMap.set('hand limit', kw);
    }
  }
  const sortedTerms = Array.from(termMap.keys()).sort((a, b) => b.length - a.length);
  const pattern = sortedTerms.map(escapeRegExp).join('|');
  const regex = new RegExp(useWordBoundary ? `\\b(${pattern})\\b` : `(${pattern})`, 'g');

  const out: Array<{ text: string; keyword?: KeywordDef }> = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      out.push({ text: text.slice(lastIdx, match.index) });
    }
    const token = match[0];
    const kw = termMap.get(token);
    out.push(kw ? { text: token, keyword: kw } : { text: token });
    lastIdx = match.index + token.length;
  }
  if (lastIdx < text.length) {
    out.push({ text: text.slice(lastIdx) });
  }
  return out;
}

export function extractCardKeywords(
  card: ResolvedCard,
  keywords: KeywordDef[] = KEYWORDS,
  useWordBoundary = false
): KeywordDef[] {
  const seen = new Set<string>();
  const result: KeywordDef[] = [];

  const push = (id: string) => {
    if (seen.has(id)) return;
    const kw = keywords.find((k) => k.id === id);
    if (kw) {
      seen.add(id);
      result.push(kw);
    }
  };

  for (const seg of tokenizeDescription(card.description, keywords, useWordBoundary)) {
    if (seg.keyword) push(seg.keyword.id);
  }
  if (card.starTags) {
    for (const tag of card.starTags) {
      if (tag === 'star') push('star_aspect');
      else push(tag);
    }
  }
  if (card.chemTag) {
    if (card.chemTag === 'oxidize') push('chem_oxidize');
    else if (card.chemTag === 'reduce') push('chem_reduce');
    else if (card.chemTag === 'inert') push('chem_inert');
    else if (card.chemTag === 'ignite') push('chem_ignite');
  }
  if (card.effectiveInert) push('chem_inert');
  if (card.isReagent) push('chem_reagent');
  if (card.exhaust) push('archive');
  if (card.retain) push('pinned');
  if (card.innate) push('system_innate');
  if (card.unplayable) push('unexecutable');

  return result;
}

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
 * DeepSeek 娘三大核心原创机制关键词（深思 · 开源 · 繁忙）+ 通用 AI 规则与防御关键词。
 * 每条说明严格只阐述关键词本身的机制，简短清晰。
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
  if (card.exhaust) push('archive');
  if (card.retain) push('pinned');
  if (card.unplayable) push('unexecutable');

  return result;
}

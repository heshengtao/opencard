import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { CARDS, getCardDef } from '../engine/data/cards';
import { getCharacterDef } from '../engine/data/characters';
import { ENEMIES } from '../engine/data/enemies';
import { getEventDef } from '../engine/data/events';
import { KEYWORDS } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { getRelicDef } from '../engine/data/relics';
import { getStorageAdapter } from '../engine/storage';
import type {
  CardDef,
  CharacterDef,
  CharacterId,
  EnemyDef,
  EventDef,
  MapNodeType,
  RelicDef,
  ResolvedCard,
} from '../engine/types';
import { CONTENT_EN } from './contentEn';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './types';
import type { ContentTranslationPack, Locale, LocaleMeta } from './types';
import { UI_PACKS } from './ui';
import type { UIMessages } from './ui';

export { DEFAULT_LOCALE, SUPPORTED_LOCALES };
export type { Locale, LocaleMeta, UIMessages };

export const LOCALE_STORAGE_KEY = 'opencard_locale_v1';

/**
 * Registry of content translation packs for non-source locales.
 * Source canonical text lives in `src/engine/data/*` (zh-CN).
 * Adding a new language later only requires registering a pack here + in `UI_PACKS` + `SUPPORTED_LOCALES`.
 */
const CONTENT_PACKS: Partial<Record<Locale, ContentTranslationPack>> = {
  en: CONTENT_EN,
};

const RELIC_SHORT_TAG_ZH: Record<string, string> = {
  deep_weights: '首回合 +1算力 · 开源 1 牌',
  retry_router: '首打繁忙 +1抽/+4护甲',
  think_crystal: '首触发深思 +1算力/+1抽',
  mit_scroll: '首开源减费 全体 5 伤',
  zero_capacitor: '第 3 张 0 费 +8护甲/全6伤',
  kv_cache: '开局 +7 护甲',
  sandbox_fuse: '开局 1 层护栏',
  tokenizer_quill: '≥2费牌首打抽 1',
  quant_core: '+1 最大算力',
  batch_bus: '首回合 +2 抽牌',
  arch_seal: '最大生命 +8',
};

const MAP_LABEL_ZH: Record<MapNodeType, string> = {
  battle: '评测',
  elite: '红队',
  event: '事件',
  shop: '集市',
  camp: '微调',
  treasure: '补给',
  boss: '终极考核',
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && SUPPORTED_LOCALES.some((l) => l.id === value));
}

export function loadSavedLocale(): Locale {
  const saved = getStorageAdapter().getItem(LOCALE_STORAGE_KEY);
  if (isSupportedLocale(saved)) return saved;
  return DEFAULT_LOCALE;
}

export function saveLocale(locale: Locale): void {
  getStorageAdapter().setItem(LOCALE_STORAGE_KEY, locale);
}

export function getUIMessages(locale: Locale): UIMessages {
  return UI_PACKS[locale] ?? UI_PACKS[DEFAULT_LOCALE];
}

export function getContentPack(locale: Locale): ContentTranslationPack | null {
  return CONTENT_PACKS[locale] ?? null;
}

export function localizeCardDef(def: CardDef, locale: Locale): CardDef {
  const pack = getContentPack(locale);
  const tr = pack?.cards[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    description: tr.description,
    upgrade: def.upgrade
      ? {
          ...def.upgrade,
          name: tr.upgradeName ?? `${tr.name}+`,
          description: tr.upgradeDescription ?? tr.description,
        }
      : undefined,
  };
}

export function localizeResolvedCard(card: ResolvedCard, locale: Locale): ResolvedCard {
  const pack = getContentPack(locale);
  const tr = pack?.cards[card.defId];
  if (!tr) return card;
  return {
    ...card,
    name: card.upgraded ? (tr.upgradeName ?? `${tr.name}+`) : tr.name,
    description: card.upgraded ? (tr.upgradeDescription ?? tr.description) : tr.description,
  };
}

export function localizeKeyword(kw: KeywordDef, locale: Locale): KeywordDef {
  const pack = getContentPack(locale);
  const tr = pack?.keywords[kw.id];
  if (!tr) return kw;
  return {
    ...kw,
    term: tr.term,
    en: tr.en,
    description: tr.description,
  };
}

export function getLocalizedKeywords(locale: Locale): KeywordDef[] {
  if (locale === DEFAULT_LOCALE) return KEYWORDS;
  return KEYWORDS.map((kw) => localizeKeyword(kw, locale));
}

export function localizeRelic(def: RelicDef, locale: Locale): RelicDef {
  const pack = getContentPack(locale);
  const tr = pack?.relics[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    description: tr.description,
  };
}

export function localizeRelicShortTag(relicId: string, locale: Locale): string {
  const pack = getContentPack(locale);
  if (pack?.relics[relicId]?.shortTag) return pack.relics[relicId].shortTag;
  if (locale === DEFAULT_LOCALE) return RELIC_SHORT_TAG_ZH[relicId] ?? '被动插件';
  return getUIMessages(locale).common.passivePlugin;
}

export function localizeEnemy(def: EnemyDef, locale: Locale): EnemyDef {
  const pack = getContentPack(locale);
  const tr = pack?.enemies[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    title: tr.title,
    intents: def.intents.map((intent, i) => ({
      ...intent,
      label: tr.intentLabels[i] ?? intent.label,
    })),
  };
}

export function localizeEnemyIntentLabel(
  enemyDefId: string,
  intentIndex: number,
  fallbackLabel: string,
  locale: Locale
): string {
  const pack = getContentPack(locale);
  const tr = pack?.enemies[enemyDefId];
  if (!tr) return fallbackLabel;
  return tr.intentLabels[intentIndex] ?? fallbackLabel;
}

export function localizeEvent(ev: EventDef, locale: Locale): EventDef {
  const pack = getContentPack(locale);
  const tr = pack?.events[ev.id];
  if (!tr) return ev;
  return {
    ...ev,
    title: tr.title,
    subtitle: tr.subtitle,
    body: tr.body,
    choices: ev.choices.map((ch) => {
      const chTr = tr.choices[ch.id];
      if (!chTr) return ch;
      return {
        ...ch,
        label: chTr.label,
        detail: chTr.detail,
        outcomeText: chTr.outcomeText,
      };
    }),
  };
}

export function localizeCharacter(char: CharacterDef, locale: Locale): CharacterDef {
  const pack = getContentPack(locale);
  const tr = pack?.characters[char.id];
  if (!tr) return char;
  return {
    ...char,
    name: tr.name,
    roleTitle: tr.roleTitle,
    appearanceTag: tr.appearanceTag,
    quote: tr.quote,
    positioning: tr.positioning,
    symbolName: tr.symbolName,
    bio: tr.bio,
    archetypes: tr.archetypes,
  };
}

export function localizeMapNodeLabel(type: MapNodeType, locale: Locale, bossId?: string): string {
  if (type === 'boss' && bossId && ENEMIES[bossId]) {
    return localizeEnemy(ENEMIES[bossId], locale).name;
  }
  const pack = getContentPack(locale);
  if (pack?.mapNodeLabels[type]) return pack.mapNodeLabels[type];
  return MAP_LABEL_ZH[type];
}

function translateZhCardName(zhName: string, locale: Locale): string {
  const pack = getContentPack(locale);
  if (!pack) return zhName;
  const matched = Object.values(CARDS).find(
    (c) => c.name === zhName || c.upgrade?.name === zhName
  );
  if (!matched) return zhName;
  const tr = pack.cards[matched.id];
  if (!tr) return zhName;
  return matched.upgrade?.name === zhName ? (tr.upgradeName ?? `${tr.name}+`) : tr.name;
}

/**
 * Lightweight display-layer localization for floating battle popups emitted by `battle.ts`,
 * keeping the deterministic engine pure & locale-independent.
 */
export function localizeCombatPopup(text: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return text;
  if (locale !== 'en') return text;

  const exact: Record<string, string> = {
    '护栏抵消！': 'Guardrail Negated!',
    '开源权重 +1算力': 'Open Weights +1E',
    '拥堵套利爆发！': 'Busy Arbitrage!',
    '手牌无繁忙牌': 'No Busy in Hand',
    '刷榜斩杀回充！': 'Kill Refund!',
    '未找到服务器繁忙': 'No Server Busy Found',
    '本回合 1 费牌全 0 费！': '1-Cost → 0 This Turn!',
    '热重载连抽就绪！': 'Hot-Reload Ready!',
    '下张牌 0 费且双发！': 'Next Card 0-Cost & 2×!',
    '全手牌本回合常驻': 'Hand Pinned This Turn',
    'R1-Zero 涌现激活！': 'R1-Zero Emergent!',
    '极速零费流就绪': 'Zero Surge Ready',
    '高并发风暴就绪': 'Traffic Storm Ready',
    '雷霆消灭！': 'ELIMINATED!',
    'BOSS 免疫即死': 'BOSS Immune!',
  };
  if (exact[text]) return exact[text];

  let m: RegExpMatchArray | null;
  if ((m = text.match(/^护甲抵消 (\d+)$/))) return `Blocked ${m[1]}`;
  if ((m = text.match(/^护甲 \+(\d+)$/))) return `Armor +${m[1]}`;
  if ((m = text.match(/^对齐护甲 \+(\d+)$/))) return `Riposte +${m[1]} Armor`;
  if ((m = text.match(/^剪枝护甲 \+(\d+)$/))) return `Prune +${m[1]} Armor`;
  if ((m = text.match(/^开源护甲 \+(\d+)$/))) return `Open Armor +${m[1]}`;
  if ((m = text.match(/^归档回响 \+(\d+)$/))) return `Archive Echo +${m[1]}`;
  if ((m = text.match(/^算力 \+(\d+)$/))) return `Compute +${m[1]}`;
  if ((m = text.match(/^众筹算力 \+(\d+)$/))) return `Crowdfund +${m[1]}E`;
  if ((m = text.match(/^插队成功 \+(\d+)算力$/))) return `Queue Jump +${m[1]}E`;
  if ((m = text.match(/^专家路由 \+(\d+)算力$/))) return `MoE Route +${m[1]}E`;
  if ((m = text.match(/^繁忙 \+(\d+)$/))) return `Busy +${m[1]}`;
  if ((m = text.match(/^护栏 ([+×]\d+)$/))) return `Guardrail ${m[1]}`;
  if ((m = text.match(/^限伤 ≤(\d+)$/))) return `Cap ≤${m[1]}`;
  if ((m = text.match(/^伤害减半 (\d+)T$/))) return `Halved ${m[1]}T`;
  if ((m = text.match(/^反击 ([+-]\d+)$/))) return `Counter ${m[1]}`;
  if ((m = text.match(/^自动重试 \+(\d+)抽$/))) return `Auto-Retry +${m[1]}D`;
  if ((m = text.match(/^自动重试 \+(\d+)$/))) return `Auto-Retry +${m[1]}`;
  if ((m = text.match(/^回收 0 费牌 ×(\d+)$/))) return `Recalled 0-Cost ×${m[1]}`;
  if ((m = text.match(/^检索 0 费牌 ×(\d+)$/))) return `Fetched 0-Cost ×${m[1]}`;
  if ((m = text.match(/^全部手牌开源 \((\d+)\)！$/))) return `All Hand Open (${m[1]})!`;
  if ((m = text.match(/^0 费牌开源 ×(\d+)$/))) return `0-Cost Open ×${m[1]}`;
  if ((m = text.match(/^全牌库始终开源 \(\+(\d+)\)！$/))) return `Deck Perm Open (+${m[1]})!`;
  if ((m = text.match(/^全非干扰牌始终开源 \(\+(\d+)\)！$/))) return `Non-Errors Perm Open (+${m[1]})!`;
  if ((m = text.match(/^全干扰牌始终开源 \(\+(\d+)\)！$/))) return `Errors Perm Open (+${m[1]})!`;
  if ((m = text.match(/^护栏翻倍 ×(\d+)$/))) return `Guardrail Doubled ×${m[1]}`;
  if ((m = text.match(/^万字长文重放 ×(\d+)！$/))) return `Replayed ×${m[1]} Cards!`;
  if ((m = text.match(/^清理 (\d+) 张干扰$/))) return `Sanitized ${m[1]} Error(s)`;
  if ((m = text.match(/^Root 移除 (\d+) 繁忙 · \+(\d+)算力$/)))
    return `Root Purged ${m[1]} Busy · +${m[2]}E`;
  if ((m = text.match(/^抽牌减费 -(\d+)$/))) return `Draw Discount -${m[1]}`;
  if ((m = text.match(/^下 (\d+) 张牌双发！$/))) return `Next ${m[1]} Cards 2×!`;
  if ((m = text.match(/^开源奇点 \+(\d+)\/开源$/))) return `Singularity +${m[1]}/Open`;
  if ((m = text.match(/^普罗米修斯 \+(\d+)\/开源$/))) return `Prometheus +${m[1]}/Open`;
  if ((m = text.match(/^后台集群 \+(\d+)$/))) return `BG Farm +${m[1]}`;
  if ((m = text.match(/^零成本推理 \+(\d+)$/))) return `Zero-Cost +${m[1]}`;
  if ((m = text.match(/^免费壁垒 \+(\d+)$/))) return `Free Bastion +${m[1]}`;
  if ((m = text.match(/^开源生态 \+(\d+)$/))) return `Open Eco +${m[1]}`;
  if ((m = text.match(/^系统提示常驻 \((\d+)目标\)$/))) return `System Pin (${m[1]} targets)`;
  if ((m = text.match(/^开源 (.+)$/))) return `Open: ${translateZhCardName(m[1], locale)}`;
  if ((m = text.match(/^0费 (.+)$/))) return `0-Cost: ${translateZhCardName(m[1], locale)}`;
  if ((m = text.match(/^减费 (.+)$/))) return `-1 Cost: ${translateZhCardName(m[1], locale)}`;
  return text;
}

export function getLocalizedCardNameToIdMap(locale: Locale): Map<string, string> | undefined {
  const pack = getContentPack(locale);
  if (!pack) return undefined;
  const map = new Map<string, string>();
  for (const [id, tr] of Object.entries(pack.cards)) {
    map.set(tr.name, id);
    if (tr.upgradeName) map.set(tr.upgradeName, id);
  }
  return map;
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  locales: LocaleMeta[];
  ui: UIMessages;
  cardNameToId: Map<string, string> | undefined;
  tCard: (card: ResolvedCard) => ResolvedCard;
  tCardDef: (defId: string) => CardDef;
  tRelic: (relicId: string) => RelicDef;
  tRelicShortTag: (relicId: string) => string;
  tKeyword: (kw: KeywordDef) => KeywordDef;
  tKeywords: () => KeywordDef[];
  tEnemy: (defId: string) => EnemyDef | undefined;
  tEnemyIntentLabel: (defId: string, intentIndex: number, fallbackLabel: string) => string;
  tEvent: (eventId: string) => EventDef;
  tCharacter: (charId: CharacterId) => CharacterDef;
  tMapNodeLabel: (type: MapNodeType, bossId?: string) => string;
  tCombatPopup: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => loadSavedLocale());

  const setLocale = (next: Locale) => {
    if (!isSupportedLocale(next)) return;
    setLocaleState(next);
    saveLocale(next);
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = SUPPORTED_LOCALES.find((l) => l.id === locale);
    document.documentElement.lang = meta?.htmlLang ?? locale;
    document.title = getUIMessages(locale).docTitle;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const ui = getUIMessages(locale);
    const cardNameToId = getLocalizedCardNameToIdMap(locale);
    return {
      locale,
      setLocale,
      locales: SUPPORTED_LOCALES,
      ui,
      cardNameToId,
      tCard: (card) => localizeResolvedCard(card, locale),
      tCardDef: (defId) => localizeCardDef(getCardDef(defId), locale),
      tRelic: (relicId) => localizeRelic(getRelicDef(relicId), locale),
      tRelicShortTag: (relicId) => localizeRelicShortTag(relicId, locale),
      tKeyword: (kw) => localizeKeyword(kw, locale),
      tKeywords: () => getLocalizedKeywords(locale),
      tEnemy: (defId) => (ENEMIES[defId] ? localizeEnemy(ENEMIES[defId], locale) : undefined),
      tEnemyIntentLabel: (defId, intentIndex, fallbackLabel) =>
        localizeEnemyIntentLabel(defId, intentIndex, fallbackLabel, locale),
      tEvent: (eventId) => localizeEvent(getEventDef(eventId), locale),
      tCharacter: (charId) => localizeCharacter(getCharacterDef(charId), locale),
      tMapNodeLabel: (type, bossId) => localizeMapNodeLabel(type, locale, bossId),
      tCombatPopup: (text) => localizeCombatPopup(text, locale),
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Safe fallback if a component renders outside provider (e.g., isolated preview/tests)
    const locale = DEFAULT_LOCALE;
    return {
      locale,
      setLocale: () => {},
      locales: SUPPORTED_LOCALES,
      ui: getUIMessages(locale),
      cardNameToId: undefined,
      tCard: (card) => card,
      tCardDef: (defId) => getCardDef(defId),
      tRelic: (relicId) => getRelicDef(relicId),
      tRelicShortTag: (relicId) => localizeRelicShortTag(relicId, locale),
      tKeyword: (kw) => kw,
      tKeywords: () => KEYWORDS,
      tEnemy: (defId) => ENEMIES[defId],
      tEnemyIntentLabel: (_defId, _idx, fb) => fb,
      tEvent: (eventId) => getEventDef(eventId),
      tCharacter: (charId) => getCharacterDef(charId),
      tMapNodeLabel: (type, bossId) => localizeMapNodeLabel(type, locale, bossId),
      tCombatPopup: (text) => text,
    };
  }
  return ctx;
}

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { getCharacterDef } from '../engine/data/characters';
import type { AncientPioneerDef, CheckpointOptionDef } from '../engine/data/checkpoints';
import type { KeywordDef } from '../engine/data/keywords';
import { getStorageAdapter } from '../engine/storage';
import type {
  AncientPioneerId,
  CardDef,
  CharacterDef,
  CharacterId,
  EnemyDef,
  EventDef,
  MapNodeType,
  RelicDef,
  ResolvedCard,
} from '../engine/types';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './types';
import type { ContentTranslationPack, Locale, LocaleMeta } from './types';
import { getContentRuntime, requireContentRuntime } from './contentRuntime';
import { UI_PACKS, registerUiPack } from './ui';
import type { UIMessages } from './ui';

export { DEFAULT_LOCALE, SUPPORTED_LOCALES };
export { registerUiPack } from './ui';
export type { Locale, LocaleMeta, UIMessages };

export const LOCALE_STORAGE_KEY = 'opencard_locale_v1';

/**
 * Registry of content translation packs for non-source locales.
 * Source canonical text lives in `src/engine/data/*` (zh-CN).
 * Adding a new language later only requires registering a pack here + in `UI_PACKS` + `SUPPORTED_LOCALES`.
 *
 * Packs are registered lazily (see `ensureContentPack`) so the large English
 * content bundle is only downloaded when the player actually uses English.
 */
const CONTENT_PACKS: Partial<Record<Locale, ContentTranslationPack>> = {};

const CONTENT_PACK_LOADERS: Partial<
  Record<Locale, () => Promise<{ CONTENT_EN: ContentTranslationPack; UI_EN: UIMessages }>>
> = {
  en: () => import('./localeEn'),
};

export function registerContentPack(locale: Locale, pack: ContentTranslationPack): void {
  CONTENT_PACKS[locale] = pack;
}

let pendingContentPackLoad: Promise<void> | null = null;

/** Load + register the UI + content packs for a non-source locale on demand. */
export function ensureContentPack(locale: Locale): Promise<void> {
  if (locale === DEFAULT_LOCALE || (CONTENT_PACKS[locale] && UI_PACKS[locale])) {
    return Promise.resolve();
  }
  const loader = CONTENT_PACK_LOADERS[locale];
  if (!loader) return Promise.resolve();
  if (!pendingContentPackLoad) {
    pendingContentPackLoad = loader()
      .then((mod) => {
        registerContentPack(locale, mod.CONTENT_EN);
        registerUiPack(locale, mod.UI_EN);
      })
      .catch(() => {
        // Missing pack: fall back to source text instead of blocking the UI.
      })
      .finally(() => {
        pendingContentPackLoad = null;
      });
  }
  return pendingContentPackLoad;
}

const RELIC_SHORT_TAG_ZH: Record<string, string> = {
  deep_weights: '首回合开源 1 牌 · +1 白饭',
  rice_ladle: '每 2 张白饭 +1 抽牌',
  busy_cushion: '每次繁忙 随机4伤/+3甲',
  retry_router: '首打繁忙 +1抽/+4护甲',
  think_crystal: '深思门槛-1 · 首触发抽1',
  mit_scroll: '每次开源减费 全体 3 伤',
  zero_capacitor: '第 3 张 0 费 +8护甲/全6伤',
  github_sponsor: '首奖必升级+ · 开源≥4回6',
  r1_full_weights: '每回合开源1 · 首回合白饭+',
  peak_hour_cluster: '+1算力/白饭+ · 留3牌阻塞',
  kv_cache: '开局 +8 护甲',
  sandbox_fuse: '开局 1 层护栏',
  batch_bus: '首回合 +2 抽牌',
  arch_seal: '+6上限 · 加史诗/传+3上限',
  cooldown_fan: '战斗胜利恢复 5 生命',
  warmup_script: '首回合首攻 +8 伤害',
  context_bookmark: '开局检索能力牌且 -1 费',
  bounty_crawler: '战后额外 +15 金币',
  tokenizer_quill: '≥2费首打抽1且-1费',
  archive_capacitor: '偶数回合起手来自弃牌堆',
  prompt_metronome: '第 5 牌 +1算力/+1抽',
  reflect_mirror: '常驻受击反弹 3 伤',
  checkpoint_anchor: '回合末最多保留 10 护甲',
  backup_battery: '整局1次免死 回40%血+护栏',
  sft_catalyst: '休整时额外随机精炼 1 牌',
  low_temp_sampler: '首牌同上回合类型 +6甲/+1抽',
  vip_api_key: '集市全场 75 折',
  free_reroll_chip: '重采样免费 · 每场 2 次',
  error_debugger: '首清干扰 +1抽/全5伤',
  weight_duplicator: '拾取复制最高稀有牌',
  guardrail_pack: '护栏抵消 +6甲/+1抽',
  quant_core: '+1 最大算力 · 禁休整',
  overclock_bus: '+2抽 · 抽牌费用随机 0~2',
  truncated_sampler: '全手牌保留 · 基础抽牌-1',
  async_context_box: '+1算力/开源1 · 无金禁删牌',
  reviewer_approval: '首攻破甲+10 · 击杀+2上限',
  salvaged_heatsink: '破50%血+15甲/+1算力',
  golden_citation: '打能力牌 +6甲/+1抽',
};

export const MAP_LABEL_ZH: Record<MapNodeType, string> = {
  checkpoint: '模型检查点',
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
  return UI_PACKS[locale] ?? UI_PACKS[DEFAULT_LOCALE]!;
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
  if (!getContentPack(locale)) return card;
  const runtime = getContentRuntime();
  return runtime ? runtime.localizeResolvedCard(card, locale) : card;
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
  const runtime = getContentRuntime();
  if (!runtime) return [];
  return runtime.getLocalizedKeywords(locale);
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
  const mapChoice = (
    ch: EventDef['choices'][number],
    dict: Record<string, { label: string; detail: string; outcomeText: string; failOutcomeText?: string; conditionLabel?: string; badgeTag?: string }>
  ) => {
    const chTr = dict[ch.id];
    if (!chTr) return ch;
    return {
      ...ch,
      label: chTr.label,
      detail: chTr.detail,
      outcomeText: chTr.outcomeText,
      failOutcomeText: chTr.failOutcomeText ?? ch.failOutcomeText,
      conditionLabel: chTr.conditionLabel ?? ch.conditionLabel,
      badgeTag: chTr.badgeTag ?? ch.badgeTag,
    };
  };
  let nextStages = ev.stages;
  if (ev.stages && tr.stages) {
    nextStages = {};
    for (const [sid, st] of Object.entries(ev.stages)) {
      const stTr = tr.stages[sid];
      nextStages[sid] = stTr
        ? {
            ...st,
            body: stTr.body,
            choices: st.choices.map((ch) => mapChoice(ch, stTr.choices)),
          }
        : st;
    }
  }
  return {
    ...ev,
    title: tr.title,
    subtitle: tr.subtitle,
    body: tr.body,
    choices: ev.choices.map((ch) => mapChoice(ch, tr.choices)),
    stages: nextStages,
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
  if (type === 'boss' && bossId) {
    const runtime = getContentRuntime();
    if (runtime) return runtime.localizeMapNodeLabel(type, locale, bossId);
  }
  const pack = getContentPack(locale);
  if (pack?.mapNodeLabels[type]) return pack.mapNodeLabels[type];
  return MAP_LABEL_ZH[type];
}

export function localizePioneer(def: AncientPioneerDef, locale: Locale): AncientPioneerDef {
  const pack = getContentPack(locale);
  const tr = pack?.checkpointPioneers?.[def.id];
  if (!tr) return def;
  return { ...def, name: tr.name, eraTag: tr.eraTag, quote: tr.quote };
}

export function localizeCheckpointOption(
  def: CheckpointOptionDef,
  locale: Locale
): CheckpointOptionDef {
  const pack = getContentPack(locale);
  const tr = pack?.checkpointOptions?.[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    benefitTemplate: tr.benefitTemplate,
    tradeoffText: tr.tradeoffText ?? def.tradeoffText,
    outcomeTemplate: tr.outcomeTemplate,
  };
}

/**
 * Lightweight display-layer localization for floating battle popups emitted by `battle.ts`,
 * keeping the deterministic engine pure & locale-independent.
 */
export function localizeCombatPopup(text: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || locale !== 'en') return text;
  const runtime = getContentRuntime();
  return runtime ? runtime.localizeCombatPopup(text, locale) : text;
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
  tPioneer: (id: AncientPioneerId) => AncientPioneerDef;
  tCheckpointOption: (id: string) => CheckpointOptionDef;
  tCombatPopup: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => loadSavedLocale());
  const [packVersion, setPackVersion] = useState(0);

  const setLocale = (next: Locale) => {
    if (!isSupportedLocale(next)) return;
    setLocaleState(next);
    saveLocale(next);
  };

  useEffect(() => {
    if (locale === DEFAULT_LOCALE || (getContentPack(locale) && UI_PACKS[locale])) return;
    let active = true;
    ensureContentPack(locale).then(() => {
      if (active) setPackVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [locale]);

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
      tCardDef: (defId) => localizeCardDef(requireContentRuntime().getCardDef(defId), locale),
      tRelic: (relicId) => localizeRelic(requireContentRuntime().getRelicDef(relicId), locale),
      tRelicShortTag: (relicId) => localizeRelicShortTag(relicId, locale),
      tKeyword: (kw) => localizeKeyword(kw, locale),
      tKeywords: () => getLocalizedKeywords(locale),
      tEnemy: (defId) => {
        const raw = requireContentRuntime().getEnemy(defId);
        return raw ? localizeEnemy(raw, locale) : undefined;
      },
      tEnemyIntentLabel: (defId, intentIndex, fallbackLabel) =>
        localizeEnemyIntentLabel(defId, intentIndex, fallbackLabel, locale),
      tEvent: (eventId) => localizeEvent(requireContentRuntime().getEventDef(eventId), locale),
      tCharacter: (charId) => localizeCharacter(getCharacterDef(charId), locale),
      tMapNodeLabel: (type, bossId) => localizeMapNodeLabel(type, locale, bossId),
      tPioneer: (id) => localizePioneer(requireContentRuntime().getAncientPioneerDef(id), locale),
      tCheckpointOption: (id) =>
        localizeCheckpointOption(requireContentRuntime().getCheckpointOptionDef(id), locale),
      tCombatPopup: (text) => localizeCombatPopup(text, locale),
    };
  }, [locale, packVersion]);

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
      tCardDef: (defId) => requireContentRuntime().getCardDef(defId),
      tRelic: (relicId) => requireContentRuntime().getRelicDef(relicId),
      tRelicShortTag: (relicId) => localizeRelicShortTag(relicId, locale),
      tKeyword: (kw) => kw,
      tKeywords: () => getLocalizedKeywords(locale),
      tEnemy: (defId) => requireContentRuntime().getEnemy(defId),
      tEnemyIntentLabel: (_defId, _idx, fb) => fb,
      tEvent: (eventId) => requireContentRuntime().getEventDef(eventId),
      tCharacter: (charId) => getCharacterDef(charId),
      tMapNodeLabel: (type, bossId) => localizeMapNodeLabel(type, locale, bossId),
      tPioneer: (id) => requireContentRuntime().getAncientPioneerDef(id),
      tCheckpointOption: (id) => requireContentRuntime().getCheckpointOptionDef(id),
      tCombatPopup: (text) => text,
    };
  }
  return ctx;
}

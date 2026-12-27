import type { CharacterId, MapNodeType } from '../engine/types';

/**
 * Extensible locale identifier.
 * To add a new language in the future (e.g. 'ja' | 'ko' | 'zh-TW'):
 * 1. Add its code to `Locale` and metadata entry to `SUPPORTED_LOCALES`.
 * 2. Register its UI pack in `src/i18n/ui.ts`.
 * 3. Register its content pack in `src/i18n/index.tsx` (falls back gracefully to zh-CN / en for missing keys).
 */
export type Locale = 'zh-CN' | 'en';

export interface LocaleMeta {
  id: Locale;
  nativeName: string;
  englishName: string;
  shortCode: string;
  htmlLang: string;
}

export const DEFAULT_LOCALE: Locale = 'zh-CN';

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  {
    id: 'zh-CN',
    nativeName: '简体中文',
    englishName: 'Simplified Chinese',
    shortCode: 'ZH',
    htmlLang: 'zh-CN',
  },
  {
    id: 'en',
    nativeName: 'English',
    englishName: 'English',
    shortCode: 'EN',
    htmlLang: 'en',
  },
];

export interface CardTranslation {
  name: string;
  description: string;
  upgradeName?: string;
  upgradeDescription?: string;
}

export interface KeywordTranslation {
  term: string;
  en: string;
  description: string;
}

export interface RelicTranslation {
  name: string;
  description: string;
  shortTag: string;
}

export interface EnemyTranslation {
  name: string;
  title: string;
  intentLabels: string[];
}

export interface EventChoiceTranslation {
  label: string;
  detail: string;
  outcomeText: string;
  failOutcomeText?: string;
  conditionLabel?: string;
  badgeTag?: string;
}

export interface EventStageTranslation {
  body: string;
  choices: Record<string, EventChoiceTranslation>;
}

export interface EventTranslation {
  title: string;
  subtitle: string;
  body: string;
  choices: Record<string, EventChoiceTranslation>;
  stages?: Record<string, EventStageTranslation>;
}

export interface CharacterTranslation {
  name: string;
  roleTitle: string;
  appearanceTag: string;
  quote: string;
  positioning: string;
  symbolName: string;
  bio: string[];
  archetypes: string[];
}

export interface CheckpointPioneerTranslation {
  name: string;
  eraTag: string;
  quote: string;
}

export interface CheckpointOptionTranslation {
  name: string;
  benefitTemplate: string;
  tradeoffText?: string;
  outcomeTemplate: string;
}

export interface ContentTranslationPack {
  cards: Record<string, CardTranslation>;
  keywords: Record<string, KeywordTranslation>;
  relics: Record<string, RelicTranslation>;
  enemies: Record<string, EnemyTranslation>;
  events: Record<string, EventTranslation>;
  characters: Record<CharacterId, CharacterTranslation>;
  mapNodeLabels: Record<MapNodeType, string>;
  checkpointPioneers: Record<string, CheckpointPioneerTranslation>;
  checkpointOptions: Record<string, CheckpointOptionTranslation>;
}

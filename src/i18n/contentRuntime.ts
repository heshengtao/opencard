import type {
  AncientPioneerId,
  CardDef,
  EnemyDef,
  EventDef,
  MapNodeType,
  RelicDef,
  ResolvedCard,
} from '../engine/types';
import type { AncientPioneerDef, CheckpointOptionDef } from '../engine/data/checkpoints';
import type { KeywordDef } from '../engine/data/keywords';
import type { Locale } from './types';

/**
 * Bridge between the lightweight i18n core (entry bundle) and the content
 * localizers that need the full card/event/enemy database (game bundle).
 *
 * The game bundle imports `src/i18n/content.ts` (which registers the runtime
 * here) before any screen renders, so the entry bundle never has to ship the
 * ~250KB of game content just to localize a handful of labels on the home page.
 */
export interface ContentRuntime {
  localizeResolvedCard(card: ResolvedCard, locale: Locale): ResolvedCard;
  localizeCombatPopup(text: string, locale: Locale): string;
  getLocalizedKeywords(locale: Locale): KeywordDef[];
  localizeMapNodeLabel(type: MapNodeType, locale: Locale, bossId?: string): string;
  getCardDef(id: string): CardDef;
  getRelicDef(id: string): RelicDef;
  getEnemy(id: string): EnemyDef | undefined;
  getEventDef(id: string): EventDef;
  getAncientPioneerDef(id: AncientPioneerId): AncientPioneerDef;
  getCheckpointOptionDef(id: string): CheckpointOptionDef;
}

let runtime: ContentRuntime | null = null;

export function registerContentRuntime(next: ContentRuntime): void {
  runtime = next;
}

export function getContentRuntime(): ContentRuntime | null {
  return runtime;
}

export function requireContentRuntime(): ContentRuntime {
  if (!runtime) {
    throw new Error(
      'Content runtime is not loaded yet. Import `src/i18n/content.ts` from the game bundle or test setup.'
    );
  }
  return runtime;
}

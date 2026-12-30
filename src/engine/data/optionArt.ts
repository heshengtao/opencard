import type { EventChoice } from '../types';
import type { CheckpointOptionDef } from './checkpoints';

/**
 * Event choices normally resolve their icon from the card / relic they hand out.
 * The roulette "lock the canary" choices are gated by two specific relics and
 * never grant them, so pin one representative required relic for each.
 */
const EVENT_CHOICE_REQUIRED_RELIC_ART: Record<string, string> = {
  'temperature_roulette:cheat_08': '/assets/relics/low_temp_sampler.webp',
  'temperature_roulette:cheat_14': '/assets/relics/truncated_sampler.webp',
};

/**
 * Bespoke option-icon path for event choices that do not directly grant a card
 * or relic. The file name is deterministic so the asset audit can verify every
 * event choice has a non-placeholder icon.
 */
export function getEventChoiceArtSrc(
  eventId: string,
  choice: Pick<EventChoice, 'id' | 'addCardId' | 'addRelicId' | 'failOutcome'>
): string {
  if (choice.addCardId) return `/assets/cards/art/${choice.addCardId}.webp`;
  if (choice.addRelicId) return `/assets/relics/${choice.addRelicId}.webp`;
  if (choice.failOutcome?.addCardId) {
    return `/assets/cards/art/${choice.failOutcome.addCardId}.webp`;
  }
  if (choice.failOutcome?.addRelicId) {
    return `/assets/relics/${choice.failOutcome.addRelicId}.webp`;
  }
  const pinned = EVENT_CHOICE_REQUIRED_RELIC_ART[`${eventId}:${choice.id}`];
  if (pinned) return pinned;
  return `/assets/options/ev_${eventId}__${choice.id}.webp`;
}

/**
 * Whether a checkpoint option always resolves to a concrete card or relic
 * image before the player picks it. Picker / rewrite options without a concrete
 * reward use their own bespoke option icon instead of a shared category image.
 */
export function checkpointOptionUsesConcreteArt(def: CheckpointOptionDef): boolean {
  return Boolean(
    def.grantRelicIds?.length ||
      def.rollRelicRarities?.length ||
      def.rollMythicCards ||
      def.rollEpicClassCard ||
      def.rollHighRarityClassCards ||
      def.upgradedCardPreview ||
      def.id === 'g3_shusaku_scroll'
  );
}

/** Bespoke fallback art for checkpoint options with no concrete card/relic. */
export function getCheckpointOptionFallbackArt(optionId: string): string {
  return `/assets/options/cp_${optionId}.webp`;
}

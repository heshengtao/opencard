import { describe, expect, it } from 'vitest';
import { ENEMIES, SUMMON_ENEMIES } from '../data/enemies';
import { formatEnemyIntentSummary, getEnemyTraitMeta } from '../data/enemyTraitMeta';
import { getUIMessages, localizeEnemy } from '../../i18n';

describe('Enemy Compendium data & localization coverage', () => {
  const allEntries = [...Object.values(ENEMIES), ...Object.values(SUMMON_ENEMIES)];

  it('covers all 53 enemies and summons in both zh-CN and en', () => {
    expect(allEntries.length).toBe(53);
    for (const locale of ['zh-CN', 'en'] as const) {
      expect(getUIMessages(locale).knowledge.tabEnemies.length).toBeGreaterThan(0);
      for (const raw of allEntries) {
        const localized = localizeEnemy(raw, locale);
        expect(localized.name.length, `empty name for ${raw.id} (${locale})`).toBeGreaterThan(0);
        expect(localized.title.length, `empty title for ${raw.id} (${locale})`).toBeGreaterThan(0);
      }
    }
  });

  it('provides non-empty trait names and descriptions for every trait used by all 53 units', () => {
    for (const locale of ['zh-CN', 'en'] as const) {
      for (const raw of allEntries) {
        for (const tr of raw.traits ?? []) {
          const meta = getEnemyTraitMeta(tr, locale);
          expect(meta.name.length, `empty trait name: ${raw.id}.${tr.id} (${locale})`).toBeGreaterThan(0);
          expect(
            meta.description.length,
            `empty trait description: ${raw.id}.${tr.id} (${locale})`
          ).toBeGreaterThan(0);
          expect(meta.accent.startsWith('#')).toBe(true);
        }
      }
    }
  });

  it('formats every intent across Phase 1, Phase 2, and Phase 3 cleanly', () => {
    for (const locale of ['zh-CN', 'en'] as const) {
      for (const raw of allEntries) {
        const allIntents = [
          ...raw.intents,
          ...(raw.phase2Intents ?? []),
          ...(raw.phase3Intents ?? []),
        ];
        expect(allIntents.length, `no intents for ${raw.id}`).toBeGreaterThan(0);
        for (const intent of allIntents) {
          const formatted = formatEnemyIntentSummary(intent, locale);
          expect(formatted.tag.length).toBeGreaterThan(0);
          expect(formatted.valueText.length).toBeGreaterThan(0);
          expect(formatted.accent.startsWith('#')).toBe(true);
        }
      }
    }
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CARDS, MYTHIC_CARDS_BY_PIONEER } from '../data/cards';
import { CHECKPOINT_OPTIONS } from '../data/checkpoints';
import { EVENTS } from '../data/events';
import {
  checkpointOptionUsesConcreteArt,
  getCheckpointOptionFallbackArt,
  getEventChoiceArtSrc,
} from '../data/optionArt';

function publicAssetExists(assetPath: string): boolean {
  return fs.existsSync(path.resolve(process.cwd(), 'public', assetPath.replace(/^\//, '')));
}

describe('checkpoint and event option artwork coverage', () => {
  it('assigns every event choice an existing card, relic, or bespoke icon', () => {
    const seen = new Set<string>();
    let occurrenceCount = 0;
    for (const event of EVENTS) {
      const groups = [
        { choices: event.choices },
        ...Object.values(event.stages ?? {}).map((stage) => ({ choices: stage.choices })),
      ];
      for (const group of groups) {
        for (const choice of group.choices) {
          occurrenceCount += 1;
          const key = `${event.id}:${choice.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const src = getEventChoiceArtSrc(event.id, choice);
          expect(
            publicAssetExists(src),
            `${key} uses missing option icon ${src}`
          ).toBe(true);
        }
      }
    }
    expect(occurrenceCount).toBeGreaterThanOrEqual(140);
    expect(seen.size).toBeGreaterThanOrEqual(137);
  });

  it('keeps direct card and relic artwork for associated event choices', () => {
    const event = EVENTS.find((e) => e.id === 'open_source_pool')!;
    const donate = event.choices.find((c) => c.id === 'donate')!;
    expect(getEventChoiceArtSrc(event.id, donate)).toBe('/assets/cards/art/neu_cache_hit.webp');

    const review = EVENTS.find((e) => e.id === 'paper_reviewer_2')!;
    const rebuttal = review.choices.find((c) => c.id === 'write_rebuttal')!;
    expect(getEventChoiceArtSrc(review.id, rebuttal)).toBe(
      '/assets/relics/reviewer_approval.webp'
    );

    const kiln = EVENTS.find((e) => e.id === 'synthetic_distill_kiln')!;
    const ignite = kiln.stages!.kiln2.choices.find((c) => c.id === 'ignite_2')!;
    expect(getEventChoiceArtSrc(kiln.id, ignite)).toBe(
      '/assets/cards/art/hallucination_noise.webp'
    );
  });

  it('gives every checkpoint option without a concrete card/relic its own existing icon', () => {
    const bespoke: string[] = [];
    for (const def of Object.values(CHECKPOINT_OPTIONS)) {
      if (checkpointOptionUsesConcreteArt(def)) {
        for (const relicId of def.grantRelicIds ?? []) {
          expect(
            publicAssetExists(`/assets/relics/${relicId}.webp`),
            `${def.id} grants missing relic art ${relicId}`
          ).toBe(true);
        }
        if (def.id === 'g3_shusaku_scroll') {
          for (const cardId of ['myth_move_37', 'myth_mcts_foresight']) {
            expect(publicAssetExists(`/assets/cards/art/${cardId}.webp`)).toBe(true);
          }
        }
        continue;
      }
      const src = getCheckpointOptionFallbackArt(def.id);
      bespoke.push(def.id);
      expect(publicAssetExists(src), `${def.id} uses missing fallback icon ${src}`).toBe(true);
    }

    expect(bespoke.sort()).toEqual(
      [
        'a3_dual_distill',
        'b3_overfit_zero',
        'f1_git_fork',
        'f3_open_mythic',
        'g1_spirit_stone',
        's3_pretrain_lock',
        't1_undecidable_prune',
        't2_rewrite_basics',
        't3_incompleteness',
      ].sort()
    );
  });

  it('keeps checkpoint concrete-art pools populated with card artwork', () => {
    for (const def of Object.values(CHECKPOINT_OPTIONS)) {
      if (def.rollMythicCards) {
        const mythic = MYTHIC_CARDS_BY_PIONEER[def.pioneerId][0];
        expect(mythic, `${def.id} has no mythic card pool`).toBeTruthy();
        expect(publicAssetExists(`/assets/cards/art/${mythic}.webp`)).toBe(true);
      }
      if (def.rollEpicClassCard) {
        const epic = Object.values(CARDS).find(
          (card) => !card.isToken && !card.coopOnly && card.rarity === 'epic'
        );
        expect(epic, `${def.id} has no epic card pool`).toBeTruthy();
        expect(publicAssetExists(`/assets/cards/art/${epic!.id}.webp`)).toBe(true);
      }
      if (def.rollHighRarityClassCards) {
        const high = Object.values(CARDS).find(
          (card) =>
            !card.isToken &&
            !card.coopOnly &&
            (card.rarity === 'epic' || card.rarity === 'legendary')
        );
        expect(high, `${def.id} has no high-rarity card pool`).toBeTruthy();
        expect(publicAssetExists(`/assets/cards/art/${high!.id}.webp`)).toBe(true);
      }
    }
  });

  it('provides bespoke Token Match event tile artwork for desktop and mobile', () => {
    for (const kind of ['locked', 'gold', 'heal', 'trap']) {
      const name = `ev_token_match__${kind}.webp`;
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets/options', name)),
        `missing desktop token tile icon ${name}`
      ).toBe(true);
      expect(
        fs.existsSync(path.resolve(process.cwd(), 'public/assets-m/options', name)),
        `missing mobile token tile icon ${name}`
      ).toBe(true);
    }
  });
});

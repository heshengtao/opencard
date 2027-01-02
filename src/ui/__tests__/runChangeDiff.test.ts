import { describe, expect, it } from 'vitest';
import { chooseCheckpointOption, chooseEventOption, createInitialRun } from '../../engine/run';
import type { RunState } from '../../engine/types';
import { computeRunChangeDiff } from '../runChanges';

function makeIdGen() {
  let seq = 1;
  return () => seq++;
}

describe('computeRunChangeDiff', () => {
  it('detects in-place defId change on the same uid as a single card_transform with fromCard and card', () => {
    const prev = createInitialRun('deepseek', 100);
    const next: RunState = {
      ...prev,
      deck: prev.deck.map((c, i) => (i === 1 ? { ...c, defId: 'ds_local_deploy' } : c)),
    };
    const { runItems } = computeRunChangeDiff(prev, next, makeIdGen());
    expect(runItems).toHaveLength(1);
    expect(runItems[0].kind).toBe('card_transform');
    expect(runItems[0].fromCard?.defId).toBe(prev.deck[1].defId);
    expect(runItems[0].card?.defId).toBe('ds_local_deploy');
    expect(runItems[0].card?.uid).toBe(prev.deck[1].uid);
  });

  it('does not double-report card_upgrade when a card transforms and gains upgraded at once', () => {
    const prev = createInitialRun('deepseek', 101);
    const next: RunState = {
      ...prev,
      deck: prev.deck.map((c, i) => (i === 0 ? { ...c, defId: 'ds_local_deploy', upgraded: true } : c)),
    };
    const { runItems } = computeRunChangeDiff(prev, next, makeIdGen());
    expect(runItems).toHaveLength(1);
    expect(runItems[0].kind).toBe('card_transform');
  });

  it('checkpoint t2_rewrite_basics transforms starter cards in place and emits gold/hp loss', () => {
    const prev: RunState = {
      ...createInitialRun('deepseek', 909),
      gold: 80,
      hp: 50,
      phase: 'checkpoint',
      activeCheckpoint: {
        pioneerId: 'turing_spark',
        options: [{ id: 't2_rewrite_basics', slot: 2 }],
      },
    };
    const next = chooseCheckpointOption(prev, 't2_rewrite_basics');
    expect(next.deck).toHaveLength(prev.deck.length);
    expect(next.gold).toBe(30);
    expect(next.hp).toBe(42);
    const { runItems } = computeRunChangeDiff(prev, next, makeIdGen());
    expect(runItems.some((it) => it.kind === 'card_transform')).toBe(true);
  });

  it('event mutate_starter produces exactly ONE card_transform and ZERO add/remove animations', () => {
    const prev: RunState = {
      ...createInitialRun('deepseek', 616),
      phase: 'event',
      activeEvent: { defId: 'tensor_mutation_pool' },
    };
    const next = chooseEventOption(prev, 'mutate_starter');
    const { runItems } = computeRunChangeDiff(prev, next, makeIdGen());
    expect(runItems.filter((it) => it.kind === 'card_transform')).toHaveLength(1);
    expect(runItems.filter((it) => it.kind === 'card_remove')).toHaveLength(0);
    expect(runItems.filter((it) => it.kind === 'card_gain')).toHaveLength(0);
  });

  it('still reports genuine gains, removals, upgrades, and ignores seed resets', () => {
    const prev = createInitialRun('deepseek', 202);
    const gain = computeRunChangeDiff(
      prev,
      { ...prev, deck: [...prev.deck, { uid: 'new_1', defId: 'ds_local_deploy', upgraded: false }] },
      makeIdGen()
    );
    expect(gain.runItems.map((i) => i.kind)).toEqual(['card_gain']);

    const remove = computeRunChangeDiff(
      prev,
      { ...prev, deck: prev.deck.slice(1) },
      makeIdGen()
    );
    expect(remove.runItems.map((i) => i.kind)).toEqual(['card_remove']);

    const upgrade = computeRunChangeDiff(
      prev,
      {
        ...prev,
        deck: prev.deck.map((c, i) => (i === 0 ? { ...c, upgraded: true } : c)),
      },
      makeIdGen()
    );
    expect(upgrade.runItems.map((i) => i.kind)).toEqual(['card_upgrade']);

    const reset = computeRunChangeDiff(
      prev,
      { ...prev, seed: prev.seed + 1, deck: [] },
      makeIdGen()
    );
    expect(reset.runItems).toHaveLength(0);
  });
});

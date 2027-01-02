import { describe, expect, it } from 'vitest';
import { getCardDef } from '../data/cards';
import { CHECKPOINT_OPTIONS } from '../data/checkpoints';
import {
  applyEventOutcomePayload,
  chooseCheckpointOption,
  chooseEventOption,
  createInitialRun,
  transformDeckCards,
} from '../run';
import type { RunState } from '../types';
import { computeRunChangeDiff } from '../../ui/runChanges';

function enterCheckpointWithOption(base: RunState, optionId: string): RunState {
  return {
    ...base,
    phase: 'checkpoint',
    activeCheckpoint: {
      pioneerId: CHECKPOINT_OPTIONS[optionId].pioneerId,
      options: [
        {
          id: optionId,
          slot: CHECKPOINT_OPTIONS[optionId].slot,
        },
      ],
    },
  };
}

describe('deck card transform abstraction (transformDeckCards)', () => {
  it('transforms specific uids in place preserving uid and deck position', () => {
    const run = createInitialRun('deepseek', 4242);
    const targetUid = run.deck[2].uid;
    const next = transformDeckCards(run, {
      targetUids: [targetUid],
      pool: 'fixed',
      intoCardIds: ['ds_local_deploy'],
    });

    expect(next.deck).toHaveLength(run.deck.length);
    expect(next.deck.map((c) => c.uid)).toEqual(run.deck.map((c) => c.uid));
    expect(next.deck[2].defId).toBe('ds_local_deploy');
    expect(next.deck[2].upgraded).toBe(false);
    for (let i = 0; i < run.deck.length; i++) {
      if (i === 2) continue;
      expect(next.deck[i]).toEqual(run.deck[i]);
    }
  });

  it('supports count-based deterministic random selection without changing deck size or uids', () => {
    const run = createInitialRun('deepseek', 99);
    const next = transformDeckCards(run, {
      count: 2,
      target: 'starter',
      pool: 'fixed',
      intoCardIds: ['ds_local_deploy'],
    });

    expect(next.deck).toHaveLength(run.deck.length);
    expect(next.deck.map((c) => c.uid)).toEqual(run.deck.map((c) => c.uid));
    const changed = next.deck.filter((c, i) => c.defId !== run.deck[i].defId);
    expect(changed).toHaveLength(2);
    for (const c of changed) {
      expect(c.defId).toBe('ds_local_deploy');
    }
  });

  it('preserves upgraded state when preserveUpgraded is true', () => {
    const base = createInitialRun('deepseek', 7);
    const run: RunState = {
      ...base,
      deck: base.deck.map((c, i) => (i === 0 ? { ...c, upgraded: true } : c)),
    };
    const targetUid = run.deck[0].uid;
    const next = transformDeckCards(run, {
      targetUids: [targetUid],
      pool: 'fixed',
      intoCardIds: ['ds_local_deploy'],
      preserveUpgraded: true,
    });
    expect(next.deck[0]).toMatchObject({ uid: targetUid, defId: 'ds_local_deploy', upgraded: true });
  });

  it('declarative payload.transformCards flows from EventOutcomePayload to a single card_transform diff item', () => {
    const run = createInitialRun('deepseek', 55);
    const next = applyEventOutcomePayload(run, {
      transformCards: {
        count: 1,
        target: 'starter',
        pool: 'fixed',
        intoCardIds: ['ds_local_deploy'],
      },
    });
    expect(next.deck.map((c) => c.uid)).toEqual(run.deck.map((c) => c.uid));
    let seq = 0;
    const { runItems } = computeRunChangeDiff(run, next, () => ++seq);
    expect(runItems).toHaveLength(1);
    expect(runItems[0].kind).toBe('card_transform');
    expect(runItems[0].fromCard?.defId).not.toBe(runItems[0].card?.defId);
    expect(runItems[0].card?.defId).toBe('ds_local_deploy');
  });
});

describe('checkpoint & event transform integration', () => {
  it('checkpoint t2_rewrite_basics transforms starter cards in place and deducts 50 gold and 8 HP', () => {
    const base = createInitialRun('deepseek', 909);
    const cpRun = enterCheckpointWithOption({ ...base, gold: 80, hp: 50 }, 't2_rewrite_basics');
    const starterCount = cpRun.deck.filter((c) => getCardDef(c.defId).starter).length;
    const next = chooseCheckpointOption(cpRun, 't2_rewrite_basics');

    expect(next.deck).toHaveLength(cpRun.deck.length);
    expect(next.deck.map((c) => c.uid)).toEqual(cpRun.deck.map((c) => c.uid));
    expect(next.deck.filter((c) => getCardDef(c.defId).starter)).toHaveLength(0);
    expect(starterCount).toBeGreaterThan(0);
    expect(next.gold).toBe(30);
    expect(next.hp).toBe(42);
    expect(next.quests ?? []).toHaveLength(0);
  });

  it('t2_rewrite_basics uses declarative transformCards spec', () => {
    expect(CHECKPOINT_OPTIONS.t2_rewrite_basics.transformCards).toMatchObject({
      target: 'starter',
      count: 'all',
      pool: 'rare_epic_class',
      preserveUpgraded: true,
    });
  });

  it('event mutate_starter (transformRandomBasicCard) transforms 1 starter in place (no remove+gain uids, no arch_seal proc)', () => {
    const base = createInitialRun('deepseek', 616);
    const run: RunState = {
      ...base,
      phase: 'event',
      relics: [...base.relics, 'arch_seal'],
      quests: [
        {
          id: 'q_cards',
          title: 'gain cards',
          description: '',
          trigger: 'cards_gained',
          target: 5,
          progress: 0,
          reward: { goldDelta: 10 },
        },
      ],
      activeEvent: { defId: 'tensor_mutation_pool' },
    };
    const beforeUids = run.deck.map((c) => c.uid);
    const beforeMaxHp = run.maxHp;
    const beforeStarterCount = run.deck.filter((c) => getCardDef(c.defId).starter).length;

    const next = chooseEventOption(run, 'mutate_starter');

    // Same card instances (uids & positions) — only one card's defId changed!
    expect(next.deck.map((c) => c.uid)).toEqual(beforeUids);
    expect(next.deck).toHaveLength(run.deck.length);
    expect(next.deck.filter((c) => getCardDef(c.defId).starter)).toHaveLength(beforeStarterCount - 1);
    const changedIndices = next.deck
      .map((c, i) => (c.defId !== run.deck[i].defId ? i : -1))
      .filter((i) => i >= 0);
    expect(changedIndices).toHaveLength(1);
    const newCard = next.deck[changedIndices[0]];
    expect(newCard.upgraded).toBe(false);
    expect(getCardDef(newCard.defId).rarity).not.toBe('basic');
    expect(newCard.uid).toMatch(/^d_/);

    // True transform must not count as "gained a new card" quest progress or arch_seal new-card proc.
    expect(next.quests?.find((q) => q.id === 'q_cards')?.progress).toBe(0);
    expect(next.maxHp).toBe(beforeMaxHp);
  });
});

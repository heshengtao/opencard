import { describe, expect, it } from 'vitest';
import {
  buildDeltaSpecPayload,
  normalizeStudioText,
  reconcileSpecWithBaselines,
  type SavedSpecPayload,
  type StudioBaselines,
} from '../studioSync';

function makeBaselines(): StudioBaselines {
  return {
    cards: [
      {
        id: 'c1',
        name: '基础攻击',
        cost: 1,
        kind: 'attack',
        rarity: 'basic',
        target: 'enemy',
        owner: 'deepseek',
        artMotif: 'spark',
        description: '造成 6 点伤害。',
        exhaust: false,
        retain: false,
        innate: false,
        unplayable: false,
        starter: true,
        isToken: false,
        upgradeName: '基础攻击+',
        upgradeCost: 1,
        upgradeDescription: '造成 9 点伤害。',
        designerNote: '',
      },
    ],
    keywords: [
      {
        id: 'gradient',
        term: '梯度',
        en: 'GRADIENT',
        owner: 'neutral',
        colorLight: '#DC2626',
        description: '梯度(X)：本场战斗中，每次你归档牌时，对随机敌人造成 X 点伤害。',
        designerNote: '',
      },
    ],
    relics: [],
    enemies: [],
    events: [],
  };
}

describe('Studio v4 single-source delta sync & auto-reconcile', () => {
  it('ignores CJK/ASCII spacing diffs so gradient never triggers a false pending sync', () => {
    expect(
      normalizeStudioText('每次你归档牌时，对随机敌人造成X点伤害。')
    ).toBe(
      normalizeStudioText('每次你归档牌时，对随机敌人造成 X 点伤害。')
    );

    const baselines = makeBaselines();
    const saved: Partial<SavedSpecPayload> = {
      schemaVersion: 4,
      mode: 'delta',
      keywords: [
        {
          ...baselines.keywords[0],
          description: '梯度(X)：本场战斗中，每次你归档牌时，对随机敌人造成X点伤害。',
        },
      ],
    };

    const res = reconcileSpecWithBaselines(saved, baselines);
    expect(res.reconciledCount).toBe(1);
    expect(res.needsRewrite).toBe(true);
    const clean = buildDeltaSpecPayload(res, baselines);
    expect(clean.keywords).toEqual([]);
    expect(clean.pendingSync.modifiedKeywordIds).toEqual([]);
  });

  it('keeps genuine user overrides and custom drafts while adopting new code items automatically', () => {
    const baselines = makeBaselines();
    baselines.enemies.push({
      id: 'new_enemy_from_code',
      name: '新怪',
      title: '代码新增',
      maxHp: 50,
      tier: 'normal',
      sprite: '/assets/enemies/enemy_context_page.webp',
      arenaBg: '',
      motif: 'page',
      intents: [{ type: 'attack', value: 8, label: '撞击' }],
      designerNote: '',
    });

    const saved: Partial<SavedSpecPayload> = {
      schemaVersion: 4,
      mode: 'delta',
      cards: [
        { ...baselines.cards[0], description: '造成 8 点伤害。' },
        { ...baselines.cards[0], id: 'draft_card_1', name: '草稿新牌', isDraft: true },
      ],
    };

    const res = reconcileSpecWithBaselines(saved, baselines);
    expect(res.enemies.map((e) => e.id)).toEqual(['new_enemy_from_code']);
    expect(res.cards.find((c) => c.id === 'c1')?.description).toBe('造成 8 点伤害。');
    expect(res.cards.find((c) => c.id === 'draft_card_1')?.isDraft).toBe(true);
    expect(res.reconciledCount).toBe(0);

    const delta = buildDeltaSpecPayload(res, baselines);
    expect(delta.schemaVersion).toBe(4);
    expect(delta.mode).toBe('delta');
    expect(delta.enemies).toEqual([]);
    expect(delta.cards.map((c) => c.id)).toEqual(['c1', 'draft_card_1']);
    expect(delta.pendingSync.modifiedCardIds).toEqual(['c1']);
    expect(delta.pendingSync.addedCardIds).toEqual(['draft_card_1']);
  });

  it('migrates legacy v3 full snapshots safely without resurrecting stale untouched entries', () => {
    const baselines = makeBaselines();
    const legacyV3: Partial<SavedSpecPayload> = {
      schemaVersion: 3,
      cards: [{ ...baselines.cards[0], description: '陈旧快照描述' }],
      pendingSync: {
        modifiedCardIds: [],
        addedCardIds: [],
        modifiedKeywordIds: [],
        addedKeywordIds: [],
        modifiedRelicIds: [],
        addedRelicIds: [],
        modifiedEnemyIds: [],
        addedEnemyIds: [],
        modifiedEventIds: [],
        addedEventIds: [],
      },
    };

    const res = reconcileSpecWithBaselines(legacyV3, baselines);
    expect(res.cards[0].description).toBe('造成 6 点伤害。');
    expect(res.needsRewrite).toBe(true);
  });
});

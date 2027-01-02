import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CardInstance } from '../../engine/types';
import { CardSelectView } from '../CardSelectView';
import {
  canPreviewCardUpgrade,
  RefinePreviewToggle,
  resolveCardForRefinePreview,
} from '../CardView';

describe('refine preview helpers and toggles', () => {
  it('canPreviewCardUpgrade identifies upgradable cards and rejects status, gift, and custom GPT cards', () => {
    expect(canPreviewCardUpgrade({ defId: 'ds_whale_leap' })).toBe(true);
    expect(canPreviewCardUpgrade({ defId: 'rate_limit_block' })).toBe(false);
    expect(canPreviewCardUpgrade({ defId: 'gift_coffee' })).toBe(false);
    expect(
      canPreviewCardUpgrade({
        defId: 'ds_whale_leap',
        customGpt: {
          title: 'Custom',
          cost: 1,
          kind: 'skill',
          target: 'self',
          modules: [],
          starTags: [],
        } as unknown as CardInstance['customGpt'],
      })
    ).toBe(false);
  });

  it('resolveCardForRefinePreview toggles upgraded immutably while preserving instance metadata', () => {
    const base: CardInstance = {
      uid: 'card_1',
      defId: 'ds_whale_leap',
      upgraded: false,
      costDelta: -1,
      affixes: ['affix_mirror'],
    };
    expect(resolveCardForRefinePreview(base, false)).toBe(base);
    const refined = resolveCardForRefinePreview(base, true);
    expect(refined).not.toBe(base);
    expect(refined).toMatchObject({
      uid: 'card_1',
      defId: 'ds_whale_leap',
      upgraded: true,
      costDelta: -1,
      affixes: ['affix_mirror'],
    });
    expect(base.upgraded).toBe(false);
  });

  it('RefinePreviewToggle renders switch semantics, checked state, and label', () => {
    const offHtml = renderToStaticMarkup(
      createElement(RefinePreviewToggle, {
        checked: false,
        onToggle: () => {},
        dataAttr: { 'data-test-refine': 'true' },
      })
    );
    expect(offHtml).toContain('role="switch"');
    expect(offHtml).toContain('aria-checked="false"');
    expect(offHtml).toContain('data-test-refine="true"');
    expect(offHtml).toContain('查看精炼版');

    const onHtml = renderToStaticMarkup(
      createElement(RefinePreviewToggle, {
        checked: true,
        label: 'Refined +',
        onToggle: () => {},
      })
    );
    expect(onHtml).toContain('aria-checked="true"');
    expect(onHtml).toContain('Refined +');
  });

  it('CardSelectView page renders global and per-card refine toggles only for upgradable cards', () => {
    const html = renderToStaticMarkup(
      createElement(CardSelectView, {
        variant: 'page',
        title: '精炼升级',
        subtitle: '选择 1 张牌升级',
        items: [
          { id: 'u1', card: { uid: 'u1', defId: 'ds_whale_leap', upgraded: false } },
          { id: 'u2', card: { uid: 'u2', defId: 'rate_limit_block', upgraded: false } },
        ],
        min: 1,
        max: 1,
        onConfirm: () => {},
        onCancel: () => {},
      })
    );
    expect(html).toContain('data-card-select-refine-all="true"');
    expect(html).toContain('data-card-refine-toggle="u1"');
    expect(html).not.toContain('data-card-refine-toggle="u2"');
  });
});

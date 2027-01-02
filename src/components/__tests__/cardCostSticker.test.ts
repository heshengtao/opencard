import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getUIMessages } from '../../i18n';
import { CardView } from '../CardView';

function renderCard(instance: {
  uid: string;
  defId: string;
  upgraded: boolean;
  tempCostOverride?: number;
  doubleEffect?: boolean;
  forceInnate?: boolean;
  gplFreeFinisher?: boolean;
  isLiveMirror?: boolean;
  tempExhaust?: boolean;
}, effectiveCost?: number): string {
  return renderToStaticMarkup(
    createElement(CardView, {
      instance,
      effectiveCost,
      scale: 1,
      playable: true,
      showKeywords: false,
    })
  );
}

describe('CardView cost modifier stickers & cost badge', () => {
  it('renders emerald discount sticker when cost is below baseCost', () => {
    // ds_whale_leap baseCost = 1 -> override 0 is -1
    const html = renderCard({
      uid: 'd1',
      defId: 'ds_whale_leap',
      upgraded: false,
      tempCostOverride: 0,
    });
    expect(html).toContain('data-card-status="discounted"');
    expect(html).not.toContain('data-card-status="cost_increased"');
    expect(html).toContain('-1 费');
  });

  it('renders crimson cost-increase sticker, badge text and red cost badge when tempCostOverride raises cost', () => {
    const html = renderCard({
      uid: 'u1',
      defId: 'ds_whale_leap',
      upgraded: false,
      tempCostOverride: 3,
    });
    expect(html).toContain('data-card-status="cost_increased"');
    expect(html).not.toContain('data-card-status="discounted"');
    expect(html).toContain('+2 费');
    expect(html).toContain('background-color:#B91C1C');
  });

  it('also reflects effectiveCost increases (e.g. dynamic cost effects) with correct delta', () => {
    const html = renderCard(
      {
        uid: 'u2',
        defId: 'ds_whale_leap',
        upgraded: false,
      },
      2
    );
    expect(html).toContain('data-card-status="cost_increased"');
    expect(html).toContain('+1 费');
  });

  it('shows neither cost sticker when displayCost equals baseCost', () => {
    const html = renderCard({
      uid: 'n1',
      defId: 'ds_whale_leap',
      upgraded: false,
    });
    expect(html).not.toContain('data-card-status="cost_increased"');
    expect(html).not.toContain('data-card-status="discounted"');
  });

  it('renders compact card surcharge tag text and red cost badge when cost is increased', () => {
    const html = renderToStaticMarkup(
      createElement(CardView, {
        instance: {
          uid: 'c_compact',
          defId: 'ds_whale_leap',
          upgraded: false,
          tempCostOverride: 2,
        },
        compact: true,
        playable: true,
      })
    );
    expect(html).toContain('+1 费');
    expect(html).toContain('background-color:#B91C1C');
  });

  it('defines zh & en surcharge copy for badges and hover tooltips', () => {
    const zh = getUIMessages('zh-CN').card;
    expect(zh.stickerSurcharge(2)).toBe('+2 费');
    expect(zh.stickerSurchargeTitle).toBe('已加费');
    expect(zh.stickerSurchargeDesc(1, 3)).toContain('1');
    expect(zh.stickerSurchargeDesc(1, 3)).toContain('3');

    const en = getUIMessages('en').card;
    expect(en.stickerSurcharge(2)).toBe('+2 COST');
    expect(en.stickerSurchargeTitle).toBe('Cost Increased');
    expect(en.stickerSurchargeDesc(1, 3)).toContain('1');
    expect(en.stickerSurchargeDesc(1, 3)).toContain('3');
  });

  it('renders reusable top-right vinyl stickers for doubleEffect, forceInnate, gplFreeFinisher, isLiveMirror, and tempExhaust', () => {
    const dbl = renderCard({ uid: 'fx1', defId: 'ds_whale_leap', upgraded: false, doubleEffect: true });
    expect(dbl).toContain('data-card-status="double_effect"');
    expect(dbl).toContain('×2');

    const compactDbl = renderToStaticMarkup(
      createElement(CardView, {
        instance: { uid: 'fx1c', defId: 'ds_whale_leap', upgraded: false, doubleEffect: true },
        compact: true,
        playable: true,
      })
    );
    expect(compactDbl).toContain('×2');

    const inn = renderCard({ uid: 'fx2', defId: 'ds_whale_leap', upgraded: false, forceInnate: true });
    expect(inn).toContain('data-card-status="innate"');
    expect(inn).toContain('系统');

    const gpl = renderCard({
      uid: 'fx3',
      defId: 'ds_whale_leap',
      upgraded: false,
      gplFreeFinisher: true,
      tempCostOverride: 0,
    });
    expect(gpl).toContain('data-card-status="gpl_finisher"');
    expect(gpl).toContain('0费·限3');
    expect(gpl).not.toContain('data-card-status="discounted"');

    const mir = renderCard({
      uid: 'fx4',
      defId: 'ds_whale_leap',
      upgraded: false,
      isLiveMirror: true,
      tempExhaust: true,
    });
    expect(mir).toContain('data-card-status="live_mirror"');
    expect(mir).toContain('镜像');
    expect(mir).not.toContain('data-card-status="temp_archive"');

    const tmp = renderCard({
      uid: 'fx5',
      defId: 'ds_whale_leap',
      upgraded: false,
      tempExhaust: true,
    });
    expect(tmp).toContain('data-card-status="temp_archive"');
    expect(tmp).toContain('临时');
  });
});

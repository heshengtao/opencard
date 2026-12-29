import { describe, expect, it } from 'vitest';
import {
  computeBattleEnemyLayout,
  computeBattleStageMetrics,
  computeHandFanLayout,
  computeMapScrollTarget,
  computeStableHandVisualTop,
} from '../mobileLayout';

describe('computeBattleStageMetrics', () => {
  it('keeps standard desktop viewports at exact 1:1 scale with no wrapper distortion', () => {
    expect(computeBattleStageMetrics(1440, 900, false)).toEqual({
      scale: 1,
      width: 1440,
      height: 900,
      isScaled: false,
    });
    expect(computeBattleStageMetrics(1280, 720, false)).toEqual({
      scale: 1,
      width: 1280,
      height: 720,
      isScaled: false,
    });
  });

  it('fills phone landscape screen completely with strict uniform scale (no stretching or letterbox)', () => {
    const m = computeBattleStageMetrics(844, 390, false);
    // Reference 1024x720: height limits scale to 390/720
    expect(m.scale).toBeCloseTo(390 / 720, 8);
    expect(m.height).toBeCloseTo(720, 6);
    // Stage layout width scaled by s must equal exact viewport width (fills screen, zero side bars)
    expect(m.width * m.scale).toBeCloseTo(844, 6);
    expect(m.height * m.scale).toBeCloseTo(390, 6);
    expect(m.width).toBeGreaterThanOrEqual(1024);
    expect(m.isScaled).toBe(true);

    const ultraShort = computeBattleStageMetrics(915, 327, false);
    expect(ultraShort.scale).toBeCloseTo(327 / 720, 8);
    expect(ultraShort.width * ultraShort.scale).toBeCloseTo(915, 6);
    expect(ultraShort.height * ultraShort.scale).toBeCloseTo(327, 6);
  });

  it('never wraps compact portrait in a scaled stage', () => {
    expect(computeBattleStageMetrics(390, 844, true)).toEqual({
      scale: 1,
      width: 390,
      height: 844,
      isScaled: false,
    });
  });
});

describe('computeBattleEnemyLayout', () => {
  it('sizes a single enemy above the hand fan with sprite capped at canonical desktop max', () => {
    const box = computeBattleEnemyLayout({
      stageWidth: 1558,
      stageHeight: 720,
      topReservePx: 64,
      handFanTopPx: 495,
      enemyCount: 1,
    });
    expect(box.topPx).toBe(64);
    // band bottom sits above handFanTopPx (495 - 10 gap = 485) -> bottom offset from stage bottom = 720 - 485 = 235
    expect(box.bottomOffsetPx).toBe(235);
    expect(box.spriteMaxH).toBe(205);
    expect(box.colCount).toBe(1);
    expect(box.rowCount).toBe(1);
    expect(box.slotWidthPx).toBeGreaterThanOrEqual(180);
  });

  it('shrinks sprite height so multi-row enemies never exceed the band above hand fan', () => {
    const box = computeBattleEnemyLayout({
      stageWidth: 1024,
      stageHeight: 720,
      topReservePx: 64,
      handFanTopPx: 430,
      enemyCount: 4,
      hasBoss: true,
    });
    expect(box.colCount).toBe(3);
    expect(box.rowCount).toBe(2);
    // bandTop = 64, bandBottomY = 420 -> bandH = 356
    // budget: 2 rows * 112 HUD + 10 gap = 234 -> sprite budget = (356 - 234) / 2 = 61
    expect(box.spriteMaxH).toBe(61);
    // Fixed slot width independent of content (no death relayout jump)
    const widthPx = box.widthPx;
    expect(box.slotWidthPx).toBe(Math.floor((widthPx - (box.colCount - 1) * 12) / box.colCount));
    const bandBottomY = 720 - box.bottomOffsetPx;
    const bandHeight = bandBottomY - box.topPx;
    expect(box.rowCount * 112 + (box.rowCount - 1) * box.rowGapPx + box.rowCount * box.spriteMaxH).toBeLessThanOrEqual(
      bandHeight
    );
  });
});

describe('computeMapScrollTarget', () => {
  it('positions the focus node center at 56% of the scroller height by default', () => {
    // 800 - 0.56*300 = 632 (hand-derived)
    expect(
      computeMapScrollTarget({ nodeContentCenterY: 800, clientHeight: 300, scrollHeight: 1600 })
    ).toBe(632);
  });

  it('clamps to valid [0, maxScroll] bounds and handles short non-scrollable content', () => {
    expect(
      computeMapScrollTarget({ nodeContentCenterY: 60, clientHeight: 300, scrollHeight: 1600 })
    ).toBe(0);
    expect(
      computeMapScrollTarget({ nodeContentCenterY: 1550, clientHeight: 300, scrollHeight: 1600 })
    ).toBe(1300);
    expect(
      computeMapScrollTarget({ nodeContentCenterY: 120, clientHeight: 300, scrollHeight: 200 })
    ).toBe(0);
  });
});

describe('computeStableHandVisualTop', () => {
  it('keeps desktop and landscape enemy bands fixed when hand empties or changes size', () => {
    const viewports = [
      { name: 'desktop 1440x900', layoutW: 1440, layoutH: 900, topReservePx: 66 },
      { name: 'desktop 1024x720', layoutW: 1024, layoutH: 720, topReservePx: 50 },
      { name: 'landscape stage 1558x720', layoutW: 1558, layoutH: 720, topReservePx: 66 },
    ];
    const handBottomPx = 20;

    for (const vp of viewports) {
      const leftReserve = vp.layoutW >= 1280 ? 220 : 180;
      const rightReserve = vp.layoutW >= 1280 ? 345 : 320;
      const fanAvailableW = Math.max(120, vp.layoutW - leftReserve - rightReserve);
      const handBoxH = Math.round(Math.max(200, Math.min(306, vp.layoutH * 0.34)));
      const basePreferredScale =
        vp.layoutW >= 1360 ? 0.67 : vp.layoutW >= 1080 ? 0.58 : 0.48;

      const layoutForCount = (count: number) => {
        const preferredScale =
          vp.layoutW >= 1360 && count >= 7 ? 0.6 : basePreferredScale;
        const fan = computeHandFanLayout({
          count,
          availableWidth: fanAvailableW,
          availableHeight: handBoxH,
          mode: 'desktop',
          preferredScale,
        });
        const stableTop = computeStableHandVisualTop({
          availableWidth: fanAvailableW,
          availableHeight: handBoxH,
          mode: 'desktop',
          preferredScale: basePreferredScale,
          currentVisualTop: fan.visualTopFromBottom,
        });
        const enemy = computeBattleEnemyLayout({
          stageWidth: vp.layoutW,
          stageHeight: vp.layoutH,
          topReservePx: vp.topReservePx,
          handFanTopPx: vp.layoutH - handBottomPx - stableTop,
          enemyCount: 2,
          hudBudgetPx: 124,
        });
        return { fan, stableTop, enemy };
      };

      const five = layoutForCount(5);
      for (const count of [0, 1, 3, 5]) {
        const cur = layoutForCount(count);
        expect(cur.enemy.bottomOffsetPx, `${vp.name} count=${count}`).toBe(
          five.enemy.bottomOffsetPx
        );
        expect(cur.enemy.spriteMaxH, `${vp.name} count=${count}`).toBe(
          five.enemy.spriteMaxH
        );
      }

      for (let count = 0; count <= 10; count++) {
        const cur = layoutForCount(count);
        expect(cur.stableTop, `${vp.name} count=${count}`).toBeGreaterThanOrEqual(
          cur.fan.visualTopFromBottom
        );
        expect(cur.enemy.bottomOffsetPx, `${vp.name} count=${count}`).toBeGreaterThanOrEqual(
          five.enemy.bottomOffsetPx
        );
        expect(cur.enemy.bottomOffsetPx, `${vp.name} count=${count}`).toBeGreaterThan(150);
      }
    }
  });

  it('keeps compact portrait hand anchor fixed across 0, 1, 3, and 5 cards and above every hand size', () => {
    const viewports = [
      { name: 'portrait 360x640', w: 360, h: 640 },
      { name: 'portrait 390x844', w: 390, h: 844 },
    ];

    for (const vp of viewports) {
      const fanAvailableW = Math.max(120, vp.w - 20);
      const handBoxH = Math.round(
        Math.max(150, Math.min(236, vp.h * (vp.h < 700 ? 0.29 : 0.28)))
      );
      const anchorForCount = (count: number) => {
        const fan = computeHandFanLayout({
          count,
          availableWidth: fanAvailableW,
          availableHeight: handBoxH,
          mode: 'compact-portrait',
        });
        const stableTop = computeStableHandVisualTop({
          availableWidth: fanAvailableW,
          availableHeight: handBoxH,
          mode: 'compact-portrait',
          currentVisualTop: fan.visualTopFromBottom,
        });
        return { fan, stableTop };
      };

      const zero = anchorForCount(0);
      for (const count of [1, 3, 5]) {
        expect(zero.stableTop, `${vp.name} count=${count}`).toBe(
          anchorForCount(count).stableTop
        );
      }
      for (let count = 0; count <= 10; count++) {
        const cur = anchorForCount(count);
        expect(cur.stableTop, `${vp.name} count=${count}`).toBeGreaterThanOrEqual(
          cur.fan.visualTopFromBottom
        );
      }
    }
  });
});

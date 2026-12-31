import { describe, expect, it } from 'vitest';
import {
  computeArrowGeometry,
  computeArrowHeadPoints,
  computeCompactEnemyArea,
  computeFitScale,
  computeHandFanLayout,
  getTouchAimPoint,
  pickMagneticEnemy,
  resolveCardRelease,
} from '../mobileLayout';

function rotatedCorners(w: number, h: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [
    [-w / 2, -h],
    [w / 2, -h],
    [-w / 2, 0],
    [w / 2, 0],
  ].map(([lx, ly]) => [lx * cos - ly * sin, lx * sin + ly * cos]);
}

describe('computeHandFanLayout', () => {
  const cases: Array<{
    mode: 'desktop' | 'compact-portrait' | 'compact-landscape';
    w: number;
    h: number;
  }> = [
    { mode: 'compact-portrait', w: 312, h: 178 },
    { mode: 'compact-portrait', w: 336, h: 195 },
    { mode: 'compact-portrait', w: 351, h: 220 },
    { mode: 'compact-portrait', w: 366, h: 275 },
    { mode: 'compact-portrait', w: 406, h: 300 },
    { mode: 'compact-landscape', w: 420, h: 128 },
    { mode: 'compact-landscape', w: 520, h: 165 },
    { mode: 'desktop', w: 760, h: 290 },
  ];

  for (const c of cases) {
    it(`keeps 0..12 rotated cards inside ${c.mode} budget ${c.w}x${c.h}`, () => {
      for (let count = 0; count <= 12; count++) {
        const layout = computeHandFanLayout({
          count,
          availableWidth: c.w,
          availableHeight: c.h,
          mode: c.mode,
        });
        expect(layout.cards).toHaveLength(count);
        expect(layout.boxHeight).toBe(c.h);
        if (count === 0) continue;

        expect(layout.scale).toBeGreaterThanOrEqual(0.22);
        expect(layout.cardWidth).toBeCloseTo(240 * layout.scale, 5);
        expect(layout.cardHeight).toBeCloseTo(356 * layout.scale, 5);

        for (const card of layout.cards) {
          const ax = c.w / 2 + card.x;
          const ay = c.h - card.bottom;
          for (const [dx, dy] of rotatedCorners(layout.cardWidth, layout.cardHeight, card.rotation)) {
            const gx = ax + dx;
            const gy = ay + dy;
            expect(gx).toBeGreaterThanOrEqual(-0.5);
            expect(gx).toBeLessThanOrEqual(c.w + 0.5);
            expect(gy).toBeGreaterThanOrEqual(-0.5);
            expect(gy).toBeLessThanOrEqual(c.h + 0.5);
          }
        }
      }
    });
  }

  it('reports exact visualTopFromBottom matching the highest rotated resting card top above fan bottom', () => {
    expect(computeHandFanLayout({ count: 0, availableWidth: 340, availableHeight: 200, mode: 'compact-portrait' }).visualTopFromBottom).toBe(0);
    for (const c of cases) {
      for (const count of [1, 2, 3, 5, 8, 12]) {
        const layout = computeHandFanLayout({
          count,
          availableWidth: c.w,
          availableHeight: c.h,
          mode: c.mode,
        });
        const expectedMax = Math.max(
          ...layout.cards.map((card) => {
            const topRel = Math.min(
              ...rotatedCorners(layout.cardWidth, layout.cardHeight, card.rotation).map(([, dy]) => dy)
            );
            return card.bottom - topRel;
          })
        );
        expect(layout.visualTopFromBottom).toBeCloseTo(expectedMax, 4);
        expect(layout.visualTopFromBottom).toBeGreaterThan(layout.cardHeight * 0.7);
        expect(layout.visualTopFromBottom).toBeLessThanOrEqual(c.h + 0.5);
      }
    }
  });

  it('shrinks large hands and preserves tappable visible steps instead of stacking full-size cards', () => {
    for (const [w, h] of [
      [336, 185],
      [351, 193],
      [410, 236],
    ]) {
      const ten = computeHandFanLayout({
        count: 10,
        availableWidth: w,
        availableHeight: h,
        mode: 'compact-portrait',
      });
      expect(ten.scale).toBeLessThan(0.4);
      expect(ten.stepX).toBeGreaterThanOrEqual(26);
      const three = computeHandFanLayout({
        count: 3,
        availableWidth: w,
        availableHeight: h,
        mode: 'compact-portrait',
      });
      expect(ten.scale).toBeLessThan(three.scale * 0.75);
    }
  });

  it('keeps three-card portrait hands large and evenly fanned rather than tiny or vertically stacked', () => {
    const layout = computeHandFanLayout({
      count: 3,
      availableWidth: 351,
      availableHeight: 220,
      mode: 'compact-portrait',
    });
    expect(layout.scale).toBeGreaterThanOrEqual(0.42);
    expect(layout.cards[0].x).toBeLessThan(layout.cards[1].x);
    expect(layout.cards[1].x).toBeLessThan(layout.cards[2].x);
  });
});

describe('card release rules', () => {
  it('never lets a targeted card fall back to an arbitrary first enemy', () => {
    expect(
      resolveCardRelease({
        target: 'enemy',
        playable: true,
        inCastZone: true,
        targetEnemyUid: null,
      })
    ).toEqual({ play: false });

    expect(
      resolveCardRelease({
        target: 'enemy',
        playable: true,
        inCastZone: false,
        targetEnemyUid: 'enemy-2',
      })
    ).toEqual({ play: true, targetEnemyUid: 'enemy-2' });
  });

  it('uses one shared cast-zone rule for non-targeted cards', () => {
    expect(
      resolveCardRelease({
        target: 'all_enemies',
        playable: true,
        inCastZone: true,
        targetEnemyUid: null,
      })
    ).toEqual({ play: true });

    expect(
      resolveCardRelease({
        target: 'self',
        playable: true,
        inCastZone: false,
        targetEnemyUid: null,
      })
    ).toEqual({ play: false });

    expect(
      resolveCardRelease({
        target: 'self',
        playable: false,
        inCastZone: true,
        targetEnemyUid: null,
      })
    ).toEqual({ play: false });
  });

  it('requires an explicit target or explicit arena confirmation before playing', () => {
    expect(
      resolveCardRelease({
        target: 'enemy',
        playable: true,
        inCastZone: false,
        targetEnemyUid: 'enemy-3',
      })
    ).toEqual({ play: true, targetEnemyUid: 'enemy-3' });

    expect(
      resolveCardRelease({
        target: 'self',
        playable: true,
        inCastZone: true,
        targetEnemyUid: null,
      })
    ).toEqual({ play: true });

    expect(
      resolveCardRelease({
        target: 'self',
        playable: true,
        inCastZone: false,
        targetEnemyUid: null,
      })
    ).toEqual({ play: false });
  });

  it('requires an explicit P-slot for co-op ally cards and never falls back to another teammate', () => {
    expect(
      resolveCardRelease({
        target: 'ally',
        playable: true,
        inCastZone: true,
        targetEnemyUid: null,
        targetAllySlot: null,
      })
    ).toEqual({ play: false });

    expect(
      resolveCardRelease({
        target: 'ally',
        playable: true,
        inCastZone: false,
        targetEnemyUid: null,
        targetAllySlot: 2,
      })
    ).toEqual({ play: true, targetAllySlot: 2 });

    // Whole-team cards still use the shared arena cast-zone rule.
    expect(
      resolveCardRelease({
        target: 'allies',
        playable: true,
        inCastZone: true,
        targetEnemyUid: null,
      })
    ).toEqual({ play: true });
  });
});

describe('touch aim, magnetic targeting, arrow and fit geometry', () => {
  it('lifts touch aim above the fingertip but leaves mouse and pen coordinates exact', () => {
    expect(getTouchAimPoint(120, 400, 'touch')).toEqual({ x: 120, y: 348 });
    expect(getTouchAimPoint(120, 400, 'mouse')).toEqual({ x: 120, y: 400 });
    expect(getTouchAimPoint(120, 400, 'pen')).toEqual({ x: 120, y: 400 });
  });

  it('resolves direct hits first and magnetic near-misses without selecting dead enemies', () => {
    const rects = [
      { uid: 'dead', left: 100, top: 100, right: 170, bottom: 220, alive: false },
      { uid: 'left', left: 30, top: 90, right: 110, bottom: 230, alive: true },
      { uid: 'right', left: 220, top: 90, right: 300, bottom: 230, alive: true },
    ];
    expect(pickMagneticEnemy({ x: 60, y: 150 }, rects, 44)).toBe('left');
    expect(pickMagneticEnemy({ x: 128, y: 150 }, rects, 44)).toBe('left');
    expect(pickMagneticEnemy({ x: 196, y: 150 }, rects, 44)).toBe('right');
    expect(pickMagneticEnemy({ x: 180, y: 20 }, rects, 44)).toBeNull();
    expect(pickMagneticEnemy({ x: 120, y: 150 }, [rects[0]], 60)).toBeNull();
  });

  it('starts the arrow at card top center and bounds curve height on short drags', () => {
    const g = computeArrowGeometry(
      { x: 100, y: 500, width: 100, height: 150 },
      { x: 180, y: 200 }
    );
    expect(g.startX).toBe(150);
    expect(g.startY).toBe(500);
    expect(g.endX).toBe(180);
    expect(g.endY).toBe(200);
    expect(g.ctrlX).toBe(165);
    expect(g.ctrlY).toBeLessThan(200);
    expect(g.ctrlY).toBeGreaterThanOrEqual(200 - 96);

    const short = computeArrowGeometry({ x: 100, y: 200, width: 100, height: 150 }, { x: 110, y: 150 });
    expect(Math.abs(short.ctrlY - Math.min(short.startY, short.endY))).toBeLessThanOrEqual(96);
  });

  it('builds a compact arrowhead pointing along the end tangent toward the target', () => {
    const geo = computeArrowGeometry({ x: 100, y: 500, width: 100, height: 150 }, { x: 200, y: 200 });
    const pts = computeArrowHeadPoints(geo).map((p) => p);
    expect(pts).toHaveLength(3);
    const [tip, left, right] = pts;
    expect(tip).toEqual({ x: 200, y: 200 });
    // Base midpoint lies behind tip along the curve tangent.
    const midX = (left.x + right.x) / 2;
    const midY = (left.y + right.y) / 2;
    const dx = geo.endX - geo.ctrlX;
    const dy = geo.endY - geo.ctrlY;
    const len = Math.hypot(dx, dy);
    const backX = tip.x - midX;
    const backY = tip.y - midY;
    expect((backX * dx + backY * dy) / len).toBeGreaterThan(12);
    expect(Math.hypot(left.x - right.x, left.y - right.y)).toBeLessThanOrEqual(15);
  });

  it('computes bounded uniform fit scale without stretching', () => {
    expect(computeFitScale(180, 100, 360, 200)).toBe(0.5);
    expect(computeFitScale(720, 500, 360, 200)).toBe(1);
    expect(computeFitScale(200, 100, 360, 400)).toBe(0.25);
    expect(computeFitScale(0, 100, 360, 200)).toBe(1);
  });

  it('keeps the portrait enemy intent chrome below the relic rail and the enemy area above the HUD', () => {
    for (const viewportH of [640, 667, 844, 932]) {
      const area = computeCompactEnemyArea({
        viewportH,
        hudBottomOffsetPx: viewportH < 700 ? 250 : 278,
        hudStripHeightPx: 72,
      });
      // Enemy intent badge (96px chrome) starts at or below the rail bottom + 4px.
      expect(area.topPx).toBeGreaterThanOrEqual(82);
      expect(area.bottomOffsetPx + area.areaPx).toBeLessThanOrEqual(viewportH - area.topPx);
      expect(area.spriteCapPx).toBeGreaterThanOrEqual(78);
      // Enemies stay close to the HUD instead of floating high up the screen.
      expect(area.gapPx).toBeGreaterThanOrEqual(16);
      expect(area.gapPx).toBeLessThanOrEqual(40);
    }
  });
});

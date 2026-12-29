import { describe, expect, it } from 'vitest';
import {
  canConfirmSelection,
  computeBalancedCardLayout,
  normalizeSelectionBounds,
  partitionBalancedRowCounts,
  pruneSelectionToAvailable,
  splitIntoBalancedRows,
  toggleSelectionId,
} from '../cardSelection';

describe('card selection rules', () => {
  it('replaces selection on single-select (max=1) and toggles selected off, gating confirm on min=1', () => {
    const bounds = normalizeSelectionBounds({ min: 1, max: 1 });
    expect(toggleSelectionId([], 'a', bounds)).toEqual(['a']);
    expect(toggleSelectionId(['a'], 'b', bounds)).toEqual(['b']);
    expect(toggleSelectionId(['b'], 'b', bounds)).toEqual([]);
    expect(canConfirmSelection(0, bounds)).toBe(false);
    expect(canConfirmSelection(1, bounds)).toBe(true);
    expect(canConfirmSelection(2, bounds)).toBe(false);
  });

  it('caps multi-select additions at max while allowing deselection down to zero and gates confirm on min', () => {
    const bounds = normalizeSelectionBounds({ min: 2, max: 3 });
    let s: string[] = [];
    for (const id of ['a', 'b', 'c', 'd']) s = toggleSelectionId(s, id, bounds);
    expect(s).toEqual(['a', 'b', 'c']);
    expect(toggleSelectionId(s, 'b', bounds)).toEqual(['a', 'c']);
    expect(canConfirmSelection(1, bounds)).toBe(false);
    expect(canConfirmSelection(2, bounds)).toBe(true);
    expect(canConfirmSelection(3, bounds)).toBe(true);
  });

  it('normalizes min/max integers and clamps min into [0, max]', () => {
    expect(normalizeSelectionBounds({ min: -3, max: 4 })).toEqual({ min: 0, max: 4 });
    expect(normalizeSelectionBounds({ min: 9, max: 2.7 })).toEqual({ min: 2, max: 2 });
    expect(normalizeSelectionBounds({ max: 5 })).toEqual({ min: 0, max: 5 });
  });

  it('prunes stale unavailable ids preserving order and slices to max', () => {
    const bounds = normalizeSelectionBounds({ min: 1, max: 2 });
    expect(pruneSelectionToAvailable(['gone', 'b', 'c', 'a'], ['a', 'b', 'c'], bounds)).toEqual(['b', 'c']);
  });
});

describe('balanced card-row layout', () => {
  it('partitions counts evenly under portrait cap=3 (3, 2+2, 3+2, 3+3, 3+2+2, 3+3+2, 3+3+3)', () => {
    expect(partitionBalancedRowCounts(0, 3)).toEqual([]);
    expect(partitionBalancedRowCounts(1, 3)).toEqual([1]);
    expect(partitionBalancedRowCounts(2, 3)).toEqual([2]);
    expect(partitionBalancedRowCounts(3, 3)).toEqual([3]);
    expect(partitionBalancedRowCounts(4, 3)).toEqual([2, 2]);
    expect(partitionBalancedRowCounts(5, 3)).toEqual([3, 2]);
    expect(partitionBalancedRowCounts(6, 3)).toEqual([3, 3]);
    expect(partitionBalancedRowCounts(7, 3)).toEqual([3, 2, 2]);
    expect(partitionBalancedRowCounts(8, 3)).toEqual([3, 3, 2]);
    expect(partitionBalancedRowCounts(9, 3)).toEqual([3, 3, 3]);
    expect(partitionBalancedRowCounts(10, 3)).toEqual([3, 3, 2, 2]);
    expect(splitIntoBalancedRows([1, 2, 3, 4, 5, 6, 7], [3, 2, 2])).toEqual([
      [1, 2, 3],
      [4, 5],
      [6, 7],
    ]);
  });

  it('keeps 4 cards on a single row across wide desktop and landscape viewports', () => {
    const d1440 = computeBalancedCardLayout({
      count: 4,
      availableWidth: 1376,
      availableHeight: 680,
      isPortrait: false,
      maxColsWide: 5,
    });
    expect(d1440.rowCounts).toEqual([4]);
    expect(d1440.scale).toBeGreaterThanOrEqual(0.9);

    const d1024 = computeBalancedCardLayout({
      count: 4,
      availableWidth: 960,
      availableHeight: 520,
      isPortrait: false,
      maxColsWide: 5,
    });
    expect(d1024.rowCounts).toEqual([4]);

    const l844 = computeBalancedCardLayout({
      count: 4,
      availableWidth: 816,
      availableHeight: 280,
      isPortrait: false,
      isShortLandscape: true,
      maxColsWide: 5,
    });
    expect(l844.rowCounts).toEqual([4]);

    const l667 = computeBalancedCardLayout({
      count: 4,
      availableWidth: 639,
      availableHeight: 265,
      isPortrait: false,
      isShortLandscape: true,
      maxColsWide: 5,
    });
    expect(l667.rowCounts).toEqual([4]);
  });

  it('balances multi-row layouts on portrait (360/390) and landscape (844) without overflow', () => {
    for (const [w, h] of [[360, 440], [390, 560]]) {
      const expectMap: Record<number, number[]> = {
        3: [3],
        4: [2, 2],
        5: [3, 2],
        6: [3, 3],
        7: [3, 2, 2],
        8: [3, 3, 2],
      };
      for (const [cntStr, expected] of Object.entries(expectMap)) {
        const cnt = Number(cntStr);
        const layout = computeBalancedCardLayout({
          count: cnt,
          availableWidth: w - 20,
          availableHeight: h,
          isPortrait: true,
          maxColsPortrait: 3,
        });
        expect(layout.rowCounts, `portrait ${w}x${h} count=${cnt}`).toEqual(expected);
        const maxInRow = Math.max(...layout.rowCounts);
        expect(maxInRow * layout.cardW + (maxInRow - 1) * layout.colGap).toBeLessThanOrEqual(w - 18);
      }
    }

    const land7 = computeBalancedCardLayout({
      count: 7,
      availableWidth: 796,
      availableHeight: 260,
      isPortrait: false,
      isShortLandscape: true,
      maxColsWide: 6,
    });
    expect(land7.rowCounts).toEqual([4, 3]);
    const land8 = computeBalancedCardLayout({
      count: 8,
      availableWidth: 796,
      availableHeight: 260,
      isPortrait: false,
      isShortLandscape: true,
      maxColsWide: 6,
    });
    expect(land8.rowCounts).toEqual([4, 4]);
  });
});

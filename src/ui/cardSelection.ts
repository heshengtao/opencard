/**
 * Pure card-selection rules shared by the full-screen card select page and the
 * battle overlay picker. `max === 1` behaves as radio-style single selection
 * (clicking another id replaces the selection; clicking the selected id clears it).
 * Multi-select appends up to `max` and deselects freely; Confirm is gated by min/max.
 */
export interface SelectionBounds {
  min: number;
  max: number;
}

export function normalizeSelectionBounds(input: { min?: number; max: number }): SelectionBounds {
  const rawMax = Number.isFinite(input.max) ? Math.floor(input.max) : 0;
  const max = Math.max(0, rawMax);
  const rawMin = input.min === undefined || !Number.isFinite(input.min) ? 0 : Math.floor(input.min);
  const min = Math.max(0, Math.min(max, rawMin));
  return { min, max };
}

export function toggleSelectionId(
  selected: string[],
  id: string,
  bounds: SelectionBounds
): string[] {
  const idx = selected.indexOf(id);
  if (idx >= 0) {
    return selected.filter((_, i) => i !== idx);
  }
  if (bounds.max <= 1) {
    return bounds.max === 1 ? [id] : [];
  }
  if (selected.length >= bounds.max) return selected;
  return [...selected, id];
}

export function canConfirmSelection(selectedCount: number, bounds: SelectionBounds): boolean {
  return selectedCount >= bounds.min && selectedCount <= bounds.max;
}

export function pruneSelectionToAvailable(
  selected: string[],
  availableIds: string[],
  bounds: SelectionBounds
): string[] {
  const available = new Set(availableIds);
  const kept = selected.filter((id) => available.has(id));
  return bounds.max >= 0 ? kept.slice(0, bounds.max) : kept;
}

const CARD_LAYOUT_W = 240;
const CARD_LAYOUT_H = 356;

/**
 * Splits `count` cards across the minimum number of rows under `maxPerRow` so rows stay
 * balanced and aesthetically pleasing (e.g. cap 3: 3->[3], 4->[2,2], 5->[3,2], 6->[3,3],
 * 7->[3,2,2], 8->[3,3,2], 9->[3,3,3]).
 */
export function partitionBalancedRowCounts(count: number, maxPerRow: number): number[] {
  const n = Math.max(0, Math.floor(count));
  if (n === 0) return [];
  const cap = Math.max(1, Math.floor(maxPerRow));
  const rows = Math.ceil(n / cap);
  const base = Math.floor(n / rows);
  const rem = n % rows;
  return Array.from({ length: rows }, (_, i) => base + (i < rem ? 1 : 0));
}

export function splitIntoBalancedRows<T>(items: T[], rowCounts: number[]): T[][] {
  const rows: T[][] = [];
  let cursor = 0;
  for (const rc of rowCounts) {
    if (rc <= 0 || cursor >= items.length) continue;
    rows.push(items.slice(cursor, cursor + rc));
    cursor += rc;
  }
  return rows;
}

export interface BalancedCardLayoutInput {
  count: number;
  availableWidth: number;
  availableHeight: number;
  isPortrait: boolean;
  isShortLandscape?: boolean;
  maxColsPortrait?: number;
  maxColsWide?: number;
  minScale?: number;
  maxScale?: number;
  preferredMinScale?: number;
  colGap?: number;
  rowGap?: number;
  /** Extra non-card vertical height per row (e.g. pick buttons under each card on mobile). */
  extraRowHeight?: number;
}

export interface BalancedCardLayout {
  rowCounts: number[];
  scale: number;
  cardW: number;
  cardH: number;
  colGap: number;
  rowGap: number;
}

/**
 * Computes balanced card rows and uniform CardView scale that fit within both
 * width and (when finite) height across desktop, mobile portrait, and mobile landscape.
 */
export function computeBalancedCardLayout(input: BalancedCardLayoutInput): BalancedCardLayout {
  const count = Math.max(0, Math.floor(input.count));
  const availW = Math.max(120, input.availableWidth);
  const availH = Number.isFinite(input.availableHeight)
    ? Math.max(80, input.availableHeight)
    : Infinity;
  const colGap = input.colGap ?? (input.isPortrait ? 8 : input.isShortLandscape ? 12 : 22);
  const rowGap = input.rowGap ?? (input.isPortrait ? 12 : input.isShortLandscape ? 10 : 18);
  const extraRowH = input.extraRowHeight ?? 0;
  const minScale = input.minScale ?? 0.24;
  const maxScale =
    input.maxScale ?? (input.isPortrait ? 0.62 : input.isShortLandscape ? 0.86 : 0.96);

  if (count === 0) {
    return {
      rowCounts: [],
      scale: minScale,
      cardW: Math.floor(CARD_LAYOUT_W * minScale),
      cardH: Math.floor(CARD_LAYOUT_H * minScale),
      colGap,
      rowGap,
    };
  }

  let maxPerRow: number;
  if (input.isPortrait) {
    const portraitCap = input.maxColsPortrait ?? 3;
    maxPerRow = Math.max(1, availW < 250 ? Math.min(2, portraitCap) : portraitCap);
  } else {
    const wideCap = input.maxColsWide ?? 6;
    const targetMinScale = input.preferredMinScale ?? (input.isShortLandscape ? 0.44 : 0.64);
    const fitCols = Math.max(
      3,
      Math.floor((availW + colGap) / (CARD_LAYOUT_W * targetMinScale + colGap))
    );
    maxPerRow = Math.max(1, Math.min(wideCap, fitCols));
  }

  const rowCounts = partitionBalancedRowCounts(count, maxPerRow);
  const maxInRow = Math.max(1, ...rowCounts);
  const rowCount = rowCounts.length;

  const scaleFromW = (availW - colGap * (maxInRow - 1)) / (maxInRow * CARD_LAYOUT_W);
  const scaleFromH = Number.isFinite(availH)
    ? (availH - rowGap * (rowCount - 1) - extraRowH * rowCount) / (rowCount * CARD_LAYOUT_H)
    : maxScale;

  const rawScale = Math.min(maxScale, scaleFromW, scaleFromH);
  const scale = Math.max(minScale, rawScale);

  return {
    rowCounts,
    scale,
    cardW: Math.floor(CARD_LAYOUT_W * scale),
    cardH: Math.floor(CARD_LAYOUT_H * scale),
    colGap,
    rowGap,
  };
}

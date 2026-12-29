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

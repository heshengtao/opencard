import type {
  ActNumber,
  ArtMotif,
  CardKind,
  CardRarity,
  CardTarget,
  CharacterId,
  EnemyDef,
  EnemyIntent,
  EventChoice,
  EventMiniGameKind,
  EventStage,
  RelicDef,
  RelicRarity,
} from '../engine/types';

export interface StudioCardSpec {
  id: string;
  name: string;
  cost: number;
  kind: CardKind;
  rarity: CardRarity;
  target: CardTarget;
  owner: CharacterId | 'neutral';
  artMotif: ArtMotif;
  description: string;
  exhaust: boolean;
  retain: boolean;
  innate?: boolean;
  unplayable: boolean;
  starter: boolean;
  isToken: boolean;
  upgradeName: string;
  upgradeCost: number | null;
  upgradeDescription: string;
  designerNote: string;
  isDraft?: boolean;
}

export interface StudioKeywordSpec {
  id: string;
  term: string;
  en: string;
  owner: CharacterId | 'neutral';
  colorLight: string;
  description: string;
  designerNote: string;
  isDraft?: boolean;
}

export interface StudioRelicSpec {
  id: string;
  name: string;
  description: string;
  rarity: RelicRarity;
  motif: RelicDef['motif'];
  owner: CharacterId | 'neutral';
  designerNote: string;
  isDraft?: boolean;
}

export interface StudioEnemySpec {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  tier: EnemyDef['tier'];
  sprite: string;
  arenaBg: string;
  motif: EnemyDef['motif'];
  intents: EnemyIntent[];
  designerNote: string;
  isDraft?: boolean;
}

export interface StudioEventSpec {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  accentColor: string;
  backdrop: string;
  body: string;
  choices: EventChoice[];
  chainOnly?: boolean;
  chainSeries?: string;
  chainChapter?: number;
  minAct?: ActNumber;
  miniGame?: EventMiniGameKind;
  stages?: Record<string, EventStage>;
  designerNote: string;
  isDraft?: boolean;
}

export interface SavedSpecPayload {
  schemaVersion: 3 | 4;
  mode?: 'delta';
  updatedAt?: string;
  cards: StudioCardSpec[];
  keywords: StudioKeywordSpec[];
  relics: StudioRelicSpec[];
  enemies: StudioEnemySpec[];
  events: StudioEventSpec[];
  pendingSync: {
    modifiedCardIds: string[];
    addedCardIds: string[];
    modifiedKeywordIds: string[];
    addedKeywordIds: string[];
    modifiedRelicIds: string[];
    addedRelicIds: string[];
    modifiedEnemyIds: string[];
    addedEnemyIds: string[];
    modifiedEventIds: string[];
    addedEventIds: string[];
  };
}

export interface StudioBaselines {
  cards: StudioCardSpec[];
  keywords: StudioKeywordSpec[];
  relics: StudioRelicSpec[];
  enemies: StudioEnemySpec[];
  events: StudioEventSpec[];
}

export interface ReconcileResult extends StudioBaselines {
  reconciledCount: number;
  needsRewrite: boolean;
}

/**
 * Normalizes text for Studio diff checks:
 * - trims ends & collapses repeated whitespace
 * - ignores spacing strictly between CJK characters and ASCII alphanumerics
 *   (so e.g. `"造成X点伤害"` and `"造成 X 点伤害"` never cause false pending syncs)
 */
export function normalizeStudioText(text: string): string {
  return (text ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/([\u4e00-\u9fff])\s+([A-Za-z0-9])/g, '$1$2')
    .replace(/([A-Za-z0-9])\s+([\u4e00-\u9fff])/g, '$1$2');
}

function sameText(a: string | undefined, b: string | undefined): boolean {
  return normalizeStudioText(a ?? '') === normalizeStudioText(b ?? '');
}

export function isCardModified(
  spec: StudioCardSpec,
  baselineMap: Map<string, StudioCardSpec>
): boolean {
  const base = baselineMap.get(spec.id);
  if (!base) return true;
  return (
    !sameText(spec.name, base.name) ||
    spec.cost !== base.cost ||
    spec.kind !== base.kind ||
    spec.rarity !== base.rarity ||
    spec.target !== base.target ||
    spec.owner !== base.owner ||
    spec.artMotif !== base.artMotif ||
    !sameText(spec.description, base.description) ||
    spec.exhaust !== base.exhaust ||
    spec.retain !== base.retain ||
    Boolean(spec.innate) !== Boolean(base.innate) ||
    !sameText(spec.upgradeName, base.upgradeName) ||
    spec.upgradeCost !== base.upgradeCost ||
    !sameText(spec.upgradeDescription, base.upgradeDescription) ||
    spec.designerNote.trim() !== ''
  );
}

export function isKeywordModified(
  spec: StudioKeywordSpec,
  baselineMap: Map<string, StudioKeywordSpec>
): boolean {
  const base = baselineMap.get(spec.id);
  if (!base) return true;
  return (
    !sameText(spec.term, base.term) ||
    !sameText(spec.en, base.en) ||
    spec.owner !== base.owner ||
    !sameText(spec.description, base.description) ||
    spec.designerNote.trim() !== ''
  );
}

export function isRelicModified(
  spec: StudioRelicSpec,
  baselineMap: Map<string, StudioRelicSpec>
): boolean {
  const base = baselineMap.get(spec.id);
  if (!base) return true;
  return (
    !sameText(spec.name, base.name) ||
    !sameText(spec.description, base.description) ||
    spec.rarity !== base.rarity ||
    spec.motif !== base.motif ||
    spec.owner !== base.owner ||
    spec.designerNote.trim() !== ''
  );
}

export function isEnemyModified(
  spec: StudioEnemySpec,
  baseMap: Map<string, StudioEnemySpec>
): boolean {
  const base = baseMap.get(spec.id);
  if (!base) return true;
  return (
    !sameText(spec.name, base.name) ||
    !sameText(spec.title, base.title) ||
    spec.maxHp !== base.maxHp ||
    spec.tier !== base.tier ||
    spec.sprite !== base.sprite ||
    spec.arenaBg !== base.arenaBg ||
    JSON.stringify(spec.intents) !== JSON.stringify(base.intents) ||
    spec.designerNote.trim() !== ''
  );
}

export function isEventModified(
  spec: StudioEventSpec,
  baseMap: Map<string, StudioEventSpec>
): boolean {
  const base = baseMap.get(spec.id);
  if (!base) return true;
  return (
    !sameText(spec.title, base.title) ||
    !sameText(spec.subtitle, base.subtitle) ||
    !sameText(spec.code, base.code) ||
    spec.accentColor !== base.accentColor ||
    spec.backdrop !== base.backdrop ||
    !sameText(spec.body, base.body) ||
    JSON.stringify(spec.choices) !== JSON.stringify(base.choices) ||
    spec.designerNote.trim() !== ''
  );
}

function reconcileCollection<T extends { id: string; designerNote?: string; isDraft?: boolean }>(
  baselineItems: T[],
  savedItems: T[] | undefined,
  pendingIds: string[] | undefined,
  isDelta: boolean,
  isModified: (spec: T, baseMap: Map<string, T>) => boolean,
  mergeOverlay?: (base: T, saved: T) => T
): { items: T[]; reconciled: number } {
  const baseMap = new Map(baselineItems.map((b) => [b.id, b]));
  const savedMap = new Map((savedItems ?? []).map((s) => [s.id, s]));
  const pendingSet = new Set(pendingIds ?? []);
  let reconciled = 0;

  const items = baselineItems.map((base) => {
    const saved = savedMap.get(base.id);
    if (!saved) return base;
    const isCandidate =
      isDelta || pendingSet.has(base.id) || (saved.designerNote ?? '').trim() !== '';
    if (!isCandidate) return base;
    const merged = mergeOverlay ? mergeOverlay(base, saved) : { ...base, ...saved };
    if (!isModified(merged, baseMap)) {
      reconciled += 1;
      return base;
    }
    return merged;
  });

  for (const saved of savedItems ?? []) {
    if (!baseMap.has(saved.id)) {
      items.push({ ...saved, isDraft: true });
    }
  }

  return { items, reconciled };
}

/**
 * Reconciles a saved Studio spec (`design/content-spec.json`) against live engine baselines.
 * - Live engine code is ALWAYS the single source of truth.
 * - Overrides that already match live code (ignoring CJK/ASCII spacing) are automatically dropped.
 * - Supports seamless migration from legacy full-snapshot `schemaVersion: 3` files.
 */
export function reconcileSpecWithBaselines(
  saved: Partial<SavedSpecPayload>,
  baselines: StudioBaselines
): ReconcileResult {
  const isDelta = saved.schemaVersion === 4 || saved.mode === 'delta';

  const cardRes = reconcileCollection(
    baselines.cards,
    saved.cards,
    saved.pendingSync?.modifiedCardIds,
    isDelta,
    isCardModified
  );
  const kwRes = reconcileCollection(
    baselines.keywords,
    saved.keywords,
    saved.pendingSync?.modifiedKeywordIds,
    isDelta,
    isKeywordModified
  );
  const relicRes = reconcileCollection(
    baselines.relics,
    saved.relics,
    saved.pendingSync?.modifiedRelicIds,
    isDelta,
    isRelicModified,
    (base, s) => ({ ...base, ...s, rarity: s.rarity ?? base.rarity })
  );
  const enemyRes = reconcileCollection(
    baselines.enemies,
    saved.enemies,
    saved.pendingSync?.modifiedEnemyIds,
    isDelta,
    isEnemyModified
  );
  const eventRes = reconcileCollection(
    baselines.events,
    saved.events,
    saved.pendingSync?.modifiedEventIds,
    isDelta,
    isEventModified,
    (base, s) => ({
      ...base,
      ...s,
      chainOnly: base.chainOnly,
      chainSeries: base.chainSeries,
      chainChapter: base.chainChapter,
      minAct: base.minAct,
      miniGame: base.miniGame,
      stages: base.stages,
    })
  );

  const reconciledCount =
    cardRes.reconciled +
    kwRes.reconciled +
    relicRes.reconciled +
    enemyRes.reconciled +
    eventRes.reconciled;

  return {
    cards: cardRes.items,
    keywords: kwRes.items,
    relics: relicRes.items,
    enemies: enemyRes.items,
    events: eventRes.items,
    reconciledCount,
    needsRewrite: !isDelta || reconciledCount > 0,
  };
}

/**
 * Builds a compact v4 delta payload containing ONLY modified overrides and custom drafts.
 */
export function buildDeltaSpecPayload(
  current: StudioBaselines,
  baselines: StudioBaselines
): SavedSpecPayload {
  const baseCardMap = new Map(baselines.cards.map((c) => [c.id, c]));
  const baseKwMap = new Map(baselines.keywords.map((k) => [k.id, k]));
  const baseRelicMap = new Map(baselines.relics.map((r) => [r.id, r]));
  const baseEnemyMap = new Map(baselines.enemies.map((e) => [e.id, e]));
  const baseEventMap = new Map(baselines.events.map((e) => [e.id, e]));

  const deltaCards = current.cards.filter((c) => isCardModified(c, baseCardMap));
  const deltaKws = current.keywords.filter((k) => isKeywordModified(k, baseKwMap));
  const deltaRelics = current.relics.filter((r) => isRelicModified(r, baseRelicMap));
  const deltaEnemies = current.enemies.filter((e) => isEnemyModified(e, baseEnemyMap));
  const deltaEvents = current.events.filter((e) => isEventModified(e, baseEventMap));

  return {
    schemaVersion: 4,
    mode: 'delta',
    cards: deltaCards,
    keywords: deltaKws,
    relics: deltaRelics,
    enemies: deltaEnemies,
    events: deltaEvents,
    pendingSync: {
      modifiedCardIds: deltaCards.filter((c) => !c.isDraft).map((c) => c.id),
      addedCardIds: deltaCards.filter((c) => c.isDraft).map((c) => c.id),
      modifiedKeywordIds: deltaKws.filter((k) => !k.isDraft).map((k) => k.id),
      addedKeywordIds: deltaKws.filter((k) => k.isDraft).map((k) => k.id),
      modifiedRelicIds: deltaRelics.filter((r) => !r.isDraft).map((r) => r.id),
      addedRelicIds: deltaRelics.filter((r) => r.isDraft).map((r) => r.id),
      modifiedEnemyIds: deltaEnemies.filter((e) => !e.isDraft).map((e) => e.id),
      addedEnemyIds: deltaEnemies.filter((e) => e.isDraft).map((e) => e.id),
      modifiedEventIds: deltaEvents.filter((e) => !e.isDraft).map((e) => e.id),
      addedEventIds: deltaEvents.filter((e) => e.isDraft).map((e) => e.id),
    },
  };
}

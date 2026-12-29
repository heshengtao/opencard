# Card Selection Page & Overlay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Camp/Shop card-selection modals with a Reward-styled full-screen selection page (select → Confirm / Cancel → return to origin) and restyle battle hand-archiving choice as a Reward-styled translucent overlay over the visible battle.

**Architecture:** Pure selection reducer helpers in `src/ui/cardSelection.ts` drive a single reusable `CardSelectView` (`src/components/CardSelectView.tsx`) supporting `variant: 'page' | 'overlay'`. Camp and Shop swap their own render output to the page while keeping `run.phase` unchanged (local component state only, so nothing transient enters saves or co-op node sync); Battle renders the overlay layer on top of the mounted battle screen and resolves `pendingHandChoice` on Confirm (`selectedIds`) or Cancel (`[]`).

**Tech Stack:** React 19, TypeScript (`noUnusedLocals: true`, `noUnusedParameters: true`), Tailwind CSS v4, `ArkFrame`, `CardView`, Vitest, Playwright Core E2E.

## Global Constraints

- Scope: only Camp upgrade / prune / LoRA draft, Shop purge, and battle `pendingHandChoice`. Event random effects and inspect-only `DeckModal` stay unchanged. `RewardModal.tsx` stays untouched.
- Selected cards NEVER show top-left square number badges (`1`, `2`, etc.); they use yellow corner brackets + lift + a small top-right check badge. Card cost squares stay native.
- Confirm calls engine callbacks once and only when `min <= selectedCount <= max`. Cancel never calls deck/HP/gold-mutating engine callbacks for page mode (for battle overlay, Cancel resolves pending choice with `[]` i.e. no archive, because source card is already played).
- Preserve existing uncommitted edits in `src/components/SettingsModal.tsx` and unrelated uncommitted keys in `src/i18n/ui.ts`; do not touch `design/gpt-design.md` or `dsh-image-gen/`.
- No commits during execution (user has not requested push on this feature yet); leave a clean reviewable diff containing only this feature plus the pre-existing SettingsModal work.

## File Map

- Create `src/ui/cardSelection.ts`: pure bounds normalization, toggle, confirm gate, stale-id pruning.
- Create `src/ui/__tests__/cardSelection.test.ts`: Vitest tests for pure selection rules (written before implementation).
- Create `src/components/CardSelectView.tsx`: shared Reward-styled full-screen page and floating overlay panel, filter bar (page), `min/max` selection state, `Esc` cancel, responsive card scale grid.
- Modify `src/i18n/ui.ts`: add `cardSelect` messages (`cancel`, `clear`, `confirm`, `counter`, `pageFooterHint`) to type, zh and en packs (keep existing uncommitted settings keys intact).
- Modify `src/components/CampScreen.tsx`: replace `activeModal` modals with `activePicker: 'upgrade' | 'prune' | 'draft' | null` full-screen `CardSelectView` early return after hooks.
- Modify `src/components/ShopScreen.tsx`: replace `purgeModal` `DeckModal` with `purging` full-screen `CardSelectView` early return after hooks; keep inspect modal and relic tooltip unchanged.
- Modify `src/components/BattleScreen.tsx`: replace `data-modal="hand-choice"` block and unused `archivePickedUids` state with `CardSelectView` overlay.
- Modify `scripts/verify-mobile.mjs`: update shop purge, camp prune, camp draft E2E cases to open selection page → select → Cancel (assert zero state change, then re-choose another option) → Confirm (assert exact chosen card effect & return to origin), and assert selection page fits viewport.
- Add `scripts/verify-card-select.mjs`: focused real-browser verification + screenshot capture for all 4 page flows (desktop zh & mobile en) and battle overlay flows (`ds_fuse_breaker` multi-select cancel & confirm, visible battle behind scrim, no top-left numeric badges).

---

### Task 1: Pure Selection Rules (TDD Red → Green)

**Files:**
- Test: `src/ui/__tests__/cardSelection.test.ts`
- Create: `src/ui/cardSelection.ts`

**Interfaces:**
- Produces:
  - `export interface SelectionBounds { min: number; max: number }`
  - `export function normalizeSelectionBounds(input: { min?: number; max: number }): SelectionBounds`
  - `export function toggleSelectionId(selected: string[], id: string, bounds: SelectionBounds): string[]`
  - `export function canConfirmSelection(selectedCount: number, bounds: SelectionBounds): boolean`
  - `export function pruneSelectionToAvailable(selected: string[], availableIds: string[], bounds: SelectionBounds): string[]`

- [ ] **Step 1: Write failing tests**

Create `src/ui/__tests__/cardSelection.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  canConfirmSelection,
  normalizeSelectionBounds,
  pruneSelectionToAvailable,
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
```

- [ ] **Step 2: Run test and verify RED**

Run: `npx vitest run src/ui/__tests__/cardSelection.test.ts`
Expected: FAIL because `src/ui/cardSelection.ts` does not exist.

- [ ] **Step 3: Implement pure functions**

Create `src/ui/cardSelection.ts` with the four pure functions and `SelectionBounds` interface matching tests exactly (no React imports).

- [ ] **Step 4: Run test and verify GREEN**

Run: `npx vitest run src/ui/__tests__/cardSelection.test.ts`
Expected: 4 tests PASS.

---

### Task 2: i18n and Shared `CardSelectView` Component

**Files:**
- Modify: `src/i18n/ui.ts` (`UIMessages.cardSelect` interface + zh `'zh-CN'` pack + en `en` pack; place near `deckModal` entries in each pack)
- Create: `src/components/CardSelectView.tsx`

**Interfaces:**
- `UIMessages.cardSelect`:
  - `cancel: string` (zh `'取消'`, en `'Cancel'`)
  - `clear: string` (zh `'清空'`, en `'Clear'`)
  - `confirm: string` (zh `'确认选择'`, en `'Confirm Selection'`)
  - `counter: (n: number, max: number) => string` (zh `max > 1 ? `已选 ${n} / 最多 ${max}` : `已选 ${n} / ${max}``; en `max > 1 ? `Selected ${n} / Max ${max}` : `Selected ${n} / ${max}``)
  - `pageFooterHint: string` (zh `'确认后才会修改牌组并返回原界面 · 取消可返回重新选择其他方案'`, en `'Confirm to apply and return · Cancel returns without any cost'`)
- `CardSelectItem` (`src/components/CardSelectView.tsx`):
  - `{ id: string; card: CardInstance }` (`card` is only for `CardView` display; `id` is the selection key passed to `onConfirm`).
- `CardSelectViewProps`:
  - `variant: 'page' | 'overlay'`
  - `title: string`
  - `enTag?: string`
  - `subtitle: string`
  - `items: CardSelectItem[]`
  - `min?: number` (default 1 for page, 0 for overlay caller passes explicitly)
  - `max: number`
  - `cancelLabel?: string`, `clearLabel?: string`, `confirmLabel?: string`
  - `showFilterBar?: boolean` (default `variant === 'page'`)
  - `getEffectiveCost?: (card: CardInstance) => number`
  - `resetToken?: unknown` (when identity changes, clear local selection via `useEffect`)
  - `onConfirm: (selectedIds: string[]) => void`
  - `onCancel: () => void`
- DOM hooks for E2E:
  - Root: `[data-screen="card-select"]` with `data-variant="page" | "overlay"`. For battle overlay keep root inside `fixed inset-0` scrim and ALSO expose `data-screen="card-select"` on root (Battle already uses `[data-screen="battle"]` on its parent behind, so keep battle's `[data-screen="battle"]` on BattleScreen root only—CardSelectView root uses `data-screen="card-select"`).
  - Item button: `[data-card-select-item="<id>"]` with `data-selected="true|false"` and `aria-pressed`.
  - Selected corner check badge: `[data-card-select-check]` positioned `-top-2 -right-2` (top-right, never top-left).
  - Buttons: `[data-card-select-cancel]`, `[data-card-select-clear]` (only rendered when `max > 1`), `[data-card-select-confirm]`.
  - Scroll/card region: `[data-scroll-region="card-select"]`.

- [ ] **Step 1: Add `cardSelect` block to `UIMessages` type and both locale packs in `src/i18n/ui.ts`**
- [ ] **Step 2: Implement `src/components/CardSelectView.tsx`**

Implementation details:
- Compute `bounds = useMemo(() => normalizeSelectionBounds({ min, max }), [min, max])`.
- Local `selectedIds` state; prune against current `items.map(i => i.id)` via `useMemo` (`effectiveSelected`) and `useEffect` to sync state if filtered/unavailable items disappear (`resetToken` resets to `[]`). Filtering only filters displayed cards and never clears selection.
- Clicking item uses `toggleSelectionId` with `bounds`; no `onConfirm` call on card click.
- `Esc` keydown listener calls `onCancel()` only when no `[data-modal="settings"]` exists in DOM.
- Measure grid viewport with `ResizeObserver` (`ref` on card region) to compute `cols` and `scale` against `CARD_BASE_W = 240`, `CARD_BASE_H = 356` from `CardView`:
  - `page`: `cols = innerWidth < 480 ? 3 : 4` (if `items.length <= 4` and `innerWidth >= 480`, `cols = Math.max(1, items.length)` for large hero-like LoRA 3-card display with higher max scale `0.95`, otherwise max scale `0.8`). `scale = Math.min(maxScale, (innerWidth - padX - gap*(cols-1)) / (cols * CARD_BASE_W))`. Grid is vertically scrollable (`overflow-y-auto`) with top padding so lifted brackets don't clip.
  - `overlay`: `cols = isCompact ? 3 : Math.min(Math.max(1, items.length), 6)`; compute `rows = Math.ceil(items.length / cols)` and also constrain scale by available height (`(innerH - gap*(rows-1) - 24) / (rows * CARD_BASE_H)`) so even 8–10 hand cards fit inside the panel body without scrolling.
- Wrapper around each card has explicit pixel width `Math.round(CARD_BASE_W * scale)` and height `Math.round(CARD_BASE_H * scale)` and contains `<CardView instance={item.card} scale={scale} effectiveCost={...} selected={isSelected} playable showKeywords={false} nativeTitle={false} />`.
- Corner brackets component identical in geometry to RewardModal `FocusCornerTriangles` (`-inset-2` four `#F0BE00` L-corners) rendered when `isSelected`.
- Page background/header/buttons copy RewardModal desktop/compact visual tokens (cream `#F5EFE0` 32px grid, top-left grey triangle, bottom-right yellow triangle, `FlatRewardButton` chamfer 8 fill/stroke tokens). Page includes `SettingsButton` in header right (page sits at normal z-index so global SettingsModal z-95 opens above it). Overlay panel sits inside `fixed inset-0 z-[72] flex items-center justify-center bg-[#181A1F]/42 p-3 sm:p-5 backdrop-blur-[1px]` (clicks on outer scrim `stopPropagation` only — do NOT cancel on backdrop click), panel width `max-w-[1180px] w-full`, `max-h-[86dvh]` compact / `max-h-[76dvh]` desktop, `bg-[#FAF6EC]/90` so dim battle shows through around and faintly between elements.

- [ ] **Step 3: Run `npx tsc -b` to verify component & i18n compile cleanly**

---

### Task 3: Wire Camp & Shop Full-Screen Pages + Battle Overlay

**Files:**
- Modify: `src/components/CampScreen.tsx`
- Modify: `src/components/ShopScreen.tsx`
- Modify: `src/components/BattleScreen.tsx`

**Interfaces:**
- Consumes: `CardSelectView` and `CardSelectItem` from Task 2.

- [ ] **Step 1: `CampScreen.tsx`**
  - Change `activeModal` state to `activePicker: 'upgrade' | 'prune' | 'draft' | null` (`setActivePicker`).
  - Update option `onClick` for upgrade/prune/draft to call `setActivePicker('...')`.
  - Remove `draftModal`, `selectionModals`, and their render placements (`{selectionModals}` in both mobile and desktop returns).
  - Remove now-unused imports (`createPortal`, `CardView`, `DeckModal`, `X`, `OrnateModalShell` — keep `OrnateHpBar` and `OrnatePlaqueButton`!).
  - After hooks and before `if (isCompact)` return (all hooks are `useState` + `useViewportSize` at top; `options` array construction is pure), add early return `if (activePicker) { ... return <CardSelectView variant="page" ... />; }`:
    - `'upgrade'`: `title={ui.camp.upgradeModalTitle}`, `subtitle={ui.camp.upgradeDesc}`, `items={run.deck.filter(c => !c.upgraded && Boolean(getCardDef(c.defId)).upgrade).map(c => ({ id: c.uid, card: c }))}`, `min={1}`, `max={1}`, `onCancel={() => setActivePicker(null)}`, `onConfirm={(ids) => { const uid = ids[0]; if (uid) onUpgrade(uid); setActivePicker(null); }}`.
    - `'prune'`: `title={ui.camp.pruneModalTitle(CAMP_PRUNE_HP_COST)}`, `subtitle={ui.camp.pruneDesc(CAMP_PRUNE_HP_COST)}`, `items={run.deck.map(c => ({ id: c.uid, card: c }))}`, `min={1}`, `max={1}`, same cancel/confirm pattern calling `onPrune(uid)`. (Note: run.hp > 8 is enforced by option button lock and engine `campPruneCard` guard.)
    - `'draft'`: `const choices = getCampDraftChoices(run);` build items `choices.map((defId, i) => ({ id: `draft_${i}`, card: { uid: `draft_${i}`, defId, upgraded: false } }))`; map `selectedIds` back to `choices[Number(id.slice(6))]` on confirm and call `onDraft(defId)` only if valid; keep `data-draft-index` or item id mapping deterministic (document id format `draft_${index}` -> index via slice(6)). Confirm calls `onDraft(defId)` once then `setActivePicker(null)`.

- [ ] **Step 2: `ShopScreen.tsx`**
  - Remove `DeckModal` import and `purgeModal` JSX; remove `{purgeModal}` from both mobile and desktop returns.
  - Keep `purging` state (`setPurging(false)` on cancel). Right after `if (!run.shop) return null;` (before hooks? No hooks exist below line 96 — verified) and before other logic return `if (purging) return <CardSelectView variant="page" title={ui.shop.purgeModalTitle} subtitle={ui.shop.purgeDesc} items={run.deck.map(c => ({ id: c.uid, card: c }))} min={1} max={1} onCancel={() => setPurging(false)} onConfirm={(ids) => { const uid = ids[0]; if (uid) onPurgeCard(uid); setPurging(false); }} />;`.
  - Note `ui.shop.purgeDesc` exists (`集市永久移除牌库中 1 张冗余提示词…` — check exact key in ui.ts: earlier saw `purgeDesc: '永久移除牌库中 1 张冗余提示词，显著提升核心体系抽牌效率与运转节奏。'`, verify exact name via read).

- [ ] **Step 3: `BattleScreen.tsx`**
  - Remove `const [archivePickedUids, setArchivePickedUids] = useState<string[]>([]);` and `useEffect(() => { setArchivePickedUids([]); }, [battle.pendingHandChoice]);`.
  - Replace `{battle.pendingHandChoice && onResolveHandChoice && (...)}` with `<CardSelectView variant="overlay" title={ui.battle.archiveChoiceTitle} enTag="// SELECT HAND" subtitle={battle.pendingHandChoice.reward === 'block_per_archived' ? ui.battle.archiveChoiceSubBlock(battle.pendingHandChoice.max, battle.pendingHandChoice.rewardValue ?? 4) : battle.pendingHandChoice.reward === 'rice_and_open_per_archived' ? ui.battle.archiveChoiceSubRice(Boolean(battle.pendingHandChoice.upgradedRice)) : ui.battle.archiveChoiceSub(player.hand.length)} items={player.hand.map(c => ({ id: c.uid, card: c }))} min={battle.pendingHandChoice.min} max={battle.pendingHandChoice.max > 0 ? Math.min(battle.pendingHandChoice.max, player.hand.length) : player.hand.length} resetToken={battle.pendingHandChoice} getEffectiveCost={(card) => getCardEffectiveCost(player, resolveCard(card))} onCancel={() => onResolveHandChoice([])} onConfirm={(ids) => onResolveHandChoice(ids)} />`.
  - Subtitle prefix includes source card name? Pass `enTag` or include `${battle.pendingHandChoice.sourceCardName}` in `subtitle` prefix (`${battle.pendingHandChoice.sourceCardName} · ...`) so player sees which card triggered it.

- [ ] **Step 4: Run `npm run build` and `npm test` to verify compilation and existing unit tests.**

---

### Task 4: Update Existing E2E + Add Focused Card-Select Verification

**Files:**
- Modify: `scripts/verify-mobile.mjs` (lines 1854–1870 shop purge, 1891–1910 camp prune, 1912–1932 camp LoRA draft)
- Create: `scripts/verify-card-select.mjs`

**Interfaces:**
- DOM hooks from Task 2 (`[data-screen="card-select"]`, `data-variant`, `[data-card-select-item]`, `data-selected`, `[data-card-select-check]`, `[data-card-select-cancel]`, `[data-card-select-clear]`, `[data-card-select-confirm]`).

- [ ] **Step 1: Update `scripts/verify-mobile.mjs` E2E cases**
  - Shop purge (375x667): click `[data-shop-purge]` → `waitForSelector('[data-screen="card-select"]')` → assert `[data-modal="deck"]` count 0 and `camp/shop` state unchanged on select (`beforePurge.deck` length unchanged after clicking a card and before Confirm) → click `[data-card-select-cancel]` → assert back on `[data-screen="shop"]` and `afterCancel.deck.length === beforePurge.deck.length` and gold unchanged → click purge again → click 2nd item (`nth(1)`) → click `[data-card-select-confirm]` → assert `deck.length === before - 1`, removed uid equals clicked item's original uid, `[data-screen="card-select"]` count 0, `[data-screen="shop"]` visible, and `assertScreenLocked` passes.
  - Camp prune (all 5 viewports): click `prune` → selection page → select 1 item → assert `campDone` still false & HP unchanged in saved run → click Cancel → assert `[data-screen="camp"]` and `campDone === false` → click another option `draft` → cancel draft → assert `campDone === false` and deck unchanged (proves re-choosing different camp option after cancel works!) → re-open `prune` → select `nth(1)` item → Confirm → assert HP `-8`, `deck.length - 1`, removed uid is clicked item, `campDone === true`, `[data-screen="camp"]` visible, no selection page, `assertScreenLocked`.
  - Camp LoRA draft (390x844 & landscape-844x390): click `draft` → `[data-screen="card-select"]` → assert 3 items → click `nth(1)` (`data-card-select-item`) → assert deck unchanged before confirm → click Cancel → `campDone === false` → reopen `draft` → click 3rd item (`nth(2)`) → read `data-card-id` or card `instance`? Expose `data-card-def-id={item.card.defId}` on item buttons so test reads expected `defId` directly! Add `data-card-def-id` attribute to `CardSelectView` item buttons. Assert after Confirm `after.deck.some(c => c.defId === expectedDefId)` and `deck.length === before + 1` and `campDone === true` and no selection page, `assertScreenLocked`.

- [ ] **Step 2: Write `scripts/verify-card-select.mjs` focused real-browser verification**
  - Use dev server (`createServer` from vite on random free port, close in `finally`), Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, block Google fonts to avoid external hangs, dismiss boot via clicking 8,8.
  - Seed scenarios via dynamic `import('/src/engine/run.ts')` and `import('/src/engine/battle.ts')` in page context (like existing verify scripts) and save to `localStorage` `R.SAVE_KEY`, reload, click `继续当期盲测`.
  - Cases:
    1. Camp upgrade zh 1600×900: select specific 2nd upgradable card → check `data-selected="true"` and `[data-card-select-check]` inside item → assert screenshot saved (`camp-upgrade-select.png`) → Confirm → assert that exact card uid now `upgraded === true`, `campDone === true`, back on `[data-screen="camp"]`.
    2. Camp prune cancel re-choose draft on 390×844 (zh & en locale): cancel prune then cancel draft then prune confirm; capture `camp-select-mobile.png`.
    3. Shop purge confirm deducts exact price and returns to shop on 844×390 landscape (`shop-select-landscape.png`); assert modal fits viewport (`top >= 0, bottom <= innerHeight`) and zero horizontal overflow.
    4. Battle `ds_fuse_breaker` overlay: seed real battle via `startBattle` with hand `[ds_whale_leap, ds_open_slash, ds_r1_think, ds_deep_dive, ds_fuse_breaker]`, energy 3, play `ds_fuse_breaker` via `runPlayCard` (self-target skill so `runPlayCard(run, uid)` works) so `run.battle.pendingHandChoice` is set (`max = 2` among remaining hand cards, `reward = 'block_per_archived'`, `rewardValue = 4`). Resume run in browser:
       - Assert `[data-screen="card-select"][data-variant="overlay"]` visible AND `[data-screen="battle"]` still mounted, `[data-modal="hand-choice"]` count 0.
       - Assert each selected item has `[data-card-select-check]` at top-right and NO numeric badge element (`[data-selection-order]` count 0) and brackets.
       - Click 2 cards, click 3rd unselected card -> still only 2 selected (cap = max 2 works in real UI). Capture `battle-overlay-select.png`.
       - Click Cancel (`[data-card-select-cancel]`) -> overlay closes, `pendingHandChoice` null, remaining hand card count unchanged, player block unchanged (beyond `gain_negate_hits` Guardrail which doesn't add Armor block). Return to battle.
       - Re-seed same scenario -> select 2 specific non-selected-hand cards -> Confirm -> `pendingHandChoice` null, `exhaustPile` contains exactly those 2 defIds (plus played source? Source `ds_fuse_breaker` doesn't exhaust, goes to discard after resolution—assert those 2 chosen uids/defIds are in `exhaustPile` and no longer in `hand`), and player block increased by 8 (`2 * 4`) compared to right after playing card (account for no enemy turn in between). Capture screenshot after resolution in battle.

- [ ] **Step 3: Run full verification suite**
  - `npm test`
  - `npm run build`
  - `node scripts/verify-card-select.mjs`
  - `node scripts/verify-mobile-ux-pwa.mjs --skip-build`
  - `node scripts/verify-mobile.mjs --only=gifts,modals` (or run groups covering updated cases — find which `ONLY` bucket lines 1854–1930 belong to by reading surrounding `if (ONLY.has(...))` block; run that bucket across all viewports).

## Self-Review Checklist
- Covers agreed scope (Camp 3 + Shop purge full-screen page; Battle overlay) and non-goals (events random unchanged; inspect DeckModal unchanged).
- Selected cards have top-right check only, zero top-left number badges.
- Confirm-only commit semantics preserve save state before confirm and on Cancel, in solo and co-op (no transient `run.phase` mutation).
- Multi-select supported by pure reducer and `CardSelectView` props (`min`, `max`), exercised in battle overlay (`max=2`) and unit tests.

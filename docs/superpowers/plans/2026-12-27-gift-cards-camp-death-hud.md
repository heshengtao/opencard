# Gift Cards, Node Tradeoffs & Battle Experience Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 20 Balatro-flavored one-shot consumable Gift Cards of a new `kind: 'gift'` with bespoke card faces sold in a 2-slot shop section, expand Camp (`微调`) into 4 named strategic choices, remove Map's left ROUND column, fix enemy death HP=0/position/animation, anchor portrait player HUD close to hand cards, and sync desktop drag to mobile's no-ghost spring-back behavior.

**Architecture:** Engine types (`CardKind` + `giftCard` + `shopPrice` + `consumed` + 2 small `CardEffect` primitives) underpin battle settlement and run-deck consumption. `run.ts` owns shop/camp state transitions and run-deck updates. UI screens (`CardView`, `ShopScreen`, `CampScreen`, `MapScreen`, `BattleScreen`) consume the engine state; pure geometry helper `computeHandFanLayout` provides exact `visualTopFromBottom` for HUD anchoring.

**Tech Stack:** React 19, TypeScript (strict, `noUnusedLocals`/`noUnusedParameters` on), Tailwind v4 + custom `index.css` keyframes, Vitest, Playwright-core (`scripts/verify-mobile.mjs`).

## Global Constraints

- Do **not** run `git commit` on modified source files (working tree contains prior uncommitted user work). Only spec/plan docs may be path-scoped committed, or left uncommitted alongside existing untracked `docs/superpowers/` files. Keep `docs/superpowers/` untracked like prior specs to avoid touching user's index unexpectedly.
- `npm test` runs `vitest run` (`environment: 'node'`, `include: ['src/**/*.test.ts']` — `.tsx` tests are not included).
- `npm run build` runs `tsc -b && vite build` with `noUnusedLocals: true` and `noUnusedParameters: true`. Clean every unused variable/import.
- Preserve existing hygiene tests: `CARDS` descriptions must not contain `'永久'`, `'沙箱'`, `'防壁'`, `'碎晶'`; card names must not contain `'护甲'`; EN card names must not contain `'armor'` (lowercase check) or CJK. `KEYWORDS` length stays 16. Non-token `owner === 'deepseek'` cards count stays 75. `getRewardPoolForCharacter('deepseek')` contains no `isToken` cards.
- Keep `ShopState.giftCards?: ShopItemCard[]` optional so existing `engine.test.ts` and `StudioSandboxPanel` literals compile.
- Do not add new image files; reuse existing `artMotif` values so `/assets/cards/<file>.webp` always resolves.
- Gift price buttons use `data-shop-buy-gift`, never `data-shop-buy-price` (existing mobile test asserts exactly 5 `[data-shop-buy-price]`).
- Living enemies keep `data-enemy-uid`; dying enemies omit `data-enemy-uid` and carry `data-enemy-dying="true"` and `data-dying-uid`.

---

### Task 1: Failing Tests (RED) for Engine, Camp, Shop Gifts & Fan Geometry

**Files:**
- Create: `src/engine/__tests__/giftAndCamp.test.ts`
- Modify: `src/ui/__tests__/mobileLayout.test.ts`

**Interfaces (to be produced by Tasks 2–4):**
- `types.ts`: `CardKind` includes `'gift'`; `CardDef.giftCard?: boolean`, `CardDef.shopPrice?: number`; `CardInstance.consumed?: boolean`; `ResolvedCard.giftCard: boolean`; `CardEffect['type']` includes `'draw_to_hand_limit' | 'refill_energy'`; `RunState.campCardChoices?: string[]`; `ShopState.giftCards?: ShopItemCard[]`.
- `cards.ts`: `GIFT_CARD_IDS: string[]` (20 ids), `GIFT_CARD_DEFS: Record<string, CardDef>`, merged into `CARDS`.
- `run.ts`: `CAMP_PRUNE_HP_COST` (8), `buyShopGiftCard(run, itemId)`, `campPruneCard(run, cardUid)`, `getCampDraftChoices(run)`, `campDraftCard(run, defId)`.
- `mobileLayout.ts`: `HandFanLayout.visualTopFromBottom: number`.

- [ ] **Step 1: Write failing unit tests** covering:
  - Gift catalog invariants (20 ids, `kind === 'gift'`, `giftCard`, `isToken`, `shopPrice`, no `upgrade`, excluded from reward pool, present in `CARDS`).
  - Shop generation `giftCards.length === 2` distinct unsold items; `buyShopGiftCard` spends gold/adds to deck; `turing_axiom_draft` blocks; `vip_api_key` discount on generation and live-discount on buying VIP relic.
  - Playing `gift_game_topup` via `runPlayCard(run, uid, enemyUid, true)` deals 30 to enemy, removes uid from `run.deck` immediately while keeping `phase === 'battle'`, places instance in `exhaustPile` with `consumed: true`, doesn't trigger enemy `thorns` when enemy has `thorns > 0`; subsequent `playCard`/retrieval effects cannot pull it from `exhaustPile` (test `retrieve_discard_and_exhaust_zero` via a card having that effect or verify `consumed` skip in engine); gift with `openSourced` or `permanentOpenSourced` still consumed once.
  - Unplayed gift discarded via `runBeginEndTurn` stays in `run.deck`.
  - `gift_supermarket` refills hand to `getMaxHandSize(player)`; `gift_quota_reset` refills energy to `player.maxEnergy`.
  - `campPruneCard`: with `hp: 40` and valid `uid` removes card, `hp === 32`, `campDone === true`; with `hp: 8` leaves `run` unchanged (same reference or equal fields, `deck.length` unchanged, `hp === 8`).
  - `enterMapNode` into a camp node pre-populates `campCardChoices` (3 strings) and `getCampDraftChoices` returns them; `campDraftCard(run, defId)` adds card to `run.deck` (`+1` length) and sets `campDone: true`; `campDraftCard` with invalid defId is a no-op; second camp action after `campDone` is a no-op.
  - `mobileLayout.test.ts`: for portrait/landscape/desktop cases assert `layout.visualTopFromBottom` is finite, `> 0` for non-empty fan, and equals computed max of rotated card visual top above fan bottom (`pos.bottom - rotatedTopRel(w,h,rot)` within 0.5px tolerance).
- [ ] **Step 2: Run tests to verify they fail**
  - Run: `npx vitest run src/engine/__tests__/giftAndCamp.test.ts src/ui/__tests__/mobileLayout.test.ts`
  - Expected: FAIL (missing exports `GIFT_CARD_IDS` / `buyShopGiftCard` / `campPruneCard` / `visualTopFromBottom`). Note TS compile errors for not-yet-existing exports are acceptable RED signal for brand-new API symbols; verify existing tests still run.
- [ ] **Step 3: Proceed to Task 2–5 implementation (GREEN)** — do not leave failing tests unimplemented.

### Task 2: Types, Gift Catalog, i18n & CardView Bespoke Gift Design

**Files:**
- Modify: `src/engine/types.ts`
- Modify: `src/engine/data/cards.ts`
- Modify: `src/i18n/contentEn.ts`
- Modify: `src/i18n/ui.ts`
- Modify: `src/components/CardView.tsx`
- Modify: `src/components/DeckModal.tsx`
- Modify: `src/components/KnowledgeBaseScreen.tsx`

**Interfaces:**
- `CardDef` adds `giftCard?: boolean`, `shopPrice?: number`; `ResolvedCard` adds `giftCard: boolean`; `CardInstance` adds `consumed?: boolean`; `CardKind` adds `'gift'`; `CardEffect.type` adds `'draw_to_hand_limit' | 'refill_energy'`; `ShopState` adds `giftCards?: ShopItemCard[]`; `RunState` adds `campCardChoices?: string[]`.
- `resolveCard` populates `giftCard: Boolean(def.giftCard)`.
- `ui.kinds`: `gift: '礼品卡'` (zh), `gift: 'GIFT'` (en).
- `ui.camp` fields updated/added (both zh & en packs + `UIMessages['camp']` type):
  - `restTitle`: `'全参微调'` / `'Full Fine-Tuning'`
  - `upgradeTitle`: `'提示词微调'` / `'Prompt Tuning'`
  - `pruneTitle`: `'剪枝'` / `'Pruning'`
  - `pruneDesc`: `'移除牌库中 1 张卡牌，但失去 8 点生命。'` / `'Remove 1 card from your deck, but lose 8 HP.'` — better make dynamic: `pruneDesc: (hp: number) => string` so cost constant drives text cleanly, or string with 8 fixed (cost constant 8). Use functions `pruneDesc: (cost: number) => string`, `pruneBadge: (cost: number) => string`, `pruneLockedBadge: (cost: number) => string` for DRY cost consistency; type in `UIMessages` accordingly.
  - `pruneModalTitle`: `'剪枝：选择要移除的卡牌（失去 8 生命）'` -> function `pruneModalTitle: (cost: number) => string`.
  - `draftTitle`: `'LORA微调'` / `'LoRA Tuning'`
  - `draftDesc`: `'从 3 张随机提示词中挑选 1 张加入牌库。'` / `'Choose 1 of 3 random prompt cards to add to your deck.'`
  - `draftBadge`: `'三选一 · 扩充牌库'` / `'Pick 1 of 3 · Add to Deck'`
  - `draftModalTitle`: `'LORA微调：选择 1 张提示词'` / `'LoRA Tuning: Choose 1 Prompt'`
  - `draftModalSub`: `'挑选 1 张加入牌库，或关闭以改选其它微调操作'` / `'Pick 1 card to add to your deck, or close to choose another operation'`
  - `intro`: update to mention 4 options (`从四项校准方案中选择一项：全参微调回血、提示词微调升级、剪枝删牌扣血，或 LORA 微调选牌。`).
- `ui.shop` add: `giftShelfTitle: string` (`'礼品卡专区'` / `'Gift Vouchers'`), `giftShelfHint: string` (`'一次性消耗 · 打出后从本局牌库移除'` / `'ONE-SHOT · Removed from deck once played'`), `giftTag: string` (`'礼品卡'` / `'GIFT'`) if helpful.

**CardView gift face details:**
- `KIND_META` add `gift` entry (type `Record<CardKind, ...>` requires it once `'gift'` added to `CardKind`).
- `GIFT_THEME` object matching `RARITY_THEME` value shape; in `CardView`, `const theme = resolved.kind === 'gift' || resolved.giftCard ? GIFT_THEME : (RARITY_THEME[resolved.rarity] ?? RARITY_THEME.common)` and `kindMeta = KIND_META[resolved.kind] ?? KIND_META.skill` (for gift cards `kind` is `'gift'` so `kindMeta` is gift entry).
- `CardKindEmblem` handle `'gift'` (fallthrough currently returns warning triangle at bottom — make explicit branches so `'gift'` returns a gift-box with ribbon SVG and `'status'` returns warning triangle).
- Full card:
  - Background texture `{resolved.kind === 'gift' && (...)}` soft champagne/teal gradient + top 6px teal-gold ribbon bar (adjust header `top` to `13px` for gift if needed so it clears the 6px bar — current top `11px` is fine for a 6px bar, text baseline starts below).
  - Subtitle under name: `{resolved.giftCard ? 'GIFT' : theme.enLabel}` // `{resolved.giftCard ? 'VOUCHER' : kindMeta.en}`.
  - Art window `clipPath` gift branch; inside art window after `<img>` add `{resolved.giftCard && (<span className="pointer-events-none absolute right-1.5 top-1.5 flex items-center gap-0.5 px-1.5 py-[2px] font-mono-ui text-[8.5px] font-black tracking-wider text-[#FDE68A]" style={{ backgroundColor: 'rgba(15,118,110,0.92)' }}>GIFT</span>)}`.
  - Center type banner: side spans use dashed border when `resolved.giftCard` (`backgroundColor: 'transparent', borderTop: '1.5px dashed rgba(15,118,110,0.55)', height: 0` or conditional style); pill `clipPath` gift branch (`polygon(6px 0, calc(100% - 6px) 0, 100% 50%, calc(100% - 6px) 100%, 6px 100%, 0 50%)` ticket hex or clean chamfer `polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)`); label `ui.kinds[resolved.kind]`.
  - Bottom micro-tag: if `resolved.giftCard`, render `<span>{isEn ? 'ONE-SHOT VOUCHER' : '礼品卡 · 一次性消耗'}</span>` instead of innate/exhaust/retain list.
  - Also bottom-right `accentPoly` and outer stroke use `kindMeta` (automatic).
- Compact card:
  - `compactClip` gift branch: `'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% 44%, calc(100% - 5px) 47%, 100% 50%, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 50%, 5px 47%, 0 44%, 0 8px)'` — simpler clean 8px chamfer with distinct gift pill is fine too; keep simple symmetric ticket clip.
  - Top strip `backgroundColor: resolved.kind === 'attack' ? '#E04832' : theme.borderColor` -> gift uses `theme.borderColor` (`#0F766E`).
  - Subtitle `ui.rarities[resolved.rarity]` -> `resolved.giftCard ? (isEn ? 'VOUCHER' : '一次性礼券') : ui.rarities[resolved.rarity]`.
  - Pill `style={{ backgroundColor: kindMeta.pillBg, color: kindMeta.pillText }}` already sets inline color -> overrides `text-white` for gold text.
- `DeckModal` `FILTER_IDS` and `KnowledgeBaseScreen` `KIND_IDS` append `'gift'`; in KnowledgeBase compact row set inner chip wrapper `flex min-w-0 flex-1 flex-nowrap items-center overflow-x-auto no-scrollbar` and chip `px-1.5` on compact so all 6 chips fit/scroll without displacing right counter.

- [ ] **Step 1:** Apply types + card data + i18n + CardView changes.
- [ ] **Step 2:** Run `npx tsc -b --noEmit 2>&1 | head -60` (note other unfinished tasks may still have missing exports — check only types in touched files).

### Task 3: Battle & Run Engine Logic (GREEN for Task 1 tests)

**Files:**
- Modify: `src/engine/battle.ts`
- Modify: `src/engine/run.ts`

**Details:**
- `battle.ts` `executeEffectsPassMut` add cases:
  ```ts
  case 'draw_to_hand_limit': {
    const need = Math.max(0, getMaxHandSize(player) - player.hand.length);
    drawCardsMut(next, player, need);
    break;
  }
  case 'refill_energy': {
    const gain = Math.max(0, player.maxEnergy - player.energy);
    if (gain > 0) {
      player.energy += gain;
      addEvent(next, 'player', 'buff', `算力 +${gain}`);
    }
    break;
  }
  ```
- `battle.ts` kind-history guards (exclude `'gift'` like `'status'`):
  - line ~2708: `if (player.firstCardKindThisTurn === null && card.kind !== 'status' && card.kind !== 'gift')`
  - line ~3172: `if (card.kind !== 'status' && card.kind !== 'gift') { player.lastCardKindThisTurn = card.kind; }`
- `battle.ts` `retrieve_discard_and_exhaust_zero` exhaust loop (line ~2293): skip `if (c.consumed || getCardDef(c.defId).giftCard) continue;`.
- `battle.ts` `playCard` history recording (lines ~3234–3244): skip when `card.giftCard` (`if (!card.giftCard && card.defId !== 'myth_backprop_rewrite' && ...)` and `if (!card.giftCard && card.defId !== 'ds_long_cot_beam')`).
- `battle.ts` `playCard` settlement (lines ~3267–3278): put gift branch FIRST:
  ```ts
  if (card.giftCard) {
    player.exhaustPile.push({
      ...settledCard,
      consumed: true,
      openSourced: false,
      permanentOpenSourced: undefined,
      tempCostOverride: undefined,
    });
    totalDamageDealt += triggerArchiveEchoMut(next, player, card.defId);
  } else if (shouldBounceZero && ...) { ... }
  ```
- `run.ts`:
  - Import `GIFT_CARD_IDS`.
  - `addCardToRunDeck` `arch_seal` condition add `&& !def.giftCard`.
  - `generateShop`: shuffle `GIFT_CARD_IDS` deterministically from `s` after `shuffledCards` (update `s`), take first 2 -> `giftCards = pickedIds.map((defId, idx) => ({ id: \`sg_${idx}\`, defId, price: applyPrice(getCardDef(defId).shopPrice ?? 60), sold: false }))`; include in returned `shop`.
  - `buyShopRelic` VIP discount also map `giftCards: (run.shop.giftCards ?? []).map((g) => (g.sold ? g : { ...g, price: discountRemaining(g.price) }))` into updated `shop` (keep `shop` object spreading clean).
  - `buyShopGiftCard(run, itemId)` mirrors `buyShopCard` but looks in `run.shop.giftCards ?? []` and updates `shop.giftCards`.
  - `CAMP_PRUNE_HP_COST = 8`, `campPruneCard`, `getCampDraftChoices`, `campDraftCard` per spec. In `enterMapNode` reset `campCardChoices: undefined` in base `next` and populate when `node.type === 'camp'`. Also clear in `advanceToNextAct` and `returnToMap` if present.
  - Helper `stripConsumedGiftCards(deck, battle)`: collect `Set` of uids from `battle.players[0]?.exhaustPile.filter(c => c.consumed).map(c => c.uid)`; if empty return `deck`, else filter. Apply in `runPlayCard` (on `next.deck` right after building `next` from `res.battle`) and in `finalizeBattleIfEnded` (`updated.deck = stripConsumedGiftCards(run.deck, b)`).

- [ ] **Step 1:** Apply engine changes.
- [ ] **Step 2:** Run `npx vitest run src/engine/__tests__/giftAndCamp.test.ts src/ui/__tests__/mobileLayout.test.ts src/engine/__tests__/engine.test.ts` — iterate until green (note `visualTopFromBottom` in Task 4 must also land here to make `mobileLayout.test.ts` pass).

### Task 4: `visualTopFromBottom` & Map ROUND Column Removal

**Files:**
- Modify: `src/ui/mobileLayout.ts`
- Modify: `src/components/MapScreen.tsx`

**Details:**
- `mobileLayout.ts`:
  - Add `visualTopFromBottom: number;` to `HandFanLayout`.
  - For `count === 0` return `visualTopFromBottom: 0`.
  - In `evaluate`, compute `const visualTop = Math.max(...cards.map((c, i) => c.bottom - offsets[i].topRel));` (since `topRel` is negative, `c.bottom - offsets[i].topRel` = `c.bottom + |topRel|`) and return `visualTop` on candidate object; include `visualTopFromBottom: candidate.visualTop` in result.
  - Fallback return `visualTopFromBottom: cardH` (clamped `Math.min(H, cardH + 2)`).
- `MapScreen.tsx`:
  - Remove `floorRows` memo (lines 170–186) and its overlay JSX (lines 420–441).
  - Inner graph wrapper class -> `'relative h-full w-full'` (keep desktop `mx-auto w-full min-w-0 max-w-[960px]` on topology outer container so it centers nicely and never forces horizontal overflow on narrow screens; update outer topology class from `'relative z-20 mx-auto w-full min-w-[620px] max-w-[880px]'` to `'relative z-20 mx-auto w-full max-w-[960px]'`, and desktop guide bar `min-w-[620px] max-w-[880px]` -> `max-w-[960px]` without `min-w-[620px]` so nothing overflows horizontally).

- [ ] **Step 1:** Apply changes, run `npx vitest run src/ui/__tests__/mobileLayout.test.ts` -> PASS.

### Task 5: Shop Gift Shelf & Camp 4-Option Screen + Wiring

**Files:**
- Modify: `src/components/ShopScreen.tsx`
- Modify: `src/components/CampScreen.tsx`
- Modify: `src/App.tsx`
- Modify: `src/studio/StudioSandboxPanel.tsx`

**Details:**
- `App.tsx`:
  - Import `buyShopGiftCard`, `campPruneCard`, `campDraftCard`.
  - Pass `onBuyGift={(id) => updateRun((r) => buyShopGiftCard(r, id))}` to `ShopScreen`.
  - Pass `onPrune={(uid) => updateRun((r) => campPruneCard(r, uid))}` and `onDraft={(defId) => updateRun((r) => campDraftCard(r, defId))}` to `CampScreen`.
- `StudioSandboxPanel.tsx`: import same 3 functions, pass props in shop/camp sandboxes; in `launchShop` include `giftCards` (2 sample gift items from `GIFT_CARD_IDS` e.g. first two with their `shopPrice`) so Studio shop sandbox displays gift shelf too.
- `ShopScreen.tsx`:
  - Props add `onBuyGift: (itemId: string) => void`.
  - Add `const [inspectGiftId, setInspectGiftId] = useState<string | null>(null);` and derive `inspectedGift` + `inspectGiftAffordable` (guard `cardsLockedByAxiom`, gold, `!sold`).
  - `const giftItems = run.shop.giftCards ?? [];`
  - Build `giftShelf` JSX (shared between compact & desktop with size variants):
    - ArkFrame header with teal/gold bar + `ui.shop.giftShelfTitle` + `ui.shop.giftShelfHint`.
    - 2 items in a centered flex row (`justify-center gap-6` desktop, `justify-around gap-2` compact). Each item: `CardView defId={item.defId} scale={...} playable={affordable} disabled={item.sold || !affordable} showKeywords={false} nativeTitle={false} onClick={...}` and price button below with `data-shop-buy-gift={item.id}` (compact puts `data-shop-buy-price`? NO — use `data-shop-buy-gift` attribute) showing `soldOut` or price + `ShardIcon`, plus a tiny `礼品卡` tag? `CardView` already shows `礼品卡` pill.
    - Compact: card scale ~`0.36` (cardH ~128px) and price button `h-7` (28px), shelf total ~190px; wrap compact column in natural height (remove fixed `height: compactStageHeight` on inner `FitStage` child or set `height: 'auto'`, and give `pluginPanel` natural/fixed height ~`186px` with `pluginGridMaxH` ~`150px` and remove `flex-1` stretch on `pluginPanel` — ensure `[data-shop-relic-option]` buttons' `scrollHeight <= clientHeight + 3` and `min-height` on plugin buttons so content doesn't clip; we'll verify via Playwright across all 5 viewports and tune numbers). Keep `compactStageHeight` as `minHeight`? No — set inner `style={{ height: 'auto' }}` (or omit height) so `FitStage` measures natural content height and scales uniformly. For landscape left column (prompt cards) + right column (plugins + purge), place compact `giftShelf` on landscape below prompt `cardFan` in left column or full-width between top row and bottom? Simplest landscape layout: left column (w-[52%]) contains prompt cards shelf + gift shelf stacked with natural heights; right column has `pluginPanel` + `purgeBar` as before. Verify landscape 844x390 via Playwright and adjust scales if FitStage shrinks too much (acceptable as long as buttons inside viewport, legible, and plugin buttons not clipped).
    - Add `inspectedGift` modal (mirrors existing `inspectedItem` modal markup, calling `onBuyGift(inspectedGift.id)` on confirm, showing `CardView` at `inspectScale`).
- `CampScreen.tsx`:
  - Props add `onPrune: (cardUid: string) => void`, `onDraft: (defId: string) => void`.
  - Replace `pickingUpgrade` state with `activeModal: 'upgrade' | 'prune' | 'draft' | null`.
  - Import `Scissors` (or `Trash2`) and `Layers` (or `BookOpen`) from `lucide-react`, `CAMP_PRUNE_HP_COST`, `getCampDraftChoices` from `../engine/run`.
  - Build a shared `options` config array or 4 compact plaque components to render the 2×2 grid in both compact (`renderActionGrid(landscape)`) and desktop. Each card:
    - `01` 全参微调 (`ui.camp.restTitle`), icon `Heart`, accent `#E04832`, tint `#FFF1F0`, desc `ui.camp.restDesc`, badge existing `restBadge`/`restLockedByQuant`, disabled `restLocked`, onClick `onRest`.
    - `02` 提示词微调 (`ui.camp.upgradeTitle`), icon `Sparkles`, accent `#B45309` (gold `#F0BE00` bar), tint `#FEFCE8`, desc `ui.camp.upgradeDesc`, badge existing upgrade badge, disabled `!hasUpgradable`, onClick `() => setActiveModal('upgrade')`.
    - `03` 剪枝 (`ui.camp.pruneTitle`), icon `Scissors`, accent `#7C3AED`, tint `#F5F3FF`, desc `ui.camp.pruneDesc(CAMP_PRUNE_HP_COST)`, badge `run.hp > CAMP_PRUNE_HP_COST ? ui.camp.pruneBadge(CAMP_PRUNE_HP_COST) : ui.camp.pruneLockedBadge(CAMP_PRUNE_HP_COST)`, disabled `run.hp <= CAMP_PRUNE_HP_COST`, onClick `() => setActiveModal('prune')`.
    - `04` LORA微调 (`ui.camp.draftTitle`), icon `Layers`, accent `#2563EB`, tint `#EFF6FF`, desc `ui.camp.draftDesc`, badge `ui.camp.draftBadge`, never disabled when `!run.campDone`, onClick `() => setActiveModal('draft')`.
  - Layout compact: 2×2 grid `grid grid-cols-2 grid-rows-2 gap-2 w-full flex-1` with tighter inner paddings on portrait (`p-2.5`) so natural height stays ~280–320px and `FitStage` scales nicely. Desktop right col: `grid grid-cols-2 gap-4` with 4 horizontal/compact plaques (icon + title + desc + badge, similar row layout to existing desktop cards, slightly smaller text so 2×2 fits viewport comfortably).
  - Modals at bottom of returned JSX (render identically for compact and desktop — factor a single fragment `{renderCampModals()}` used in both branches or lift out of `if (isCompact)` by rendering a shared `{campModals}` variable in both returns!):
    - `activeModal === 'upgrade'`: `DeckModal` title `ui.camp.upgradeModalTitle`, `cards={run.deck}`, `filterFn` upgradable, `onSelectCard={(uid) => { onUpgrade(uid); setActiveModal(null); }}`.
    - `activeModal === 'prune'`: `DeckModal` title `ui.camp.pruneModalTitle(CAMP_PRUNE_HP_COST)`, `cards={run.deck}`, `onSelectCard={(uid) => { onPrune(uid); setActiveModal(null); }}`.
    - `activeModal === 'draft'`: centered overlay (`data-modal="camp-draft"`, z-[70]) using `OrnateModalShell` or styled ArkFrame panel with title `ui.camp.draftModalTitle`, sub `ui.camp.draftModalSub`, close X button (`aria-label={ui.common.close}`), 3 cards row (`grid` `repeat(3, minmax(0,1fr))`, each `data-camp-draft-card={defId}` `CardView` compact or scaled `CardView` `onClick={() => { onDraft(defId); setActiveModal(null); }}`).

- [ ] **Step 1:** Wire `App.tsx`, `StudioSandboxPanel.tsx`, implement `ShopScreen` & `CampScreen`.
- [ ] **Step 2:** `npx tsc -b` check.

### Task 6: Enemy Death Animation & Portrait HUD & Desktop Drag (`BattleScreen.tsx` + `index.css`)

**Files:**
- Modify: `src/components/BattleScreen.tsx`
- Modify: `src/index.css`

**Details:**
- `index.css` add `@keyframes deathHudFade { 0%, 42% { opacity: 1; } 100% { opacity: 0; } }` and `.animate-death-hud-fade { animation: deathHudFade 840ms ease-out forwards; }`.
- `BattleScreen.tsx` state changes:
  - Replace `const [dyingEnemies, setDyingEnemies] = useState<DyingEnemy[]>([]);` with `const [dyingUntil, setDyingUntil] = useState<Record<string, number>>({});`. Remove unused `DyingEnemy` interface.
  - Defer result banner/finalize: in `[battle.status]` effect, on victory/defeat use a `bannerTimer` (520ms -> `triggerTurnBanner`) and `finalTimer` (1050ms -> `onFinalizeBattle()`), clean both up on unmount (`clearTimeout` both).
  - `[battle.enemies, player.hp]` effect:
    - Track `nextDyingUpdates: Record<string, number> = {}` and `let newlyDeadFound = false`.
    - For `const e of battle.enemies`: `const prev = prevEnemiesRef.current.get(e.uid);` ... if `prev && prev.alive && !e.alive` { `nextDyingUpdates[e.uid] = Date.now() + DEATH_HOLD_MS; newlyDeadFound = true;` } then `prevEnemiesRef.current.set(e.uid, e)`.
    - If `newlyDeadFound`: `setDyingUntil((prev) => ({ ...prev, ...nextDyingUpdates }));` and `window.setTimeout(() => { if (mountedRef.current) setDyingUntil((prev) => { const now = Date.now(); let changed = false; const next: Record<string, number> = {}; for (const [k, t] of Object.entries(prev)) { if (t > now) next[k] = t; else changed = true; } return changed ? next : prev; }); }, DEATH_HOLD_MS + 30);`.
    - Also clean `prevEnemiesRef` entries for uids no longer in `battle.enemies`? Uids stay in `battle.enemies`; harmless.
    - `hitUids` for `chipHp` still works; `isHit` only affects non-dying visuals via ternary.
  - Render list: `const visibleEnemies = battle.enemies.filter((e) => e.alive || dyingUntil[e.uid] !== undefined);` -> `{visibleEnemies.map((enemy) => { ... })}`.
    - Enemy container `style.bottom` on compact:
      - landscape: unchanged `calc(${Math.max(Math.round(hudBottomOffsetPx + hudStripHeightPx + 6), Math.round(fanBottomOffsetPx + handBoxCssHeight + 6))}px + env(safe-area-inset-bottom, 0px))`.
      - portrait: `calc(${Math.round(hudBottomOffsetPx + hudStripHeightPx + (viewportH < 700 ? 16 : 28))}px + env(safe-area-inset-bottom, 0px))`.
    - Enemy wrapper: `data-enemy-uid={enemy.alive ? enemy.uid : undefined}`, `data-enemy-dying={isDying ? 'true' : undefined}`, `data-dying-uid={isDying ? enemy.uid : undefined}`, class `enemy.alive ? 'cursor-pointer' : 'pointer-events-none'`, `onClick` calls `if (enemy.alive) handleEnemyClick(enemy);`.
    - HP/name block: change `{enemy.alive && !isCompact && (` -> `{!isCompact && (` and pass `hp={enemy.alive ? enemy.hp : 0}` `delayedHp={enemy.alive ? delayedHp : 0}` `block={enemy.alive ? enemy.block : 0}`; hide BOSS/ELITE badge? Keeping name label is good — wrap whole HP block in `<div className={isDying ? 'animate-death-hud-fade flex w-full flex-col items-center' : '...'}>` or put `animate-death-hud-fade` class on inner block; simplest: add conditional `animate-death-hud-fade` to the block's class list and for traits section inside hide when dying (`{enemy.alive && <EnemyTraitBadges .../>}`) so traits fade too, overclock badge hidden when dying. Same for compact block `{isCompact && (` with `width` using `enemy.alive && enemy.block > 0 ? 48 : 0` and `previewHitDmg !== null && enemy.alive` check (already `previewHitDmg` gated on `enemy.alive` via `isHoveredTarget`/`isAoeHighlight` — yes lines 1300-1303 gate on `enemy.alive` inside `isHoveredTarget`/`isAoeHighlight`? Check: `isHoveredTarget` has `enemy.alive &&` (line 1284) and `isAoeHighlight` has `enemy.alive &&` (line 1285) -> `previewHitDmg` null for dying automatically).
    - Bottom `!isCompact && previewHitDmg !== null` already null for dying.
  - HUD geometry constants (around line 845):
    ```ts
    const hudStripHeightPx = compactLandscape ? 64 : 78;
    const hudStripWidthPx = compactLandscape ? 236 : Math.max(220, viewportW - 16);
    const hudStripLeftPx = 8;
    const fanBottomOffsetPx = compactLandscape ? 6 : 58;
    const hudBottomOffsetPx = compactLandscape
      ? 60
      : fanBottomOffsetPx + Math.round(fanLayout.visualTopFromBottom) + 6;
    ```
    Also `energyRowMaxW` etc. unchanged. Check portrait HUD inner layout `hudStripHeightPx = 78`: avatar 50 + badges `mt-1.5` (6px) + badges height (~20px) = 76px <= 78 -> fits inside `hr` box so `maxPartBottom` corresponds to bottom badges at `hudBottomOffsetPx + ~2px` from bottom -> `minCardTop` sits at `hudBottomOffsetPx` from bottom minus `2px`... let's verify: HUD container bottom is at `hudBottomOffsetPx` from screen bottom, content top-aligned (`items-start`) inside container of height 78 -> badges bottom at `hudBottomOffsetPx + (78 - contentBottomFromTop)` from bottom. If content height is 76 and box height 78, content bottom is 2px above box bottom -> badges bottom is `hudBottomOffsetPx + 2` from bottom, and hand card visual top is `fanBottomOffsetPx + fanLayout.visualTopFromBottom` = `hudBottomOffsetPx - 6` from bottom -> gap between badges bottom and card top = `6 + 2 = 8px`! So `minCardTop - maxPartBottom ≈ 8px >= -1` passes and is snug! We'll measure exact DOM rects in Playwright and tune `+6` to `+4` or `+8` if needed to get `0 <= minCardTop - maxPartBottom <= 14`.
  - Desktop drag:
    - Add `DESKTOP_PRESS_SCALE = 1.18` and `desktopCardMotion` next to `COMPACT_PRESS_SCALE` / `compactCardMotion`.
    - `arrowGeo` start computation: handle `(gesturePhase === 'dragging')` for any viewport using appropriate motion & press scale (`const pressScale = isCompact ? COMPACT_PRESS_SCALE : DESKTOP_PRESS_SCALE; const m = isCompact ? compactCardMotion(...) : desktopCardMotion(...)`), keep non-dragging branch as before.
    - Remove `ghostScale` if unused, `draggedCardForRender` if unused (only used in deleted ghost block -> delete declaration too), `inspectCard`, `inspectResolved`, `inspectScale` if unused after deleting desktop inspect overlay (check all references with grep before deleting each!).
    - Hand card loop desktop branch (`else` of `if (isCompact)`):
      - `const isDesktopHeld = gesture?.cardUid === inst.uid && (gesturePhase === 'pressing' || gesturePhase === 'dragging');`
      - If `isDesktopHeld && gesture`: compute `m = desktopCardMotion(gesture, resolved.target === 'enemy')`, set `cardBottomCss = pos.bottom`, `cardTransform = translateX(-50%) translate3d(${m.dx.toFixed(1)}px, ${m.ty.toFixed(1)}px, 0) rotate(0deg) scale(${DESKTOP_PRESS_SCALE})`, `cardTransition = gesturePhase === 'dragging' ? 'none' : 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)'`, `cardZ = 98`, `cardOpacity = 1`.
      - Else: existing hover formula (`cardBottomCss = pos.bottom + lift`, `cardTransform = ...`) with `cardOpacity = 1` and `cardTransition = 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease-out'`.
    - Remove desktop `[data-drag-ghost]` JSX block and `{!isCompact && inspectCard ...}` block.

- [ ] **Step 1:** Apply changes; run `npx tsc -b` and `npm test`.

### Task 7: Extend Playwright Verification & Run Full Verification Suites

**Files:**
- Modify: `scripts/verify-mobile.mjs`

- [ ] **Step 1:** Add new cases to `scripts/verify-mobile.mjs`:
  - Inside `ONLY.has('screens')` (or a new `gifts` group added to default `ONLY` list — add `'gifts'` and `'death'` checks inside existing `screens` / `battle-regress` / `desktop` groups or new group included in default `ONLY` so `npm run test:mobile` runs them automatically):
    - Shop gift buy flow: seed `shop`, assert `[data-shop-buy-gift]` count === 2, click affordable first gift price button -> `data-gold` decreases by item price, `readSavedRun(page).deck.length` increases by 1, screen still locked (`measureScreen` + `assertScreenLocked`).
    - Camp options flow: seed `camp`, assert 4 option buttons present (`[data-camp-option]` attribute on each of the 4 buttons with values `rest|upgrade|prune|draft`), click prune (`[data-camp-option="prune"]`) -> `DeckModal` opens -> click first card -> saved run `hp` decreased by 8, `deck.length` -1, `campDone === true`, leave button visible & screen locked. Repeat for draft (`LORA微调`): `[data-camp-option="draft"]` -> `[data-modal="camp-draft"]` opens -> click first `[data-camp-draft-card]` -> deck +1 and `campDone === true`.
    - Enemy death behavior (compact portrait 390x844 / 375x667 and desktop): seed `battle` with 3 living enemies of high known HP; set hand with a 0-cost high-damage targeted gift or buff enemy HP low & give strong card via localStorage (`run.battle.enemies[0].hp = 5`, put `gift_game_topup` in hand at `uid: 'kill_card'` — also verifies gift card play in real battle!). Use `page.mouse` (desktop) or touch tap/drag (mobile) to play card on enemy 0:
      - Record enemy centers `x` of 3 living `[data-enemy-uid]` before play.
      - Play card; sample at ~180ms after play: assert element with `data-dying-uid` exists, its center x is within ~12px of original enemy 0 x (did NOT jump to end), it contains `.animate-enemy-die` and `.animate-death-slice` (or slice child), its text contains `0 /`, and `document.querySelectorAll('[data-enemy-uid]').length === 2` (living only). Screenshot mid-death (`death-mid-animation`)!
      - Wait ~950ms -> assert dying element removed.
    - Portrait HUD placement (extend or add case alongside r3 HUD test): compute `maxPartBottom` (HUD key parts bottom), `minCardTop` (min top of `[data-hand-card]`), `avatarTop` (`[data-player-avatar]` top), `maxEnemyBottom` (max bottom of `[data-enemy-uid]`): assert `minCardTop >= maxPartBottom - 1`, `(minCardTop - maxPartBottom) <= 20`, and `(avatarTop - maxEnemyBottom) >= 14` (clear visual separation from enemies).
    - Desktop mouse drag spring-back & no-ghost (in `ONLY.has('desktop')` new context page):
      - Seed battle with 3 known cards including a non-target (`self`/`all_enemies`) playable card (`selfDefId`) and a targeted card.
      - Mouse move to card center -> `page.mouse.down()` -> move 140px up in 8 steps -> during drag assert `data-hand-card` count unchanged, no `[data-drag-ghost]`/`[data-card-inspect]`, card opacity > 0.98, card moved up by >60px from rest.
      - Move pointer back down into hand band (`handRect.top + 40`) and `page.mouse.up()` -> wait 300ms -> card rect matches `rest` within 2px, opacity > 0.98, hand size unchanged, gesture `idle`.
      - Also verify normal click-to-aim still works (click targeted card -> `data-gesture === 'aiming'` -> Escape -> `idle`).
- [ ] **Step 2:** Run `npm test` (all Vitest suites) and `npm run build` (`tsc -b && vite build`) — both must pass cleanly.
- [ ] **Step 3:** Run `npm run test:mobile` (full suite across all 5 viewports + desktop) — all pass. If existing assertions conflict with new intended layout (e.g. `redesign` checks), inspect and update tests only when behavior change is intentional and spec-approved.
- [ ] **Step 4:** Manually inspect new screenshots via `read_image` (shop gift shelf portrait/landscape/desktop, camp 4 options, map without ROUND column, portrait HUD lowered, mid-death animation frame, desktop drag in-flight) to verify visual quality — not just numeric assertions.

## Self-Review

- **Spec coverage:** Map ROUND removal -> Task 4; Gift kind/cards/i18n/CardView -> Task 2; Shop gifts & camp 4 options engine -> Task 3, UI -> Task 5; Death fix + HUD anchor + desktop drag -> Task 6 (`visualTopFromBottom` in Task 4); verification -> Tasks 1 & 7.
- **No placeholders:** Exact ids, values, names, selectors, and geometry formulas specified. Card `shopPrice` carries base price on `CardDef` so `generateShop` and Studio use a single source of truth.
- **Type consistency:** `campPruneCard`, `campDraftCard`, `getCampDraftChoices`, `buyShopGiftCard`, `CAMP_PRUNE_HP_COST` names identical across `run.ts`, `App.tsx`, `StudioSandboxPanel.tsx`, `CampScreen.tsx`, `ShopScreen.tsx`, tests.

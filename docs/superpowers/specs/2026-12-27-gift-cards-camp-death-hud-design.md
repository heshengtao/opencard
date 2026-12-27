# 礼品卡、节点博弈强化与战斗体验修复 Design Spec

Date: 2026-12-27
Status: Approved by user (with two revision rounds: Balatro-style real-world voucher flavor + independent `gift` card kind / bespoke card face; exact Camp names).

## 1. Map Screen: Remove Left ROUND Column

- Remove the left `ROUND 00..15` / `00..15` label column and its horizontal dashed guide overlay in `src/components/MapScreen.tsx`, plus the `floorRows` memo if unused.
- Remove left graph offsets (`ml-[42px] w-[calc(100%-46px)]` on compact, `ml-[94px] w-[calc(100%-106px)]` on desktop); graph wrapper becomes full width (`relative h-full w-full`).
- Keep top-bar progress indicator and scroll-guide header (they do not consume left horizontal graph width).

## 2. Gift Cards (`kind: 'gift'`, 20 distinct consumables)

### 2.1 Semantics (user-confirmed)

- **Permanent consumable across the run**: bought into `run.deck`, shuffled into battle draw pile by `startBattle` like normal cards (uids preserved). When **played** (`playCard`), the card is consumed:
  - It goes to `exhaustPile` with `CardInstance.consumed = true` and cleared `openSourced`/`permanentOpenSourced`/`tempCostOverride`.
  - `runPlayCard` (and `finalizeBattleIfEnded` as safety net) immediately filters all `consumed` gift uids out of `run.deck` — permanently removed from the run deck for all future battles. During the current battle it can still be viewed in the Archive (`exhaustPile`) pile viewer, marked consumed, never retrievable.
  - Never bounced (`bounce_self_zero_once_turn`), never kept by Open-Source (`开源`), never recorded in `playedCardRecordsThisTurn` or `playedCardHistoryBattle` (no replay/mirror duplication).
  - Unplayed gift cards (even if discarded at end of turn, or archived from hand via `archive_any` without being played) are **not** consumed and remain in `run.deck`.
- Shop-exclusive: `isToken: true` (excluded from `getRewardPoolForCharacter` and the 75 class-card count assertions), `owner: 'neutral'`, no `upgrade` block (cannot be refined at Camp).
- `arch_seal` max-HP card-add bonus does not trigger on gift cards. Buying `vip_api_key` live-discounts unsold gift items by 25% just like other shop items. Gift purchases respect `turing_axiom_draft` shop card lock and `async_context_box`? (No: `async_context_box` only locks purge, unchanged.)

### 2.2 Independent `CardKind = 'gift'` & Bespoke Card Face

- `CardKind` adds `'gift'`. `ui.kinds.gift`: zh `'礼品卡'`, en `'GIFT'`.
- `DeckModal` `FILTER_IDS` and `KnowledgeBaseScreen` `KIND_IDS` append `'gift'`; KnowledgeBase compact filter chip row uses `min-w-0 flex-1 overflow-x-auto no-scrollbar` so the extra chip never pushes the right count off-screen.
- Engine interactions of `kind: 'gift'`:
  - Counts toward `cardsPlayedThisTurn` (Deep Thought / per-card-play synergies).
  - Excluded from `firstCardKindThisTurn` and `lastCardKindThisTurn` tracking (alongside `'status'`), so prompt-kind passives (`low_temp_sampler`) are undisturbed.
  - Does not trigger enemy `thorns` counter vs attack cards (`card.kind === 'attack'`), nor consume first-attack bonuses (`reviewer_approval` / `warmup_script` / `gradientBonusDmg`); `previewCardDamage` stays consistent because it already only adds attack bonuses for `kind === 'attack'`.
- `CardView` visual identity (full and `compact` branches):
  - `GIFT_THEME` overriding rarity colors: border `theme.borderColor = '#0F766E'` (jade teal, distinct from attack red / skill navy / power obsidian / status crimson), `costBg: '#0F766E'`, `costText: '#FDE68A'`, `cardTint: '#FFFDF4'` champagne-ivory, `badgeText: '#0F766E'`, `cornerFill: '#D97706'`.
  - `KIND_META.gift`: ticket-notched outer silhouette (V-shaped notches on left/right edges centered at y≈217), matching `outerStrokePts` polygon, `pillBg: '#0F766E'`, `pillText: '#FDE68A'`.
  - Type banner row (y≈209–229): dashed perforation lines (`border-top: 1.5px dashed rgba(15,118,110,0.55)`) on both sides connecting the V notches to the gift pill; pill uses gift-teal/gold with bespoke gift-box emblem (`CardKindEmblem` `'gift'` branch) and `ui.kinds.gift`. Pill shape uses a clean ticket-chamfer distinct from chevron/power/attack shapes.
  - Subtitle under title: `GIFT // VOUCHER` (in `theme.badgeText` color). Art window: subtle ticket chamfer + small non-overlapping gold `GIFT` tag badge in top-right corner of art window (`pointer-events-none`).
  - Bottom micro-tag: `礼品卡 · 一次性消耗` / `ONE-SHOT VOUCHER`.
  - `BattleScreen` `spawnFlyingCard` treats `giftCard` as vanish animation (`exhaust: true` on flying fx), same as consumed items.

### 2.3 The 20 Gift Cards

All `kind: 'gift'`, `giftCard: true`, `isToken: true`, `owner: 'neutral'`, `exhaust: false` (consumption handled by dedicated `card.giftCard` branch in `playCard` settlement), no `upgrade`. Chinese description = `<effect text>` + `打出后从牌库移除。` (no `'永久'` to preserve existing hygiene test; no `「」` references). English descriptions end with `Remove from deck after play.` and English names avoid `'armor'` (case-insensitive) and CJK. Keyword terms used match exact localized keyword terms (`护栏` / `Guardrail`, `眩晕` / `Stunned`, `注意力` / `Attention`, `反击` / `Counter`).

Two new small `CardEffect` primitives added in `types.ts` + `executeEffectsPassMut` in `battle.ts`:
- `'draw_to_hand_limit'`: `drawCardsMut(next, player, Math.max(0, getMaxHandSize(player) - player.hand.length))`.
- `'refill_energy'`: `const gain = Math.max(0, player.maxEnergy - player.energy); if (gain > 0) { player.energy += gain; addEvent(next, 'player', 'buff', \`算力 +\${gain}\`); }`.

| # | id | zh Name | en Name | Cost | Target | Effect (`CardEffect[]`) | Price | artMotif | zh base text |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `gift_game_topup` | 游戏点卡 | Game Top-Up | 0 | enemy | `[{ type: 'damage', value: 30 }]` | 55 | `quant_matrix` | `造成 30 点伤害。` |
| 2 | `gift_supermarket` | 超市购物卡 | Supermarket Spree | 1 | self | `[{ type: 'draw_to_hand_limit', value: 1 }]` | 75 | `pages` | `将手牌补至上限。` |
| 3 | `gift_quota_reset` | 额度重置卡 | Quota Reset | 0 | self | `[{ type: 'refill_energy', value: 1 }]` | 85 | `circuit` | `算力回复至本回合上限。` |
| 4 | `gift_king_meal` | 霸王餐券 | Dine-and-Dash | 1 | self | `[{ type: 'heal', value: 30 }]` | 55 | `book_tea` | `回复 30 点生命。` |
| 5 | `gift_gym_pass` | 健身次卡 | Gym Day Pass | 0 | self | `[{ type: 'block', value: 30 }]` | 50 | `shield` | `获得 30 点护甲。` |
| 6 | `gift_coffee` | 咖啡卡 | Coffee Voucher | 0 | self | `[{ type: 'energy', value: 2 }]` | 45 | `spark` | `获得 2 点算力。` |
| 7 | `gift_data_topup` | 流量充值卡 | Data Top-Up | 1 | self | `[{ type: 'draw', value: 6 }]` | 55 | `deep_wave` | `抽 6 张牌。` |
| 8 | `gift_storewide` | 全场满减券 | Storewide Markdown | 1 | all_enemies | `[{ type: 'damage_all', value: 25 }]` | 70 | `whale_tail` | `对所有敌人造成 25 点伤害。` |
| 9 | `gift_arcade` | 街机投币卡 | Arcade Token Card | 0 | enemy | `[{ type: 'damage', value: 10, times: 3 }]` | 60 | `prism` | `造成 10 点伤害 3 次。` |
| 10 | `gift_fireworks` | 烟花兑换券 | Fireworks Voucher | 2 | all_enemies | `[{ type: 'damage_all', value: 42 }]` | 80 | `whale_star` | `对所有敌人造成 42 点伤害。` |
| 11 | `gift_iron_tally` | 免死铁券 | Iron Immunity Tally | 0 | self | `[{ type: 'gain_negate_hits', value: 3 }]` | 65 | `guardrail_wall` | `获得 3 层护栏。` |
| 12 | `gift_free_order` | 免单优惠券 | Free-Order Coupon | 0 | self | `[{ type: 'discount_random_hand', value: 3, secondaryValue: 1 }]` | 65 | `compass` | `随机令 3 张手牌本回合变为 0 费。` |
| 13 | `gift_double_cashback` | 双倍返利卡 | Double Cashback | 0 | self | `[{ type: 'gain_next_card_double', value: 1 }]` | 65 | `lora_branch` | `下 1 张牌触发两次。` |
| 14 | `gift_bone_sale` | 骨折促销卡 | Half-Price Blowout | 1 | enemy | `[{ type: 'zero_shot_halve_hp', value: 1, secondaryValue: 50 }]` | 80 | `eclipse` | `无视护甲，直接折半目标当前生命值（首领上限 50）。` |
| 15 | `gift_closure_order` | 停业整顿卡 | Closure Order | 0 | enemy | `[{ type: 'move_37_steal_armor_stun', value: 1 }]` | 65 | `root_terminal` | `夺取目标全部护甲并令其眩晕。` |
| 16 | `gift_insurance` | 理赔保障卡 | Claims Insurance | 1 | self | `[{ type: 'gain_halve_damage_turns', value: 2 }]` | 60 | `feather` | `接下来 2 回合受到的攻击伤害减半。` |
| 17 | `gift_self_defense` | 正当防卫卡 | Self-Defense Permit | 1 | self | `[{ type: 'turing_reflect_attacks_turn', value: 1 }]` | 70 | `hourglass` | `本回合所有敌方攻击伤害反噬攻击者自身。` |
| 18 | `gift_repost_like` | 转发集赞卡 | Repost & Like | 1 | all_enemies | `[{ type: 'attention_all_and_draw', value: 6, secondaryValue: 3 }]` | 70 | `server_cluster` | `对所有敌人施加注意力(6)，并抽 3 张牌。` |
| 19 | `gift_stab_vest` | 防刺体验卡 | Stab-Vest Trial | 0 | self | `[{ type: 'block', value: 15 }, { type: 'gain_thorns_turn', value: 18 }]` | 55 | `knot` | `获得 15 点护甲与 18 点反击。` |
| 20 | `gift_fiber_boost` | 光纤提速卡 | Fiber Boost Pass | 1 | self | `[{ type: 'enable_hot_reload_turn', value: 1 }]` | 60 | `glitch` | `本回合每打出 1 张牌，自动抽 1 张牌。` |

`GIFT_CARD_DEFS` defined as a `Record<string, CardDef>` (plus `GIFT_CARD_IDS` array) in `src/engine/data/cards.ts` and merged into `CARDS` via `Object.assign(CARDS, GIFT_CARD_DEFS)` right after `CARDS` declaration (or spread at end — appended at end so stable sort order in KnowledgeBase keeps existing first cards unchanged).

### 2.4 Shop Integration (`ShopState.giftCards?: ShopItemCard[]`)

- `ShopState` adds optional `giftCards?: ShopItemCard[]` (optional so existing test/Studio `ShopState` literals compile; legacy saves without it return `[]` via `run.shop.giftCards ?? []`, or fallback roll helper).
- `generateShop` rolls 2 distinct gift defIds from `GIFT_CARD_IDS` via `shuffleDeterministic` (advancing `rngState`), applies `applyPrice` (VIP 0.75 discount) to each gift's base price (we store base price lookup helper `getGiftCardBasePrice(defId)` in `cards.ts` or map in `run.ts` — store `giftBasePrice` on `CardDef`? Cleaner: `CardDef` optional `shopPrice?: number` so price data lives with the card def, testable and self-contained!). Let's use `shopPrice?: number` on `CardDef`; `generateShop` reads `getCardDef(defId).shopPrice ?? 60`.
- `buyShopGiftCard(run, itemId)`:
  - Requires `run.shop`, item exists and `!sold`, gold >= price, not locked by `turing_axiom_draft`.
  - Deducts gold, marks item `sold: true`, adds card via `addCardToRunDeck` (with `arch_seal` guarded against `giftCard`).
- `buyShopRelic` `justBoughtVip` also applies `discountRemaining` to `shop.giftCards` unsold items.
- `ShopScreen` UI:
  - New prop `onBuyGift: (itemId: string) => void` (wired in `App.tsx` and `StudioSandboxPanel.tsx`; required prop so no silent unwired buttons).
  - Dedicated `礼品卡专区` (`GIFT VOUCHERS`) section between `提示词展架` and lower `插件模块 / 权重清理站`.
  - Renders the 2 gift items as `CardView` (`giftCard` styling automatic via `defId`) + price buttons carrying **`data-shop-buy-gift`** (NOT `data-shop-buy-price`, preserving existing 5-price-button assertion in `verify-mobile.mjs`).
  - Desktop: click card or price button buys directly. Compact mobile: price button buys directly; card click opens inspect modal with buy button (extend existing `inspectId` modal state to `{ kind: 'card' | 'gift'; id: string }` or separate `inspectGiftId` state — separate `inspectGiftId` is simplest and avoids touching existing prompt inspect logic).
  - Compact layout fits single screen without clipping plugin buttons: use natural-height flow inside `FitStage` (avoid squeezing `pluginPanel` to zero by keeping explicit natural sizing for gift shelf and bounded `pluginGridMaxH`); verified across all 5 viewports with Playwright `measureScreen` + `assertButtonsFitContent`.

## 3. Camp (`微调`) 4-Way Tradeoff

Exact user-specified names in `ui.camp`:
- `restTitle`: zh `'全参微调'`, en `'Full Fine-Tuning'`
- `upgradeTitle`: zh `'提示词微调'`, en `'Prompt Tuning'`
- `pruneTitle`: zh `'剪枝'`, en `'Pruning'`
- `draftTitle`: zh `'LORA微调'`, en `'LoRA Tuning'`

Mechanics (`src/engine/run.ts`):
- `CAMP_PRUNE_HP_COST = 8` exported constant.
- `campRest` and `campUpgradeCard` unchanged (`quant_core` only locks rest; other options remain available). `campUpgradeCard` naturally ignores gift cards because they lack `upgrade`.
- `campPruneCard(run, cardUid)`:
  - Requires `run.phase === 'camp' && !run.campDone`, `run.hp > 8`, and card `cardUid` in `run.deck`.
  - Sets `hp: run.hp - 8` (>= 1 guaranteed), removes that card uid from `run.deck`, sets `campDone: true`.
- Draft choices:
  - `getCampDraftChoices(run): string[]` — returns `run.campCardChoices` if non-empty; otherwise deterministic fallback roll (`rollCardChoices(run.characterId, fallbackSeed, 3, 'normal').choices`) for legacy saves already in camp.
  - `enterMapNode` when `node.type === 'camp'` rolls 3 cards with `rollCardChoices(next.characterId, next.rngState, 3, 'normal')`, stores `next.campCardChoices = rolled.choices`, advances `next.rngState`. Also reset `campCardChoices: undefined` when leaving map node / advancing act / `returnToMap` cleanup where appropriate (`RunState.campCardChoices?: string[]` optional).
  - `campDraftCard(run, defId)` — requires `phase === 'camp' && !campDone` and `defId` in `getCampDraftChoices(run)`; calls `addCardToRunDeck(run, defId, false)`, sets `campDone: true`.

UI (`CampScreen.tsx`):
- 2×2 action grid (`grid-cols-2 grid-rows-2`) on compact portrait/landscape and 2×2 grid on desktop right panel:
  1. `01` 全参微调 — existing `campRest` (`Heart` icon, red accent).
  2. `02` 提示词微调 — opens `DeckModal` filter `!upgraded && upgrade` (`Sparkles`, gold accent).
  3. `03` 剪枝 — disabled when `run.hp <= 8`; opens `DeckModal` (all cards) (`Scissors` icon from `lucide-react`, violet accent `#7C3AED`), desc `移除牌库中 1 张卡牌，但失去 8 点生命。`, badge `失去 8 生命 · 移除 1 张牌` or `生命需高于 8 点`.
  4. `04` LORA微调 — always available before `campDone`; opens custom 3-card draft modal (`Layers` or `BookOpen` icon, blue accent `#2563EB`), desc `从 3 张随机提示词中挑选 1 张加入牌库。`, badge `三选一 · 扩充牌库`.
- Modal state replaces boolean `pickingUpgrade` with `activeModal: 'upgrade' | 'prune' | 'draft' | null`. Cancel/close on upgrade, prune, or draft modals does **not** consume `campDone`. Only engine success sets `campDone = true` (callbacks in `App.tsx`/`StudioSandboxPanel` call `campUpgradeCard`, `campPruneCard`, `campDraftCard`).
- Remove obsolete `deadlockLeaveButton` (`showDeadlockLeave`) since option 04 is always available to prevent soft-lock. Keep `donePanel` (with optional `campOutcomeText`? Keep simple: existing `doneHeadline`/`doneSub` + `returnToRoute` button) when `run.campDone`.
- New `ui.camp` fields: `pruneTitle`, `pruneDesc`, `pruneBadge(hpCost)`, `pruneLockedBadge(hpCost)`, `pruneModalTitle`, `draftTitle`, `draftDesc`, `draftBadge`, `draftModalTitle`, `draftModalSub`, plus updated `restTitle`/`upgradeTitle`/`intro` to reflect 4 choices. Compact card layout uses tighter text sizes so all 4 cards fit inside `FitStage` without `assertScreenLocked` failures.

## 4. Enemy Death Bug Fix (`BattleScreen.tsx` + `index.css`)

Root cause: `newlyDead.push(prev)` stored pre-hit enemy snapshot (`alive: true`, old `hp`), and render concatenated `[...livingEnemies, ...dyingEnemies]`, moving the keyed DOM node to the end of the flex row with `isDying = false` (old HP bar, `animate-enemy-hit` shake, then vanishing at 760ms without death animation).

Fix:
- Keep `dyingUntil: Record<string, number>` state (uid -> `expiresAt` ms) instead of `dyingEnemies` snapshot array.
- In `[battle.enemies, player.hp]` effect: when `prev && prev.alive && !e.alive`, set `dyingUntil[e.uid] = Date.now() + DEATH_HOLD_MS` (`DEATH_HOLD_MS = 860`); schedule cleanup timeout that prunes expired entries.
- Render `visibleEnemies = battle.enemies.filter((e) => e.alive || dyingUntil[e.uid] !== undefined)` **in `battle.enemies` order**. `key={enemy.uid}` never moves; dying enemy stays in its exact flex slot while living enemies do not reflow until slot removal after animation.
- Per enemy in render:
  - `isDying = !enemy.alive`; root container has `data-enemy-uid={enemy.alive ? enemy.uid : undefined}`, `data-enemy-dying={isDying ? 'true' : undefined}`, `data-dying-uid={isDying ? enemy.uid : undefined}`, `pointer-events-none` when dying, `onClick` ignored when dying.
  - HP bar + name render for both alive and dying (`{ (enemy.alive || isDying) && ... }` i.e. always for rendered entries): pass `hp={isDying ? 0 : enemy.hp}`, `delayedHp={isDying ? 0 : delayedHp}`, `block={isDying ? 0 : enemy.block}`. Wrap HP/name block in a `death-hud-fade` class when dying (`@keyframes deathHudFade` keeping opacity 1 for first 45% (~370ms) then fading to 0 by 100% (~860ms)) so `0 / maxHp` is clearly readable. Hide traits/overclock chips while dying; hide `EnemyIntentBadge`, targeting reticle, ground ring, and `previewHitDmg` while dying.
  - Sprite wrapper class: `isDying ? 'animate-enemy-die' : isHit ? 'animate-enemy-hit' : actingAnimClass` — plays full 720ms `enemyDie` + `death-slice` + `death-shard` + `death-stamp` (`isDying` branch now actually true), never `animate-enemy-hit` while dying.
- Final victory/defeat deferral (`useEffect` on `[battle.status]`): trigger result banner after ~520ms and call `onFinalizeBattle()` at ~1050ms so the last enemy's HP=0 and death shatter are visible before banner/transition.

## 5. Portrait Player HUD Lower Anchoring (`mobileLayout.ts` + `BattleScreen.tsx`)

- `computeHandFanLayout` result adds `visualTopFromBottom: number`: the highest resting card's visual top above the fan container's bottom edge. Computed from returned card anchors: for each card `i`, visual height above its bottom-center transform origin is `-(o.topRel)` from `rotatedOffsets(cardW, cardH, rotation)` (already computed in `evaluate`), so top above fan bottom = `cards[i].bottom + (-topRel_i)`; `visualTopFromBottom = max` over cards (0 when `count === 0`, clamped `<= H`). Cleanest computed inside `evaluate` where `offsets` are in scope and returned alongside `cards`.
- In `BattleScreen.tsx`:
  - Portrait (`compact-portrait` only):
    - `hudStripHeightPx = 78` (actual content height ~76px).
    - `hudBottomOffsetPx = fanBottomOffsetPx + fanLayout.visualTopFromBottom + 6` — places HUD bottom snugly above highest resting card (satisfies `minCardTop >= maxPartBottom - 1`), moving it down by ~40–70px.
    - Enemies container bottom on portrait: `calc(${Math.round(hudBottomOffsetPx + hudStripHeightPx + enemyClearancePx)}px + env(safe-area-inset-bottom, 0px))` where `enemyClearancePx = viewportH < 700 ? 16 : 28`. Keeps enemies higher in arena with clear separation above player HUD while satisfying `maxEnemyBottom <= hr.t + 4` (since container bottom is `hr.t - enemyClearancePx` and flex is `content-end`).
    - Compact landscape keeps current formulas (`hudStripHeightPx = 64`, `hudBottomOffsetPx = 60`, existing enemies bottom formula using `Math.max(...)`).

## 6. Desktop Drag Sync (`BattleScreen.tsx`)

- Delete desktop `{!isCompact && ... data-drag-ghost ...}` clone block (and unused `draggedCardForRender` / `ghostScale` if unused).
- Delete desktop `{!isCompact && inspectCard && ... data-card-inspect ...}` overlay (remove unused `inspectCard`, `inspectResolved`, `inspectScale` if unused — check `inspectScale` other usages first; `HOLD_TO_INSPECT_MS` / `inspectOpen` stays in hook to govern long-press cancel-on-release behavior without special overlay).
- Desktop real-card transforms on the single `[data-hand-card]` element:
  - `DESKTOP_PRESS_SCALE = 1.18`.
  - `desktopCardMotion(g, targeted)`:
    - `pressing`: `{ dx: 0, ty: -28 }`
    - `dragging` targeted (`enemy`): `{ dx: (g.x - g.startX) * 0.25, ty: -32 }`
    - `dragging` non-targeted: `{ dx: g.x - g.startX, ty: (g.y - g.startY) - 32 }`
  - `isDesktopHeld = !isCompact && Boolean(gesture && gesture.cardUid === inst.uid && (gesturePhase === 'pressing' || gesturePhase === 'dragging'))`.
  - When `isDesktopHeld`: `cardBottomCss = pos.bottom`, `cardTransform = translateX(-50%) translate3d(${m.dx}px, ${m.ty}px, 0) rotate(0deg) scale(${DESKTOP_PRESS_SCALE})`, `cardTransition = gesturePhase === 'dragging' ? 'none' : 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)'`, `cardZ = 98`, `cardOpacity = 1`.
  - Otherwise desktop: normal fan/hover pose with `cardOpacity = 1` (remove 0.25 / 0.92 placeholder opacities) and `cardTransition = 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease-out'` so release/cancel/Escape/pointercancel springs back smoothly to exact fan rest position.
  - `arrowGeo`: when `gesturePhase === 'dragging'` for `target === 'enemy'`, compute start `topY` from the held card's motion (compact uses `compactCardMotion`/`COMPACT_PRESS_SCALE`; desktop uses `desktopCardMotion`/`DESKTOP_PRESS_SCALE`), so arrow starts at the lifted card's top on both platforms.

## 7. Testing & Verification

- New Vitest file `src/engine/__tests__/giftAndCamp.test.ts` + additions to `src/ui/__tests__/mobileLayout.test.ts` (written first, verified RED before implementation):
  - 20 gift defs: `kind === 'gift'`, `giftCard === true`, `isToken === true`, unique ids, `shopPrice` set, none in `getRewardPoolForCharacter`, none with `upgrade`, EN translations complete (handled by existing i18n test too).
  - Shop generation produces exactly 2 distinct unsold gift items; `buyShopGiftCard` deducts gold & adds to `run.deck`; `turing_axiom_draft` blocks purchase; VIP discount applies and live-updates on buying VIP relic.
  - Played gift card (`gift_game_topup` 0-cost 30 dmg): deals 30 to target enemy, `run.deck` loses that uid immediately (even with `deferEndScreen = true`), lands in `exhaustPile` with `consumed: true`, not retrievable via `retrieve_discard_and_exhaust_zero`, not bounced by open-source/bounce buffs, does not trigger enemy `thorns` counterattack. Unplayed gift card discarded at end turn stays in `run.deck`.
  - `gift_supermarket` (`draw_to_hand_limit`) refills hand to `getMaxHandSize`; `gift_quota_reset` (`refill_energy`) refills energy to `maxEnergy` and subtracts 0 cost.
  - Camp: `campPruneCard` removes chosen uid, subtracts exactly 8 HP, sets `campDone`, rejects when `hp <= 8`, rejects repeat use; `getCampDraftChoices` returns 3 choices, `campDraftCard` adds chosen card and sets `campDone`; `enterMapNode` camp pre-rolls `campCardChoices`.
  - `computeHandFanLayout` `visualTopFromBottom` equals actual rotated highest card top offset above fan bottom across viewports.
- `scripts/verify-mobile.mjs` additions (and run existing suites for regression):
  - Multi-enemy death: kill first of 2–3 enemies -> during death window assert dying enemy x-center unchanged (did NOT move to end of row), has `data-enemy-dying="true"`, HP bar text contains `0 /`, `[data-enemy-uid]` count only counts living enemies, death fx (`animate-death-slice`) present, and element removed after ~1s; last-enemy kill still transitions to reward within default timeout.
  - Portrait HUD: assert HUD sits closer to hand cards than to enemies (`minCardTop - maxPartBottom` small, e.g. `<= 14`, and `hudAvatarTop - maxEnemyBottom >= 16`), not overlapping cards.
  - Desktop mouse drag: drag non-target card up -> same DOM node moved, opacity 1, zero `[data-drag-ghost], [data-card-inspect]` elements; drop inside hand zone -> springs back to initial rect within 2px; valid drag to arena / click-to-aim still works.
  - Shop gift purchase flow + Camp 4-option flow (prune HP cost, draft card pick) single-screen locked on mobile viewports + desktop.

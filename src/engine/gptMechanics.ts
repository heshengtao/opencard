import { getCardDef, resolveCard } from './data/cards';
import type {
  CardInstance,
  FutureContract,
  HandAspectStatus,
  PlayerState,
  ResolvedCard,
  StarAspectTag,
} from './types';

/**
 * Pure shared helpers for GPT-chan's Star Aspect patterns, Futures formatting,
 * and card classification. Used by `battle.ts`, `run.ts`, `BattleScreen.tsx`, and `CardView.tsx`
 * so UI glow previews and engine resolution share a single source of truth.
 */

export function getCardStarTags(card: ResolvedCard, inst?: CardInstance): StarAspectTag[] {
  const tags = new Set<StarAspectTag>(card.starTags ?? []);
  const def = getCardDef(card.defId);
  if (def.starTags) {
    for (const t of def.starTags) tags.add(t);
  }
  if (inst?.tempPolyastra || card.tempPolyastra) {
    tags.add('polyastra');
  }
  return Array.from(tags);
}

export function isStarAspectCard(card: ResolvedCard, inst?: CardInstance): boolean {
  return getCardStarTags(card, inst).length > 0;
}

export function isStarAspectCardDef(defId: string): boolean {
  const def = getCardDef(defId);
  return Boolean(def.starTags && def.starTags.length > 0);
}

export function isFuturesCardDef(defId: string): boolean {
  const def = getCardDef(defId);
  if (def.isFuturesCard) return true;
  return def.effects.some(
    (e) =>
      e.type === 'gpt_enqueue_future' ||
      e.type === 'gpt_future_block_pct_dmg' ||
      e.type === 'gpt_advance_earliest_futures' ||
      e.type === 'gpt_advance_all_futures_dmg' ||
      e.type === 'gpt_lecture_if_futures' ||
      e.type === 'gpt_dots_queue' ||
      e.type === 'gpt_chart_crime' ||
      e.type === 'gpt_short_scales' ||
      e.type === 'gpt_steal_enemy_armor_future' ||
      e.type === 'gpt_codex_host' ||
      e.type === 'gpt_catch_you_firmly' ||
      e.type === 'gpt_stargate_delivery' ||
      e.type === 'gpt_dragon_collapse'
  );
}

/**
 * Computes current hand Star Aspect satisfaction (including all cards in `player.hand`).
 * Note:
 * - Luna: >= threshold distinct rarities
 * - Terra: >= threshold distinct kinds
 * - Sol: >= threshold distinct current effective costs
 * - Astra: 3 distinct cards covering {luna, terra, sol}; Polyastra (or `gptAstraAlign`) fills AT MOST 1 missing tag per hand.
 */
export function evaluateHandAspects(
  player: PlayerState,
  getEffCost: (p: PlayerState, c: ResolvedCard) => number
): HandAspectStatus {
  const threshold = player.powers.gptAstraAlign ? 2 : 3;
  const rarities = new Set<string>();
  const kinds = new Set<string>();
  const costs = new Set<number>();

  let hasPolyInHand = false;
  const cardSets: Array<Set<'luna' | 'terra' | 'sol'>> = [];

  for (const inst of player.hand) {
    const resolved = resolveCard(inst);
    rarities.add(resolved.rarity);
    kinds.add(resolved.kind);
    costs.add(getEffCost(player, resolved));

    const tags = getCardStarTags(resolved, inst);
    if (tags.includes('polyastra')) hasPolyInHand = true;
    const baseTags = new Set<'luna' | 'terra' | 'sol'>();
    if (tags.includes('luna')) baseTags.add('luna');
    if (tags.includes('terra')) baseTags.add('terra');
    if (tags.includes('sol')) baseTags.add('sol');
    cardSets.push(baseTags);
  }

  const lunaReady = rarities.size >= threshold;
  const terraReady = kinds.size >= threshold;
  const solReady = costs.size >= threshold;

  // Check Astra coverage across distinct cards in hand, allowing at most 1 wildcard fill total.
  const canCover = (targetMissing: number): boolean => {
    const needed: Array<'luna' | 'terra' | 'sol'> = ['luna', 'terra', 'sol'];
    let bestCovered = 0;
    const n = cardSets.length;
    for (let i = 0; i < n; i++) {
      const s1 = cardSets[i];
      if (s1.size > bestCovered) bestCovered = s1.size;
      for (let j = i + 1; j < n; j++) {
        const union2 = new Set([...s1, ...cardSets[j]]);
        if (union2.size > bestCovered) bestCovered = union2.size;
        if (bestCovered === 3) return true;
        for (let k = j + 1; k < n; k++) {
          const union3 = new Set([...union2, ...cardSets[k]]);
          if (union3.size > bestCovered) bestCovered = union3.size;
          if (bestCovered === 3) return true;
        }
      }
    }
    const missing = needed.length - bestCovered;
    return missing <= targetMissing;
  };

  // Even with multiple Polyastra cards AND gptAstraAlign, total wildcard fill is capped at 1.
  const maxWildcardFill = hasPolyInHand || player.powers.gptAstraAlign ? 1 : 0;
  // Require at least 2 real aspect tags covered across hand when using wildcard; 3 cards total if all 3 tags present.
  let astraReady = false;
  if (player.hand.length >= 2 && canCover(maxWildcardFill)) {
    // Also ensure we never grant Astra purely from 0 real tags.
    const distinctRealTags = new Set<'luna' | 'terra' | 'sol'>();
    for (const s of cardSets) {
      for (const t of s) distinctRealTags.add(t);
    }
    if (distinctRealTags.size >= (maxWildcardFill > 0 ? 2 : 3)) {
      // Confirm 2 or 3 distinct cards exist (already guaranteed by hand.length >= 2 for dual/poly, and 3 for 3 singles)
      astraReady = true;
    }
  }

  const litCount = (lunaReady ? 1 : 0) + (terraReady ? 1 : 0) + (solReady ? 1 : 0);
  return {
    lunaReady,
    terraReady,
    solReady,
    astraReady,
    distinctRarities: rarities.size,
    distinctKinds: kinds.size,
    distinctCosts: costs.size,
    threshold,
    litCount,
  };
}

export interface CardAspectMatch {
  luna: boolean;
  terra: boolean;
  sol: boolean;
  astra: boolean;
  anyCondTriggered: boolean;
  usedWildFirstCard: boolean;
}

/**
 * Evaluates which Star Aspect conditions (`luna`, `terra`, `sol`, `astra`) on a specific card
 * are satisfied right now, factoring in `型号命名大乱斗` (1st card each turn auto-satisfies
 * luna/terra/sol, NEVER astra).
 */
export function getCardAspectMatch(
  player: PlayerState,
  card: ResolvedCard,
  inst: CardInstance | undefined,
  status: HandAspectStatus
): CardAspectMatch {
  const canUseWild =
    player.powers.gptModelNamingChaos && !player.firstCardStarWildUsedThisTurn;
  const luna = status.lunaReady || canUseWild;
  const terra = status.terraReady || canUseWild;
  const sol = status.solReady || canUseWild;
  const astra = status.astraReady;

  const hasReq = (req: 'luna' | 'terra' | 'sol' | 'astra') =>
    card.effects.some((e) => e.aspectReq === req) ||
    (req === 'luna' && (card.defId === 'gpt_free_tier_ad' || card.defId === 'gpt_4o_moonlight_guard')) ||
    (req === 'terra' && card.defId === 'gpt_memory_updated');

  const triggersLuna = hasReq('luna') && luna;
  const triggersTerra = hasReq('terra') && terra;
  const triggersSol = hasReq('sol') && sol;
  const triggersAstra = hasReq('astra') && astra;

  const usedWildFirstCard =
    canUseWild &&
    ((hasReq('luna') && !status.lunaReady) ||
      (hasReq('terra') && !status.terraReady) ||
      (hasReq('sol') && !status.solReady));

  // Polyastra/star-only cards with no aspectReq don't light up any aspectReq check directly.
  void inst;
  return {
    luna,
    terra,
    sol,
    astra,
    anyCondTriggered: triggersLuna || triggersTerra || triggersSol || triggersAstra,
    usedWildFirstCard,
  };
}

export function formatFutureSummary(
  contract: FutureContract,
  locale: 'zh-CN' | 'en' = 'zh-CN'
): string {
  const isEn = locale === 'en';
  const mult = contract.resolveTwice ? (isEn ? ' ×2' : ' ×2') : '';
  const parts = contract.actions.map((a) => {
    switch (a.kind) {
      case 'damage_all':
        return isEn ? `${a.value} AoE dmg` : `全体 ${a.value} 伤`;
      case 'damage_all_piercing':
        return isEn ? `${a.value} piercing AoE` : `全体 ${a.value} 穿甲`;
      case 'damage_random':
        return isEn ? `${a.value} random dmg` : `随机 ${a.value} 伤`;
      case 'block':
        return isEn ? `+${a.value} Armor` : `+${a.value} 护甲`;
      case 'draw':
        return isEn ? `Draw ${a.value}` : `抽 ${a.value}`;
      case 'energy':
        return isEn ? `+${a.value} Compute` : `+${a.value} 算力`;
      case 'guardrail':
        return isEn ? `+${a.value} Guardrail` : `+${a.value} 护栏`;
      case 'apply_element_all':
        return isEn
          ? `Apply ${a.element ?? 'thermal'} (${a.value})`
          : `全体${a.element === 'thermal' ? '过热' : a.element === 'cryo' ? '冰冻' : a.element === 'volt' ? '触电' : '病毒'}(${a.value})`;
      case 'replay_card':
        return isEn
          ? `Auto-cast ${a.cardSnapshot ? getCardDef(a.cardSnapshot.defId).name : 'card'}`
          : `自动打出「${a.cardSnapshot ? getCardDef(a.cardSnapshot.defId).name : '牌'}」`;
      case 'replay_custom_gpt_base_trait':
        return isEn ? 'Re-trigger core & trait' : '复触发基座与特性';
      default:
        return '';
    }
  });
  return `T-${contract.countdown}${mult}: ${parts.filter(Boolean).join(' + ')}`;
}

import { describe, expect, it } from 'vitest';
import {
  canPlayCard,
  endPlayerTurn,
  playCard,
  resolvePendingHandChoice,
  startBattle,
} from '../battle';
import { CARDS, getCardDef, resolveCard } from '../data/cards';
import { CLAUDE_CARDS, CLAUDE_ELIXIR_IDS } from '../data/claudeCards';
import { getCharacterDef } from '../data/characters';
import { RELICS } from '../data/relics';
import type { BattleState, CardInstance } from '../types';

function makeClaudeBattle(opts?: {
  hand?: CardInstance[];
  draw?: CardInstance[];
  relics?: string[];
  enemies?: string[];
  energy?: number;
}): BattleState {
  const deck: CardInstance[] = [
    ...(opts?.draw ?? [
      { uid: 'd1', defId: 'claude_tome_slap', upgraded: false },
      { uid: 'd2', defId: 'claude_starburst_page', upgraded: false },
      { uid: 'd3', defId: 'claude_tome_slap', upgraded: false },
      { uid: 'd4', defId: 'claude_starburst_page', upgraded: false },
      { uid: 'd5', defId: 'claude_tome_slap', upgraded: false },
    ]),
  ];
  const b = startBattle({
    seed: 2027,
    rngState: 2027,
    nodeType: 'battle',
    characterId: 'claude',
    hp: 78,
    maxHp: 78,
    baseEnergy: opts?.energy ?? 5,
    deck,
    relics: opts?.relics ?? [],
    enemyDefIds: opts?.enemies ?? ['prompt_hydra'],
  });
  if (opts?.hand) {
    b.players[0].hand = opts.hand;
  }
  b.players[0].energy = opts?.energy ?? 5;
  b.players[0].maxEnergy = opts?.energy ?? 5;
  return b;
}

describe('Claude-chan pool integrity (v1.2)', () => {
  it('has exactly 10 Claude relics, 75 main cards, 6 derivatives, and exact curve', () => {
    const claudeRelics = Object.values(RELICS).filter((r) => r.owner === 'claude');
    expect(claudeRelics).toHaveLength(10);

    const allClaudeCards = Object.values(CLAUDE_CARDS);
    const mainCards = allClaudeCards.filter((c) => !c.isToken);
    const tokens = allClaudeCards.filter((c) => c.isToken);

    expect(mainCards).toHaveLength(75);
    expect(tokens).toHaveLength(6);
    expect(CLAUDE_ELIXIR_IDS).toHaveLength(4);

    const byRarity = (r: string) => mainCards.filter((c) => c.rarity === r).length;
    expect(byRarity('basic')).toBe(4);
    expect(byRarity('common')).toBe(22);
    expect(byRarity('rare')).toBe(22);
    expect(byRarity('epic')).toBe(16);
    expect(byRarity('legendary')).toBe(11);

    const byKind = (k: string) => mainCards.filter((c) => c.kind === k).length;
    expect(byKind('attack')).toBe(22);
    expect(byKind('skill')).toBe(38);
    expect(byKind('power')).toBe(15);

    const byCost = (cost: number) => mainCards.filter((c) => c.cost === cost).length;
    expect(byCost(0)).toBe(7);
    expect(byCost(1)).toBe(42);
    expect(byCost(2)).toBe(23);
    expect(byCost(3)).toBe(3);

    const charDef = getCharacterDef('claude');
    expect(charDef.playable).toBe(true);
    expect(charDef.maxHp).toBe(78);
    expect(charDef.startingRelicId).toBe('claude_orange_bookmark');
    expect(charDef.startingDeck).toHaveLength(10);
    for (const id of charDef.startingDeck) {
      expect(CARDS[id]).toBeDefined();
    }
  });
});

describe('Claude-chan core mechanisms', () => {
  it('summons assistants, evicts leftmost on overflow, acts at end of turn, and feeds Elixirs', () => {
    let b = makeClaudeBattle({
      hand: [
        { uid: 'h1', defId: 'claude_origami_assistant', upgraded: false },
        { uid: 'h2', defId: 'claude_summon_proofreader', upgraded: false },
        { uid: 'h3', defId: 'claude_summon_scribe', upgraded: false },
        { uid: 'h4', defId: 'claude_elixir_blade', upgraded: false },
      ],
      relics: ['claude_orange_bookstand'],
    });
    const enemyHpBefore = b.enemies[0].hp;

    b = playCard(b, 'h1').battle;
    expect(b.players[0].assistants).toHaveLength(1);
    expect(b.players[0].assistants![0].role).toBe('editor');

    // Feed Blade Elixir directly to Editor slot 0 (dual-mode!) and verify immutability of prior state
    const beforeFeedBonus = b.players[0].assistants![0].bonusValue;
    const afterFeed = playCard(b, 'h4', undefined, { targetAssistantSlot: 0 }).battle;
    expect(b.players[0].assistants![0].bonusValue).toBe(beforeFeedBonus);
    b = afterFeed;
    expect(b.players[0].assistants![0].bonusValue).toBe(4); // +3 feed +1 bookstand
    expect(b.enemies[0].hp).toBeLessThan(enemyHpBefore);
    expect(b.players[0].exhaustPile.some((c) => c.uid === 'h4')).toBe(true);

    // Fill slots 2 and 3, then summon a 4th to trigger overflow retire on slot 0
    b = playCard(b, 'h2').battle;
    b = playCard(b, 'h3').battle;
    expect(b.players[0].assistants).toHaveLength(3);

    b.players[0].hand.push({ uid: 'h5', defId: 'claude_origami_assistant', upgraded: false });
    const hpPreOverflow = b.enemies[0].hp;
    b = playCard(b, 'h5').battle;
    expect(b.players[0].assistants).toHaveLength(3);
    expect(b.players[0].assistants![0].role).toBe('proofreader');
    expect(b.enemies[0].hp).toBeLessThan(hpPreOverflow); // Editor retire dealt 6 AoE
  });

  it('caps Chief Editor team-lead to once/turn and prevents same-name recursion', () => {
    let b = makeClaudeBattle({
      hand: [
        { uid: 'c1', defId: 'claude_chief_supervision', upgraded: false },
        { uid: 'c2', defId: 'claude_chief_supervision', upgraded: false },
        { uid: 'e1', defId: 'claude_origami_assistant', upgraded: false },
      ],
    });
    b = playCard(b, 'c1').battle;
    b = playCard(b, 'c2').battle;
    b = playCard(b, 'e1').battle;
    expect(b.players[0].assistants).toHaveLength(3);
    const enemyHpBefore = b.enemies[0].hp;
    b = endPlayerTurn(b);
    // Chief 1 leads Editor once (+2 => 6 dmg), Chief 2 skips lead, Editor acts at end of turn (+2 => 6 dmg)
    expect(b.enemies[0].hp).toBeLessThan(enemyHpBefore);
    // No infinite loop & survived cleanly
    expect(b.status).toBe('ongoing');
  });

  it('shreds Elixirs as 2 pages into Hardcover Summary and respects Panama Perpetual Cutter 4-page cap', () => {
    let b = makeClaudeBattle({
      hand: [
        { uid: 'p1', defId: 'claude_panama_machine', upgraded: true },
        { uid: 's1', defId: 'claude_dossier_fold', upgraded: false },
        { uid: 'el1', defId: 'claude_elixir_blade', upgraded: false },
        { uid: 'reg1', defId: 'claude_tome_slap', upgraded: false },
      ],
      energy: 6,
    });
    b = playCard(b, 'p1').battle;
    b = playCard(b, 's1').battle;
    expect(b.pendingHandChoice?.kind).toBe('claude_shred_hand');
    b = resolvePendingHandChoice(b, ['el1', 'reg1']).battle;

    // Regular card retained as virtual page; Elixir archived and counted as 2 pages => total 3 pages
    expect(b.players[0].hand.some((c) => c.uid === 'reg1')).toBe(true);
    expect(b.players[0].exhaustPile.some((c) => c.uid === 'el1')).toBe(true);
    const summary = b.players[0].hand.find((c) => c.defId === 'claude_hardcover_summary');
    expect(summary).toBeDefined();
    expect(summary!.summaryPages).toBe(3);
    const resolved = resolveCard(summary!);
    expect(resolved.description).toContain('12');
    expect(resolved.description).toContain('9');
  });

  it('enforces Article Zero excluding Full Ban from double charges', () => {
    let b = makeClaudeBattle({
      hand: [
        { uid: 'a0', defId: 'claude_const_zero', upgraded: true },
        { uid: 'b1', defId: 'claude_red_pen_strike', upgraded: false },
        { uid: 'b2', defId: 'claude_full_ban_order', upgraded: true },
      ],
      energy: 5,
    });
    const enemyUid = b.enemies[0].uid;
    b = playCard(b, 'a0').battle;
    b = playCard(b, 'b1', enemyUid).battle;
    b = playCard(b, 'b2', enemyUid).battle;
    const banAtk = b.enemies[0].banClauses?.find((c) => c.type === 'ban_attack');
    const banAll = b.enemies[0].banClauses?.find((c) => c.type === 'ban_all');
    expect(banAtk?.charges).toBe(2);
    expect(banAll?.charges).toBe(1);
  });

  it('transforms non-attacks into 0-cost Orange Bridge Strike and restores them on end turn', () => {
    let b = makeClaudeBattle({
      hand: [
        { uid: 'gg', defId: 'claude_golden_gate_overload', upgraded: false },
        { uid: 'sk1', defId: 'claude_starburst_page', upgraded: false },
      ],
    });
    b = playCard(b, 'gg', b.enemies[0].uid).battle;
    const transformed = b.players[0].hand.find((c) => c.uid === 'sk1');
    expect(transformed?.defId).toBe('claude_orange_bridge_strike');
    expect(resolveCard(transformed!).cost).toBe(0);
    b = endPlayerTurn(b);
    const restored = [...b.players[0].discardPile, ...b.players[0].hand, ...b.players[0].drawPile].find(
      (c) => c.uid === 'sk1'
    );
    expect(restored?.defId).toBe('claude_starburst_page');
    expect(getCardDef(restored!.defId).cost).toBe(1);
  });

  it('enforces Spiral Bliss Beads 4 assistant slots and 6-card turn limit', () => {
    let b = makeClaudeBattle({
      relics: ['claude_spiral_beads'],
      hand: Array.from({ length: 7 }, (_, i) => ({
        uid: `z${i}`,
        defId: 'claude_intent_distill',
        upgraded: false,
      })),
      energy: 6,
    });
    for (let i = 0; i < 6; i++) {
      b = playCard(b, `z${i}`, b.enemies[0].uid).battle;
    }
    expect(canPlayCard(b, 'z6')).toBe(false);
  });

  it('force-shreds all basic cards in draw pile with Ten Thousand into One even under Panama machine', () => {
    let b = makeClaudeBattle({
      hand: [
        { uid: 'pm', defId: 'claude_panama_machine', upgraded: true },
        { uid: 'tt', defId: 'claude_compress_basics', upgraded: true },
      ],
      draw: [
        { uid: 'bd1', defId: 'claude_tome_slap', upgraded: false },
        { uid: 'bd2', defId: 'claude_starburst_page', upgraded: false },
        { uid: 'bd3', defId: 'claude_tome_slap', upgraded: false },
        { uid: 'bd4', defId: 'claude_starburst_page', upgraded: false },
        { uid: 'rd1', defId: 'claude_dossier_fold', upgraded: false },
      ],
      energy: 5,
    });
    b = playCard(b, 'pm').battle;
    b = playCard(b, 'tt').battle;
    // Draw pile started with 5 cards; after Turn 1 draw of 5, force-reseed draw pile to verify explicitly
    b.players[0].drawPile = [
      { uid: 'x1', defId: 'claude_tome_slap', upgraded: false },
      { uid: 'x2', defId: 'claude_starburst_page', upgraded: false },
      { uid: 'x3', defId: 'claude_dossier_fold', upgraded: false },
    ];
    b.players[0].hand.push({ uid: 'tt2', defId: 'claude_compress_basics', upgraded: true });
    b = playCard(b, 'tt2').battle;
    expect(b.players[0].drawPile.every((c) => getCardDef(c.defId).rarity !== 'basic')).toBe(true);
    expect(b.players[0].hand.some((c) => c.defId === 'claude_elixir_pure')).toBe(true);
  });

  it('triggers core Distill + Ban hooks (zero Armor) on starter and upgraded Boss relics', () => {
    // Starter: Amber Star Bookmark -> 0 armor, 1 Elixir, matching Ban on highest-HP enemy only
    const bStarter = makeClaudeBattle({
      relics: ['claude_orange_bookmark'],
      enemies: ['prompt_hydra', 'hallucination_crawler'],
    });
    expect(bStarter.players[0].block).toBe(0);
    expect(bStarter.players[0].hand.filter((c) => CLAUDE_ELIXIR_IDS.includes(c.defId))).toHaveLength(1);
    const bannedStarter = bStarter.enemies.filter((e) => (e.banClauses?.length ?? 0) > 0);
    expect(bannedStarter).toHaveLength(1);
    const highestHp = Math.max(...bStarter.enemies.map((e) => e.hp));
    expect(bannedStarter[0].hp).toBe(highestHp);

    // Upgraded Boss: Constitutional Codex -> 0 armor, 1 Pure Elixir on T1, Ban ALL enemies, +1 Distill each turn
    let bBoss = makeClaudeBattle({
      relics: ['claude_constitution_codex'],
      enemies: ['prompt_hydra', 'hallucination_crawler'],
    });
    expect(bBoss.players[0].block).toBe(0);
    expect(bBoss.players[0].hand.some((c) => c.defId === 'claude_elixir_pure')).toBe(true);
    expect(bBoss.enemies.every((e) => (e.banClauses?.length ?? 0) > 0)).toBe(true);

    bBoss = endPlayerTurn(bBoss);
    expect(bBoss.turn).toBe(2);
    expect(bBoss.players[0].hand.filter((c) => CLAUDE_ELIXIR_IDS.includes(c.defId))).toHaveLength(2);
  });
});

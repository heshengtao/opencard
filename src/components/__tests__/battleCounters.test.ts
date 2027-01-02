import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { startBattle } from '../../engine/battle';
import { createInitialRun } from '../../engine/run';
import { I18nProvider } from '../../i18n';
import { BattleScreen } from '../BattleScreen';
import { CharacterSelectScreen } from '../CharacterSelectScreen';
import { EnemyTraitBadges, getCounterArtUrl } from '../GameArtUI';

vi.mock('../FitStage', () => ({
  FitStage: ({ children }: { children: ReactNode }) => createElement('div', null, children),
}));

function renderBattleFor(characterId: 'gpt' | 'deepseek', mutate?: (b: ReturnType<typeof startBattle>) => void) {
  const run = createInitialRun(characterId, 12345);
  const battle = startBattle({
    seed: 12345,
    rngState: 12345,
    nodeType: 'battle',
    characterId,
    hp: run.hp,
    maxHp: run.maxHp,
    baseEnergy: run.baseEnergy,
    deck: run.deck,
    relics: run.relics,
    enemyDefIds: ['en_overheat_fan'],
  });
  mutate?.(battle);
  return renderToStaticMarkup(
    createElement(
      I18nProvider,
      null,
      createElement(BattleScreen, {
        run: { ...run, battle },
        battle,
        fullDeck: run.deck,
        floor: 1,
        gold: 95,
        onPlayCard: () => {},
        onEndTurn: () => {},
        onReturnHome: () => {},
        onRestartRun: () => {},
      })
    )
  );
}

describe('Unified player & enemy battle counters', () => {
  it('resolves relic-origin counter art URLs for Futures relics', () => {
    const wp = getCounterArtUrl('gpt_futures_whitepaper', 'hourglass');
    expect(wp.isRelic).toBe(true);
    expect(wp.primary).toBe('/assets/relics/gpt_futures_whitepaper.webp');

    const card = getCounterArtUrl('gpt_coming_weeks', 'hourglass');
    expect(card.isRelic).toBe(false);
    expect(card.primary).toBe('/assets/cards/art/gpt_coming_weeks.webp');
  });

  it('renders GPT-chan aspects and Futures inside player status badges without DeepSeek counters or floating strip', () => {
    const html = renderBattleFor('gpt', (b) => {
      b.players[0].zeroCostPlayedThisTurn = 2;
    });
    expect(html).not.toContain('data-gpt-hud="true"');
    expect(html).toContain('data-player-status-badges="true"');
    expect(html).toContain('data-counter-badge="gpt_aspect_luna"');
    expect(html).toContain('data-counter-badge="gpt_aspect_terra"');
    expect(html).toContain('data-counter-badge="gpt_aspect_sol"');
    expect(html).toContain('data-counter-badge="gpt_aspect_astra"');
    expect(html).toContain('data-counter-badge="fut_');
    expect(html).not.toContain('data-counter-badge="played"');
    expect(html).not.toContain('data-counter-badge="zturn"');
  });

  it('keeps DeepSeek think and 0-cost counters on DeepSeek without GPT aspects', () => {
    const html = renderBattleFor('deepseek', (b) => {
      b.players[0].zeroCostPlayedThisTurn = 1;
    });
    expect(html).toContain('data-counter-badge="played"');
    expect(html).toContain('data-counter-badge="zturn"');
    expect(html).not.toContain('data-counter-badge="gpt_aspect_luna"');
    expect(html).not.toContain('data-gpt-hud="true"');
  });

  it('renders enemy buffs, debuffs, elements, armor steal, and traits as unified StatusCounterBadge tiles and deduplicates multi_hp_bars', () => {
    const run = createInitialRun('gpt', 99);
    const battle = startBattle({
      seed: 99,
      rngState: 99,
      nodeType: 'boss',
      characterId: 'gpt',
      hp: 80,
      maxHp: 80,
      baseEnergy: 3,
      deck: run.deck,
      relics: run.relics,
      enemyDefIds: ['en_overheat_fan'],
    });
    const enemy = battle.enemies[0];
    enemy.overclock = 3;
    enemy.exposeBonus = 2;
    enemy.hpBarsTotal = 2;
    enemy.hpBarsRemaining = 2;
    enemy.elements = { thermal: 2, cryo: 1 };
    enemy.traits = [{ id: 'multi_hp_bars', value: 2 }, { id: 'qps_limiter', value: 6 }];
    battle.players[0].enemyArmorStealTargets = {
      [enemy.uid]: { cap: 10, turnsLeft: 2 },
    };

    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        null,
        createElement(EnemyTraitBadges, { enemy, player: battle.players[0] })
      )
    );
    expect(html).toContain('data-enemy-status-badges="true"');
    expect(html).toContain('data-enemy-badge="overclock"');
    expect(html).toContain('data-enemy-badge="expose"');
    expect(html).toContain('data-enemy-badge="el_thermal"');
    expect(html).toContain('data-enemy-badge="el_cryo"');
    expect(html).toContain('data-enemy-badge="armor_steal"');
    expect(html).toContain('data-enemy-badge="hpbars"');
    expect(html).toContain('data-enemy-badge="qps_limiter"');
    expect(html).not.toContain('data-enemy-badge="multi_hp_bars"');
    expect(html).toContain('status-counter-num');
  });

  it('renders Tenuki and Undo Turn standalone action buttons inside player status badges rail', () => {
    const run = createInitialRun('deepseek', 222);
    const battle = startBattle({
      seed: 222,
      rngState: 222,
      nodeType: 'battle',
      characterId: 'deepseek',
      hp: run.hp,
      maxHp: run.maxHp,
      baseEnergy: run.baseEnergy,
      deck: run.deck,
      relics: ['cp_tenuki', 'cp_ko_takeback'],
      enemyDefIds: ['en_overheat_fan'],
    });
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        null,
        createElement(BattleScreen, {
          run: { ...run, relics: ['cp_tenuki', 'cp_ko_takeback'], battle },
          battle,
          fullDeck: run.deck,
          floor: 1,
          gold: 95,
          onPlayCard: () => {},
          onEndTurn: () => {},
          onTenuki: () => {},
          onKoTakeback: () => {},
          onReturnHome: () => {},
          onRestartRun: () => {},
        })
      )
    );
    const railStart = html.indexOf('data-player-status-badges="true"');
    expect(railStart).toBeGreaterThan(-1);
    const actionGroupIdx = html.indexOf('data-battle-action-group="true"');
    const tenukiIdx = html.indexOf('data-battle-action="tenuki"');
    const koIdx = html.indexOf('data-battle-action="ko-takeback"');
    const handLimitIdx = html.indexOf('data-counter-badge="hand_limit"', railStart);
    expect(actionGroupIdx).toBeGreaterThan(railStart);
    expect(tenukiIdx).toBeGreaterThan(actionGroupIdx);
    expect(koIdx).toBeGreaterThan(tenukiIdx);
    if (handLimitIdx !== -1) {
      expect(koIdx).toBeLessThan(handLimitIdx);
    }
    expect(html).not.toContain('fixed right-3 top-[64px]');
  });

  it('renders unified ArkFrame stress rules button with no lock threshold (0/10 enabled)', () => {
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        null,
        createElement(CharacterSelectScreen, {
          selectedId: 'deepseek',
          mode: 'standard',
          stressLevel: 0,
          onChangeStress: () => {},
          onSelect: () => {},
          onBack: () => {},
          onStartRun: () => {},
        })
      )
    );
    expect(html).toContain('data-stress-selector="true"');
    expect(html).toContain('0/10');
    const rulesIdx = html.indexOf('data-stress-rules-btn="true"');
    expect(rulesIdx).toBeGreaterThan(-1);
    const rulesSnippet = html.slice(rulesIdx, rulesIdx + 900);
    expect(rulesSnippet).not.toContain('underline');
    expect(rulesSnippet).toContain('<polygon');
    const incIdx = html.indexOf('data-stress-inc="true"');
    expect(incIdx).toBeGreaterThan(-1);
    const incTag = html.slice(incIdx, html.indexOf('>', incIdx) + 1);
    expect(incTag).not.toMatch(/\sdisabled(?:=""|=|\s|>)/);
  });
});

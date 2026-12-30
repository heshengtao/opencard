import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/cards';
import { CHARACTERS } from '../data/characters';
import { getEndlessLoopScaling, getGlobalActNumber } from '../data/acts';
import { startBattle } from '../battle';
import {
  buildRunLeaderboardPayload,
  computeRunScore,
  formatCountdown,
  getDailyChallengeConfig,
  getDailyDateString,
  getMsUntilNextDailyReset,
  hashDateToSeed,
} from '../modes';
import {
  advanceToNextAct,
  claimRewardGold,
  continueRunIntoEndless,
  createDailyRun,
  createEndlessRun,
  createInitialRun,
  pickRewardCard,
} from '../run';
import {
  deleteHistoryCodename,
  recordLocalRunStats,
  rollNewGuestCodename,
  type IdentityState,
} from '../../services/identity';
import { mergeCareerStats } from '../../services/profileApi';
import type { RunState } from '../types';
import {
  generateGuestCodename,
  isValidGuestCodename,
  splitGuestCodename,
} from '../../shared/codenames';

describe('Guest codenames', () => {
  it('generates valid curated AI-meme codenames (ZH & EN) and rejects arbitrary text', () => {
    for (let i = 0; i < 40; i++) {
      const name = generateGuestCodename();
      expect(isValidGuestCodename(name)).toBe(true);
      const parts = splitGuestCodename(name);
      expect(parts.label.length).toBeGreaterThan(2);
      expect(parts.tag).toMatch(/^#\d{4}$/);

      const enName = generateGuestCodename('en');
      expect(isValidGuestCodename(enName)).toBe(true);
      expect(enName).toMatch(/^[A-Za-z0-9 -]+ #\d{4}$/);
      const enParts = splitGuestCodename(enName);
      expect(enParts.label.length).toBeGreaterThan(3);
      expect(enParts.tag).toMatch(/^#\d{4}$/);
    }
    expect(isValidGuestCodename('evil_user #1234')).toBe(false);
    expect(isValidGuestCodename('Bad Name #1234')).toBe(false);
    expect(isValidGuestCodename('Slow-Thinking Whale')).toBe(false);
    expect(isValidGuestCodename('Slow-Thinking Whale #0123')).toBe(false);
    expect(isValidGuestCodename('慢思考的鲸鱼')).toBe(false);
    expect(isValidGuestCodename('慢思考的鲸鱼 #0123')).toBe(false);
    expect(isValidGuestCodename('慢思考的鲸鱼 #1234 extra')).toBe(false);
    expect(isValidGuestCodename('')).toBe(false);
  });

  it('deletes history codenames cleanly and replaces active name when needed', () => {
    const first = generateGuestCodename('en');
    const second = generateGuestCodename('en');
    const base: IdentityState = {
      guestToken: 'g_testtoken12345',
      activeCodename: first,
      historyCodenames: [
        { codename: first, uses: 2, lastUsedAt: 2 },
        { codename: second, uses: 1, lastUsedAt: 1 },
      ],
      localStats: { standardClears: 0, dailyBests: {} },
    };

    // Delete inactive entry
    const afterInactive = deleteHistoryCodename(base, second, 'en');
    expect(afterInactive.activeCodename).toBe(first);
    expect(afterInactive.historyCodenames.map((h) => h.codename)).toEqual([first]);

    // Delete active entry when another exists -> promotes remaining entry
    const afterPromote = deleteHistoryCodename(base, first, 'en');
    expect(afterPromote.activeCodename).toBe(second);
    expect(afterPromote.historyCodenames.map((h) => h.codename)).toEqual([second]);

    // Delete sole remaining entry -> generates fresh valid EN replacement
    const afterSole = deleteHistoryCodename(afterInactive, first, 'en');
    expect(afterSole.activeCodename).not.toBe(first);
    expect(isValidGuestCodename(afterSole.activeCodename)).toBe(true);
    expect(afterSole.activeCodename).toMatch(/^[A-Za-z0-9 -]+ #\d{4}$/);
    expect(afterSole.historyCodenames).toHaveLength(1);

    // Reroll with EN locale yields English name
    const rerolled = rollNewGuestCodename(afterSole, 'en');
    expect(isValidGuestCodename(rerolled.activeCodename)).toBe(true);
    expect(rerolled.activeCodename).toMatch(/^[A-Za-z0-9 -]+ #\d{4}$/);
  });
});

describe('Daily Benchmark mode', () => {
  it('computes UTC+8 daily dates and reset countdown accurately', () => {
    // 2026-12-27 16:00:00 UTC === 2026-12-28 00:00:00 UTC+8
    const midnightUtc8 = Date.UTC(2026, 11, 27, 16, 0, 0);
    expect(getDailyDateString(midnightUtc8)).toBe('2026-12-28');
    expect(getDailyDateString(midnightUtc8 - 1000)).toBe('2026-12-27');
    expect(formatCountdown(getMsUntilNextDailyReset(midnightUtc8 + 3600_000))).toBe('23:00:00');
  });

  it('produces identical deterministic configs for the same date and varies across dates', () => {
    const a1 = getDailyChallengeConfig('2026-12-28');
    const a2 = getDailyChallengeConfig('2026-12-28');
    const b = getDailyChallengeConfig('2026-12-29');

    expect(a1).toEqual(a2);
    expect(a1.startingDeckIds).toHaveLength(12);
    expect(hashDateToSeed('2026-12-28')).not.toBe(hashDateToSeed('2026-12-29'));
    expect(a1.seed).not.toBe(b.seed);

    const run1 = createDailyRun('2026-12-28');
    const run2 = createDailyRun('2026-12-28');
    expect(run1.mode).toBe('daily');
    expect(run1.dailyDate).toBe('2026-12-28');
    expect(run1.seed).toBe(run2.seed);
    expect(run1.relics).toEqual(run2.relics);
    const starterRelic = CHARACTERS[a1.characterId].startingRelicId;
    expect(a1.startingRelicId).not.toBe(starterRelic);
    expect(run1.relics).toEqual([a1.startingRelicId]);
    expect(run1.deck.map((c) => c.defId)).toEqual(run2.deck.map((c) => c.defId));
    expect(run1.map.map((n) => `${n.id}:${n.type}`)).toEqual(
      run2.map.map((n) => `${n.id}:${n.type}`)
    );
  });

  it('replaces the character starter relic with the random daily relic across 14 dates', () => {
    const startUtc = Date.UTC(2026, 11, 20);
    for (let day = 0; day < 14; day++) {
      const d = new Date(startUtc + day * 24 * 60 * 60 * 1000);
      const dateStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
        d.getUTCDate()
      ).padStart(2, '0')}`;
      const cfg = getDailyChallengeConfig(dateStr);
      const starterRelic = CHARACTERS[cfg.characterId].startingRelicId;
      expect(cfg.startingRelicId, `date ${dateStr}`).not.toBe(starterRelic);
      const run = createDailyRun(dateStr);
      expect(run.relics, `date ${dateStr}`).toHaveLength(1);
      expect(run.relics).toEqual([cfg.startingRelicId]);
      expect(run.relics).not.toContain(starterRelic);
    }
  });

  it('never rolls co-op-only or mythic cards in daily starting decks across all 365 days of 2026', () => {
    const startUtc = Date.UTC(2026, 0, 1);
    for (let day = 0; day < 365; day++) {
      const d = new Date(startUtc + day * 24 * 60 * 60 * 1000);
      const dateStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
        d.getUTCDate()
      ).padStart(2, '0')}`;
      const cfg = getDailyChallengeConfig(dateStr);
      expect(cfg.startingDeckIds, `date ${dateStr}`).toHaveLength(12);
      for (const id of cfg.startingDeckIds) {
        const def = CARDS[id];
        expect(def, `unknown card ${id} on ${dateStr}`).toBeDefined();
        expect(def.coopOnly, `coop card ${id} leaked on ${dateStr}`).toBeFalsy();
        expect(def.rarity, `mythic card ${id} leaked on ${dateStr}`).not.toBe('mythic');
      }
    }

    const sanitized = createInitialRun('deepseek', 123, {
      startingDeckIds: ['ds_whale_leap', 'coop_shield_link'],
    });
    expect(sanitized.deck.some((c) => c.defId === 'coop_shield_link')).toBe(false);
    expect(sanitized.deck.some((c) => c.defId === 'ds_whale_leap')).toBe(true);
  });
});

describe('Endless Stress mode & scaling', () => {
  it('wraps Act 3 -> Loop 2 Act 1 and continues standard victory into Endless', () => {
    const endless = createEndlessRun('deepseek', 2026);
    expect(endless.mode).toBe('endless');
    expect(endless.loop).toBe(1);
    const act3 = { ...endless, act: 3 as const };
    const loop2 = advanceToNextAct(act3);
    expect(loop2.loop).toBe(2);
    expect(loop2.act).toBe(1);
    expect(getGlobalActNumber(loop2.act, loop2.loop)).toBe(4);

    const stdVictory = {
      ...createInitialRun('deepseek', 2026),
      act: 3 as const,
      phase: 'victory' as const,
      finishedAtMs: Date.now(),
    };
    const cont = continueRunIntoEndless(stdVictory);
    expect(cont.mode).toBe('endless');
    expect(cont.loop).toBe(2);
    expect(cont.act).toBe(1);
    expect(cont.phase).toBe('map');
  });

  it('scales enemy HP, attack, block, boss overclock, and loop 3+ guardrail cleanly', () => {
    const sc1 = getEndlessLoopScaling(1);
    const sc2 = getEndlessLoopScaling(2);
    const sc3 = getEndlessLoopScaling(3);
    expect(sc1.hpMult).toBe(1);
    expect(sc2.hpMult).toBeGreaterThan(1.3);
    expect(sc3.hpMult).toBeGreaterThan(sc2.hpMult);
    expect(sc3.eliteBossGuardrail).toBe(1);

    const baseRun = createInitialRun('deepseek', 77);
    const b1 = startBattle({
      seed: 77,
      rngState: 77,
      act: 1,
      loop: 1,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: baseRun.hp,
      maxHp: baseRun.maxHp,
      baseEnergy: 3,
      deck: baseRun.deck,
      relics: baseRun.relics,
      enemyDefIds: ['boss_429'],
    });
    const b2 = startBattle({
      seed: 77,
      rngState: 77,
      act: 1,
      loop: 2,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: baseRun.hp,
      maxHp: baseRun.maxHp,
      baseEnergy: 3,
      deck: baseRun.deck,
      relics: baseRun.relics,
      enemyDefIds: ['boss_429'],
    });
    const b3 = startBattle({
      seed: 77,
      rngState: 77,
      act: 1,
      loop: 3,
      nodeType: 'boss',
      characterId: 'deepseek',
      hp: baseRun.hp,
      maxHp: baseRun.maxHp,
      baseEnergy: 3,
      deck: baseRun.deck,
      relics: baseRun.relics,
      enemyDefIds: ['boss_429'],
    });

    expect(b2.enemies[0].maxHp).toBeGreaterThan(b1.enemies[0].maxHp);
    expect(b2.enemies[0].block).toBeGreaterThan(b1.enemies[0].block);
    expect(b2.enemies[0].overclock).toBe(1);
    expect(b3.enemies[0].negateHits).toBeGreaterThan(b2.enemies[0].negateHits);
  });

  it('computes monotonic leaderboard scores and compact loadout payloads', () => {
    const run = {
      ...createEndlessRun('deepseek', 99),
      phase: 'defeat' as const,
      loop: 2,
      act: 2 as const,
      floor: 6,
      totalFloorsCleared: 21,
      stats: {
        turnsPlayed: 45,
        cardsPlayed: 180,
        enemiesDefeated: 30,
        damageDealt: 1900,
        elitesDefeated: 4,
        bossesDefeated: 1,
      },
    };
    const scoreDefeat = computeRunScore(run);
    const scoreWin = computeRunScore({ ...run, phase: 'victory' as const });
    expect(scoreDefeat.loopBonus).toBe(800);
    expect(scoreWin.total).toBeGreaterThan(scoreDefeat.total);

    const payload = buildRunLeaderboardPayload(run);
    expect(payload.mode).toBe('endless');
    expect(payload.score).toBe(scoreDefeat.total);
    expect(payload.deckSummary.total).toBe(run.deck.length);
    expect(payload.deckSummary.topCards.length).toBeLessThanOrEqual(8);
  });

  it('tracks goldEarned & cardsAcquired in run stats and accumulates/merges career stats', () => {
    let run: RunState = {
      ...createInitialRun('deepseek', 555),
      phase: 'reward',
      reward: {
        gold: 42,
        goldClaimed: false,
        cardChoices: ['ds_deep_dive'],
        cardClaimed: false,
        relicClaimed: true,
        rerollUsed: false,
      },
    };
    run = claimRewardGold(run);
    expect(run.stats.goldEarned).toBe(42);
    run = pickRewardCard(run, 'ds_deep_dive');
    expect(run.stats.cardsAcquired).toBe(1);

    const finished = {
      ...run,
      phase: 'victory' as const,
      stats: {
        ...run.stats,
        enemiesDefeated: 12,
        elitesDefeated: 2,
        bossesDefeated: 1,
        cardsPlayed: 80,
        turnsPlayed: 22,
        damageDealt: 950,
      },
    };
    const baseId: IdentityState = {
      guestToken: 'g_testtoken123',
      activeCodename: generateGuestCodename('en'),
      historyCodenames: [],
      localStats: { standardClears: 0, dailyBests: {} },
    };
    const after1 = recordLocalRunStats(baseId, finished, 1500);
    expect(after1.localStats.standardClears).toBe(1);
    expect(after1.localStats.career?.totalRuns).toBe(1);
    expect(after1.localStats.career?.victories).toBe(1);
    expect(after1.localStats.career?.enemiesDefeated).toBe(12);
    expect(after1.localStats.career?.goldEarned).toBe(42);
    expect(after1.localStats.career?.cardsAcquired).toBe(1);

    const merged = mergeCareerStats(after1.localStats.career, {
      totalRuns: 5,
      victories: 2,
      enemiesDefeated: 40,
      goldEarned: 30,
      cardsAcquired: 10,
    });
    expect(merged.totalRuns).toBe(5);
    expect(merged.victories).toBe(2);
    expect(merged.goldEarned).toBe(42);
    expect(merged.cardsAcquired).toBe(10);
  });
});

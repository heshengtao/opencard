import { clampStressLevel, MAX_STRESS_LEVEL, type StressLevel } from '../engine/data/stress';
import type { RunLeaderboardPayload } from '../engine/modes';
import { getStorageAdapter } from '../engine/storage';
import type { PlayableCharacterId, RunState } from '../engine/types';
import { generateGuestCodename, isValidGuestCodename } from '../shared/codenames';
import {
  accumulateCareerStats,
  buildRunCareerDelta,
  EMPTY_CAREER_STATS,
  normalizeCareerStats,
  type PlayerCareerStats,
} from './profileApi';

export const IDENTITY_STORAGE_KEY = 'opencard_identity_v1';
const PENDING_SUBMIT_KEY = 'opencard_pending_submit_v1';
const MAX_HISTORY = 10;

export interface CodenameHistoryEntry {
  codename: string;
  uses: number;
  lastUsedAt: number;
}

export interface LocalDailyBest {
  score: number;
  victory: boolean;
  attempts: number;
}

export interface LocalEndlessBest {
  score: number;
  loopNum: number;
  actNum: number;
  floorNum: number;
  attempts: number;
}

export interface IdentityState {
  guestToken: string;
  activeCodename: string;
  historyCodenames: CodenameHistoryEntry[];
  localStats: {
    standardClears: number;
    stressMaxUnlocked?: number;
    stressBestByChar?: Partial<Record<PlayableCharacterId, number>>;
    lastSelectedStressLevel?: number;
    dailyBests: Record<string, LocalDailyBest>;
    endlessBest?: LocalEndlessBest;
    career?: PlayerCareerStats;
  };
}

function makeGuestToken(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `g_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    }
  } catch {
    // fallback
  }
  const part1 = Math.random().toString(36).slice(2, 12);
  const part2 = Date.now().toString(36);
  return `g_${part1}${part2}`.slice(0, 22);
}

function createDefaultIdentity(locale: 'zh-CN' | 'en' = 'zh-CN'): IdentityState {
  const codename = generateGuestCodename(locale);
  return {
    guestToken: makeGuestToken(),
    activeCodename: codename,
    historyCodenames: [{ codename, uses: 0, lastUsedAt: Date.now() }],
    localStats: {
      standardClears: 0,
      stressMaxUnlocked: 0,
      stressBestByChar: {},
      lastSelectedStressLevel: 0,
      dailyBests: {},
      career: { ...EMPTY_CAREER_STATS },
    },
  };
}

export function loadIdentityState(locale: 'zh-CN' | 'en' = 'zh-CN'): IdentityState {
  const storage = getStorageAdapter();
  try {
    const raw = storage.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultIdentity(locale);
      saveIdentityState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<IdentityState>;
    const guestToken =
      typeof parsed.guestToken === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(parsed.guestToken)
        ? parsed.guestToken
        : makeGuestToken();
    const activeCodename =
      typeof parsed.activeCodename === 'string' && isValidGuestCodename(parsed.activeCodename)
        ? parsed.activeCodename
        : generateGuestCodename(locale);
    const rawHistory = Array.isArray(parsed.historyCodenames) ? parsed.historyCodenames : [];
    const historyCodenames = rawHistory
      .filter(
        (h): h is CodenameHistoryEntry =>
          Boolean(h && typeof h.codename === 'string' && isValidGuestCodename(h.codename))
      )
      .slice(0, MAX_HISTORY);
    if (!historyCodenames.some((h) => h.codename === activeCodename)) {
      historyCodenames.unshift({ codename: activeCodename, uses: 0, lastUsedAt: Date.now() });
    }
    const standardClears =
      typeof parsed.localStats?.standardClears === 'number'
        ? parsed.localStats.standardClears
        : 0;
    const rawStressMax = parsed.localStats?.stressMaxUnlocked;
    const stressMaxUnlocked =
      typeof rawStressMax === 'number'
        ? clampStressLevel(rawStressMax)
        : standardClears > 0
          ? 1
          : 0;
    const state: IdentityState = {
      guestToken,
      activeCodename,
      historyCodenames: historyCodenames.slice(0, MAX_HISTORY),
      localStats: {
        standardClears,
        stressMaxUnlocked,
        stressBestByChar:
          parsed.localStats?.stressBestByChar && typeof parsed.localStats.stressBestByChar === 'object'
            ? parsed.localStats.stressBestByChar
            : {},
        lastSelectedStressLevel: clampStressLevel(parsed.localStats?.lastSelectedStressLevel),
        dailyBests:
          parsed.localStats?.dailyBests && typeof parsed.localStats.dailyBests === 'object'
            ? parsed.localStats.dailyBests
            : {},
        endlessBest: parsed.localStats?.endlessBest,
        career: normalizeCareerStats(parsed.localStats?.career),
      },
    };
    return state;
  } catch {
    const fresh = createDefaultIdentity();
    saveIdentityState(fresh);
    return fresh;
  }
}

export function saveIdentityState(state: IdentityState): void {
  getStorageAdapter().setItem(IDENTITY_STORAGE_KEY, JSON.stringify(state));
}

export function getGuestIdentityKey(state: IdentityState): string {
  return `guest:${state.guestToken}:${state.activeCodename}`;
}

export function rollNewGuestCodename(
  prev: IdentityState,
  locale: 'zh-CN' | 'en' = 'zh-CN'
): IdentityState {
  let nextName = generateGuestCodename(locale);
  for (let i = 0; i < 6 && nextName === prev.activeCodename; i++) {
    nextName = generateGuestCodename(locale);
  }
  const existing = prev.historyCodenames.find((h) => h.codename === nextName);
  const history = existing
    ? [
        { ...existing, lastUsedAt: Date.now() },
        ...prev.historyCodenames.filter((h) => h.codename !== nextName),
      ]
    : [{ codename: nextName, uses: 0, lastUsedAt: Date.now() }, ...prev.historyCodenames];
  const updated: IdentityState = {
    ...prev,
    activeCodename: nextName,
    historyCodenames: history.slice(0, MAX_HISTORY),
  };
  saveIdentityState(updated);
  return updated;
}

export function selectHistoryCodename(prev: IdentityState, codename: string): IdentityState {
  if (!isValidGuestCodename(codename)) return prev;
  const existing = prev.historyCodenames.find((h) => h.codename === codename);
  const history = existing
    ? [
        { ...existing, lastUsedAt: Date.now() },
        ...prev.historyCodenames.filter((h) => h.codename !== codename),
      ]
    : [{ codename, uses: 0, lastUsedAt: Date.now() }, ...prev.historyCodenames];
  const updated: IdentityState = {
    ...prev,
    activeCodename: codename,
    historyCodenames: history.slice(0, MAX_HISTORY),
  };
  saveIdentityState(updated);
  return updated;
}

export function deleteHistoryCodename(
  prev: IdentityState,
  codename: string,
  locale: 'zh-CN' | 'en' = 'zh-CN'
): IdentityState {
  const remaining = prev.historyCodenames.filter((h) => h.codename !== codename);
  let nextActive = prev.activeCodename;
  let nextHistory = remaining;
  if (codename === prev.activeCodename) {
    if (remaining.length > 0) {
      nextActive = remaining[0].codename;
    } else {
      let replacement = generateGuestCodename(locale);
      for (let i = 0; i < 6 && replacement === codename; i++) {
        replacement = generateGuestCodename(locale);
      }
      nextActive = replacement;
      nextHistory = [{ codename: replacement, uses: 0, lastUsedAt: Date.now() }];
    }
  }
  const updated: IdentityState = {
    ...prev,
    activeCodename: nextActive,
    historyCodenames: nextHistory,
  };
  saveIdentityState(updated);
  return updated;
}

export function recordCodenameUse(prev: IdentityState, codename: string): IdentityState {
  if (!isValidGuestCodename(codename)) return prev;
  const existing = prev.historyCodenames.find((h) => h.codename === codename);
  const nextEntry: CodenameHistoryEntry = {
    codename,
    uses: (existing?.uses ?? 0) + 1,
    lastUsedAt: Date.now(),
  };
  const updated: IdentityState = {
    ...prev,
    activeCodename: codename,
    historyCodenames: [
      nextEntry,
      ...prev.historyCodenames.filter((h) => h.codename !== codename),
    ].slice(0, MAX_HISTORY),
  };
  saveIdentityState(updated);
  return updated;
}

export function getUnlockedStressLevel(identity: IdentityState): StressLevel {
  if (typeof identity.localStats.stressMaxUnlocked === 'number') {
    return clampStressLevel(identity.localStats.stressMaxUnlocked);
  }
  return identity.localStats.standardClears > 0 ? 1 : 0;
}

export function setLastSelectedStressLevel(prev: IdentityState, level: number): IdentityState {
  const maxUnlocked = getUnlockedStressLevel(prev);
  const clamped = Math.min(maxUnlocked, clampStressLevel(level));
  const updated: IdentityState = {
    ...prev,
    localStats: {
      ...prev.localStats,
      stressMaxUnlocked: maxUnlocked,
      lastSelectedStressLevel: clamped,
    },
  };
  saveIdentityState(updated);
  return updated;
}

export function recordLocalRunStats(prev: IdentityState, run: RunState, score: number): IdentityState {
  const mode = run.mode ?? 'standard';
  const prevUnlocked = getUnlockedStressLevel(prev);
  const nextLocal = {
    standardClears: prev.localStats.standardClears,
    stressMaxUnlocked: prevUnlocked,
    stressBestByChar: { ...(prev.localStats.stressBestByChar ?? {}) },
    lastSelectedStressLevel: prev.localStats.lastSelectedStressLevel ?? 0,
    dailyBests: { ...prev.localStats.dailyBests },
    endlessBest: prev.localStats.endlessBest,
    career: accumulateCareerStats(prev.localStats.career, buildRunCareerDelta(run)),
  };
  if (mode === 'standard' && run.phase === 'victory') {
    nextLocal.standardClears += 1;
    const clearedLv = clampStressLevel(run.stressLevel);
    nextLocal.stressMaxUnlocked = Math.min(
      MAX_STRESS_LEVEL,
      Math.max(prevUnlocked, clearedLv + 1)
    ) as StressLevel;
    const prevCharBest = nextLocal.stressBestByChar[run.characterId] ?? -1;
    if (clearedLv > prevCharBest) {
      nextLocal.stressBestByChar[run.characterId] = clearedLv;
    }
  } else if (mode === 'daily' && run.dailyDate) {
    const old = nextLocal.dailyBests[run.dailyDate];
    nextLocal.dailyBests[run.dailyDate] = {
      score: Math.max(old?.score ?? 0, score),
      victory: Boolean(old?.victory || run.phase === 'victory'),
      attempts: (old?.attempts ?? 0) + 1,
    };
  } else if (mode === 'endless') {
    const old = nextLocal.endlessBest;
    const isBetter = !old || score > old.score;
    nextLocal.endlessBest = isBetter
      ? {
          score,
          loopNum: Math.max(1, run.loop ?? 1),
          actNum: Math.max(1, run.act),
          floorNum: Math.max(0, run.floor),
          attempts: (old?.attempts ?? 0) + 1,
        }
      : {
          ...old,
          attempts: old.attempts + 1,
        };
  }
  const updated: IdentityState = {
    ...prev,
    localStats: nextLocal,
  };
  saveIdentityState(updated);
  return updated;
}

export function stashPendingSubmission(payload: RunLeaderboardPayload): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(PENDING_SUBMIT_KEY, JSON.stringify(payload));
    }
  } catch {
    // ignore
  }
}

export function popPendingSubmission(): RunLeaderboardPayload | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(PENDING_SUBMIT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_SUBMIT_KEY);
    return JSON.parse(raw) as RunLeaderboardPayload;
  } catch {
    return null;
  }
}

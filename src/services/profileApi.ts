import type { GameMode, RunState } from '../engine/types';

export interface PlayerCareerStats {
  totalRuns: number;
  victories: number;
  standardClears: number;
  dailyClears: number;
  endlessClears: number;
  endlessBestLoop: number;
  enemiesDefeated: number;
  elitesDefeated: number;
  bossesDefeated: number;
  goldEarned: number;
  cardsAcquired: number;
  cardsPlayed: number;
  turnsPlayed: number;
  damageDealt: number;
}

export const EMPTY_CAREER_STATS: PlayerCareerStats = {
  totalRuns: 0,
  victories: 0,
  standardClears: 0,
  dailyClears: 0,
  endlessClears: 0,
  endlessBestLoop: 0,
  enemiesDefeated: 0,
  elitesDefeated: 0,
  bossesDefeated: 0,
  goldEarned: 0,
  cardsAcquired: 0,
  cardsPlayed: 0,
  turnsPlayed: 0,
  damageDealt: 0,
};

export interface CloudSaveSummary {
  characterId: string;
  mode: GameMode;
  act: number;
  floor: number;
  loop: number;
  hp: number;
  maxHp: number;
  gold: number;
  deckCount: number;
  relicCount: number;
  updatedAt: number;
}

export interface CloudProfileResponse {
  authenticated: boolean;
  stats: PlayerCareerStats;
  cloudSaveSummary: CloudSaveSummary | null;
}

export interface RunCareerDelta {
  runId: string;
  mode: GameMode;
  victory: boolean;
  loopNum: number;
  enemiesDefeated: number;
  elitesDefeated: number;
  bossesDefeated: number;
  goldEarned: number;
  cardsAcquired: number;
  cardsPlayed: number;
  turnsPlayed: number;
  damageDealt: number;
}

export function normalizeCareerStats(raw?: Partial<PlayerCareerStats> | null): PlayerCareerStats {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  return {
    totalRuns: num(raw?.totalRuns),
    victories: num(raw?.victories),
    standardClears: num(raw?.standardClears),
    dailyClears: num(raw?.dailyClears),
    endlessClears: num(raw?.endlessClears),
    endlessBestLoop: num(raw?.endlessBestLoop),
    enemiesDefeated: num(raw?.enemiesDefeated),
    elitesDefeated: num(raw?.elitesDefeated),
    bossesDefeated: num(raw?.bossesDefeated),
    goldEarned: num(raw?.goldEarned),
    cardsAcquired: num(raw?.cardsAcquired),
    cardsPlayed: num(raw?.cardsPlayed),
    turnsPlayed: num(raw?.turnsPlayed),
    damageDealt: num(raw?.damageDealt),
  };
}

export function mergeCareerStats(
  local?: Partial<PlayerCareerStats> | null,
  remote?: Partial<PlayerCareerStats> | null
): PlayerCareerStats {
  const a = normalizeCareerStats(local);
  const b = normalizeCareerStats(remote);
  return {
    totalRuns: Math.max(a.totalRuns, b.totalRuns),
    victories: Math.max(a.victories, b.victories),
    standardClears: Math.max(a.standardClears, b.standardClears),
    dailyClears: Math.max(a.dailyClears, b.dailyClears),
    endlessClears: Math.max(a.endlessClears, b.endlessClears),
    endlessBestLoop: Math.max(a.endlessBestLoop, b.endlessBestLoop),
    enemiesDefeated: Math.max(a.enemiesDefeated, b.enemiesDefeated),
    elitesDefeated: Math.max(a.elitesDefeated, b.elitesDefeated),
    bossesDefeated: Math.max(a.bossesDefeated, b.bossesDefeated),
    goldEarned: Math.max(a.goldEarned, b.goldEarned),
    cardsAcquired: Math.max(a.cardsAcquired, b.cardsAcquired),
    cardsPlayed: Math.max(a.cardsPlayed, b.cardsPlayed),
    turnsPlayed: Math.max(a.turnsPlayed, b.turnsPlayed),
    damageDealt: Math.max(a.damageDealt, b.damageDealt),
  };
}

export function buildRunCareerDelta(run: RunState): RunCareerDelta {
  const started = run.startedAtMs ?? 0;
  const runId = `${run.seed}_${started}_${run.mode ?? 'standard'}_${run.characterId}`;
  return {
    runId,
    mode: run.mode ?? 'standard',
    victory: run.phase === 'victory',
    loopNum: Math.max(1, run.loop ?? 1),
    enemiesDefeated: Math.max(0, Math.floor(run.stats.enemiesDefeated ?? 0)),
    elitesDefeated: Math.max(0, Math.floor(run.stats.elitesDefeated ?? 0)),
    bossesDefeated: Math.max(0, Math.floor(run.stats.bossesDefeated ?? 0)),
    goldEarned: Math.max(0, Math.floor(run.stats.goldEarned ?? 0)),
    cardsAcquired: Math.max(0, Math.floor(run.stats.cardsAcquired ?? 0)),
    cardsPlayed: Math.max(0, Math.floor(run.stats.cardsPlayed ?? 0)),
    turnsPlayed: Math.max(0, Math.floor(run.stats.turnsPlayed ?? 0)),
    damageDealt: Math.max(0, Math.floor(run.stats.damageDealt ?? 0)),
  };
}

export function accumulateCareerStats(
  prev: Partial<PlayerCareerStats> | null | undefined,
  delta: RunCareerDelta
): PlayerCareerStats {
  const base = normalizeCareerStats(prev);
  return {
    totalRuns: base.totalRuns + 1,
    victories: base.victories + (delta.victory ? 1 : 0),
    standardClears: base.standardClears + (delta.mode === 'standard' && delta.victory ? 1 : 0),
    dailyClears: base.dailyClears + (delta.mode === 'daily' && delta.victory ? 1 : 0),
    endlessClears: base.endlessClears + (delta.mode === 'endless' && delta.victory ? 1 : 0),
    endlessBestLoop:
      delta.mode === 'endless'
        ? Math.max(base.endlessBestLoop, delta.loopNum)
        : base.endlessBestLoop,
    enemiesDefeated: base.enemiesDefeated + delta.enemiesDefeated,
    elitesDefeated: base.elitesDefeated + delta.elitesDefeated,
    bossesDefeated: base.bossesDefeated + delta.bossesDefeated,
    goldEarned: base.goldEarned + delta.goldEarned,
    cardsAcquired: base.cardsAcquired + delta.cardsAcquired,
    cardsPlayed: base.cardsPlayed + delta.cardsPlayed,
    turnsPlayed: base.turnsPlayed + delta.turnsPlayed,
    damageDealt: base.damageDealt + delta.damageDealt,
  };
}

export async function fetchCloudProfile(): Promise<CloudProfileResponse | null> {
  try {
    const res = await fetch('/api/profile', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<CloudProfileResponse>;
    if (!data.authenticated) return null;
    return {
      authenticated: true,
      stats: normalizeCareerStats(data.stats),
      cloudSaveSummary: data.cloudSaveSummary ?? null,
    };
  } catch {
    return null;
  }
}

export async function recordCloudRun(
  run: RunState,
  clearCloudSave = true
): Promise<{ ok: boolean; stats?: PlayerCareerStats; deduplicated?: boolean }> {
  try {
    const delta = buildRunCareerDelta(run);
    const res = await fetch('/api/profile/record-run', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...delta, clearCloudSave }),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      ok?: boolean;
      deduplicated?: boolean;
      stats?: PlayerCareerStats;
    };
    return {
      ok: Boolean(data.ok),
      deduplicated: Boolean(data.deduplicated),
      stats: data.stats ? normalizeCareerStats(data.stats) : undefined,
    };
  } catch {
    return { ok: false };
  }
}

export async function uploadCloudSave(
  run: RunState
): Promise<{ ok: boolean; summary?: CloudSaveSummary; updatedAt?: number; error?: string }> {
  try {
    const res = await fetch('/api/profile/cloud-save', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ run }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      summary?: CloudSaveSummary;
      updatedAt?: number;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || `http_${res.status}` };
    }
    return { ok: true, summary: data.summary, updatedAt: data.updatedAt };
  } catch {
    return { ok: false, error: 'network_error' };
  }
}

export async function downloadCloudSave(): Promise<{
  ok: boolean;
  run?: RunState | null;
  summary?: CloudSaveSummary | null;
  updatedAt?: number | null;
}> {
  try {
    const res = await fetch('/api/profile/cloud-save', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      ok?: boolean;
      run?: RunState | null;
      summary?: CloudSaveSummary | null;
      updatedAt?: number | null;
    };
    return {
      ok: Boolean(data.ok),
      run: data.run ?? null,
      summary: data.summary ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  } catch {
    return { ok: false };
  }
}

export async function deleteCloudSave(): Promise<boolean> {
  try {
    const res = await fetch('/api/profile/cloud-save', {
      method: 'DELETE',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    return res.ok;
  } catch {
    return false;
  }
}

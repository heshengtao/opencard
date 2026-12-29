import type { DeckSummaryPayload, RunLeaderboardPayload } from '../engine/modes';
import type { CoopPlayerProfile } from '../shared/coopTypes';

export type AuthProvider = 'github' | 'google';
export type AuthType = 'guest' | AuthProvider;

export interface AuthUser {
  provider: AuthProvider;
  id: string;
  login: string;
  displayName: string;
  avatarUrl: string;
}

export interface AuthStatusResponse {
  authenticated: boolean;
  githubOAuthEnabled: boolean;
  googleOAuthEnabled: boolean;
  user: AuthUser | null;
}

export interface LeaderboardEntry {
  rank: number;
  boardKey: string;
  mode: 'daily' | 'endless';
  dailyDate: string | null;
  authType: AuthType;
  displayName: string;
  avatarUrl: string | null;
  githubLogin: string | null;
  characterId: string;
  victory: boolean;
  score: number;
  loopNum: number;
  actNum: number;
  floorNum: number;
  totalFloors: number;
  turnsPlayed: number;
  durationSec: number;
  hp: number;
  maxHp: number;
  elitesDefeated: number;
  bossesDefeated: number;
  attempts: number;
  relics: string[];
  deckSummary: DeckSummaryPayload;
  scoreBreakdown: Record<string, number>;
  createdAt: number;
  updatedAt: number;
  isMe: boolean;
}

export interface LeaderboardResponse {
  boardKey: string;
  mode: 'daily' | 'endless';
  date: string | null;
  totalEntries: number;
  clearCount: number;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
}

export interface LeaderboardSummaryResponse {
  dailyDate: string;
  dailyTotal: number;
  dailyClears: number;
  myDailyBest: { score: number; victory: boolean; attempts: number } | null;
  myEndlessBest: {
    score: number;
    loopNum: number;
    actNum: number;
    floorNum: number;
    attempts: number;
  } | null;
}

export interface SubmitScoreResponse {
  ok: boolean;
  improved?: boolean;
  attempts?: number;
  rank?: number;
  entry?: LeaderboardEntry | null;
  error?: string;
}

function buildHeaders(guestIdentityKey?: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (guestIdentityKey) {
    headers['x-guest-identity'] = encodeURIComponent(guestIdentityKey);
  }
  return headers;
}

export function buildCoopProfile(
  authUser: AuthUser | null,
  identity: { guestToken: string; activeCodename: string }
): CoopPlayerProfile {
  if (authUser) {
    return {
      playerId: authUser.provider === 'google' ? `gg_${authUser.id}` : `gh_${authUser.id}`,
      displayName: authUser.displayName,
      authType: authUser.provider,
      avatarUrl: authUser.avatarUrl,
    };
  }
  return {
    playerId: identity.guestToken,
    displayName: identity.activeCodename,
    authType: 'guest',
  };
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<AuthStatusResponse> & {
      user?: (Partial<AuthUser> & { id?: string | number; login?: string }) | null;
    };
    let user: AuthUser | null = null;
    if (data.user && data.user.login && (typeof data.user.id === 'string' || typeof data.user.id === 'number')) {
      const provider: AuthProvider = data.user.provider === 'google' ? 'google' : 'github';
      const login = data.user.login;
      user = {
        provider,
        id: String(data.user.id),
        login,
        displayName:
          typeof data.user.displayName === 'string' && data.user.displayName.trim()
            ? data.user.displayName.trim()
            : provider === 'github'
              ? `@${login}`
              : login,
        avatarUrl: typeof data.user.avatarUrl === 'string' ? data.user.avatarUrl : '',
      };
    }
    return {
      authenticated: Boolean(data.authenticated && user),
      githubOAuthEnabled: Boolean(data.githubOAuthEnabled),
      googleOAuthEnabled: Boolean(data.googleOAuthEnabled),
      user,
    };
  } catch {
    return {
      authenticated: false,
      githubOAuthEnabled: false,
      googleOAuthEnabled: false,
      user: null,
    };
  }
}

export async function logoutAuth(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch {
    // ignore
  }
}

export const logoutGithub = logoutAuth;

export async function fetchLeaderboardSummary(
  dailyDate: string,
  guestIdentityKey?: string
): Promise<LeaderboardSummaryResponse | null> {
  try {
    const params = new URLSearchParams({ date: dailyDate });
    const res = await fetch(`/api/leaderboard/summary?${params.toString()}`, {
      credentials: 'include',
      headers: buildHeaders(guestIdentityKey),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as LeaderboardSummaryResponse;
  } catch {
    return null;
  }
}

export async function fetchLeaderboard(
  opts: { mode: 'daily' | 'endless'; date?: string; limit?: number },
  guestIdentityKey?: string
): Promise<LeaderboardResponse> {
  const params = new URLSearchParams({
    mode: opts.mode,
    limit: String(opts.limit ?? 50),
  });
  if (opts.mode === 'daily' && opts.date) {
    params.set('date', opts.date);
  }
  try {
    const res = await fetch(`/api/leaderboard?${params.toString()}`, {
      credentials: 'include',
      headers: buildHeaders(guestIdentityKey),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as LeaderboardResponse;
  } catch {
    return {
      boardKey: opts.mode === 'endless' ? 'endless' : `daily:${opts.date ?? ''}`,
      mode: opts.mode,
      date: opts.mode === 'daily' ? (opts.date ?? null) : null,
      totalEntries: 0,
      clearCount: 0,
      entries: [],
      myEntry: null,
    };
  }
}

export async function submitLeaderboardScore(
  payload: RunLeaderboardPayload,
  auth:
    | { authType: 'github' }
    | { authType: 'google' }
    | { authType: 'guest'; guestToken: string; displayName: string }
): Promise<SubmitScoreResponse> {
  try {
    const res = await fetch('/api/leaderboard/submit', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        ...auth,
      }),
    });
    return (await res.json()) as SubmitScoreResponse;
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

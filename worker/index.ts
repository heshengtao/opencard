import { isValidGuestCodename } from '../src/shared/codenames';
import {
  type AuthType,
  SESSION_COOKIE,
  getSessionCoopPlayerId,
  getSessionIdentityKey,
  getSigningSecret,
  handleAuthRequest,
  parseCookies,
  verifySessionToken,
} from './auth';
import { CoopRoom } from './coopRoom';
export { CoopRoom };

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  COOP_ROOM: DurableObjectNamespace;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
}

interface LeaderboardRow {
  id: number;
  board_key: string;
  mode: 'daily' | 'endless';
  daily_date: string | null;
  identity_key: string;
  auth_type: AuthType;
  display_name: string;
  avatar_url: string | null;
  github_login: string | null;
  character_id: string;
  victory: number;
  score: number;
  loop_num: number;
  act_num: number;
  floor_num: number;
  total_floors: number;
  turns_played: number;
  duration_sec: number;
  hp: number;
  max_hp: number;
  elites_defeated: number;
  bosses_defeated: number;
  attempts: number;
  relics_json: string;
  deck_json: string;
  score_breakdown_json: string;
  created_at: number;
  updated_at: number;
}

interface PlayerProfileRow {
  identity_key: string;
  auth_type: AuthProvider;
  display_name: string;
  avatar_url: string | null;
  total_runs: number;
  victories: number;
  standard_clears: number;
  daily_clears: number;
  endless_clears: number;
  endless_best_loop: number;
  enemies_defeated: number;
  elites_defeated: number;
  bosses_defeated: number;
  gold_earned: number;
  cards_acquired: number;
  cards_played: number;
  turns_played: number;
  damage_dealt: number;
  last_run_id: string | null;
  cloud_save_json: string | null;
  cloud_save_summary_json: string | null;
  cloud_save_updated_at: number | null;
  created_at: number;
  updated_at: number;
}

function formatProfileStats(row?: PlayerProfileRow | null) {
  return {
    totalRuns: row?.total_runs ?? 0,
    victories: row?.victories ?? 0,
    standardClears: row?.standard_clears ?? 0,
    dailyClears: row?.daily_clears ?? 0,
    endlessClears: row?.endless_clears ?? 0,
    endlessBestLoop: row?.endless_best_loop ?? 0,
    enemiesDefeated: row?.enemies_defeated ?? 0,
    elitesDefeated: row?.elites_defeated ?? 0,
    bossesDefeated: row?.bosses_defeated ?? 0,
    goldEarned: row?.gold_earned ?? 0,
    cardsAcquired: row?.cards_acquired ?? 0,
    cardsPlayed: row?.cards_played ?? 0,
    turnsPlayed: row?.turns_played ?? 0,
    damageDealt: row?.damage_dealt ?? 0,
  };
}

function parseCloudSaveSummary(raw?: string | null) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const GUEST_TOKEN_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const CHAR_ID_RE = /^[a-z0-9_]{2,24}$/;

function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers });
}

function getTodayUtc8(): string {
  const shifted = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatEntry(row: LeaderboardRow, rank: number, myIdentityKey?: string | null) {
  return {
    rank,
    boardKey: row.board_key,
    mode: row.mode,
    dailyDate: row.daily_date,
    authType: row.auth_type,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    githubLogin: row.github_login,
    characterId: row.character_id,
    victory: row.victory === 1,
    score: row.score,
    loopNum: row.loop_num,
    actNum: row.act_num,
    floorNum: row.floor_num,
    totalFloors: row.total_floors,
    turnsPlayed: row.turns_played,
    durationSec: row.duration_sec,
    hp: row.hp,
    maxHp: row.max_hp,
    elitesDefeated: row.elites_defeated,
    bossesDefeated: row.bosses_defeated,
    attempts: row.attempts,
    relics: safeJsonParse<string[]>(row.relics_json, []),
    deckSummary: safeJsonParse<{ total: number; upgraded: number; topCards: Array<{ defId: string; upgraded: boolean }> }>(
      row.deck_json,
      { total: 0, upgraded: 0, topCards: [] }
    ),
    scoreBreakdown: safeJsonParse<Record<string, number>>(row.score_breakdown_json, {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isMe: Boolean(myIdentityKey && row.identity_key === myIdentityKey),
  };
}

function isBetterRun(
  next: { score: number; totalFloors: number; turnsPlayed: number },
  prev: { score: number; total_floors: number; turns_played: number }
): boolean {
  if (next.score !== prev.score) return next.score > prev.score;
  if (next.totalFloors !== prev.total_floors) return next.totalFloors > prev.total_floors;
  return next.turnsPlayed < prev.turns_played;
}

function clampInt(val: unknown, min: number, max: number, fallback = min): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

async function computeRank(db: D1Database, boardKey: string, row: LeaderboardRow): Promise<number> {
  const res = await db
    .prepare(
      `SELECT COUNT(*) + 1 AS rank FROM leaderboard_entries
       WHERE board_key = ? AND (
         score > ?
         OR (score = ? AND total_floors > ?)
         OR (score = ? AND total_floors = ? AND turns_played < ?)
         OR (score = ? AND total_floors = ? AND turns_played = ? AND updated_at < ?)
       )`
    )
    .bind(
      boardKey,
      row.score,
      row.score,
      row.total_floors,
      row.score,
      row.total_floors,
      row.turns_played,
      row.score,
      row.total_floors,
      row.turns_played,
      row.updated_at
    )
    .first<{ rank: number }>();
  return res?.rank ?? 1;
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const isSecure = url.protocol === 'https:';
  const cookies = parseCookies(request.headers.get('Cookie'));
  const secret = getSigningSecret(env);
  const sessionUser = await verifySessionToken(cookies[SESSION_COOKIE], secret);

  const rawGuestHeader = request.headers.get('x-guest-identity')?.trim() ?? '';
  let guestHeader = rawGuestHeader;
  try {
    guestHeader = decodeURIComponent(rawGuestHeader);
  } catch {
    guestHeader = rawGuestHeader;
  }
  const activeIdentityKey = sessionUser
    ? getSessionIdentityKey(sessionUser)
    : guestHeader.startsWith('guest:') && guestHeader.length <= 160
      ? guestHeader
      : null;

  // --- AUTH ---
  const authRes = await handleAuthRequest(request, env, url, cookies, sessionUser, isSecure);
  if (authRes) return authRes;

  // --- LEADERBOARD SUMMARY ---
  if (url.pathname === '/api/leaderboard/summary' && request.method === 'GET') {
    const reqDate = url.searchParams.get('date') || getTodayUtc8();
    const dailyDate = DATE_RE.test(reqDate) ? reqDate : getTodayUtc8();
    const dailyBoard = `daily:${dailyDate}`;

    const agg = await env.DB.prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN victory = 1 THEN 1 ELSE 0 END) AS clears
       FROM leaderboard_entries WHERE board_key = ?`
    )
      .bind(dailyBoard)
      .first<{ total: number; clears: number | null }>();

    let myDailyBest: { score: number; victory: boolean; attempts: number } | null = null;
    let myEndlessBest: { score: number; loopNum: number; actNum: number; floorNum: number; attempts: number } | null = null;

    if (activeIdentityKey) {
      const dRow = await env.DB.prepare(
        `SELECT score, victory, attempts FROM leaderboard_entries WHERE board_key = ? AND identity_key = ?`
      )
        .bind(dailyBoard, activeIdentityKey)
        .first<{ score: number; victory: number; attempts: number }>();
      if (dRow) {
        myDailyBest = { score: dRow.score, victory: dRow.victory === 1, attempts: dRow.attempts };
      }

      const eRow = await env.DB.prepare(
        `SELECT score, loop_num, act_num, floor_num, attempts FROM leaderboard_entries WHERE board_key = 'endless' AND identity_key = ?`
      )
        .bind(activeIdentityKey)
        .first<{ score: number; loop_num: number; act_num: number; floor_num: number; attempts: number }>();
      if (eRow) {
        myEndlessBest = {
          score: eRow.score,
          loopNum: eRow.loop_num,
          actNum: eRow.act_num,
          floorNum: eRow.floor_num,
          attempts: eRow.attempts,
        };
      }
    }

    return jsonResponse({
      dailyDate,
      dailyTotal: agg?.total ?? 0,
      dailyClears: agg?.clears ?? 0,
      myDailyBest,
      myEndlessBest,
    });
  }

  // --- LEADERBOARD LIST ---
  if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
    const mode = url.searchParams.get('mode') === 'endless' ? 'endless' : 'daily';
    const rawDate = url.searchParams.get('date') || getTodayUtc8();
    const dailyDate = mode === 'daily' ? (DATE_RE.test(rawDate) ? rawDate : getTodayUtc8()) : null;
    const boardKey = mode === 'endless' ? 'endless' : `daily:${dailyDate}`;
    const limit = clampInt(url.searchParams.get('limit'), 1, 100, 50);

    const agg = await env.DB.prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN victory = 1 THEN 1 ELSE 0 END) AS clears
       FROM leaderboard_entries WHERE board_key = ?`
    )
      .bind(boardKey)
      .first<{ total: number; clears: number | null }>();

    const rowsRes = await env.DB.prepare(
      `SELECT * FROM leaderboard_entries
       WHERE board_key = ?
       ORDER BY score DESC, total_floors DESC, turns_played ASC, updated_at ASC
       LIMIT ?`
    )
      .bind(boardKey, limit)
      .all<LeaderboardRow>();

    const rows = rowsRes.results ?? [];
    const entries = rows.map((row, idx) => formatEntry(row, idx + 1, activeIdentityKey));

    let myEntry = entries.find((e) => e.isMe) ?? null;
    if (!myEntry && activeIdentityKey) {
      const own = await env.DB.prepare(
        `SELECT * FROM leaderboard_entries WHERE board_key = ? AND identity_key = ?`
      )
        .bind(boardKey, activeIdentityKey)
        .first<LeaderboardRow>();
      if (own) {
        const rank = await computeRank(env.DB, boardKey, own);
        myEntry = formatEntry(own, rank, activeIdentityKey);
      }
    }

    return jsonResponse({
      boardKey,
      mode,
      date: dailyDate,
      totalEntries: agg?.total ?? 0,
      clearCount: agg?.clears ?? 0,
      entries,
      myEntry,
    });
  }

  // --- SUBMIT SCORE ---
  if (url.pathname === '/api/leaderboard/submit' && request.method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
    }

    const mode = body.mode === 'endless' ? 'endless' : body.mode === 'daily' ? 'daily' : null;
    if (!mode) return jsonResponse({ ok: false, error: 'invalid_mode' }, 400);

    let dailyDate: string | null = null;
    if (mode === 'daily') {
      const raw = typeof body.dailyDate === 'string' ? body.dailyDate : '';
      if (!DATE_RE.test(raw)) {
        return jsonResponse({ ok: false, error: 'invalid_daily_date' }, 400);
      }
      dailyDate = raw;
    }

    const authType: AuthType | null =
      body.authType === 'github'
        ? 'github'
        : body.authType === 'google'
          ? 'google'
          : body.authType === 'guest'
            ? 'guest'
            : null;
    if (!authType) return jsonResponse({ ok: false, error: 'invalid_auth_type' }, 400);

    let identityKey = '';
    let displayName = '';
    let avatarUrl: string | null = null;
    let githubLogin: string | null = null;

    if (authType === 'github' || authType === 'google') {
      if (!sessionUser || sessionUser.provider !== authType) {
        return jsonResponse({ ok: false, error: `${authType}_auth_required` }, 401);
      }
      identityKey = getSessionIdentityKey(sessionUser);
      displayName = sessionUser.displayName;
      avatarUrl = sessionUser.avatarUrl || null;
      githubLogin = sessionUser.provider === 'github' ? sessionUser.login : null;
    } else {
      const guestToken = typeof body.guestToken === 'string' ? body.guestToken.trim() : '';
      const rawName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
      if (!GUEST_TOKEN_RE.test(guestToken)) {
        return jsonResponse({ ok: false, error: 'invalid_guest_token' }, 400);
      }
      if (!isValidGuestCodename(rawName)) {
        return jsonResponse({ ok: false, error: 'invalid_guest_codename' }, 400);
      }
      identityKey = `guest:${guestToken}:${rawName}`;
      displayName = rawName;
    }

    const characterId =
      typeof body.characterId === 'string' && CHAR_ID_RE.test(body.characterId)
        ? body.characterId
        : 'deepseek';
    const victory = body.victory === true ? 1 : 0;
    const score = clampInt(body.score, 0, 500000, 0);
    const loopNum = clampInt(body.loopNum, 1, 999, 1);
    const actNum = clampInt(body.actNum, 1, 3, 1);
    const floorNum = clampInt(body.floorNum, 0, 15, 0);
    const totalFloors = clampInt(body.totalFloors, 0, 15000, 0);
    const turnsPlayed = clampInt(body.turnsPlayed, 0, 20000, 0);
    const durationSec = clampInt(body.durationSec, 1, 86400, 1);
    const hp = clampInt(body.hp, 0, 5000, 0);
    const maxHp = clampInt(body.maxHp, 1, 5000, 1);
    const elitesDefeated = clampInt(body.elitesDefeated, 0, 5000, 0);
    const bossesDefeated = clampInt(body.bossesDefeated, 0, 1000, 0);

    const relicsRaw = Array.isArray(body.relics) ? body.relics : [];
    const relics = relicsRaw
      .filter((r): r is string => typeof r === 'string' && /^[a-z0-9_]{1,48}$/.test(r))
      .slice(0, 60);

    const rawDeck =
      body.deckSummary && typeof body.deckSummary === 'object'
        ? (body.deckSummary as Record<string, unknown>)
        : {};
    const topCardsRaw = Array.isArray(rawDeck.topCards) ? rawDeck.topCards : [];
    const deckSummary = {
      total: clampInt(rawDeck.total, 0, 500, 0),
      upgraded: clampInt(rawDeck.upgraded, 0, 500, 0),
      topCards: topCardsRaw
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .slice(0, 12)
        .map((c) => ({
          defId: typeof c.defId === 'string' ? c.defId.slice(0, 64) : '',
          upgraded: c.upgraded === true,
        }))
        .filter((c) => c.defId.length > 0),
    };
    const deckJson = JSON.stringify(deckSummary);
    if (deckJson.length > 4096) {
      return jsonResponse({ ok: false, error: 'deck_summary_too_large' }, 400);
    }

    const scoreBreakdownJson = JSON.stringify(
      body.scoreBreakdown && typeof body.scoreBreakdown === 'object' ? body.scoreBreakdown : {}
    ).slice(0, 1024);

    const boardKey = mode === 'endless' ? 'endless' : `daily:${dailyDate}`;
    const now = Date.now();

    const existing = await env.DB.prepare(
      `SELECT * FROM leaderboard_entries WHERE board_key = ? AND identity_key = ?`
    )
      .bind(boardKey, identityKey)
      .first<LeaderboardRow>();

    let improved = true;
    let attempts = 1;

    if (!existing) {
      await env.DB.prepare(
        `INSERT INTO leaderboard_entries (
          board_key, mode, daily_date, identity_key, auth_type, display_name, avatar_url, github_login,
          character_id, victory, score, loop_num, act_num, floor_num, total_floors, turns_played,
          duration_sec, hp, max_hp, elites_defeated, bosses_defeated, attempts,
          relics_json, deck_json, score_breakdown_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          boardKey,
          mode,
          dailyDate,
          identityKey,
          authType,
          displayName,
          avatarUrl,
          githubLogin,
          characterId,
          victory,
          score,
          loopNum,
          actNum,
          floorNum,
          totalFloors,
          turnsPlayed,
          durationSec,
          hp,
          maxHp,
          elitesDefeated,
          bossesDefeated,
          1,
          JSON.stringify(relics),
          deckJson,
          scoreBreakdownJson,
          now,
          now
        )
        .run();
    } else {
      attempts = existing.attempts + 1;
      improved = isBetterRun({ score, totalFloors, turnsPlayed }, existing);
      if (improved) {
        await env.DB.prepare(
          `UPDATE leaderboard_entries SET
            display_name = ?, avatar_url = ?, github_login = ?, character_id = ?, victory = ?,
            score = ?, loop_num = ?, act_num = ?, floor_num = ?, total_floors = ?, turns_played = ?,
            duration_sec = ?, hp = ?, max_hp = ?, elites_defeated = ?, bosses_defeated = ?,
            attempts = ?, relics_json = ?, deck_json = ?, score_breakdown_json = ?, updated_at = ?
           WHERE board_key = ? AND identity_key = ?`
        )
          .bind(
            displayName,
            avatarUrl,
            githubLogin,
            characterId,
            victory,
            score,
            loopNum,
            actNum,
            floorNum,
            totalFloors,
            turnsPlayed,
            durationSec,
            hp,
            maxHp,
            elitesDefeated,
            bossesDefeated,
            attempts,
            JSON.stringify(relics),
            deckJson,
            scoreBreakdownJson,
            now,
            boardKey,
            identityKey
          )
          .run();
      } else {
        await env.DB.prepare(
          `UPDATE leaderboard_entries SET attempts = ?, display_name = ?, avatar_url = ?, github_login = ?
           WHERE board_key = ? AND identity_key = ?`
        )
          .bind(attempts, displayName, avatarUrl, githubLogin, boardKey, identityKey)
          .run();
      }
    }

    const saved = await env.DB.prepare(
      `SELECT * FROM leaderboard_entries WHERE board_key = ? AND identity_key = ?`
    )
      .bind(boardKey, identityKey)
      .first<LeaderboardRow>();
    const rank = saved ? await computeRank(env.DB, boardKey, saved) : 1;

    return jsonResponse({
      ok: true,
      improved,
      attempts,
      rank,
      entry: saved ? formatEntry(saved, rank, identityKey) : null,
    });
  }

  // --- CO-OP MULTIPLAYER ROOMS (Durable Objects + WebSocket Hibernation) ---
  if (url.pathname === '/api/coop/rooms' && request.method === 'GET') {
    const cutoff = Date.now() - 30 * 60 * 1000;
    const rows = await env.DB.prepare(
      `SELECT room_code, host_name, player_count, max_players, phase, updated_at
       FROM coop_public_rooms
       WHERE phase = 'staging' AND updated_at >= ?
       ORDER BY updated_at DESC
       LIMIT 30`
    )
      .bind(cutoff)
      .all<{
        room_code: string;
        host_name: string;
        player_count: number;
        max_players: number;
        phase: string;
        updated_at: number;
      }>();
    return jsonResponse({
      rooms: (rows.results ?? []).map((r) => ({
        roomCode: r.room_code,
        hostName: r.host_name,
        playerCount: r.player_count,
        maxPlayers: r.max_players,
        phase: r.phase,
        updatedAt: r.updated_at,
      })),
    });
  }

  if (url.pathname === '/api/coop/rooms' && request.method === 'POST') {
    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }
    const isPublic = body.isPublic !== false;
    const digits = String(1000 + Math.floor(Math.random() * 9000));
    const roomCode = `EV${digits}`;
    const hostDisplay = sessionUser
      ? sessionUser.displayName
      : typeof body.displayName === 'string' && isValidGuestCodename(body.displayName.trim())
        ? body.displayName.trim()
        : '匿名鲸鱼';
    const hostPlayerId = sessionUser
      ? getSessionCoopPlayerId(sessionUser)
      : typeof body.playerId === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(body.playerId)
        ? body.playerId
        : `g_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;

    const id = env.COOP_ROOM.idFromName(roomCode);
    const stub = env.COOP_ROOM.get(id);
    const initRes = await stub.fetch('https://coop.internal/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roomCode,
        isPublic,
        host: {
          playerId: hostPlayerId,
          displayName: hostDisplay,
          authType: sessionUser ? sessionUser.provider : 'guest',
          avatarUrl: sessionUser?.avatarUrl || null,
        },
      }),
    });
    if (!initRes.ok) {
      return jsonResponse({ ok: false, error: 'room_init_failed' }, 500);
    }
    return jsonResponse({ ok: true, roomCode });
  }

  const coopWsMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})\/ws$/i.exec(url.pathname);
  if (coopWsMatch && request.headers.get('Upgrade') === 'websocket') {
    const code = coopWsMatch[1].toUpperCase();
    const id = env.COOP_ROOM.idFromName(code);
    const stub = env.COOP_ROOM.get(id);
    const fwdUrl = new URL('https://coop.internal/ws');
    const guestId = url.searchParams.get('playerId') || '';
    const guestName = url.searchParams.get('displayName') || 'Guest';
    fwdUrl.searchParams.set('playerId', sessionUser ? getSessionCoopPlayerId(sessionUser) : guestId);
    fwdUrl.searchParams.set('displayName', sessionUser ? sessionUser.displayName : guestName);
    fwdUrl.searchParams.set('authType', sessionUser ? sessionUser.provider : 'guest');
    if (sessionUser?.avatarUrl) {
      fwdUrl.searchParams.set('avatarUrl', sessionUser.avatarUrl);
    }
    return stub.fetch(fwdUrl.toString(), request);
  }

  const coopInfoMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})$/i.exec(url.pathname);
  if (coopInfoMatch && request.method === 'GET') {
    const code = coopInfoMatch[1].toUpperCase();
    const id = env.COOP_ROOM.idFromName(code);
    const stub = env.COOP_ROOM.get(id);
    return stub.fetch('https://coop.internal/info', { method: 'GET' });
  }

  // --- PLAYER PROFILE: CAREER STATS & CLOUD SAVE (OAuth users only) ---
  if (url.pathname === '/api/profile' && request.method === 'GET') {
    if (!sessionUser) {
      return jsonResponse({ authenticated: false, error: 'auth_required' }, 401);
    }
    const identityKey = getSessionIdentityKey(sessionUser);
    const row = await env.DB.prepare(`SELECT * FROM player_profiles WHERE identity_key = ?`)
      .bind(identityKey)
      .first<PlayerProfileRow>();
    return jsonResponse({
      authenticated: true,
      stats: formatProfileStats(row),
      cloudSaveSummary: parseCloudSaveSummary(row?.cloud_save_summary_json),
    });
  }

  if (url.pathname === '/api/profile/record-run' && request.method === 'POST') {
    if (!sessionUser) {
      return jsonResponse({ ok: false, error: 'auth_required' }, 401);
    }
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
    }
    const identityKey = getSessionIdentityKey(sessionUser);
    const runId = typeof body.runId === 'string' ? body.runId.slice(0, 128) : '';
    if (!runId) {
      return jsonResponse({ ok: false, error: 'invalid_run_id' }, 400);
    }
    const mode = body.mode === 'daily' ? 'daily' : body.mode === 'endless' ? 'endless' : 'standard';
    const victory = body.victory === true ? 1 : 0;
    const loopNum = clampInt(body.loopNum, 1, 999, 1);
    const enemiesDefeated = clampInt(body.enemiesDefeated, 0, 50000, 0);
    const elitesDefeated = clampInt(body.elitesDefeated, 0, 5000, 0);
    const bossesDefeated = clampInt(body.bossesDefeated, 0, 1000, 0);
    const goldEarned = clampInt(body.goldEarned, 0, 500000, 0);
    const cardsAcquired = clampInt(body.cardsAcquired, 0, 5000, 0);
    const cardsPlayed = clampInt(body.cardsPlayed, 0, 100000, 0);
    const turnsPlayed = clampInt(body.turnsPlayed, 0, 20000, 0);
    const damageDealt = clampInt(body.damageDealt, 0, 50000000, 0);
    const clearCloudSave = body.clearCloudSave === true;
    const now = Date.now();

    const existing = await env.DB.prepare(`SELECT * FROM player_profiles WHERE identity_key = ?`)
      .bind(identityKey)
      .first<PlayerProfileRow>();
    if (existing && existing.last_run_id === runId) {
      return jsonResponse({
        ok: true,
        deduplicated: true,
        stats: formatProfileStats(existing),
      });
    }

    const stdClear = mode === 'standard' && victory ? 1 : 0;
    const dailyClear = mode === 'daily' && victory ? 1 : 0;
    const endlessClear = mode === 'endless' && victory ? 1 : 0;
    const endlessBestLoopDelta = mode === 'endless' ? loopNum : 0;

    if (!existing) {
      await env.DB.prepare(
        `INSERT INTO player_profiles (
          identity_key, auth_type, display_name, avatar_url,
          total_runs, victories, standard_clears, daily_clears, endless_clears, endless_best_loop,
          enemies_defeated, elites_defeated, bosses_defeated, gold_earned, cards_acquired,
          cards_played, turns_played, damage_dealt, last_run_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          identityKey,
          sessionUser.provider,
          sessionUser.displayName,
          sessionUser.avatarUrl || null,
          1,
          victory,
          stdClear,
          dailyClear,
          endlessClear,
          endlessBestLoopDelta,
          enemiesDefeated,
          elitesDefeated,
          bossesDefeated,
          goldEarned,
          cardsAcquired,
          cardsPlayed,
          turnsPlayed,
          damageDealt,
          runId,
          now,
          now
        )
        .run();
    } else {
      await env.DB.prepare(
        `UPDATE player_profiles SET
          display_name = ?,
          avatar_url = ?,
          total_runs = total_runs + 1,
          victories = victories + ?,
          standard_clears = standard_clears + ?,
          daily_clears = daily_clears + ?,
          endless_clears = endless_clears + ?,
          endless_best_loop = MAX(endless_best_loop, ?),
          enemies_defeated = enemies_defeated + ?,
          elites_defeated = elites_defeated + ?,
          bosses_defeated = bosses_defeated + ?,
          gold_earned = gold_earned + ?,
          cards_acquired = cards_acquired + ?,
          cards_played = cards_played + ?,
          turns_played = turns_played + ?,
          damage_dealt = damage_dealt + ?,
          last_run_id = ?,
          cloud_save_json = CASE WHEN ? THEN NULL ELSE cloud_save_json END,
          cloud_save_summary_json = CASE WHEN ? THEN NULL ELSE cloud_save_summary_json END,
          cloud_save_updated_at = CASE WHEN ? THEN NULL ELSE cloud_save_updated_at END,
          updated_at = ?
        WHERE identity_key = ?`
      )
        .bind(
          sessionUser.displayName,
          sessionUser.avatarUrl || null,
          victory,
          stdClear,
          dailyClear,
          endlessClear,
          endlessBestLoopDelta,
          enemiesDefeated,
          elitesDefeated,
          bossesDefeated,
          goldEarned,
          cardsAcquired,
          cardsPlayed,
          turnsPlayed,
          damageDealt,
          runId,
          clearCloudSave ? 1 : 0,
          clearCloudSave ? 1 : 0,
          clearCloudSave ? 1 : 0,
          now,
          identityKey
        )
        .run();
    }

    const updated = await env.DB.prepare(`SELECT * FROM player_profiles WHERE identity_key = ?`)
      .bind(identityKey)
      .first<PlayerProfileRow>();
    return jsonResponse({
      ok: true,
      deduplicated: false,
      stats: formatProfileStats(updated),
    });
  }

  if (url.pathname === '/api/profile/cloud-save' && request.method === 'GET') {
    if (!sessionUser) {
      return jsonResponse({ ok: false, error: 'auth_required' }, 401);
    }
    const identityKey = getSessionIdentityKey(sessionUser);
    const row = await env.DB.prepare(
      `SELECT cloud_save_json, cloud_save_summary_json, cloud_save_updated_at
       FROM player_profiles WHERE identity_key = ?`
    )
      .bind(identityKey)
      .first<{
        cloud_save_json: string | null;
        cloud_save_summary_json: string | null;
        cloud_save_updated_at: number | null;
      }>();
    let runData: unknown = null;
    if (row?.cloud_save_json) {
      try {
        runData = JSON.parse(row.cloud_save_json);
      } catch {
        runData = null;
      }
    }
    return jsonResponse({
      ok: true,
      run: runData,
      summary: parseCloudSaveSummary(row?.cloud_save_summary_json),
      updatedAt: row?.cloud_save_updated_at ?? null,
    });
  }

  if (url.pathname === '/api/profile/cloud-save' && request.method === 'PUT') {
    if (!sessionUser) {
      return jsonResponse({ ok: false, error: 'auth_required' }, 401);
    }
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
    }
    const runObj = body.run as Record<string, unknown> | undefined;
    if (
      !runObj ||
      typeof runObj !== 'object' ||
      runObj.version !== 4 ||
      !Array.isArray(runObj.deck) ||
      !Array.isArray(runObj.map)
    ) {
      return jsonResponse({ ok: false, error: 'invalid_run_save' }, 400);
    }
    const serialized = JSON.stringify(runObj);
    if (serialized.length > 262144) {
      return jsonResponse({ ok: false, error: 'cloud_save_too_large' }, 413);
    }
    const now = Date.now();
    const summary = {
      characterId:
        typeof runObj.characterId === 'string' && CHAR_ID_RE.test(runObj.characterId)
          ? runObj.characterId
          : 'deepseek',
      mode: runObj.mode === 'daily' ? 'daily' : runObj.mode === 'endless' ? 'endless' : 'standard',
      act: clampInt(runObj.act, 1, 3, 1),
      floor: clampInt(runObj.floor, 0, 15, 0),
      loop: clampInt(runObj.loop, 1, 999, 1),
      hp: clampInt(runObj.hp, 0, 5000, 0),
      maxHp: clampInt(runObj.maxHp, 1, 5000, 1),
      gold: clampInt(runObj.gold, 0, 999999, 0),
      deckCount: runObj.deck.length,
      relicCount: Array.isArray(runObj.relics) ? runObj.relics.length : 0,
      updatedAt: now,
    };
    const summaryJson = JSON.stringify(summary);
    const identityKey = getSessionIdentityKey(sessionUser);

    await env.DB.prepare(
      `INSERT INTO player_profiles (
        identity_key, auth_type, display_name, avatar_url,
        cloud_save_json, cloud_save_summary_json, cloud_save_updated_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(identity_key) DO UPDATE SET
        display_name = excluded.display_name,
        avatar_url = excluded.avatar_url,
        cloud_save_json = excluded.cloud_save_json,
        cloud_save_summary_json = excluded.cloud_save_summary_json,
        cloud_save_updated_at = excluded.cloud_save_updated_at,
        updated_at = excluded.updated_at`
    )
      .bind(
        identityKey,
        sessionUser.provider,
        sessionUser.displayName,
        sessionUser.avatarUrl || null,
        serialized,
        summaryJson,
        now,
        now,
        now
      )
      .run();

    return jsonResponse({ ok: true, summary, updatedAt: now });
  }

  if (url.pathname === '/api/profile/cloud-save' && request.method === 'DELETE') {
    if (!sessionUser) {
      return jsonResponse({ ok: false, error: 'auth_required' }, 401);
    }
    const identityKey = getSessionIdentityKey(sessionUser);
    await env.DB.prepare(
      `UPDATE player_profiles
       SET cloud_save_json = NULL, cloud_save_summary_json = NULL, cloud_save_updated_at = NULL, updated_at = ?
       WHERE identity_key = ?`
    )
      .bind(Date.now(), identityKey)
      .run();
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ ok: false, error: 'not_found' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        console.error(JSON.stringify({ msg: 'api_error', path: url.pathname, err: String(err) }));
        return jsonResponse({ ok: false, error: 'internal_error' }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

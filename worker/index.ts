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

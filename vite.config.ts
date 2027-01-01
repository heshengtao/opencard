import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { isValidGuestCodename } from './src/shared/codenames';
import { applyCoopAction, createCoopRoomState, joinCoopRoom, leaveCoopRoom } from './src/engine/coop';
import type { CoopClientAction, CoopRoomState } from './src/shared/coopTypes';

/**
 * Dev-only middleware for the local Card & Keyword Authoring Studio (`/?studio=1`).
 * Reads and writes `design/content-spec.json` directly in the workspace so the designer
 * can iterate on card/keyword descriptions visually and trigger batch logic syncs.
 * Never bundled into production builds.
 */
function opencardStudioPlugin(): Plugin {
  const specPath = path.resolve(process.cwd(), 'design/content-spec.json');

  return {
    name: 'opencard-content-studio',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__studio/spec', (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');

        if (req.method === 'GET') {
          if (fs.existsSync(specPath)) {
            const raw = fs.readFileSync(specPath, 'utf-8');
            res.statusCode = 200;
            res.end(JSON.stringify({ exists: true, filePath: 'design/content-spec.json', spec: JSON.parse(raw) }));
          } else {
            res.statusCode = 200;
            res.end(JSON.stringify({ exists: false, filePath: 'design/content-spec.json', spec: null }));
          }
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += String(chunk);
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              fs.mkdirSync(path.dirname(specPath), { recursive: true });
              const payload = {
                ...parsed,
                updatedAt: new Date().toISOString(),
              };
              fs.writeFileSync(specPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');
              res.statusCode = 200;
              res.end(
                JSON.stringify({
                  ok: true,
                  filePath: 'design/content-spec.json',
                  savedAt: payload.updatedAt,
                })
              );
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
      });
    },
  };
}

/**
 * Dev-only mock API for `/api/auth/*` and `/api/leaderboard/*` so Mode Select
 * and Leaderboard flows work seamlessly against `npm run dev` without needing
 * a remote Worker deployment. Persisted to `node_modules/.cache/opencard-dev-lb.json`.
 */
function opencardLeaderboardDevPlugin(): Plugin {
  const storePath = path.resolve(process.cwd(), 'node_modules/.cache/opencard-dev-lb.json');
  type DevRow = {
    boardKey: string;
    mode: 'daily' | 'endless';
    dailyDate: string | null;
    identityKey: string;
    authType: 'guest' | 'github' | 'google';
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
    deckSummary: { total: number; upgraded: number; topCards: Array<{ defId: string; upgraded: boolean }> };
    scoreBreakdown: Record<string, number>;
    createdAt: number;
    updatedAt: number;
  };

  const loadRows = (): DevRow[] => {
    try {
      if (fs.existsSync(storePath)) {
        return JSON.parse(fs.readFileSync(storePath, 'utf-8')) as DevRow[];
      }
    } catch {
      // ignore corrupted dev cache
    }
    return [];
  };

  const saveRows = (rows: DevRow[]) => {
    try {
      fs.mkdirSync(path.dirname(storePath), { recursive: true });
      fs.writeFileSync(storePath, JSON.stringify(rows, null, 2), 'utf-8');
    } catch {
      // ignore
    }
  };

  const sortRows = (rows: DevRow[]) =>
    [...rows].sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      if (a.totalFloors !== b.totalFloors) return b.totalFloors - a.totalFloors;
      if (a.turnsPlayed !== b.turnsPlayed) return a.turnsPlayed - b.turnsPlayed;
      return a.updatedAt - b.updatedAt;
    });

  const getTodayUtc8 = () => {
    const shifted = new Date(Date.now() + 8 * 60 * 60 * 1000);
    return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(
      shifted.getUTCDate()
    ).padStart(2, '0')}`;
  };

  return {
    name: 'opencard-leaderboard-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/', (req, res) => {
        const url = new URL(req.originalUrl || req.url || '/', 'http://localhost');
        const rawGuestHeader = String(req.headers['x-guest-identity'] || '').trim();
        let guestHeader = rawGuestHeader;
        try {
          guestHeader = decodeURIComponent(rawGuestHeader);
        } catch {
          guestHeader = rawGuestHeader;
        }
        const activeIdentity = guestHeader.startsWith('guest:') && guestHeader.length <= 160 ? guestHeader : null;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');

        const send = (status: number, payload: unknown) => {
          res.statusCode = status;
          res.end(JSON.stringify(payload));
        };

        if (url.pathname === '/api/auth/me' && req.method === 'GET') {
          return send(200, {
            authenticated: false,
            githubOAuthEnabled: false,
            googleOAuthEnabled: false,
            user: null,
          });
        }
        if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
          return send(200, { ok: true });
        }
        if (url.pathname === '/api/auth/github' && req.method === 'GET') {
          res.statusCode = 302;
          res.setHeader('Location', '/?auth=github_unconfigured');
          res.end();
          return;
        }
        if (url.pathname === '/api/auth/google' && req.method === 'GET') {
          res.statusCode = 302;
          res.setHeader('Location', '/?auth=google_unconfigured');
          res.end();
          return;
        }
        if (url.pathname === '/api/leaderboard/summary' && req.method === 'GET') {
          const dailyDate = url.searchParams.get('date') || getTodayUtc8();
          const boardKey = `daily:${dailyDate}`;
          const rows = loadRows();
          const dailyRows = rows.filter((r) => r.boardKey === boardKey);
          const myDaily = activeIdentity
            ? dailyRows.find((r) => r.identityKey === activeIdentity)
            : undefined;
          const myEndless = activeIdentity
            ? rows.find((r) => r.boardKey === 'endless' && r.identityKey === activeIdentity)
            : undefined;
          return send(200, {
            dailyDate,
            dailyTotal: dailyRows.length,
            dailyClears: dailyRows.filter((r) => r.victory).length,
            myDailyBest: myDaily
              ? { score: myDaily.score, victory: myDaily.victory, attempts: myDaily.attempts }
              : null,
            myEndlessBest: myEndless
              ? {
                  score: myEndless.score,
                  loopNum: myEndless.loopNum,
                  actNum: myEndless.actNum,
                  floorNum: myEndless.floorNum,
                  attempts: myEndless.attempts,
                }
              : null,
          });
        }
        if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
          const mode = url.searchParams.get('mode') === 'endless' ? 'endless' : 'daily';
          const dailyDate = mode === 'daily' ? url.searchParams.get('date') || getTodayUtc8() : null;
          const boardKey = mode === 'endless' ? 'endless' : `daily:${dailyDate}`;
          const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit') || 50)));
          const boardRows = sortRows(loadRows().filter((r) => r.boardKey === boardKey));
          const entries = boardRows.slice(0, limit).map((r, i) => ({
            ...r,
            rank: i + 1,
            isMe: Boolean(activeIdentity && r.identityKey === activeIdentity),
          }));
          const myEntry = activeIdentity
            ? entries.find((e) => e.isMe) ??
              (() => {
                const idx = boardRows.findIndex((r) => r.identityKey === activeIdentity);
                return idx >= 0 ? { ...boardRows[idx], rank: idx + 1, isMe: true } : null;
              })()
            : null;
          return send(200, {
            boardKey,
            mode,
            date: dailyDate,
            totalEntries: boardRows.length,
            clearCount: boardRows.filter((r) => r.victory).length,
            entries,
            myEntry,
          });
        }
        if (url.pathname === '/api/leaderboard/submit' && req.method === 'POST') {
          let raw = '';
          req.on('data', (chunk) => {
            raw += String(chunk);
          });
          req.on('end', () => {
            try {
              const body = JSON.parse(raw) as Record<string, unknown>;
              const mode = body.mode === 'endless' ? 'endless' : body.mode === 'daily' ? 'daily' : null;
              if (!mode) return send(400, { ok: false, error: 'invalid_mode' });
              const dailyDate = mode === 'daily' ? String(body.dailyDate || getTodayUtc8()) : null;
              if (body.authType !== 'guest') {
                return send(401, {
                  ok: false,
                  error:
                    body.authType === 'google' ? 'google_auth_required' : 'github_auth_required',
                });
              }
              const guestToken = String(body.guestToken || '').trim();
              const displayName = String(body.displayName || '').trim();
              if (!/^[a-zA-Z0-9_-]{8,64}$/.test(guestToken) || !isValidGuestCodename(displayName)) {
                return send(400, { ok: false, error: 'invalid_guest_codename' });
              }
              const boardKey = mode === 'endless' ? 'endless' : `daily:${dailyDate}`;
              const identityKey = `guest:${guestToken}:${displayName}`;
              const rows = loadRows();
              const existingIdx = rows.findIndex(
                (r) => r.boardKey === boardKey && r.identityKey === identityKey
              );
              const now = Date.now();
              const nextData: DevRow = {
                boardKey,
                mode,
                dailyDate,
                identityKey,
                authType: 'guest',
                displayName,
                avatarUrl: null,
                githubLogin: null,
                characterId: String(body.characterId || 'deepseek'),
                victory: body.victory === true,
                score: Math.max(0, Math.round(Number(body.score || 0))),
                loopNum: Math.max(1, Math.round(Number(body.loopNum || 1))),
                actNum: Math.max(1, Math.round(Number(body.actNum || 1))),
                floorNum: Math.max(0, Math.round(Number(body.floorNum || 0))),
                totalFloors: Math.max(0, Math.round(Number(body.totalFloors || 0))),
                turnsPlayed: Math.max(0, Math.round(Number(body.turnsPlayed || 0))),
                durationSec: Math.max(1, Math.round(Number(body.durationSec || 1))),
                hp: Math.max(0, Math.round(Number(body.hp || 0))),
                maxHp: Math.max(1, Math.round(Number(body.maxHp || 1))),
                elitesDefeated: Math.max(0, Math.round(Number(body.elitesDefeated || 0))),
                bossesDefeated: Math.max(0, Math.round(Number(body.bossesDefeated || 0))),
                attempts: 1,
                relics: Array.isArray(body.relics) ? (body.relics as string[]).slice(0, 60) : [],
                deckSummary: (body.deckSummary as DevRow['deckSummary']) || {
                  total: 0,
                  upgraded: 0,
                  topCards: [],
                },
                scoreBreakdown: (body.scoreBreakdown as Record<string, number>) || {},
                createdAt: now,
                updatedAt: now,
              };
              let improved = true;
              let saved: DevRow;
              if (existingIdx < 0) {
                rows.push(nextData);
                saved = nextData;
              } else {
                const prev = rows[existingIdx];
                const isBetter =
                  nextData.score !== prev.score
                    ? nextData.score > prev.score
                    : nextData.totalFloors !== prev.totalFloors
                      ? nextData.totalFloors > prev.totalFloors
                      : nextData.turnsPlayed < prev.turnsPlayed;
                improved = isBetter;
                saved = isBetter
                  ? { ...nextData, attempts: prev.attempts + 1, createdAt: prev.createdAt }
                  : { ...prev, attempts: prev.attempts + 1 };
                rows[existingIdx] = saved;
              }
              saveRows(rows);
              const ranked = sortRows(rows.filter((r) => r.boardKey === boardKey));
              const rank = ranked.findIndex((r) => r.identityKey === identityKey) + 1;
              return send(200, {
                ok: true,
                improved,
                attempts: saved.attempts,
                rank: rank || 1,
                entry: { ...saved, rank: rank || 1, isMe: true },
              });
            } catch (err) {
              return send(400, { ok: false, error: String(err) });
            }
          });
          return;
        }
        return send(404, { ok: false, error: 'not_found' });
      });
    },
  };
}

/**
 * Dev-only in-memory Co-op server so multi-tab testing on `localhost:5173`
 * runs the exact same `src/engine/coop.ts` state machine as Cloudflare DO.
 */
function opencardCoopDevPlugin(): Plugin {
  const rooms = new Map<string, CoopRoomState>();

  return {
    name: 'opencard-coop-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/coop/', (req, res) => {
        const url = new URL(req.originalUrl || req.url || '/', 'http://localhost');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        const send = (status: number, data: unknown) => {
          res.statusCode = status;
          res.end(JSON.stringify(data));
        };
        const readBody = (cb: (body: Record<string, unknown>) => void) => {
          let raw = '';
          req.on('data', (c) => (raw += String(c)));
          req.on('end', () => {
            try {
              cb(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
            } catch {
              send(400, { ok: false, error: 'invalid_json' });
            }
          });
        };

        if (url.pathname === '/api/coop/rooms' && req.method === 'GET') {
          const list = Array.from(rooms.values())
            .filter((r) => r.isPublic && r.phase === 'staging' && r.members.length > 0)
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((r) => ({
              roomCode: r.roomCode,
              hostName:
                (r.members.find((m) => m.playerId === r.hostPlayerId) ?? r.members[0])
                  ?.displayName ?? 'Host',
              playerCount: r.members.length,
              maxPlayers: r.maxPlayers,
              phase: r.phase,
              updatedAt: r.updatedAt,
            }));
          return send(200, { rooms: list });
        }

        if (url.pathname === '/api/coop/rooms' && req.method === 'POST') {
          return readBody((body) => {
            const digits = String(1000 + Math.floor(Math.random() * 9000));
            const roomCode = `EV${digits}`;
            const fresh = createCoopRoomState(
              roomCode,
              {
                playerId: String(body.playerId || `g_${Date.now()}`),
                displayName: String(body.displayName || '慢思考的鲸鱼 #4092'),
                authType: body.authType === 'github' ? 'github' : 'guest',
                avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl : null,
              },
              body.isPublic !== false
            );
            rooms.set(roomCode, fresh);
            return send(200, { ok: true, roomCode, state: fresh });
          });
        }

        const joinMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})\/join$/i.exec(url.pathname);
        if (joinMatch && req.method === 'POST') {
          const code = joinMatch[1].toUpperCase();
          const room = rooms.get(code);
          if (!room) return send(404, { ok: false, error: 'room_not_found' });
          return readBody((body) => {
            const resJoin = joinCoopRoom(room, {
              playerId: String(body.playerId || ''),
              displayName: String(body.displayName || 'Guest'),
              authType: body.authType === 'github' ? 'github' : 'guest',
              avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl : null,
            });
            if (!resJoin.ok) return send(409, { ok: false, error: resJoin.error });
            rooms.set(code, resJoin.state);
            return send(200, { ok: true, state: resJoin.state });
          });
        }

        const leaveMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})\/leave$/i.exec(url.pathname);
        if (leaveMatch && req.method === 'POST') {
          const code = leaveMatch[1].toUpperCase();
          const room = rooms.get(code);
          if (!room) return send(200, { ok: true });
          return readBody((body) => {
            const next = leaveCoopRoom(room, String(body.playerId || ''));
            if (next.members.length === 0) rooms.delete(code);
            else rooms.set(code, next);
            return send(200, { ok: true });
          });
        }

        const stateMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})\/state$/i.exec(url.pathname);
        if (stateMatch && req.method === 'GET') {
          const code = stateMatch[1].toUpperCase();
          const room = rooms.get(code);
          if (!room) return send(404, { ok: false, error: 'room_not_found' });
          return send(200, { ok: true, state: room });
        }

        const actionMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})\/action$/i.exec(url.pathname);
        if (actionMatch && req.method === 'POST') {
          const code = actionMatch[1].toUpperCase();
          const room = rooms.get(code);
          if (!room) return send(404, { ok: false, error: 'room_not_found' });
          return readBody((body) => {
            const playerId = String(body.playerId || '');
            const action = body.action as CoopClientAction;
            const next = applyCoopAction(room, playerId, action);
            rooms.set(code, next);
            return send(200, { ok: true, state: next });
          });
        }

        const infoMatch = /^\/api\/coop\/rooms\/([A-Z0-9]{4,10})$/i.exec(url.pathname);
        if (infoMatch && req.method === 'GET') {
          const code = infoMatch[1].toUpperCase();
          const room = rooms.get(code);
          if (!room) return send(404, { exists: false });
          return send(200, {
            exists: true,
            roomCode: room.roomCode,
            phase: room.phase,
            playerCount: room.members.length,
            maxPlayers: room.maxPlayers,
            isPublic: room.isPublic,
          });
        }

        return send(404, { ok: false, error: 'not_found' });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), opencardStudioPlugin(), opencardCoopDevPlugin(), opencardLeaderboardDevPlugin()],
  build: {
    rollupOptions: {
      output: {
        // Emit all Vite content-hashed bundles under /assets/pkg/ so Cloudflare
        // can serve them with immutable long-term caching without colliding with
        // stable artwork paths under /assets/*.
        entryFileNames: 'assets/pkg/[name]-[hash].js',
        chunkFileNames: 'assets/pkg/[name]-[hash].js',
        assetFileNames: 'assets/pkg/[name]-[hash][extname]',
        // Keep the framework in its own long-lived chunk so deploys only
        // invalidate the (much smaller) game code.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react-vendor';
          return 'vendor';
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'worker/**/*.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
  },
});

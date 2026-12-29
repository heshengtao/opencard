import { DurableObject } from 'cloudflare:workers';
import {
  applyCoopAction,
  createCoopRoomState,
  joinCoopRoom,
  leaveCoopRoom,
} from '../src/engine/coop';
import type {
  CoopClientAction,
  CoopPlayerProfile,
  CoopRoomState,
} from '../src/shared/coopTypes';

export interface CoopEnv {
  DB: D1Database;
}

const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2h idle cleanup

/**
 * SQLite-backed Durable Object for one 2–4P Co-op room.
 * Uses the WebSocket Hibernation API (`ctx.acceptWebSocket`) so idle players
 * thinking about their next card incur near-zero GB-s duration on Workers Free.
 */
export class CoopRoom extends DurableObject<CoopEnv> {
  private stateCache: CoopRoomState | null = null;

  constructor(ctx: DurableObjectState, env: CoopEnv) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          json TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);
      const rows = this.ctx.storage.sql
        .exec<{ json: string }>('SELECT json FROM room_state WHERE id = 1')
        .toArray();
      if (rows.length > 0) {
        try {
          this.stateCache = JSON.parse(rows[0].json) as CoopRoomState;
        } catch {
          this.stateCache = null;
        }
      }
    });
  }

  private persist(next: CoopRoomState): void {
    this.stateCache = next;
    this.ctx.storage.sql.exec(
      `INSERT INTO room_state (id, json, updated_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at`,
      JSON.stringify(next),
      next.updatedAt
    );
  }

  private async syncPublicIndex(next: CoopRoomState): Promise<void> {
    if (!next.isPublic || next.members.length === 0 || next.phase === 'victory' || next.phase === 'defeat') {
      await this.env.DB.prepare('DELETE FROM coop_public_rooms WHERE room_code = ?')
        .bind(next.roomCode)
        .run()
        .catch(() => {});
      return;
    }
    const host = next.members.find((m) => m.playerId === next.hostPlayerId) ?? next.members[0];
    await this.env.DB.prepare(
      `INSERT INTO coop_public_rooms (room_code, host_name, player_count, max_players, phase, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(room_code) DO UPDATE SET
         host_name = excluded.host_name,
         player_count = excluded.player_count,
         max_players = excluded.max_players,
         phase = excluded.phase,
         updated_at = excluded.updated_at`
    )
      .bind(next.roomCode, host.displayName, next.members.length, next.maxPlayers, next.phase, next.updatedAt)
      .run()
      .catch(() => {});
  }

  private broadcast(state: CoopRoomState): void {
    const payload = JSON.stringify({ type: 'state', state });
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(payload);
      } catch {
        // socket closed; hibernation close handler will clean up
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/init' && request.method === 'POST') {
      const body = (await request.json()) as {
        roomCode: string;
        isPublic: boolean;
        host: CoopPlayerProfile;
      };
      if (!this.stateCache) {
        const fresh = createCoopRoomState(body.roomCode, body.host, body.isPublic);
        this.persist(fresh);
        await this.syncPublicIndex(fresh);
        await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
      }
      return Response.json({ ok: true, state: this.stateCache });
    }

    if (url.pathname === '/info' && request.method === 'GET') {
      if (!this.stateCache) {
        return Response.json({ exists: false }, { status: 404 });
      }
      return Response.json({
        exists: true,
        roomCode: this.stateCache.roomCode,
        phase: this.stateCache.phase,
        playerCount: this.stateCache.members.length,
        maxPlayers: this.stateCache.maxPlayers,
        isPublic: this.stateCache.isPublic,
      });
    }

    if (url.pathname === '/ws' && request.headers.get('Upgrade') === 'websocket') {
      if (!this.stateCache) {
        return new Response('room_not_found', { status: 404 });
      }
      const playerId = url.searchParams.get('playerId') || '';
      const displayName = url.searchParams.get('displayName') || 'Guest';
      const rawAuthType = url.searchParams.get('authType');
      const authType =
        rawAuthType === 'github' ? 'github' : rawAuthType === 'google' ? 'google' : 'guest';
      const avatarUrl = url.searchParams.get('avatarUrl') || null;
      if (!playerId) {
        return new Response('missing_player_id', { status: 400 });
      }

      const joinRes = joinCoopRoom(this.stateCache, {
        playerId,
        displayName,
        authType,
        avatarUrl,
      });
      if (!joinRes.ok) {
        return Response.json({ ok: false, error: joinRes.error }, { status: 409 });
      }
      this.persist(joinRes.state);
      await this.syncPublicIndex(joinRes.state);
      await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, [playerId]);
      server.send(JSON.stringify({ type: 'state', state: joinRes.state }));
      this.broadcast(joinRes.state);

      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('not_found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (!this.stateCache || typeof message !== 'string') return;
    const tags = this.ctx.getTags(ws);
    const playerId = tags[0];
    if (!playerId) return;

    let parsed: { type?: string; action?: CoopClientAction };
    try {
      parsed = JSON.parse(message) as { type?: string; action?: CoopClientAction };
    } catch {
      return;
    }

    if (parsed.type === 'action' && parsed.action) {
      const next = applyCoopAction(this.stateCache, playerId, parsed.action);
      this.persist(next);
      await this.syncPublicIndex(next);
      await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
      this.broadcast(next);
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    if (!this.stateCache) return;
    const tags = this.ctx.getTags(ws);
    const playerId = tags[0];
    if (!playerId) return;
    // Keep member connected if they already opened a replacement socket
    const activeOther = this.ctx
      .getWebSockets(playerId)
      .some((other) => other !== ws && other.readyState === WebSocket.OPEN);
    if (activeOther) return;

    const next = leaveCoopRoom(this.stateCache, playerId);
    this.persist(next);
    await this.syncPublicIndex(next);
    this.broadcast(next);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }

  async alarm(): Promise<void> {
    if (this.stateCache) {
      await this.env.DB.prepare('DELETE FROM coop_public_rooms WHERE room_code = ?')
        .bind(this.stateCache.roomCode)
        .run()
        .catch(() => {});
    }
    this.stateCache = null;
    this.ctx.storage.sql.exec('DELETE FROM room_state');
  }
}

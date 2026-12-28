import type {
  CoopClientAction,
  CoopPlayerProfile,
  CoopPublicRoomSummary,
  CoopRoomState,
} from '../shared/coopTypes';

export async function listPublicCoopRooms(): Promise<CoopPublicRoomSummary[]> {
  try {
    const res = await fetch('/api/coop/rooms', { credentials: 'include' });
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: CoopPublicRoomSummary[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}

export async function createCoopRoom(
  host: CoopPlayerProfile,
  isPublic = true
): Promise<{ ok: boolean; roomCode?: string; error?: string }> {
  try {
    const res = await fetch('/api/coop/rooms', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        isPublic,
        playerId: host.playerId,
        displayName: host.displayName,
        authType: host.authType,
        avatarUrl: host.avatarUrl ?? null,
      }),
    });
    return (await res.json()) as { ok: boolean; roomCode?: string; error?: string };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export async function checkCoopRoomExists(
  roomCode: string
): Promise<{ exists: boolean; phase?: string; playerCount?: number; maxPlayers?: number }> {
  try {
    const res = await fetch(`/api/coop/rooms/${encodeURIComponent(roomCode.toUpperCase())}`, {
      credentials: 'include',
    });
    if (!res.ok) return { exists: false };
    return (await res.json()) as {
      exists: boolean;
      phase?: string;
      playerCount?: number;
      maxPlayers?: number;
    };
  } catch {
    return { exists: false };
  }
}

const pendingDevLeaves = new Map<string, number>();

export interface CoopConnectionCallbacks {
  onState: (state: CoopRoomState) => void;
  onStatus?: (status: 'connecting' | 'connected' | 'error' | 'closed', message?: string) => void;
}

/**
 * Unified Co-op room connection:
 * - Production (Cloudflare Workers + Durable Objects): native WebSocket Hibernation (`/ws`).
 * - Dev (`npm run dev`): automatically falls back to lightweight HTTP polling against
 *   the in-memory Vite dev plugin so multi-tab testing works cleanly without Wrangler.
 */
export class CoopRoomConnection {
  private readonly roomCode: string;
  private readonly profile: CoopPlayerProfile;
  private readonly cb: CoopConnectionCallbacks;
  private ws: WebSocket | null = null;
  private pollTimer: number | null = null;
  private disposed = false;
  private useHttpFallback = false;

  constructor(
    roomCode: string,
    profile: CoopPlayerProfile,
    cb: CoopConnectionCallbacks
  ) {
    this.roomCode = roomCode.toUpperCase();
    this.profile = profile;
    this.cb = cb;
  }

  connect(): void {
    this.disposed = false;
    this.cb.onStatus?.('connecting');
    if (import.meta.env.DEV) {
      this.startHttpMode();
      return;
    }
    this.startWebSocketMode();
  }

  private startWebSocketMode(): void {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const qs = new URLSearchParams({
      playerId: this.profile.playerId,
      displayName: this.profile.displayName,
      authType: this.profile.authType,
    });
    if (this.profile.avatarUrl) qs.set('avatarUrl', this.profile.avatarUrl);
    const url = `${proto}//${window.location.host}/api/coop/rooms/${encodeURIComponent(
      this.roomCode
    )}/ws?${qs.toString()}`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      ws.onopen = () => {
        if (this.disposed) {
          ws.close();
          return;
        }
        this.cb.onStatus?.('connected');
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as { type?: string; state?: CoopRoomState };
          if (msg.type === 'state' && msg.state) {
            this.cb.onState(msg.state);
          }
        } catch {
          // ignore malformed frames
        }
      };
      ws.onerror = () => {
        this.cb.onStatus?.('error', 'WebSocket connection error');
      };
      ws.onclose = () => {
        this.ws = null;
        if (this.disposed) return;
        this.cb.onStatus?.('connecting');
        window.setTimeout(() => {
          if (!this.disposed) this.startWebSocketMode();
        }, 1800);
      };
    } catch (err) {
      this.cb.onStatus?.('error', String(err));
    }
  }

  private async startHttpMode(): Promise<void> {
    this.useHttpFallback = true;
    const key = `${this.roomCode}:${this.profile.playerId}`;
    const pending = pendingDevLeaves.get(key);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      pendingDevLeaves.delete(key);
    }
    try {
      const res = await fetch(
        `/api/coop/rooms/${encodeURIComponent(this.roomCode)}/join`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.profile),
        }
      );
      const data = (await res.json()) as { ok?: boolean; state?: CoopRoomState; error?: string };
      if (!res.ok || !data.ok || !data.state) {
        this.cb.onStatus?.('error', data.error || `HTTP ${res.status}`);
        return;
      }
      this.cb.onStatus?.('connected');
      this.cb.onState(data.state);
    } catch (err) {
      this.cb.onStatus?.('error', String(err));
      return;
    }

    this.pollTimer = window.setInterval(async () => {
      if (this.disposed) return;
      try {
        const res = await fetch(
          `/api/coop/rooms/${encodeURIComponent(this.roomCode)}/state`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; state?: CoopRoomState };
        if (data.ok && data.state) {
          this.cb.onState(data.state);
        }
      } catch {
        // transient dev hiccup
      }
    }, 650);
  }

  async sendAction(action: CoopClientAction): Promise<void> {
    if (this.disposed) return;
    if (!this.useHttpFallback && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'action', action }));
      return;
    }
    if (this.useHttpFallback) {
      try {
        const res = await fetch(
          `/api/coop/rooms/${encodeURIComponent(this.roomCode)}/action`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playerId: this.profile.playerId, action }),
          }
        );
        const data = (await res.json()) as { ok?: boolean; state?: CoopRoomState };
        if (data.ok && data.state) {
          this.cb.onState(data.state);
        }
      } catch {
        // ignore
      }
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (this.useHttpFallback) {
      const code = this.roomCode;
      const pid = this.profile.playerId;
      const key = `${code}:${pid}`;
      const existing = pendingDevLeaves.get(key);
      if (existing !== undefined) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        pendingDevLeaves.delete(key);
        fetch(`/api/coop/rooms/${encodeURIComponent(code)}/leave`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: pid }),
        }).catch(() => {});
      }, 150);
      pendingDevLeaves.set(key, timer);
    }
    this.cb.onStatus?.('closed');
  }
}

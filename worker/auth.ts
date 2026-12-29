export type AuthProvider = 'github' | 'google';
export type AuthType = 'guest' | AuthProvider;

export interface SessionUser {
  provider: AuthProvider;
  id: string;
  login: string;
  displayName: string;
  avatarUrl: string;
  exp: number;
}

export interface AuthEnv {
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
}

export const SESSION_COOKIE = 'opencard_session';
export const OAUTH_STATE_COOKIE = 'opencard_oauth_state';
export const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(str: string): Uint8Array {
  const padLen = (4 - (str.length % 4)) % 4;
  const norm = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const bin = atob(norm);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function makeCookieHeader(
  name: string,
  value: string,
  maxAgeSec: number,
  secure: boolean
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function getSigningSecret(env: AuthEnv): string {
  return (
    env.SESSION_SECRET ||
    env.GITHUB_CLIENT_SECRET ||
    env.GOOGLE_CLIENT_SECRET ||
    'opencard-fallback-session-key'
  );
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return base64UrlEncode(new Uint8Array(sig));
}

export async function signSessionToken(user: SessionUser, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const payloadB64 = base64UrlEncode(enc.encode(JSON.stringify(user)));
  const sig = await hmacSign(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string
): Promise<SessionUser | null> {
  if (!token) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmacSign(payloadB64, secret);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const raw = new TextDecoder().decode(base64UrlDecode(payloadB64));
    const parsed = JSON.parse(raw) as Partial<SessionUser> & { id?: number | string };
    if (!parsed || typeof parsed.login !== 'string' || !parsed.login) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) return null;

    const provider: AuthProvider =
      parsed.provider === 'google'
        ? 'google'
        : parsed.provider === 'github' || parsed.provider === undefined
          ? 'github'
          : (null as never);
    if (!provider) return null;

    if (typeof parsed.id !== 'string' && typeof parsed.id !== 'number') return null;
    const id = String(parsed.id).trim();
    if (!id || id.length > 128) return null;

    const displayName =
      typeof parsed.displayName === 'string' && parsed.displayName.trim()
        ? parsed.displayName.trim()
        : provider === 'github'
          ? `@${parsed.login}`
          : parsed.login;

    return {
      provider,
      id,
      login: parsed.login,
      displayName,
      avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : '',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function getSessionIdentityKey(user: SessionUser): string {
  return user.provider === 'google' ? `gg:${user.id}` : `gh:${user.id}`;
}

export function getSessionCoopPlayerId(user: SessionUser): string {
  return user.provider === 'google' ? `gg_${user.id}` : `gh_${user.id}`;
}

function authJson(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers });
}

function redirectClearingState(location: string, isSecure: boolean): Response {
  const headers = new Headers({ Location: location });
  headers.append('Set-Cookie', makeCookieHeader(OAUTH_STATE_COOKIE, '', 0, isSecure));
  return new Response(null, { status: 302, headers });
}

export async function handleAuthRequest(
  request: Request,
  env: AuthEnv,
  url: URL,
  cookies: Record<string, string>,
  sessionUser: SessionUser | null,
  isSecure: boolean
): Promise<Response | null> {
  const githubOAuthEnabled = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
  const googleOAuthEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const secret = getSigningSecret(env);

  if (url.pathname === '/api/auth/me' && request.method === 'GET') {
    return authJson({
      authenticated: Boolean(sessionUser),
      githubOAuthEnabled,
      googleOAuthEnabled,
      user: sessionUser
        ? {
            provider: sessionUser.provider,
            id: sessionUser.id,
            login: sessionUser.login,
            displayName: sessionUser.displayName,
            avatarUrl: sessionUser.avatarUrl,
          }
        : null,
    });
  }

  if (url.pathname === '/api/auth/github' && request.method === 'GET') {
    if (!githubOAuthEnabled) {
      return Response.redirect(`${url.origin}/?auth=github_unconfigured`, 302);
    }
    const state = base64UrlEncode(crypto.getRandomValues(new Uint8Array(18)));
    const authUrl = new URL('https://github.com/login/oauth/authorize');
    authUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID!);
    authUrl.searchParams.set('redirect_uri', `${url.origin}/api/auth/github/callback`);
    authUrl.searchParams.set('scope', 'read:user');
    authUrl.searchParams.set('state', state);
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl.toString(),
        'Set-Cookie': makeCookieHeader(OAUTH_STATE_COOKIE, state, 600, isSecure),
      },
    });
  }

  if (url.pathname === '/api/auth/github/callback' && request.method === 'GET') {
    if (!githubOAuthEnabled) {
      return Response.redirect(`${url.origin}/?auth=github_unconfigured`, 302);
    }
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const expectedState = cookies[OAUTH_STATE_COOKIE];
    if (!code || !state || !expectedState || state !== expectedState) {
      return redirectClearingState(`${url.origin}/?auth=github_error`, isSecure);
    }

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'OpenCard-Eval',
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/auth/github/callback`,
      }),
    });
    if (!tokenRes.ok) {
      return redirectClearingState(`${url.origin}/?auth=github_error`, isSecure);
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return redirectClearingState(`${url.origin}/?auth=github_error`, isSecure);
    }

    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${tokenJson.access_token}`,
        'User-Agent': 'OpenCard-Eval',
      },
    });
    if (!userRes.ok) {
      return redirectClearingState(`${url.origin}/?auth=github_error`, isSecure);
    }
    const ghUser = (await userRes.json()) as {
      id: number | string;
      login: string;
      avatar_url?: string;
    };
    const id = String(ghUser.id ?? '').trim();
    const login = typeof ghUser.login === 'string' ? ghUser.login.trim() : '';
    if (!id || !login) {
      return redirectClearingState(`${url.origin}/?auth=github_error`, isSecure);
    }

    const nextSession: SessionUser = {
      provider: 'github',
      id,
      login,
      displayName: `@${login}`,
      avatarUrl: ghUser.avatar_url || '',
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    };
    const signed = await signSessionToken(nextSession, secret);
    const headers = new Headers({ Location: `${url.origin}/?auth=github_ok` });
    headers.append('Set-Cookie', makeCookieHeader(SESSION_COOKIE, signed, SESSION_TTL_SEC, isSecure));
    headers.append('Set-Cookie', makeCookieHeader(OAUTH_STATE_COOKIE, '', 0, isSecure));
    return new Response(null, { status: 302, headers });
  }

  if (url.pathname === '/api/auth/google' && request.method === 'GET') {
    if (!googleOAuthEnabled) {
      return Response.redirect(`${url.origin}/?auth=google_unconfigured`, 302);
    }
    const state = base64UrlEncode(crypto.getRandomValues(new Uint8Array(18)));
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID!);
    authUrl.searchParams.set('redirect_uri', `${url.origin}/api/auth/google/callback`);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid profile');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('prompt', 'select_account');
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl.toString(),
        'Set-Cookie': makeCookieHeader(OAUTH_STATE_COOKIE, state, 600, isSecure),
      },
    });
  }

  if (url.pathname === '/api/auth/google/callback' && request.method === 'GET') {
    if (!googleOAuthEnabled) {
      return Response.redirect(`${url.origin}/?auth=google_unconfigured`, 302);
    }
    const oauthErr = url.searchParams.get('error');
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const expectedState = cookies[OAUTH_STATE_COOKIE];
    if (oauthErr || !code || !state || !expectedState || state !== expectedState) {
      return redirectClearingState(`${url.origin}/?auth=google_error`, isSecure);
    }

    const bodyParams = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      code,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: 'authorization_code',
    });
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: bodyParams.toString(),
    });
    if (!tokenRes.ok) {
      return redirectClearingState(`${url.origin}/?auth=google_error`, isSecure);
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return redirectClearingState(`${url.origin}/?auth=google_error`, isSecure);
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${tokenJson.access_token}`,
      },
    });
    if (!userRes.ok) {
      return redirectClearingState(`${url.origin}/?auth=google_error`, isSecure);
    }
    const gUser = (await userRes.json()) as {
      sub?: string;
      name?: string;
      given_name?: string;
      picture?: string;
    };
    const sub = typeof gUser.sub === 'string' ? gUser.sub.trim() : '';
    if (!sub || sub.length > 128) {
      return redirectClearingState(`${url.origin}/?auth=google_error`, isSecure);
    }
    const googleName = (
      gUser.name?.trim() ||
      gUser.given_name?.trim() ||
      'Google Player'
    ).slice(0, 40);

    const nextSession: SessionUser = {
      provider: 'google',
      id: sub,
      login: googleName,
      displayName: googleName,
      avatarUrl: typeof gUser.picture === 'string' ? gUser.picture : '',
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    };
    const signed = await signSessionToken(nextSession, secret);
    const headers = new Headers({ Location: `${url.origin}/?auth=google_ok` });
    headers.append('Set-Cookie', makeCookieHeader(SESSION_COOKIE, signed, SESSION_TTL_SEC, isSecure));
    headers.append('Set-Cookie', makeCookieHeader(OAUTH_STATE_COOKIE, '', 0, isSecure));
    return new Response(null, { status: 302, headers });
  }

  if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
    return authJson(
      { ok: true },
      200,
      { 'Set-Cookie': makeCookieHeader(SESSION_COOKIE, '', 0, isSecure) }
    );
  }

  return null;
}

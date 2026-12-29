import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  getSessionCoopPlayerId,
  getSessionIdentityKey,
  handleAuthRequest,
  parseCookies,
  signSessionToken,
  verifySessionToken,
  type AuthEnv,
  type SessionUser,
} from '../auth';

const TEST_ENV: AuthEnv = {
  GITHUB_CLIENT_ID: 'gh_test_id',
  GITHUB_CLIENT_SECRET: 'gh_test_secret',
  GOOGLE_CLIENT_ID: 'gg_test_id.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'gg_test_secret',
  SESSION_SECRET: 'test-session-secret-123456',
};

function base64UrlEncodeJson(data: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signRawPayload(payload: unknown, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const payloadB64 = base64UrlEncodeJson(payload);
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigBytes = new Uint8Array(sigBuf);
  let bin = '';
  for (let i = 0; i < sigBytes.length; i++) bin += String.fromCharCode(sigBytes[i]);
  const sig = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${payloadB64}.${sig}`;
}

function getSetCookies(res: Response): string[] {
  if (typeof res.headers.getSetCookie === 'function') {
    return res.headers.getSetCookie();
  }
  const single = res.headers.get('Set-Cookie');
  return single ? [single] : [];
}

function extractCookieValue(setCookies: string[], name: string): string | undefined {
  for (const header of setCookies) {
    const first = header.split(';')[0];
    const eq = first.indexOf('=');
    if (eq > 0 && first.slice(0, eq).trim() === name) {
      return decodeURIComponent(first.slice(eq + 1).trim());
    }
  }
  return undefined;
}

describe('worker/auth session & multi-provider OAuth', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('verifies legacy GitHub session cookie (numeric id, no provider) and new Google cookie (long string sub)', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const legacyToken = await signRawPayload(
      { id: 123456, login: 'octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/123456', exp: futureExp },
      TEST_ENV.SESSION_SECRET!
    );
    const legacyUser = await verifySessionToken(legacyToken, TEST_ENV.SESSION_SECRET!);
    expect(legacyUser).toEqual({
      provider: 'github',
      id: '123456',
      login: 'octocat',
      displayName: '@octocat',
      avatarUrl: 'https://avatars.githubusercontent.com/u/123456',
      exp: futureExp,
    });
    expect(getSessionIdentityKey(legacyUser!)).toBe('gh:123456');
    expect(getSessionCoopPlayerId(legacyUser!)).toBe('gh_123456');

    const googleSub = '1122334455667788990011';
    const googleSession: SessionUser = {
      provider: 'google',
      id: googleSub,
      login: 'Alice Doe',
      displayName: 'Alice Doe',
      avatarUrl: 'https://lh3.googleusercontent.com/a/avatar',
      exp: futureExp,
    };
    const googleToken = await signSessionToken(googleSession, TEST_ENV.SESSION_SECRET!);
    const verifiedGoogle = await verifySessionToken(googleToken, TEST_ENV.SESSION_SECRET!);
    expect(verifiedGoogle).toEqual(googleSession);
    expect(getSessionIdentityKey(verifiedGoogle!)).toBe(`gg:${googleSub}`);
    expect(getSessionCoopPlayerId(verifiedGoogle!)).toBe(`gg_${googleSub}`);
  });

  it('returns enabled flags for GitHub and Google on /api/auth/me', async () => {
    const req = new Request('https://eval.superagentparty.com/api/auth/me');
    const url = new URL(req.url);

    const resBoth = await handleAuthRequest(req, TEST_ENV, url, {}, null, true);
    expect(await resBoth!.json()).toEqual({
      authenticated: false,
      githubOAuthEnabled: true,
      googleOAuthEnabled: true,
      user: null,
    });

    const resNone = await handleAuthRequest(req, {}, url, {}, null, true);
    expect(await resNone!.json()).toEqual({
      authenticated: false,
      githubOAuthEnabled: false,
      googleOAuthEnabled: false,
      user: null,
    });
  });

  it('redirects /api/auth/google to google_unconfigured when secrets missing', async () => {
    const req = new Request('https://eval.superagentparty.com/api/auth/google');
    const url = new URL(req.url);
    const res = await handleAuthRequest(req, {}, url, {}, null, true);
    expect(res!.status).toBe(302);
    expect(res!.headers.get('Location')).toBe(
      'https://eval.superagentparty.com/?auth=google_unconfigured'
    );
  });

  it('starts Google OAuth flow with openid profile scope and state cookie', async () => {
    const req = new Request('https://eval.superagentparty.com/api/auth/google');
    const url = new URL(req.url);
    const res = await handleAuthRequest(req, TEST_ENV, url, {}, null, true);
    expect(res!.status).toBe(302);

    const loc = new URL(res!.headers.get('Location')!);
    expect(loc.origin + loc.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(loc.searchParams.get('client_id')).toBe(TEST_ENV.GOOGLE_CLIENT_ID);
    expect(loc.searchParams.get('redirect_uri')).toBe(
      'https://eval.superagentparty.com/api/auth/google/callback'
    );
    expect(loc.searchParams.get('response_type')).toBe('code');
    expect(loc.searchParams.get('scope')).toBe('openid profile');
    expect(loc.searchParams.get('prompt')).toBe('select_account');

    const stateParam = loc.searchParams.get('state');
    const stateCookie = extractCookieValue(getSetCookies(res!), OAUTH_STATE_COOKIE);
    expect(stateParam).toBeTruthy();
    expect(stateCookie).toBe(stateParam);
  });

  it('rejects Google callback on state mismatch and clears state cookie', async () => {
    const req = new Request(
      'https://eval.superagentparty.com/api/auth/google/callback?code=abc&state=wrong'
    );
    const url = new URL(req.url);
    const res = await handleAuthRequest(
      req,
      TEST_ENV,
      url,
      { [OAUTH_STATE_COOKIE]: 'expected' },
      null,
      true
    );
    expect(res!.status).toBe(302);
    expect(res!.headers.get('Location')).toBe(
      'https://eval.superagentparty.com/?auth=google_error'
    );
    const cleared = getSetCookies(res!).find((c) => c.startsWith(`${OAUTH_STATE_COOKIE}=`));
    expect(cleared).toContain('Max-Age=0');
  });

  it('completes Google callback token + userinfo exchange and issues verified session cookie', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const target = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (target === 'https://oauth2.googleapis.com/token') {
        expect(init?.method).toBe('POST');
        const body = String(init?.body ?? '');
        expect(body).toContain('grant_type=authorization_code');
        expect(body).toContain('code=valid_code');
        expect(body).toContain(`client_id=${encodeURIComponent(TEST_ENV.GOOGLE_CLIENT_ID!)}`);
        return new Response(JSON.stringify({ access_token: 'google_access_tok' }), { status: 200 });
      }
      if (target === 'https://openidconnect.googleapis.com/v1/userinfo') {
        const headers = new Headers(init?.headers);
        expect(headers.get('Authorization')).toBe('Bearer google_access_tok');
        return new Response(
          JSON.stringify({
            sub: '109876543210987654321',
            name: 'Google Tester',
            picture: 'https://lh3.googleusercontent.com/a/test-pic',
          }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected fetch URL: ${target}`);
    });

    const req = new Request(
      'https://eval.superagentparty.com/api/auth/google/callback?code=valid_code&state=s123'
    );
    const url = new URL(req.url);
    const cookies = parseCookies(`${OAUTH_STATE_COOKIE}=s123`);
    const res = await handleAuthRequest(req, TEST_ENV, url, cookies, null, true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res!.status).toBe(302);
    expect(res!.headers.get('Location')).toBe('https://eval.superagentparty.com/?auth=google_ok');

    const sessionToken = extractCookieValue(getSetCookies(res!), SESSION_COOKIE);
    expect(sessionToken).toBeTruthy();
    const verified = await verifySessionToken(sessionToken, TEST_ENV.SESSION_SECRET!);
    expect(verified).toMatchObject({
      provider: 'google',
      id: '109876543210987654321',
      login: 'Google Tester',
      displayName: 'Google Tester',
      avatarUrl: 'https://lh3.googleusercontent.com/a/test-pic',
    });
  });
});

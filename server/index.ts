import { createServer, IncomingMessage, ServerResponse } from 'http';
import { URL } from 'url';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import fetch from 'node-fetch';
import pg from 'pg';

// --- Configuration ---
const PORT = parseInt(process.env.PORT || '3111', 10);
const CLIENT_ID = process.env.POSTIZ_OAUTH_CLIENT_ID!;
const CLIENT_SECRET = process.env.POSTIZ_OAUTH_CLIENT_SECRET!;
const FRONTEND_URL = process.env.POSTIZ_FRONTEND_URL || 'https://platform.postiz.com';
const API_URL = process.env.POSTIZ_API_URL || 'https://api.postiz.com';
const SERVER_URL = process.env.SERVER_URL || `http://localhost:${PORT}`;
const DATABASE_URL = process.env.DATABASE_URL!;
const TRUST_PROXY = ['1', 'true'].includes((process.env.TRUST_PROXY || '').toLowerCase());
const SERVER_ORIGIN = new URL(SERVER_URL).origin;
const SECURE_COOKIE = new URL(SERVER_URL).protocol === 'https:';
const STATE_COOKIE = SECURE_COOKIE ? '__Host-postiz_cli_state' : 'postiz_cli_state';

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('POSTIZ_OAUTH_CLIENT_ID and POSTIZ_OAUTH_CLIENT_SECRET are required');
  process.exit(1);
}

if (!DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

// --- Postgres ---
const pool = new pg.Pool({ connectionString: DATABASE_URL });

const EXPIRY_MINUTES = 15;
const POLL_INTERVAL_S = 5;
const MAX_BODY_BYTES = 4096;
const CLEANUP_INTERVAL_MS = 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMITS = { code: 20, verify: 20, token: 120 } as const;
const MAX_PENDING_PER_IP = 10;

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_requests (
      device_code TEXT PRIMARY KEY,
      user_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      access_token TEXT,
      api_url TEXT,
      organization_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`ALTER TABLE device_requests ADD COLUMN IF NOT EXISTS oauth_state_hash TEXT`);
  await pool.query(`ALTER TABLE device_requests ADD COLUMN IF NOT EXISTS requester_ip_hash TEXT`);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_device_requests_oauth_state_hash
    ON device_requests (oauth_state_hash) WHERE oauth_state_hash IS NOT NULL
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_device_requests_requester_ip_hash
    ON device_requests (requester_ip_hash) WHERE status = 'pending'
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_device_requests_user_code
    ON device_requests (user_code) WHERE status = 'pending'
  `);
  // Clean up any stale rows on startup
  await pool.query(
    `DELETE FROM device_requests WHERE created_at < NOW() - INTERVAL '${EXPIRY_MINUTES} minutes'`
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateUserCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = randomBytes(8);
  for (let i = 0; i < 8; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code.slice(0, 4) + '-' + code.slice(4);
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function clientIp(req: IncomingMessage): string {
  if (TRUST_PROXY) {
    const forwarded = req.headers['x-forwarded-for'];
    const value = Array.isArray(forwarded) ? forwarded.join(',') : forwarded;
    const last = value?.split(',').map((part) => part.trim()).filter(Boolean).pop();
    if (last) return last;
  }
  return req.socket.remoteAddress || 'unknown';
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(route: keyof typeof RATE_LIMITS, ip: string): boolean {
  const key = `${route}:${ip}`;
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMITS[route];
}

function pruneRateBuckets() {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (bucket.resetAt <= now) rateBuckets.delete(key);
  }
}

function readCookie(req: IncomingMessage, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return undefined;
}

function stateCookie(value: string, maxAgeSeconds: number): string {
  return `${STATE_COOKIE}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=Lax${SECURE_COOKIE ? '; Secure' : ''}`;
}

function isSameOriginRequest(req: IncomingMessage): boolean {
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite !== undefined && fetchSite !== 'same-origin') return false;
  const origin = req.headers.origin;
  if (origin !== undefined) return origin === SERVER_ORIGIN;
  const referer = req.headers.referer;
  if (!referer) return false;
  try {
    return new URL(referer).origin === SERVER_ORIGIN;
  } catch {
    return false;
  }
}

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function html(res: ServerResponse, status: number, body: string, headers: Record<string, string> = {}) {
  res.writeHead(status, { 'Content-Type': 'text/html', ...headers });
  res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Postiz CLI Auth</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0a0a0a;color:#fff}.card{background:#141414;border:1px solid #262626;border-radius:12px;padding:48px;max-width:480px;text-align:center}h2{margin-bottom:16px;font-size:24px}p{color:#a0a0a0;margin-bottom:24px;line-height:1.5}.code{font-family:monospace;font-size:36px;font-weight:bold;letter-spacing:4px;background:#1a1a2e;border:1px solid #333;border-radius:8px;padding:16px 32px;display:inline-block;margin:16px 0;color:#7c3aed}.btn{display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 32px;border-radius:8px;font-size:16px;font-weight:500;border:none;cursor:pointer}.btn:hover{background:#6d28d9}.success{color:#22c55e}.error{color:#ef4444}</style></head><body><div class="card">${body}</div></body></html>`);
}

async function parseBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Body too large'));
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

// --- Route handlers ---

// POST /device/code: CLI calls this to start the flow
async function handleDeviceCode(req: IncomingMessage, res: ServerResponse) {
  const ip = clientIp(req);
  if (rateLimited('code', ip)) {
    json(res, 429, { error: 'slow_down' });
    return;
  }

  const ipHash = sha256(ip);
  const pending = await pool.query(
    `SELECT COUNT(*)::int AS count FROM device_requests
     WHERE requester_ip_hash = $1 AND status = 'pending'
     AND created_at > NOW() - INTERVAL '${EXPIRY_MINUTES} minutes'`,
    [ipHash]
  );
  if (pending.rows[0].count >= MAX_PENDING_PER_IP) {
    json(res, 429, { error: 'slow_down' });
    return;
  }

  const deviceCode = randomBytes(32).toString('hex');
  const userCode = generateUserCode();

  await pool.query(
    'INSERT INTO device_requests (device_code, user_code, requester_ip_hash) VALUES ($1, $2, $3)',
    [deviceCode, userCode, ipHash]
  );

  json(res, 200, {
    device_code: deviceCode,
    user_code: userCode,
    verification_uri: `${SERVER_URL}/device/verify`,
    expires_in: EXPIRY_MINUTES * 60,
    interval: POLL_INTERVAL_S,
  });
}

// GET /device/verify: User opens this in browser, sees the code entry page
function handleVerifyPage(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', SERVER_URL);
  const prefilled = escapeHtml(url.searchParams.get('code') || '');

  html(res, 200, `
    <h2>Postiz CLI Authorization</h2>
    <p>Enter the code shown in your own terminal. Never use a code someone sent you.</p>
    <form method="POST" action="/device/verify">
      <input type="text" name="user_code" value="${prefilled}" placeholder="XXXX-XXXX"
        style="font-family:monospace;font-size:24px;text-align:center;padding:12px 24px;border-radius:8px;border:1px solid #333;background:#1a1a2e;color:#fff;letter-spacing:4px;width:260px;margin-bottom:24px;text-transform:uppercase"
        maxlength="9" autofocus required>
      <br>
      <button type="submit" class="btn">Authorize</button>
    </form>
  `);
}

// POST /device/verify: User submits code, we redirect to OAuth
async function handleVerifySubmit(req: IncomingMessage, res: ServerResponse) {
  if (!isSameOriginRequest(req)) {
    html(res, 403, '<h2 class="error">Request refused</h2><p>Open the verification page from your terminal and try again.</p>');
    return;
  }

  if (rateLimited('verify', clientIp(req))) {
    html(res, 429, '<h2 class="error">Too many attempts</h2><p>Wait a minute and try again.</p>');
    return;
  }

  const body = await parseBody(req);
  const params = new URLSearchParams(body);
  const userCode = params.get('user_code')?.toUpperCase().trim();

  if (!userCode) {
    html(res, 400, '<h2 class="error">Missing code</h2><p>Please go back and enter the code.</p>');
    return;
  }

  const oauthState = randomBytes(32).toString('base64url');

  const result = await pool.query(
    `UPDATE device_requests SET oauth_state_hash = $1
     WHERE device_code = (
       SELECT device_code FROM device_requests
       WHERE user_code = $2 AND status = 'pending'
       AND created_at > NOW() - INTERVAL '${EXPIRY_MINUTES} minutes'
       LIMIT 1
     )
     RETURNING device_code`,
    [sha256(oauthState), userCode]
  );

  if (result.rows.length === 0) {
    html(res, 400, '<h2 class="error">Invalid or expired code</h2><p>The code was not found or has expired. Please try again from the CLI.</p>');
    return;
  }

  const authorizeUrl = `${FRONTEND_URL}/oauth/authorize?client_id=${encodeURIComponent(CLIENT_ID)}&response_type=code&state=${encodeURIComponent(oauthState)}`;

  res.writeHead(302, {
    Location: authorizeUrl,
    'Set-Cookie': stateCookie(oauthState, EXPIRY_MINUTES * 60),
  });
  res.end();
}

// GET /device/callback: Postiz redirects here after OAuth authorization
async function handleOAuthCallback(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', SERVER_URL);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  const cookieState = readCookie(req, STATE_COOKIE);
  const clearCookie = { 'Set-Cookie': stateCookie('', 0) };

  if (error) {
    if (state) {
      await pool.query(
        'UPDATE device_requests SET oauth_state_hash = NULL WHERE oauth_state_hash = $1',
        [sha256(state)]
      );
    }
    html(res, 400, `<h2 class="error">Authorization denied</h2><p>${escapeHtml(error)}</p><p>You can close this window.</p>`, clearCookie);
    return;
  }

  if (!code || !state) {
    html(res, 400, '<h2 class="error">Missing parameters</h2><p>Invalid callback.</p>', clearCookie);
    return;
  }

  const stateHash = sha256(state);
  const invalidSession = '<h2 class="error">Invalid or expired session</h2><p>Please try again from the CLI.</p>';

  if (!cookieState || !safeEqual(sha256(cookieState), stateHash)) {
    html(res, 400, invalidSession, clearCookie);
    return;
  }

  const result = await pool.query(
    `UPDATE device_requests SET oauth_state_hash = NULL
     WHERE oauth_state_hash = $1 AND status = 'pending'
     AND created_at > NOW() - INTERVAL '${EXPIRY_MINUTES} minutes'
     RETURNING device_code`,
    [stateHash]
  );

  if (result.rows.length === 0) {
    html(res, 400, invalidSession, clearCookie);
    return;
  }

  const deviceCode: string = result.rows[0].device_code;

  // Exchange authorization code for access token
  try {
    const tokenResponse = await fetch(`${API_URL}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      html(res, 500, `<h2 class="error">Token exchange failed</h2><p>${escapeHtml(errText)}</p>`, clearCookie);
      return;
    }

    const tokenData = (await tokenResponse.json()) as any;

    await pool.query(
      `UPDATE device_requests
       SET status = 'completed', access_token = $1, api_url = $2, organization_id = $3
       WHERE device_code = $4 AND status = 'pending'`,
      [tokenData.access_token, API_URL, tokenData.id || null, deviceCode]
    );

    html(res, 200, '<h2 class="success">Authorization successful!</h2><p>You can close this window and return to your terminal.</p>', clearCookie);
  } catch (err: any) {
    html(res, 500, `<h2 class="error">Error</h2><p>${escapeHtml(err.message)}</p>`, clearCookie);
  }
}

// POST /device/token: CLI polls this to check if user completed auth
async function handleDeviceToken(req: IncomingMessage, res: ServerResponse) {
  if (rateLimited('token', clientIp(req))) {
    json(res, 429, { error: 'slow_down' });
    return;
  }

  const body = await parseBody(req);
  let deviceCode: string | undefined;

  try {
    const parsed = JSON.parse(body);
    deviceCode = parsed.device_code;
  } catch {
    json(res, 400, { error: 'invalid_request' });
    return;
  }

  if (!deviceCode) {
    json(res, 400, { error: 'invalid_request' });
    return;
  }

  const claimed = await pool.query(
    `DELETE FROM device_requests
     WHERE device_code = $1 AND status = 'completed'
     AND created_at > NOW() - INTERVAL '${EXPIRY_MINUTES} minutes'
     RETURNING access_token, api_url, organization_id`,
    [deviceCode]
  );

  if (claimed.rows.length > 0) {
    const row = claimed.rows[0];
    json(res, 200, {
      access_token: row.access_token,
      api_url: row.api_url,
      organization_id: row.organization_id,
    });
    return;
  }

  const result = await pool.query(
    `SELECT status, created_at > NOW() - INTERVAL '${EXPIRY_MINUTES} minutes' AS fresh
     FROM device_requests WHERE device_code = $1`,
    [deviceCode]
  );

  if (result.rows.length === 0) {
    json(res, 400, { error: 'invalid_device_code' });
    return;
  }

  const row = result.rows[0];

  if (!row.fresh) {
    await pool.query('DELETE FROM device_requests WHERE device_code = $1', [deviceCode]);
    json(res, 400, { error: 'expired_token' });
    return;
  }

  if (row.status === 'pending') {
    json(res, 400, { error: 'authorization_pending' });
    return;
  }

  json(res, 400, { error: 'invalid_device_code' });
}

// --- Server ---
const server = createServer(async (req, res) => {
  let url: URL;
  try {
    url = new URL(req.url || '/', SERVER_URL);
  } catch {
    json(res, 400, { error: 'invalid_url' });
    return;
  }
  const method = req.method?.toUpperCase();

  try {
    if (method === 'POST' && url.pathname === '/device/code') {
      await handleDeviceCode(req, res);
    } else if (method === 'GET' && url.pathname === '/device/verify') {
      handleVerifyPage(req, res);
    } else if (method === 'POST' && url.pathname === '/device/verify') {
      await handleVerifySubmit(req, res);
    } else if (method === 'GET' && url.pathname === '/device/callback') {
      await handleOAuthCallback(req, res);
    } else if (method === 'POST' && url.pathname === '/device/token') {
      await handleDeviceToken(req, res);
    } else if (url.pathname === '/health') {
      json(res, 200, { status: 'ok' });
    } else {
      json(res, 404, { error: 'not_found' });
    }
  } catch (err: any) {
    console.error('Unhandled error:', err);
    json(res, 500, { error: 'internal_error' });
  }
});

async function start() {
  await initDb();

  setInterval(async () => {
    pruneRateBuckets();
    try {
      await pool.query(
        `DELETE FROM device_requests WHERE created_at < NOW() - INTERVAL '${EXPIRY_MINUTES} minutes'`
      );
    } catch (err) {
      console.error('Cleanup error:', err);
    }
  }, CLEANUP_INTERVAL_MS);

  server.listen(PORT, () => {
    console.log(`Postiz CLI auth server running on ${SERVER_URL}`);
    console.log(`OAuth callback URL (configure in Postiz): ${SERVER_URL}/device/callback`);
  });
}

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});

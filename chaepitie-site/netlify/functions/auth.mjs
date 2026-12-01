// Вход через Дискорд. Работает на функциях Netlify, отдельная база не нужна:
// после входа сайт получает подписанную cookie с именем и аватаркой человека.
//
// Адреса:
//   /api/auth/login     отправляет человека на страницу входа Дискорда
//   /api/auth/callback  сюда Дискорд возвращает человека после входа
//   /api/auth/me        кто сейчас вошёл: { loggedIn, user }
//   /api/auth/logout    выход
//
// Настройки (Netlify: Project configuration, Environment variables):
//   DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET  обязательны (берутся в Developer Portal)
//   DISCORD_GUILD_ID                          ID сервера (если не задан, берётся сервер «Новое Чаепитие»)
//   ALLOW_NON_MEMBERS=1                       пускать не только участников сервера

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const DEFAULT_GUILD_ID = '1342859831840735302';
const SESSION_COOKIE = 'chaepitie_session';
const STATE_COOKIE = 'chaepitie_oauth';
const SESSION_DAYS = 30;

const env = () => ({
  clientId: process.env.DISCORD_CLIENT_ID,
  clientSecret: process.env.DISCORD_CLIENT_SECRET,
  guildId: process.env.DISCORD_GUILD_ID || DEFAULT_GUILD_ID,
  requireMember: process.env.ALLOW_NON_MEMBERS !== '1',
});

// ---------- подпись cookie ----------

const b64 = (data) => Buffer.from(data).toString('base64url');
const fromB64 = (text) => Buffer.from(text, 'base64url').toString('utf8');

// Ключ подписи получается из секрета приложения: отдельную настройку заводить не нужно
const signingKey = (secret) => createHmac('sha256', 'chaepitie-session-v1').update(secret).digest();

function sign(payload, secret) {
  const body = b64(JSON.stringify(payload));
  const sig = createHmac('sha256', signingKey(secret)).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token, secret) {
  if (!token || !secret) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', signingKey(secret)).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromB64(body));
    return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
  } catch {
    return null;
  }
}

function readCookie(req, name) {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

function cookie(name, value, { maxAge, path = '/' }) {
  return `${name}=${value}; Path=${path}; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

// ---------- ответы ----------

function redirect(location, cookies = []) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

function json(data, status = 200, cookies = []) {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(JSON.stringify(data), { status, headers });
}

// Возвращаться можно только на страницы этого же сайта
const safePath = (value) => (typeof value === 'string' && /^\/(?!\/)[^\\]*$/.test(value) ? value : '/');

function avatarUrl(user, member, guildId) {
  const ext = (hash) => (hash.startsWith('a_') ? 'gif' : 'png');
  if (member?.avatar) return `https://cdn.discordapp.com/guilds/${guildId}/users/${user.id}/avatars/${member.avatar}.${ext(member.avatar)}?size=128`;
  if (user.avatar) return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext(user.avatar)}?size=128`;
  return `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(user.id) >> 22n) % 6n)}.png`;
}

// ---------- маршруты ----------

function login(req, cfg) {
  const { origin, searchParams } = new URL(req.url);
  const state = randomBytes(16).toString('base64url');
  const back = b64(safePath(searchParams.get('return')));
  const url = new URL('https://discord.com/oauth2/authorize');
  url.search = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: 'code',
    redirect_uri: `${origin}/api/auth/callback`,
    scope: 'identify guilds.members.read',
    state,
    prompt: 'none',
  }).toString();
  return redirect(url.toString(), [cookie(STATE_COOKIE, `${state}.${back}`, { maxAge: 600, path: '/api/auth' })]);
}

async function callback(req, cfg) {
  const { origin, searchParams } = new URL(req.url);
  const clearState = cookie(STATE_COOKIE, '', { maxAge: 0, path: '/api/auth' });

  if (searchParams.get('error')) return redirect('/?login=denied', [clearState]);

  const [state, back] = (readCookie(req, STATE_COOKIE) || '').split('.');
  const code = searchParams.get('code');
  const got = Buffer.from(searchParams.get('state') || '');
  const want = Buffer.from(state || '');
  if (!code || !state || got.length !== want.length || !timingSafeEqual(got, want)) {
    return redirect('/?login=error', [clearState]);
  }

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${origin}/api/auth/callback`,
      }),
    });
    if (!tokenRes.ok) throw new Error('token ' + tokenRes.status);
    const { access_token: token } = await tokenRes.json();
    const auth = { Authorization: `Bearer ${token}` };

    const userRes = await fetch('https://discord.com/api/users/@me', { headers: auth });
    if (!userRes.ok) throw new Error('user ' + userRes.status);
    const user = await userRes.json();

    // Состоит ли человек на сервере, и как его там зовут
    const memberRes = await fetch(`https://discord.com/api/users/@me/guilds/${cfg.guildId}/member`, { headers: auth });
    let member = null;
    if (memberRes.ok) member = await memberRes.json();
    else if (memberRes.status !== 404) throw new Error('member ' + memberRes.status);

    if (!member && cfg.requireMember) return redirect('/?login=not_member', [clearState]);

    const session = sign(
      {
        id: user.id,
        username: user.username,
        name: member?.nick || user.global_name || user.username,
        avatar: avatarUrl(user, member, cfg.guildId),
        member: Boolean(member),
        exp: Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400,
      },
      cfg.clientSecret,
    );
    return redirect(safePath(back ? fromB64(back) : '/'), [
      cookie(SESSION_COOKIE, session, { maxAge: SESSION_DAYS * 86400 }),
      clearState,
    ]);
  } catch {
    return redirect('/?login=error', [clearState]);
  }
}

function me(req, cfg) {
  const s = verify(readCookie(req, SESSION_COOKIE), cfg.clientSecret);
  if (!s) return json({ loggedIn: false });
  return json({ loggedIn: true, user: { id: s.id, username: s.username, name: s.name, avatar: s.avatar, member: s.member } });
}

function logout(req) {
  const gone = cookie(SESSION_COOKIE, '', { maxAge: 0 });
  return req.method === 'GET' ? redirect('/', [gone]) : json({ ok: true }, 200, [gone]);
}

export default async (req) => {
  const cfg = env();
  const route = new URL(req.url).pathname.replace(/^\/api\/auth\//, '');

  if (route === 'logout') return logout(req);
  if (!cfg.clientId || !cfg.clientSecret) {
    return route === 'me' ? json({ loggedIn: false, error: 'auth_not_configured' }) : json({ error: 'auth_not_configured' }, 500);
  }
  if (route === 'login') return login(req, cfg);
  if (route === 'callback') return callback(req, cfg);
  if (route === 'me') return me(req, cfg);
  return new Response('Not found', { status: 404 });
};

export const config = { path: ['/api/auth/login', '/api/auth/callback', '/api/auth/me', '/api/auth/logout'] };

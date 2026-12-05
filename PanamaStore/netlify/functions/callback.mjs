// /api/callback → Discord vuelve aquí; se cambia el código por el usuario y se crea la sesión.
import { getCookie, cookie, sign, baseUrl, isOwner } from '../lib/session.mjs';

const back = (req, result, extraCookies = []) => {
  const h = new Headers({ location: `${baseUrl(req)}/?login=${result}`, 'cache-control': 'no-store' });
  h.append('set-cookie', cookie('ps_state', '', 0));
  for (const c of extraCookies) h.append('set-cookie', c);
  return new Response(null, { status: 302, headers: h });
};

export default async (req) => {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const saved = getCookie(req, 'ps_state');
  if (!code || !state || !saved || state !== saved) return back(req, 'error');

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID || '',
        client_secret: process.env.DISCORD_CLIENT_SECRET || '',
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${baseUrl(req)}/api/callback`,
      }),
    });
    if (!tokenRes.ok) return back(req, 'error');
    const { access_token } = await tokenRes.json();

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { authorization: `Bearer ${access_token}` },
    });
    if (!userRes.ok) return back(req, 'error');
    const u = await userRes.json();

    const session = {
      id: String(u.id),
      name: String(u.global_name || u.username || 'Usuario').slice(0, 40),
      avatar: u.avatar ? String(u.avatar) : '',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 días
    };
    return back(req, isOwner(session) ? 'ok' : 'user', [cookie('ps_session', sign(session), 7 * 24 * 60 * 60)]);
  } catch {
    return back(req, 'error');
  }
};

export const config = { path: '/api/callback' };

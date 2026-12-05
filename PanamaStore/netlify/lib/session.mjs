// Utilidades compartidas: sesión firmada en una cookie, cookies y respuestas JSON.
import crypto from 'node:crypto';

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('Falta SESSION_SECRET (mínimo 32 caracteres) en las variables de Netlify');
  return s;
};

const hmac = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export const sign = (obj) => {
  const payload = Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${payload}.${hmac(payload)}`;
};

export const verify = (token) => {
  if (!token || typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(hmac(payload));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const obj = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return obj.exp > Date.now() ? obj : null;
  } catch {
    return null;
  }
};

export const getCookie = (req, name) => {
  const raw = req.headers.get('cookie') || '';
  const part = raw.split(/;\s*/).find((c) => c.startsWith(name + '='));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null;
};

export const cookie = (name, value, maxAgeSeconds) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;

export const getUser = (req) => verify(getCookie(req, 'ps_session'));

// OWNER_DISCORD_IDS: uno o varios IDs de Discord separados por coma.
export const isOwner = (user) =>
  !!user &&
  (process.env.OWNER_DISCORD_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(user.id);

// URL pública del sitio. Debe coincidir con el Redirect configurado en Discord.
export const baseUrl = (req) => (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

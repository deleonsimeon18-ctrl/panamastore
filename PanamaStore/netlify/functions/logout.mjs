// /api/logout → borra la sesión y vuelve a la tienda.
import { cookie, baseUrl } from '../lib/session.mjs';

export default async (req) =>
  new Response(null, {
    status: 302,
    headers: { location: `${baseUrl(req)}/`, 'set-cookie': cookie('ps_session', '', 0), 'cache-control': 'no-store' },
  });

export const config = { path: '/api/logout' };

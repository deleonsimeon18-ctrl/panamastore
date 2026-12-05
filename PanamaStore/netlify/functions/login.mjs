// /api/login → manda al usuario a la pantalla de autorización de Discord.
import crypto from 'node:crypto';
import { cookie, baseUrl } from '../lib/session.mjs';

export default async (req) => {
  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID || '',
    redirect_uri: `${baseUrl(req)}/api/callback`,
    response_type: 'code',
    scope: 'identify',
    state,
    prompt: 'none',
  });
  return new Response(null, {
    status: 302,
    headers: {
      location: `https://discord.com/oauth2/authorize?${params}`,
      'set-cookie': cookie('ps_state', state, 600),
      'cache-control': 'no-store',
    },
  });
};

export const config = { path: '/api/login' };

// /api/me → quién ha iniciado sesión y si es el dueño.
import { getUser, isOwner, json } from '../lib/session.mjs';

export default async (req) => {
  const u = getUser(req);
  if (!u) return json({ user: null, owner: false });
  return json({ user: { id: u.id, name: u.name, avatar: u.avatar }, owner: isOwner(u) });
};

export const config = { path: '/api/me' };

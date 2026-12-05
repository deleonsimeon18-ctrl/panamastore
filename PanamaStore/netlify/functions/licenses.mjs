// /api/licenses → solo el dueño: gestionar claves de licencia.
//   GET                       → lista todas las licencias.
//   POST { action:'create', ... } → crea una clave nueva.
//   POST { action:'revoke', key } → anula una clave.
//   POST { action:'reset',  key } → suelta el serial para que el cliente pueda reinstalar en otro servidor.
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getUser, isOwner, json } from '../lib/session.mjs';

const store = () => getStore({ name: 'panamastore', consistency: 'strong' });
const readLics = async () => (await store().get('licenses', { type: 'json' })) || [];
const str = (v, max) => String(v ?? '').trim().slice(0, max);

// Clave con formato PSTORE-XXXX-XXXX-XXXX (sin letras confusas).
const genKey = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = () => Array.from({ length: 4 }, () => abc[crypto.randomInt(abc.length)]).join('');
  return `PSTORE-${block()}-${block()}-${block()}`;
};

export default async (req) => {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return json({ error: 'Origen no permitido' }, 403);
  if (!isOwner(getUser(req))) return json({ error: 'Solo el dueño puede hacer esto' }, 403);

  const list = await readLics();
  if (req.method === 'GET') return json({ licenses: list });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Datos inválidos' }, 400);
  }

  if (body.action === 'create') {
    const name = str(body.productName, 60);
    if (!name) return json({ error: 'Elige para qué script es la licencia' }, 400);
    let key = genKey();
    while (list.some((l) => l.key === key)) key = genKey();
    const lic = {
      key,
      productId: str(body.productId, 40),
      productName: name,
      discord: str(body.discord, 60), // a quién se la vendiste (nota libre)
      serial: '', // se fija solo cuando el servidor del cliente la usa por primera vez
      status: 'activa',
      created: Date.now(),
      lastCheck: 0,
      lastIp: '',
    };
    list.unshift(lic);
    await store().setJSON('licenses', list);
    return json({ licenses: list, created: key });
  }

  const lic = list.find((l) => l.key === body.key);
  if (!lic) return json({ error: 'Esa licencia no existe' }, 404);

  if (body.action === 'revoke') lic.status = 'anulada';
  else if (body.action === 'reset') {
    lic.serial = '';
    if (lic.status === 'anulada') lic.status = 'activa';
  } else return json({ error: 'Acción desconocida' }, 400);

  await store().setJSON('licenses', list);
  return json({ licenses: list });
};

export const config = { path: '/api/licenses' };

// /api/products
//   GET  → lista pública de recursos de la tienda.
//   POST → solo el dueño: { action: 'save', product } o { action: 'delete', id }.
// Los datos se guardan en Netlify Blobs (incluido en Netlify, sin base de datos aparte).
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getUser, isOwner, json } from '../lib/session.mjs';

const store = () => getStore({ name: 'panamastore', consistency: 'strong' });
const readList = async () => (await store().get('products', { type: 'json' })) || [];

const CATS = ['Scripts', 'Packs de armas'];
const ICONS = ['box', 'gun', 'hud', 'key', 'badge', 'car', 'trophy', 'chat', 'shield', 'map', 'crown'];
const DATA_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMG = 600_000; // ~450 KB de imagen
const MAX_ITEMS = 300;

const str = (v, max) => String(v ?? '').trim().slice(0, max);

async function clean(p, old) {
  const n = str(p.n, 60);
  if (!n) throw new Error('Falta el nombre');
  const id = old?.id || crypto.randomUUID().split('-')[0];
  const price = Math.round(Math.max(0, Math.min(9999, Number(p.p) || 0)) * 100) / 100;

  let img = old?.img || '';
  if (typeof p.img === 'string' && p.img.startsWith('data:')) {
    if (!DATA_IMG.test(p.img) || p.img.length > MAX_IMG) throw new Error('Imagen no válida o muy pesada');
    await store().set(`img/${id}`, p.img);
    img = `/api/img/${id}?v=${Date.now()}`;
  } else if (!p.img) {
    if (old?.img) await store().delete(`img/${id}`);
    img = '';
  }

  return {
    id,
    n,
    c: CATS.includes(p.c) ? p.c : 'Scripts',
    d: str(p.d, 300),
    f: (Array.isArray(p.f) ? p.f : []).map((x) => str(x, 24)).filter(Boolean).slice(0, 6),
    p: price,
    ic: ICONS.includes(p.ic) ? p.ic : 'box',
    mv: str(p.mv, 20) || 'MTA:SA 1.6',
    nw: p.nw ? 1 : 0,
    img,
    t: old?.t || Date.now(),
    s: old?.s || 0,
  };
}

export default async (req) => {
  if (req.method === 'GET') return json({ products: await readList() });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return json({ error: 'Origen no permitido' }, 403);
  if (!isOwner(getUser(req))) return json({ error: 'Solo el dueño puede hacer esto' }, 403);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Datos inválidos' }, 400);
  }

  const list = await readList();
  try {
    if (body.action === 'save') {
      const old = list.find((x) => x.id === body.product?.id);
      const item = await clean(body.product || {}, old);
      if (old) list[list.indexOf(old)] = item;
      else {
        if (list.length >= MAX_ITEMS) return json({ error: `Máximo ${MAX_ITEMS} recursos` }, 400);
        list.push(item);
      }
    } else if (body.action === 'delete') {
      const i = list.findIndex((x) => x.id === body.id);
      if (i < 0) return json({ error: 'Ese recurso ya no existe' }, 404);
      if (list[i].img) await store().delete(`img/${list[i].id}`);
      list.splice(i, 1);
    } else {
      return json({ error: 'Acción desconocida' }, 400);
    }
  } catch (e) {
    return json({ error: e.message || 'Error al guardar' }, 400);
  }

  await store().setJSON('products', list);
  return json({ products: list });
};

export const config = { path: '/api/products' };

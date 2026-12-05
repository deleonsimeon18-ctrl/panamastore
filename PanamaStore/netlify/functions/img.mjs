// /api/img/:id → sirve la imagen de un recurso guardada en Netlify Blobs.
import { getStore } from '@netlify/blobs';

export default async (req, context) => {
  const id = context.params?.id || '';
  if (!/^[a-z0-9]{1,40}$/i.test(id)) return new Response('Petición inválida', { status: 400 });
  const data = await getStore({ name: 'panamastore', consistency: 'strong' }).get(`img/${id}`);
  const m = data && /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(data);
  if (!m) return new Response('Imagen no encontrada', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), {
    headers: {
      'content-type': m[1],
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
};

export const config = { path: '/api/img/:id' };

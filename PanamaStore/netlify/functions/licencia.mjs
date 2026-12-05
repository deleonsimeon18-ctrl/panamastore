// /api/licencia → verificación pública que llama el script de MTA al arrancar (con fetchRemote).
//   GET /api/licencia?key=PSTORE-...&serial=XXXX
// Respuesta: { ok:true } si la clave es válida para ese servidor, o { ok:false, error } si no.
//
// La clave queda ligada al primer serial que la use. Si luego llega otro serial distinto,
// se rechaza (alguien copió la clave a otro servidor). El dueño puede soltar el serial
// con "reset" desde el menú si el cliente cambia de servidor.
import { getStore } from '@netlify/blobs';

const store = () => getStore({ name: 'panamastore', consistency: 'strong' });
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*', // el servidor del cliente llama desde otra dirección
    },
  });

export default async (req) => {
  const url = new URL(req.url);
  const key = (url.searchParams.get('key') || '').trim().toUpperCase().slice(0, 40);
  const serial = (url.searchParams.get('serial') || '').trim().slice(0, 64);

  if (!/^PSTORE-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key))
    return json({ ok: false, error: 'Formato de clave inválido' });
  if (!serial) return json({ ok: false, error: 'Falta el serial del servidor' });

  const list = (await store().get('licenses', { type: 'json' })) || [];
  const lic = list.find((l) => l.key === key);
  if (!lic) return json({ ok: false, error: 'Licencia no encontrada' });
  if (lic.status === 'anulada') return json({ ok: false, error: 'Licencia anulada' });

  // Primera vez: se liga al serial de este servidor.
  if (!lic.serial) lic.serial = serial;
  else if (lic.serial !== serial) return json({ ok: false, error: 'Licencia en uso en otro servidor' });

  lic.lastCheck = Date.now();
  lic.lastIp = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 45);
  await store().setJSON('licenses', list);

  return json({ ok: true, producto: lic.productName });
};

export const config = { path: '/api/licencia' };

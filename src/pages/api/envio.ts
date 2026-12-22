// POST /api/envio {id, carrier, track} → transporte y tracking de un pedido (todas sus líneas).
import type { APIRoute } from 'astro';
import { rpc } from '../../lib/supabase';
import { cuerpo, json, responder, Rechazo, texto } from '../../lib/http';
import { aMovimiento } from '../../lib/mapa';

export const POST: APIRoute = ({ request, locals }) =>
  responder(async () => {
    const b = await cuerpo(request);
    const id = texto(b.id, 80, 'Movimiento');
    if (!id) throw new Rechazo(400, 'dato', 'Falta el movimiento');
    const filas = await rpc<any[] | null>('sbua_envio', {
      p_id: id,
      p_transporte: texto(b.carrier, 80, 'Transporte'),
      p_tracking: texto(b.track, 80, 'Tracking'),
      p_usuario: locals.acceso.nombre,
    });
    if (!filas) throw new Rechazo(404, 'no_existe', 'Ese movimiento ya no existe');
    return json({ moves: filas.map(aMovimiento) });
  });

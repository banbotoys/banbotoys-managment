// POST /api/anular {id} → marca una línea como anulada (no se borra).
import type { APIRoute } from 'astro';
import { rpc } from '../../lib/supabase';
import { cuerpo, json, responder, Rechazo, texto } from '../../lib/http';
import { aMovimiento } from '../../lib/mapa';

export const POST: APIRoute = ({ request, locals }) =>
  responder(async () => {
    const b = await cuerpo(request);
    const id = texto(b.id, 80, 'Movimiento');
    if (!id) throw new Rechazo(400, 'dato', 'Falta el movimiento');
    const fila = await rpc<any>('sbua_anular', { p_id: id, p_usuario: locals.acceso.nombre });
    if (!fila) throw new Rechazo(404, 'no_existe', 'Ese movimiento ya no existe');
    return json({ moves: [aMovimiento(fila)] });
  });

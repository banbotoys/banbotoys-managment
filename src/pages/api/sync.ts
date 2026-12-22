// GET /api/sync?desde=REV&epoca=N → lo que ha cambiado desde la última vez.
import type { APIRoute } from 'astro';
import { rpc } from '../../lib/supabase';
import { json, responder, Rechazo } from '../../lib/http';
import { aMovimiento, aProducto } from '../../lib/mapa';

export const GET: APIRoute = ({ url }) =>
  responder(async () => {
    const desde = Number(url.searchParams.get('desde') || 0);
    const epoca = Number(url.searchParams.get('epoca') || 0);
    if (!Number.isSafeInteger(desde) || desde < 0 || !Number.isSafeInteger(epoca) || epoca < 0) {
      throw new Rechazo(400, 'dato', 'Parámetros no válidos');
    }
    const r = await rpc<any>('sbua_sync', { p_desde: desde, p_epoca: epoca });
    return json({
      rev: r.rev,
      epoca: r.epoca,
      completo: !!r.completo,
      mas: !!r.mas,
      productos: (r.productos || []).map(aProducto),
      movimientos: (r.movimientos || []).map(aMovimiento),
    });
  });

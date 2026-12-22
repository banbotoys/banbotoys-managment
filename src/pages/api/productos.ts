// POST /api/productos → crea o actualiza un producto (el stock no cambia).
import type { APIRoute } from 'astro';
import { rpc } from '../../lib/supabase';
import { cuerpo, entero, json, responder, Rechazo, texto } from '../../lib/http';
import { aProducto } from '../../lib/mapa';
import { pid } from '../../scripts/reglas.js';

export const POST: APIRoute = ({ request }) =>
  responder(async () => {
    const b = await cuerpo(request);
    const sku = texto(b.sku, 60, 'SKU').toUpperCase();
    const nombre_es = texto(b.nameEs, 300, 'Descripción en español');
    const nombre_uk = texto(b.name, 300, 'Descripción en ucraniano');
    if (!sku || !(nombre_es || nombre_uk)) throw new Rechazo(400, 'dato', 'Indica el SKU y al menos una descripción');
    const fila = await rpc<any>('sbua_guardar_producto', {
      p: {
        id: pid(sku),
        sku,
        nombre_es,
        nombre_uk,
        categoria: texto(b.line, 80, 'Categoría'),
        uds_caja: entero(b.upb ?? 0, 0, 100_000, 'Unidades por caja'),
        minimo: entero(b.min ?? 0, 0, 1_000_000, 'Stock mínimo'),
      },
    });
    return json({ product: aProducto(fila) });
  });

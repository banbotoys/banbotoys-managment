// POST /api/movimientos → registra una entrada o una salida (una o varias líneas, una sola referencia).
import type { APIRoute } from 'astro';
import { rpc } from '../../lib/supabase';
import { cuerpo, entero, json, responder, Rechazo, texto } from '../../lib/http';
import { aMovimiento } from '../../lib/mapa';
import { N_MOTIVOS, SALE } from '../../scripts/reglas.js';

const ID = /^[A-Z0-9_.~:@+-]{1,60}$/;

export const POST: APIRoute = ({ request, locals }) =>
  responder(async () => {
    const b = await cuerpo(request);
    const tipo = b.type === 'in' || b.type === 'out' ? b.type : null;
    if (!tipo) throw new Rechazo(400, 'dato', 'Tipo no válido');
    if (typeof b.op !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(b.op)) throw new Rechazo(400, 'dato', 'Operación no válida');
    if (typeof b.stamp !== 'string' || !/^\d{6}$/.test(b.stamp)) throw new Rechazo(400, 'dato', 'Fecha no válida');
    if (!Array.isArray(b.lines) || b.lines.length < 1 || b.lines.length > 100) throw new Rechazo(400, 'dato', 'Añade al menos un producto');
    const lineas = b.lines.map((l: any, i: number) => {
      if (!l || typeof l.pid !== 'string' || !ID.test(l.pid)) throw new Rechazo(400, 'dato', `Línea ${i + 1}: producto no válido`);
      return { pid: l.pid, cantidad: entero(l.qty, 1, 1_000_000, `Línea ${i + 1}: unidades`) };
    });
    const motivo = entero(b.reason, 0, N_MOTIVOS[tipo] - 1, 'Motivo');
    const cliente = texto(b.party, 200, 'Cliente');
    if (tipo === 'out' && !cliente) throw new Rechazo(400, 'dato', 'Indica el cliente o destino');

    // Fecha puesta a mano: la envía el navegador (mediodía de ese día). Si no, la pone la base de datos.
    const manual = b.dateOnly === true;
    let fecha: string | null = null;
    if (manual) {
      const ts = entero(b.ts, Date.UTC(2015, 0, 1), Date.now() + 36 * 3600_000, 'Fecha');
      fecha = new Date(ts).toISOString();
    }

    const r = await rpc<any>('sbua_crear_movimiento', {
      p: {
        op: b.op,
        tipo: tipo === 'in' ? 'entrada' : 'salida',
        auto: tipo === 'in' || SALE.includes(motivo),      // entradas: SBTUA · ventas: BTUA
        sello: b.stamp,
        solo_fecha: manual,
        fecha,
        lineas,
        cliente,
        motivo,
        documento: texto(b.doc, 120, 'Documento'),
        nota: texto(b.note, 500, 'Nota'),
        telefono: tipo === 'out' ? texto(b.phone, 60, 'Teléfono') : '',
        punto_entrega: tipo === 'out' ? texto(b.dest, 300, 'Punto de entrega') : '',
        transporte: tipo === 'out' ? texto(b.carrier, 80, 'Transporte') : '',
        tracking: tipo === 'out' ? texto(b.track, 80, 'Tracking') : '',
        usuario: locals.acceso.nombre,                    // quién lo registra: el nombre de su enlace
      },
    });
    return json({ ref: r.ref || '', repetido: !!r.repetido, moves: (r.movimientos || []).map(aMovimiento) });
  });

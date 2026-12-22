// Traduce las filas de Supabase (columnas en español) a los objetos que usa la página.

type Fila = Record<string, any>;
const ms = (v: unknown) => (v ? Date.parse(String(v)) : undefined);

export function aProducto(r: Fila) {
  return { id: r.id, sku: r.sku, name: r.nombre_uk || '', nameEs: r.nombre_es || '', line: r.categoria || '', upb: r.uds_caja || 0, min: r.minimo || 0, r: r.rev || 0 };
}

export function aMovimiento(r: Fila) {
  const m: Fila = {
    id: r.id,
    type: r.tipo === 'entrada' ? 'in' : 'out',
    pid: r.producto_id,
    sku: r.sku,
    qty: r.cantidad,
    ref: r.referencia || '',
    ts: ms(r.fecha),
    party: r.cliente || '',
    reason: r.motivo || 0,
    doc: r.documento || '',
    note: r.nota || '',
    byName: r.usuario || '',
    r: r.rev || 0,   // revisión de la fila: la página se queda siempre con la más nueva
  };
  if (r.solo_fecha) m.dateOnly = true;
  if (r.registrado) m.reg = ms(r.registrado);
  if (r.telefono) m.phone = r.telefono;
  if (r.punto_entrega) m.dest = r.punto_entrega;
  if (r.transporte) m.carrier = r.transporte;
  if (r.tracking) m.track = r.tracking;
  if (r.origen) m.src = r.origen;
  if (r.po != null) m.po = r.po;
  if (r.pedido_prom) m.promOrder = r.pedido_prom;
  if (r.envio_el) m.shipAt = ms(r.envio_el);
  if (r.envio_por) m.shipBy = r.envio_por;
  if (r.envio_origen) m.shipSrc = r.envio_origen;
  if (r.anulado) {
    m.voided = true;
    m.voidedAt = ms(r.anulado_el);
    m.voidedBy = r.anulado_por || '';
  }
  return m;
}

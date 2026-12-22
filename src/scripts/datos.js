// Datos de la página: habla con /api (nunca directamente con Supabase).
// Guarda en memoria productos y movimientos, y pregunta cada pocos segundos qué ha cambiado.

const CADA_MS = 6000;        // cada cuánto se pregunta por cambios con la pestaña a la vista
const MAX_ESPERA_MS = 30000; // espera máxima entre reintentos cuando falla la red

async function llamar(ruta, cuerpo) {
  let r;
  try {
    r = await fetch(ruta, cuerpo === undefined
      ? { headers: { 'X-SBUA': '1' }, cache: 'no-store' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-SBUA': '1' }, body: JSON.stringify(cuerpo), cache: 'no-store' });
  } catch (e) {
    const x = new Error('Sin conexión');
    x.red = true;
    throw x;
  }
  let j = null;
  try { j = await r.json(); } catch (e) { /* respuesta sin JSON */ }
  if (r.status === 401) {
    const x = new Error((j && j.message) || 'Acceso caducado');
    x.acceso = true;
    throw x;
  }
  if (!r.ok || !j || j.error) {
    const x = new Error((j && (j.message || j.error)) || 'HTTP ' + r.status);
    x.red = r.status >= 500;
    throw x;
  }
  return j;
}

/**
 * @param {object} o
 * @param {(productos: object, movimientos: object[]) => void} o.alCambiar  se llama con los datos al día
 * @param {(estado: 'ok' | 'red' | 'acceso') => void} o.alEstado          cambios de conexión
 */
export function crearDatos({ alCambiar, alEstado }) {
  const productos = new Map();
  const movimientos = new Map();
  let rev = 0, epoca = 0, primera = false, enCurso = null, reloj = null, fallos = 0, estado = 'ok', parado = false;

  const avisar = () => alCambiar(Object.fromEntries(productos), [...movimientos.values()]);
  const ponEstado = (e) => { if (e !== estado) { estado = e; alEstado(e); } };
  /* Si una respuesta lenta trae una fila más antigua que la que ya tenemos, se ignora. */
  const pon = (mapa, x) => { const v = mapa.get(x.id); if (!v || !(v.r > x.r)) mapa.set(x.id, x); };
  const aplicar = (j) => {
    for (const p of j.productos || []) pon(productos, p);
    for (const m of j.movimientos || j.moves || []) pon(movimientos, m);
    if (j.product) pon(productos, j.product);
  };

  async function sincronizar() {
    if (enCurso) return enCurso;
    enCurso = (async () => {
      try {
        let cambio = false, mas = true, vueltas = 0;
        while (mas && vueltas++ < 20) {
          const j = await llamar('/api/sync?desde=' + rev + '&epoca=' + epoca);
          if (j.completo) { productos.clear(); movimientos.clear(); cambio = true; }
          if ((j.productos && j.productos.length) || (j.movimientos && j.movimientos.length)) cambio = true;
          aplicar(j);
          rev = j.rev; epoca = j.epoca; mas = !!j.mas;
        }
        fallos = 0;
        ponEstado('ok');
        if (cambio || !primera) { primera = true; avisar(); }
      } catch (e) {
        fallos++;
        if (e.acceso) { parado = true; ponEstado('acceso'); }
        else if (fallos >= 2 || !primera) ponEstado('red');
      } finally {
        enCurso = null;
        programar();
      }
    })();
    return enCurso;
  }

  function programar() {
    clearTimeout(reloj);
    if (parado || document.visibilityState !== 'visible') return;   // en segundo plano no se pregunta
    reloj = setTimeout(sincronizar, fallos ? Math.min(MAX_ESPERA_MS, CADA_MS * 2 ** Math.min(fallos, 3)) : CADA_MS);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !parado) sincronizar(); });
  addEventListener('online', () => { if (!parado) sincronizar(); });

  /* Una escritura: se envía, y lo que devuelve el servidor se pinta al momento. */
  async function escribir(ruta, cuerpo) {
    let j;
    try { j = await llamar(ruta, cuerpo); }
    catch (e) { if (e.acceso) { parado = true; ponEstado('acceso'); } throw e; }
    aplicar(j);
    avisar();
    return j;
  }

  return {
    iniciar: sincronizar,
    crearMovimiento: (datos) => escribir('/api/movimientos', datos),
    anular: (id) => escribir('/api/anular', { id }),
    envio: (id, carrier, track) => escribir('/api/envio', { id, carrier, track }),
    guardarProducto: (p) => escribir('/api/productos', p),
  };
}

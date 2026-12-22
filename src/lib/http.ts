// Ayudas para las rutas /api.
import { ErrorBD } from './supabase';

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export const fallo = (status: number, error: string, message = '') => json({ error, message }, status);

export class Rechazo extends Error {
  status: number;
  codigo: string;
  constructor(status: number, codigo: string, message: string) {
    super(message);
    this.status = status;
    this.codigo = codigo;
  }
}

/** Lee el cuerpo JSON de un POST. Exige la cabecera X-SBUA (una web ajena no puede enviarla). */
export async function cuerpo(request: Request, max = 200_000): Promise<Record<string, unknown>> {
  if (request.headers.get('x-sbua') !== '1') throw new Rechazo(403, 'origen', 'Petición no permitida');
  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    throw new Rechazo(415, 'formato', 'Se esperaba JSON');
  }
  const texto = await request.text();
  if (texto.length > max) throw new Rechazo(413, 'grande', 'Demasiados datos');
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Rechazo(400, 'json', 'JSON no válido');
  }
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Rechazo(400, 'json', 'JSON no válido');
  return datos as Record<string, unknown>;
}

/** Texto opcional: recorta espacios y limita la longitud. */
export function texto(v: unknown, max: number, campo: string): string {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') throw new Rechazo(400, 'dato', `${campo}: texto no válido`);
  const t = v.trim();
  if (t.length > max) throw new Rechazo(400, 'dato', `${campo}: máximo ${max} caracteres`);
  return t;
}

/** Número entero dentro de un rango. */
export function entero(v: unknown, min: number, max: number, campo: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new Rechazo(400, 'dato', `${campo}: número no válido`);
  }
  return v;
}

/** Envuelve una ruta: convierte los errores en respuestas JSON claras. */
export async function responder(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Rechazo) return fallo(e.status, e.codigo, e.message);
    if (e instanceof ErrorBD) {
      // P0001 = "raise exception" de nuestras funciones SQL; 22/23 = dato que la tabla no acepta
      if (e.code === 'P0001') return fallo(400, 'dato', e.message);
      if (e.code && /^(22|23)/.test(e.code)) return fallo(400, 'dato', 'La base de datos no acepta estos datos');
      if (e.code === 'CONFIG') return fallo(503, 'config', e.message);
    }
    console.error('[api]', e);
    return fallo(500, 'servidor', 'No se pudo completar la operación. Inténtalo otra vez.');
  }
}

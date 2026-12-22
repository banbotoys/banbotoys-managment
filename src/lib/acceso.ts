// Acceso por enlace: el enlace lleva una clave (?k=...). La clave se guarda en una cookie
// y se comprueba en Supabase (tabla "accesos") en cada petición.
import { rpc } from './supabase';

export const COOKIE = 'sbua_k';
export const COOKIE_DIAS = 180;
const FORMATO = /^[A-Za-z0-9]{32,128}$/;

export type Acceso = { id: string; nombre: string };

// Memoria corta para no preguntar a la base de datos en cada petición.
// Un enlace desactivado deja de funcionar como máximo 1 minuto después.
const memoria = new Map<string, { acceso: Acceso | null; caduca: number }>();

export async function validar(token: string | null | undefined): Promise<Acceso | null> {
  if (!token || !FORMATO.test(token)) return null;
  const ahora = Date.now();
  const m = memoria.get(token);
  if (m && m.caduca > ahora) return m.acceso;
  const acceso = (await rpc<Acceso | null>('sbua_acceso', { p_token: token })) ?? null;
  if (memoria.size > 500) memoria.clear();
  memoria.set(token, { acceso, caduca: ahora + (acceso ? 60_000 : 15_000) });
  return acceso;
}

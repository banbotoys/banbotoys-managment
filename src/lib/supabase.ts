// Conexión a Supabase. SOLO se usa en el servidor (funciones de Vercel).
// Usa la "secret key": tiene acceso completo, por eso nunca sale de aquí.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY } from 'astro:env/server';

export class ErrorBD extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

let cliente: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (cliente) return cliente;
  const key = SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) {
    throw new ErrorBD('Faltan las variables SUPABASE_URL y SUPABASE_SECRET_KEY', 'CONFIG');
  }
  cliente = createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cliente;
}

/** Llama a una función SQL de supabase/01_esquema.sql y devuelve su resultado. */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new ErrorBD(error.message, error.code);
  return data as T;
}

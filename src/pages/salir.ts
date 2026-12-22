// POST /salir → olvida la clave en este dispositivo. Para volver a entrar hace falta el enlace.
import type { APIRoute } from 'astro';
import { COOKIE } from '../lib/acceso';

export const POST: APIRoute = ({ cookies, redirect }) => {
  cookies.delete(COOKIE, { path: '/' });
  return redirect('/', 303);
};

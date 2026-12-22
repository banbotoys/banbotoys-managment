// Se ejecuta antes de cada página y de cada ruta /api.
// 1) Si el enlace trae ?k=CLAVE y la clave vale, guarda la clave en una cookie y limpia la dirección.
// 2) Sin cookie válida no se enseña nada: ni la página ni los datos.
import { defineMiddleware } from 'astro:middleware';
import { COOKIE, COOKIE_DIAS, validar, type Acceso } from './lib/acceso';
import { ErrorBD } from './lib/supabase';
import { fallo } from './lib/http';

const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:", "font-src 'self'",
  "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

function proteger(res: Response): Response {
  const h = res.headers;
  h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  h.set('Referrer-Policy', 'no-referrer');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  if (!h.has('Cache-Control')) h.set('Cache-Control', 'private, no-store');
  // En desarrollo Astro inyecta scripts propios; la política estricta solo va en producción.
  if (import.meta.env.PROD && (h.get('content-type') || '').includes('text/html')) h.set('Content-Security-Policy', CSP);
  return res;
}

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { url, cookies } = ctx;
  const esApi = url.pathname.startsWith('/api/');
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  const opciones = { httpOnly: true, secure: !local, sameSite: 'lax' as const, path: '/', maxAge: COOKIE_DIAS * 86400 };

  let acceso: Acceso | null = null;
  try {
    const clave = url.searchParams.get('k');
    if (clave && !esApi) {
      if (await validar(clave)) {
        cookies.set(COOKIE, clave, opciones);
        const limpia = new URL(url);
        limpia.searchParams.delete('k');
        return proteger(ctx.redirect(limpia.pathname + limpia.search, 303));
      }
    }
    acceso = await validar(cookies.get(COOKIE)?.value);
  } catch (e) {
    console.error('[acceso]', e);
    const config = e instanceof ErrorBD && e.code === 'CONFIG';
    if (esApi) return proteger(fallo(503, config ? 'config' : 'bd', 'No hay conexión con la base de datos'));
    ctx.locals.problema = config ? 'config' : 'bd';
    return proteger(await ctx.rewrite('/acceso'));
  }

  if (!acceso) {
    if (esApi) return proteger(fallo(401, 'acceso', 'Acceso caducado. Abre de nuevo tu enlace.'));
    if (url.pathname === '/acceso') return proteger(await next());
    return proteger(await ctx.rewrite('/acceso'));
  }

  ctx.locals.acceso = acceso;
  if (url.pathname === '/') cookies.set(COOKIE, cookies.get(COOKIE)!.value, opciones);   // renueva los 180 días
  return proteger(await next());
});

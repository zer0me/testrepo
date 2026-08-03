import { defineMiddleware } from 'astro:middleware';
import { getDb } from './db';
import { COOKIE_SESION, validarSesion, esAdmin } from './lib/auth';
import { suscripcionActiva } from './lib/suscripciones';

export const COOKIE_DISTRITO = 'distrito';

export const onRequest = defineMiddleware(async (context, next) => {
  const { locals, cookies, url, redirect } = context;
  const env = locals.runtime.env;
  const db = getDb(env.DB);

  locals.usuario = null;
  locals.esAdmin = false;
  locals.suscripcion = null;

  const token = cookies.get(COOKIE_SESION)?.value;
  if (token) {
    const usuario = await validarSesion(db, token);
    if (usuario) {
      locals.usuario = usuario;
      locals.esAdmin = esAdmin(usuario.email, usuario.rol, env.ADMIN_EMAILS);
      locals.suscripcion = await suscripcionActiva(db, usuario.id);
    }
  }

  const distritoCookie = cookies.get(COOKIE_DISTRITO)?.value;
  locals.distritoId = distritoCookie && /^\d+$/.test(distritoCookie) ? Number(distritoCookie) : null;

  // Rutas de admin: requieren rol admin.
  if (url.pathname.startsWith('/admin')) {
    if (!locals.usuario) return redirect('/auth/login?next=' + encodeURIComponent(url.pathname));
    if (!locals.esAdmin) return new Response('Acceso restringido', { status: 403 });
  }

  // Cuenta: requiere sesión.
  if (url.pathname.startsWith('/cuenta') && !locals.usuario) {
    return redirect('/auth/login?next=' + encodeURIComponent(url.pathname));
  }

  return next();
});

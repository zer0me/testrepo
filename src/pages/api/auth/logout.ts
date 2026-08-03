import type { APIRoute } from 'astro';
import { getDb } from '../../../db';
import { COOKIE_SESION, cerrarSesion } from '../../../lib/auth';

export const POST: APIRoute = async ({ cookies, locals, redirect }) => {
  const token = cookies.get(COOKIE_SESION)?.value;
  if (token) await cerrarSesion(getDb(locals.runtime.env.DB), token);
  cookies.delete(COOKIE_SESION, { path: '/' });
  return redirect('/');
};

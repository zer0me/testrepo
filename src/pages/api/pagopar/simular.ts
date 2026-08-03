import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '../../../db';
import { activarSuscripcion } from '../../../lib/suscripciones';
import { ahora } from '../../../lib/util';

/**
 * Simulador de pago SOLO para sandbox/desarrollo (deshabilitado en producción):
 * marca el pago como pagado y activa la suscripción, emulando el webhook de Pagopar.
 */
export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const env = locals.runtime.env;
  if (env.PAGOPAR_AMBIENTE === 'produccion') return new Response('No disponible', { status: 404 });

  const usuario = locals.usuario;
  if (!usuario) return redirect('/auth/login');

  const pagoId = Number(url.searchParams.get('pago'));
  if (!Number.isInteger(pagoId)) return new Response('Pago inválido', { status: 400 });

  const db = getDb(env.DB);
  const fila = await db
    .select({ pago: schema.pagos, suscripcion: schema.suscripciones })
    .from(schema.pagos)
    .innerJoin(schema.suscripciones, eq(schema.pagos.suscripcionId, schema.suscripciones.id))
    .where(eq(schema.pagos.id, pagoId))
    .get();

  // Solo el dueño del pago puede simularlo.
  if (!fila || fila.suscripcion.usuarioId !== usuario.id) return new Response('Pago inválido', { status: 400 });
  if (fila.pago.estado === 'pagado') return redirect('/cuenta?ok=' + encodeURIComponent('Ese pago ya estaba acreditado.'));

  await db
    .update(schema.pagos)
    .set({ estado: 'pagado', pagadoEl: ahora(), webhookPayload: '{"simulado":true}' })
    .where(eq(schema.pagos.id, pagoId));
  await activarSuscripcion(db, fila.pago.suscripcionId);

  return redirect('/cuenta?ok=' + encodeURIComponent('Pago de prueba acreditado: suscripción activa (modo sandbox).'));
};

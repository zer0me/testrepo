import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '../../../db';
import { parsearWebhook } from '../../../lib/pagopar';
import { activarSuscripcion } from '../../../lib/suscripciones';
import { ahora } from '../../../lib/util';

/**
 * Webhook de confirmación de Pagopar. Pagopar espera que respondamos el mismo
 * `resultado` recibido para dar por confirmada la recepción.
 */
export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime.env;
  const db = getDb(env.DB);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response('JSON inválido', { status: 400 });
  }

  const resultado = await parsearWebhook(env, payload);
  if (!resultado) return new Response('Payload no reconocido', { status: 400 });

  const pago = await db.select().from(schema.pagos).where(eq(schema.pagos.pagoparHash, resultado.hash_pedido)).get();
  if (!pago) return new Response('Pedido desconocido', { status: 404 });

  if (resultado.pagado && pago.estado !== 'pagado') {
    await db
      .update(schema.pagos)
      .set({ estado: 'pagado', pagadoEl: ahora(), webhookPayload: JSON.stringify(payload) })
      .where(eq(schema.pagos.id, pago.id));
    await activarSuscripcion(db, pago.suscripcionId);
  } else if (!resultado.pagado) {
    await db
      .update(schema.pagos)
      .set({ webhookPayload: JSON.stringify(payload) })
      .where(eq(schema.pagos.id, pago.id));
  }

  return new Response(JSON.stringify({ resultado: [resultado] }), {
    headers: { 'Content-Type': 'application/json' },
  });
};

import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '../../../db';
import { PLANES, montoGsPlan, type Plan } from '../../../lib/suscripciones';
import { iniciarPedido, pagoparConfigurado } from '../../../lib/pagopar';
import { ahora } from '../../../lib/util';

/**
 * Crea la suscripción (pendiente) y el pedido en Pagopar; redirige al checkout.
 * En sandbox sin credenciales, redirige al simulador local de pago para poder
 * probar el flujo completo end-to-end.
 */
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const usuario = locals.usuario;
  if (!usuario) return redirect('/auth/login?next=/cuenta', 303);

  const form = await request.formData();
  const plan = String(form.get('plan')) as Plan;
  if (!(plan in PLANES)) return redirect('/cuenta?error=' + encodeURIComponent('Plan inválido'), 303);

  const env = locals.runtime.env;
  const db = getDb(env.DB);
  const montoGs = montoGsPlan(plan, Number(env.TIPO_CAMBIO_GS || 7300));

  const [suscripcion] = await db
    .insert(schema.suscripciones)
    .values({ usuarioId: usuario.id, plan, estado: 'pendiente', creadoEl: ahora() })
    .returning({ id: schema.suscripciones.id });

  const [pago] = await db
    .insert(schema.pagos)
    .values({
      suscripcionId: suscripcion!.id,
      pagoparHash: `pendiente-${suscripcion!.id}-${crypto.randomUUID()}`,
      montoGs,
      estado: 'pendiente',
      creadoEl: ahora(),
    })
    .returning({ id: schema.pagos.id });

  // Sandbox sin credenciales: simulador local para probar el flujo completo.
  if (!pagoparConfigurado(env)) {
    if (env.PAGOPAR_AMBIENTE !== 'produccion') {
      return redirect(`/api/pagopar/simular?pago=${pago!.id}`, 303);
    }
    return redirect('/cuenta?error=' + encodeURIComponent('Pagos no disponibles: Pagopar no está configurado.'), 303);
  }

  const respuesta = await iniciarPedido(env, {
    idPedidoComercio: pago!.id,
    montoGs,
    descripcion: `PreciosPY — suscripción ${PLANES[plan].nombre.toLowerCase()}`,
    comprador: { nombre: usuario.nombre, email: usuario.email },
  });

  if (!respuesta.ok || !respuesta.urlPago) {
    return redirect('/cuenta?error=' + encodeURIComponent(respuesta.error ?? 'Error al iniciar el pago'), 303);
  }

  await db.update(schema.pagos).set({ pagoparHash: respuesta.hashPedido! }).where(eq(schema.pagos.id, pago!.id));
  return redirect(respuesta.urlPago, 303);
};

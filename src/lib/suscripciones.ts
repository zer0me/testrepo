import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '../db';
import { schema } from '../db';
import { ahora } from './util';

export const PLANES = {
  mensual: { nombre: 'Mensual', usd: 1, dias: 31 },
  anual: { nombre: 'Anual', usd: 10, dias: 366 },
} as const;

export type Plan = keyof typeof PLANES;

export function montoGsPlan(plan: Plan, tipoCambioGs: number): number {
  return Math.round(PLANES[plan].usd * tipoCambioGs);
}

/** Suscripción activa (no vencida) del usuario, o null. */
export async function suscripcionActiva(db: Db, usuarioId: number) {
  const s = await db
    .select()
    .from(schema.suscripciones)
    .where(and(eq(schema.suscripciones.usuarioId, usuarioId), eq(schema.suscripciones.estado, 'activa')))
    .orderBy(desc(schema.suscripciones.venceEl))
    .get();
  if (!s) return null;
  if (s.venceEl && s.venceEl < ahora()) {
    await db.update(schema.suscripciones).set({ estado: 'vencida' }).where(eq(schema.suscripciones.id, s.id));
    return null;
  }
  return s;
}

/** Activa (o extiende) la suscripción tras un pago confirmado. */
export async function activarSuscripcion(db: Db, suscripcionId: number): Promise<void> {
  const s = await db.select().from(schema.suscripciones).where(eq(schema.suscripciones.id, suscripcionId)).get();
  if (!s) return;
  const dias = PLANES[s.plan as Plan].dias;
  // Si aún está vigente, extiende desde el vencimiento; si no, desde hoy.
  const base = s.estado === 'activa' && s.venceEl && s.venceEl > ahora() ? new Date(s.venceEl) : new Date();
  const venceEl = new Date(base.getTime() + dias * 86400_000).toISOString();
  await db
    .update(schema.suscripciones)
    .set({ estado: 'activa', venceEl, recordatorioEnviadoEl: null })
    .where(eq(schema.suscripciones.id, suscripcionId));
}

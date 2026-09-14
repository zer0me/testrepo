import { and, eq, desc, inArray, isNull } from 'drizzle-orm';
import { getDb, schema, type Db } from '../db';
import { lunesDeSemana, ahora } from '../lib/util';
import { recalcularReferenciaNacional } from '../lib/precios';
import { extraerProductos, type ProductoExtraido } from './fetchers';
import { sincronizarManoObra } from './manoObra';

// Variación máxima aceptada sin revisión manual (fracción, 0.3 = 30 %).
const UMBRAL_OUTLIER = 0.3;

export interface ResultadoScraping {
  fuentesOk: number;
  fuentesError: number;
  preciosPublicados: number;
  preciosEnRevision: number;
  errores: string[];
  // Sincronización del directorio de mano de obra (planilla ARQ-ASUN).
  moNuevos: number;
  moActualizados: number;
}

/** Corre el pipeline semanal completo: fetch → mapeo → normalización → publicación/borrador. */
export async function correrActualizacionSemanal(env: Env): Promise<ResultadoScraping> {
  const db = getDb(env.DB);
  const fechaSemana = lunesDeSemana();
  const resultado: ResultadoScraping = {
    fuentesOk: 0,
    fuentesError: 0,
    preciosPublicados: 0,
    preciosEnRevision: 0,
    errores: [],
    moNuevos: 0,
    moActualizados: 0,
  };

  const fuentesScraper = (
    await db
      .select()
      .from(schema.fuentes)
      .where(and(eq(schema.fuentes.tipo, 'scraper'), eq(schema.fuentes.activa, true)))
      .all()
  ).filter((f) => {
    // Las fuentes formato sheet-mo alimentan el directorio de mano de obra,
    // no la tabla de precios: las procesa sincronizarManoObra más abajo.
    try { return !f.config || (JSON.parse(f.config) as { formato?: string }).formato !== 'sheet-mo'; }
    catch { return true; }
  });

  for (const fuente of fuentesScraper) {
    try {
      const productos = await extraerProductos(fuente);
      const mapeos = await db
        .select()
        .from(schema.mapeoFuenteItem)
        .where(eq(schema.mapeoFuenteItem.fuenteId, fuente.id))
        .all();

      // Promedia por ítem si varios productos de la fuente mapean al mismo ítem.
      const porItem = new Map<number, number[]>();
      for (const mapeo of mapeos) {
        const producto = buscarProducto(productos, mapeo.claveExterna);
        if (!producto) continue;
        const precio = producto.precio * mapeo.factorUnidad;
        if (precio <= 0) continue;
        if (!porItem.has(mapeo.itemId)) porItem.set(mapeo.itemId, []);
        porItem.get(mapeo.itemId)!.push(precio);
      }

      for (const [itemId, valores] of porItem) {
        const precioGs = valores.reduce((a, b) => a + b, 0) / valores.length;
        const esOutlier = await superaUmbral(db, itemId, fuente.distritoId, precioGs);
        const estado = esOutlier || !fuente.autoPublicar ? 'borrador' : 'auto';
        await db.insert(schema.precios).values({
          itemId,
          distritoId: fuente.distritoId,
          precioGs,
          fechaSemana,
          fuenteId: fuente.id,
          estado,
          creadoEl: ahora(),
        });
        if (estado === 'auto') resultado.preciosPublicados++;
        else resultado.preciosEnRevision++;
      }
      resultado.fuentesOk++;
    } catch (e) {
      resultado.fuentesError++;
      resultado.errores.push(`Fuente ${fuente.nombre}: ${(e as Error).message}`);
    }
  }

  await recalcularReferenciaNacional(db, fechaSemana, ahora());

  const sync = await sincronizarManoObra(env);
  resultado.moNuevos = sync.nuevos;
  resultado.moActualizados = sync.actualizados;
  if (!sync.ok && sync.error) resultado.errores.push(`Sync mano de obra — ${sync.error}`);

  return resultado;
}

function buscarProducto(productos: ProductoExtraido[], claveExterna: string): ProductoExtraido | undefined {
  const clave = claveExterna.toLowerCase();
  return (
    productos.find((p) => p.sku && p.sku.toLowerCase() === clave) ??
    productos.find((p) => p.nombre.toLowerCase().includes(clave))
  );
}

/** true si el precio nuevo varía más del umbral vs. el último publicado del mismo alcance. */
async function superaUmbral(db: Db, itemId: number, distritoId: number | null, precioNuevo: number): Promise<boolean> {
  const cond = [
    eq(schema.precios.itemId, itemId),
    inArray(schema.precios.estado, ['auto', 'revisado', 'manual']),
    distritoId == null ? isNull(schema.precios.distritoId) : eq(schema.precios.distritoId, distritoId),
  ];
  const previo = await db
    .select({ precioGs: schema.precios.precioGs })
    .from(schema.precios)
    .where(and(...cond))
    .orderBy(desc(schema.precios.fechaSemana))
    .get();
  if (!previo) return false;
  return Math.abs(precioNuevo - previo.precioGs) / previo.precioGs > UMBRAL_OUTLIER;
}

/**
 * Cron diario: marca vencidas las suscripciones pasadas de fecha y deja registrado
 * quiénes necesitan recordatorio de renovación (integración de email pendiente:
 * conectar Resend/Mailchannels aquí).
 */
export async function correrRecordatorios(env: Env): Promise<{ vencidas: number; porRecordar: number }> {
  const db = getDb(env.DB);
  const hoy = ahora();
  const en3dias = new Date(Date.now() + 3 * 86400_000).toISOString();

  const activas = await db.select().from(schema.suscripciones).where(eq(schema.suscripciones.estado, 'activa')).all();
  let vencidas = 0;
  let porRecordar = 0;
  for (const s of activas) {
    if (!s.venceEl) continue;
    if (s.venceEl < hoy) {
      await db.update(schema.suscripciones).set({ estado: 'vencida' }).where(eq(schema.suscripciones.id, s.id));
      vencidas++;
    } else if (s.venceEl < en3dias && !s.recordatorioEnviadoEl) {
      // TODO: enviar email de renovación con link de pago (Resend u otro proveedor).
      await db
        .update(schema.suscripciones)
        .set({ recordatorioEnviadoEl: hoy })
        .where(eq(schema.suscripciones.id, s.id));
      porRecordar++;
    }
  }
  return { vencidas, porRecordar };
}

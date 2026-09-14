import { and, eq, inArray, isNull, lte, desc, sql } from 'drizzle-orm';
import type { Db } from '../db';
import { schema } from '../db';
import { distanciaKm } from './util';

export type OrigenPrecio = 'directo' | 'departamental' | 'estimado' | 'nacional';

export interface PrecioResuelto {
  itemId: number;
  codigo: string;
  nombre: string;
  unidad: string;
  tipo: string;
  categoriaId: number;
  precioGs: number;
  /** Cómo se obtuvo el precio para la ubicación pedida. */
  origen: OrigenPrecio;
  /** Variación % vs. semana anterior (mismo alcance), null si no hay dato previo. */
  variacionPct: number | null;
  fechaSemana: string;
}

const ESTADOS_PUBLICADOS = ['auto', 'revisado', 'manual'] as const;

interface FilaPrecio {
  itemId: number;
  distritoId: number | null;
  precioGs: number;
  fechaSemana: string;
}

/** Último precio publicado por (item, distrito) hasta la semana dada, y el anterior para variación. */
async function ultimosPrecios(db: Db, hastaSemana: string): Promise<FilaPrecio[]> {
  return db
    .select({
      itemId: schema.precios.itemId,
      distritoId: schema.precios.distritoId,
      precioGs: schema.precios.precioGs,
      fechaSemana: schema.precios.fechaSemana,
    })
    .from(schema.precios)
    .where(and(inArray(schema.precios.estado, [...ESTADOS_PUBLICADOS]), lte(schema.precios.fechaSemana, hastaSemana)))
    .orderBy(desc(schema.precios.fechaSemana))
    .all();
}

/**
 * Resuelve el precio de cada ítem activo para un distrito con fallback en cascada:
 *  1. precio directo del distrito
 *  2. precio de otro distrito del mismo departamento (el más reciente) → "departamental"
 *  3. referencia nacional (distrito_id null) + ajuste logístico por distancia
 *     al centro de oferta más cercano → "estimado" (o "nacional" si no se pidió distrito)
 */
export async function resolverPrecios(db: Db, distritoId: number | null, hastaSemana: string): Promise<PrecioResuelto[]> {
  const [itemsActivos, filas, distritosTodos] = await Promise.all([
    db.select().from(schema.items).where(eq(schema.items.activo, true)).all(),
    ultimosPrecios(db, hastaSemana),
    db.select().from(schema.distritos).all(),
  ]);

  const distrito = distritoId ? distritosTodos.find((d) => d.id === distritoId) : null;
  const distritosDelDepto = distrito
    ? new Set(distritosTodos.filter((d) => d.departamentoId === distrito.departamentoId).map((d) => d.id))
    : new Set<number>();

  // Distancia al centro de oferta más cercano, para el ajuste logístico.
  let kmACentro = 0;
  if (distrito?.lat != null && distrito.lng != null) {
    const centros = distritosTodos.filter((d) => d.esCentroOferta && d.lat != null && d.lng != null);
    if (centros.length) {
      kmACentro = Math.min(...centros.map((c) => distanciaKm(distrito.lat!, distrito.lng!, c.lat!, c.lng!)));
    }
  }

  // filas viene ordenado por fecha desc: la primera aparición de una clave es el precio vigente,
  // la segunda (semana distinta) es el precio anterior para calcular variación.
  const vigente = new Map<string, FilaPrecio>();
  const anterior = new Map<string, FilaPrecio>();
  for (const f of filas) {
    const clave = `${f.itemId}:${f.distritoId ?? 'nac'}`;
    const v = vigente.get(clave);
    if (!v) vigente.set(clave, f);
    else if (!anterior.has(clave) && f.fechaSemana < v.fechaSemana) anterior.set(clave, f);
  }

  // Índices auxiliares para el fallback departamental: precio vigente más reciente
  // de cualquier distrito del departamento.
  const porItemDepto = new Map<number, FilaPrecio>();
  if (distrito) {
    for (const f of vigente.values()) {
      if (f.distritoId != null && distritosDelDepto.has(f.distritoId)) {
        const actual = porItemDepto.get(f.itemId);
        if (!actual || f.fechaSemana > actual.fechaSemana) porItemDepto.set(f.itemId, f);
      }
    }
  }

  const resultado: PrecioResuelto[] = [];
  for (const item of itemsActivos) {
    let precio: number | null = null;
    let origen: OrigenPrecio = 'nacional';
    let fila: FilaPrecio | undefined;
    let claveVariacion = '';

    // 1) directo
    if (distritoId != null) {
      fila = vigente.get(`${item.id}:${distritoId}`);
      if (fila) {
        precio = fila.precioGs;
        origen = 'directo';
        claveVariacion = `${item.id}:${distritoId}`;
      }
    }
    // 2) departamental
    if (precio == null && distrito) {
      fila = porItemDepto.get(item.id);
      if (fila) {
        precio = fila.precioGs;
        origen = 'departamental';
        claveVariacion = `${item.id}:${fila.distritoId}`;
      }
    }
    // 3) nacional (+ ajuste logístico si se pidió un distrito)
    if (precio == null) {
      fila = vigente.get(`${item.id}:nac`);
      if (fila) {
        claveVariacion = `${item.id}:nac`;
        if (distrito) {
          precio = fila.precioGs + item.ajusteLogisticoGsKm * kmACentro;
          origen = 'estimado';
        } else {
          precio = fila.precioGs;
          origen = 'nacional';
        }
      }
    }
    if (precio == null || !fila) continue;

    const prev = anterior.get(claveVariacion);
    const variacionPct = prev ? ((fila.precioGs - prev.precioGs) / prev.precioGs) * 100 : null;

    resultado.push({
      itemId: item.id,
      codigo: item.codigo,
      nombre: item.nombre,
      unidad: item.unidad,
      tipo: item.tipo,
      categoriaId: item.categoriaId,
      precioGs: precio,
      origen,
      variacionPct,
      fechaSemana: fila.fechaSemana,
    });
  }
  resultado.sort((a, b) => a.codigo.localeCompare(b.codigo));
  return resultado;
}

/** Recalcula el precio nacional de referencia (mediana de los distritos con dato) para la semana. */
export async function recalcularReferenciaNacional(db: Db, fechaSemana: string, creadoEl: string): Promise<number> {
  const filas = await db
    .select({ itemId: schema.precios.itemId, precioGs: schema.precios.precioGs })
    .from(schema.precios)
    .where(
      and(
        eq(schema.precios.fechaSemana, fechaSemana),
        inArray(schema.precios.estado, [...ESTADOS_PUBLICADOS]),
        sql`${schema.precios.distritoId} IS NOT NULL`
      )
    )
    .all();

  const porItem = new Map<number, number[]>();
  for (const f of filas) {
    if (!porItem.has(f.itemId)) porItem.set(f.itemId, []);
    porItem.get(f.itemId)!.push(f.precioGs);
  }

  let actualizados = 0;
  for (const [itemId, valores] of porItem) {
    valores.sort((a, b) => a - b);
    const mediana =
      valores.length % 2 === 1
        ? valores[(valores.length - 1) / 2]!
        : (valores[valores.length / 2 - 1]! + valores[valores.length / 2]!) / 2;

    const existente = await db
      .select({ id: schema.precios.id })
      .from(schema.precios)
      .where(
        and(eq(schema.precios.itemId, itemId), isNull(schema.precios.distritoId), eq(schema.precios.fechaSemana, fechaSemana))
      )
      .get();
    if (existente) {
      await db.update(schema.precios).set({ precioGs: mediana, estado: 'auto' }).where(eq(schema.precios.id, existente.id));
    } else {
      await db.insert(schema.precios).values({
        itemId,
        distritoId: null,
        precioGs: mediana,
        fechaSemana,
        estado: 'auto',
        creadoEl,
      });
    }
    actualizados++;
  }
  return actualizados;
}

import { and, eq } from 'drizzle-orm';
import { getDb, type Db } from '../db';
import { schema } from '../db';
import { ahora } from '../lib/util';
import { extraerFilasMO, type FilaMO } from './csvManoObra';

// Sincronización del directorio con la Planilla de Mano de Obra Calificada
// (Google Sheet compartido del grupo ARQ-ASUN). El sheet se lee vía su export
// CSV público por link; los contactos nuevos entran como 'pendiente' para
// aprobarse en /admin/proveedores y los existentes se actualizan en su lugar.

export const ORIGEN_ARQASUN = 'sheet-arqasun';
const FORMATO_SHEET_MO = 'sheet-mo';

// Ciudades de la planilla que mapean sin ambigüedad a un distrito del catálogo.
const CIUDAD_A_DISTRITO: Record<string, number> = {
  'ASUNCION': 1, 'ASUNCIÓN': 1,
  'CDE': 37, 'CIUDAD DEL ESTE': 37,
  'ENCARNACION': 30, 'ENCARNACIÓN': 30,
  'SAN LORENZO': 2,
  'ITA': 14, 'ITÁ': 14,
  'LIMPIO': 11,
  'CAAGUAZU': 28, 'CAAGUAZÚ': 28,
  'LUQUE': 3, 'CAPIATA': 4, 'CAPIATÁ': 4, 'LAMBARE': 5, 'LAMBARÉ': 5,
  'VILLARRICA': 26, 'CORONEL OVIEDO': 27, 'PILAR': 41, 'CONCEPCION': 17, 'CONCEPCIÓN': 17,
  'PEDRO JUAN CABALLERO': 42, 'CAACUPE': 22, 'CAACUPÉ': 22, 'VILLA HAYES': 45, 'FILADELFIA': 47,
};

export interface ResultadoSyncMO {
  ok: boolean;
  nuevos: number;
  actualizados: number;
  filasLeidas: number;
  error?: string;
}

/** Corre la sincronización para todas las fuentes activas con formato sheet-mo. */
export async function sincronizarManoObra(env: Env): Promise<ResultadoSyncMO> {
  const db = getDb(env.DB);
  const fuentesMO = (
    await db.select().from(schema.fuentes).where(and(eq(schema.fuentes.tipo, 'scraper'), eq(schema.fuentes.activa, true))).all()
  ).filter((f) => {
    try { return f.config && (JSON.parse(f.config) as { formato?: string }).formato === FORMATO_SHEET_MO; }
    catch { return false; }
  });
  if (!fuentesMO.length) return { ok: true, nuevos: 0, actualizados: 0, filasLeidas: 0 };

  const total: ResultadoSyncMO = { ok: true, nuevos: 0, actualizados: 0, filasLeidas: 0 };
  for (const fuente of fuentesMO) {
    const config = JSON.parse(fuente.config!) as { url: string };
    try {
      const res = await fetch(config.url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status} al descargar el CSV (¿el sheet es público por link?)`);
      const csv = await res.text();
      const contactos = extraerFilasMO(csv);
      if (!contactos) {
        throw new Error('No se encontró el encabezado RUBRO/NOMBRE MO: revisar el gid de la pestaña de datos en la config de la fuente.');
      }
      const r = await upsertContactos(db, contactos);
      total.nuevos += r.nuevos;
      total.actualizados += r.actualizados;
      total.filasLeidas += contactos.length;
    } catch (e) {
      total.ok = false;
      total.error = `${fuente.nombre}: ${(e as Error).message}`;
    }
  }
  return total;
}

async function upsertContactos(db: Db, contactos: FilaMO[]): Promise<{ nuevos: number; actualizados: number }> {
  const existentes = await db.select().from(schema.proveedores).where(eq(schema.proveedores.origen, ORIGEN_ARQASUN)).all();
  const clave = (nombre: string, celular: string) =>
    `${nombre.toUpperCase().replace(/\s+/g, ' ').trim()}|${celular.replace(/\D/g, '')}`;
  const porClave = new Map(existentes.map((p) => [clave(p.nombre, p.telefono ?? ''), p]));

  let nuevos = 0, actualizados = 0;
  for (const c of contactos) {
    const distritoId = CIUDAD_A_DISTRITO[c.ciudad.toUpperCase()] ?? null;
    const datos = {
      rubro: c.rubro,
      distritoId,
      ciudad: c.ciudad || null,
      correo: c.correo || null,
      coberturaNacional: c.todoElPais,
      referencia: c.referencia || null,
      actualizadoEl: ahora(),
    };
    const previo = porClave.get(clave(c.nombre, c.celular));
    if (previo) {
      await db.update(schema.proveedores).set(datos).where(eq(schema.proveedores.id, previo.id));
      actualizados++;
    } else {
      await db.insert(schema.proveedores).values({
        nombre: c.nombre,
        tipo: 'mano_obra',
        telefono: c.celular || null,
        origen: ORIGEN_ARQASUN,
        // Los contactos nuevos del sheet pasan por aprobación en /admin/proveedores.
        estado: 'pendiente',
        creadoEl: ahora(),
        ...datos,
      });
      nuevos++;
    }
  }
  return { nuevos, actualizados };
}

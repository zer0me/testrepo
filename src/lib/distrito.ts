import type { AstroGlobal } from 'astro';
import { asc, eq } from 'drizzle-orm';
import type { Db } from '../db';
import { schema } from '../db';
import { COOKIE_DISTRITO } from '../middleware';

export interface DistritoConDepto {
  id: number;
  nombre: string;
  departamento: string;
  departamentoId: number;
}

export async function listarDistritos(db: Db): Promise<DistritoConDepto[]> {
  const filas = await db
    .select({
      id: schema.distritos.id,
      nombre: schema.distritos.nombre,
      departamento: schema.departamentos.nombre,
      departamentoId: schema.departamentos.id,
    })
    .from(schema.distritos)
    .innerJoin(schema.departamentos, eq(schema.distritos.departamentoId, schema.departamentos.id))
    .orderBy(asc(schema.departamentos.id), asc(schema.distritos.nombre))
    .all();
  return filas;
}

/**
 * Distrito seleccionado: query param `?d=` tiene prioridad (y persiste en cookie),
 * si no, la cookie previa. `?d=0` limpia la selección (vista nacional).
 */
export function distritoSeleccionado(astro: Pick<AstroGlobal, 'url' | 'cookies' | 'locals'>): number | null {
  const param = astro.url.searchParams.get('d');
  if (param != null && /^\d+$/.test(param)) {
    const id = Number(param);
    if (id === 0) {
      astro.cookies.delete(COOKIE_DISTRITO, { path: '/' });
      return null;
    }
    astro.cookies.set(COOKIE_DISTRITO, String(id), { path: '/', maxAge: 180 * 86400, sameSite: 'lax' });
    return id;
  }
  return astro.locals.distritoId;
}

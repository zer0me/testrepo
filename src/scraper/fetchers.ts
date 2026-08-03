import type { Fuente } from '../lib/tipos';

export interface ProductoExtraido {
  nombre: string;
  precio: number; // en guaraníes, unidad de la fuente
  sku?: string;
}

interface ConfigFuente {
  formato: 'json' | 'html';
  url: string;
  // formato json: ruta (con puntos) al array de productos dentro de la respuesta.
  rutaLista?: string;
  campoNombre?: string;
  campoPrecio?: string;
  campoSku?: string;
  // formato html: regex con dos grupos con nombre (?<nombre>...) y (?<precio>...).
  patron?: string;
}

/**
 * Fetcher genérico configurable por fuente (columna fuentes.config, JSON).
 * Cubre catálogos JSON públicos y páginas HTML simples vía regex.
 * Para sitios que necesiten lógica propia, agregar un caso en `fetchersDedicados`.
 */
export async function extraerProductos(fuente: Fuente): Promise<ProductoExtraido[]> {
  const dedicado = fetchersDedicados[fuente.nombre];
  if (dedicado) return dedicado(fuente);

  if (!fuente.config) throw new Error('fuente sin config');
  const config = JSON.parse(fuente.config) as ConfigFuente;

  const res = await fetch(config.url, {
    headers: { 'User-Agent': 'PreciosConstruccionPY/1.0 (+contacto en el sitio)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} al pedir ${config.url}`);

  if (config.formato === 'json') {
    const data = (await res.json()) as unknown;
    let lista: unknown = data;
    for (const parte of (config.rutaLista ?? '').split('.').filter(Boolean)) {
      lista = (lista as Record<string, unknown>)?.[parte];
    }
    if (!Array.isArray(lista)) throw new Error(`rutaLista "${config.rutaLista}" no es un array`);
    return lista
      .map((p) => {
        const prod = p as Record<string, unknown>;
        return {
          nombre: String(prod[config.campoNombre ?? 'nombre'] ?? ''),
          precio: parsearPrecio(prod[config.campoPrecio ?? 'precio']),
          sku: config.campoSku ? String(prod[config.campoSku] ?? '') : undefined,
        };
      })
      .filter((p) => p.nombre && p.precio > 0);
  }

  // formato html
  if (!config.patron) throw new Error('config html sin patrón');
  const html = await res.text();
  const regex = new RegExp(config.patron, 'gi');
  const productos: ProductoExtraido[] = [];
  for (const m of html.matchAll(regex)) {
    const nombre = m.groups?.nombre?.trim();
    const precio = parsearPrecio(m.groups?.precio);
    if (nombre && precio > 0) productos.push({ nombre, precio });
  }
  return productos;
}

/** Convierte "1.250.000", "1250000,50", 1250000 → número en Gs. */
function parsearPrecio(valor: unknown): number {
  if (typeof valor === 'number') return valor;
  if (typeof valor !== 'string') return 0;
  const limpio = valor.replace(/[^\d,.]/g, '');
  // Formato paraguayo: punto de miles, coma decimal.
  const normalizado = limpio.includes(',')
    ? limpio.replaceAll('.', '').replace(',', '.')
    : limpio.replaceAll('.', '');
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : 0;
}

/** Fetchers a medida para sitios que el genérico no cubre (por nombre de fuente). */
const fetchersDedicados: Record<string, (fuente: Fuente) => Promise<ProductoExtraido[]>> = {
  // 'Ferretería Ejemplo': async (fuente) => { ... }
};

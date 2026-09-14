import type { InferSelectModel } from 'drizzle-orm';
import type { usuarios, suscripciones, distritos, departamentos, items, categorias, proveedores, fuentes } from '../db/schema';

export type Usuario = InferSelectModel<typeof usuarios>;
export type Suscripcion = InferSelectModel<typeof suscripciones>;
export type Distrito = InferSelectModel<typeof distritos>;
export type Departamento = InferSelectModel<typeof departamentos>;
export type Item = InferSelectModel<typeof items>;
export type Categoria = InferSelectModel<typeof categorias>;
export type Proveedor = InferSelectModel<typeof proveedores>;
export type Fuente = InferSelectModel<typeof fuentes>;

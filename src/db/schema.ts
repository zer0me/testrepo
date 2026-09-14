import { sqliteTable, text, integer, real, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

// ─── Territorio ──────────────────────────────────────────────────────────────

export const departamentos = sqliteTable('departamentos', {
  id: integer('id').primaryKey(),
  nombre: text('nombre').notNull(),
});

export const distritos = sqliteTable(
  'distritos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    departamentoId: integer('departamento_id')
      .notNull()
      .references(() => departamentos.id),
    nombre: text('nombre').notNull(),
    // Coordenadas aproximadas del centro urbano, para estimar distancias de flete.
    lat: real('lat'),
    lng: real('lng'),
    // Marca los polos de oferta (Asunción, CDE, Encarnación, Vallemí…) usados
    // como origen para el ajuste logístico del fallback de precios.
    esCentroOferta: integer('es_centro_oferta', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('idx_distritos_depto').on(t.departamentoId)]
);

// ─── Catálogo de rubros e ítems ──────────────────────────────────────────────

export const categorias = sqliteTable('categorias', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  codigo: text('codigo').notNull().unique(), // ej. "03" o "03.02"
  nombre: text('nombre').notNull(),
  padreId: integer('padre_id'),
  orden: integer('orden').notNull().default(0),
});

export const items = sqliteTable(
  'items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    codigo: text('codigo').notNull().unique(), // ej. "03.02.010"
    nombre: text('nombre').notNull(),
    unidad: text('unidad').notNull(), // m², m³, kg, bolsa, jornal, viaje…
    categoriaId: integer('categoria_id')
      .notNull()
      .references(() => categorias.id),
    tipo: text('tipo', { enum: ['material', 'mano_obra', 'logistica'] }).notNull(),
    // ₲ por km y por unidad para el ajuste logístico estimado del fallback.
    ajusteLogisticoGsKm: real('ajuste_logistico_gs_km').notNull().default(0),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [index('idx_items_categoria').on(t.categoriaId)]
);

// ─── Fuentes de datos y precios ──────────────────────────────────────────────

export const fuentes = sqliteTable('fuentes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nombre: text('nombre').notNull(),
  url: text('url'),
  tipo: text('tipo', { enum: ['scraper', 'manual', 'oficial'] }).notNull(),
  // A qué distrito corresponden los precios que publica (null = referencia nacional).
  distritoId: integer('distrito_id').references(() => distritos.id),
  // Config del fetcher genérico (JSON): { formato: 'json'|'html', urlCatalogo, selectores… }
  config: text('config'),
  // Las fuentes confiables publican sin pasar por la cola de revisión.
  autoPublicar: integer('auto_publicar', { mode: 'boolean' }).notNull().default(false),
  activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
});

// Mapeo producto-de-la-fuente → ítem del catálogo.
export const mapeoFuenteItem = sqliteTable(
  'mapeo_fuente_item',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fuenteId: integer('fuente_id')
      .notNull()
      .references(() => fuentes.id),
    itemId: integer('item_id')
      .notNull()
      .references(() => items.id),
    // SKU o texto a buscar en el nombre del producto de la fuente.
    claveExterna: text('clave_externa').notNull(),
    // Factor para convertir la unidad de la fuente a la unidad del ítem.
    factorUnidad: real('factor_unidad').notNull().default(1),
  },
  (t) => [index('idx_mapeo_fuente').on(t.fuenteId)]
);

export const precios = sqliteTable(
  'precios',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    itemId: integer('item_id')
      .notNull()
      .references(() => items.id),
    // null = precio de referencia nacional.
    distritoId: integer('distrito_id').references(() => distritos.id),
    precioGs: real('precio_gs').notNull(),
    // Lunes de la semana a la que corresponde el precio (YYYY-MM-DD).
    fechaSemana: text('fecha_semana').notNull(),
    fuenteId: integer('fuente_id').references(() => fuentes.id),
    estado: text('estado', { enum: ['borrador', 'auto', 'revisado', 'manual'] }).notNull(),
    creadoEl: text('creado_el').notNull(),
  },
  (t) => [
    index('idx_precios_item_semana').on(t.itemId, t.fechaSemana),
    index('idx_precios_distrito').on(t.distritoId),
    index('idx_precios_estado').on(t.estado),
  ]
);

// ─── Proveedores y calificaciones ────────────────────────────────────────────

export const proveedores = sqliteTable(
  'proveedores',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nombre: text('nombre').notNull(),
    tipo: text('tipo', { enum: ['insumos', 'servicios', 'casa_comercial', 'mano_obra'] }).notNull(),
    // Especialidad de mano de obra (ALBAÑIL, ELECTRICISTA, DURLOCK…) según la planilla compartida.
    rubro: text('rubro'),
    distritoId: integer('distrito_id').references(() => distritos.id),
    // Ciudad textual original de la fuente, para cuando no mapea a un distrito del catálogo.
    ciudad: text('ciudad'),
    telefono: text('telefono'),
    correo: text('correo'),
    web: text('web'),
    direccion: text('direccion'),
    descripcion: text('descripcion'),
    // "TODO EL PAÍS": presta servicios a nivel nacional.
    coberturaNacional: integer('cobertura_nacional', { mode: 'boolean' }).notNull().default(false),
    // Referencia laboral: quién proporcionó/respalda el contacto.
    referencia: text('referencia'),
    // Origen del registro para sincronización idempotente (ej. 'sheet-arqasun').
    origen: text('origen'),
    fuenteId: integer('fuente_id').references(() => fuentes.id),
    estado: text('estado', { enum: ['activo', 'pendiente'] }).notNull().default('pendiente'),
    creadoEl: text('creado_el').notNull(),
    actualizadoEl: text('actualizado_el'),
  },
  (t) => [index('idx_proveedores_estado').on(t.estado), index('idx_proveedores_origen').on(t.origen)]
);

export const calificaciones = sqliteTable(
  'calificaciones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    proveedorId: integer('proveedor_id')
      .notNull()
      .references(() => proveedores.id),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    estrellas: integer('estrellas').notNull(), // 1–5
    comentario: text('comentario'),
    estado: text('estado', { enum: ['publicada', 'oculta'] }).notNull().default('publicada'),
    creadoEl: text('creado_el').notNull(),
    actualizadoEl: text('actualizado_el').notNull(),
  },
  (t) => [uniqueIndex('uq_calificacion_usuario_proveedor').on(t.proveedorId, t.usuarioId)]
);

// ─── Usuarios, sesiones, suscripciones ───────────────────────────────────────

export const usuarios = sqliteTable('usuarios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  nombre: text('nombre').notNull(),
  passwordHash: text('password_hash').notNull(),
  rol: text('rol', { enum: ['user', 'admin'] }).notNull().default('user'),
  creadoEl: text('creado_el').notNull(),
});

export const sesiones = sqliteTable(
  'sesiones',
  {
    id: text('id').primaryKey(), // hash del token
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    expiraEl: text('expira_el').notNull(),
  },
  (t) => [index('idx_sesiones_usuario').on(t.usuarioId)]
);

export const suscripciones = sqliteTable(
  'suscripciones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id),
    plan: text('plan', { enum: ['mensual', 'anual'] }).notNull(),
    estado: text('estado', { enum: ['pendiente', 'activa', 'vencida', 'cancelada'] }).notNull(),
    venceEl: text('vence_el'),
    recordatorioEnviadoEl: text('recordatorio_enviado_el'),
    creadoEl: text('creado_el').notNull(),
  },
  (t) => [index('idx_suscripciones_usuario').on(t.usuarioId)]
);

export const pagos = sqliteTable(
  'pagos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    suscripcionId: integer('suscripcion_id')
      .notNull()
      .references(() => suscripciones.id),
    // Hash único de pedido enviado a Pagopar.
    pagoparHash: text('pagopar_hash').notNull().unique(),
    montoGs: real('monto_gs').notNull(),
    estado: text('estado', { enum: ['pendiente', 'pagado', 'cancelado'] }).notNull(),
    // Payload crudo del webhook, para auditoría.
    webhookPayload: text('webhook_payload'),
    creadoEl: text('creado_el').notNull(),
    pagadoEl: text('pagado_el'),
  },
  (t) => [index('idx_pagos_suscripcion').on(t.suscripcionId)]
);

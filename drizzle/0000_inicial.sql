CREATE TABLE `calificaciones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`proveedor_id` integer NOT NULL,
	`usuario_id` integer NOT NULL,
	`estrellas` integer NOT NULL,
	`comentario` text,
	`estado` text DEFAULT 'publicada' NOT NULL,
	`creado_el` text NOT NULL,
	`actualizado_el` text NOT NULL,
	FOREIGN KEY (`proveedor_id`) REFERENCES `proveedores`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_calificacion_usuario_proveedor` ON `calificaciones` (`proveedor_id`,`usuario_id`);--> statement-breakpoint
CREATE TABLE `categorias` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text NOT NULL,
	`nombre` text NOT NULL,
	`padre_id` integer,
	`orden` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categorias_codigo_unique` ON `categorias` (`codigo`);--> statement-breakpoint
CREATE TABLE `departamentos` (
	`id` integer PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `distritos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`departamento_id` integer NOT NULL,
	`nombre` text NOT NULL,
	`lat` real,
	`lng` real,
	`es_centro_oferta` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`departamento_id`) REFERENCES `departamentos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_distritos_depto` ON `distritos` (`departamento_id`);--> statement-breakpoint
CREATE TABLE `fuentes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`url` text,
	`tipo` text NOT NULL,
	`distrito_id` integer,
	`config` text,
	`auto_publicar` integer DEFAULT false NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`distrito_id`) REFERENCES `distritos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text NOT NULL,
	`nombre` text NOT NULL,
	`unidad` text NOT NULL,
	`categoria_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`ajuste_logistico_gs_km` real DEFAULT 0 NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_codigo_unique` ON `items` (`codigo`);--> statement-breakpoint
CREATE INDEX `idx_items_categoria` ON `items` (`categoria_id`);--> statement-breakpoint
CREATE TABLE `mapeo_fuente_item` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fuente_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`clave_externa` text NOT NULL,
	`factor_unidad` real DEFAULT 1 NOT NULL,
	FOREIGN KEY (`fuente_id`) REFERENCES `fuentes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_mapeo_fuente` ON `mapeo_fuente_item` (`fuente_id`);--> statement-breakpoint
CREATE TABLE `pagos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`suscripcion_id` integer NOT NULL,
	`pagopar_hash` text NOT NULL,
	`monto_gs` real NOT NULL,
	`estado` text NOT NULL,
	`webhook_payload` text,
	`creado_el` text NOT NULL,
	`pagado_el` text,
	FOREIGN KEY (`suscripcion_id`) REFERENCES `suscripciones`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pagos_pagopar_hash_unique` ON `pagos` (`pagopar_hash`);--> statement-breakpoint
CREATE INDEX `idx_pagos_suscripcion` ON `pagos` (`suscripcion_id`);--> statement-breakpoint
CREATE TABLE `precios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL,
	`distrito_id` integer,
	`precio_gs` real NOT NULL,
	`fecha_semana` text NOT NULL,
	`fuente_id` integer,
	`estado` text NOT NULL,
	`creado_el` text NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`distrito_id`) REFERENCES `distritos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`fuente_id`) REFERENCES `fuentes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_precios_item_semana` ON `precios` (`item_id`,`fecha_semana`);--> statement-breakpoint
CREATE INDEX `idx_precios_distrito` ON `precios` (`distrito_id`);--> statement-breakpoint
CREATE INDEX `idx_precios_estado` ON `precios` (`estado`);--> statement-breakpoint
CREATE TABLE `proveedores` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`tipo` text NOT NULL,
	`distrito_id` integer,
	`telefono` text,
	`web` text,
	`direccion` text,
	`descripcion` text,
	`fuente_id` integer,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`creado_el` text NOT NULL,
	FOREIGN KEY (`distrito_id`) REFERENCES `distritos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`fuente_id`) REFERENCES `fuentes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_proveedores_estado` ON `proveedores` (`estado`);--> statement-breakpoint
CREATE TABLE `sesiones` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` integer NOT NULL,
	`expira_el` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_sesiones_usuario` ON `sesiones` (`usuario_id`);--> statement-breakpoint
CREATE TABLE `suscripciones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`plan` text NOT NULL,
	`estado` text NOT NULL,
	`vence_el` text,
	`recordatorio_enviado_el` text,
	`creado_el` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_suscripciones_usuario` ON `suscripciones` (`usuario_id`);--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`nombre` text NOT NULL,
	`password_hash` text NOT NULL,
	`rol` text DEFAULT 'user' NOT NULL,
	`creado_el` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_email_unique` ON `usuarios` (`email`);
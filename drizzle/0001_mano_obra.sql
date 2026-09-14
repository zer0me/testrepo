ALTER TABLE `proveedores` ADD `rubro` text;--> statement-breakpoint
ALTER TABLE `proveedores` ADD `ciudad` text;--> statement-breakpoint
ALTER TABLE `proveedores` ADD `correo` text;--> statement-breakpoint
ALTER TABLE `proveedores` ADD `cobertura_nacional` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `proveedores` ADD `referencia` text;--> statement-breakpoint
ALTER TABLE `proveedores` ADD `origen` text;--> statement-breakpoint
ALTER TABLE `proveedores` ADD `actualizado_el` text;--> statement-breakpoint
CREATE INDEX `idx_proveedores_origen` ON `proveedores` (`origen`);
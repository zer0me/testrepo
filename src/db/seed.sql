-- Seed inicial: territorio, rubros, ítems y precios de arranque.
-- Los precios son valores de referencia de carga inicial (fuente: carga manual);
-- se actualizan semanalmente vía scraper + panel admin.

-- ── Departamentos ─────────────────────────────────────────────────────────────
INSERT OR IGNORE INTO departamentos (id, nombre) VALUES
 (1,'Asunción (Capital)'),(2,'Concepción'),(3,'San Pedro'),(4,'Cordillera'),
 (5,'Guairá'),(6,'Caaguazú'),(7,'Caazapá'),(8,'Itapúa'),(9,'Misiones'),
 (10,'Paraguarí'),(11,'Alto Paraná'),(12,'Central'),(13,'Ñeembucú'),(14,'Amambay'),
 (15,'Canindeyú'),(16,'Presidente Hayes'),(17,'Boquerón'),(18,'Alto Paraguay');

-- ── Distritos principales (ampliable desde el admin) ─────────────────────────
-- es_centro_oferta = 1 marca polos de producción/abastecimiento usados como
-- origen del ajuste logístico: Asunción, CDE, Encarnación, Vallemí (cemento),
-- Villa Hayes (siderurgia), Tobatí (cerámica).
INSERT OR IGNORE INTO distritos (id, departamento_id, nombre, lat, lng, es_centro_oferta) VALUES
 (1,1,'Asunción',-25.2637,-57.5759,1),
 -- Central
 (2,12,'San Lorenzo',-25.34,-57.52,0),(3,12,'Luque',-25.27,-57.49,0),
 (4,12,'Capiatá',-25.355,-57.445,0),(5,12,'Lambaré',-25.31,-57.61,0),
 (6,12,'Fernando de la Mora',-25.32,-57.54,0),(7,12,'Mariano Roque Alonso',-25.20,-57.53,0),
 (8,12,'Ñemby',-25.394,-57.536,0),(9,12,'Itauguá',-25.39,-57.35,0),
 (10,12,'Villa Elisa',-25.37,-57.59,0),(11,12,'Limpio',-25.17,-57.49,0),
 (12,12,'San Antonio',-25.42,-57.55,0),(13,12,'Areguá',-25.31,-57.39,0),
 (14,12,'Itá',-25.49,-57.36,0),(15,12,'Villeta',-25.51,-57.56,0),
 (16,12,'Ypacaraí',-25.41,-57.29,0),
 -- Concepción
 (17,2,'Concepción',-23.41,-57.43,0),(18,2,'Horqueta',-23.34,-57.05,0),
 (19,2,'San Lázaro (Vallemí)',-22.15,-57.99,1),
 -- San Pedro
 (20,3,'San Pedro de Ycuamandyyú',-24.09,-57.08,0),(21,3,'San Estanislao',-24.66,-56.44,0),
 -- Cordillera
 (22,4,'Caacupé',-25.39,-57.14,0),(23,4,'San Bernardino',-25.31,-57.30,0),
 (24,4,'Tobatí',-25.26,-57.08,1),(25,4,'Eusebio Ayala',-25.38,-56.98,0),
 -- Guairá
 (26,5,'Villarrica',-25.75,-56.44,0),
 -- Caaguazú
 (27,6,'Coronel Oviedo',-25.45,-56.44,0),(28,6,'Caaguazú',-25.47,-56.02,0),
 -- Caazapá
 (29,7,'Caazapá',-26.20,-56.37,0),
 -- Itapúa
 (30,8,'Encarnación',-27.3306,-55.8667,1),(31,8,'Hohenau',-27.08,-55.75,0),
 (32,8,'Obligado',-27.03,-55.63,0),
 -- Misiones
 (33,9,'San Juan Bautista',-26.67,-57.15,0),(34,9,'Ayolas',-27.40,-56.90,0),
 -- Paraguarí
 (35,10,'Paraguarí',-25.63,-57.15,0),(36,10,'Carapeguá',-25.79,-57.24,0),
 -- Alto Paraná
 (37,11,'Ciudad del Este',-25.5097,-54.6111,1),(38,11,'Presidente Franco',-25.56,-54.61,0),
 (39,11,'Hernandarias',-25.41,-54.64,0),(40,11,'Minga Guazú',-25.48,-54.83,0),
 -- Ñeembucú
 (41,13,'Pilar',-26.86,-58.30,0),
 -- Amambay
 (42,14,'Pedro Juan Caballero',-22.55,-55.73,0),
 -- Canindeyú
 (43,15,'Salto del Guairá',-24.06,-54.34,0),(44,15,'Curuguaty',-24.47,-55.70,0),
 -- Presidente Hayes
 (45,16,'Villa Hayes',-25.09,-57.53,1),(46,16,'Benjamín Aceval',-24.97,-57.57,0),
 -- Boquerón
 (47,17,'Filadelfia',-22.35,-60.03,0),(48,17,'Loma Plata',-22.38,-59.84,0),
 -- Alto Paraguay
 (49,18,'Fuerte Olimpo',-21.04,-57.87,0);

-- ── Rubros (estructura propia inspirada en la organización del TCPO) ─────────
INSERT OR IGNORE INTO categorias (id, codigo, nombre, padre_id, orden) VALUES
 (1,'01','Servicios preliminares y movimiento de suelos',NULL,1),
 (2,'02','Fundaciones',NULL,2),
 (3,'03','Estructuras de hormigón armado',NULL,3),
 (4,'04','Mampostería y tabiques',NULL,4),
 (5,'05','Techos y cubiertas',NULL,5),
 (6,'06','Revoques y revestimientos',NULL,6),
 (7,'07','Pisos y zócalos',NULL,7),
 (8,'08','Aberturas y vidrios',NULL,8),
 (9,'09','Instalación eléctrica',NULL,9),
 (10,'10','Instalación sanitaria y agua',NULL,10),
 (11,'11','Pinturas y terminaciones',NULL,11),
 (12,'12','Mano de obra',NULL,12),
 (13,'13','Logística y fletes',NULL,13);

-- ── Ítems (id = categoría·1000 + correlativo) ────────────────────────────────
INSERT OR IGNORE INTO items (id, codigo, nombre, unidad, categoria_id, tipo, ajuste_logistico_gs_km, activo) VALUES
 (1001,'01.001','Limpieza y nivelación de terreno','m²',1,'mano_obra',0,1),
 (1002,'01.002','Replanteo y marcación de obra','m²',1,'mano_obra',0,1),
 (1003,'01.003','Excavación manual de zanjas','m³',1,'mano_obra',0,1),
 (1004,'01.004','Excavación con retroexcavadora','hora',1,'logistica',0,1),
 (1005,'01.005','Relleno y compactación manual','m³',1,'mano_obra',0,1),
 (2001,'02.001','Piedra bruta','m³',2,'material',45,1),
 (2002,'02.002','Hormigón de limpieza H10 elaborado','m³',2,'material',80,1),
 (2003,'02.003','Cimiento de piedra bruta colocada','m³',2,'mano_obra',0,1),
 (3001,'03.001','Cemento portland CP-I 50 kg','bolsa',3,'material',12,1),
 (3002,'03.002','Cemento compuesto CP-II 50 kg','bolsa',3,'material',12,1),
 (3003,'03.003','Arena lavada','m³',3,'material',50,1),
 (3004,'03.004','Arena gorda','m³',3,'material',50,1),
 (3005,'03.005','Piedra triturada 4ª','m³',3,'material',60,1),
 (3006,'03.006','Piedra triturada 5ª','m³',3,'material',60,1),
 (3007,'03.007','Hierro corrugado AP-42 ø6 mm','kg',3,'material',2,1),
 (3008,'03.008','Hierro corrugado ø8 mm','kg',3,'material',2,1),
 (3009,'03.009','Hierro corrugado ø10 mm','kg',3,'material',2,1),
 (3010,'03.010','Hierro corrugado ø12 mm','kg',3,'material',2,1),
 (3011,'03.011','Alambre de atar N°18','kg',3,'material',2,1),
 (3012,'03.012','Clavos 2"','kg',3,'material',2,1),
 (3013,'03.013','Madera para encofrado (tabla de pino)','m²',3,'material',10,1),
 (3014,'03.014','Hormigón elaborado H21','m³',3,'material',80,1),
 (3015,'03.015','Hormigón elaborado H25','m³',3,'material',80,1),
 (3016,'03.016','Malla electrosoldada 15x15 ø4,2 mm','m²',3,'material',3,1),
 (4001,'04.001','Ladrillo común','unidad',4,'material',0.3,1),
 (4002,'04.002','Ladrillo hueco 6 tubos','unidad',4,'material',0.5,1),
 (4003,'04.003','Ladrillo prensado visto','unidad',4,'material',0.5,1),
 (4004,'04.004','Bloque de hormigón 20x20x40','unidad',4,'material',1,1),
 (4005,'04.005','Cal hidratada 25 kg','bolsa',4,'material',8,1),
 (4006,'04.006','Mampostería de 0,15 levantada','m²',4,'mano_obra',0,1),
 (5001,'05.001','Chapa de zinc acanalada N°26','m²',5,'material',5,1),
 (5002,'05.002','Chapa trapezoidal prepintada','m²',5,'material',5,1),
 (5003,'05.003','Teja española natural','unidad',5,'material',0.4,1),
 (5004,'05.004','Tejuelón cerámico','unidad',5,'material',0.5,1),
 (5005,'05.005','Tirante de madera dura 2"x6"','m',5,'material',4,1),
 (5006,'05.006','Perfil C galvanizado 100x50','m',5,'material',3,1),
 (5007,'05.007','Membrana aluminizada 10 mm','m²',5,'material',1,1),
 (6001,'06.001','Revoque interior a 2 capas','m²',6,'mano_obra',0,1),
 (6002,'06.002','Revoque exterior hidrófugo','m²',6,'mano_obra',0,1),
 (6003,'06.003','Azulejo cerámico 33x33','m²',6,'material',4,1),
 (6004,'06.004','Porcelanato 60x60','m²',6,'material',5,1),
 (6005,'06.005','Pegamento para cerámica 25 kg','bolsa',6,'material',6,1),
 (6006,'06.006','Pastina','kg',6,'material',1,1),
 (7001,'07.001','Contrapiso de cascote e=8 cm','m²',7,'mano_obra',0,1),
 (7002,'07.002','Carpeta de nivelación','m²',7,'mano_obra',0,1),
 (7003,'07.003','Piso cerámico esmaltado 45x45','m²',7,'material',4,1),
 (7004,'07.004','Zócalo cerámico','m',7,'material',1,1),
 (7005,'07.005','Piso de hormigón llaneado','m²',7,'mano_obra',0,1),
 (8001,'08.001','Puerta placa 0,80 con marco','unidad',8,'material',20,1),
 (8002,'08.002','Puerta maciza de madera 0,90','unidad',8,'material',25,1),
 (8003,'08.003','Ventana aluminio corrediza 1,50x1,20','unidad',8,'material',20,1),
 (8004,'08.004','Portón metálico levadizo 3,00x2,20','unidad',8,'material',40,1),
 (8005,'08.005','Vidrio float 4 mm colocado','m²',8,'material',5,1),
 (9001,'09.001','Cable NYA 2,5 mm² (rollo 100 m)','rollo',9,'material',3,1),
 (9002,'09.002','Cable NYA 4 mm² (rollo 100 m)','rollo',9,'material',3,1),
 (9003,'09.003','Caño corrugado 3/4" (rollo 25 m)','rollo',9,'material',2,1),
 (9004,'09.004','Llave de luz punto simple','unidad',9,'material',1,1),
 (9005,'09.005','Tomacorriente doble','unidad',9,'material',1,1),
 (9006,'09.006','Tablero seccional 12 módulos','unidad',9,'material',3,1),
 (9007,'09.007','Llave termomagnética 2x25 A','unidad',9,'material',1,1),
 (9008,'09.008','Boca eléctrica instalada','unidad',9,'mano_obra',0,1),
 (10001,'10.001','Caño PVC cloacal 100 mm (barra 6 m)','unidad',10,'material',4,1),
 (10002,'10.002','Caño PVC 60 mm (barra 6 m)','unidad',10,'material',3,1),
 (10003,'10.003','Caño PPR agua 25 mm (barra 4 m)','unidad',10,'material',2,1),
 (10004,'10.004','Inodoro con cisterna baja','juego',10,'material',15,1),
 (10005,'10.005','Lavatorio con pedestal','unidad',10,'material',10,1),
 (10006,'10.006','Grifería monocomando para ducha','unidad',10,'material',3,1),
 (10007,'10.007','Registro cloacal 40x40 con tapa','unidad',10,'material',5,1),
 (10008,'10.008','Boca sanitaria instalada','unidad',10,'mano_obra',0,1),
 (11001,'11.001','Pintura látex interior (balde 20 L)','balde',11,'material',8,1),
 (11002,'11.002','Pintura látex exterior (balde 20 L)','balde',11,'material',8,1),
 (11003,'11.003','Esmalte sintético (galón 3,6 L)','galón',11,'material',3,1),
 (11004,'11.004','Sellador fijador (balde 20 L)','balde',11,'material',8,1),
 (11005,'11.005','Pintura aplicada sobre muro (2 manos)','m²',11,'mano_obra',0,1),
 (12001,'12.001','Capataz de obra','jornal',12,'mano_obra',0,1),
 (12002,'12.002','Oficial albañil','jornal',12,'mano_obra',0,1),
 (12003,'12.003','Medio oficial','jornal',12,'mano_obra',0,1),
 (12004,'12.004','Peón','jornal',12,'mano_obra',0,1),
 (12005,'12.005','Oficial electricista','jornal',12,'mano_obra',0,1),
 (12006,'12.006','Oficial plomero','jornal',12,'mano_obra',0,1),
 (12007,'12.007','Oficial pintor','jornal',12,'mano_obra',0,1),
 (12008,'12.008','Carpintero de obra','jornal',12,'mano_obra',0,1),
 (12009,'12.009','Armador de hierro','jornal',12,'mano_obra',0,1),
 (13001,'13.001','Flete urbano camión volquete 6 m³','viaje',13,'logistica',0,1),
 (13002,'13.002','Flete interurbano camión 10 t','km',13,'logistica',0,1),
 (13003,'13.003','Camión con hidrogrúa','hora',13,'logistica',0,1),
 (13004,'13.004','Mixer: traslado fuera de radio','km',13,'logistica',0,1),
 (13005,'13.005','Descarga manual de mercadería','hora',13,'logistica',0,1),
 (13006,'13.006','Alquiler andamio metálico','módulo·mes',13,'logistica',0,1),
 (13007,'13.007','Alquiler vibrador de hormigón','día',13,'logistica',0,1),
 (13008,'13.008','Alquiler hormigonera 320 L','día',13,'logistica',0,1);

-- ── Fuentes ──────────────────────────────────────────────────────────────────
INSERT OR IGNORE INTO fuentes (id, nombre, url, tipo, distrito_id, config, auto_publicar, activa) VALUES
 (1,'Carga manual',NULL,'manual',NULL,NULL,1,1),
 (2,'Referencias oficiales (INE / MOPC)',NULL,'oficial',NULL,NULL,1,1),
 (3,'Demo catálogo JSON','https://ejemplo.com.py/catalogo.json','scraper',1,
  '{"formato":"json","url":"https://ejemplo.com.py/catalogo.json","rutaLista":"productos","campoNombre":"nombre","campoPrecio":"precio","campoSku":"sku"}',0,0);

-- ── Precios: referencia nacional, semana 2026-08-03 ─────────────────────────
WITH v(id, p) AS (VALUES
 (1001,12000),(1002,8000),(1003,55000),(1004,380000),(1005,45000),
 (2001,220000),(2002,620000),(2003,160000),
 (3001,55000),(3002,52000),(3003,120000),(3004,100000),(3005,260000),(3006,265000),
 (3007,8800),(3008,8500),(3009,8400),(3010,8300),(3011,12000),(3012,13000),
 (3013,38000),(3014,750000),(3015,790000),(3016,22000),
 (4001,1100),(4002,2600),(4003,2900),(4004,7500),(4005,32000),(4006,65000),
 (5001,55000),(5002,78000),(5003,3200),(5004,4500),(5005,48000),(5006,42000),(5007,18000),
 (6001,42000),(6002,55000),(6003,52000),(6004,95000),(6005,42000),(6006,9000),
 (7001,48000),(7002,32000),(7003,58000),(7004,15000),(7005,62000),
 (8001,480000),(8002,1450000),(8003,950000),(8004,3800000),(8005,180000),
 (9001,260000),(9002,420000),(9003,45000),(9004,35000),(9005,38000),(9006,220000),(9007,85000),(9008,90000),
 (10001,95000),(10002,60000),(10003,38000),(10004,750000),(10005,420000),(10006,380000),(10007,120000),(10008,110000),
 (11001,480000),(11002,560000),(11003,165000),(11004,280000),(11005,22000),
 (12001,250000),(12002,180000),(12003,140000),(12004,110000),(12005,200000),
 (12006,200000),(12007,170000),(12008,190000),(12009,185000),
 (13001,350000),(13002,8000),(13003,450000),(13004,15000),(13005,50000),
 (13006,90000),(13007,120000),(13008,150000)
)
INSERT OR IGNORE INTO precios (item_id, distrito_id, precio_gs, fecha_semana, fuente_id, estado, creado_el)
SELECT v.id, NULL, v.p, '2026-08-03', 1, 'manual', '2026-08-03T00:00:00.000Z' FROM v;

-- Semana anterior (2026-07-27) para mostrar variación semanal en algunos ítems.
INSERT OR IGNORE INTO precios (item_id, distrito_id, precio_gs, fecha_semana, fuente_id, estado, creado_el) VALUES
 (3001,NULL,54000,'2026-07-27',1,'manual','2026-07-27T00:00:00.000Z'),
 (3003,NULL,118000,'2026-07-27',1,'manual','2026-07-27T00:00:00.000Z'),
 (3008,NULL,8700,'2026-07-27',1,'manual','2026-07-27T00:00:00.000Z'),
 (4001,NULL,1050,'2026-07-27',1,'manual','2026-07-27T00:00:00.000Z'),
 (12002,NULL,180000,'2026-07-27',1,'manual','2026-07-27T00:00:00.000Z');

-- Precios regionales de muestra: el cemento cuesta menos en la zona de producción
-- (Vallemí) y más lejos de ella (Encarnación).
INSERT OR IGNORE INTO precios (item_id, distrito_id, precio_gs, fecha_semana, fuente_id, estado, creado_el) VALUES
 (3001,19,50000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),  -- San Lázaro (Vallemí)
 (3001,30,60000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),  -- Encarnación
 (3001,1,55000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),   -- Asunción
 (3001,37,57000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),  -- Ciudad del Este
 (3001,1,54500,'2026-07-27',1,'manual','2026-07-27T00:00:00.000Z'),   -- Asunción, semana previa
 (4001,24,950,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),    -- Ladrillo en Tobatí (producción)
 (4001,1,1100,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),
 (3003,1,120000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),
 (3003,30,135000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),
 (12002,1,180000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),
 (12002,30,165000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z'),
 (12002,37,175000,'2026-08-03',1,'manual','2026-08-03T00:00:00.000Z');

-- ── Proveedores de muestra (directorio beta) ─────────────────────────────────
INSERT OR IGNORE INTO proveedores (id, nombre, tipo, distrito_id, telefono, web, direccion, descripcion, estado, creado_el) VALUES
 (1,'Corralón San Cayetano','insumos',2,'+595 21 000 001',NULL,'Ruta Mcal. Estigarribia km 12','Áridos, ladrillos y cemento con flete propio.','activo','2026-08-03T00:00:00.000Z'),
 (2,'Ferretería Industrial CDE','casa_comercial',37,'+595 61 000 002',NULL,'Av. Monseñor Rodríguez 1500','Hierros, chapas y herramientas. Venta mayorista.','activo','2026-08-03T00:00:00.000Z'),
 (3,'Cerámica Tobatí Hnos.','insumos',24,'+595 516 000 003',NULL,'Zona industrial Tobatí','Ladrillos comunes, prensados y tejas de producción propia.','activo','2026-08-03T00:00:00.000Z'),
 (4,'Electricidad Total','casa_comercial',1,'+595 21 000 004',NULL,'Avda. Eusebio Ayala 2300','Materiales eléctricos y tableros.','activo','2026-08-03T00:00:00.000Z'),
 (5,'Constructora y Servicios del Sur','servicios',30,'+595 71 000 005',NULL,'Encarnación centro','Cuadrillas de albañilería, hormigón llaneado y techados.','activo','2026-08-03T00:00:00.000Z'),
 (6,'Fletes El Rápido','servicios',2,'+595 981 000 006',NULL,'San Lorenzo','Volquetes 6 m³ y camión con hidrogrúa. Todo Central.','activo','2026-08-03T00:00:00.000Z');

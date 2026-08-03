# PreciosPY — Precios de la construcción del Paraguay

Plataforma web de precios de construcción del mercado paraguayo: **materiales, mano de
obra y logística**, organizados en rubros (estructura propia inspirada en la organización
del TCPO, adaptada al mercado local) y **regionalizados por distrito**. Los precios se
actualizan semanalmente de forma automática. Acceso por suscripción (USD 1/mes o
USD 10/año) vía **Pagopar**. Incluye un directorio gratuito de **proveedores con
calificaciones** tipo Google.

## Stack

- [Astro](https://astro.build) (SSR) sobre **Cloudflare Workers** (`@astrojs/cloudflare`)
- **Cloudflare D1** (SQLite) + [Drizzle ORM](https://orm.drizzle.team)
- **Cron Triggers** de Cloudflare: scraping semanal (lunes) + recordatorios diarios
- Tailwind CSS v4 · Autenticación propia (PBKDF2 + sesiones en D1) · Pagopar API

## Funcionalidades

- **Tabla de precios por distrito** con fallback en cascada: precio directo del distrito →
  precio departamental → referencia nacional + ajuste logístico por distancia al centro de
  oferta más cercano (Asunción, CDE, Encarnación, Vallemí, Villa Hayes, Tobatí). La UI
  siempre etiqueta el origen: `directo` / `depto.` / `estimado` / `nacional`.
- **Paywall**: muestra gratuita de 10 ítems; tabla completa (90+ ítems, 13 rubros, variación
  semanal) para suscriptores.
- **Pagos Pagopar**: checkout + webhook de confirmación. En sandbox sin credenciales hay un
  simulador local (`/api/pagopar/simular`) para probar el flujo completo.
- **Scraper semanal** (cron lunes): fetchers configurables por fuente (JSON/HTML por regex),
  mapeo producto→ítem, detección de outliers (>30 % va a revisión), recálculo de la
  referencia nacional (mediana de distritos).
- **Panel admin** (`/admin`): cola de revisión de borradores, carga manual, import CSV con
  distrito, mapa de cobertura por distrito, gestión de fuentes, aprobación de proveedores y
  moderación de reseñas.
- **Directorio de proveedores** (beta, gratuito): calificación 1–5 estrellas + reseña
  (una por usuario, editable), sugerencias de la comunidad con aprobación.

## Desarrollo local

```bash
npm install
npm run db:migrate:local   # crea el schema en D1 local
npm run db:seed:local      # rubros, ítems, distritos y precios iniciales
npm run build
npm run preview            # wrangler dev en http://localhost:8788
```

Para probar el cron localmente: `npx wrangler dev --test-scheduled` y luego
`curl "http://localhost:8788/__scheduled?cron=0+10+*+*+1"`.

El primer usuario admin: registrate con un email listado en `ADMIN_EMAILS` (wrangler.jsonc).

## Deploy a Cloudflare

1. `npx wrangler d1 create precios-py` → copiar el `database_id` en `wrangler.jsonc`.
2. `npm run db:migrate:remote && npm run db:seed:remote`
3. Secrets de Pagopar (cuando tengas el alta de comercio):
   `npx wrangler secret put PAGOPAR_PUBLIC_KEY` y `npx wrangler secret put PAGOPAR_PRIVATE_KEY`,
   y cambiar `PAGOPAR_AMBIENTE` a `"produccion"`. Configurar la URL del webhook en el panel
   de Pagopar: `https://<tu-dominio>/api/pagopar/webhook`.
4. Ajustar `SITE_URL` y `TIPO_CAMBIO_GS` en `wrangler.jsonc`.
5. `npm run deploy`

## Pendientes conocidos

- Alta de comercio en Pagopar (requiere RUC); verificar los nombres de campos del cliente
  (`src/lib/pagopar.ts`) contra el sandbox real al recibir credenciales.
- Conectar fuentes de scraping reales (ferreterías con catálogo público) desde
  `/admin/fuentes` y mapear productos a ítems (`mapeo_fuente_item`).
- Envío de emails de recordatorio de renovación (hook listo en `src/scraper/index.ts`).
- Completar el listado de distritos (hoy: 49 principales) y densificar precios por distrito.

## Nota legal sobre datos

Los precios se relevan de fuentes públicas propias y carga manual. **No** se copian
contenidos de publicaciones con derechos de autor (Mandu'a, TCPO/PINI); la codificación de
rubros es propia.

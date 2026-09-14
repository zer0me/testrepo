import type { SSRManifest } from 'astro';
import { App } from 'astro/app';
import { handle } from '@astrojs/cloudflare/handler';
import { correrActualizacionSemanal, correrRecordatorios } from './scraper';

// Entry point del Worker: sirve la app Astro y agrega el handler `scheduled`
// para los Cron Triggers definidos en wrangler.jsonc.
export function createExports(manifest: SSRManifest) {
  const app = new App(manifest);
  return {
    default: {
      async fetch(request: Request, env: Env, ctx: ExecutionContext) {
        return handle(manifest, app, request, env, ctx);
      },
      async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
        if (controller.cron === '0 10 * * 1') {
          // Lunes: actualización semanal de precios.
          ctx.waitUntil(
            correrActualizacionSemanal(env).then((r) =>
              console.log(
                `Scraping semanal: ${r.fuentesOk} fuentes OK, ${r.fuentesError} con error, ` +
                  `${r.preciosPublicados} publicados, ${r.preciosEnRevision} en revisión.`,
                r.errores
              )
            )
          );
        } else {
          // Diario: vencimientos y recordatorios de renovación.
          ctx.waitUntil(
            correrRecordatorios(env).then((r) =>
              console.log(`Suscripciones: ${r.vencidas} vencidas, ${r.porRecordar} recordatorios.`)
            )
          );
        }
      },
    },
  };
}

/// <reference types="astro/client" />

type Runtime = import('@astrojs/cloudflare').Runtime<Env>;

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  TIPO_CAMBIO_GS: string;
  ADMIN_EMAILS: string;
  PAGOPAR_AMBIENTE: string;
  SITE_URL: string;
  PAGOPAR_PUBLIC_KEY?: string;
  PAGOPAR_PRIVATE_KEY?: string;
}

declare namespace App {
  interface Locals extends Runtime {
    usuario: import('./lib/tipos').Usuario | null;
    esAdmin: boolean;
    suscripcion: import('./lib/tipos').Suscripcion | null;
    distritoId: number | null;
  }
}

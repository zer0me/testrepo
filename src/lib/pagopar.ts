// Cliente mínimo de Pagopar (https://www.pagopar.com — desarrolladores.pagopar.com).
// NOTA: los nombres de campos siguen la API pública 1.1 de Pagopar; verificar contra
// el sandbox al cargar las credenciales reales (PAGOPAR_PUBLIC_KEY / PAGOPAR_PRIVATE_KEY).

export interface PagoparEnv {
  PAGOPAR_PUBLIC_KEY?: string;
  PAGOPAR_PRIVATE_KEY?: string;
  PAGOPAR_AMBIENTE?: string; // "sandbox" | "produccion"
  SITE_URL?: string;
}

const API_BASE = 'https://api.pagopar.com/api';

async function sha1Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function pagoparConfigurado(env: PagoparEnv): boolean {
  return Boolean(env.PAGOPAR_PUBLIC_KEY && env.PAGOPAR_PRIVATE_KEY);
}

export interface PedidoPagopar {
  idPedidoComercio: number; // id interno (pagos.id)
  montoGs: number;
  descripcion: string;
  comprador: { nombre: string; email: string };
}

export interface RespuestaIniciarPedido {
  ok: boolean;
  hashPedido?: string;
  urlPago?: string;
  error?: string;
}

/** Crea el pedido en Pagopar y devuelve la URL de checkout. */
export async function iniciarPedido(env: PagoparEnv, pedido: PedidoPagopar): Promise<RespuestaIniciarPedido> {
  if (!pagoparConfigurado(env)) {
    return { ok: false, error: 'Pagopar no está configurado (faltan credenciales).' };
  }
  const montoTotal = pedido.montoGs.toFixed(2);
  const token = await sha1Hex(`${env.PAGOPAR_PRIVATE_KEY}${pedido.idPedidoComercio}${montoTotal}`);
  const fechaMaxima = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 19).replace('T', ' ');

  const body = {
    token,
    comprador: {
      ruc: '',
      email: pedido.comprador.email,
      ciudad: null,
      nombre: pedido.comprador.nombre,
      telefono: '',
      direccion: '',
      documento: '',
      coordenadas: '',
      razon_social: '',
      tipo_documento: 'CI',
      direccion_referencia: null,
    },
    public_key: env.PAGOPAR_PUBLIC_KEY,
    monto_total: montoTotal,
    tipo_pedido: 'VENTA-COMERCIO',
    compras_items: [
      {
        ciudad: '1',
        nombre: pedido.descripcion,
        cantidad: 1,
        categoria: '909', // servicios
        public_key: env.PAGOPAR_PUBLIC_KEY,
        url_imagen: '',
        descripcion: pedido.descripcion,
        id_producto: pedido.idPedidoComercio,
        precio_total: montoTotal,
        vendedor_telefono: '',
        vendedor_direccion: '',
        vendedor_direccion_referencia: '',
        vendedor_direccion_coordenadas: '',
      },
    ],
    fecha_maxima_pago: fechaMaxima,
    id_pedido_comercio: pedido.idPedidoComercio,
    descripcion_resumen: pedido.descripcion,
    forma_pago: 9, // 9 = todas las habilitadas del comercio
  };

  try {
    const res = await fetch(`${API_BASE}/comercios/1.1/iniciar-transaccion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { respuesta: boolean; resultado: Array<{ data: string }> | string };
    if (!data.respuesta || typeof data.resultado === 'string') {
      return { ok: false, error: typeof data.resultado === 'string' ? data.resultado : 'Error de Pagopar' };
    }
    const hashPedido = data.resultado[0]?.data;
    if (!hashPedido) return { ok: false, error: 'Pagopar no devolvió hash de pedido' };
    return { ok: true, hashPedido, urlPago: `https://www.pagopar.com/pagos/${hashPedido}` };
  } catch (e) {
    return { ok: false, error: `No se pudo contactar a Pagopar: ${(e as Error).message}` };
  }
}

export interface WebhookPagopar {
  hash_pedido: string;
  pagado: boolean;
  numero_comprobante_interno?: string;
  forma_pago?: string;
  fecha_pago?: string;
  token?: string;
}

/**
 * Parsea y valida el webhook de confirmación de pago.
 * Pagopar envía `resultado: [{...}]` y espera que el endpoint responda ese mismo
 * `resultado` en JSON para confirmar la recepción.
 */
export async function parsearWebhook(env: PagoparEnv, payload: unknown): Promise<WebhookPagopar | null> {
  const resultado = (payload as { resultado?: WebhookPagopar[] })?.resultado?.[0] ?? (payload as WebhookPagopar);
  if (!resultado?.hash_pedido) return null;
  // Validación del token del webhook: sha1(private_key + hash_pedido)
  if (resultado.token && env.PAGOPAR_PRIVATE_KEY) {
    const esperado = await sha1Hex(`${env.PAGOPAR_PRIVATE_KEY}${resultado.hash_pedido}`);
    if (resultado.token !== esperado) return null;
  }
  return resultado;
}

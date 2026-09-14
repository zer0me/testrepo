// Parser del CSV exportado de la Planilla de Mano de Obra Calificada.
// Módulo puro (sin dependencias) para poder probarlo aislado.

export interface FilaMO {
  rubro: string;
  nombre: string;
  celular: string;
  correo: string;
  ciudad: string;
  todoElPais: boolean;
  referencia: string;
}

/** Parser CSV mínimo con soporte de comillas y saltos de línea dentro de celdas. */
export function parsearCsv(texto: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [], celda = '', enComillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enComillas) {
      if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
      else if (c === '"') enComillas = false;
      else celda += c;
    } else if (c === '"') enComillas = true;
    else if (c === ',') { fila.push(celda); celda = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(celda); filas.push(fila); fila = []; celda = '';
    } else celda += c;
  }
  if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
  return filas;
}

/**
 * Extrae las filas de contactos del CSV de la planilla (encabezado
 * RUBRO / NOMBRE MO / CELULAR / …). Devuelve null si el encabezado no aparece
 * (gid equivocado o formato cambiado).
 */
export function extraerFilasMO(csv: string): FilaMO[] | null {
  const filas = parsearCsv(csv);
  const iEncabezado = filas.findIndex(
    (f) => f.some((c) => c.trim().toUpperCase() === 'RUBRO') && f.some((c) => c.trim().toUpperCase().startsWith('NOMBRE'))
  );
  if (iEncabezado < 0) return null;

  const enc = filas[iEncabezado]!.map((c) => c.trim().toUpperCase());
  const col = (nombre: string) => enc.findIndex((c) => c.startsWith(nombre));
  const iRubro = col('RUBRO'), iNombre = col('NOMBRE'), iCel = col('CELULAR'), iCorreo = col('CORREO');
  const iCiudad = col('CIUDAD'), iPais = col('TODO EL PA'), iRef = col('REFERENCIA');

  const contactos: FilaMO[] = [];
  for (const f of filas.slice(iEncabezado + 1)) {
    const nombre = (f[iNombre] ?? '').trim();
    const rubro = (f[iRubro] ?? '').trim();
    if (!nombre || !rubro) continue; // filas vacías o rubros sin contacto cargado
    contactos.push({
      rubro,
      nombre,
      celular: (f[iCel] ?? '').trim(),
      correo: iCorreo >= 0 ? (f[iCorreo] ?? '').trim() : '',
      ciudad: (f[iCiudad] ?? '').trim(),
      todoElPais: (f[iPais] ?? '').toUpperCase().includes('TODO EL PA'),
      referencia: iRef >= 0 ? (f[iRef] ?? '').trim() : '',
    });
  }
  return contactos;
}

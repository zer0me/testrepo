import { eq, lt } from 'drizzle-orm';
import type { Db } from '../db';
import { schema } from '../db';
import { ahora } from './util';

// Autenticación propia y liviana para Workers: PBKDF2 (WebCrypto) + sesiones en D1.
// Sin dependencias externas; el token viaja en cookie httpOnly y en D1 se guarda su hash.

const PBKDF2_ITERACIONES = 100_000;
const SESION_DIAS = 30;
export const COOKIE_SESION = 'sesion';

function bufToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBuf(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function pbkdf2(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: PBKDF2_ITERACIONES },
    key,
    256
  );
  return bufToHex(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt);
  return `${bufToHex(salt.buffer)}:${hash}`;
}

export async function verificarPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hash] = stored.split(':');
  if (!saltHex || !hash) return false;
  const calc = await pbkdf2(password, hexToBuf(saltHex));
  return calc === hash;
}

async function sha256Hex(s: string): Promise<string> {
  return bufToHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}

export async function crearSesion(db: Db, usuarioId: number): Promise<{ token: string; expiraEl: string }> {
  const token = bufToHex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const expiraEl = new Date(Date.now() + SESION_DIAS * 86400_000).toISOString();
  await db.insert(schema.sesiones).values({ id: await sha256Hex(token), usuarioId, expiraEl });
  return { token, expiraEl };
}

export async function validarSesion(db: Db, token: string) {
  const id = await sha256Hex(token);
  const fila = await db
    .select({ sesion: schema.sesiones, usuario: schema.usuarios })
    .from(schema.sesiones)
    .innerJoin(schema.usuarios, eq(schema.sesiones.usuarioId, schema.usuarios.id))
    .where(eq(schema.sesiones.id, id))
    .get();
  if (!fila) return null;
  if (fila.sesion.expiraEl < ahora()) {
    await db.delete(schema.sesiones).where(eq(schema.sesiones.id, id));
    return null;
  }
  return fila.usuario;
}

export async function cerrarSesion(db: Db, token: string): Promise<void> {
  await db.delete(schema.sesiones).where(eq(schema.sesiones.id, await sha256Hex(token)));
}

export async function limpiarSesionesVencidas(db: Db): Promise<void> {
  await db.delete(schema.sesiones).where(lt(schema.sesiones.expiraEl, ahora()));
}

export function cookieSesion(token: string, expiraEl: string, secure: boolean): string {
  return `${COOKIE_SESION}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${new Date(expiraEl).toUTCString()}${secure ? '; Secure' : ''}`;
}

export function cookieBorrarSesion(): string {
  return `${COOKIE_SESION}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function esAdmin(email: string, rol: string, adminEmails: string | undefined): boolean {
  if (rol === 'admin') return true;
  return (adminEmails ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

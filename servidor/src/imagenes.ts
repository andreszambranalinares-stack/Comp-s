// Imágenes de las teclas. Llegan ya recortadas en cuadrado desde la tablet y aquí se normalizan:
// 512 px, WebP, sin metadatos. Así también se descarta cualquier contenido que no sea una imagen.
import sharp from 'sharp';

export const LADO = 512;
export const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export type ResultadoImagen = { ok: true; datos: Buffer; tipo: string; animada: boolean } | { ok: false; error: string };

// Los GIF animados se guardan como WebP animado (ficha 12). Más pequeños, para que la tablet no sufra.
export const LADO_ANIMADA = 256;
const MAX_FOTOGRAMAS = 200;

/** Dirección de una imagen guardada. Las animadas llevan «?anim» para que el panel sepa cuáles limitar. */
export const urlImagen = (id: string, animada: boolean): string => `/api/imagenes/${id}${animada ? '?anim' : ''}`;
export const RE_URL_IMAGEN = /^\/api\/imagenes\/([0-9a-f]{64})(\?anim)?$/;

/** Primer fotograma de una imagen animada, para las teclas que no se animan. */
export async function primerFotograma(datos: Buffer): Promise<Buffer> {
  return sharp(datos).webp({ quality: 86 }).toBuffer();
}

export async function procesarImagen(dataUrl: string): Promise<ResultadoImagen> {
  const m = /^data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || !TIPOS.has(m[1]!)) return { ok: false, error: 'Ese formato no vale. Usa PNG, JPG, WebP o GIF.' };
  return procesarBuffer(Buffer.from(m[2]!, 'base64'));
}

/** Normaliza una imagen ya en binario (p. ej., dentro de un .zip importado). */
export async function procesarBuffer(bruto: Buffer): Promise<ResultadoImagen> {
  if (bruto.length > MAX_BYTES) return { ok: false, error: 'La imagen pesa más de 5 MB. Elige una más ligera.' };
  try {
    const meta = await sharp(bruto, { limitInputPixels: 40_000_000 }).metadata();
    if ((meta.pages ?? 1) > 1 && (meta.pages ?? 1) <= MAX_FOTOGRAMAS) {
      const datos = await sharp(bruto, { animated: true, limitInputPixels: 40_000_000 })
        .resize(LADO_ANIMADA, LADO_ANIMADA, { fit: 'cover' })
        .webp({ quality: 80, loop: 0 })
        .toBuffer();
      return { ok: true, datos, tipo: 'image/webp', animada: true };
    }
    const datos = await sharp(bruto, { limitInputPixels: 40_000_000 })
      .resize(LADO, LADO, { fit: 'cover' })
      .webp({ quality: 86 })
      .toBuffer();
    return { ok: true, datos, tipo: 'image/webp', animada: false };
  } catch {
    return { ok: false, error: 'No se pudo leer la imagen. Prueba con otro archivo.' };
  }
}

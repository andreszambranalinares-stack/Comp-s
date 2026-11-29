// Imágenes de las teclas. Llegan ya recortadas en cuadrado desde la tablet y aquí se normalizan:
// 512 px, WebP, sin metadatos. Así también se descarta cualquier contenido que no sea una imagen.
import sharp from 'sharp';

export const LADO = 512;
export const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export type ResultadoImagen = { ok: true; datos: Buffer; tipo: string } | { ok: false; error: string };

export async function procesarImagen(dataUrl: string): Promise<ResultadoImagen> {
  const m = /^data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || !TIPOS.has(m[1]!)) return { ok: false, error: 'Ese formato no vale. Usa PNG, JPG, WebP o GIF.' };
  return procesarBuffer(Buffer.from(m[2]!, 'base64'));
}

/** Normaliza una imagen ya en binario (p. ej., dentro de un .zip importado). */
export async function procesarBuffer(bruto: Buffer): Promise<ResultadoImagen> {
  if (bruto.length > MAX_BYTES) return { ok: false, error: 'La imagen pesa más de 5 MB. Elige una más ligera.' };
  try {
    const datos = await sharp(bruto, { limitInputPixels: 40_000_000 })
      .resize(LADO, LADO, { fit: 'cover' })
      .webp({ quality: 86 })
      .toBuffer();
    return { ok: true, datos, tipo: 'image/webp' };
  } catch {
    return { ok: false, error: 'No se pudo leer la imagen. Prueba con otro archivo.' };
  }
}

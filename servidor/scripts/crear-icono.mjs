// Crea recursos/compas.ico a partir del logo: un ICO con imágenes PNG de 16 a 256 px (Windows Vista o posterior).
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tamanos = [16, 24, 32, 48, 64, 128, 256];
const pngs = await Promise.all(tamanos.map(t => sharp(join(raiz, 'recursos', 'logo-512.png')).resize(t, t).png().toBuffer()));
const cabecera = Buffer.alloc(6 + 16 * pngs.length);
cabecera.writeUInt16LE(0, 0); cabecera.writeUInt16LE(1, 2); cabecera.writeUInt16LE(pngs.length, 4);
let desplazamiento = cabecera.length;
pngs.forEach((png, i) => {
  const o = 6 + 16 * i, t = tamanos[i];
  cabecera.writeUInt8(t === 256 ? 0 : t, o); cabecera.writeUInt8(t === 256 ? 0 : t, o + 1);
  cabecera.writeUInt8(0, o + 2); cabecera.writeUInt8(0, o + 3);
  cabecera.writeUInt16LE(1, o + 4); cabecera.writeUInt16LE(32, o + 6);
  cabecera.writeUInt32LE(png.length, o + 8); cabecera.writeUInt32LE(desplazamiento, o + 12);
  desplazamiento += png.length;
});
writeFileSync(join(raiz, 'recursos', 'compas.ico'), Buffer.concat([cabecera, ...pngs]));
console.log('recursos/compas.ico creado');

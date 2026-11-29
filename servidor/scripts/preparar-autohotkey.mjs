// Descarga AutoHotkey v2 portátil (oficial, GitHub) en herramientas/autohotkey y comprueba su SHA-256.
// Uso: npm run preparar. No instala nada en Windows.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '2.0.32';
const SHA256 = '384a4c125e8d7b5b77ddbd5a593ec761d3e9e96e97a95931cf56e9a077fda114';
const URL = `https://github.com/AutoHotkey/AutoHotkey/releases/download/v${VERSION}/AutoHotkey_${VERSION}.zip`;

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const destino = join(raiz, 'herramientas', 'autohotkey');
const exe = join(destino, 'AutoHotkey64.exe');
if (existsSync(exe)) { console.log(`AutoHotkey ya está en ${exe}`); process.exit(0); }

const res = await fetch(URL);
if (!res.ok) throw new Error(`No se pudo descargar AutoHotkey (${res.status})`);
const zip = Buffer.from(await res.arrayBuffer());
const hash = createHash('sha256').update(zip).digest('hex');
if (hash !== SHA256) throw new Error(`La descarga no coincide con la versión oficial (${hash})`);

mkdirSync(destino, { recursive: true });
const rutaZip = join(destino, 'autohotkey.zip');
writeFileSync(rutaZip, zip);
// El tar de Windows 10 descomprime zip. Se usa el del sistema (otro tar, como el de Git, no entiende «Z:»).
const tar = join(process.env.SystemRoot ?? 'C:\Windows', 'System32', 'tar.exe');
execFileSync(tar, ['-xf', 'autohotkey.zip', 'AutoHotkey64.exe', 'license.txt'], { cwd: destino });
console.log(`AutoHotkey ${VERSION} listo en ${exe}`);

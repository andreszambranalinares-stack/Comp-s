// Prepara el paquete de instalación para Windows: dist/Compás/ y dist/Compás-<versión>.zip
// Incluye Node portátil (oficial, SHA-256 comprobado), AutoHotkey, el servidor con sus dependencias
// de producción y los scripts de instalar y desinstalar. Uso: npm run paquete
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const NODE = { version: '24.18.0', sha256: '0ae68406b42d7725661da979b1403ec9926da205c6770827f33aac9d8f26e821' };

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'));
const dist = join(raiz, 'dist');
const destino = join(dist, 'Compás');
const tar = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
const paso = t => console.log(`· ${t}`);

if (!existsSync(join(raiz, 'herramientas', 'autohotkey', 'AutoHotkey64.exe'))) {
  console.error('Falta AutoHotkey: ejecuta antes «npm run preparar».');
  process.exit(1);
}

paso('Limpiando dist/');
rmSync(dist, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });

// ---------- Node portátil ----------
const cache = join(raiz, 'herramientas', 'node');
const zipNode = join(cache, `node-v${NODE.version}-win-x64.zip`);
if (!existsSync(zipNode)) {
  paso(`Descargando Node ${NODE.version}`);
  mkdirSync(cache, { recursive: true });
  const res = await fetch(`https://nodejs.org/dist/v${NODE.version}/node-v${NODE.version}-win-x64.zip`);
  if (!res.ok) throw new Error(`No se pudo descargar Node (${res.status})`);
  writeFileSync(zipNode, Buffer.from(await res.arrayBuffer()));
}
const hash = createHash('sha256').update(readFileSync(zipNode)).digest('hex');
if (hash !== NODE.sha256) { rmSync(zipNode); throw new Error(`Node descargado no coincide con el oficial (${hash})`); }
paso('Node comprobado (SHA-256 oficial)');
mkdirSync(join(destino, 'node'));
execFileSync(tar, ['-xf', zipNode, '--strip-components=1', `node-v${NODE.version}-win-x64/node.exe`, `node-v${NODE.version}-win-x64/LICENSE`], { cwd: join(destino, 'node') });

// ---------- aplicación ----------
paso('Copiando Compás');
for (const c of ['servidor/src', 'servidor/web', 'servidor/ayudante', 'servidor/scripts', 'recursos']) {
  cpSync(join(raiz, c), join(destino, c), { recursive: true });
}
for (const f of ['package.json', 'package-lock.json', 'README.md']) cpSync(join(raiz, f), join(destino, f));
cpSync(join(raiz, 'herramientas', 'autohotkey'), join(destino, 'herramientas', 'autohotkey'), { recursive: true, filter: f => !f.endsWith('.zip') });

paso('Instalando dependencias de producción');
// npm se lanza con el mismo Node que ejecuta este script (npm_execpath lo pone «npm run»): sin shell.
if (!process.env.npm_execpath) throw new Error('Ejecuta esto con «npm run paquete».');
execFileSync(process.execPath, [process.env.npm_execpath, 'ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: destino, stdio: 'inherit' });

// De los paquetes de iconos solo hacen falta los SVG y sus datos (servidor/src/iconos.ts). El resto pesa ~70 MB.
paso('Recortando los paquetes de iconos');
const dejar = { 'lucide-static': ['icons', 'tags.json', 'package.json', 'LICENSE'], 'simple-icons': ['icons', 'data', 'package.json', 'LICENSE.md', 'DISCLAIMER.md'] };
for (const [p, quedan] of Object.entries(dejar)) {
  const carpeta = join(destino, 'node_modules', p);
  for (const f of readdirSync(carpeta)) if (!quedan.includes(f)) rmSync(join(carpeta, f), { recursive: true, force: true });
}
rmSync(join(destino, 'node_modules', 'simple-icons', 'data', 'simple-icons.d.ts'), { force: true });

// ---------- instalar y desinstalar ----------
paso('Añadiendo instalador');
for (const f of ['instalar.ps1', 'desinstalar.ps1', 'Instalar Compás.cmd', 'LEEME.txt']) {
  cpSync(join(raiz, 'servidor', 'instalador', f), join(destino, f));
}
// Dónde están los datos de desarrollo, por si se quieren llevar a la instalación (no se copian aquí).
// Con --publico (paquete para Releases) no se incluye: es una ruta de este PC.
const publico = process.argv.includes('--publico');
if (!publico) writeFileSync(join(destino, 'origen-datos.txt'), join(raiz, 'datos-dev'));
writeFileSync(join(destino, 'version.txt'), version);

paso('Comprimiendo');
// GitHub cambia los caracteres no ASCII del nombre de los archivos subidos: el público va sin tilde.
const zip = join(dist, publico ? `Compas-${version}-windows-x64.zip` : `Compás-${version}.zip`);
execFileSync(tar, ['-a', '-c', '-f', zip, 'Compás'], { cwd: dist });
console.log(`\nListo: ${zip}\nPara instalar: abre dist\\Compás y haz doble clic en «Instalar Compás.cmd».`);

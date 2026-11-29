// Captura del panel a tamaño de tablet (uso manual: node servidor/test/captura.mjs <salida.png>).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
const { prepararCertificados } = await import('../src/certificado.ts');
const { Datos } = await import('../src/datos.ts');
const { Emparejamiento } = await import('../src/emparejamiento.ts');
const { crearApp } = await import('../src/app.ts');
const dir = mkdtempSync(join(tmpdir(), 'compas-cap-'));
const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
const datos = new Datos(join(dir, 'compas.db'));
const emp = new Emparejamiento();
let puerto = 0;
const app = await crearApp({ datos, emparejamiento: emp, sockets: new Map(), ayudante: new (await import('./ayudante-falso.ts')).AyudanteFalso(), abrirWeb: () => {}, autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], hosts: () => [`localhost:${puerto}`] },
  { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
await app.listen({ host: '127.0.0.1', port: 0 }); puerto = app.server.address().port;
const { codigo } = emp.nuevo();
const r = await app.inject({ method: 'POST', url: '/api/emparejar', headers: { host: `localhost:${puerto}`, origin: `https://localhost:${puerto}`, 'x-compas': '1' }, payload: { codigo, nombre: 'Captura' } });
const [name, value] = String(r.headers['set-cookie']).split(';')[0].split('=');
const b = await chromium.launch();
const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1333, height: 800 }, deviceScaleFactor: 1 });
await ctx.addCookies([{ name, value, domain: 'localhost', path: '/', secure: true }]);
const p = await ctx.newPage();
await p.goto(`https://localhost:${puerto}/panel.html`);
await p.locator('.estado.ok').waitFor();
await p.waitForTimeout(400);
await p.screenshot({ path: process.argv[2] });
await b.close(); await app.close(); datos.cerrar();

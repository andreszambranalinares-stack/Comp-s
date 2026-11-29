// Certificados locales. Compás crea su propia autoridad (como hace mkcert) y con ella firma
// el certificado del servidor. La clave de la autoridad nunca sale de la carpeta de datos.
// Si cambia la IP del PC, solo se vuelve a firmar el del servidor: la tablet no tiene que
// instalar nada de nuevo.
import forge from 'node-forge';
import { createHash, X509Certificate } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { asegurarCarpeta } from './config.ts';

const { pki, md } = forge;
const DIA = 24 * 60 * 60 * 1000;
export const AVISO_CADUCIDAD_DIAS = 30;

export interface Certificados {
  clave: string;        // clave privada del servidor (PEM)
  certificado: string;  // certificado del servidor más la autoridad (PEM)
  autoridad: string;    // certificado público de la autoridad (PEM), el que se instala en la tablet
  rutaAutoridad: string;
  huella: string;       // SHA-256 de la autoridad, para comprobarla a ojo en la tablet
  caduca: Date;         // fecha de caducidad del certificado del servidor
}

function serie(): string {
  // Número de serie positivo de 16 bytes.
  return '01' + forge.util.bytesToHex(forge.random.getBytesSync(15));
}

function crearAutoridad(): { clave: string; cert: string } {
  const claves = pki.rsa.generateKeyPair(2048);
  const c = pki.createCertificate();
  c.publicKey = claves.publicKey;
  c.serialNumber = serie();
  c.validity.notBefore = new Date(Date.now() - DIA);
  c.validity.notAfter = new Date(Date.now() + 10 * 365 * DIA);
  const nombre = [{ name: 'commonName', value: 'Compás autoridad local' }, { name: 'organizationName', value: 'Compás' }];
  c.setSubject(nombre);
  c.setIssuer(nombre);
  c.setExtensions([
    { name: 'basicConstraints', cA: true, pathLenConstraint: 0, critical: true },
    { name: 'keyUsage', keyCertSign: true, cRLSign: true, critical: true },
    { name: 'subjectKeyIdentifier' },
  ]);
  c.sign(claves.privateKey, md.sha256.create());
  return { clave: pki.privateKeyToPem(claves.privateKey), cert: pki.certificateToPem(c) };
}

function crearServidor(ca: { clave: string; cert: string }, ips: string[], dns: string[]): { clave: string; cert: string } {
  const caCert = pki.certificateFromPem(ca.cert);
  const caClave = pki.privateKeyFromPem(ca.clave);
  const claves = pki.rsa.generateKeyPair(2048);
  const c = pki.createCertificate();
  c.publicKey = claves.publicKey;
  c.serialNumber = serie();
  c.validity.notBefore = new Date(Date.now() - DIA);
  c.validity.notAfter = new Date(Date.now() + 2 * 365 * DIA);
  c.setSubject([{ name: 'commonName', value: 'Compás' }]);
  c.setIssuer(caCert.subject.attributes);
  c.setExtensions([
    { name: 'basicConstraints', cA: false, critical: true },
    { name: 'keyUsage', digitalSignature: true, keyEncipherment: true, critical: true },
    { name: 'extKeyUsage', serverAuth: true },
    { name: 'subjectAltName', altNames: [...dns.map(value => ({ type: 2, value })), ...ips.map(ip => ({ type: 7, ip }))] },
    { name: 'authorityKeyIdentifier', keyIdentifier: caCert.generateSubjectKeyIdentifier().getBytes() },
  ]);
  c.sign(caClave, md.sha256.create());
  return { clave: pki.privateKeyToPem(claves.privateKey), cert: pki.certificateToPem(c) };
}

/** Comprueba si el certificado actual sirve para estos nombres y no está a punto de caducar. */
function sirve(certPem: string, ips: string[], dns: string[]): boolean {
  const x = new X509Certificate(certPem);
  if (new Date(x.validTo).getTime() - Date.now() < AVISO_CADUCIDAD_DIAS * DIA) return false;
  const san = x.subjectAltName ?? '';
  return ips.every(ip => san.includes(`IP Address:${ip}`)) && dns.every(d => san.includes(`DNS:${d}`));
}

export function huellaSha256(pem: string): string {
  const der = Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
  return createHash('sha256').update(der).digest('hex').toUpperCase().match(/.{2}/g)!.join(':');
}

export function prepararCertificados(datos: string, ips: string[], dns: string[]): Certificados & { regenerado: boolean } {
  const dir = asegurarCarpeta(join(datos, 'certificados'));
  const r = {
    caClave: join(dir, 'autoridad.key.pem'),
    caCert: join(dir, 'compas-autoridad.crt'),
    clave: join(dir, 'servidor.key.pem'),
    cert: join(dir, 'servidor.crt'),
  };

  let ca: { clave: string; cert: string };
  if (existsSync(r.caClave) && existsSync(r.caCert)) {
    ca = { clave: readFileSync(r.caClave, 'utf8'), cert: readFileSync(r.caCert, 'utf8') };
  } else {
    ca = crearAutoridad();
    writeFileSync(r.caClave, ca.clave, { mode: 0o600 });
    writeFileSync(r.caCert, ca.cert);
  }

  let regenerado = false;
  if (!existsSync(r.clave) || !existsSync(r.cert) || !sirve(readFileSync(r.cert, 'utf8'), ips, dns)) {
    const s = crearServidor(ca, ips, dns);
    writeFileSync(r.clave, s.clave, { mode: 0o600 });
    writeFileSync(r.cert, s.cert);
    regenerado = true;
  }

  const cert = readFileSync(r.cert, 'utf8');
  return {
    clave: readFileSync(r.clave, 'utf8'),
    certificado: cert + ca.cert,
    autoridad: ca.cert,
    rutaAutoridad: r.caCert,
    huella: huellaSha256(ca.cert),
    caduca: new Date(new X509Certificate(cert).validTo),
    regenerado,
  };
}

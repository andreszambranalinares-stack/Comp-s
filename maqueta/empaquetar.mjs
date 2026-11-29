// Genera maqueta/index.html, una página autónoma a partir de maqueta/compas.html.
// compas.html es un fragmento (sin <html> ni <head>) para poder publicarlo tal cual;
// index.html le añade la cabecera mínima para abrirlo en cualquier navegador.
// Uso: node maqueta/empaquetar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const fragmento = readFileSync(join(dir, 'compas.html'), 'utf8');
const pagina = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
${fragmento}
`;
writeFileSync(join(dir, 'index.html'), pagina);
console.log('maqueta/index.html generado');

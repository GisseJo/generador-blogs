#!/usr/bin/env node
// Punto de entrada: node generador/construir.js <sitio> [--servir]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErrorDeConstruccion } from './lib/errores.js';
import { leerSitio } from './lib/sitio.js';

const RAIZ_POR_DEFECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function construir({ sitio: id, raiz = RAIZ_POR_DEFECTO }) {
  const sitio = leerSitio(raiz, id);
  return { sitio, avisos: [] };
}

function principal() {
  const args = process.argv.slice(2);
  const id = args.find((a) => !a.startsWith('--'));
  if (!id) {
    console.error('Uso: node generador/construir.js <sitio> [--servir]');
    process.exit(1);
  }
  try {
    const { sitio } = construir({ sitio: id });
    console.log(`Sitio «${sitio.config.nombre}» leído correctamente (${sitio.config.url}).`);
    console.log('Todavía no se generan páginas: eso llega en los pasos siguientes.');
  } catch (e) {
    if (e instanceof ErrorDeConstruccion) {
      console.error('No se publicó nada. Hay que corregir esto:\n');
      for (const p of e.problemas) console.error(`  ${p}`);
      process.exit(1);
    }
    throw e;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal();
}

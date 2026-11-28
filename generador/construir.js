#!/usr/bin/env node
// Punto de entrada: node generador/construir.js <sitio> [--servir]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErrorDeConstruccion } from './lib/errores.js';
import { leerSitio } from './lib/sitio.js';
import { leerEntradas } from './lib/entradas.js';
import { hoyEn, fechaLarga } from './lib/texto.js';

const RAIZ_POR_DEFECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// «hoy» (AAAA-MM-DD) se puede fijar desde afuera para las pruebas.
export function construir({ sitio: id, raiz = RAIZ_POR_DEFECTO, hoy }) {
  const sitio = leerSitio(raiz, id);
  const dia = hoy ?? hoyEn(sitio.config.zona_horaria);
  const entradas = leerEntradas(raiz, id, dia);
  return { sitio, hoy: dia, ...entradas };
}

function principal() {
  const args = process.argv.slice(2);
  const id = args.find((a) => !a.startsWith('--'));
  if (!id) {
    console.error('Uso: node generador/construir.js <sitio> [--servir]');
    process.exit(1);
  }
  try {
    const r = construir({ sitio: id });
    console.log(`Sitio «${r.sitio.config.nombre}», hoy es ${fechaLarga(r.hoy)}.`);
    console.log(`Entradas para publicar: ${r.publicadas.length}`);
    for (const e of r.publicadas) console.log(`  ${e.fecha}  /blog/${e.direccion}/  ${e.titulo}`);
    console.log(`Borradores que no se publican: ${r.borradores.length}`);
    console.log(`Con fecha futura que todavía no se publican: ${r.futuras.length}`);
    for (const e of r.futuras) console.log(`  ${e.fecha}  ${e.titulo}`);
    if (r.avisos.length) {
      console.log('\nAvisos:');
      for (const a of r.avisos) console.log(`  ${a}`);
    }
    console.log('\nTodavía no se generan páginas: eso llega en los pasos siguientes.');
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

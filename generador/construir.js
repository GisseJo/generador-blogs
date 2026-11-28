#!/usr/bin/env node
// Punto de entrada: node generador/construir.js <sitio> [--servir]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErrorDeConstruccion } from './lib/errores.js';
import { leerSitio } from './lib/sitio.js';
import { leerEntradas } from './lib/entradas.js';
import { convertirCuerpo, resumenDesde } from './lib/markdown.js';
import { agruparEtiquetas } from './lib/etiquetas.js';
import { paginaArticulo, paginasDeLista } from './lib/plantillas.js';
import { publicar, existeImagen } from './lib/publicar.js';
import { generarFeed } from './lib/feed.js';
import { servir, vigilar } from './lib/servir.js';
import { hoyEn, fechaLarga } from './lib/texto.js';

const RAIZ_POR_DEFECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Completa cada entrada con su HTML, su resumen y su autora, y junta los avisos.
function prepararEntradas(raiz, sitio, publicadas, avisos) {
  for (const entrada of publicadas) {
    const { html, traiaH1, saltaNiveles } = convertirCuerpo(entrada.cuerpo);
    entrada.html = html;
    entrada.resumenFinal = entrada.resumen || resumenDesde(html);
    entrada.autoraFinal = entrada.autora || sitio.config.autora_por_defecto || null;

    if (traiaH1) {
      avisos.push(`${entrada.archivo}: el cuerpo trae un título de primer nivel (#). Se bajó a segundo nivel; el único h1 es el título de la entrada.`);
    }
    if (saltaNiveles) {
      avisos.push(`${entrada.archivo}: los títulos del cuerpo saltan un nivel (por ejemplo, de ## a ####).`);
    }

    const imagenes = [...html.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
    if (entrada.portada) imagenes.unshift(entrada.portada);
    for (const direccion of new Set(imagenes)) {
      if (existeImagen(raiz, sitio, direccion) === false) {
        avisos.push(`${entrada.archivo}: la imagen ${direccion} no existe.`);
      }
    }
  }
}

// «hoy» (AAAA-MM-DD) se puede fijar desde afuera para las pruebas.
// Con escribir: false valida y genera todo en memoria, sin tocar _publico/.
export function construir({ sitio: id, raiz = RAIZ_POR_DEFECTO, hoy, escribir = true }) {
  const sitio = leerSitio(raiz, id);
  const dia = hoy ?? hoyEn(sitio.config.zona_horaria);
  const { publicadas, borradores, futuras, avisos } = leerEntradas(raiz, id, dia);

  prepararEntradas(raiz, sitio, publicadas, avisos);
  const etiquetas = agruparEtiquetas(publicadas);

  // Todo se genera en memoria antes de escribir: si algo falla, no se publica nada.
  const archivos = new Map();
  publicadas.forEach((entrada, i) => {
    archivos.set(
      `blog/${entrada.direccion}/index.html`,
      paginaArticulo(sitio, entrada, { siguiente: publicadas[i - 1], anterior: publicadas[i + 1] }),
    );
  });

  const { config } = sitio;
  const listas = paginasDeLista(sitio, {
    entradas: publicadas,
    base: '/blog/',
    encabezado: config.titulo_blog,
    tituloPagina: `${config.titulo_blog} · ${config.nombre}`,
    descripcion: config.descripcion_blog,
  });
  for (const [ruta, html] of listas) archivos.set(ruta, html);

  for (const etiqueta of etiquetas) {
    const paginas = paginasDeLista(sitio, {
      entradas: etiqueta.entradas,
      base: `/blog/etiqueta/${etiqueta.direccion}/`,
      encabezado: etiqueta.nombre,
      tituloPagina: `${etiqueta.nombre} · ${config.titulo_blog} · ${config.nombre}`,
      descripcion: `Entradas con la etiqueta «${etiqueta.nombre}».`,
    });
    for (const [ruta, html] of paginas) archivos.set(ruta, html);
  }

  archivos.set('blog/feed.xml', generarFeed(sitio, publicadas));

  if (escribir) avisos.push(...publicar(raiz, sitio, archivos));

  return { sitio, hoy: dia, publicadas, borradores, futuras, etiquetas, archivos, avisos };
}

function informar(id, r) {
  console.log(`Sitio «${r.sitio.config.nombre}», hoy es ${fechaLarga(r.hoy)}.`);
  console.log(`Entradas publicadas: ${r.publicadas.length}`);
  for (const e of r.publicadas) console.log(`  ${e.fecha}  /blog/${e.direccion}/  ${e.titulo}`);
  console.log(`Etiquetas: ${r.etiquetas.map((t) => `${t.nombre} (${t.entradas.length})`).join(', ') || 'ninguna'}`);
  console.log(`Borradores que no se publican: ${r.borradores.length}`);
  console.log(`Con fecha futura que todavía no se publican: ${r.futuras.length}`);
  for (const e of r.futuras) console.log(`  ${e.fecha}  ${e.titulo}`);
  if (r.avisos.length) {
    console.log('\nAvisos:');
    for (const a of r.avisos) console.log(`  ${a}`);
  }
  console.log(`\nListo: ${id}/_publico/ (${r.archivos.size} archivos generados en blog/)`);
}

// Construye e informa. Devuelve false si hubo errores en las entradas o en el sitio.
function intentar(id) {
  try {
    informar(id, construir({ sitio: id }));
    return true;
  } catch (e) {
    if (!(e instanceof ErrorDeConstruccion)) throw e;
    console.error('No se publicó nada. Hay que corregir esto:\n');
    for (const p of e.problemas) console.error(`  ${p}`);
    return false;
  }
}

async function principal() {
  const args = process.argv.slice(2);
  const id = args.find((a) => !a.startsWith('--'));
  const opciones = args.filter((a) => a.startsWith('--'));
  const desconocida = opciones.find((o) => o !== '--servir' && !/^--puerto=\d+$/.test(o));
  if (!id || desconocida) {
    if (desconocida) console.error(`No conozco la opción ${desconocida}.`);
    console.error('Uso: node generador/construir.js <sitio> [--servir] [--puerto=4321]');
    process.exit(1);
  }

  if (!intentar(id)) process.exit(1);
  if (!opciones.includes('--servir')) return;

  const puerto = Number(opciones.find((o) => o.startsWith('--puerto='))?.split('=')[1] ?? 4321);
  try {
    await servir(path.join(RAIZ_POR_DEFECTO, id, '_publico'), puerto);
  } catch (e) {
    if (e.code !== 'EADDRINUSE') throw e;
    console.error(`\nEl puerto ${puerto} ya está en uso. Probá con otro: --puerto=${puerto + 1}`);
    process.exit(1);
  }
  console.log(`\nVista previa: http://localhost:${puerto}/blog/`);
  console.log('Se reconstruye sola cuando guardás un cambio. Para cerrarla: Ctrl+C.');
  vigilar([path.join(RAIZ_POR_DEFECTO, id), path.join(RAIZ_POR_DEFECTO, 'contenido', id)], () => {
    console.log('\n— Cambio detectado, reconstruyendo —');
    intentar(id);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await principal();
}

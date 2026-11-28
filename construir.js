#!/usr/bin/env node
// Punto de entrada: generador-blog [carpeta-del-sitio] [--contenido=carpeta] [--servir]
import fs from 'node:fs';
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


// Completa cada entrada con su HTML, su resumen y su autora, y junta los avisos.
function prepararEntradas(sitio, carpetaContenido, publicadas, avisos) {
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
      if (existeImagen(sitio, carpetaContenido, direccion) === false) {
        avisos.push(`${entrada.archivo}: la imagen ${direccion} no existe.`);
      }
    }
  }
}

// «hoy» (AAAA-MM-DD) se puede fijar desde afuera para las pruebas.
// Con escribir: false valida y genera todo en memoria, sin tocar _publico/.
//
// sitio: la carpeta del sitio (la que tiene _blog/). Por defecto, la carpeta actual.
// contenido: la carpeta con entradas/ e imagenes/. Por defecto, <sitio>/contenido.
// base: la carpeta desde la que se resuelven esas rutas y se nombran los archivos en los mensajes.
export function construir({ sitio: carpetaSitio = '.', contenido, base = process.cwd(), hoy, escribir = true } = {}) {
  const nombrar = (archivo) => path.relative(base, archivo).split(path.sep).join('/') || '.';
  const sitio = leerSitio(path.resolve(base, carpetaSitio), nombrar);
  const carpetaContenido = contenido ? path.resolve(base, contenido) : path.join(sitio.carpeta, 'contenido');
  const dia = hoy ?? hoyEn(sitio.config.zona_horaria);
  const { publicadas, borradores, futuras, avisos } = leerEntradas(carpetaContenido, sitio.id, dia, nombrar);

  prepararEntradas(sitio, carpetaContenido, publicadas, avisos);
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

  if (escribir) avisos.push(...publicar(sitio, carpetaContenido, archivos, nombrar));

  return { sitio, carpetaContenido, salida: nombrar(path.join(sitio.carpeta, '_publico')), hoy: dia, publicadas, borradores, futuras, etiquetas, archivos, avisos };
}

function informar(r) {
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
  console.log(`\nListo: ${r.salida}/ (${r.archivos.size} archivos generados en blog/)`);
}

// Construye e informa. Devuelve el resultado, o null si hubo errores en las entradas o en el sitio.
function intentar(opciones) {
  try {
    const r = construir(opciones);
    informar(r);
    return r;
  } catch (e) {
    if (!(e instanceof ErrorDeConstruccion)) throw e;
    console.error('No se publicó nada. Hay que corregir esto:\n');
    for (const p of e.problemas) console.error(`  ${p}`);
    return null;
  }
}

const USO = `Uso: generador-blog [carpeta-del-sitio] [--contenido=carpeta] [--servir] [--puerto=4321]

  carpeta-del-sitio   la carpeta que tiene _blog/. Si no se indica, la carpeta actual.
  --contenido=...     la carpeta con entradas/ e imagenes/. Si no se indica, <sitio>/contenido.
  --servir            construye y abre una vista previa local.`;

async function principal() {
  const args = process.argv.slice(2);
  const sueltos = args.filter((a) => !a.startsWith('--'));
  const banderas = args.filter((a) => a.startsWith('--'));
  const desconocida = banderas.find((o) => o !== '--servir' && !/^--puerto=\d+$/.test(o) && !/^--contenido=.+$/.test(o));
  if (sueltos.length > 1 || desconocida) {
    if (desconocida) console.error(`No conozco la opción ${desconocida}.\n`);
    console.error(USO);
    process.exit(1);
  }
  const valor = (nombre) => banderas.find((o) => o.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);
  const opciones = { sitio: sueltos[0] ?? '.', contenido: valor('contenido') };

  const primera = intentar(opciones);
  if (!primera) process.exit(1);
  if (!banderas.includes('--servir')) return;

  const puerto = Number(valor('puerto') ?? 4321);
  try {
    await servir(path.join(primera.sitio.carpeta, '_publico'), puerto);
  } catch (e) {
    if (e.code !== 'EADDRINUSE') throw e;
    console.error(`\nEl puerto ${puerto} ya está en uso. Probá con otro: --puerto=${puerto + 1}`);
    process.exit(1);
  }
  console.log(`\nVista previa: http://localhost:${puerto}/blog/`);
  console.log('Se reconstruye sola cuando guardás un cambio. Para cerrarla: Ctrl+C.');
  vigilar([primera.sitio.carpeta, primera.carpetaContenido], () => {
    console.log('\n— Cambio detectado, reconstruyendo —');
    intentar(opciones);
  });
}

// realpath: cuando se instala como paquete, el comando llega por un enlace.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await principal();
}

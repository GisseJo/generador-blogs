// El esqueleto HTML del blog, igual para todos los sitios.
// Una pieza opcional que falta se omite completa: nunca quedan elementos vacíos.
import { escaparHtml as e, fechaLarga, fechaConDesfase } from './texto.js';

const sangrar = (texto, espacios) =>
  texto.split('\n').map((l) => (l ? ' '.repeat(espacios) + l : l)).join('\n');

// Una dirección del sitio («/blog/x/») como dirección absoluta.
export function absoluta(sitio, direccion) {
  return /^[a-z][a-z0-9+.-]*:/i.test(direccion) ? direccion : `${sitio.config.url}${direccion}`;
}

export function rellenarMarco(sitio, { titulo, metadatos, contenido, clase }) {
  const valores = {
    '{{titulo_pagina}}': e(titulo),
    '{{metadatos}}': metadatos,
    '{{contenido}}': contenido,
    '{{clase_pagina}}': clase,
  };
  return sitio.marco.replace(/\{\{(?:titulo_pagina|metadatos|contenido|clase_pagina)\}\}/g, (m) => valores[m]);
}

export function metadatos(sitio, { tipo, titulo, descripcion, direccion, imagen, fecha, actualizado }) {
  const { config } = sitio;
  const url = absoluta(sitio, direccion);
  const lineas = [];
  if (descripcion) lineas.push(`<meta name="description" content="${e(descripcion)}">`);
  lineas.push(`<link rel="canonical" href="${e(url)}">`);
  lineas.push(`<meta property="og:type" content="${tipo}">`);
  lineas.push(`<meta property="og:site_name" content="${e(config.nombre)}">`);
  lineas.push(`<meta property="og:title" content="${e(titulo)}">`);
  if (descripcion) lineas.push(`<meta property="og:description" content="${e(descripcion)}">`);
  lineas.push(`<meta property="og:url" content="${e(url)}">`);
  const img = imagen || config.imagen_por_defecto;
  if (img) lineas.push(`<meta property="og:image" content="${e(absoluta(sitio, img))}">`);
  if (fecha) {
    lineas.push(`<meta property="article:published_time" content="${fechaConDesfase(fecha, config.zona_horaria)}">`);
  }
  if (actualizado) {
    lineas.push(`<meta property="article:modified_time" content="${fechaConDesfase(actualizado, config.zona_horaria)}">`);
  }
  lineas.push(`<link rel="alternate" type="application/rss+xml" title="${e(config.titulo_blog)}" href="/blog/feed.xml">`);
  return lineas.join('\n  ');
}

export function cajaSuscripcion(sitio) {
  return `<aside class="blog-suscripcion">\n${sangrar(sitio.suscripcion, 2)}\n</aside>`;
}

// entrada: con html, resumenFinal, autoraFinal y etiquetasResueltas ya calculados.
// anterior: la entrada más antigua inmediata; siguiente: la más nueva.
export function paginaArticulo(sitio, entrada, { anterior, siguiente }) {
  const piezas = [];

  const meta = [`<time class="blog-articulo__fecha" datetime="${entrada.fecha}">${fechaLarga(entrada.fecha)}</time>`];
  if (entrada.autoraFinal) meta.push(`<span class="blog-articulo__autora">${e(entrada.autoraFinal)}</span>`);
  if (entrada.actualizado) {
    meta.push(
      `<span class="blog-articulo__actualizado">Actualizado el <time datetime="${entrada.actualizado}">${fechaLarga(entrada.actualizado)}</time></span>`,
    );
  }
  piezas.push(
    '<header class="blog-articulo__cabecera">\n' +
    `  <h1 class="blog-articulo__titulo">${e(entrada.titulo)}</h1>\n` +
    '  <p class="blog-articulo__meta">\n' +
    `${sangrar(meta.join('\n'), 4)}\n` +
    '  </p>\n' +
    '</header>',
  );

  if (entrada.portada) {
    piezas.push(
      '<figure class="blog-articulo__portada">\n' +
      `  <img src="${e(entrada.portada)}" alt="${e(entrada.portadaAlt)}">\n` +
      '</figure>',
    );
  }

  piezas.push(`<div class="blog-cuerpo">\n${entrada.html}\n</div>`);

  if (entrada.etiquetasResueltas.length) {
    const items = entrada.etiquetasResueltas.map(
      (t) => `  <li><a class="blog-etiqueta" href="/blog/etiqueta/${t.direccion}/">${e(t.nombre)}</a></li>`,
    );
    piezas.push(`<ul class="blog-etiquetas">\n${items.join('\n')}\n</ul>`);
  }

  const bloques = [];
  if (sitio.adornosArticulo) bloques.push(sitio.adornosArticulo);
  bloques.push(`<article class="blog-articulo">\n${piezas.join('\n\n')}\n</article>`);
  bloques.push(cajaSuscripcion(sitio));

  const vecinas = [];
  if (anterior) vecinas.push(`  <a class="blog-vecinas__anterior" href="/blog/${anterior.direccion}/">${e(anterior.titulo)}</a>`);
  if (siguiente) vecinas.push(`  <a class="blog-vecinas__siguiente" href="/blog/${siguiente.direccion}/">${e(siguiente.titulo)}</a>`);
  if (vecinas.length) {
    bloques.push(`<nav class="blog-vecinas" aria-label="Otras entradas">\n${vecinas.join('\n')}\n</nav>`);
  }

  // El cuerpo no se sangra: un <pre> sangrado cambiaría su contenido.
  const contenido = `<main>\n${bloques.join('\n\n')}\n</main>`;

  return rellenarMarco(sitio, {
    titulo: `${entrada.titulo} · ${sitio.config.nombre}`,
    clase: 'pagina-blog-articulo',
    contenido,
    metadatos: metadatos(sitio, {
      tipo: 'article',
      titulo: entrada.titulo,
      descripcion: entrada.resumenFinal,
      direccion: `/blog/${entrada.direccion}/`,
      imagen: entrada.portada,
      fecha: entrada.fecha,
      actualizado: entrada.actualizado,
    }),
  });
}

function tarjeta(entrada) {
  const piezas = [];
  if (entrada.portada) {
    piezas.push(`<img class="blog-tarjeta__portada" src="${e(entrada.portada)}" alt="${e(entrada.portadaAlt)}" loading="lazy">`);
  }
  piezas.push(`<time class="blog-tarjeta__fecha" datetime="${entrada.fecha}">${fechaLarga(entrada.fecha)}</time>`);
  piezas.push(`<h2 class="blog-tarjeta__titulo">${e(entrada.titulo)}</h2>`);
  if (entrada.resumenFinal) piezas.push(`<p class="blog-tarjeta__resumen">${e(entrada.resumenFinal)}</p>`);
  return (
    '<li>\n' +
    `  <a class="blog-tarjeta" href="/blog/${entrada.direccion}/">\n` +
    `${sangrar(piezas.join('\n'), 4)}\n` +
    '  </a>\n' +
    '</li>'
  );
}

// Las páginas de una lista: la del blog o la de una etiqueta.
// base: «/blog/» o «/blog/etiqueta/nombre/». Devuelve [[ruta, html], …].
export function paginasDeLista(sitio, { entradas, base, encabezado, tituloPagina, descripcion }) {
  const porPagina = sitio.config.entradas_por_pagina;
  const total = Math.max(1, Math.ceil(entradas.length / porPagina));
  const direccionDe = (n) => (n === 1 ? base : `${base}pagina/${n}/`);
  const paginas = [];

  for (let n = 1; n <= total; n++) {
    const tramo = entradas.slice((n - 1) * porPagina, n * porPagina);
    const bloques = [];
    if (sitio.adornosLista) bloques.push(sitio.adornosLista);

    bloques.push(
      '<header class="blog-lista__cabecera">\n' +
      `  <h1 class="blog-lista__titulo">${e(encabezado)}</h1>\n` +
      '  <a class="blog-lista__rss" href="/blog/feed.xml">Seguir por RSS</a>\n' +
      '</header>',
    );

    if (entradas.length === 0) {
      bloques.push(`<p class="blog-lista__vacio">${e(sitio.config.texto_blog_vacio)}</p>`);
      bloques.push(cajaSuscripcion(sitio));
    } else {
      bloques.push(`<ol class="blog-lista__entradas">\n${sangrar(tramo.map(tarjeta).join('\n'), 2)}\n</ol>`);
      const enlaces = [];
      if (n > 1) enlaces.push(`  <a class="blog-paginacion__siguientes" href="${direccionDe(n - 1)}">Entradas más recientes</a>`);
      if (n < total) enlaces.push(`  <a class="blog-paginacion__anteriores" href="${direccionDe(n + 1)}">Entradas anteriores</a>`);
      if (enlaces.length) {
        bloques.push(`<nav class="blog-paginacion" aria-label="Páginas del blog">\n${enlaces.join('\n')}\n</nav>`);
      }
    }

    const html = rellenarMarco(sitio, {
      titulo: tituloPagina,
      clase: 'pagina-blog-lista',
      contenido: `<main class="blog-lista">\n${sangrar(bloques.join('\n\n'), 2)}\n</main>`,
      metadatos: metadatos(sitio, { tipo: 'website', titulo: tituloPagina, descripcion, direccion: direccionDe(n) }),
    });
    paginas.push([`${direccionDe(n).slice(1)}index.html`, html]);
  }
  return paginas;
}

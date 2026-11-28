// El artículo: esqueleto de la especificación, cuerpo, metadatos y entradas vecinas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construir } from '../construir.js';
import { convertirCuerpo, resumenDesde } from '../lib/markdown.js';
import { RAIZ, HOY, raizTemporal, escribirEntrada, entrada } from './ayudas.js';

const ejemplo = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
const pagina = (direccion) => ejemplo.archivos.get(`blog/${direccion}/index.html`);
const principal = (html) => /<main>[\s\S]*<\/main>/.exec(html)[0];

// Las etiquetas de apertura con clase blog-, en el orden en que aparecen.
const clasesBlog = (html) => [...html.matchAll(/<[a-z0-9]+ [^>]*class="(blog-[^"]+)"/g)].map((m) => m[1]);

test('entrada completa: clases y orden del esqueleto', () => {
  assert.deepEqual(clasesBlog(principal(pagina('entrada-completa'))), [
    'blog-articulo',
    'blog-articulo__cabecera',
    'blog-articulo__titulo',
    'blog-articulo__meta',
    'blog-articulo__fecha',
    'blog-articulo__autora',
    'blog-articulo__portada',
    'blog-cuerpo',
    'blog-tabla',
    'blog-notas',
    'blog-etiquetas',
    'blog-etiqueta',
    'blog-etiqueta',
    'blog-suscripcion',
    'blog-suscripcion__titulo',
    'blog-suscripcion__texto',
    'blog-suscripcion__formulario',
    'blog-suscripcion__etiqueta',
    'blog-suscripcion__campo',
    'blog-suscripcion__boton',
    'blog-vecinas',
    'blog-vecinas__anterior',
  ]);
});

test('entrada completa: anidado del esqueleto', () => {
  const html = principal(pagina('entrada-completa'));
  assert.match(html, /^<main>\s*<article class="blog-articulo">\s*<header class="blog-articulo__cabecera">\s*<h1 class="blog-articulo__titulo">[^<]+<\/h1>\s*<p class="blog-articulo__meta">\s*<time class="blog-articulo__fecha" datetime="2026-11-20">20 de noviembre de 2026<\/time>\s*<span class="blog-articulo__autora">Otra Autora<\/span>\s*<\/p>\s*<\/header>\s*<figure class="blog-articulo__portada">\s*<img src="\/blog\/imagenes\/portada-completa\.svg" alt="[^"]+">\s*<\/figure>\s*<div class="blog-cuerpo">/);
  assert.match(html, /<\/div>\s*<ul class="blog-etiquetas">\s*<li><a class="blog-etiqueta" href="\/blog\/etiqueta\/guia\/">Guía<\/a><\/li>\s*<li><a class="blog-etiqueta" href="\/blog\/etiqueta\/pruebas\/">pruebas<\/a><\/li>\s*<\/ul>\s*<\/article>\s*<aside class="blog-suscripcion">/);
  assert.match(html, /<\/aside>\s*<nav class="blog-vecinas" aria-label="Otras entradas">\s*<a class="blog-vecinas__anterior" href="\/blog\/entrada-minima\/">Entrada mínima<\/a>\s*<\/nav>\s*<\/main>$/);
  assert.equal(html.match(/<h1/g).length, 1);
});

test('entrada completa: elementos de «Dentro del cuerpo»', () => {
  const cuerpo = /<div class="blog-cuerpo">([\s\S]*?)<\/div>\s*<ul class="blog-etiquetas">/.exec(pagina('entrada-completa'))[1];
  assert.match(cuerpo, /<figure><img src="[^"]+" alt="[^"]+" loading="lazy"><figcaption>[^<]+<\/figcaption><\/figure>/);
  assert.match(cuerpo, /<div class="blog-tabla"><table>[\s\S]*<\/table><\/div>/);
  assert.match(cuerpo, /<section class="blog-notas">\s*<ol>[\s\S]*<\/ol>\s*<\/section>\s*$/);
  assert.match(cuerpo, /<sup><a href="#nota-1" id="llamada-1">1<\/a><\/sup>/);
  for (const etiqueta of ['<h2>', '<h3>', '<strong>', '<em>', '<blockquote>', '<hr>', '<pre><code>', '<code>', '<ul>', '<ol>']) {
    assert.ok(cuerpo.includes(etiqueta), `falta ${etiqueta}`);
  }
  // Dentro del cuerpo no hay más clases que las dos envolturas fijas.
  assert.deepEqual([...cuerpo.matchAll(/class="([^"]+)"/g)].map((m) => m[1]), ['blog-tabla', 'blog-notas']);
  // Todas las imágenes del cuerpo llevan carga diferida.
  for (const [img] of cuerpo.matchAll(/<img[^>]*>/g)) assert.match(img, /loading="lazy"/);
});

test('entrada mínima: sin portada, sin etiquetas y sin elementos vacíos', () => {
  const html = principal(pagina('entrada-minima'));
  assert.deepEqual(clasesBlog(html).filter((c) => !c.startsWith('blog-suscripcion')), [
    'blog-articulo',
    'blog-articulo__cabecera',
    'blog-articulo__titulo',
    'blog-articulo__meta',
    'blog-articulo__fecha',
    'blog-articulo__autora',
    'blog-cuerpo',
    'blog-vecinas',
    'blog-vecinas__anterior',
    'blog-vecinas__siguiente',
  ]);
  assert.match(html, /<span class="blog-articulo__autora">Autora de ejemplo<\/span>/);
  assert.doesNotMatch(html, /<(p|ul|figure|span|a)[^>]*>\s*<\/\1>/);
});

test('vecinas: anterior es la más antigua inmediata y siguiente la más nueva', () => {
  const minima = principal(pagina('entrada-minima'));
  assert.match(minima, /blog-vecinas__anterior" href="\/blog\/otra-entrada\/"/);
  assert.match(minima, /blog-vecinas__siguiente" href="\/blog\/entrada-completa\/"/);
  assert.doesNotMatch(principal(pagina('entrada-completa')), /blog-vecinas__siguiente/);
  assert.doesNotMatch(principal(pagina('otra-entrada')), /blog-vecinas__anterior/);
});

test('una sola entrada: se omite todo el nav de vecinas', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-sola.md', entrada());
  const r = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.doesNotMatch(r.archivos.get('blog/sola/index.html'), /blog-vecinas/);
});

test('metadatos del artículo', () => {
  const html = pagina('entrada-completa');
  assert.match(html, /<title>Entrada completa con todos los elementos · Sitio de ejemplo<\/title>/);
  assert.match(html, /<meta name="description" content="Una entrada de prueba/);
  assert.match(html, /<meta property="og:description" content="Una entrada de prueba/);
  assert.match(html, /<link rel="canonical" href="https:\/\/ejemplo\.test\/blog\/entrada-completa\/">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/ejemplo\.test\/blog\/entrada-completa\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/ejemplo\.test\/blog\/imagenes\/portada-completa\.svg">/);
  assert.match(html, /<meta property="article:published_time" content="2026-11-20T00:00:00-06:00">/);
  assert.match(html, /<link rel="alternate" type="application\/rss\+xml" title="Blog" href="\/blog\/feed\.xml">/);
  assert.match(html, /<body class="pagina-blog-articulo">/);
  // Sin portada, og:image es la imagen por defecto del sitio, con dirección absoluta.
  assert.match(pagina('entrada-minima'), /<meta property="og:image" content="https:\/\/ejemplo\.test\/imagenes\/compartir\.svg">/);
});

test('resumen automático: primer párrafo, cortado en un espacio antes de 160 caracteres', () => {
  const m = /<meta name="description" content="([^"]+)">/.exec(pagina('entrada-minima'));
  assert.ok(m[1].endsWith('…'));
  assert.ok(m[1].length <= 161);
  assert.ok(m[1].startsWith('Esta entrada solo tiene título'));
  assert.equal(resumenDesde('<p>Corto y con <strong>negritas</strong> &amp; más.</p><p>Otro.</p>'), 'Corto y con negritas & más.');
});

test('un h1 en el cuerpo se baja a h2 y se avisa', () => {
  const r = convertirCuerpo('# Título\n\nTexto.');
  assert.equal(r.html, '<h2>Título</h2>\n<p>Texto.</p>');
  assert.equal(r.traiaH1, true);

  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-con-h1.md', entrada({ cuerpo: '# Título\n\nTexto.' }));
  const { avisos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.match(avisos.join('\n'), /2026-11-01-con-h1\.md: el cuerpo trae un título de primer nivel/);
});

test('HTML escrito a mano se conserva y sus imágenes llevan carga diferida', () => {
  const { html } = convertirCuerpo('<div class="propia"><img src="/a.jpg" alt=""></div>');
  assert.equal(html, '<div class="propia"><img src="/a.jpg" alt="" loading="lazy"></div>');
});

test('una imagen que no existe es un aviso, no un error', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-sin-imagen.md', entrada({ cuerpo: '![Algo](/blog/imagenes/no-esta.jpg)' }));
  const { avisos, publicadas } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.equal(publicadas.length, 1);
  assert.match(avisos.join('\n'), /2026-11-01-sin-imagen\.md: la imagen \/blog\/imagenes\/no-esta\.jpg no existe\./);
});

test('archivo sin fecha en el nombre: la dirección es el nombre', () => {
  assert.ok(pagina('otra-entrada'));
  const raiz = raizTemporal();
  escribirEntrada(raiz, 'guia-permanente.md', entrada());
  const r = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.ok(r.archivos.has('blog/guia-permanente/index.html'));
  assert.deepEqual(r.avisos, []);
});

test('actualizado: se muestra en el artículo y en los metadatos', () => {
  const html = pagina('otra-entrada');
  assert.match(principal(html), /<p class="blog-articulo__meta">\s*<time class="blog-articulo__fecha" datetime="2026-10-30">30 de octubre de 2026<\/time>\s*<span class="blog-articulo__autora">[^<]+<\/span>\s*<span class="blog-articulo__actualizado">Actualizado el <time datetime="2026-11-25">25 de noviembre de 2026<\/time><\/span>\s*<\/p>/);
  assert.match(html, /<meta property="article:published_time" content="2026-10-30T00:00:00-06:00">\s*<meta property="article:modified_time" content="2026-11-25T00:00:00-06:00">/);
  // Sin el campo no queda ni el elemento ni el metadato.
  assert.doesNotMatch(pagina('entrada-minima'), /actualizado|modified_time/);
});

test('actualizado que no es posterior a la fecha: se avisa y no se muestra', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, 'a.md', entrada({ fecha: '2026-11-10', extra: 'actualizado: 2026-11-10' }));
  const r = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.doesNotMatch(r.archivos.get('blog/a/index.html'), /actualizado|modified_time/);
  assert.match(r.avisos.join('\n'), /a\.md: la fecha de actualizado \(2026-11-10\) no es posterior/);
});

test('enlaces escritos como dominio sin https:// se completan', () => {
  assert.match(pagina('otra-entrada'), /<a href="https:\/\/ejemplo\.org\/pagina">un sitio externo<\/a>/);
  const { html } = convertirCuerpo('[a](link.com) [b](www.sitio.org) [c](otra-entrada/) [d](foto.jpg) [e](/blog/) [f](#x) [g](mailto:a@b.co) [h](http://a.b)');
  assert.deepEqual([...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]), [
    'https://link.com', 'https://www.sitio.org', 'otra-entrada/', 'foto.jpg', '/blog/', '#x', 'mailto:a@b.co', 'http://a.b',
  ]);
});

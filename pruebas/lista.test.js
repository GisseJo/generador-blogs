// La lista: esqueleto de la especificación, orden, paginación y blog vacío.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construir } from '../construir.js';
import { RAIZ, HOY, raizTemporal, escribirEntrada, entrada } from './ayudas.js';

const principal = (html) => /<main[\s\S]*<\/main>/.exec(html)[0];
const clasesBlog = (html) => [...html.matchAll(/<[a-z0-9]+ [^>]*class="(blog-[^"]+)"/g)].map((m) => m[1]);
const enlacesTarjeta = (html) => [...html.matchAll(/class="blog-tarjeta" href="([^"]+)"/g)].map((m) => m[1]);

test('lista de ejemplo: clases, orden y anidado del esqueleto', () => {
  const { archivos } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  const html = principal(archivos.get('blog/index.html'));

  assert.deepEqual(clasesBlog(html), [
    'blog-lista',
    'blog-lista__cabecera',
    'blog-lista__titulo',
    'blog-lista__rss',
    'blog-lista__entradas',
    // completa: con portada
    'blog-tarjeta', 'blog-tarjeta__portada', 'blog-tarjeta__fecha', 'blog-tarjeta__titulo', 'blog-tarjeta__resumen',
    // mínima: sin portada
    'blog-tarjeta', 'blog-tarjeta__fecha', 'blog-tarjeta__titulo', 'blog-tarjeta__resumen',
    'blog-tarjeta', 'blog-tarjeta__fecha', 'blog-tarjeta__titulo', 'blog-tarjeta__resumen',
  ]);

  assert.match(html, /^<main class="blog-lista">\s*<header class="blog-lista__cabecera">\s*<h1 class="blog-lista__titulo">Blog<\/h1>\s*<a class="blog-lista__rss" href="\/blog\/feed\.xml">Seguir por RSS<\/a>\s*<\/header>\s*<ol class="blog-lista__entradas">\s*<li>\s*<a class="blog-tarjeta" href="\/blog\/entrada-completa\/">\s*<img class="blog-tarjeta__portada" src="\/blog\/imagenes\/portada-completa\.svg" alt="[^"]+" loading="lazy">\s*<time class="blog-tarjeta__fecha" datetime="2026-11-20">20 de noviembre de 2026<\/time>\s*<h2 class="blog-tarjeta__titulo">[^<]+<\/h2>\s*<p class="blog-tarjeta__resumen">[^<]+<\/p>\s*<\/a>\s*<\/li>/);
  assert.match(html, /<\/li>\s*<\/ol>\s*<\/main>$/);

  // De la más reciente a la más antigua; sin borrador ni fecha futura.
  assert.deepEqual(enlacesTarjeta(html), ['/blog/entrada-completa/', '/blog/entrada-minima/', '/blog/otra-entrada/']);
  // Una sola página: no hay paginación ni caja de suscripción.
  assert.doesNotMatch(html, /blog-paginacion|blog-suscripcion/);
});

test('metadatos de la lista', () => {
  const { archivos } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  const html = archivos.get('blog/index.html');
  assert.match(html, /<title>Blog · Sitio de ejemplo<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/ejemplo\.test\/blog\/">/);
  assert.match(html, /<meta name="description" content="Entradas de prueba para revisar el generador\.">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/ejemplo\.test\/imagenes\/compartir\.svg">/);
  assert.match(html, /<link rel="alternate" type="application\/rss\+xml" title="Blog" href="\/blog\/feed\.xml">/);
  assert.match(html, /<body class="pagina-blog-lista">/);
  assert.doesNotMatch(html, /article:published_time/);
});

test('23 entradas: tres páginas con la paginación correcta', () => {
  const raiz = raizTemporal();
  for (let i = 1; i <= 23; i++) {
    const dia = String(i).padStart(2, '0');
    escribirEntrada(raiz, `2026-10-${dia}-entrada-${dia}.md`, entrada({ titulo: `Entrada ${dia}`, fecha: `2026-10-${dia}` }));
  }
  const { archivos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  const p1 = archivos.get('blog/index.html');
  const p2 = archivos.get('blog/pagina/2/index.html');
  const p3 = archivos.get('blog/pagina/3/index.html');
  assert.ok(p1 && p2 && p3);
  assert.ok(!archivos.has('blog/pagina/1/index.html'));
  assert.ok(!archivos.has('blog/pagina/4/index.html'));

  assert.equal(enlacesTarjeta(p1).length, 10);
  assert.equal(enlacesTarjeta(p2).length, 10);
  assert.equal(enlacesTarjeta(p3).length, 3);
  assert.equal(enlacesTarjeta(p1)[0], '/blog/entrada-23/');
  assert.equal(enlacesTarjeta(p2)[0], '/blog/entrada-13/');
  assert.equal(enlacesTarjeta(p3)[2], '/blog/entrada-01/');

  const nav = (html) => /<nav class="blog-paginacion" aria-label="Páginas del blog">([\s\S]*?)<\/nav>/.exec(html)[1].trim().split('\n').map((l) => l.trim());
  assert.deepEqual(nav(p1), ['<a class="blog-paginacion__anteriores" href="/blog/pagina/2/">Entradas anteriores</a>']);
  assert.deepEqual(nav(p2), [
    '<a class="blog-paginacion__siguientes" href="/blog/">Entradas más recientes</a>',
    '<a class="blog-paginacion__anteriores" href="/blog/pagina/3/">Entradas anteriores</a>',
  ]);
  assert.deepEqual(nav(p3), ['<a class="blog-paginacion__siguientes" href="/blog/pagina/2/">Entradas más recientes</a>']);

  // Cada página lleva su propia dirección canónica.
  assert.match(p2, /<link rel="canonical" href="https:\/\/ejemplo\.test\/blog\/pagina\/2\/">/);
  assert.match(p3, /<meta property="og:url" content="https:\/\/ejemplo\.test\/blog\/pagina\/3\/">/);
});

test('blog vacío: párrafo de aviso y caja de suscripción', () => {
  const raiz = raizTemporal();
  const { archivos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  const html = principal(archivos.get('blog/index.html'));
  assert.match(html, /<\/header>\s*<p class="blog-lista__vacio">Todavía no hay entradas\.<\/p>\s*<aside class="blog-suscripcion">[\s\S]*<\/aside>\s*<\/main>$/);
  assert.doesNotMatch(html, /blog-lista__entradas|blog-paginacion/);
});

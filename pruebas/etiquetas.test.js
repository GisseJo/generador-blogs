// Las páginas de etiqueta: misma plantilla que la lista, una por etiqueta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construir } from '../construir.js';
import { RAIZ, HOY, raizTemporal, escribirEntrada, entrada } from './ayudas.js';

const enlacesTarjeta = (html) => [...html.matchAll(/class="blog-tarjeta" href="([^"]+)"/g)].map((m) => m[1]);

test('etiquetas que solo difieren en mayúsculas o acentos son la misma', () => {
  const { archivos, etiquetas } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  assert.deepEqual(etiquetas.map((t) => t.direccion), ['guia', 'pruebas']);

  const html = archivos.get('blog/etiqueta/guia/index.html');
  assert.deepEqual(enlacesTarjeta(html), ['/blog/entrada-completa/', '/blog/otra-entrada/']);
  assert.match(html, /<main class="blog-lista">\s*<header class="blog-lista__cabecera">\s*<h1 class="blog-lista__titulo">Guía<\/h1>/);
  assert.match(html, /<title>Guía · Blog · Sitio de ejemplo<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/ejemplo\.test\/blog\/etiqueta\/guia\/">/);
  assert.match(html, /<body class="pagina-blog-lista">/);
  assert.deepEqual(enlacesTarjeta(archivos.get('blog/etiqueta/pruebas/index.html')), ['/blog/entrada-completa/']);
});

test('las etiquetas de borradores y de entradas futuras no generan página', () => {
  const { archivos } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  assert.ok(!archivos.has('blog/etiqueta/secreta/index.html'));
  assert.ok(!archivos.has('blog/etiqueta/porvenir/index.html'));
});

test('la dirección de la etiqueta va en minúsculas, sin acentos y con guiones', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-a.md', entrada({ extra: 'etiquetas: [Historia Oral, Año Nuevo]' }));
  const { archivos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.ok(archivos.has('blog/etiqueta/historia-oral/index.html'));
  assert.ok(archivos.has('blog/etiqueta/ano-nuevo/index.html'));
  assert.match(archivos.get('blog/a/index.html'), /<a class="blog-etiqueta" href="\/blog\/etiqueta\/historia-oral\/">Historia Oral<\/a>/);
});

test('una etiqueta repetida en la misma entrada cuenta una sola vez', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-a.md', entrada({ extra: 'etiquetas: [archivo, Archivo]' }));
  const { archivos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.equal(enlacesTarjeta(archivos.get('blog/etiqueta/archivo/index.html')).length, 1);
  assert.equal(archivos.get('blog/a/index.html').match(/class="blog-etiqueta"/g).length, 1);
});

test('las páginas de etiqueta se paginan igual que la lista', () => {
  const raiz = raizTemporal();
  for (let i = 1; i <= 12; i++) {
    const dia = String(i).padStart(2, '0');
    escribirEntrada(raiz, `2026-10-${dia}-e-${dia}.md`, entrada({ fecha: `2026-10-${dia}`, extra: 'etiquetas: [archivo]' }));
  }
  const { archivos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  const p1 = archivos.get('blog/etiqueta/archivo/index.html');
  const p2 = archivos.get('blog/etiqueta/archivo/pagina/2/index.html');
  assert.equal(enlacesTarjeta(p1).length, 10);
  assert.equal(enlacesTarjeta(p2).length, 2);
  assert.match(p1, /<a class="blog-paginacion__anteriores" href="\/blog\/etiqueta\/archivo\/pagina\/2\/">/);
  assert.match(p2, /<a class="blog-paginacion__siguientes" href="\/blog\/etiqueta\/archivo\/">/);
  assert.match(p2, /<link rel="canonical" href="https:\/\/ejemplo\.test\/blog\/etiqueta\/archivo\/pagina\/2\/">/);
});

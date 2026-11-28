// El feed: XML bien formado, RSS 2.0, 20 entradas y ninguna dirección relativa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construir } from '../construir.js';
import { absolutizarHtml } from '../lib/feed.js';
import { RAIZ, HOY, raizTemporal, escribirEntrada, entrada } from './ayudas.js';

// Comprobación mínima de XML bien formado: declaración, entidades, y etiquetas
// que abren y cierran en orden. Devuelve los nombres de los elementos.
function revisarXml(xml) {
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'falta la declaración XML');
  const sinCdata = xml.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  assert.ok(!sinCdata.includes('<![CDATA['), 'hay un CDATA sin cerrar');
  assert.doesNotMatch(sinCdata, /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/, 'hay un & sin escapar');

  const pila = [];
  const elementos = [];
  const etiquetas = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>/g;
  const resto = sinCdata.replace(/^<\?xml[^>]*\?>/, '').replace(etiquetas, (_, cierra, nombre, _attrs, sola) => {
    if (sola) elementos.push(nombre);
    else if (cierra) assert.equal(pila.pop(), nombre, `cierra </${nombre}> fuera de orden`);
    else { pila.push(nombre); elementos.push(nombre); }
    return '';
  });
  assert.deepEqual(pila, [], 'quedaron etiquetas sin cerrar');
  assert.ok(!/[<>]/.test(resto), 'hay un < o > suelto');
  return elementos;
}

function direccionesDe(xml) {
  return [...xml.matchAll(/\s(?:href|src|poster|action)\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1]);
}

test('feed de ejemplo: XML bien formado y estructura RSS 2.0', () => {
  const { archivos } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  const xml = archivos.get('blog/feed.xml');
  const elementos = revisarXml(xml);
  assert.deepEqual(elementos.slice(0, 2), ['rss', 'channel']);
  assert.match(xml, /<rss version="2\.0"/);
  assert.equal(elementos.filter((n) => n === 'item').length, 3);
  for (const nombre of ['title', 'link', 'guid', 'pubDate', 'description', 'content:encoded']) {
    assert.equal(elementos.filter((n) => n === nombre).length >= 3, true, `falta ${nombre} en algún ítem`);
  }
  assert.match(xml, /<item>\s*<title>Entrada completa con todos los elementos<\/title>\s*<link>https:\/\/ejemplo\.test\/blog\/entrada-completa\/<\/link>\s*<guid isPermaLink="true">https:\/\/ejemplo\.test\/blog\/entrada-completa\/<\/guid>\s*<pubDate>Fri, 20 Nov 2026 00:00:00 -0600<\/pubDate>/);
  assert.match(xml, /<description>Una entrada de prueba que usa cada elemento que el cuerpo puede llevar\.<\/description>\s*<content:encoded><!\[CDATA\[<p>Este párrafo abre/);
});

test('feed de ejemplo: no contiene direcciones relativas', () => {
  const { archivos } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  const direcciones = direccionesDe(archivos.get('blog/feed.xml'));
  assert.ok(direcciones.length > 5);
  for (const d of direcciones) assert.match(d, /^https:\/\/[a-z0-9.-]+\//, `dirección relativa: ${d}`);
  assert.ok(direcciones.filter((d) => d.startsWith('https://ejemplo.test/')).length > 5);
  for (const m of archivos.get('blog/feed.xml').matchAll(/<(?:link|guid)[^>]*>([^<]+)</g)) {
    assert.match(m[1], /^https:\/\/ejemplo\.test\//);
  }
});

test('feed: ni borradores ni entradas con fecha futura', () => {
  const { archivos } = construir({ sitio: 'ejemplo', base: RAIZ, hoy: HOY, escribir: false });
  const xml = archivos.get('blog/feed.xml');
  assert.doesNotMatch(xml, /borrador|fecha futura|un-borrador|entrada-futura/i);
});

test('feed: solo las 20 entradas más recientes', () => {
  const raiz = raizTemporal();
  for (let i = 1; i <= 23; i++) {
    const dia = String(i).padStart(2, '0');
    escribirEntrada(raiz, `2026-10-${dia}-entrada-${dia}.md`, entrada({ titulo: `Entrada ${dia}`, fecha: `2026-10-${dia}` }));
  }
  const xml = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false }).archivos.get('blog/feed.xml');
  revisarXml(xml);
  const titulos = [...xml.matchAll(/<item>\s*<title>([^<]+)</g)].map((m) => m[1]);
  assert.equal(titulos.length, 20);
  assert.equal(titulos[0], 'Entrada 23');
  assert.equal(titulos[19], 'Entrada 04');
});

test('feed: blog vacío y caracteres especiales siguen dando XML bien formado', () => {
  const vacio = raizTemporal();
  revisarXml(construir({ sitio: 'ejemplo', base: vacio, hoy: HOY, escribir: false }).archivos.get('blog/feed.xml'));

  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-rara.md', entrada({
    titulo: '"Tom & Jerry <3"',
    cuerpo: 'Un cierre de CDATA ]]> en el texto, un & suelto y `<code>`.\n\n[relativo](otra/) y [ancla](#x) y ![img](imagenes/a.png)',
  }));
  const xml = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false }).archivos.get('blog/feed.xml');
  revisarXml(xml);
  assert.match(xml, /<title>Tom &amp; Jerry &lt;3<\/title>/);
  assert.deepEqual(direccionesDe(xml).filter((d) => d.includes('/rara/')), [
    'https://ejemplo.test/blog/rara/otra/',
    'https://ejemplo.test/blog/rara/#x',
    'https://ejemplo.test/blog/rara/imagenes/a.png',
  ]);
});

test('absolutizarHtml: enlaces, imágenes, srcset y direcciones que ya son absolutas', () => {
  const base = 'https://ejemplo.test/blog/una/';
  assert.equal(
    absolutizarHtml('<a href="/blog/">a</a> <img src=\'/x.png\' srcset="/x.png 1x, /x2.png 2x"> <a href="mailto:a@b.c">m</a> <a href="https://otro.test/p?a=1&amp;b=2">o</a>', base),
    '<a href="https://ejemplo.test/blog/">a</a> <img src=\'https://ejemplo.test/x.png\' srcset="https://ejemplo.test/x.png 1x, https://ejemplo.test/x2.png 2x"> <a href="mailto:a@b.c">m</a> <a href="https://otro.test/p?a=1&amp;b=2">o</a>',
  );
});

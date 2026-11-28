// La escritura de _publico/, lo que nunca se publica y las reglas generales del generador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from '../construir.js';
import { servir } from '../lib/servir.js';
import { hoyEn, aDireccion, fechaLarga } from '../lib/texto.js';
import { RAIZ, HOY, raizTemporal, escribirEntrada, entrada } from './ayudas.js';

function listar(carpeta, base = carpeta) {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(carpeta, e.name);
    return e.isDirectory() ? listar(ruta, base) : [path.relative(base, ruta)];
  }).sort();
}

// Una copia del ejemplo completo, con sus entradas, para poder escribir _publico/ sin tocar el repositorio.
function copiaDeEjemplo() {
  const raiz = raizTemporal();
  fs.cpSync(path.join(RAIZ, 'ejemplo', 'contenido'), path.join(raiz, 'ejemplo', 'contenido'), { recursive: true });
  return raiz;
}

test('construir ejemplo: escribe el sitio completo en _publico/', () => {
  const raiz = copiaDeEjemplo();
  fs.writeFileSync(path.join(raiz, 'ejemplo', 'netlify.toml'), '# prueba\n');
  construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  assert.deepEqual(listar(path.join(raiz, 'ejemplo', '_publico')), [
    'blog/entrada-completa/index.html',
    'blog/entrada-minima/index.html',
    'blog/etiqueta/guia/index.html',
    'blog/etiqueta/pruebas/index.html',
    'blog/feed.xml',
    'blog/imagenes/diagrama.svg',
    'blog/imagenes/portada-completa.svg',
    'blog/index.html',
    'blog/otra-entrada/index.html',
    'estilos/blog.css',
    'estilos/sitio.css',
    'estilos/tokens.css',
    'imagenes/compartir.svg',
    'index.html',
  ]);
});

test('borradores y fechas futuras no aparecen en ningún archivo generado', () => {
  const raiz = copiaDeEjemplo();
  construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  const publico = path.join(raiz, 'ejemplo', '_publico');
  for (const archivo of listar(publico)) {
    assert.doesNotMatch(archivo, /un-borrador|entrada-futura|secreta|porvenir/);
    if (!/\.(html|xml)$/.test(archivo)) continue;
    const texto = fs.readFileSync(path.join(publico, archivo), 'utf8');
    assert.doesNotMatch(texto, /Un borrador que no se publica|Una entrada con fecha futura|un-borrador|entrada-futura|secreta|porvenir/, archivo);
  }
});

test('una entrada futura aparece cuando llega su día', () => {
  const raiz = copiaDeEjemplo();
  const antes = construir({ sitio: 'ejemplo', base: raiz, hoy: '2098-12-31', escribir: false });
  const despues = construir({ sitio: 'ejemplo', base: raiz, hoy: '2099-01-01', escribir: false });
  assert.ok(!antes.archivos.has('blog/entrada-futura/index.html'));
  assert.ok(despues.archivos.has('blog/entrada-futura/index.html'));
});

test('«hoy» se calcula en la zona horaria del sitio', () => {
  const instante = new Date('2026-11-28T03:00:00Z'); // todavía es 27 en Ciudad de México
  assert.equal(hoyEn('America/Mexico_City', instante), '2026-11-27');
  assert.equal(hoyEn('Europe/Madrid', instante), '2026-11-28');
});

test('una carpeta blog/ estática no se copia y se avisa', () => {
  const raiz = copiaDeEjemplo();
  fs.mkdirSync(path.join(raiz, 'ejemplo', 'blog', 'vieja'), { recursive: true });
  fs.writeFileSync(path.join(raiz, 'ejemplo', 'blog', 'vieja', 'index.html'), 'referencia de diseño');
  fs.writeFileSync(path.join(raiz, 'ejemplo', 'blog', 'index.html'), 'referencia de diseño');
  const { avisos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  const publico = path.join(raiz, 'ejemplo', '_publico');
  assert.ok(!fs.existsSync(path.join(publico, 'blog', 'vieja')));
  assert.doesNotMatch(fs.readFileSync(path.join(publico, 'blog', 'index.html'), 'utf8'), /referencia de diseño/);
  assert.match(avisos.join('\n'), /ejemplo\/blog\/: es una carpeta estática y no se copia/);
});

test('reconstruir limpia lo que ya no corresponde', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-a.md', entrada());
  construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  const pagina = path.join(raiz, 'ejemplo', '_publico', 'blog', 'a', 'index.html');
  assert.ok(fs.existsSync(pagina));
  escribirEntrada(raiz, '2026-11-01-a.md', entrada({ extra: 'borrador: true' }));
  construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  assert.ok(!fs.existsSync(pagina));
});

test('adornos opcionales: van como primer hijo del <main>', () => {
  const raiz = copiaDeEjemplo();
  const blog = path.join(raiz, 'ejemplo', '_blog');
  fs.writeFileSync(path.join(blog, 'adornos-lista.html'), '<div class="ej-adorno" aria-hidden="true"></div>\n');
  fs.writeFileSync(path.join(blog, 'adornos-articulo.html'), '<div class="ej-adorno" aria-hidden="true"></div>\n');
  const { archivos } = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY, escribir: false });
  assert.match(archivos.get('blog/index.html'), /<main class="blog-lista">\s*<div class="ej-adorno" aria-hidden="true"><\/div>\s*<header class="blog-lista__cabecera">/);
  assert.match(archivos.get('blog/entrada-minima/index.html'), /<main>\s*<div class="ej-adorno" aria-hidden="true"><\/div>\s*<article class="blog-articulo">/);
});

test('un sitio nuevo funciona sin tocar el generador', () => {
  const raiz = raizTemporal();
  fs.renameSync(path.join(raiz, 'ejemplo'), path.join(raiz, 'nuevo'));
  const config = path.join(raiz, 'nuevo', '_blog', 'sitio.json');
  fs.writeFileSync(config, JSON.stringify({
    ...JSON.parse(fs.readFileSync(config, 'utf8')), id: 'nuevo', nombre: 'Nuevo', url: 'https://nuevo.test/',
  }));
  fs.writeFileSync(path.join(raiz, 'nuevo', 'contenido', 'entradas', '2026-11-01-hola.md'), entrada({ sitio: 'nuevo' }));
  const { archivos } = construir({ sitio: 'nuevo', base: raiz, hoy: HOY });
  assert.match(archivos.get('blog/hola/index.html'), /<title>Una entrada · Nuevo<\/title>/);
  assert.match(archivos.get('blog/hola/index.html'), /<link rel="canonical" href="https:\/\/nuevo\.test\/blog\/hola\/">/);
});

test('el generador no contiene nombres de sitios, colores ni tipografías', () => {
  const carpeta = RAIZ;
  const fuentes = ['construir.js', ...fs.readdirSync(path.join(carpeta, 'lib')).map((n) => `lib/${n}`)];
  for (const nombre of fuentes) {
    const codigo = fs.readFileSync(path.join(carpeta, nombre), 'utf8');
    assert.doesNotMatch(codigo, /gissejo|futuras\.lat|detective|tesela|['"`\/](?:futuras|ejemplo)['"`\/]/i, `${nombre} nombra un sitio`);
    assert.doesNotMatch(codigo, /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgb\(|hsl\(|font-family|sans-serif/i, `${nombre} trae colores o tipografías`);
  }
});

test('direcciones y fechas', () => {
  assert.equal(aDireccion('Genealogía'), 'genealogia');
  assert.equal(aDireccion('  Cómo empecé: ¡mis bisabuelos!  '), 'como-empece-mis-bisabuelos');
  assert.equal(fechaLarga('2026-11-28'), '28 de noviembre de 2026');
  assert.equal(fechaLarga('2027-01-05'), '5 de enero de 2027');
});

test('--servir: entrega páginas, redirige carpetas y no sale de _publico/', async () => {
  const raiz = copiaDeEjemplo();
  construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  const servidor = await servir(path.join(raiz, 'ejemplo', '_publico'), 0);
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try {
    const lista = await fetch(`${base}/blog/`);
    assert.equal(lista.status, 200);
    assert.match(lista.headers.get('content-type'), /text\/html/);
    assert.match(await lista.text(), /blog-lista__entradas/);
    assert.match((await fetch(`${base}/blog/feed.xml`)).headers.get('content-type'), /xml/);
    assert.equal((await fetch(`${base}/blog`, { redirect: 'manual' })).status, 301);
    assert.equal((await fetch(`${base}/no-existe/`)).status, 404);
    assert.equal((await fetch(`${base}/%2e%2e/_blog/sitio.json`)).status, 404);
  } finally {
    servidor.close();
  }
});

test('contenido fuera del sitio: se indica con la opción contenido', () => {
  const raiz = raizTemporal();
  const central = path.join(raiz, 'central', 'contenido', 'ejemplo');
  fs.mkdirSync(path.join(central, 'entradas'), { recursive: true });
  fs.mkdirSync(path.join(central, 'imagenes'), { recursive: true });
  fs.writeFileSync(path.join(central, 'entradas', '2026-11-01-desde-afuera.md'), entrada());
  fs.writeFileSync(path.join(central, 'imagenes', 'foto.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  fs.rmSync(path.join(raiz, 'ejemplo', 'contenido'), { recursive: true });

  const r = construir({ sitio: 'ejemplo', contenido: 'central/contenido/ejemplo', base: raiz, hoy: HOY });
  const publico = path.join(raiz, 'ejemplo', '_publico');
  assert.ok(fs.existsSync(path.join(publico, 'blog', 'desde-afuera', 'index.html')));
  assert.ok(fs.existsSync(path.join(publico, 'blog', 'imagenes', 'foto.svg')));
  assert.equal(r.publicadas[0].archivo, 'central/contenido/ejemplo/entradas/2026-11-01-desde-afuera.md');
});

test('parado en la carpeta del sitio no hace falta indicar nada', () => {
  const raiz = copiaDeEjemplo();
  const r = construir({ base: path.join(raiz, 'ejemplo'), hoy: HOY });
  assert.equal(r.publicadas.length, 3);
  assert.equal(r.salida, '_publico');
  assert.equal(r.publicadas[0].archivo, 'contenido/entradas/2026-11-20-entrada-completa.md');
});

test('las entradas en Markdown y los archivos de trabajo no se copian a _publico/', () => {
  const raiz = copiaDeEjemplo();
  const sitio = path.join(raiz, 'ejemplo');
  for (const nombre of ['package.json', 'package-lock.json', '.gitignore', '_redirects']) fs.writeFileSync(path.join(sitio, nombre), '');
  construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  const copiados = fs.readdirSync(path.join(sitio, '_publico')).sort();
  assert.deepEqual(copiados, ['_redirects', 'blog', 'estilos', 'imagenes', 'index.html']);
});

test('contenido traído a una subcarpeta del sitio: no se publica nada de esa carpeta', () => {
  const raiz = raizTemporal();
  const sitio = path.join(raiz, 'ejemplo');
  fs.rmSync(path.join(sitio, 'contenido'), { recursive: true });
  // Como queda al clonar el repositorio de contenido dentro del sitio.
  const propio = path.join(sitio, '.contenido', 'contenido', 'ejemplo', 'entradas');
  const ajeno = path.join(sitio, '.contenido', 'contenido', 'otro-sitio', 'entradas');
  fs.mkdirSync(propio, { recursive: true });
  fs.mkdirSync(ajeno, { recursive: true });
  fs.writeFileSync(path.join(propio, '2026-11-01-propia.md'), entrada());
  fs.writeFileSync(path.join(ajeno, '2026-11-01-borrador-ajeno.md'), entrada({ sitio: 'otro-sitio', extra: 'borrador: true' }));

  construir({ sitio: 'ejemplo', contenido: 'ejemplo/.contenido/contenido/ejemplo', base: raiz, hoy: HOY });
  const publico = path.join(sitio, '_publico');
  assert.ok(fs.existsSync(path.join(publico, 'blog', 'propia', 'index.html')));
  assert.ok(!fs.existsSync(path.join(publico, '.contenido')));
  assert.equal(listar(publico).filter((a) => a.endsWith('.md')).length, 0);
});

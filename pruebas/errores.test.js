// Cada error de la sección «Errores» detiene la construcción con su mensaje.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from '../construir.js';
import { ErrorDeConstruccion } from '../lib/errores.js';
import { raizTemporal, escribirEntrada, entrada, HOY } from './ayudas.js';

const ARCHIVO = '2026-11-01-una-entrada.md';
const RUTA = `ejemplo/contenido/entradas/${ARCHIVO}`;

// Construye y devuelve la lista de problemas; falla si la construcción no se detuvo.
function problemasDe(raiz) {
  try {
    construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  } catch (e) {
    assert.ok(e instanceof ErrorDeConstruccion, `error inesperado: ${e.stack}`);
    assert.ok(!fs.existsSync(path.join(raiz, 'ejemplo', '_publico')), 'no tiene que publicar nada');
    return e.problemas;
  }
  assert.fail('la construcción tendría que haberse detenido');
}

function conEntrada(nombre, contenido) {
  const raiz = raizTemporal();
  escribirEntrada(raiz, nombre, contenido);
  return problemasDe(raiz);
}

test('falta titulo', () => {
  assert.deepEqual(conEntrada(ARCHIVO, entrada({ titulo: null })), [`${RUTA}: le falta titulo.`]);
});

test('falta fecha', () => {
  assert.deepEqual(conEntrada(ARCHIVO, entrada({ fecha: null })), [`${RUTA}: le falta fecha.`]);
});

test('falta sitio', () => {
  assert.deepEqual(conEntrada(ARCHIVO, entrada({ sitio: null })), [`${RUTA}: le falta sitio.`]);
});

test('cuerpo vacío', () => {
  assert.deepEqual(conEntrada(ARCHIVO, entrada({ cuerpo: '   ' })), [`${RUTA}: el cuerpo está vacío.`]);
});

test('fecha con otro formato o inexistente', () => {
  for (const fecha of ['28/11/2026', '2026-11-1', '2026-02-30']) {
    const [problema] = conEntrada(ARCHIVO, entrada({ fecha }));
    assert.match(problema, /no tiene el formato AAAA-MM-DD/);
    assert.ok(problema.startsWith(RUTA));
  }
});

test('sitio que no coincide con la carpeta', () => {
  assert.deepEqual(conEntrada(ARCHIVO, entrada({ sitio: 'otro' })), [
    `${RUTA}: el campo sitio dice «otro» pero este sitio es «ejemplo».`,
  ]);
});

test('portada sin portada_alt', () => {
  assert.deepEqual(conEntrada(ARCHIVO, entrada({ extra: 'portada: /blog/imagenes/x.jpg' })), [
    `${RUTA}: tiene portada pero le falta portada_alt.`,
  ]);
});

test('la misma dirección con y sin fecha en el nombre también choca', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, 'misma.md', entrada());
  escribirEntrada(raiz, '2026-11-02-misma.md', entrada({ fecha: '2026-11-02' }));
  assert.match(problemasDe(raiz)[0], /daría la misma dirección que .*\(\/blog\/misma\/\)/);
});

test('actualizado con otro formato', () => {
  const [problema] = conEntrada(ARCHIVO, entrada({ extra: 'actualizado: 3 de diciembre' }));
  assert.match(problema, /la fecha de actualizado «3 de diciembre» no tiene el formato AAAA-MM-DD/);
});

test('dos entradas con la misma dirección', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-misma.md', entrada());
  escribirEntrada(raiz, '2026-11-02-misma.md', entrada({ fecha: '2026-11-02' }));
  const [problema] = problemasDe(raiz);
  assert.match(problema, /2026-11-02-misma\.md: daría la misma dirección que .*2026-11-01-misma\.md/);
});

test('nombre de archivo que no es nombre.md en minúsculas, sin acentos ni espacios', () => {
  for (const nombre of ['Con Mayúsculas.md', '2026-11-01-Con Mayúsculas.md', 'acentuación.md', '2026-11-01-nota.txt', 'guion_bajo.md', '-empieza-con-guion.md']) {
    const [problema] = conEntrada(nombre, entrada());
    assert.match(problema, /el nombre del archivo tiene que ser nombre\.md, en minúsculas, sin acentos ni espacios, con guiones/);
    assert.ok(problema.includes(nombre));
  }
});

test('campo con nombre desconocido', () => {
  const [problema] = conEntrada(ARCHIVO, entrada({ extra: 'título: Otro' }));
  assert.match(problema, /no conozco el campo «título»/);
});

test('falta un archivo de _blog', () => {
  for (const nombre of ['sitio.json', 'marco.html', 'suscripcion.html']) {
    const raiz = raizTemporal();
    fs.rmSync(path.join(raiz, 'ejemplo', '_blog', nombre));
    assert.deepEqual(problemasDe(raiz), [`ejemplo/_blog/${nombre}: falta el archivo.`]);
  }
});

test('falta un marcador obligatorio del marco', () => {
  for (const marcador of ['{{titulo_pagina}}', '{{metadatos}}', '{{contenido}}']) {
    const raiz = raizTemporal();
    const marco = path.join(raiz, 'ejemplo', '_blog', 'marco.html');
    fs.writeFileSync(marco, fs.readFileSync(marco, 'utf8').replace(marcador, ''));
    assert.deepEqual(problemasDe(raiz), [`ejemplo/_blog/marco.html: falta el marcador ${marcador}.`]);
  }
});

test('junta todos los problemas en una sola pasada', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, '2026-11-01-a.md', entrada({ titulo: null }));
  escribirEntrada(raiz, '2026-11-02-b.md', entrada({ fecha: 'ayer' }));
  assert.equal(problemasDe(raiz).length, 2);
});

test('un borrador incompleto avisa pero no detiene', () => {
  const raiz = raizTemporal();
  escribirEntrada(raiz, ARCHIVO, entrada({ extra: 'borrador: true', cuerpo: '' }));
  const r = construir({ sitio: 'ejemplo', base: raiz, hoy: HOY });
  assert.equal(r.publicadas.length, 0);
  assert.match(r.avisos.join('\n'), /el cuerpo está vacío/);
});

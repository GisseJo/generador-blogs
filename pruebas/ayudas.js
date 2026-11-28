// Arma sitios de prueba en una carpeta temporal, a partir del sitio «ejemplo».
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const HOY = '2026-11-28';

// Crea una raíz temporal con ejemplo/ (sin entradas) y devuelve su ruta.
export function raizTemporal() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'generador-blog-'));
  fs.cpSync(path.join(RAIZ, 'ejemplo'), path.join(raiz, 'ejemplo'), {
    recursive: true,
    filter: (origen) => !['_publico', 'contenido'].includes(path.basename(origen)),
  });
  fs.mkdirSync(path.join(raiz, 'ejemplo', 'contenido', 'entradas'), { recursive: true });
  fs.mkdirSync(path.join(raiz, 'ejemplo', 'contenido', 'imagenes'), { recursive: true });
  return raiz;
}

export function escribirEntrada(raiz, nombre, contenido) {
  fs.writeFileSync(path.join(raiz, 'ejemplo', 'contenido', 'entradas', nombre), contenido);
}

// Una entrada válida mínima; «campos» pisa o agrega líneas del encabezado.
export function entrada({ titulo = 'Una entrada', fecha = '2026-11-01', sitio = 'ejemplo', extra = '', cuerpo = 'Un párrafo.' } = {}) {
  const lineas = [];
  if (titulo !== null) lineas.push(`titulo: ${titulo}`);
  if (fecha !== null) lineas.push(`fecha: ${fecha}`);
  if (sitio !== null) lineas.push(`sitio: ${sitio}`);
  if (extra) lineas.push(extra);
  return `---\n${lineas.join('\n')}\n---\n\n${cuerpo}\n`;
}

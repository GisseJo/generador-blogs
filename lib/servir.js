// Vista previa local: sirve <sitio>/_publico/ y reconstruye cuando cambia algo.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
};

function responder(res, estado, texto) {
  res.writeHead(estado, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(texto);
}

export function servir(carpeta, puerto) {
  const servidor = http.createServer((req, res) => {
    let ruta;
    try {
      ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return responder(res, 400, 'Dirección no válida.');
    }
    let archivo = path.join(carpeta, ruta);
    if (archivo !== carpeta && !archivo.startsWith(carpeta + path.sep)) {
      return responder(res, 403, 'No permitido.');
    }
    if (fs.existsSync(archivo) && fs.statSync(archivo).isDirectory()) {
      if (!ruta.endsWith('/')) {
        res.writeHead(301, { Location: `${ruta}/` });
        return res.end();
      }
      archivo = path.join(archivo, 'index.html');
    }
    if (!fs.existsSync(archivo)) return responder(res, 404, `No existe: ${ruta}`);
    res.writeHead(200, {
      'Content-Type': TIPOS[path.extname(archivo).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(archivo).pipe(res);
  });

  return new Promise((resolver, rechazar) => {
    servidor.once('error', rechazar);
    servidor.listen(puerto, '127.0.0.1', () => resolver(servidor));
  });
}

// Llama a «alCambiar» cuando cambia algo en las carpetas dadas, salvo dentro de _publico/.
export function vigilar(carpetas, alCambiar) {
  let espera = null;
  for (const carpeta of carpetas) {
    if (!fs.existsSync(carpeta)) continue;
    try {
      fs.watch(carpeta, { recursive: true }, (_evento, nombre) => {
        if (nombre && ['_publico', 'node_modules', '.git'].includes(nombre.split(path.sep)[0])) return;
        clearTimeout(espera);
        espera = setTimeout(alCambiar, 250);
      });
    } catch {
      // Sin vigilancia en este sistema: la vista previa sigue funcionando sin reconstruir sola.
    }
  }
}

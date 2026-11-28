// Escribe <sitio>/_publico/: la copia del sitio estático, las imágenes del blog
// y las páginas generadas.
import fs from 'node:fs';
import path from 'node:path';

// Lo que nunca se copia desde la carpeta del sitio.
const NO_COPIAR = new Set(['_blog', '_publico', 'netlify.toml', 'blog', 'node_modules', '.git', '.DS_Store']);

// archivos: Map de ruta dentro de _publico («blog/index.html») a contenido.
export function publicar(raiz, sitio, archivos) {
  const avisos = [];
  const destino = path.join(sitio.carpeta, '_publico');
  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(destino, { recursive: true });

  for (const nombre of fs.readdirSync(sitio.carpeta)) {
    if (nombre === 'blog') {
      avisos.push(`${sitio.id}/blog/: es una carpeta estática y no se copia. La reemplaza el blog generado.`);
    }
    if (NO_COPIAR.has(nombre)) continue;
    fs.cpSync(path.join(sitio.carpeta, nombre), path.join(destino, nombre), {
      recursive: true,
      filter: (origen) => path.basename(origen) !== '.DS_Store',
    });
  }

  const imagenes = path.join(raiz, 'contenido', sitio.id, 'imagenes');
  if (fs.existsSync(imagenes)) {
    fs.cpSync(imagenes, path.join(destino, 'blog', 'imagenes'), {
      recursive: true,
      filter: (origen) => path.basename(origen) !== '.DS_Store',
    });
  }

  for (const [ruta, contenido] of archivos) {
    const archivo = path.join(destino, ruta);
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    fs.writeFileSync(archivo, contenido);
  }

  return avisos;
}

// ¿Existe la imagen a la que apunta una dirección del sitio («/blog/imagenes/x.jpg»)?
// Devuelve null cuando no se puede saber (direcciones externas o relativas).
export function existeImagen(raiz, sitio, direccion) {
  if (!direccion.startsWith('/') || direccion.startsWith('//')) return null;
  const limpia = decodeURIComponent(direccion.split(/[?#]/)[0]);
  const prefijo = '/blog/imagenes/';
  const archivo = limpia.startsWith(prefijo)
    ? path.join(raiz, 'contenido', sitio.id, 'imagenes', limpia.slice(prefijo.length))
    : path.join(sitio.carpeta, limpia);
  return fs.existsSync(archivo);
}

// Escribe <sitio>/_publico/: la copia del sitio estático, las imágenes del blog
// y las páginas generadas.
import fs from 'node:fs';
import path from 'node:path';

// Lo que nunca se copia desde la carpeta del sitio.
const NO_COPIAR = new Set([
  '_blog', '_publico', 'blog', 'netlify.toml', 'node_modules', 'package.json', 'package-lock.json',
  '.git', '.gitignore', '.github', '.netlify', '.nvmrc', '.node-version', '.DS_Store',
]);

// archivos: Map de ruta dentro de _publico («blog/index.html») a contenido.
export function publicar(sitio, carpetaContenido, archivos, nombrar) {
  const avisos = [];
  const destino = path.join(sitio.carpeta, '_publico');
  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(destino, { recursive: true });

  for (const nombre of fs.readdirSync(sitio.carpeta)) {
    if (nombre === 'blog') {
      avisos.push(`${nombrar(path.join(sitio.carpeta, 'blog'))}/: es una carpeta estática y no se copia. La reemplaza el blog generado.`);
    }
    if (NO_COPIAR.has(nombre)) continue;
    // Las entradas en Markdown no se publican, aunque vivan dentro del sitio:
    // se saltea la carpeta de contenido y cualquier carpeta que la contenga.
    const dentro = path.relative(path.resolve(sitio.carpeta, nombre), path.resolve(carpetaContenido));
    if (dentro === '' || (!dentro.startsWith('..') && !path.isAbsolute(dentro))) continue;
    fs.cpSync(path.join(sitio.carpeta, nombre), path.join(destino, nombre), {
      recursive: true,
      filter: (origen) => path.basename(origen) !== '.DS_Store',
    });
  }

  const imagenes = path.join(carpetaContenido, 'imagenes');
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
export function existeImagen(sitio, carpetaContenido, direccion) {
  if (!direccion.startsWith('/') || direccion.startsWith('//')) return null;
  const limpia = decodeURIComponent(direccion.split(/[?#]/)[0]);
  const prefijo = '/blog/imagenes/';
  const archivo = limpia.startsWith(prefijo)
    ? path.join(carpetaContenido, 'imagenes', limpia.slice(prefijo.length))
    : path.join(sitio.carpeta, limpia);
  return fs.existsSync(archivo);
}

// Lee y valida los archivos que cada sitio aporta en su carpeta _blog/.
import fs from 'node:fs';
import path from 'node:path';
import { ErrorDeConstruccion } from './errores.js';

const MARCADORES_OBLIGATORIOS = ['{{titulo_pagina}}', '{{metadatos}}', '{{contenido}}'];
const CAMPOS_OBLIGATORIOS = ['id', 'nombre', 'url', 'zona_horaria', 'titulo_blog', 'texto_blog_vacio'];

function leerSiExiste(archivo) {
  return fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8') : null;
}

export function leerSitio(raiz, id) {
  const carpeta = path.join(raiz, id);
  const carpetaBlog = path.join(carpeta, '_blog');
  const rel = (nombre) => `${id}/_blog/${nombre}`;
  const problemas = [];

  if (!fs.existsSync(carpeta)) {
    throw new ErrorDeConstruccion(`${id}/: no existe la carpeta del sitio.`);
  }

  const textoConfig = leerSiExiste(path.join(carpetaBlog, 'sitio.json'));
  const marco = leerSiExiste(path.join(carpetaBlog, 'marco.html'));
  const suscripcion = leerSiExiste(path.join(carpetaBlog, 'suscripcion.html'));

  let config = null;
  if (textoConfig === null) {
    problemas.push(`${rel('sitio.json')}: falta el archivo.`);
  } else {
    try {
      config = JSON.parse(textoConfig);
    } catch (e) {
      problemas.push(`${rel('sitio.json')}: no es JSON válido (${e.message}).`);
    }
  }

  if (config) {
    for (const campo of CAMPOS_OBLIGATORIOS) {
      if (typeof config[campo] !== 'string' || config[campo].trim() === '') {
        problemas.push(`${rel('sitio.json')}: falta el campo ${campo}.`);
      }
    }
    if (typeof config.id === 'string' && config.id !== id) {
      problemas.push(`${rel('sitio.json')}: el campo id dice «${config.id}» pero la carpeta se llama «${id}».`);
    }
    if (typeof config.url === 'string' && !/^https?:\/\/[^/]+/.test(config.url)) {
      problemas.push(`${rel('sitio.json')}: el campo url tiene que empezar con https://.`);
    }
    if (typeof config.zona_horaria === 'string' && config.zona_horaria) {
      try {
        new Intl.DateTimeFormat('en-CA', { timeZone: config.zona_horaria });
      } catch {
        problemas.push(`${rel('sitio.json')}: la zona horaria «${config.zona_horaria}» no existe.`);
      }
    }
    const porPagina = config.entradas_por_pagina ?? 10;
    if (!Number.isInteger(porPagina) || porPagina < 1) {
      problemas.push(`${rel('sitio.json')}: entradas_por_pagina tiene que ser un número entero mayor que cero.`);
    }
  }

  if (marco === null) {
    problemas.push(`${rel('marco.html')}: falta el archivo.`);
  } else {
    for (const marcador of MARCADORES_OBLIGATORIOS) {
      if (!marco.includes(marcador)) {
        problemas.push(`${rel('marco.html')}: falta el marcador ${marcador}.`);
      }
    }
  }

  if (suscripcion === null) {
    problemas.push(`${rel('suscripcion.html')}: falta el archivo.`);
  }

  if (problemas.length) throw new ErrorDeConstruccion(problemas);

  return {
    id,
    carpeta,
    config: {
      ...config,
      url: config.url.replace(/\/+$/, ''),
      entradas_por_pagina: config.entradas_por_pagina ?? 10,
    },
    marco,
    suscripcion: suscripcion.trim(),
    adornosLista: leerSiExiste(path.join(carpetaBlog, 'adornos-lista.html'))?.trim() || null,
    adornosArticulo: leerSiExiste(path.join(carpetaBlog, 'adornos-articulo.html'))?.trim() || null,
  };
}

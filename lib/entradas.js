// Lee las entradas de contenido/<sitio>/entradas/ y las valida.
import fs from 'node:fs';
import path from 'node:path';
import { parse as leerYaml } from 'yaml';
import { ErrorDeConstruccion } from './errores.js';
import { esFechaValida } from './texto.js';

const CAMPOS = ['titulo', 'fecha', 'actualizado', 'sitio', 'autora', 'resumen', 'portada', 'portada_alt', 'etiquetas', 'borrador'];
// nombre.md, o con la fecha adelante: AAAA-MM-DD-nombre.md. La dirección es el nombre, sin la fecha.
const NOMBRE_ARCHIVO = /^(?:(\d{4}-\d{2}-\d{2})-)?([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
// Nombres que ya ocupa el propio blog dentro de /blog/.
const DIRECCIONES_RESERVADAS = ['pagina', 'etiqueta', 'imagenes'];

function separarEncabezado(texto) {
  const m = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(texto);
  if (!m) return null;
  return { yaml: m[1], cuerpo: texto.slice(m[0].length) };
}

function textoDe(valor) {
  if (typeof valor === 'string') return valor.trim();
  if (typeof valor === 'number') return String(valor);
  return '';
}

// Devuelve { entrada, problemas }. La entrada es null si el archivo no se pudo leer.
function leerEntrada(archivo, rel, idSitio) {
  const problemas = [];
  const nombre = path.basename(archivo);
  const partesNombre = NOMBRE_ARCHIVO.exec(nombre);
  if (!partesNombre) {
    problemas.push(
      `${rel}: el nombre del archivo tiene que ser nombre.md, en minúsculas, sin acentos ni espacios, con guiones ` +
      '(puede llevar la fecha adelante: AAAA-MM-DD-nombre.md).',
    );
  } else if (DIRECCIONES_RESERVADAS.includes(partesNombre[2])) {
    problemas.push(`${rel}: el nombre «${partesNombre[2]}» está reservado por el blog. Usá otro.`);
  }

  const partes = separarEncabezado(fs.readFileSync(archivo, 'utf8'));
  if (!partes) {
    problemas.push(`${rel}: no tiene encabezado. El archivo tiene que empezar con los campos entre dos líneas «---».`);
    return { entrada: null, problemas };
  }

  let datos;
  try {
    datos = leerYaml(partes.yaml) ?? {};
  } catch (e) {
    problemas.push(`${rel}: el encabezado no se puede leer (${e.message.split('\n')[0]}).`);
    return { entrada: null, problemas };
  }
  if (typeof datos !== 'object' || Array.isArray(datos)) {
    problemas.push(`${rel}: el encabezado tiene que ser una lista de campos con la forma «campo: valor».`);
    return { entrada: null, problemas };
  }

  for (const campo of Object.keys(datos)) {
    if (!CAMPOS.includes(campo)) {
      problemas.push(`${rel}: no conozco el campo «${campo}». Los campos válidos son: ${CAMPOS.join(', ')}.`);
    }
  }

  const titulo = textoDe(datos.titulo);
  const fecha = textoDe(datos.fecha);
  const sitio = textoDe(datos.sitio);
  const portada = textoDe(datos.portada);
  const portadaAlt = textoDe(datos.portada_alt);
  const cuerpo = partes.cuerpo.trim();

  if (!titulo) problemas.push(`${rel}: le falta titulo.`);
  if (!fecha) problemas.push(`${rel}: le falta fecha.`);
  else if (!esFechaValida(fecha)) {
    problemas.push(`${rel}: la fecha «${fecha}» no tiene el formato AAAA-MM-DD o no es un día que exista.`);
  }
  const actualizado = textoDe(datos.actualizado);
  if (actualizado && !esFechaValida(actualizado)) {
    problemas.push(`${rel}: la fecha de actualizado «${actualizado}» no tiene el formato AAAA-MM-DD o no es un día que exista.`);
  }
  if (!sitio) problemas.push(`${rel}: le falta sitio.`);
  else if (sitio !== idSitio) {
    problemas.push(`${rel}: el campo sitio dice «${sitio}» pero este sitio es «${idSitio}».`);
  }
  if (!cuerpo) problemas.push(`${rel}: el cuerpo está vacío.`);
  if (portada && !portadaAlt) problemas.push(`${rel}: tiene portada pero le falta portada_alt.`);

  let etiquetas = [];
  if (datos.etiquetas != null) {
    if (Array.isArray(datos.etiquetas) && datos.etiquetas.every((e) => textoDe(e))) {
      etiquetas = datos.etiquetas.map(textoDe);
    } else {
      problemas.push(`${rel}: etiquetas tiene que ser una lista, por ejemplo [genealogía, archivo].`);
    }
  }
  if (datos.borrador != null && typeof datos.borrador !== 'boolean') {
    problemas.push(`${rel}: borrador solo puede ser true o false.`);
  }

  return {
    problemas,
    entrada: {
      archivo: rel,
      direccion: partesNombre ? partesNombre[2] : null,
      fechaArchivo: partesNombre ? partesNombre[1] : null,
      titulo,
      fecha,
      actualizado: actualizado || null,
      autora: textoDe(datos.autora) || null,
      resumen: textoDe(datos.resumen) || null,
      portada: portada || null,
      portadaAlt: portadaAlt || null,
      etiquetas,
      borrador: datos.borrador === true,
      cuerpo,
    },
  };
}

// Devuelve las entradas publicables, de la más reciente a la más antigua.
// Lanza ErrorDeConstruccion con todos los problemas juntos si alguna entrada no es válida.
// carpetaContenido: la carpeta que tiene entradas/ e imagenes/.
export function leerEntradas(carpetaContenido, idSitio, hoy, nombrar) {
  const carpeta = path.join(carpetaContenido, 'entradas');
  const relCarpeta = nombrar(carpeta);
  const avisos = [];
  const problemas = [];
  const entradas = [];

  if (!fs.existsSync(carpeta)) {
    avisos.push(`${relCarpeta}/: la carpeta no existe, así que el blog sale vacío.`);
    return { publicadas: [], borradores: [], futuras: [], avisos };
  }

  const nombres = fs.readdirSync(carpeta).filter((n) => !n.startsWith('.')).sort();
  for (const nombre of nombres) {
    const archivo = path.join(carpeta, nombre);
    const rel = `${relCarpeta}/${nombre}`;
    if (fs.statSync(archivo).isDirectory()) {
      problemas.push(`${rel}: es una carpeta. En entradas/ solo van archivos AAAA-MM-DD-nombre.md.`);
      continue;
    }
    const leida = leerEntrada(archivo, rel, idSitio);
    // Un borrador puede estar a medio escribir: sus problemas se avisan, pero no detienen nada.
    if (leida.entrada?.borrador) {
      avisos.push(...leida.problemas.map((p) => `${p} (Es un borrador, así que no detiene la construcción.)`));
    } else {
      problemas.push(...leida.problemas);
    }
    if (leida.entrada) entradas.push(leida.entrada);
  }

  const porDireccion = new Map();
  for (const e of entradas) {
    if (!e.direccion) continue;
    const previa = porDireccion.get(e.direccion);
    if (previa) {
      problemas.push(
        `${e.archivo}: daría la misma dirección que ${previa.archivo} (/blog/${e.direccion}/). Cambiá el nombre de uno de los dos.`,
      );
    } else {
      porDireccion.set(e.direccion, e);
    }
  }

  if (problemas.length) throw new ErrorDeConstruccion(problemas);

  for (const e of entradas) {
    if (!e.borrador && e.actualizado && e.actualizado <= e.fecha) {
      avisos.push(`${e.archivo}: la fecha de actualizado (${e.actualizado}) no es posterior a la fecha de la entrada (${e.fecha}). No se muestra.`);
      e.actualizado = null;
    }
  }

  for (const e of entradas) {
    if (!e.borrador && e.fechaArchivo && e.fechaArchivo !== e.fecha) {
      avisos.push(`${e.archivo}: la fecha del nombre (${e.fechaArchivo}) no coincide con el campo fecha (${e.fecha}). Se usa la del campo.`);
    }
  }

  const borradores = entradas.filter((e) => e.borrador);
  const futuras = entradas.filter((e) => !e.borrador && e.fecha > hoy);
  const publicadas = entradas
    .filter((e) => !e.borrador && e.fecha <= hoy)
    .sort((a, b) => (a.fecha === b.fecha ? a.direccion.localeCompare(b.direccion) : b.fecha.localeCompare(a.fecha)));

  return { publicadas, borradores, futuras, avisos };
}

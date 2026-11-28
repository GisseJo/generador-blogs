// Feed RSS 2.0 con las entradas más recientes. Todas las direcciones son
// absolutas, porque el feed alimenta el envío por correo.
import { desfaseDe } from './texto.js';

const DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CANTIDAD = 20;

function x(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// «2026-11-20» -> «Fri, 20 Nov 2026 00:00:00 -0600»
function fechaRss(fecha, zonaHoraria) {
  const [a, m, d] = fecha.split('-').map(Number);
  const dia = DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  const desfase = desfaseDe(fecha, zonaHoraria).replace(':', '');
  return `${dia}, ${String(d).padStart(2, '0')} ${MESES[m - 1]} ${a} 00:00:00 ${desfase}`;
}

function resolver(valor, base) {
  if (!valor.trim()) return valor;
  try {
    return new URL(valor.replace(/&amp;/g, '&'), base).href.replace(/&/g, '&amp;');
  } catch {
    return valor;
  }
}

// Vuelve absolutas las direcciones de enlaces e imágenes de un HTML.
// base: la dirección absoluta de la página donde vive ese HTML.
export function absolutizarHtml(html, base) {
  return html
    .replace(/(\s(?:href|src|poster|action)\s*=\s*)(["'])(.*?)\2/gi,
      (_, antes, comilla, valor) => `${antes}${comilla}${resolver(valor, base)}${comilla}`)
    .replace(/(\ssrcset\s*=\s*)(["'])(.*?)\2/gi, (_, antes, comilla, valor) => {
      const partes = valor.split(',').map((parte) => {
        const [direccion, ...resto] = parte.trim().split(/\s+/);
        return [resolver(direccion, base), ...resto].join(' ');
      });
      return `${antes}${comilla}${partes.join(', ')}${comilla}`;
    });
}

export function generarFeed(sitio, publicadas) {
  const { config } = sitio;
  const recientes = publicadas.slice(0, CANTIDAD);
  const urlBlog = `${config.url}/blog/`;

  const items = recientes.map((entrada) => {
    const url = `${urlBlog}${entrada.direccion}/`;
    const cuerpo = absolutizarHtml(entrada.html, url).replace(/\]\]>/g, ']]]]><![CDATA[>');
    const lineas = [
      '<item>',
      `  <title>${x(entrada.titulo)}</title>`,
      `  <link>${x(url)}</link>`,
      `  <guid isPermaLink="true">${x(url)}</guid>`,
      `  <pubDate>${fechaRss(entrada.fecha, config.zona_horaria)}</pubDate>`,
    ];
    if (entrada.autoraFinal) lineas.push(`  <dc:creator>${x(entrada.autoraFinal)}</dc:creator>`);
    lineas.push(`  <description>${x(entrada.resumenFinal)}</description>`);
    lineas.push(`  <content:encoded><![CDATA[${cuerpo}]]></content:encoded>`);
    lineas.push('</item>');
    return lineas.join('\n');
  });

  const canal = [
    `<title>${x(`${config.titulo_blog} · ${config.nombre}`)}</title>`,
    `<link>${x(urlBlog)}</link>`,
    `<description>${x(config.descripcion_blog || config.titulo_blog)}</description>`,
    `<language>${x(config.idioma || 'es')}</language>`,
    `<atom:link href="${x(`${urlBlog}feed.xml`)}" rel="self" type="application/rss+xml"/>`,
  ];
  if (recientes.length) canal.push(`<lastBuildDate>${fechaRss(recientes[0].fecha, config.zona_horaria)}</lastBuildDate>`);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    ...canal,
    ...items,
    '</channel>',
    '</rss>',
    '',
  ].join('\n');
}

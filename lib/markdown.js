// Convierte el cuerpo de una entrada de Markdown a HTML estándar, sin clases.
// Solo tres casos llevan envoltura fija: imagen con pie, tabla y notas al pie.
import MarkdownIt from 'markdown-it';
import notasAlPie from 'markdown-it-footnote';
import { escaparHtml } from './texto.js';

function numeroDeNota(meta) {
  return meta.id + 1;
}

function idDeLlamada(meta) {
  return `llamada-${numeroDeNota(meta)}${meta.subId > 0 ? `-${meta.subId + 1}` : ''}`;
}

// «link.com» o «www.sitio.org/pagina» escritos sin https:// son casi siempre
// un sitio externo, no una página de este blog. Las direcciones que terminan
// como un archivo («foto.jpg», «pagina.html») se dejan como están.
const PARECE_DOMINIO = /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#:].*)?$/i;
const TERMINA_COMO_ARCHIVO = /\.(?:html?|md|pdf|jpe?g|png|gif|webp|avif|svg|txt|xml|json|css|js|zip|mp3|mp4|mov|docx?|xlsx?|pptx?|csv|epub)$/i;

export function completarEnlace(href) {
  if (!PARECE_DOMINIO.test(href)) return href;
  if (TERMINA_COMO_ARCHIVO.test(href.split(/[/?#]/)[0])) return href;
  return `https://${href}`;
}

function crear() {
  const md = new MarkdownIt({ html: true });
  md.use(notasAlPie);

  // Ajustes sobre la estructura: títulos e imágenes con pie.
  md.core.ruler.push('ajustes_blog', (state) => {
    const t = state.tokens;
    let nivelPrevio = 1; // el h1 es el título de la entrada
    for (let i = 0; i < t.length; i++) {
      if (t[i].type === 'inline') {
        for (const hijo of t[i].children) {
          if (hijo.type === 'link_open') hijo.attrSet('href', completarEnlace(hijo.attrGet('href') ?? ''));
        }
      }
      if (t[i].type === 'heading_open' || t[i].type === 'heading_close') {
        if (t[i].tag === 'h1') {
          t[i].tag = 'h2';
          state.env.traiaH1 = true;
        }
        if (t[i].type === 'heading_open') {
          const nivel = Number(t[i].tag.slice(1));
          if (nivel > nivelPrevio + 1) state.env.saltaNiveles = true;
          nivelPrevio = nivel;
        }
      }
      // Una imagen sola en su párrafo y con título pasa a ser <figure> con <figcaption>.
      if (t[i].type === 'paragraph_open' && t[i + 1]?.type === 'inline' && t[i + 2]?.type === 'paragraph_close') {
        const hijos = t[i + 1].children;
        const imagen = hijos.length === 1 && hijos[0].type === 'image' ? hijos[0] : null;
        const pie = imagen?.attrGet('title');
        if (pie) {
          imagen.attrs = imagen.attrs.filter(([nombre]) => nombre !== 'title');
          const leyenda = new state.Token('html_inline', '', 0);
          leyenda.content = `<figcaption>${escaparHtml(pie)}</figcaption>`;
          hijos.push(leyenda);
          t[i].tag = 'figure';
          t[i + 2].tag = 'figure';
        }
      }
    }
  });

  const reglas = md.renderer.rules;

  const imagenOriginal = reglas.image;
  reglas.image = (tokens, idx, opciones, env, slf) => {
    tokens[idx].attrSet('loading', 'lazy');
    return imagenOriginal(tokens, idx, opciones, env, slf);
  };

  // Los bloques de código salen sin la clase del lenguaje: el cuerpo no lleva clases.
  reglas.fence = (tokens, idx) => `<pre><code>${md.utils.escapeHtml(tokens[idx].content)}</code></pre>\n`;

  reglas.table_open =() => '<div class="blog-tabla"><table>\n';
  reglas.table_close = () => '</table></div>\n';

  reglas.footnote_ref = (tokens, idx) => {
    const { meta } = tokens[idx];
    const n = numeroDeNota(meta);
    return `<sup><a href="#nota-${n}" id="${idDeLlamada(meta)}">${n}</a></sup>`;
  };
  reglas.footnote_block_open = () => '<section class="blog-notas">\n<ol>\n';
  reglas.footnote_block_close = () => '</ol>\n</section>\n';
  reglas.footnote_open = (tokens, idx) => `<li id="nota-${numeroDeNota(tokens[idx].meta)}">`;
  reglas.footnote_anchor = (tokens, idx) =>
    ` <a href="#${idDeLlamada(tokens[idx].meta)}" aria-label="Volver al texto">↩</a>`;

  return md;
}

const md = crear();

// Devuelve { html, traiaH1, saltaNiveles }.
export function convertirCuerpo(cuerpo) {
  const env = {};
  const html = md
    .render(cuerpo, env)
    // Las imágenes escritas a mano en HTML también llevan carga diferida.
    .replace(/<img\b(?![^>]*\bloading\s*=)([^>]*?)\s*\/?>/gi, '<img$1 loading="lazy">')
    .trim();
  return { html, traiaH1: env.traiaH1 === true, saltaNiveles: env.saltaNiveles === true };
}

function quitarEntidades(texto) {
  return texto
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function aTextoPlano(html) {
  return quitarEntidades(html.replace(/<sup>[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

// Resumen automático: el primer párrafo en texto plano, cortado en el último
// espacio antes de 160 caracteres, con puntos suspensivos si se cortó.
export function resumenDesde(html, limite = 160) {
  let texto = '';
  for (const m of html.matchAll(/<p>([\s\S]*?)<\/p>/g)) {
    texto = aTextoPlano(m[1]);
    if (texto) break;
  }
  if (!texto) texto = aTextoPlano(html);
  if (texto.length <= limite) return texto;
  const tramo = texto.slice(0, limite);
  const corte = tramo.lastIndexOf(' ');
  return `${(corte > 0 ? tramo.slice(0, corte) : tramo).replace(/[\s,;:.]+$/, '')}…`;
}

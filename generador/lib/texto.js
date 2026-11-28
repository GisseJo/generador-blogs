// Utilidades de texto, direcciones y fechas. Todo con código propio.

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// «Genealogía y Archivo» -> «genealogia-y-archivo»
export function aDireccion(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Acepta solo AAAA-MM-DD y solo días que existen.
export function esFechaValida(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return false;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const fecha = new Date(Date.UTC(a, mes - 1, d));
  return fecha.getUTCFullYear() === a && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === d;
}

// «2026-11-28» -> «28 de noviembre de 2026», sin depender del idioma del sistema.
export function fechaLarga(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

// El desfase de una zona horaria en un día dado, como «-06:00».
export function desfaseDe(fecha, zonaHoraria) {
  const [a, m, d] = fecha.split('-').map(Number);
  const nombre = new Intl.DateTimeFormat('en-US', { timeZone: zonaHoraria, timeZoneName: 'longOffset' })
    .formatToParts(new Date(Date.UTC(a, m - 1, d, 12)))
    .find((p) => p.type === 'timeZoneName').value; // «GMT-06:00» o «GMT»
  return nombre.replace('GMT', '') || '+00:00';
}

// «2026-11-28» -> «2026-11-28T00:00:00-06:00»
export function fechaConDesfase(fecha, zonaHoraria) {
  return `${fecha}T00:00:00${desfaseDe(fecha, zonaHoraria)}`;
}

// El día de hoy, como AAAA-MM-DD, en la zona horaria del sitio.
export function hoyEn(zonaHoraria, ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(ahora);
  const valor = (tipo) => partes.find((p) => p.type === tipo).value;
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

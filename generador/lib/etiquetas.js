// Agrupa las entradas por etiqueta. Dos etiquetas que solo difieren en
// mayúsculas o acentos son la misma.
import { ErrorDeConstruccion } from './errores.js';
import { aDireccion } from './texto.js';

// Devuelve las etiquetas ordenadas por nombre y deja en cada entrada
// «etiquetasResueltas»: [{ nombre, direccion }].
export function agruparEtiquetas(publicadas) {
  const problemas = [];
  const grupos = new Map();

  // De la más nueva a la más antigua: si dos escrituras empatan, gana la más reciente.
  for (const entrada of publicadas) {
    for (const escrita of entrada.etiquetas) {
      const direccion = aDireccion(escrita);
      if (!direccion) {
        problemas.push(`${entrada.archivo}: la etiqueta «${escrita}» no tiene letras ni números.`);
        continue;
      }
      if (!grupos.has(direccion)) grupos.set(direccion, { direccion, escrituras: new Map(), entradas: [] });
      const grupo = grupos.get(direccion);
      grupo.escrituras.set(escrita, (grupo.escrituras.get(escrita) ?? 0) + 1);
      if (!grupo.entradas.includes(entrada)) grupo.entradas.push(entrada);
    }
  }
  if (problemas.length) throw new ErrorDeConstruccion(problemas);

  // El nombre visible es la escritura más usada.
  for (const grupo of grupos.values()) {
    grupo.nombre = [...grupo.escrituras].sort((a, b) => b[1] - a[1])[0][0];
    delete grupo.escrituras;
  }

  for (const entrada of publicadas) {
    const direcciones = [...new Set(entrada.etiquetas.map(aDireccion))];
    entrada.etiquetasResueltas = direcciones.map((d) => ({ nombre: grupos.get(d).nombre, direccion: d }));
  }

  return [...grupos.values()].sort((a, b) => a.direccion.localeCompare(b.direccion));
}

// Un error de construcción junta todos los problemas encontrados,
// para que se puedan corregir de una sola vez.
export class ErrorDeConstruccion extends Error {
  constructor(problemas) {
    const lista = Array.isArray(problemas) ? problemas : [problemas];
    super(lista.join('\n'));
    this.name = 'ErrorDeConstruccion';
    this.problemas = lista;
  }
}

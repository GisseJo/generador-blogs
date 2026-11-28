---
titulo: Entrada completa con todos los elementos
fecha: 2026-11-20
sitio: ejemplo
autora: Otra Autora
resumen: Una entrada de prueba que usa cada elemento que el cuerpo puede llevar.
portada: /blog/imagenes/portada-completa.svg
portada_alt: Ilustración gris de unas montañas con un sol
etiquetas: [Guía, pruebas]
borrador: false
---

Este párrafo abre la entrada con **negritas**, *cursivas* y un [enlace a otra entrada](/blog/entrada-minima/). También lleva una nota al pie[^primera] y `código en línea`.

## Un título de segundo nivel

Un párrafo corriente para medir el interlineado y el ancho de la columna. Tiene que leerse cómodo en un teléfono, con entre sesenta y setenta y cinco caracteres por línea en pantallas grandes.

### Un título de tercer nivel

- Primer punto de una lista
- Segundo punto, con una lista anidada:
  - Un punto anidado
  - Otro punto anidado
- Tercer punto

1. Primer paso
2. Segundo paso
   1. Un paso anidado
   2. Otro paso anidado
3. Tercer paso

> Una cita en bloque. Sirve para revisar el color de acento y la sangría.

![Diagrama con tres cajas: Markdown, generador y páginas](/blog/imagenes/diagrama.svg "El recorrido de una entrada, del archivo a la página.")

Una imagen sin pie queda como imagen simple:

![Ilustración gris de unas montañas con un sol](/blog/imagenes/portada-completa.svg)

---

## Tabla y código

| Campo | Obligatorio | Si falta |
|---|---|---|
| Título | Sí | No se publica |
| Fecha | Sí | No se publica |
| Resumen | No | Se toman las primeras líneas del cuerpo |
| Etiquetas | No | No se muestra la fila de etiquetas |

```js
// Un bloque de código
const saludo = 'Hola';
console.log(saludo);
```

Y un cierre con una segunda nota[^segunda].

[^primera]: La primera nota al pie, con un [enlace](/blog/).
[^segunda]: La segunda nota al pie.

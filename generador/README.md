# Generador de blogs

Un script que toma entradas escritas en Markdown y arma las páginas de blog de cada sitio: la lista, los artículos, las páginas de etiqueta y el feed RSS. Es el mismo para todos los sitios. La implementación sigue `ESPECIFICACION-BLOG.md`.

```
contenido/<sitio>/entradas/    las entradas, en Markdown
contenido/<sitio>/imagenes/    las imágenes de las entradas
<sitio>/                       el sitio estático
<sitio>/_blog/                 lo que el sitio le da al generador
<sitio>/_publico/              el resultado; se regenera cada vez y no se guarda en git
generador/                     este script
```

## La primera vez

Hace falta Node.js 22 o más nuevo. Una sola vez, desde la carpeta del repositorio:

```bash
npm ci --prefix generador
```

## Cómo escribir una entrada

1. Creá un archivo en `contenido/<sitio>/entradas/` con este nombre:

   ```
   AAAA-MM-DD-titulo-de-la-entrada.md
   ```

   La fecha va adelante. El resto va en minúsculas, sin acentos, sin eñes y sin espacios, con guiones entre palabras. **Ese resto es la dirección de la entrada**: `2026-11-28-como-empece.md` se publica en `/blog/como-empece/`. Una vez publicada, no cambies el nombre del archivo. El título sí se puede corregir cuando quieras.

2. Empezá el archivo con el encabezado, entre dos líneas `---`, y después escribí el cuerpo:

   ```markdown
   ---
   titulo: Cómo empecé a buscar a mis bisabuelos
   fecha: 2026-11-28
   sitio: gissejo
   autora: Gisse Peralta Nondedeu
   resumen: Una línea o dos que resumen la entrada.
   portada: /blog/imagenes/bisabuelos.jpg
   portada_alt: Fotografía antigua de una familia frente a una casa
   etiquetas: [genealogía, archivo]
   borrador: false
   ---

   Cuerpo en Markdown.
   ```

| Campo | Obligatorio | Si falta |
|---|---|---|
| `titulo` | Sí | Error |
| `fecha` | Sí, como `AAAA-MM-DD` | Error |
| `sitio` | Sí, igual al nombre de la carpeta | Error |
| `autora` | No | Se usa la autora por defecto del sitio |
| `resumen` | No | Se arma con el primer párrafo, cortado antes de 160 caracteres |
| `portada` | No | La tarjeta y el artículo salen sin imagen |
| `portada_alt` | Sí, si hay portada | Error |
| `etiquetas` | No | No se muestra la fila de etiquetas |
| `borrador` | No | Se asume `false` |

Los nombres de los campos son exactamente esos, en minúsculas y sin acentos. Si el título lleva dos puntos, ponelo entre comillas: `titulo: "Archivos: por dónde empezar"`.

- **Borradores.** Con `borrador: true` la entrada no aparece en ningún lado. Puede estar a medio escribir: sus problemas salen como avisos y no frenan nada.
- **Fecha futura.** La entrada no aparece hasta ese día, según la zona horaria del sitio.
- **Imágenes.** Guardalas en `contenido/<sitio>/imagenes/` y usalas como `/blog/imagenes/nombre.jpg`.
- **Etiquetas.** «Genealogía», «genealogia» y «GENEALOGÍA» son la misma etiqueta y van a `/blog/etiqueta/genealogia/`.

### Dentro del cuerpo

- Los títulos empiezan en `##`. El título de la entrada ya es el título principal.
- Imagen con pie de foto: una imagen sola en su línea, con el pie entre comillas.

  ```markdown
  ![Texto alternativo](/blog/imagenes/foto.jpg "Este es el pie de foto.")
  ```

- Nota al pie: `Una frase con nota[^1].` y, en otra línea, `[^1]: El texto de la nota.`
- Tablas, citas (`>`), listas, código y HTML escrito a mano funcionan sin nada especial.

## Cómo ver el blog en tu computadora

```bash
node generador/construir.js gissejo --servir
```

Abrí <http://localhost:4321/blog/>. Mientras esté abierta, la vista previa se reconstruye sola cada vez que guardás un cambio; recargá la página para verlo. Se cierra con Ctrl+C. Si el puerto está ocupado, agregá `--puerto=4322`.

Para construir sin levantar la vista previa:

```bash
node generador/construir.js gissejo
```

El resultado queda en `gissejo/_publico/`. Al terminar, el generador lista las entradas publicadas, los borradores, las que tienen fecha futura y los avisos.

## Qué significa cada mensaje

Con un **error**, el generador se detiene y no publica nada. Si hay varios, los muestra todos juntos. Cada mensaje empieza con el archivo que hay que corregir.

| Mensaje | Qué hacer |
|---|---|
| `le falta titulo` / `fecha` / `sitio` | Agregá ese campo al encabezado. |
| `el cuerpo está vacío` | Escribí el texto debajo del encabezado, o marcá la entrada con `borrador: true`. |
| `la fecha «…» no tiene el formato AAAA-MM-DD o no es un día que exista` | Escribila como `2026-11-28`. |
| `el campo sitio dice «…» pero el archivo está en la carpeta de «…»` | Corregí el campo `sitio` o mové el archivo a la carpeta del otro sitio. |
| `tiene portada pero le falta portada_alt` | Agregá `portada_alt` con una descripción de la imagen. |
| `daría la misma dirección que …` | Dos archivos tienen el mismo nombre después de la fecha. Cambiá uno. |
| `el nombre del archivo no sigue el formato AAAA-MM-DD-nombre.md` | Renombralo: fecha adelante, minúsculas, sin acentos ni espacios, guiones. |
| `el nombre «…» está reservado por el blog` | `pagina`, `etiqueta` e `imagenes` no pueden ser nombres de entrada. |
| `no tiene encabezado` | El archivo tiene que empezar con `---`, los campos y otra línea `---`. |
| `el encabezado no se puede leer` | Hay un error de escritura en el encabezado. Lo más común: un título con dos puntos sin comillas. |
| `no conozco el campo «…»` | El nombre de un campo está mal escrito (por ejemplo `título` o `tags`). |
| `etiquetas tiene que ser una lista` | Escribilas entre corchetes: `[genealogía, archivo]`. |
| `borrador solo puede ser true o false` | Sin comillas y en minúsculas. |
| `la etiqueta «…» no tiene letras ni números` | Cambiá o quitá esa etiqueta. |
| `_blog/…: falta el archivo` | Al sitio le falta `sitio.json`, `marco.html` o `suscripcion.html`. |
| `_blog/marco.html: falta el marcador {{…}}` | El marco tiene que incluir `{{titulo_pagina}}`, `{{metadatos}}` y `{{contenido}}`. |
| `_blog/sitio.json: falta el campo …` | Agregalo. Ver «Cómo sumar un sitio nuevo». |

Un **aviso** no detiene nada; conviene leerlo:

| Aviso | Qué significa |
|---|---|
| `la imagen … no existe` | La entrada apunta a una imagen que no está en `contenido/<sitio>/imagenes/` ni en el sitio. |
| `el cuerpo trae un título de primer nivel (#)` | Se publicó como `##`. Corregilo en el archivo cuando puedas. |
| `los títulos del cuerpo saltan un nivel` | Por ejemplo, de `##` a `####`. |
| `la fecha del nombre … no coincide con el campo fecha` | Vale la del campo `fecha`. |
| `<sitio>/blog/: es una carpeta estática y no se copia` | Normal si quedó la referencia de la fase de diseño: la reemplaza el blog generado. |
| `(Es un borrador, así que no detiene la construcción.)` | Un borrador tiene algo pendiente. |

## Cómo sumar un sitio nuevo

No hay que tocar el generador. Para un sitio llamado `misitio`:

1. `contenido/misitio/entradas/` y `contenido/misitio/imagenes/`.
2. `misitio/`, con el sitio estático.
3. `misitio/_blog/` con tres archivos:

**`sitio.json`**

```json
{
  "id": "misitio",
  "nombre": "Mi Sitio",
  "url": "https://misitio.com",
  "idioma": "es",
  "zona_horaria": "America/Mexico_City",
  "autora_por_defecto": "Gisse Peralta Nondedeu",
  "titulo_blog": "Blog",
  "descripcion_blog": "Una línea que describe el blog.",
  "imagen_por_defecto": "/assets/og-default.jpg",
  "entradas_por_pagina": 10,
  "texto_blog_vacio": "Todavía no hay entradas."
}
```

Son obligatorios `id` (igual al nombre de la carpeta), `nombre`, `url`, `zona_horaria`, `titulo_blog` y `texto_blog_vacio`.

**`marco.html`**: la página completa del sitio, con su cabecera, su pie y sus hojas de estilo, y estos marcadores:

| Marcador | Qué pone el generador |
|---|---|
| `{{titulo_pagina}}` | El texto de `<title>`. Obligatorio. |
| `{{metadatos}}` | Descripción, dirección canónica, Open Graph y el enlace al feed. Obligatorio. |
| `{{contenido}}` | El `<main>` de la lista o del artículo. Obligatorio. |
| `{{clase_pagina}}` | `pagina-blog-lista` o `pagina-blog-articulo`, para el `<body>`. |

El marco declara `lang="es"` en `<html>` y marca «Blog» como página actual en el menú.

**`suscripcion.html`**: el interior de la caja de suscripción, con las clases `blog-suscripcion__*` de la especificación. El generador lo envuelve en `<aside class="blog-suscripcion">`.

Opcionales: `adornos-lista.html` y `adornos-articulo.html`. Si existen, van como primer hijo del `<main>`.

La carpeta `ejemplo/` es un sitio mínimo que sirve de modelo.

### Conectar un sitio que ya tiene su blog estático

Cuando `gissejo/` y `futuras/` tengan sus plantillas de la fase de diseño:

1. Del `blog/index.html` estático, sacá todo lo que no es `<main>` y guardalo como `_blog/marco.html`, con los marcadores en su lugar.
2. Pasá el interior de la caja de suscripción a `_blog/suscripcion.html`.
3. Escribí `_blog/sitio.json`.
4. Pasá la entrada de muestra a Markdown, construí y compará con la página estática. Tienen que verse iguales.

La carpeta `blog/` estática puede quedar como referencia: el generador no la copia.

## Qué configurar en Netlify

**Nada de esto está aplicado ni probado en un sitio real.** `ejemplo/netlify.toml` es la plantilla.

En el panel de cada sitio de Netlify, el *Base directory* es la carpeta del sitio (por ejemplo `gissejo`). En esa carpeta va un `netlify.toml` con este bloque, cambiando el nombre del sitio en las dos líneas donde aparece:

```toml
[build]
  base = "gissejo"
  publish = "_publico"
  command = "npm ci --prefix ../generador && node ../generador/construir.js gissejo"
  ignore = "[ \"$CACHED_COMMIT_REF\" != \"$COMMIT_REF\" ] && git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- . ../contenido/gissejo ../generador"

[build.environment]
  NODE_VERSION = "24"
```

Si el sitio ya tiene un `netlify.toml` con cabeceras o redirecciones, conservalas y sumá solo esto. El archivo `netlify.toml` no se copia a `_publico/`; los archivos `_headers` y `_redirects`, si existen, sí.

Lo que dice la documentación de Netlify (leída el 28 de noviembre de 2026):

- **`publish` es relativo al directorio base.** Por eso es `_publico` y no `gissejo/_publico`. Confirmado.
- **Sin regla `ignore`, Netlify solo reconstruye si cambió algo dentro del directorio base.** Confirmado. Una entrada nueva en `contenido/` no publicaría nada; por eso está la regla `ignore`, que también mira `contenido/<sitio>/` y `generador/`.
- **La regla `ignore` corre desde el directorio base.** Si termina en 0, no se construye; si termina en 1, sí. Confirmado. La primera parte de la regla fuerza la construcción cuando Netlify no tiene una versión anterior con la que comparar.
- **Leer `../generador` y `../contenido` desde el directorio base.** La documentación no lo dice con esas palabras. Sí da a entender que el repositorio se clona entero y habla de cambios «fuera del directorio base», pero no muestra ningún ejemplo con `../`. **Es lo primero que hay que comprobar en un despliegue de prueba**, tanto para el comando como para la regla `ignore`.
- **Las construcciones lanzadas con un *build hook* no pasan por la regla `ignore`.** Siempre construyen.

Páginas consultadas: [Monorepos](https://docs.netlify.com/build/configure-builds/monorepos/), [Ignore builds](https://docs.netlify.com/build/configure-builds/ignore-builds/), [File-based configuration](https://docs.netlify.com/build/configure-builds/file-based-configuration/) y [Manage dependencies](https://docs.netlify.com/build/configure-builds/manage-dependencies/).

## Pruebas

```bash
npm test --prefix generador
```

Usan el ejecutor de pruebas de Node y el sitio `ejemplo`. Las que necesitan otras entradas (23 entradas, errores, blog vacío) arman una copia temporal fuera del repositorio.

## Librerías

Tres, con la versión fijada en `package.json`:

- **`markdown-it` 15.0.3**: convierte Markdown a HTML. Sigue el estándar CommonMark, trae tablas, deja pasar HTML escrito a mano y permite cambiar el HTML que sale de cada elemento, que es lo que hace falta para `<figure>`, `.blog-tabla` y `.blog-notas`.
- **`markdown-it-footnote` 4.0.0**: las notas al pie. `markdown-it` no las trae; este es su complemento oficial, de las mismas personas. Ninguna librería mantenida ofrece tablas y notas en un solo paquete.
- **`yaml` 2.9.1**: lee el encabezado de las entradas. No tiene dependencias y deja las fechas como texto, tal como se escribieron.

Fechas, direcciones, paginación, feed, plantillas y la vista previa son código propio, en `lib/`.

## Pendientes

- **Publicación automática de entradas con fecha futura.** Hoy una entrada futura aparece en la primera construcción posterior a su fecha: si ese día nadie publica nada, no sale. Hace falta una construcción diaria programada (por ejemplo, un *build hook* de Netlify llamado una vez al día).
- **Probar Netlify en un despliegue real**, sobre todo el acceso a `../generador` y `../contenido`.
- **Conectar `gissejo/` y `futuras/`** cuando tengan sus plantillas estáticas.
- **Redirecciones.** Si alguna vez hay que cambiar la dirección de una entrada publicada, la redirección desde la anterior se agrega a mano en el `netlify.toml` o `_redirects` del sitio.
- **Dirección de la entrada.** La especificación dice que sale del título; acá sale del nombre del archivo, para que corregir el título no la cambie. Falta dejar las dos fuentes de acuerdo.
- Fuera de alcance por ahora: panel de edición, envío de correos, migración de entradas viejas, buscador, comentarios, páginas por autora o por fecha.

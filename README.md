# Generador de blogs

Un paquete que toma entradas escritas en Markdown y arma las páginas de blog de un sitio: la lista, los artículos, las páginas de etiqueta y el feed RSS. Es el mismo para todos los sitios; cada sitio lo instala como dependencia. La implementación sigue `ESPECIFICACION-BLOG.md`. El plan general está en `PLAN.md`.

Un sitio que usa el generador tiene esta forma:

```
_blog/                 lo que el sitio le da al generador (marco, caja de suscripción, datos)
contenido/entradas/    las entradas, en Markdown
contenido/imagenes/    las imágenes de las entradas
index.html, estilos…   el resto del sitio estático
package.json           declara el generador como dependencia
_publico/              el resultado; se regenera cada vez y no se guarda en git
```

Las entradas también pueden vivir fuera del sitio, en un repositorio de contenido común. En ese caso se indica dónde con `--contenido=carpeta`.

La carpeta `ejemplo/` de este repositorio es un sitio mínimo con esa forma. Sirve de modelo y es contra lo que corren las pruebas.

## Cómo se instala en un sitio

Hace falta Node.js 22 o más nuevo. En la carpeta del sitio, una sola vez (cambiando `v1.1.0` por la versión que corresponda):

```bash
npm install github:GisseJo/generador-blogs#v1.1.0
```

Eso crea `package.json` y `package-lock.json` en el sitio, que se guardan en git. Agregá `_publico/` y `node_modules/` al `.gitignore` del sitio.

Para pasar a una versión nueva del generador se corre el mismo comando con el número nuevo. Un sitio no cambia de versión solo.

## Cómo escribir una entrada

1. Creá un archivo en `contenido/entradas/` con este nombre:

   ```
   titulo-de-la-entrada.md
   ```

   Va en minúsculas, sin acentos, sin eñes y sin espacios, con guiones entre palabras. **El nombre del archivo es la dirección de la entrada**: `como-empece.md` se publica en `/blog/como-empece/`. Una vez publicada, no cambies el nombre del archivo. El título y la fecha sí se pueden corregir cuando quieras.

   Si te sirve para ordenar la carpeta, el nombre puede llevar la fecha adelante (`2026-11-28-como-empece.md`). La dirección es la misma: la fecha del nombre no se usa.

2. Empezá el archivo con el encabezado, entre dos líneas `---`, y después escribí el cuerpo:

   ```markdown
   ---
   titulo: Cómo empecé a buscar a mis bisabuelos
   fecha: 2026-11-28
   actualizado: 2027-03-02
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
| `actualizado` | No, como `AAAA-MM-DD` | No se muestra nada |
| `sitio` | Sí, igual al `id` de `sitio.json` | Error |
| `autora` | No | Se usa la autora por defecto del sitio |
| `resumen` | No | Se arma con el primer párrafo, cortado antes de 160 caracteres |
| `portada` | No | La tarjeta y el artículo salen sin imagen |
| `portada_alt` | Sí, si hay portada | Error |
| `etiquetas` | No | No se muestra la fila de etiquetas |
| `borrador` | No | Se asume `false` |

Los nombres de los campos son exactamente esos, en minúsculas y sin acentos. Si el título lleva dos puntos, ponelo entre comillas: `titulo: "Archivos: por dónde empezar"`.

- **Borradores.** Con `borrador: true` la entrada no aparece en ningún lado. Puede estar a medio escribir: sus problemas salen como avisos y no frenan nada.
- **Actualizado.** Para entradas que se mantienen al día. Si la fecha es posterior a la de la entrada, el artículo muestra «Actualizado el 2 de marzo de 2027» junto a la fecha y la autora. La entrada no cambia de lugar en la lista: el orden sigue siendo por `fecha`.
- **Fecha futura.** La entrada no aparece hasta ese día, según la zona horaria del sitio.
- **Imágenes.** Guardalas en `contenido/imagenes/` y usalas como `/blog/imagenes/nombre.jpg`.
- **Etiquetas.** «Genealogía», «genealogia» y «GENEALOGÍA» son la misma etiqueta y van a `/blog/etiqueta/genealogia/`.

### Dentro del cuerpo

- Los títulos empiezan en `##`. El título de la entrada ya es el título principal.
- Imagen con pie de foto: una imagen sola en su línea, con el pie entre comillas.

  ```markdown
  ![Texto alternativo](/blog/imagenes/foto.jpg "Este es el pie de foto.")
  ```

- Nota al pie: `Una frase con nota[^1].` y, en otra línea, `[^1]: El texto de la nota.`
- Enlaces: un enlace escrito como dominio, sin `https://` (`[texto](sitio.com/pagina)`), se completa solo. Los enlaces a otras páginas del sitio van con la barra adelante: `/blog/otra-entrada/`.
- Tablas, citas (`>`), listas, código y HTML escrito a mano funcionan sin nada especial.

## Cómo ver el blog en tu computadora

Desde la carpeta del sitio:

```bash
npx generador-blog --servir
```

Abrí <http://localhost:4321/blog/>. Mientras esté abierta, la vista previa se reconstruye sola cada vez que guardás un cambio; recargá la página para verlo. Se cierra con Ctrl+C. Si el puerto está ocupado, agregá `--puerto=4322`.

Para construir sin levantar la vista previa:

```bash
npx generador-blog
```

El resultado queda en `_publico/`. Al terminar, el generador lista las entradas publicadas, los borradores, las que tienen fecha futura y los avisos.

Opciones:

| Opción | Para qué |
|---|---|
| `generador-blog otra/carpeta` | Construir un sitio que está en otra carpeta. |
| `--contenido=carpeta` | Leer `entradas/` e `imagenes/` de otra carpeta, en lugar de `contenido/`. |
| `--servir` | Construir y abrir la vista previa. |
| `--puerto=4322` | Cambiar el puerto de la vista previa. |

Dentro de este repositorio, para ver el sitio de ejemplo: `npm run ejemplo`.

## Qué significa cada mensaje

Con un **error**, el generador se detiene y no publica nada. Si hay varios, los muestra todos juntos. Cada mensaje empieza con el archivo que hay que corregir.

| Mensaje | Qué hacer |
|---|---|
| `le falta titulo` / `fecha` / `sitio` | Agregá ese campo al encabezado. |
| `el cuerpo está vacío` | Escribí el texto debajo del encabezado, o marcá la entrada con `borrador: true`. |
| `la fecha «…» no tiene el formato AAAA-MM-DD o no es un día que exista` | Escribila como `2026-11-28`. |
| `el campo sitio dice «…» pero este sitio es «…»` | Corregí el campo `sitio`, o mové el archivo al sitio que corresponde. |
| `tiene portada pero le falta portada_alt` | Agregá `portada_alt` con una descripción de la imagen. |
| `la fecha de actualizado «…» no tiene el formato AAAA-MM-DD` | Escribila como `2027-03-02`, o quitá el campo. |
| `daría la misma dirección que …` | Dos archivos dan la misma dirección: se llaman igual, o igual salvo la fecha de adelante. Cambiá uno. |
| `el nombre del archivo tiene que ser nombre.md, en minúsculas…` | Renombralo: minúsculas, sin acentos ni espacios, con guiones. |
| `el nombre «…» está reservado por el blog` | `pagina`, `etiqueta` e `imagenes` no pueden ser nombres de entrada. |
| `no tiene encabezado` | El archivo tiene que empezar con `---`, los campos y otra línea `---`. |
| `el encabezado no se puede leer` | Hay un error de escritura en el encabezado. Lo más común: un título con dos puntos sin comillas. |
| `no conozco el campo «…»` | El nombre de un campo está mal escrito (por ejemplo `título` o `tags`). |
| `etiquetas tiene que ser una lista` | Escribilas entre corchetes: `[genealogía, archivo]`. |
| `borrador solo puede ser true o false` | Sin comillas y en minúsculas. |
| `la etiqueta «…» no tiene letras ni números` | Cambiá o quitá esa etiqueta. |
| `_blog: no existe` | El comando se corrió en una carpeta que no es la de un sitio, o al sitio le falta `_blog/`. |
| `_blog/…: falta el archivo` | Al sitio le falta `sitio.json`, `marco.html` o `suscripcion.html`. |
| `_blog/marco.html: falta el marcador {{…}}` | El marco tiene que incluir `{{titulo_pagina}}`, `{{metadatos}}` y `{{contenido}}`. |
| `_blog/sitio.json: falta el campo …` | Agregalo. Ver «Cómo sumar un sitio nuevo». |

Un **aviso** no detiene nada; conviene leerlo:

| Aviso | Qué significa |
|---|---|
| `la imagen … no existe` | La entrada apunta a una imagen que no está en `contenido/imagenes/` ni en el sitio. |
| `el cuerpo trae un título de primer nivel (#)` | Se publicó como `##`. Corregilo en el archivo cuando puedas. |
| `los títulos del cuerpo saltan un nivel` | Por ejemplo, de `##` a `####`. |
| `la fecha del nombre … no coincide con el campo fecha` | Vale la del campo `fecha`. |
| `la fecha de actualizado … no es posterior a la fecha de la entrada` | No se muestra «Actualizado». Corregí la fecha o quitá el campo. |
| `blog/: es una carpeta estática y no se copia` | Normal si quedó la referencia de la fase de diseño: la reemplaza el blog generado. |
| `(Es un borrador, así que no detiene la construcción.)` | Un borrador tiene algo pendiente. |

## Cómo sumar un sitio nuevo

No hay que tocar el generador. En el repositorio del sitio:

1. Instalá el generador (ver «Cómo se instala en un sitio»).
2. Creá `contenido/entradas/` y `contenido/imagenes/`.
3. Creá `_blog/` con tres archivos:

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

Son obligatorios `id`, `nombre`, `url`, `zona_horaria`, `titulo_blog` y `texto_blog_vacio`. El `id` va en minúsculas y sin espacios, y es lo que cada entrada lleva en su campo `sitio`.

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

### Qué se copia a `_publico/`

Todo lo que hay en la carpeta del sitio, salvo `_blog/`, `_publico/`, la carpeta de contenido (o cualquier carpeta que la contenga), una carpeta `blog/` estática, `netlify.toml`, `package.json`, `package-lock.json`, `node_modules/` y los archivos de git. Los archivos `_headers` y `_redirects` de Netlify sí se copian.

### Conectar un sitio que ya tiene su blog estático

1. Del `blog/index.html` estático, sacá todo lo que no es `<main>` y guardalo como `_blog/marco.html`, con los marcadores en su lugar.
2. Pasá el interior de la caja de suscripción a `_blog/suscripcion.html`.
3. Escribí `_blog/sitio.json`.
4. Pasá la entrada de muestra a Markdown, construí y compará con la página estática. Tienen que verse iguales.

La carpeta `blog/` estática puede quedar como referencia: el generador no la copia.

## Qué configurar en Netlify

**Nada de esto está aplicado ni probado en un sitio real.** `ejemplo/netlify.toml` es la plantilla.

Cada sitio tiene su propio repositorio y su propio sitio de Netlify, sin directorio base. En la raíz del repositorio va un `netlify.toml` con este bloque:

```toml
[build]
  publish = "_publico"
  command = "npx generador-blog"

[build.environment]
  NODE_VERSION = "24"
```

Netlify instala las dependencias del `package.json` antes de correr el comando, así que el generador ya está disponible. Si el sitio ya tiene un `netlify.toml` con cabeceras o redirecciones, conservalas y sumá solo esto.

Dos cosas a tener en cuenta:

- **Este repositorio es público**, así que Netlify lo instala sin ningún permiso. No contiene marca, textos ni entradas.
- **Si las entradas viven en un repositorio de contenido común**, el comando tiene que traerlas antes de construir, y ese repositorio tiene que avisarle a Netlify cuando cambian. Eso es la fase 2 de `PLAN.md` y todavía no está hecho.

Leído en la documentación de Netlify el 28 de noviembre de 2026: el directorio de publicación es relativo a la raíz del repositorio cuando no hay directorio base, y la versión de Node se fija con `NODE_VERSION`. Páginas: [File-based configuration](https://docs.netlify.com/build/configure-builds/file-based-configuration/) y [Manage dependencies](https://docs.netlify.com/build/configure-builds/manage-dependencies/).

## Pruebas

En este repositorio:

```bash
npm ci
```

```bash
npm test
```

Usan el ejecutor de pruebas de Node y el sitio `ejemplo`. Las que necesitan otras entradas (23 entradas, errores, blog vacío) arman una copia temporal fuera del repositorio.

## Librerías

Tres, con la versión fijada en `package.json`:

- **`markdown-it` 15.0.3**: convierte Markdown a HTML. Sigue el estándar CommonMark, trae tablas, deja pasar HTML escrito a mano y permite cambiar el HTML que sale de cada elemento, que es lo que hace falta para `<figure>`, `.blog-tabla` y `.blog-notas`.
- **`markdown-it-footnote` 4.0.0**: las notas al pie. `markdown-it` no las trae; este es su complemento oficial, de las mismas personas. Ninguna librería mantenida ofrece tablas y notas en un solo paquete.
- **`yaml` 2.9.1**: lee el encabezado de las entradas. No tiene dependencias y deja las fechas como texto, tal como se escribieron.

Fechas, direcciones, paginación, feed, plantillas y la vista previa son código propio, en `lib/`.

## Pendientes

El plan completo, con sus fases, está en `PLAN.md`. Lo que toca a este paquete:

- **Publicación automática de entradas con fecha futura.** Hoy una entrada futura aparece en la primera construcción posterior a su fecha: si ese día nadie publica nada, no sale. Hace falta una construcción diaria programada.
- **Probar Netlify en un despliegue real.**
- **Redirecciones.** Si alguna vez hay que cambiar la dirección de una entrada publicada, la redirección desde la anterior se agrega a mano en el `netlify.toml` o `_redirects` del sitio.
- **Diferencias con `ESPECIFICACION-BLOG.md`** que hay que pasar a ese archivo: la dirección sale del nombre del archivo y no del título; existe el campo opcional `actualizado`, que agrega `<span class="blog-articulo__actualizado">` dentro de `.blog-articulo__meta` y el metadato `article:modified_time`. Las pieles de los sitios tienen que darle estilo a esa clase.

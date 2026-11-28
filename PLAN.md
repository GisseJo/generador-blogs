# Plan: un CMS propio para los blogs

Escrito el 28 de noviembre de 2026. Reemplaza la sección «Estructura del repositorio» y la de Netlify del handoff original del generador. `ESPECIFICACION-BLOG.md` sigue mandando sobre el HTML, las clases, los campos y los metadatos.

## Para qué

Gisse tiene varios proyectos, cada uno con su blog, y no quiere depender de Substack ni de otro servicio. El objetivo es que publicar sea esto y nada más:

1. Abrir un panel, elegir el sitio, escribir.
2. Guardar como borrador las veces que haga falta.
3. Publicar. En uno o dos minutos la entrada está en el sitio.
4. Confirmar el envío por correo a las suscriptoras de ese sitio.

## Las piezas

| Repositorio | Qué tiene | Visibilidad |
|---|---|---|
| `generador-blogs` (este) | El generador, como paquete instalable, y el sitio `ejemplo` | Privado |
| `blogs-gisse` | Las entradas de todos los sitios y el panel de edición | Privado |
| Uno por sitio (`gissejo`, `futuras`, …) | El sitio estático, su `_blog/` y su piel | Privado |

- **Un repositorio por sitio.** Cada sitio conserva su historial y su Netlify. Instala el generador como dependencia y fija la versión que usa.
- **Un solo lugar para escribir.** El panel se publica en una dirección propia (por ejemplo `blogs-gisse.netlify.app`) y guarda cada entrada en `blogs-gisse`, en `contenido/<sitio>/entradas/`. Cada sitio es una sección del panel.
- **Al guardar,** una automatización de `blogs-gisse` le avisa solo al Netlify del sitio que cambió. Ese sitio baja sus entradas, corre el generador y publica.
- **El correo sale del feed.** Por eso el feed lleva el cuerpo completo y todas las direcciones absolutas.

## Fases

### Fase 1. El generador como paquete — hecha

- El repositorio tiene el paquete en la raíz y se instala con `npm install github:…`.
- El comando es `generador-blog`. Corre parado en la carpeta del sitio y acepta `--contenido=carpeta` para leer las entradas de otro lugar.
- Probado instalándolo en un sitio aparte desde el paquete empaquetado.
- Subido a GitHub como repositorio privado (`GisseJo/generador-blogs`), con la versión `v1.0.0`. La instalación desde GitHub está probada en una computadora con sesión iniciada.

### Fase 2. Repositorio de contenido y panel

- Crear `blogs-gisse` con `contenido/<sitio>/entradas/` e `imagenes/`.
- Panel de edición (Sveltia): una sección por sitio, con los campos del encabezado, `sitio` fijo y oculto, y el nombre de archivo `AAAA-MM-DD-titulo.md` en minúsculas y sin acentos.
- Inicio de sesión con GitHub.
- Automatización que avisa al Netlify del sitio cuya carpeta cambió.
- Comando para que un sitio traiga sus entradas del repositorio privado antes de construir.
- Construcción diaria, para que las entradas con fecha futura salgan solas.

Verificado en la documentación el 28 de noviembre de 2026 (Sveltia 5.0.3, Netlify, GitHub, npm):

- **Panel.** Sveltia se carga con una sola etiqueta `<script>` en `admin/index.html` y usa el formato de configuración de Netlify/Decap CMS. Ya no está en beta.
- **Inicio de sesión.** Lo más simple es el botón «Sign In with Token»: un token personal de GitHub limitado al repositorio de contenido, con permiso de lectura y escritura sobre «Contents». No requiere configurar nada; el token queda guardado en el navegador. La alternativa con botón de GitHub usa el proveedor OAuth de Netlify y necesita crear una aplicación OAuth en GitHub una vez. Netlify Identity y Git Gateway no están soportados.
- **Una sección por sitio, con sus imágenes.** `media_folder: /contenido/<sitio>/imagenes` y `public_folder: /blog/imagenes` a nivel de colección.
- **Nombre del archivo.** Plantilla `{{fecha | date('YYYY-MM-DD')}}-{{slug}}` con `identifier_field: titulo`, y `slug: { encoding: ascii, clean_accents: true }` para quitar acentos. El nombre se genera al guardar por primera vez y hay que bloquearlo con `editable: false`. La plantilla está armada con piezas documentadas pero sin probar.
- **Campos.** Fecha solo día (`type: date`), campo oculto con valor fijo, lista de textos, verdadero/falso e imagen existen. Con `output.omit_empty_optional_fields: true` los campos vacíos no se escriben.
- **Editor.** El modo de texto enriquecido reescribe parte del Markdown. La documentación no dice qué hace con las notas al pie ni con el HTML escrito a mano; el modo `raw` deja el texto tal cual. Hay que probarlo con la entrada completa de `ejemplo`.
- **Borradores.** No hay borrador propio del panel; `borrador` es un campo más, que es lo que espera el generador.
- **Acceso de Netlify a repositorios privados.** Las llaves de despliegue no sirven: cada llave vale para un solo repositorio y cada sitio necesita leer dos. Sirve un token personal de solo lectura limitado a esos dos repositorios, guardado como variable de entorno en Netlify. Netlify documenta el token dentro de la dirección del paquete; usarlo desde la variable de entorno en el comando de construcción es el mismo mecanismo, pero **no está probado**.
- **Avisos de construcción.** Un *build hook* por sitio, guardado como secreto en el repositorio de contenido. Un flujo de GitHub Actions con filtro `paths: contenido/<sitio>/**` llama al del sitio que cambió. Otro, programado una vez al día, llama a todos. El uso entra en la cuota gratuita de GitHub.

Sin probar todavía: la plantilla del nombre de archivo, el editor con notas al pie y HTML, y la instalación del generador privado dentro de Netlify.

### Fase 3. El primer sitio real, de punta a punta

Con el sitio que tenga primero sus páginas de blog estáticas: armar su `_blog/`, pasar la entrada de muestra a Markdown, comparar con la página estática, y probar el recorrido completo en Netlify, desde el panel hasta el sitio publicado.

### Fase 4. Newsletter con Resend

- Alta: el formulario de la caja de suscripción llama a una función que agrega el correo a la lista de ese sitio.
- Envío: al publicarse una entrada, queda preparado un correo armado desde el feed. Gisse lo confirma; no sale solo.
- Baja: con el enlace de Resend.

A verificar en la documentación actual de Resend: listas por sitio, confirmación de alta, cómo se arma un envío a una lista y los límites del plan.

### Fase 5. Los demás sitios

Repetir la fase 3 por sitio. Dejar escrita la lista de pasos para sumar uno nuevo: su sección en el panel, su `_blog/`, su aviso de Netlify y su lista en Resend.

## Decisiones tomadas

- **Paquete, no API.** El generador solo trabaja durante la construcción y necesita leer y escribir archivos. Como paquete no hay nada encendido que mantener.
- **Elegir el sitio es elegir la sección del panel.** Mover una entrada de un sitio a otro es crearla en la otra sección y borrar la original.
- **Los borradores viven en `blogs-gisse` con `borrador: true`.** Por eso ese repositorio es privado.
- **La dirección de una entrada sale del nombre del archivo**, no del título, para que corregir el título no la cambie.
- **El envío por correo se confirma a mano**, al menos al principio. Una página se puede corregir; un correo enviado, no.

## Reglas que siguen valiendo

- No se sube nada a GitHub ni se toca Netlify sin que Gisse lo pida.
- El generador no contiene nombres de sitios, colores, tipografías ni textos de marca.
- Sumar un sitio no requiere tocar el código del generador.

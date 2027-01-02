# Publicidad propia de Liga Juventino

Con una sesión de administración, pulsa **Editar anuncio** en el anuncio que quieras cambiar. El editor consulta la versión del servidor y muestra la vista previa. Cambia el título y el texto. Para sustituir la imagen, elige el archivo y pulsa **Subir al servidor de la Liga**. Al terminar, comprueba la vista previa y pulsa **Guardar anuncio**. Para convertir un ejemplo en publicidad real, desmarca **Mostrar como ejemplo de referencia**. Para los anuncios pausados o que no se muestran, abre **Anuncios y publicidad**.

En la administración autenticada, abrir **Anuncios y publicidad** (también disponible desde Patrocinadores → Publicidad). Crear un anuncio, añadir título, texto o imagen/GIF/video HTTPS, enlace del comercio opcional, pantalla, fechas y prioridad. Activar **Publicar anuncio** para compartirlo. Desmarcarlo para pausarlo o pulsar **Retirar**. No se muestra durante la carga. Hay dos espacios en Inicio y uno en cada apartado público compatible: Partidos, Clasificación, Goleadores/rankings, Noticias y Liga TV. Los espacios disponibles no cubren el contenido. La vigencia se calcula con la zona horaria de Ciudad de México.

La publicación directa usa únicamente el CMS existente y su control de permisos en el servidor. No incorpora AdMob, anuncios automáticos, analítica publicitaria, SMS, pagos o una cuenta adicional. No se publican datos de convenios, teléfonos internos o notas privadas de Patrocinadores.

En **Anuncios y publicidad** también aparecen los anuncios del catálogo inicial. El administrador puede cambiar su título, texto, imagen, GIF o video, moverlos, pausarlos y reactivarlos. Las modificaciones se guardan como anulaciones del catálogo en el CMS; retirar uno lo desactiva sin hacer reaparecer el ejemplo original. Los visitantes no reciben controles de edición. La aplicación necesita conexión con el CMS para conocer las últimas anulaciones. Sin conexión conserva las últimas anulaciones públicas consultadas en ese dispositivo; un dispositivo nuevo puede mostrar los ejemplos originales hasta conectarse.

El editor independiente de GitHub identifica las filas administradas por el CMS y enlaza al panel de la Liga. Una anulación publicada, incluso pausada, tiene prioridad sobre el mismo ID del catálogo: edítala en la administración, no cambies el ID para evitar la pausa. Si el CMS no responde, el editor advierte que no pudo comprobar esa prioridad. Antes de copiar el catálogo vuelve a consultar el CMS y protege las filas administradas que hayan aparecido desde la carga.

Al elegir un archivo en el editor autenticado, pulsa **Subir al servidor de la Liga** y espera la comprobación del enlace antes de guardar. El editor vuelve a consultar el registro guardado. Si la sesión o el servidor no permiten guardar o verificar, conserva el mensaje de error y recarga la lista antes de repetir la operación. No se publica ningún archivo por el solo hecho de seleccionarlo.

## Alternativa con GitHub Pages

Abre https://jairo-franco-team.github.io/App-liga-/anuncios.html para crear, editar, pausar o retirar anuncios. Guarda los cambios en el borrador.

1. Pulsa **Preparar archivo**. Si se incorporaron cambios de otra persona, revisa el borrador y vuelve a preparar el archivo.
2. Pulsa **Subir archivo en GitHub** y selecciona la descarga más reciente. Debe llamarse `advertisements.json` y quedar en `public/data` en la rama `main`. Revisa los cambios y confirma con una cuenta con permiso de escritura. También puedes copiar y pegar el catálogo en GitHub.
3. Vuelve al editor y pulsa **Comprobar publicación**. Si todavía no coincide, espera a que termine el despliegue y comprueba de nuevo. La comprobación compara el catálogo público con el borrador. Los anuncios pueden estar pausados, fuera de vigencia o tener una versión prioritaria en el CMS.

El editor no pide credenciales. La pantalla de Partidos en PC y móvil comparte la misma ubicación publicitaria.


Si el CMS no está disponible, editar `public/data/advertisements.json` con la cuenta GitHub que tiene permiso en el repositorio. Publicar mediante el flujo habitual de Pages. El APK consulta ese mismo archivo público en línea sin tener que recompilar para cada anuncio; requiere instalar una versión del APK que incluya este módulo. Si no se puede descargar el catálogo, se muestran únicamente los espacios disponibles.

Ejemplo (no incluido en el catálogo real):
```json
{
  "version": 1,
  "items": [
    {
      "id": "negocio-local-1",
      "title": "Nombre del negocio",
      "body": "Texto promocional",
      "image": "",
      "url": "",
      "placement": "home",
      "from": "",
      "to": "",
      "priority": 10,
      "enabled": true
    }
  ]
}
```

Las ubicaciones válidas son `home`, `home-end`, `news`, `competition`, `standings`, `scorers`, `video` y `all` (ubicación principal de las pantallas compatibles). Hasta tres anuncios por ubicación; mayor prioridad primero. Fechas ISO YYYY-MM-DD, ambas inclusive; vacío significa sin límite. Los enlaces de imagen y destino deben usar HTTPS sin credenciales. Mantener el catálogo en cien entradas como máximo, IDs únicos, sin datos personales o privados. Los anuncios del CMS se gestionan desde el CMS; los del archivo se gestionan desde GitHub.

## Archivos de publicidad propios

- Elige Imagen (JPG, PNG, WebP), GIF animado o Video (MP4, WebM). Puedes pegar el enlace HTTPS directo de un archivo propio ya alojado.
- Para un archivo del teléfono o PC, selecciónalo en el editor (máximo 20 MB por archivo preparado). Verás una vista previa local. Guarda el archivo preparado con su nombre único, abre **Subir archivo a GitHub**, elige ese archivo y confirma el cambio en el repositorio autorizado. No hay una subida automática ni se solicitan tokens.
- Cuando GitHub Pages publique el archivo, vuelve al editor y pulsa **Comprobar archivo publicado**. Solo después guarda el anuncio. Si editas el catálogo estático, copia y confirma también el JSON en GitHub; si usas el CMS autenticado, guarda el anuncio allí.
- Los GIF se muestran animados. Los videos tienen controles y se reproducen al tocarlos; no se inicia sonido ni reproducción automáticamente. Los anuncios se retiran cuando están desactivados o fuera de vigencia. En cada apartado vuelve a mostrarse el espacio disponible.
- Los archivos alojados en el repositorio y los enlaces del catálogo son públicos: no subas datos privados ni material que no tengas permiso de publicar.

Todos los formatos usan la misma configuración en PC, móvil y el APK que incorpore el módulo actualizado. Los APK anteriores siguen pudiendo mostrar la imagen/GIF mediante el campo legado; para video necesitan actualizarse.

## Comercios y patrocinadores locales

Agrega opcionalmente una localidad o dirección comercial pública y un número de WhatsApp comercial mexicano (10 dígitos o +52). El anuncio ofrece un botón de contacto directo sin recopilar datos del visitante, sin rastrear ubicaciones y sin usar redes publicitarias. Publica exclusivamente datos comerciales autorizados. Los ejemplos están marcados como referencias, no como convenios comerciales.

El ejemplo de TuPedidoJR conserva su imagen original en `public/ads-media/tupedidojr-20261227.jpg`, servida por la propia app sin cargar ni enlazar la publicación externa. Está identificado como ejemplo, no patrocinio contratado. El catálogo incluye además ocho ejemplos visuales ficticios, sin enlaces ni contactos: panadería (banner en Inicio principal, junto al anuncio original), tacos (cuadro en Inicio inferior), artículos deportivos y taller mecánico (dos anuncios en Partidos), barbería (cuadro en Clasificación), aguas frescas (GIF en Goleadores), comercios locales (Noticias) y video publicitario silencioso de 6 segundos (Liga TV). Los ejemplos permanecen en los espacios disponibles únicamente cuando no hay anuncios reales; no representan patrocinios. Todos los nuevos archivos están en el almacenamiento propio y son ligeros. El video tiene portada local y controles, sin reproducción automática.

## Publicar desde PC

1. Instala [Node.js 22 o superior](https://nodejs.org/) y [GitHub CLI](https://cli.github.com/). Ejecuta `gh auth login` y usa el navegador para identificarte en GitHub.com con una cuenta que pueda escribir en el repositorio.
2. Descarga [publicar-liga.mjs](https://jairo-franco-team.github.io/App-liga-/publicar-liga.mjs). Abre la terminal en la carpeta de descarga y ejecuta `node publicar-liga.mjs`. Abre la dirección local que aparece y deja la terminal abierta.
3. Guarda el anuncio en el borrador, pulsa **Publicar directamente en GitHub** y confirma. Si cambió el catálogo, revisa los cambios antes de reintentar. Las imágenes y los videos nuevos se suben primero por separado.
4. Pulsa **Comprobar publicación** después del despliegue. Cierra el editor y termina el proceso con Ctrl+C.

El programa se conecta a GitHub CLI en tu equipo para modificar únicamente `public/data/advertisements.json` en main. La sesión permanece en GitHub CLI. La consulta a Sites comprueba si hay anuncios administrados allí y puede omitirse si el servidor falla. La publicación conserva la prioridad de los anuncios administrados en Sites. Si descargas otra versión del editor, vuelve a iniciar el programa con ese archivo.

## Publicar desde Android

Esta opción usa el navegador del teléfono y Termux. La APK por sí sola no incluye GitHub CLI. Usa un dispositivo personal y una cuenta que pueda escribir en el repositorio. Para subir un catálogo manualmente puedes seguir usando el editor web.

1. Instala [Termux desde F-Droid](https://f-droid.org/packages/com.termux/) y ábrelo.
2. La primera vez ejecuta estas líneas una por una. Sigue la autorización en el navegador de GitHub. No compartas el código ni lo pegues en la app.

```sh
pkg update
pkg install nodejs-lts gh curl termux-tools
gh auth login --hostname github.com --web --git-protocol https
```

3. Guarda el programa en la carpeta privada de Termux. Repite la descarga para actualizarlo.

```sh
cd "$HOME"
curl -fSL https://jairo-franco-team.github.io/App-liga-/publicar-liga.mjs -o publicar-liga.mjs
```

4. Cada vez que quieras publicar, ejecuta el siguiente comando.

```sh
node "$HOME/publicar-liga.mjs"
```

5. Mantén Termux abierto. En el navegador guarda los cambios en el borrador y toca **Publicar directamente en GitHub**. Revisa y confirma. Cuando termine el despliegue, toca **Comprobar publicación**. Los archivos nuevos de imagen o video se suben por separado antes de publicar.
6. No compartas la dirección local. Cierra la pestaña y pulsa Ctrl+C en Termux al terminar. Si Android cerró el proceso, repite el paso 4. Usa **Descargar respaldo** antes de salir si quedan cambios sin guardar.

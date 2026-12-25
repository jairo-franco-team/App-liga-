# Publicidad propia de Liga Juventino

En la administración autenticada, abrir **Anuncios y publicidad** (también disponible desde Patrocinadores → Publicidad). Crear un anuncio, añadir título, texto o imagen HTTPS, enlace del comercio opcional, pantalla, fechas y prioridad. Activar **Publicar anuncio** para compartirlo. Desmarcarlo para pausarlo o pulsar **Retirar**. No se muestra nada durante la carga ni cuando no hay anuncios activos. La vigencia se calcula con la zona horaria de Ciudad de México.

La publicación directa usa únicamente el CMS existente y su control de permisos en el servidor. No incorpora AdMob, anuncios automáticos, analítica publicitaria, SMS, pagos o una cuenta adicional. No se publican datos de convenios, teléfonos internos o notas privadas de Patrocinadores.

## Alternativa con GitHub Pages

Abre https://jairo-franco-team.github.io/App-liga-/anuncios.html para editar el catálogo sin programar. Carga la lista publicada, crea, edita, pausa o retira anuncios; copia el JSON, abre GitHub y pega el contenido. Solo tu cuenta con permiso de escritura puede confirmar el cambio. El editor no realiza escrituras remotas ni pide credenciales; revisa posibles cambios recientes en GitHub antes de confirmar. La pantalla nativa de Partidos PC y la de móvil comparten la misma ubicación publicitaria.


Si el CMS no está disponible, editar `public/data/advertisements.json` con la cuenta GitHub que tiene permiso en el repositorio. Publicar mediante el flujo habitual de Pages. El APK consulta ese mismo archivo público en línea sin tener que recompilar para cada anuncio; requiere instalar una versión del APK que incluya este módulo. No se muestra publicidad estática si no se puede descargar el catálogo.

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

Las pantallas válidas son `home`, `news`, `competition` y `all` (las 3 anteriores). Hasta tres anuncios por pantalla; mayor prioridad primero. Fechas ISO YYYY-MM-DD, ambas inclusive; vacío significa sin límite. Los enlaces de imagen y destino deben usar HTTPS sin credenciales. Mantener el catálogo en cien entradas como máximo, IDs únicos, sin datos personales o privados. Los anuncios del CMS se gestionan desde el CMS; los del archivo se gestionan desde GitHub.

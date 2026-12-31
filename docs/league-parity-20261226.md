# Comparación funcional verde / azul · 26 diciembre 2026

Se observaron las cinco categorías del dashboard público de https://www.juventinorosasliga.com/ y los enlaces del menú Reportes. La fuente separa goleo regular y liguilla; los acumulados existentes en la azul no deben presentarse como si fueran de una sola fase. El pequeño catálogo `public/data/dashboard-verified.json` conserva solamente los resultados y líderes publicados en ese día, incluida la distinción de las fases y enlaces a cédulas.

- Resumen compacto con cuatro contadores y categoría sincronizada con campeón.
- Top cinco equipos y goleadores, separados por fase.
- Resultados recientes con cédulas originales.
- Tarjetas del último resumen publicado (no totales de temporada), enlace a castigados.
- Reporte local de partidos por jornada desde el catálogo oficial ya existente; CSV deportivo y enlaces del reporte oficial, altas y semana.
- Registro deportivo local por equipo sin CURP, INE ni documentos. No se copian los registros personales del formulario de la web verde ni se realizan operaciones de administración allá.
- Corrección independiente del bloque `v65-home-table`: sus imágenes intrínsecas de 811–1920 px de ancho y hasta 2396 px de alto ocasionaban una sección de ~8688 px. Las filas tienen una rejilla compacta y escudos de 32 px (28 px en pantallas estrechas). No se cambian las imágenes originales.
- Móvil y APK reutilizan el módulo común. PC lo sitúa antes de campeones/publicidad/pie, en flujo normal.
- La fecha del catálogo se muestra y no se afirma que sea una lectura en tiempo real. Actualizar el catálogo al revisar los cinco dashboards; el reporte por jornada utiliza el catálogo oficial existente. No se crea infraestructura nueva ni campañas de terceros.

- En vista móvil forzada ancha se comprobó también la reserva de 1302 px de altura de los botones de categoría por escudos originales de 1254 px y el menú Más oculto mediante una regla de escritorio. Los escudos se limitan a 42 px y Más se muestra solo en modo móvil/APK, sin alterar el menú de PC.

- Reporte semanal interno: intervalo de fechas inclusivo, lunes a domingo por defecto, categoría actual o las cinco, CSV y aquí impresión en web. El registro oficial local no tiene partidos futuros fechados al 26/12/2026. Inicio muestra un estado vacío verdadero, y el calendario distingue fallos de carga de un intervalo sin partidos; el filtro de calendario no restringe los próximos partidos de Inicio.

- Revisión del 30/12/2026: contadores, goles por fase y equipo, resultados recientes y tarjetas cotejados con los filtros públicos. Los resultados incompletos conservan el guion y no se convierten en cero. Las tarjetas indican la fase publicada más reciente con datos disponibles.

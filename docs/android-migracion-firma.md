# Migración Android con nueva firma — NO actualización directa

## Estado y límites
La firma original no está disponible. Android no acepta una actualización directa del mismo paquete con otra clave salvo prueba de rotación autorizada por la clave antigua. **No desinstalar ni borrar datos de la app instalada.** La descarga oficial `android-latest` permanece intacta; la rama de preparación no publica ni envía notificaciones. No se crean servicios de pago.

## Antes de instalar una candidata (en el teléfono que conserva los datos)
1. Comprobar acceso administrativo y que los registros, fotografías y archivos están presentes en la aplicación instalada, no sólo en la web.
2. Registro de jugadores: exportar y conservar el padrón cifrado (V1011). Verificar que el archivo está fuera del almacenamiento interno de la aplicación y que se conoce la contraseña.
3. Registro y administración → Respaldo oficial: exportar por separado los archivos multimedia (V1213). Revisar cada uno de los cuatro grupos pertinentes: fotos de jugadores, incidencias, documentos de identidad y documentos de juntas. Estos últimos dos no están seleccionados por defecto. Si el límite de tamaño impide guardar un grupo, no declarar el respaldo completo. Los archivos con datos personales deben seguir cifrados y privados.
4. Respaldo oficial V1212: descargar y comprobar integridad con contraseña. Este archivo verifica el contenido administrativo del servidor, no es un importador ni incluye todo el almacenamiento local.
5. Juntas: exportar el JSON del historial; descargar los adjuntos que no se hayan incluido en el respaldo multimedia y conservarlos de forma privada. Comprobar firmas y demás información local antes de desinstalar. Revisar también borradores, favoritos, preferencias y otros datos locales: no se ha demostrado su exportación y no se promete migración integral.
6. Con otra instalación de prueba o un dispositivo sin datos importantes, restaurar los respaldos cifrados con las contraseñas, verificar conteo y muestras de registros, fotografías y archivos. Las restauraciones locales existentes agregan faltantes sin sobrescribir. Comprobar acceso a los datos del servidor por separado. La sesión y permisos pueden requerir nuevo inicio de sesión.
7. Sólo después de que la persona responsable compruebe los respaldos y acepte una instalación limpia se podrá considerar sustituir la APK oficial. No eliminar la instalación anterior hasta entonces.

## Preparación de candidata, sin sustituir la APK oficial
- Generar una clave Android **permanente**, conservar una copia privada cifrada fuera de GitHub y registrar su huella SHA-256 pública. No enviar la clave privada, contraseñas, copias del padrón ni documentos al repositorio ni al chat.
- Registrar los cuatro valores de la firma nueva exclusivamente en almacenamiento seguro de GitHub Actions: `LJR_MIGRATION_KEYSTORE_B64`, `LJR_MIGRATION_KEYSTORE_PASSWORD`, `LJR_MIGRATION_KEY_ALIAS` y `LJR_MIGRATION_KEY_PASSWORD`. No reemplazar los secretos de la firma anterior.
- Después de aprobar e incorporar el flujo de preparación en main, ejecutar manualmente «Android - preparar migración sin publicar», con ID de una compilación correcta de main, huella esperada y confirmación `PREPARAR SIN PUBLICAR`.
- El flujo es de solo lectura para el repositorio; descarga el APK ordinario verificado de main y el APK oficial vigente, firma únicamente una candidata, comprueba paquete, versión superior y huella nueva distinta de la publicada y guarda un artefacto temporal. No tiene permiso para editar releases. No constituye una actualización compatible.
- Probar la instalación limpia y los respaldos reales en Android antes de cualquier publicación. FCM es independiente: sigue deshabilitado si falta la configuración Firebase/servidor. No solicitar plan de pago.

## Pruebas
`node --test tests/android-migration-candidate.test.mjs tests/local-registry-core.test.mjs tests/indexeddb-backup.test.mjs tests/meeting-hub-v1130.test.mjs tests/meeting-suite-v1140.test.mjs`

Las pruebas automatizadas usan datos ficticios. No pueden verificar por sí mismas que los archivos de respaldo reales existen fuera de la app, que la contraseña funciona en el teléfono ni que todos los módulos locales se hayan exportado. 

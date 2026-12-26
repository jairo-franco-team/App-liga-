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
- La rama principal ya dispone del modo de transición en `.github/workflows/android-debug.yml` (commit `1dec479b921bba32d44b3997c275dc53597c5860`). Utilizar ese único flujo; no generar claves adicionales ni duplicar secretos.
- Conservar la firma permanente y su copia privada cifrada fuera del repositorio. Los secretos de firma existentes del flujo principal son `LJR_ANDROID_KEYSTORE_B64`, `LJR_ANDROID_KEYSTORE_PASSWORD`, `LJR_ANDROID_KEY_ALIAS`, `LJR_ANDROID_KEY_PASSWORD`. No imprimir ni compartir su contenido, ni sobrescribir una firma válida sin autorización.
- Ejecutar manualmente «Build Android Debug APK» sobre main con `sign_candidate=true`, `publish_stable=false` y la huella pública SHA-256 de 64 caracteres del nuevo certificado en `candidate_sha256`. El flujo impide seleccionar simultáneamente publicación y candidato.
- Verificar que la ejecución termine correctamente, que la etapa de publicación estable figure omitida y que exista el artefacto «Liga-Juventino-Android-Candidato-Firmado». Comprobar también paquete, versión superior, huella nueva esperada y API original de la Liga. El artefacto es de depuración y **no debe distribuirse como APK oficial**. La descarga estable debe permanecer intacta.
- Este borrador sólo añade pruebas de las guardas de migración y los respaldos existentes. No tiene un segundo flujo de firma ni necesita secretos propios.
- Probar en dispositivo de prueba, no en la instalación que conserva los datos originales, hasta verificar los respaldos. FCM es independiente: permanece deshabilitado si falta configuración Firebase/servidor. No solicitar plan de pago.

## Pruebas
`node --test tests/android-migration-candidate.test.mjs tests/local-registry-core.test.mjs tests/indexeddb-backup.test.mjs tests/meeting-hub-v1130.test.mjs tests/meeting-suite-v1140.test.mjs`

Las pruebas automatizadas usan datos ficticios. No pueden verificar por sí mismas que los archivos de respaldo reales existen fuera de la app, que la contraseña funciona en el teléfono ni que todos los módulos locales se hayan exportado. 

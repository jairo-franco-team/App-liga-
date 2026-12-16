# Firma fija para las APK de Liga Juventino Rosas

La descarga existente no debe sustituirse por un APK con otro certificado. La APK de depuración anterior se firmaba con una clave creada en cada runner; una clave nueva no puede actualizar una instalación firmada con una clave distinta.

## Antes de activar esta propuesta

- Acordar qué instalación y canal se quiere conservar. La APK publicada y su certificado son públicos; **no** contienen la clave privada.
- Si se conserva el almacén de claves original, verificar localmente que su certificado coincide con el de la APK que se quiere actualizar. No subir el almacén al repositorio ni compartirlo por mensajes. Guardar un respaldo privado del almacén bajo control del propietario.
- Si no existe ese almacén, obtener primero autorización para una migración. Usar una clave estable nueva, producir una APK candidata en vista previa, probar inicio/instalación y acordar cómo exportar y restaurar los datos que realmente se pueden respaldar antes de sustituir la descarga. La vista previa no reemplaza ni desbloquea la APK anterior.

## Configuración del repositorio

Crear en GitHub Actions los secretos `LJR_ANDROID_KEYSTORE_B64` (archivo del almacén codificado en Base64), `LJR_ANDROID_STORE_PASSWORD`, `LJR_ANDROID_KEY_ALIAS` y `LJR_ANDROID_KEY_PASSWORD`. Base64 no cifra el archivo: poner el valor solo en el campo de secreto. Guardar como variable normal `LJR_ANDROID_SIGNING_SHA256` la huella pública del certificado autorizado. No pegar estos valores en Markdown, commits o logs.

El modo manual `signing_preview` en la rama principal genera un artefacto firmado sin publicarlo. Fuera de la rama principal no accede a la clave para firmar ni publica. La publicación normal comprueba, con las herramientas de Android, un único firmante, el certificado esperado, el identificador del paquete y que la versión no retrocede. Si falta la clave, no se puede comprobar la referencia o las firmas no coinciden, deja intacta la descarga estable. Para el primer cambio de certificado, la sustitución de la referencia requiere una decisión de migración deliberada, fuera de este flujo.

# Firma fija para las APK de Liga Juventino Rosas

La descarga existente no debe sustituirse por un APK con otro certificado. La APK de depuración anterior se firmaba con una clave creada en cada runner; una clave nueva no puede actualizar una instalación firmada con una clave distinta.

## Antes de activar esta propuesta

- Acordar qué instalación y canal se quiere conservar. La APK publicada y su certificado son públicos; **no** contienen la clave privada.
- Si se conserva el almacén de claves original, verificar localmente que su certificado coincide con el de la APK que se quiere actualizar. No subir el almacén al repositorio ni compartirlo por mensajes. Guardar un respaldo privado del almacén bajo control del propietario.
- Si no existe ese almacén, obtener primero autorización para una migración. Usar una clave estable nueva, producir una APK candidata en vista previa, probar inicio/instalación y acordar cómo exportar y restaurar los datos que realmente se pueden respaldar antes de sustituir la descarga. La vista previa no reemplaza ni desbloquea la APK anterior.

## Configuración del repositorio

Crear en GitHub Actions los secretos `LJR_ANDROID_KEYSTORE_B64` (archivo del almacén codificado en Base64), `LJR_ANDROID_STORE_PASSWORD`, `LJR_ANDROID_KEY_ALIAS` y `LJR_ANDROID_KEY_PASSWORD`. Base64 no cifra el archivo: poner el valor solo en el campo de secreto. Guardar como variable normal `LJR_ANDROID_SIGNING_SHA256` la huella pública del certificado autorizado. No pegar estos valores en Markdown, commits o logs.

El modo manual `signing_preview` en la rama principal genera un artefacto firmado sin publicarlo. Fuera de la rama principal no accede a la clave para firmar ni publica. La publicación normal comprueba, con las herramientas de Android, un único firmante, el certificado esperado, el identificador del paquete y que la versión no retrocede. Si falta la clave, no se puede comprobar la referencia o las firmas no coinciden, deja intacta la descarga estable. Para el primer cambio de certificado, la sustitución de la referencia requiere una decisión de migración deliberada, fuera de este flujo.

## Respaldo antes de una migración desde la APK instalada

1. Desde la **APK vieja que contiene los datos**, entra a **Más → Liga Control / Registro → Respaldo local** con acceso de administrador. En **01 Crear respaldo**, selecciona las secciones necesarias, deja activado el cifrado y descarga el JSON. Ésta es una copia de herramientas y preferencias locales incluidas por la app, no un respaldo completo del teléfono.
2. Si necesitas fotografías o documentos que ya están guardados en el teléfono, usa **03 Fotografías y documentos → Descargar archivos cifrados**. Es un JSON distinto; selecciona solo los grupos necesarios. No envíes copias ni contraseñas por chat.
3. Abre **Archivos → Descargas** y confirma que cada JSON existe. En la APK de origen, vuelve al centro de respaldos, elige el archivo y usa **Verificar y mostrar vista previa** (o **Verificar copia y mostrar vista previa** para fotos y documentos). Confirma que aparecen los registros esperados; no pulses restaurar en la app de origen.
4. **Mi cuenta → Datos y privacidad → Descargar mis datos (JSON)** exporta una copia del perfil, pero no la contraseña, biometría o sesión, y no equivale a una restauración de cuenta. No se ha verificado que las alineaciones de Fantasy u otros datos ajenos a los grupos respaldados se puedan transferir.
5. Conserva intacta la APK instalada hasta que se verifiquen las copias y exista una candidata firmada con una estrategia de instalación acordada. Las pruebas automatizadas confirman los formatos, cifrado y restauración de registros admitidos, no que una descarga se haya guardado en un teléfono particular.

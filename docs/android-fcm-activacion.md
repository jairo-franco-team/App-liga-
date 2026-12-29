# Activación de Push remoto para APK Android — Liga Juventino Rosas

**Estado:** proyecto Firebase Spark creado; código de integración Android y servidor en rama separada; compilación Java nativa aislada con datos ficticios aprobada (30 pruebas), todavía sin despliegue, APK con configuración real ni prueba en dispositivo. La compilación exitosa de la APK **no significa** que reciba Push con la app cerrada.

## 1. Proyecto Firebase registrado

- Proyecto: **Liga Juventino Rosas Avisos** — ID `liga-juventino-rosas-avisos`.
- Aplicación Android: `mx.ligajuventino.app`, registrada en el proyecto.
- Plan Spark sin costo; API Cloud Messaging HTTP v1 habilitada. No contratar Blaze.
- Descargar `google-services.json` desde [configuración del proyecto](https://console.firebase.google.com/project/liga-juventino-rosas-avisos/settings/general/android:mx.ligajuventino.app).
- No usar un archivo de una aplicación distinta ni una clave de cuenta de servicio como configuración Android.

## 2. Validar la configuración sin publicarla

**Método recomendado (también funciona desde el móvil):**

1. Descargar `google-services.json` desde [Firebase](https://console.firebase.google.com/project/liga-juventino-rosas-avisos/settings/general/android:mx.ligajuventino.app).
2. Abrir el archivo como texto y copiar todo su contenido JSON.
3. En [GitHub Actions Secrets](https://github.com/jairo-franco-team/App-liga-/settings/secrets/actions), seleccionar **New repository secret**, escribir `FIREBASE_ANDROID_CONFIG_JSON` como nombre y pegar el JSON completo en **Secret**. Guardar. No pegar una clave de cuenta de servicio.
4. Si el secreto anterior `FIREBASE_ANDROID_CONFIG_B64` ya existe, mantener solo uno de los dos formatos. La compilación rechaza la presencia simultánea de ambos para evitar ambigüedad.

El formato anterior Base64 continúa soportado. La configuración no debe añadirse al repositorio, mensajes, registros ni chats. El código verifica proyecto y paquete, y no imprime el JSON.

Ejecutar manualmente **[Verificar preparación Firebase Android (FCM)](../.github/workflows/android-fcm-readiness.yml)** desde Actions. El script `scripts/android-fcm-preflight.mjs` valida que el JSON corresponda al proyecto Spark registrado y a la app exacta `mx.ligajuventino.app`; no imprime valores del JSON.

## Avance en servidor: alta y baja por instalación, envío condicionado

La rama de integración incorpora `fcm-subscriptions.mjs`, una migración privada PostgreSQL y el enlace con el despachador existente. No está publicada en producción.

- `POST /api/fcm/subscribe`: requiere una credencial aleatoria por instalación (32 bytes, base64url canónico sin relleno, en `Authorization: Bearer ...`), un token FCM y `consent: true`. Se guarda únicamente el hash de la credencial y el token en PostgreSQL privado; no se permite reasignar un token de otra instalación.
- `POST /api/fcm/unsubscribe`: requiere la misma credencial, permite retirar el registro incluso si el envío está deshabilitado.
- El despachador comprueba la revisión vigente, la aprobación y su registro de auditoría, y la suscripción consentida antes de enviar. Los errores no incluyen tokens. FCM aceptado no significa entregado.
- Está apagado por defecto. Solo se prepara el transporte si `ENABLE_FCM=true` y `FIREBASE_SERVICE_ACCOUNT_JSON` privada corresponde a `liga-juventino-rosas-avisos`. Mantener apagado hasta compilar y probar alta/baja nativa, y verificar que Railway dispone de crédito. No generar ni editar credenciales en archivos públicos.
- Las pruebas unitarias simulan PostgreSQL y FCM; todavía falta probar la migración real, la API con una APK instalada, rotación de token, almacenamiento Android Keystore y la revocación completa. No enviar avisos reales todavía.

## Avance del receptor Android condicionado a Firebase

El código `native/android/LigaFirebaseMessagingService.java` ya define un receptor para avisos oficiales y maneja la apertura de **Notificaciones** desde Android. El archivo solo se incorpora al APK cuando el paso `native/android/configure-fcm.mjs` recibe un `google-services.json` válido para el paquete `mx.ligajuventino.app` mediante uno de los secretos de GitHub `FIREBASE_ANDROID_CONFIG_JSON` (recomendado) o `FIREBASE_ANDROID_CONFIG_B64` (compatible).

Sin dicho secreto, la compilación Android conserva la APK actual **sin agregar dependencias Firebase**. Con él, prepara el plugin Google Services, Firebase Messaging, el manifest y la configuración en el runner de GitHub, sin publicar ningún archivo en el repositorio.

**Protección de privacidad:** la inicialización automática de Firebase Messaging sigue deshabilitada y Analytics desactivado. Solo una acción explícita con permiso Android y confirmación nativa permite solicitar un token y registrar la instalación.

El nuevo código de la rama reutiliza el panel de notificaciones de la Liga; no cambia los flujos Web Push de PC/móvil. `LigaFcmPlugin` solo se registra en la compilación con la configuración Firebase correcta. El código nativo genera una credencial por instalación, usa Android Keystore y archivo cifrado excluido de copias de seguridad; no entrega credenciales al WebView. Solo se comunica con la URL HTTPS fija de avisos de la Liga; no sigue redirecciones. La baja bloquea inmediatamente los avisos locales y deja un estado de baja pendiente si no se confirma el borrado en PostgreSQL. Los mensajes se envían como datos, sin presentación automática de Firebase, para que la app compruebe consentimiento antes de mostrar.

Las pruebas locales verifican rutas de código, formato de compilación condicional y comportamiento de interfaz con componentes simulados. La ejecución 51980435109 sí comprobó la compilación Java nativa con configuración ficticia; aún no demuestra entrega FCM real ni funcionamiento del Keystore en un teléfono. No activar el servidor antes de probar.

## 3. Integración técnica que aún falta

- Obtener y guardar la configuración Android en GitHub Actions mediante el secreto indicado.
- Validar el nuevo flujo de alta/baja nativa en compilación Android real y probar los endpoints sobre PostgreSQL real.
- Configurar una cuenta de servicio con permisos mínimos de FCM, solo en Railway, y mantener desactivado el transporte hasta finalizar las pruebas. No activar servicios de pago.
- Compilar APK con FCM, hacer prueba privada individual con la APK cerrada normalmente, abrir el aviso y comprobar la baja. No enviar avisos masivos ni simular una recepción exitosa.

## 4. Diferenciar pruebas

- **Chrome Android:** Web Push con service worker, VAPID y servidor Railway; prueba privada desde **Notificaciones Push**. Seguimiento [#56](https://github.com/jairofrancog7-star/App-liga-/issues/56).
- **APK actual:** notificaciones **locales** mientras la aplicación está en uso. El botón «Probar aviso» no certifica envío remoto.
- **APK futura con FCM:** solo se certificará tras registrar el dispositivo y confirmar una notificación real visible cuando la APK esté cerrada. Android puede bloquear entregas si el usuario fuerza la detención de la app.

No activar avisos masivos ni atribuir entregas a usuarios sin confirmación.

# Activación de Push remoto para APK Android — Liga Juventino Rosas

**Estado:** proyecto Firebase Spark creado; integración Android y despliegue del servidor pendientes. La compilación exitosa de la APK **no significa** que reciba Push con la app cerrada.

## 1. Proyecto Firebase registrado

- Proyecto: **Liga Juventino Rosas Avisos** — ID `liga-juventino-rosas-avisos`.
- Aplicación Android: `mx.ligajuventino.app`, registrada en el proyecto.
- Plan Spark sin costo; API Cloud Messaging HTTP v1 habilitada. No contratar Blaze.
- Descargar `google-services.json` desde [configuración del proyecto](https://console.firebase.google.com/project/liga-juventino-rosas-avisos/settings/general/android:mx.ligajuventino.app).
- No usar un archivo de una aplicación distinta ni una clave de cuenta de servicio como configuración Android.

## 2. Validar la configuración sin publicarla

El proyecto usa la variable protegida de **GitHub Actions** `FIREBASE_ANDROID_CONFIG_B64`, que contiene la representación Base64 completa de `google-services.json`.

En un equipo autorizado, convertir `google-services.json` a Base64 (ejemplo Python):

```bash
python -c "import base64,pathlib; print(base64.b64encode(pathlib.Path('google-services.json').read_bytes()).decode())"
```

Copiar el resultado **solo** a GitHub → repositorio `App-liga-` → Settings → Secrets and variables → Actions → New repository secret. No añadir el archivo al repositorio, a los mensajes de GitHub ni a este chat.

Ejecutar manualmente **[Verificar preparación Firebase Android (FCM)](../.github/workflows/android-fcm-readiness.yml)** desde Actions. El script `scripts/android-fcm-preflight.mjs` valida que el JSON corresponda exactamente a `mx.ligajuventino.app`; no imprime valores del JSON.

## Avance en servidor: alta y baja por instalación, envío condicionado

La rama de integración incorpora `fcm-subscriptions.mjs`, una migración privada PostgreSQL y el enlace con el despachador existente. No está publicada en producción.

- `POST /api/fcm/subscribe`: requiere una credencial aleatoria por instalación (32 bytes, base64url canónico sin relleno, en `Authorization: Bearer ...`), un token FCM y `consent: true`. Se guarda únicamente el hash de la credencial y el token en PostgreSQL privado; no se permite reasignar un token de otra instalación.
- `POST /api/fcm/unsubscribe`: requiere la misma credencial, permite retirar el registro incluso si el envío está deshabilitado.
- El despachador comprueba la revisión vigente, la aprobación y su registro de auditoría, y la suscripción consentida antes de enviar. Los errores no incluyen tokens. FCM aceptado no significa entregado.
- Está apagado por defecto. Solo se prepara el transporte si `ENABLE_FCM=true` y `FIREBASE_SERVICE_ACCOUNT_JSON` privada corresponde a `liga-juventino-rosas-avisos`. Mantener apagado hasta implementar y probar alta/baja nativa, y verificar que Railway dispone de crédito. No generar ni editar credenciales en archivos públicos.
- Las pruebas unitarias simulan PostgreSQL y FCM; todavía falta probar la migración real, la API con una APK instalada, rotación de token, protección del secreto en almacenamiento nativo y la revocación completa. No enviar avisos reales todavía.

## Avance del receptor Android condicionado a Firebase

El código `native/android/LigaFirebaseMessagingService.java` ya define un receptor para avisos oficiales y maneja la apertura de **Notificaciones** desde Android. El archivo solo se incorpora al APK cuando el paso `native/android/configure-fcm.mjs` recibe un `google-services.json` válido para el paquete `mx.ligajuventino.app` mediante el secreto de GitHub `FIREBASE_ANDROID_CONFIG_B64`.

Sin dicho secreto, la compilación Android conserva la APK actual **sin agregar dependencias Firebase**. Con él, prepara el plugin Google Services, Firebase Messaging, el manifest y la configuración en el runner de GitHub, sin publicar ningún archivo en el repositorio.

**Protección de privacidad:** el receptor queda con `firebase_messaging_auto_init_enabled=false` y Analytics desactivado; no registra, imprime, sube ni solicita tokens automáticamente. Falta conectar desde la APK la opción explícita de suscripción con las nuevas rutas de alta y baja autenticadas del servidor, asociar solo avisos autorizados por Presidencia y probar la entrega real en un Android instalado. Por ahora **no existe Push FCM funcional ni recepción confirmada**.

## 3. Integración técnica que aún falta

- Obtener y guardar la configuración Android en GitHub Actions mediante el secreto indicado.
- Completar el flujo de alta/baja nativa (consentimiento, permiso, token FCM, secreto de instalación privado, rotación y revocación); probar los endpoints sobre PostgreSQL real.
- Configurar una cuenta de servicio con permisos mínimos de FCM, solo en Railway, y mantener desactivado el transporte hasta finalizar las pruebas. No activar servicios de pago.
- Compilar APK con FCM, hacer prueba privada individual con la APK cerrada normalmente, abrir el aviso y comprobar la baja. No enviar avisos masivos ni simular una recepción exitosa.

## 4. Diferenciar pruebas

- **Chrome Android:** Web Push con service worker, VAPID y servidor Railway; prueba privada desde **Notificaciones Push**. Seguimiento [#56](https://github.com/jairofrancog7-star/App-liga-/issues/56).
- **APK actual:** notificaciones **locales** mientras la aplicación está en uso. El botón «Probar aviso» no certifica envío remoto.
- **APK futura con FCM:** solo se certificará tras registrar el dispositivo y confirmar una notificación real visible cuando la APK esté cerrada. Android puede bloquear entregas si el usuario fuerza la detención de la app.

No activar avisos masivos ni atribuir entregas a usuarios sin confirmación.

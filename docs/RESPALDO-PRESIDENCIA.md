# Respaldo de presidencia

El panel de [presidencia](https://jairo-franco-team.github.io/App-liga-/presidencia.html) permite consultar los avisos y las fechas de juntas y guardar borradores para la app. La publicación, los permisos y la administración del contenido siguen en sus flujos habituales. El acceso de respaldo no cambia la contraseña del administrador de Sites.

## Activación inicial

1. En Seguridad del perfil personal de la Liga, activa el acceso por correo y confirma la dirección autorizada de presidencia. Si ya está verificada, conserva esa cuenta.
2. En la web de la Liga, entra como propietario. En Administración abre **Configurar respaldo de presidencia para avisos y juntas** en la misma pestaña.
3. Escribe el correo verificado y la contraseña del perfil personal de la Liga. Abre **Vincular o revocar este respaldo** y pulsa **Vincular correo verificado**.
4. Prueba el acceso desde una ventana privada antes de cerrar tu sesión original. El panel no necesita una sesión de Sites después de la vinculación.
5. Si olvidas la contraseña del perfil, usa la recuperación del panel. Para revocar el vínculo vuelve a entrar como propietario y usa **Revocar respaldo**.

## Si la sesión aparece como lector

En [Vincular o revocar este respaldo](https://jairo-franco-team.github.io/App-liga-/presidencia.html#setup) puedes usar **Comprobar otra cuenta administrativa**. Introduce allí las credenciales del propietario original de la Liga. La sesión temporal se valida en el servidor de avisos. El navegador mantiene la sesión habitual y conserva la autorización temporal en memoria hasta cinco minutos. Al terminar, pulsa **Cerrar autorización temporal** si no has vinculado el correo. La página intenta cerrar la sesión temporal en el servidor al salir, pero si se pierde la conexión puede permanecer abierta hasta que el servidor la venza.

La comprobación no modifica cargos ni recupera la propiedad. Si el servidor tampoco reconoce a esa cuenta, la persona propietaria del proyecto de medios debe revisar la identidad registrada en el servidor original.

## Servidor

Requiere el servicio de avisos de Railway con PostgreSQL, el origen web de GitHub Pages y la variable privada `LJR_OWNER_EMAIL_DIGEST` con el SHA-256 hexadecimal del correo autorizado sin espacios exteriores y en minúsculas. El servidor valida cada sesión con Firebase y comprueba la dirección verificada y la identidad vinculada por el propietario. El cliente no recibe la configuración privada. El panel solo muestra el formulario cuando el servicio responde a `/health/ready` con `ownerBackup` activo.

El arranque agrega la tabla independiente `ljr_owner_backup` sin reemplazar cuentas ni asignaciones de cargos. Si es necesario, volver al despliegue previo conserva las tablas. Quitar la variable y reiniciar el servicio bloquea el acceso de respaldo. Una sesión de respaldo caduca a los 15 minutos y solo se mantiene en memoria.

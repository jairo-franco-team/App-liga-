package mx.ligajuventino.app;

import android.app.AlertDialog;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "LigaFcm")
public final class LigaFcmPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private interface Action { JSONObject run() throws Exception; }
    private void run(PluginCall call, Action action) {
        worker.execute(() -> {
            try { call.resolve(new JSObject(action.run().toString())); }
            catch (Exception ignored) { call.reject("No se confirmó el cambio Android. Revisa el permiso, conexión y estado del servicio."); }
        });
    }

    @PluginMethod public void state(PluginCall call) {
        run(call, () -> LigaFcmEnrollment.state(getContext()));
    }

    @PluginMethod public void enable(PluginCall call) {
        if (!Boolean.TRUE.equals(call.getBoolean("consent", false))) {
            call.reject("Se requiere consentimiento explícito"); return;
        }
        if (!LigaFcmEnrollment.permission(getContext())) {
            call.reject("Concede el permiso de notificaciones de Android"); return;
        }
        JSObject preferences = call.getObject("preferences", new JSObject());
        // Native confirmation, independent of any website script.
        getActivity().runOnUiThread(() -> new AlertDialog.Builder(getActivity())
            .setTitle("Activar avisos de la Liga")
            .setMessage("Autorizas registrar este teléfono para recibir avisos oficiales de la Liga. Puedes retirarlo en cualquier momento.")
            .setPositiveButton("Activar", (dialog, which) -> run(call, () -> LigaFcmEnrollment.enable(getContext(), preferences)))
            .setNegativeButton("Cancelar", (dialog, which) -> call.reject("Activación cancelada"))
            .setOnCancelListener(dialog -> call.reject("Activación cancelada")).show());
    }

    @PluginMethod public void update(PluginCall call) {
        JSObject preferences = call.getObject("preferences", new JSObject());
        run(call, () -> LigaFcmEnrollment.update(getContext(), preferences));
    }

    @PluginMethod public void disable(PluginCall call) {
        run(call, () -> LigaFcmEnrollment.disable(getContext()));
    }
}

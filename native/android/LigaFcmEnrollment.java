package mx.ligajuventino.app;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import android.util.Base64;

import com.google.android.gms.tasks.Tasks;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.concurrent.TimeUnit;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Android-only state and delivery gate. Never return device credentials to the WebView. */
final class LigaFcmEnrollment {
    // Fixed, first-party API from data/notifications-client.json. No URL from Javascript.
    private static final String BASE = "https://liga-avisos-api-production.up.railway.app";
    private static final String KEY_ALIAS = "ljr_fcm_installation_v1";
    private static final String CHANNEL = "liga_partidos";

    private static AtomicFile file(Context ctx) {
        return new AtomicFile(new File(ctx.getNoBackupFilesDir(), "ljr_fcm_state_v1"));
    }

    private static SecretKey key(boolean create) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (!ks.containsAlias(KEY_ALIAS)) {
            if (!create) throw new IllegalStateException("Estado Android no disponible");
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).build());
            return generator.generateKey();
        }
        return (SecretKey) ks.getKey(KEY_ALIAS, null);
    }

    private static JSONObject read(Context ctx) throws Exception {
        AtomicFile store = file(ctx);
        byte[] bytes;
        try { bytes = store.readFully(); }
        catch (java.io.FileNotFoundException e) { return new JSONObject(); }
        if (bytes.length < 28 || bytes.length > 24000) throw new IllegalStateException("Estado Android no válido");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(false), new GCMParameterSpec(128, bytes, 0, 12));
        return new JSONObject(new String(cipher.doFinal(bytes, 12, bytes.length - 12), StandardCharsets.UTF_8));
    }

    private static void write(Context ctx, JSONObject state) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key(true));
        byte[] iv = cipher.getIV();
        if (iv.length != 12) throw new IllegalStateException("Cifrado Android no válido");
        byte[] encrypted = cipher.doFinal(state.toString().getBytes(StandardCharsets.UTF_8));
        AtomicFile store = file(ctx);
        FileOutputStream output = store.startWrite();
        try { output.write(iv); output.write(encrypted); store.finishWrite(output); }
        catch (Exception e) { store.failWrite(output); throw e; }
    }

    private static String freshSecret() {
        byte[] random = new byte[32]; new SecureRandom().nextBytes(random);
        return Base64.encodeToString(random, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
    }

    static boolean permission(Context ctx) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || (Build.VERSION.SDK_INT >= 24 && !nm.areNotificationsEnabled())) return false;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) != null &&
            nm.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        return true;
    }

    /** Fixed HTTPS routes only. Disable redirects; do not expose response body/credentials in errors. */
    private static JSONObject request(String path, String secret, JSONObject body) throws Exception {
        if (!"/config".equals(path) && !"/api/fcm/subscribe".equals(path) && !"/api/fcm/unsubscribe".equals(path))
            throw new IllegalArgumentException("Ruta no válida");
        HttpURLConnection conn = (HttpURLConnection) new URL(BASE + path).openConnection();
        try {
            conn.setInstanceFollowRedirects(false); conn.setConnectTimeout(7000); conn.setReadTimeout(12000);
            conn.setRequestProperty("Accept", "application/json");
            conn.setUseCaches(false);
            if (secret != null) conn.setRequestProperty("Authorization", "Bearer " + secret);
            if (body != null) {
                conn.setRequestMethod("POST"); conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json");
                byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
                conn.setFixedLengthStreamingMode(bytes.length);
                try (java.io.OutputStream out = conn.getOutputStream()) { out.write(bytes); }
            }
            int status = conn.getResponseCode();
            if (status < 200 || status >= 300) throw new IllegalStateException("Servidor Android no disponible");
            try (InputStream in = conn.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[1024]; int n;
                while ((n = in.read(buffer)) != -1) {
                    if (out.size() + n > 16000) throw new IllegalStateException("Respuesta no válida");
                    out.write(buffer, 0, n);
                }
                return new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
            }
        } finally { conn.disconnect(); }
    }

    private static boolean available() {
        try { return request("/config", null, null).optBoolean("fcmEnabled", false); }
        catch (Exception ignored) { return false; }
    }

    private static JSONObject summary(Context ctx, JSONObject stored, boolean available) throws Exception {
        return new JSONObject().put("available", available).put("permission", permission(ctx))
            .put("consented", stored.optBoolean("consent", false))
            .put("active", stored.optBoolean("consent", false) && stored.optBoolean("confirmed", false))
            .put("pendingRevocation", stored.optBoolean("pendingRevocation", false));
    }

    // All state writes, sends and checks are serialized in the app process.
    static synchronized JSONObject state(Context ctx) throws Exception {
        return summary(ctx, read(ctx), available());
    }

    private static String tokenHash(String token) throws Exception {
        return Base64.encodeToString(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
    }

    private static void register(Context ctx, JSONObject state, JSONObject preferences, String token) throws Exception {
        JSONObject body = new JSONObject().put("consent", true).put("token", token).put("preferences", preferences);
        JSONObject response = request("/api/fcm/subscribe", state.getString("secret"), body);
        if (!response.optBoolean("ok", false) || !response.optBoolean("active", false))
            throw new IllegalStateException("Alta no confirmada");
        state.put("confirmed", true).put("preferences", preferences).put("tokenHash", tokenHash(token));
        write(ctx, state);
    }

    private static void validatePreferences(JSONObject preferences) {
        if (preferences == null || preferences.toString().getBytes(StandardCharsets.UTF_8).length > 4096)
            throw new IllegalArgumentException("Preferencias Android no válidas");
    }

    static synchronized JSONObject enable(Context ctx, JSONObject preferences) throws Exception {
        validatePreferences(preferences);
        if (!permission(ctx) || !available()) throw new IllegalStateException("Permiso o servicio no disponible");
        JSONObject stored = read(ctx);
        if (stored.optBoolean("pendingRevocation", false)) throw new IllegalStateException("Completa primero la baja pendiente");
        if (!stored.has("secret")) stored.put("secret", freshSecret());
        // Persist the explicit election before requesting the FCM registration token.
        stored.put("consent", true).put("confirmed", false).put("preferences", preferences);
        write(ctx, stored);
        FirebaseMessaging messaging = FirebaseMessaging.getInstance();
        // Keep auto-init disabled, even following consent; only explicit token requests and refresh of an active installation.
        String token = Tasks.await(messaging.getToken(), 15, TimeUnit.SECONDS);
        register(ctx, stored, preferences, token);
        return summary(ctx, stored, true);
    }

    static synchronized JSONObject update(Context ctx, JSONObject pref) throws Exception {
        validatePreferences(pref);
        JSONObject stored = read(ctx);
        if (!stored.optBoolean("consent", false) || !stored.optBoolean("confirmed", false) ||
            stored.optBoolean("pendingRevocation", false) || !permission(ctx) || !available())
            throw new IllegalStateException("No hay una suscripción activa");
        String token = Tasks.await(FirebaseMessaging.getInstance().getToken(), 15, TimeUnit.SECONDS);
        register(ctx, stored, pref, token);
        return summary(ctx, stored, true);
    }

    static synchronized void refresh(Context ctx, String token) {
        try {
            JSONObject stored = read(ctx);
            if (!stored.optBoolean("consent", false) || !stored.optBoolean("confirmed", false) ||
                stored.optBoolean("pendingRevocation", false) || !permission(ctx)) return;
            if (tokenHash(token).equals(stored.optString("tokenHash"))) return;
            stored.put("confirmed", false); write(ctx, stored);
            register(ctx, stored, stored.optJSONObject("preferences") == null
                ? new JSONObject() : stored.getJSONObject("preferences"), token);
        } catch (Exception ignored) { /* Local gate remains closed until explicit retry. */ }
    }

    static synchronized JSONObject disable(Context ctx) throws Exception {
        JSONObject stored = read(ctx);
        String secret = stored.optString("secret", "");
        // Local display is blocked FIRST, including while offline.
        stored.put("consent", false).put("confirmed", false).put("pendingRevocation", !secret.isEmpty());
        write(ctx, stored);
        boolean removed = secret.isEmpty();
        if (!removed) {
            try {
                JSONObject response = request("/api/fcm/unsubscribe", secret, new JSONObject());
                removed = response.optBoolean("ok", false) && !response.optBoolean("active", true);
            } catch (Exception ignored) { /* Keep credential to retry revocation. */ }
        }
        // Do not automatically initialize a previously unused installation.
        if (!secret.isEmpty()) {
            try { Tasks.await(FirebaseMessaging.getInstance().deleteToken(), 15, TimeUnit.SECONDS); }
            catch (Exception ignored) { /* Data-only receiver still refuses local delivery. */ }
        }
        if (removed) { stored = new JSONObject(); write(ctx, stored); }
        return summary(ctx, stored, false);
    }

    static synchronized boolean mayDisplay(Context ctx) {
        try {
            JSONObject s = read(ctx);
            return s.optBoolean("consent", false) && s.optBoolean("confirmed", false)
                && !s.optBoolean("pendingRevocation", false) && permission(ctx);
        } catch (Exception ignored) { return false; }
    }
}

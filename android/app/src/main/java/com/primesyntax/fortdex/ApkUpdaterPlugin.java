package com.primesyntax.fortdex;

import android.content.Intent;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.CancellationSignal;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.annotation.RequiresApi;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Mise à jour automatique de FortDex sur Android :
 * télécharge l'APK de la dernière release GitHub puis ouvre l'installateur système.
 */
@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            ret.put("versionName", info.versionName);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                ret.put("versionCode", info.getLongVersionCode());
            } else {
                ret.put("versionCode", (long) info.versionCode);
            }
        } catch (Exception e) {
            ret.put("versionName", "0.0.0");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject ret = new JSObject();
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            allowed = getContext().getPackageManager().canRequestPackageInstalls();
        }
        ret.put("allowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    /** Ouvre une page dans le navigateur du téléphone (connexion Google). */
    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("URL invalide");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Aucun navigateur disponible");
        }
    }

    /** Empreinte / visage disponibles et configurés sur l'appareil ? */
    @PluginMethod
    public void biometricInfo(PluginCall call) {
        boolean ok = false;
        try {
            if (Build.VERSION.SDK_INT >= 29) ok = biometricReady();
        } catch (Exception ignored) {
            ok = false;
        }
        JSObject r = new JSObject();
        r.put("available", ok);
        call.resolve(r);
    }

    @RequiresApi(29)
    @SuppressWarnings("deprecation")
    private boolean biometricReady() {
        BiometricManager bm = getContext().getSystemService(BiometricManager.class);
        if (bm == null) return false;
        if (Build.VERSION.SDK_INT >= 30) return bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS;
        return bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
    }

    /** Déverrouillage par empreinte / visage (BiometricPrompt du système). */
    @PluginMethod
    public void biometricAuth(final PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) {
            call.reject("unsupported");
            return;
        }
        final String title = call.getString("title", "FortDex");
        final String subtitle = call.getString("subtitle", "");
        final String cancel = call.getString("cancel", "Annuler");
        getActivity().runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 29) showPrompt(call, title, subtitle, cancel);
        });
    }

    @RequiresApi(29)
    private void showPrompt(final PluginCall call, String title, String subtitle, String cancel) {
        final AtomicBoolean done = new AtomicBoolean(false);
        try {
            Executor ex = getContext().getMainExecutor();
            BiometricPrompt.Builder b = new BiometricPrompt.Builder(getContext()).setTitle(title);
            if (subtitle.length() > 0) b.setSubtitle(subtitle);
            if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK);
            b.setNegativeButton(cancel, ex, (dialog, which) -> {
                if (done.compareAndSet(false, true)) call.reject("cancel");
            });
            BiometricPrompt prompt = b.build();
            prompt.authenticate(new CancellationSignal(), ex, new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    if (done.compareAndSet(false, true)) {
                        JSObject r = new JSObject();
                        r.put("ok", true);
                        call.resolve(r);
                    }
                }

                @Override
                public void onAuthenticationError(int code, CharSequence msg) {
                    if (done.compareAndSet(false, true)) call.reject(String.valueOf(msg), String.valueOf(code));
                }
            });
        } catch (Exception e) {
            if (done.compareAndSet(false, true)) call.reject(e.getMessage() != null ? e.getMessage() : "Erreur");
        }
    }

    @PluginMethod
    public void downloadAndInstall(final PluginCall call) {
        final String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("URL invalide");
            return;
        }
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                File dir = new File(getContext().getCacheDir(), "updates");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("Dossier de cache inaccessible");
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
                File apk = new File(dir, "FortDex-update.apk");

                URL current = new URL(url);
                int redirects = 0;
                while (true) {
                    conn = (HttpURLConnection) current.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(60000);
                    conn.setRequestProperty("User-Agent", "FortDex-Android");
                    conn.setRequestProperty("Accept", "application/octet-stream");
                    int code = conn.getResponseCode();
                    if (code >= 300 && code < 400 && redirects < 8) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        current = new URL(current, loc);
                        if (!"https".equals(current.getProtocol())) throw new Exception("Redirection non sécurisée");
                        redirects++;
                        continue;
                    }
                    if (code != 200) throw new Exception("HTTP " + code);
                    break;
                }

                long total = conn.getContentLength();
                long done = 0;
                int lastPercent = -1;
                try (InputStream in = conn.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        done += n;
                        if (total > 0) {
                            int p = (int) (done * 100 / total);
                            if (p != lastPercent) {
                                lastPercent = p;
                                JSObject ev = new JSObject();
                                ev.put("percent", p);
                                notifyListeners("progress", ev);
                            }
                        }
                    }
                }

                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uri, "application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Erreur inconnue", e);
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }
}

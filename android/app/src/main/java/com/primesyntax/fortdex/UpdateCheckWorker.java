package com.primesyntax.fortdex;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * Vérification des mises à jour en arrière-plan (même appli fermée) :
 * toutes les 6 h, lit la dernière release GitHub et affiche une notification si elle est plus récente.
 */
public class UpdateCheckWorker extends Worker {

    private static final String LATEST = "https://api.github.com/repos/PrimeSyntaxTiktok/FORTDEX/releases/latest";
    private static final String CHANNEL = "updates";
    private static final String WORK = "fortdex-update-check";
    private static final int NOTIF_ID = 4201;

    public UpdateCheckWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    /** Programme la vérification périodique (une seule fois, conservée entre les lancements). */
    public static void schedule(Context ctx) {
        Constraints c = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(UpdateCheckWorker.class, 6, TimeUnit.HOURS)
                .setConstraints(c)
                .build();
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, req);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        try {
            String latest = fetchLatest();
            if (latest == null) return Result.success();
            String current = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName;
            if (compare(latest, current) <= 0) return Result.success();
            SharedPreferences sp = ctx.getSharedPreferences("fortdex.updates", Context.MODE_PRIVATE);
            if (latest.equals(sp.getString("notified", ""))) return Result.success();
            if (notify(ctx, latest)) sp.edit().putString("notified", latest).apply();
            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        }
    }

    private static String fetchLatest() throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(LATEST).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(15000);
        con.setRequestProperty("Accept", "application/vnd.github+json");
        con.setRequestProperty("User-Agent", "FortDex-Android");
        try {
            if (con.getResponseCode() != 200) return null;
            StringBuilder sb = new StringBuilder();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(con.getInputStream(), "UTF-8"))) {
                String line;
                while ((line = r.readLine()) != null) sb.append(line);
            }
            JSONObject o = new JSONObject(sb.toString());
            if (o.optBoolean("draft") || o.optBoolean("prerelease")) return null;
            String tag = o.optString("tag_name", "").replaceFirst("^[vV]", "");
            return tag.matches("\\d+(\\.\\d+)*") ? tag : null;
        } finally {
            con.disconnect();
        }
    }

    /** Compare deux versions « 1.8.2 » : >0 si a est plus récente que b. */
    static int compare(String a, String b) {
        String[] x = a.split("\\."), y = (b == null ? "0" : b).split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? parse(x[i]) : 0, q = i < y.length ? parse(y[i]) : 0;
            if (p != q) return p - q;
        }
        return 0;
    }

    private static int parse(String s) {
        try { return Integer.parseInt(s.replaceAll("\\D.*$", "")); } catch (Exception e) { return 0; }
    }

    private static boolean notify(Context ctx, String version) {
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        boolean fr = Locale.getDefault().getLanguage().startsWith("fr");
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, fr ? "Mises à jour" : "Updates", NotificationManager.IMPORTANCE_DEFAULT);
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, flags);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_update)
                .setColor(0xFF2F6BFF)
                .setContentTitle(fr ? "FortDex " + version + " est disponible" : "FortDex " + version + " is available")
                .setContentText(fr ? "Touche pour mettre à jour." : "Tap to update.")
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        try {
            NotificationManagerCompat.from(ctx).notify(NOTIF_ID, b.build());
            return true;
        } catch (SecurityException e) {
            return false;
        }
    }
}

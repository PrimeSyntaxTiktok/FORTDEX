package com.primesyntax.fortdex;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ApkUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
        // Notifications de mise à jour, même appli fermée (vérification toutes les 6 h).
        try { UpdateCheckWorker.schedule(this); } catch (Exception ignored) { }
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && !getSharedPreferences("fortdex.updates", MODE_PRIVATE).getBoolean("asked", false)) {
            getSharedPreferences("fortdex.updates", MODE_PRIVATE).edit().putBoolean("asked", true).apply();
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 4201);
        }
    }
}

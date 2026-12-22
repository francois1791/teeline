package fr.fls.teeline;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

/**
 * Pendant une partie : garde le GPS du téléphone éveillé, pour que la position soit juste dès qu'on ressort le téléphone
 * (sinon Android coupe le GPS quand l'écran s'éteint, et il faut plusieurs secondes pour le retrouver).
 * Android exige alors une notification visible tant que ça tourne : « Partie en cours », discrète, sans son.
 * Le service ne lit ni n'envoie rien : les positions restent traitées par la page, comme sur iPhone.
 */
public class PartieService extends Service {

    private static final String CANAL = "partie";
    private static final int ID = 1;
    private final LocationListener ecoute = new LocationListener() {
        @Override
        public void onLocationChanged(@NonNull Location l) {}

        @Override
        public void onProviderEnabled(@NonNull String p) {}

        @Override
        public void onProviderDisabled(@NonNull String p) {}

        @Override
        public void onStatusChanged(String p, int s, Bundle b) {}
    };

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        boolean permis = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        try {
            int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
            ServiceCompat.startForeground(this, ID, notification(), type);
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!permis) {
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
            lm.removeUpdates(ecoute);
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 0, ecoute, Looper.getMainLooper());
            }
        } catch (SecurityException | IllegalArgumentException e) {
            // pas de GPS : la notification reste, la page affichera sa raison habituelle
        }
        return START_NOT_STICKY;
    }

    private Notification notification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel canal = new NotificationChannel(CANAL, getString(R.string.canal_partie), NotificationManager.IMPORTANCE_LOW);
            canal.setShowBadge(false);
            getSystemService(NotificationManager.class).createNotificationChannel(canal);
        }
        Intent ouvrir = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, ouvrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_stat_partie)
            .setContentTitle(getString(R.string.notif_partie))
            .setContentIntent(pi)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // l'app est balayée de la liste des apps récentes : la partie n'est plus à l'écran, on arrête
        stopSelf();
    }

    @Override
    public void onDestroy() {
        try {
            ((LocationManager) getSystemService(LOCATION_SERVICE)).removeUpdates(ecoute);
        } catch (Exception e) {
            // rien
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}

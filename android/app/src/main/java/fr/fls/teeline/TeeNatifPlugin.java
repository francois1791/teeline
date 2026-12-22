package fr.fls.teeline;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Ce que l'app web demande à Android et que Capacitor ne fournit pas tout seul.
 * Appelé depuis la page par window.Capacitor.Plugins.TeeNatif (aucun import JavaScript).
 */
@CapacitorPlugin(name = "TeeNatif")
public class TeeNatifPlugin extends Plugin {

    /** Ouvre la fiche de Tee Line dans les réglages du téléphone (pour redonner l'accès à la position). */
    @PluginMethod
    public void ouvrirReglages(PluginCall call) {
        Context c = getContext();
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", c.getPackageName(), null));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Réglages indisponibles", e);
        }
    }

    /** Ouvre les réglages de localisation du téléphone (quand la localisation est coupée pour tout le téléphone). */
    @PluginMethod
    public void ouvrirLocalisation(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Réglages indisponibles", e);
        }
    }

    /**
     * { active: true } au début d'une partie, { active: false } à la fin.
     * Pendant la partie, PartieService garde le GPS éveillé même écran éteint ou app en arrière-plan.
     * Sans accord de position, ou si Android refuse (app déjà en arrière-plan), on ne fait rien : l'app marche comme avant.
     */
    @PluginMethod
    public void partie(PluginCall call) {
        Context c = getContext();
        boolean active = Boolean.TRUE.equals(call.getBoolean("active", false));
        Intent i = new Intent(c, PartieService.class);
        try {
            if (active) {
                boolean permis =
                    ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                if (permis) ContextCompat.startForegroundService(c, i);
            } else {
                c.stopService(i);
            }
        } catch (Exception e) {
            // rien : le suivi en arrière-plan est un confort, pas une condition pour jouer
        }
        call.resolve();
    }
}

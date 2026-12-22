package fr.fls.teeline;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Le petit module maison de Tee Line (réglages du téléphone, GPS gardé éveillé pendant une partie).
        registerPlugin(TeeNatifPlugin.class);
        super.onCreate(savedInstanceState);
    }
}

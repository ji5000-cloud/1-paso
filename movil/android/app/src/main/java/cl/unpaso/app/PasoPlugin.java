package cl.unpaso.app;

import android.Manifest;
import android.os.Build;
import android.view.WindowManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONException;
import org.json.JSONObject;

/** Lo que js/nativo.js le pide al teléfono. */
@CapacitorPlugin(name = "Paso", permissions = @Permission(alias = "avisos", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class PasoPlugin extends Plugin {

    @PluginMethod
    public void permiso(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("avisos") == PermissionState.GRANTED) responder(call);
        else requestPermissionForAlias("avisos", call, "responder");
    }

    @PermissionCallback
    private void responder(PluginCall call) {
        call.resolve(new JSObject().put("listo", Avisos.permitidos(getContext())));
    }

    @PluginMethod
    public void alarma(PluginCall call) {
        Long at = call.getLong("at");
        if (at == null) {
            call.reject("falta la hora");
            return;
        }
        try {
            Avisos.programar(getContext(), Avisos.ALARMA, new JSONObject().put("at", at).put("title", call.getString("title", "1•paso"))
                .put("body", call.getString("body", "")).put("sound", call.getString("sound", "")));
            call.resolve();
        } catch (JSONException e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void quitarAlarma(PluginCall call) {
        Avisos.quitar(getContext(), Avisos.ALARMA);
        call.resolve();
    }

    @PluginMethod
    public void diarios(PluginCall call) {
        JSArray lista = call.getArray("lista", new JSArray());
        try {
            for (int i = 0; i < Avisos.DIAS; i++) {
                if (i < lista.length()) Avisos.programar(getContext(), Avisos.DIARIO + i, lista.getJSONObject(i));
                else Avisos.quitar(getContext(), Avisos.DIARIO + i);
            }
            call.resolve();
        } catch (JSONException e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void mostrar(PluginCall call) {
        Avisos.mostrar(getContext(), Avisos.DIARIO, call.getString("title", "1•paso"), call.getString("body", ""), null);
        call.resolve();
    }

    @PluginMethod
    public void pantalla(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }
}

package cl.unpaso.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.util.Arrays;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/** Programa y muestra la alarma del entrenamiento (con el volumen de alarma) y los avisos diarios. Se vuelven a poner al reiniciar el teléfono. */
public class Avisos extends BroadcastReceiver {
    static final int ALARMA = 1, DIARIO = 100, DIAS = 14;
    private static final String TOCA = "cl.unpaso.app.TOCA";
    private static final List<String> SONIDOS = Arrays.asList("fuerte", "campana", "silbato", "bocina", "sirena", "digital");

    private static SharedPreferences guardados(Context c) {
        return c.getSharedPreferences("avisos", Context.MODE_PRIVATE);
    }

    private static PendingIntent intento(Context c, int id) {
        Intent i = new Intent(c, Avisos.class).setAction(TOCA).putExtra("id", id);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent abrir(Context c) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean permitidos(Context c) {
        return c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    static void programar(Context c, int id, JSONObject a) throws JSONException {
        long at = a.getLong("at");
        guardados(c).edit().putString(String.valueOf(id), a.toString()).apply();
        AlarmManager m = c.getSystemService(AlarmManager.class);
        boolean exacta = Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms();
        if (id == ALARMA && exacta) m.setAlarmClock(new AlarmManager.AlarmClockInfo(at, abrir(c)), intento(c, id));
        else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intento(c, id));
    }

    static void quitar(Context c, int id) {
        if (!guardados(c).contains(String.valueOf(id))) return;
        guardados(c).edit().remove(String.valueOf(id)).apply();
        c.getSystemService(AlarmManager.class).cancel(intento(c, id));
    }

    /** sonido: null para el aviso diario, "" para una alarma que solo vibra. */
    static void mostrar(Context c, int id, String title, String body, String sonido) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        boolean alarma = sonido != null, suena = alarma && SONIDOS.contains(sonido);
        String canal = !alarma ? "diario" : suena ? "alarma-" + sonido : "alarma-vibra";
        NotificationChannel ch = new NotificationChannel(canal, !alarma ? "Aviso diario" : suena ? "Alarma: " + sonido : "Alarma sin sonido",
            alarma ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
        if (alarma) {
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[] { 0, 300, 150, 300, 150, 300 });
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            ch.setSound(suena ? Uri.parse("android.resource://" + c.getPackageName() + "/raw/" + sonido) : null,
                suena ? new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build() : null);
        }
        m.createNotificationChannel(ch);
        m.notify(id == ALARMA ? ALARMA : DIARIO, new NotificationCompat.Builder(c, canal).setSmallIcon(R.drawable.ic_aviso).setColor(0xFFFF7A26)
            .setContentTitle(title).setContentText(body).setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setCategory(alarma ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_REMINDER)
            .setPriority(alarma ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
            .setContentIntent(abrir(c)).setAutoCancel(true).build());
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        if (TOCA.equals(intent.getAction())) {
            int id = intent.getIntExtra("id", 0);
            String texto = guardados(c).getString(String.valueOf(id), null);
            guardados(c).edit().remove(String.valueOf(id)).apply();
            if (texto == null || (id == ALARMA && MainActivity.visible)) return;
            try {
                JSONObject a = new JSONObject(texto);
                mostrar(c, id, a.optString("title"), a.optString("body"), id == ALARMA ? a.optString("sound") : null);
            } catch (JSONException ignored) {}
            return;
        }
        // Se reinició el teléfono, cambió la hora o se actualizó la app: se ponen de nuevo los que faltan.
        for (String k : guardados(c).getAll().keySet()) {
            try {
                JSONObject a = new JSONObject(guardados(c).getString(k, "{}"));
                int id = Integer.parseInt(k);
                if (a.getLong("at") > System.currentTimeMillis()) programar(c, id, a);
                else quitar(c, id);
            } catch (JSONException | NumberFormatException ignored) {}
        }
    }
}

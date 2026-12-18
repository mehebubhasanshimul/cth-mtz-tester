package com.cyberteamhelp.mtztester

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

/** Visible, user-consented background keep-alive.
 *  Only runs when the user turns ON "Background auto-restart" in the app.
 *  Always shows an ongoing notification with a Stop button. No hidden work:
 *  it only keeps the app process ready so export/apply finish reliably. */
object BgPrefs {
    private const val PREF = "cth_bg"
    private const val KEY = "bg_enabled"
    fun enabled(ctx: Context): Boolean =
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getBoolean(KEY, false)
    fun setEnabled(ctx: Context, on: Boolean) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putBoolean(KEY, on).apply()
    }
    fun start(ctx: Context) {
        val i = Intent(ctx, BackgroundService::class.java)
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
    }
    fun stop(ctx: Context) { ctx.stopService(Intent(ctx, BackgroundService::class.java)) }
}

class BackgroundService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() { super.onCreate(); running = true }
    override fun onDestroy() { running = false; super.onDestroy() }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            // User pressed Stop in the notification: turn the feature OFF too,
            // so it does not auto-restart against their wish.
            BgPrefs.setEnabled(this, false)
            stopForeground(STOP_FOREGROUND_REMOVE); stopSelf()
            return START_NOT_STICKY
        }
        if (!BgPrefs.enabled(this)) { stopSelf(); return START_NOT_STICKY }
        createChannel()
        val notif = buildNotification()
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } else startForeground(NOTIF_ID, notif)
        // START_STICKY: if Android kills the service, system restarts it.
        return START_STICKY
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(CHANNEL, "Background service",
                NotificationManager.IMPORTANCE_LOW)
            ch.description = "CTH MTZ Tester background auto-restart (visible, with Stop)"
            getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        }
    }

    private fun buildNotification(): Notification {
        val open = PendingIntent.getActivity(this, 10,
            Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 11,
            Intent(this, BackgroundService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE)
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL)
                else @Suppress("DEPRECATION") Notification.Builder(this)
        return b.setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle("CTH MTZ Tester — background চলছে")
            .setContentText("Auto-restart ON · বন্ধ করতে Stop চাপো")
            .setContentIntent(open)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stop)
            .build()
    }

    companion object {
        const val CHANNEL = "cth_background"; const val NOTIF_ID = 1102
        const val ACTION_STOP = "com.cyberteamhelp.mtztester.STOP_BACKGROUND"
        @Volatile var running = false
    }
}

/** After phone reboot, restart the background service only if user enabled it. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val a = intent?.action ?: return
        if (a != Intent.ACTION_BOOT_COMPLETED &&
            a != "android.intent.action.QUICKBOOT_POWERON" &&
            a != "com.htc.intent.action.QUICKBOOT_POWERON") return
        if (!BgPrefs.enabled(context)) return
        try { BgPrefs.start(context) } catch (e: Exception) {
            // Some Android/HyperOS versions block FGS start from boot.
            // Post a visible notification; tapping it opens the app which restarts it.
            try {
                val nm = context.getSystemService(NotificationManager::class.java)
                if (Build.VERSION.SDK_INT >= 26) {
                    nm.createNotificationChannel(NotificationChannel(
                        BackgroundService.CHANNEL, "Background service",
                        NotificationManager.IMPORTANCE_LOW))
                }
                val open = PendingIntent.getActivity(context, 12,
                    Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
                val b = if (Build.VERSION.SDK_INT >= 26)
                    Notification.Builder(context, BackgroundService.CHANNEL)
                    else @Suppress("DEPRECATION") Notification.Builder(context)
                nm.notify(BackgroundService.NOTIF_ID, b
                    .setSmallIcon(android.R.drawable.stat_sys_download_done)
                    .setContentTitle("CTH MTZ Tester")
                    .setContentText("Background আবার চালু করতে ট্যাপ করো")
                    .setContentIntent(open).setAutoCancel(true).build())
            } catch (e2: Exception) { /* nothing else we can do visibly */ }
        }
    }
}

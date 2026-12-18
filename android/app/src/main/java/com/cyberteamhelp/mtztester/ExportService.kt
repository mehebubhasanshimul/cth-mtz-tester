package com.cyberteamhelp.mtztester

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ContentValues
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Environment
import android.os.IBinder
import android.provider.MediaStore
import java.io.File
import java.io.FileOutputStream

/** Foreground service: copies an exported .mtz to Downloads with progress,
 *  so export keeps working while the app is in the background. */
class ExportService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) { stopSelf(); return START_NOT_STICKY }
        val srcPath = intent?.getStringExtra(EXTRA_SRC)
        val name = intent?.getStringExtra(EXTRA_NAME) ?: "theme-CTH.mtz"
        createChannel()
        val notif = buildNotification(name, 0, true)
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } else startForeground(NOTIF_ID, notif)
        Thread {
            try {
                val src = File(srcPath ?: throw IllegalStateException("No file"))
                val total = src.length().coerceAtLeast(1)
                var copied = 0L
                val out = openDownloads(name) ?: throw IllegalStateException("Cannot open Downloads")
                src.inputStream().use { input ->
                    out.use { output ->
                        val buf = ByteArray(64 * 1024)
                        while (true) {
                            val n = input.read(buf); if (n <= 0) break
                            output.write(buf, 0, n); copied += n
                            val pct = (copied * 100 / total).toInt()
                            notify(buildNotification(name, pct, true))
                        }
                    }
                }
                src.delete()
                notify(buildNotification("Saved to Downloads: $name", 100, false))
            } catch (e: Exception) {
                notify(buildNotification("Export failed: ${e.message}", 0, false))
            } finally {
                stopForeground(STOP_FOREGROUND_DETACH); stopSelf()
            }
        }.start()
        return START_NOT_STICKY
    }

    private fun openDownloads(name: String): java.io.OutputStream? {
        return if (Build.VERSION.SDK_INT >= 29) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, name)
                put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream")
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            uri?.let { contentResolver.openOutputStream(it) }
        } else {
            val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
            FileOutputStream(File(dir, name))
        }
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(CHANNEL, "MTZ Export", NotificationManager.IMPORTANCE_LOW)
            ch.description = "Background theme export progress"
            getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        }
    }
    private fun notify(n: Notification) {
        getSystemService(NotificationManager::class.java).notify(NOTIF_ID, n)
    }
    private fun buildNotification(text: String, pct: Int, ongoing: Boolean): Notification {
        val open = PendingIntent.getActivity(this, 0,
            Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 1,
            Intent(this, ExportService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE)
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL)
                else @Suppress("DEPRECATION") Notification.Builder(this)
        b.setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle("CTH MTZ Tester")
            .setContentText(text)
            .setContentIntent(open)
            .setOngoing(ongoing)
            .setOnlyAlertOnce(true)
        if (ongoing) {
            b.setProgress(100, pct, pct == 0)
            b.addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stop)
        }
        return b.build()
    }
    companion object {
        const val CHANNEL = "mtz_export"; const val NOTIF_ID = 1101
        const val ACTION_STOP = "com.cyberteamhelp.mtztester.STOP_EXPORT"
        const val EXTRA_SRC = "src"; const val EXTRA_NAME = "name"
    }
}

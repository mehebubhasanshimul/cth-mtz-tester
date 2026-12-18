package com.cyberteamhelp.mtztester

import android.Manifest
import android.app.Activity
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    val logs = mutableListOf<String>()
    fun log(msg: String) { logs.add("${System.currentTimeMillis()} $msg"); if (logs.size > 200) logs.removeAt(0) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this); setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        web.settings.useWideViewPort = true
        web.settings.loadWithOverviewMode = false
        web.settings.textZoom = 100
        web.webViewClient = WebViewClient()
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView?, callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?): Boolean {
                fileCallback?.onReceiveValue(null); fileCallback = callback
                val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    type = "*/*"; addCategory(Intent.CATEGORY_OPENABLE) }
                return try { @Suppress("DEPRECATION") startActivityForResult(intent, 1001); true }
                catch (e: Exception) { fileCallback = null; false }
            }
        }
        web.addJavascriptInterface(Bridge(), "AndroidBridge")
        web.loadUrl("file:///android_asset/index.html")
        log("app started v1.1.0")
    }
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 1001) {
            val uris = if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
            fileCallback?.onReceiveValue(uris); fileCallback = null
        }
    }
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() { if (web.canGoBack()) web.goBack() else super.onBackPressed() }

    private fun neededPermissions(): Array<String> {
        val list = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= 33) {
            list.add(Manifest.permission.POST_NOTIFICATIONS)
            list.add(Manifest.permission.READ_MEDIA_IMAGES)
        } else if (Build.VERSION.SDK_INT >= 23) list.add(Manifest.permission.READ_EXTERNAL_STORAGE)
        return list.toTypedArray()
    }
    private fun permGranted(p: String) =
        Build.VERSION.SDK_INT < 23 || checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

    inner class Bridge {
        @JavascriptInterface fun appVersion(): String = "1.1.0"
        @JavascriptInterface fun deviceInfo(): String {
            val o = JSONObject()
            o.put("model", Build.MODEL); o.put("brand", Build.BRAND)
            o.put("android", Build.VERSION.RELEASE); o.put("sdk", Build.VERSION.SDK_INT)
            o.put("webview", try { WebView.getCurrentWebViewPackage()?.versionName ?: "?" } catch (e: Exception) { "?" })
            o.put("package", packageName); o.put("version", "1.1.0")
            return o.toString()
        }
        @JavascriptInterface fun permissionStatus(): String {
            val o = JSONObject()
            o.put("notifications", if (Build.VERSION.SDK_INT >= 33) permGranted(Manifest.permission.POST_NOTIFICATIONS) else true)
            o.put("mediaImages", when {
                Build.VERSION.SDK_INT >= 33 -> permGranted(Manifest.permission.READ_MEDIA_IMAGES)
                Build.VERSION.SDK_INT >= 23 -> permGranted(Manifest.permission.READ_EXTERNAL_STORAGE)
                else -> true })
            o.put("internet", true); o.put("foregroundService", true)
            return o.toString()
        }
        @JavascriptInterface fun requestPermissions() {
            runOnUiThread {
                val need = neededPermissions().filter { !permGranted(it) }.toTypedArray()
                if (need.isEmpty()) toast("All permissions already granted ✅")
                else if (Build.VERSION.SDK_INT >= 23) requestPermissions(need, 2001)
                log("permissions requested: ${need.joinToString()}")
            }
        }
        @JavascriptInterface fun openAppSettings() {
            runOnUiThread { try {
                startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:$packageName"))) } catch (e: Exception) { toast(e.message ?: "Failed") } }
        }
        @JavascriptInterface fun saveBase64(name: String, base64: String) { save(name, base64, false) }
        @JavascriptInterface fun saveBase64Background(name: String, base64: String) { save(name, base64, true) }
        private fun save(name: String, base64: String, background: Boolean) {
            Thread {
                try {
                    val bytes = Base64.decode(base64, Base64.DEFAULT)
                    if (background) {
                        val tmp = File(cacheDir, "export_${System.currentTimeMillis()}.mtz")
                        tmp.writeBytes(bytes)
                        val intent = Intent(this@MainActivity, ExportService::class.java)
                            .putExtra(ExportService.EXTRA_SRC, tmp.absolutePath)
                            .putExtra(ExportService.EXTRA_NAME, name)
                        if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent) else startService(intent)
                        log("background export started $name ${bytes.size}")
                        runOnUiThread { toast("Background export started: $name") }
                    } else {
                        writeDownloads(name, bytes); log("saved $name ${bytes.size}")
                        runOnUiThread { toast("Saved: $name") }
                    }
                } catch (e: Exception) { log("save failed ${e.message}")
                    runOnUiThread { toast("Save failed: ${e.message}") } }
            }.start()
        }
        private fun writeDownloads(name: String, bytes: ByteArray) {
            if (Build.VERSION.SDK_INT >= 29) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, name)
                    put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS) }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (uri != null) contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            } else {
                val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
                FileOutputStream(File(dir, name)).use { it.write(bytes) }
            }
        }
        @JavascriptInterface fun openUrl(url: String) {
            runOnUiThread { try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                catch (e: Exception) { toast("Cannot open link") } }
        }
        @JavascriptInterface fun downloadUpdate(url: String) {
            runOnUiThread { try {
                val req = DownloadManager.Request(Uri.parse(url))
                    .setTitle("CTH MTZ Tester update")
                    .setDescription("Downloading APK")
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "cth-mtz-tester-update.apk")
                (getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).enqueue(req)
                toast("Update download started ⬇️")
            } catch (e: Exception) { openUrl(url) } }
        }
        @JavascriptInterface fun openThemes() {
            runOnUiThread {
                val intent = packageManager.getLaunchIntentForPackage("com.android.thememanager")
                if (intent != null) startActivity(intent)
                else toast("Themes app not found on this phone")
            }
        }
        @JavascriptInterface fun getLogs(): String = logs.joinToString("\n")
        @JavascriptInterface fun clearCache() {
            runOnUiThread { web.clearCache(true); cacheDir.deleteRecursively(); toast("Cache cleared ✅") }
        }
        @JavascriptInterface fun testNotification() {
            // Reuse export channel via a tiny foreground run is overkill; simple toast + log.
            log("test notification tapped"); runOnUiThread { toast("Notification permission: " +
                (if (Build.VERSION.SDK_INT >= 33) permGranted(Manifest.permission.POST_NOTIFICATIONS).toString() else "granted")) }
        }
    }
    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
}

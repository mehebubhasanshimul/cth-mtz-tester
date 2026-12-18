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
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import android.app.WallpaperManager
import android.content.ComponentName
import android.graphics.BitmapFactory
import android.view.View
import android.view.WindowManager
import android.view.ViewGroup
import android.graphics.Color
import androidx.core.content.FileProvider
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
        immersive()
        web = WebView(this)
        web.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        web.setBackgroundColor(Color.parseColor("#080d16"))
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        web.settings.useWideViewPort = true
        web.settings.loadWithOverviewMode = false
        web.settings.textZoom = 100
        web.settings.setSupportZoom(false); web.settings.builtInZoomControls = false
        web.settings.displayZoomControls = false
        web.isVerticalScrollBarEnabled = false; web.isHorizontalScrollBarEnabled = false
        web.overScrollMode = View.OVER_SCROLL_NEVER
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
        log("app started v1.4.0")
        // If user enabled background auto-restart, make sure it is running.
        if (BgPrefs.enabled(this) && !BackgroundService.running) {
            try { BgPrefs.start(this); log("background service restarted on open") }
            catch (e: Exception) { log("background start failed ${e.message}") }
        }
    }
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 1001) {
            val uris = if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
            fileCallback?.onReceiveValue(uris); fileCallback = null
        }
    }
    private fun immersive() {
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        // Match system bars to the app tab bar so no black strip is left below it.
        window.statusBarColor = Color.parseColor("#0b1220")
        window.navigationBarColor = Color.parseColor("#090e18")
        if (Build.VERSION.SDK_INT >= 28)
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false)
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE)
    }
    override fun onWindowFocusChanged(hasFocus: Boolean) { super.onWindowFocusChanged(hasFocus); if (hasFocus) immersive() }
    override fun onResume() { super.onResume(); immersive()
        if (::web.isInitialized) web.evaluateJavascript("window.__onResume&&window.__onResume()", null) }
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
        @JavascriptInterface fun appVersion(): String = "1.4.0"
        @JavascriptInterface fun deviceInfo(): String {
            val o = JSONObject()
            o.put("model", Build.MODEL); o.put("brand", Build.BRAND)
            o.put("android", Build.VERSION.RELEASE); o.put("sdk", Build.VERSION.SDK_INT)
            o.put("webview", try { WebView.getCurrentWebViewPackage()?.versionName ?: "?" } catch (e: Exception) { "?" })
            o.put("package", packageName); o.put("version", "1.4.0")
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
        private fun writeDownloads(name: String, bytes: ByteArray): Uri? {
            if (Build.VERSION.SDK_INT >= 29) {
                // Remove an older copy with the same name so Apply always opens the fresh file.
                try { contentResolver.delete(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    MediaStore.Downloads.DISPLAY_NAME + "=?", arrayOf(name)) } catch (e: Exception) {}
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, name)
                    put(MediaStore.Downloads.MIME_TYPE, "application/zip")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS) }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw Exception("Downloads save failed")
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    ?: throw Exception("Downloads write failed")
                return uri
            }
            val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
            val f = File(dir, name); FileOutputStream(f).use { it.write(bytes) }
            return FileProvider.getUriForFile(this@MainActivity,
                "com.cyberteamhelp.mtztester.fileprovider", f)
        }
        private fun applyResult(ok: Boolean, msg: String) {
            runOnUiThread { toast(msg); web.evaluateJavascript(
                "window.__applyResult&&window.__applyResult(" + ok + "," +
                org.json.JSONObject.quote(msg) + ")", null) }
        }
        private fun safeName(name: String): String {
            val clean = name.replace(Regex("[^A-Za-z0-9._-]"), "_")
            return if (clean.endsWith(".mtz", true)) clean else "$clean.mtz"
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
        @JavascriptInterface fun applyWallpaper(base64: String, target: String) {
            Thread { try {
                val bytes = Base64.decode(base64, Base64.DEFAULT)
                val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                    ?: throw Exception("Invalid image")
                val wm = WallpaperManager.getInstance(this@MainActivity)
                if (Build.VERSION.SDK_INT >= 24) {
                    val flags = when (target) {
                        "lock" -> WallpaperManager.FLAG_LOCK
                        "both" -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK
                        else -> WallpaperManager.FLAG_SYSTEM }
                    wm.setBitmap(bmp, null, true, flags)
                } else wm.setBitmap(bmp)
                log("wallpaper applied $target")
                runOnUiThread { toast("Wallpaper applied ($target) ✅") }
            } catch (e: Exception) { log("wallpaper failed ${e.message}")
                runOnUiThread { toast("Wallpaper failed: ${e.message}") } } }.start()
        }
        @JavascriptInterface fun applyTheme(name: String, base64: String) {
            Thread { try {
                val safe = safeName(name)
                val bytes = Base64.decode(base64, Base64.DEFAULT)
                val dlUri = writeDownloads(safe, bytes)
                val f = File(cacheDir, safe); f.writeBytes(bytes)
                val fileUri = FileProvider.getUriForFile(this@MainActivity,
                    "com.cyberteamhelp.mtztester.fileprovider", f)
                log("apply theme $safe ${bytes.size} dl=$dlUri")
                runOnUiThread {
                    // 1) Direct to Xiaomi Themes if it accepts a view intent.
                    val mimes = listOf("application/zip", "application/octet-stream", "*/*")
                    for (mime in mimes) {
                        val direct = Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(fileUri, mime)
                            setPackage("com.android.thememanager")
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK) }
                        if (packageManager.resolveActivity(direct, 0) != null) {
                            try { startActivity(direct)
                                applyResult(true, "✅ Saved to Downloads: $safe — Themes import khula hoyeche, ekhon Apply dao.")
                                return@runOnUiThread
                            } catch (e: Exception) { log("themes direct failed ${e.message}") }
                        }
                    }
                    // 2) System chooser with the real file.
                    val view = Intent(Intent.ACTION_VIEW).apply {
                        setDataAndType(fileUri, "application/zip")
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }
                    try { startActivity(Intent.createChooser(view, "Import theme with"))
                        applyResult(true, "✅ Saved to Downloads: $safe — list theke Themes beche nao. Themes na thakle Downloads theke Import koro.")
                    } catch (e: Exception) {
                        // 3) Last fallback: open Themes app itself.
                        log("chooser failed ${e.message}"); openThemes()
                        applyResult(true, "✅ Saved to Downloads: $safe — Themes app-e Profile > Themes > Import diye file-ta beche Apply dao.")
                    }
                }
            } catch (e: Exception) { log("apply failed ${e.message}")
                applyResult(false, "❌ Apply failed: ${e.message}") } }.start()
        }
        @JavascriptInterface fun shareTheme(name: String, base64: String) {
            Thread { try {
                val safe = safeName(name)
                val bytes = Base64.decode(base64, Base64.DEFAULT)
                writeDownloads(safe, bytes)
                val f = File(cacheDir, safe); f.writeBytes(bytes)
                val uri = FileProvider.getUriForFile(this@MainActivity,
                    "com.cyberteamhelp.mtztester.fileprovider", f)
                log("share theme $safe ${bytes.size}")
                runOnUiThread {
                    val send = Intent(Intent.ACTION_SEND).apply {
                        type = "application/zip"; putExtra(Intent.EXTRA_STREAM, uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }
                    try { startActivity(Intent.createChooser(send, "Share / open theme"))
                        applyResult(true, "✅ Saved to Downloads: $safe — share/open list theke Themes ba File Manager beche nao.")
                    } catch (e: Exception) { applyResult(false, "❌ Share failed: ${e.message}") }
                }
            } catch (e: Exception) { log("share failed ${e.message}")
                applyResult(false, "❌ Share failed: ${e.message}") } }.start()
        }
        @JavascriptInterface fun openDownloads() {
            runOnUiThread {
                val tries = listOf(
                    Intent("android.intent.action.VIEW_DOWNLOADS"),
                    Intent(Intent.ACTION_VIEW).setDataAndType(
                        Uri.parse("content://com.android.externalstorage.documents/document/primary%3ADownload"),
                        "vnd.android.document/directory")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                for (t in tries) try { startActivity(t); return@runOnUiThread } catch (e: Exception) {}
                toast("File Manager-e Downloads folder kholo")
            }
        }
        @JavascriptInterface fun setLiveWallpaper() {
            runOnUiThread { try {
                val intent = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(
                    WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                    ComponentName(this@MainActivity, HoloWallpaperService::class.java))
                startActivity(intent)
            } catch (e: Exception) { try {
                startActivity(Intent(Intent.ACTION_SET_WALLPAPER))
            } catch (e2: Exception) { toast("Live wallpaper picker not available") } } }
        }
        @JavascriptInterface fun biometricUnlock() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT < 28) {
                    web.evaluateJavascript("window.__bioResult&&window.__bioResult(false,'not supported')", null)
                    return@runOnUiThread }
                try {
                    val prompt = android.hardware.biometrics.BiometricPrompt.Builder(this@MainActivity)
                        .setTitle("CTH MTZ Tester unlock")
                        .setSubtitle("Use fingerprint / face to unlock")
                        .setNegativeButton("Use PIN", mainExecutor) { _, _ ->
                            web.evaluateJavascript("window.__bioResult&&window.__bioResult(false,'cancelled')", null) }
                        .build()
                    prompt.authenticate(android.os.CancellationSignal(), mainExecutor,
                        object : android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                            override fun onAuthenticationSucceeded(r: android.hardware.biometrics.BiometricPrompt.AuthenticationResult) {
                                web.evaluateJavascript("window.__bioResult&&window.__bioResult(true,'ok')", null) }
                            override fun onAuthenticationError(code: Int, msg: CharSequence) {
                                web.evaluateJavascript("window.__bioResult&&window.__bioResult(false,'error')", null) }
                        })
                } catch (e: Exception) {
                    web.evaluateJavascript("window.__bioResult&&window.__bioResult(false,'error')", null) }
            }
        }
        @JavascriptInterface fun checkUpdate() {
            Thread { try {
                val url = java.net.URL("https://api.github.com/repos/mehebubhasanshimul/cth-mtz-tester/releases/latest")
                val conn = url.openConnection() as java.net.HttpURLConnection
                conn.connectTimeout = 12000; conn.readTimeout = 12000
                conn.setRequestProperty("Accept", "application/vnd.github+json")
                conn.setRequestProperty("User-Agent", "CTH-MTZ-Tester")
                val code = conn.responseCode
                val body = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.readText() ?: ""
                log("update check HTTP $code")
                val payload = org.json.JSONObject().put("status", code).put("body", body).toString()
                runOnUiThread { web.evaluateJavascript(
                    "window.__updateResult&&window.__updateResult(" + org.json.JSONObject.quote(payload) + ")", null) }
            } catch (e: Exception) { log("update check failed ${e.message}")
                val payload = org.json.JSONObject().put("status", 0).put("error", e.message ?: "network").toString()
                runOnUiThread { web.evaluateJavascript(
                    "window.__updateResult&&window.__updateResult(" + org.json.JSONObject.quote(payload) + ")", null) } } }.start()
        }

        @JavascriptInterface fun backgroundStatus(): String {
            val o = JSONObject()
            o.put("enabled", BgPrefs.enabled(this@MainActivity))
            o.put("running", BackgroundService.running)
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            o.put("batteryExempt", if (Build.VERSION.SDK_INT >= 23)
                pm.isIgnoringBatteryOptimizations(packageName) else true)
            return o.toString()
        }
        @JavascriptInterface fun setBackgroundEnabled(on: Boolean): String {
            BgPrefs.setEnabled(this@MainActivity, on)
            runOnUiThread {
                try {
                    if (on) {
                        if (Build.VERSION.SDK_INT >= 33 &&
                            !permGranted(Manifest.permission.POST_NOTIFICATIONS))
                            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 2002)
                        BgPrefs.start(this@MainActivity)
                        toast("Background auto-restart ON ✅ notification-e Stop ache")
                    } else { BgPrefs.stop(this@MainActivity); toast("Background OFF") }
                } catch (e: Exception) { toast("Background failed: ${e.message}") }
                log("background enabled=$on")
            }
            return backgroundStatus()
        }
        @JavascriptInterface fun openBatterySettings() {
            runOnUiThread {
                // Direct exemption request first; user must tap Allow (visible consent).
                val tries = listOf(
                    Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:$packageName")),
                    Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS),
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:$packageName")))
                for (t in tries) try { startActivity(t); return@runOnUiThread } catch (e: Exception) {}
                toast("Settings > Battery > CTH MTZ Tester > No restrictions")
            }
        }
        @JavascriptInterface fun openMiuiAutostart() {
            runOnUiThread {
                val comps = listOf(
                    ComponentName("com.miui.securitycenter",
                        "com.miui.permcenter.autostart.AutoStartManagementActivity"),
                    ComponentName("com.miui.securitycenter",
                        "com.miui.permcenter.permissions.PermissionsEditorActivity"))
                for (c in comps) try {
                    startActivity(Intent().setComponent(c)
                        .putExtra("extra_pkgname", packageName)); return@runOnUiThread
                } catch (e: Exception) {}
                try { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:$packageName"))) } catch (e: Exception) {}
                toast("MIUI: Settings > Apps > CTH MTZ Tester > Autostart ON koro")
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

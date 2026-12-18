package com.cyberteamhelp.mtztester

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.MotionEvent
import android.view.SurfaceHolder
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

/** Animated hologram live wallpaper: rotating wireframe cube, scan rings, particles. */
class HoloWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine = HoloEngine()

    inner class HoloEngine : Engine() {
        private val handler = Handler(Looper.getMainLooper())
        private var visible = false
        private var t = 0f
        private var touchX = -1f; private var touchY = -1f; private var touchT = 0f
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        private data class Star(val x: Float, val y: Float, val s: Float, val sp: Float)
        private val stars = List(90) { Star(Random.nextFloat(), Random.nextFloat(), Random.nextFloat() * 3f + 1f, Random.nextFloat() * 0.6f + 0.2f) }
        private val frame = object : Runnable {
            override fun run() { if (visible) { draw(); handler.postDelayed(this, 33) } }
        }
        override fun onVisibilityChanged(v: Boolean) {
            visible = v; handler.removeCallbacks(frame); if (v) handler.post(frame)
        }
        override fun onSurfaceDestroyed(h: SurfaceHolder) { visible = false; handler.removeCallbacks(frame) }
        override fun onTouchEvent(e: MotionEvent) {
            if (e.action == MotionEvent.ACTION_DOWN) { touchX = e.x; touchY = e.y; touchT = t }
        }
        private fun project(x: Float, y: Float, z: Float, cx: Float, cy: Float, scale: Float): FloatArray {
            val ay = t * 0.7f; val ax = -0.45f + sin(t * 0.4f) * 0.18f
            val x1 = x * cos(ay) + z * sin(ay); val z1 = -x * sin(ay) + z * cos(ay)
            val y1 = y * cos(ax) - z1 * sin(ax); val z2 = y * sin(ax) + z1 * cos(ax)
            val f = 3.2f / (3.2f + z2)
            return floatArrayOf(cx + x1 * scale * f, cy + y1 * scale * f)
        }
        private fun draw() {
            val holder = surfaceHolder; var c: Canvas? = null
            try {
                c = holder.lockCanvas() ?: return
                t += 0.033f
                val w = c.width.toFloat(); val h = c.height.toFloat()
                // deep space gradient bands
                for (i in 0..24) {
                    val f = i / 24f
                    paint.color = Color.rgb((8 + 20 * f).toInt(), (10 + 14 * (1 - f)).toInt(), (22 + 30 * (1 - f)).toInt())
                    c.drawRect(0f, h * f, w, h * (f + 1f / 24f) + 1f, paint)
                }
                // particles drifting up
                paint.style = Paint.Style.FILL
                for (s in stars) {
                    val y = ((s.y - t * 0.01f * s.sp) % 1f + 1f) % 1f
                    paint.color = Color.argb(120 + (80 * sin(t * 2 + s.x * 20)).toInt(), 0, 229, 255)
                    c.drawCircle(s.x * w, y * h, s.s, paint)
                }
                val cx = w / 2; val cy = h * 0.42f; val scale = w * 0.30f
                // glow rings
                paint.style = Paint.Style.STROKE
                for (r in 0..2) {
                    val rr = scale * (1.25f + r * 0.28f) + sin(t * 2 + r) * 8f
                    paint.color = Color.argb(70 - r * 18, 0, 229, 255); paint.strokeWidth = 3f
                    c.drawOval(cx - rr, cy - rr * 0.32f, cx + rr, cy + rr * 0.32f, paint)
                }
                // wireframe cube
                val v = arrayOf(
                    floatArrayOf(-1f,-1f,-1f), floatArrayOf(1f,-1f,-1f), floatArrayOf(1f,1f,-1f), floatArrayOf(-1f,1f,-1f),
                    floatArrayOf(-1f,-1f,1f), floatArrayOf(1f,-1f,1f), floatArrayOf(1f,1f,1f), floatArrayOf(-1f,1f,1f))
                val pts = v.map { project(it[0], it[1], it[2], cx, cy, scale) }
                val edges = arrayOf(intArrayOf(0,1),intArrayOf(1,2),intArrayOf(2,3),intArrayOf(3,0),
                    intArrayOf(4,5),intArrayOf(5,6),intArrayOf(6,7),intArrayOf(7,4),
                    intArrayOf(0,4),intArrayOf(1,5),intArrayOf(2,6),intArrayOf(3,7))
                paint.strokeWidth = 4f
                edges.forEachIndexed { i, e ->
                    paint.color = if (i % 2 == 0) Color.argb(230, 255, 140, 0) else Color.argb(230, 0, 229, 255)
                    c.drawLine(pts[e[0]][0], pts[e[0]][1], pts[e[1]][0], pts[e[1]][1], paint)
                }
                paint.style = Paint.Style.FILL; paint.color = Color.WHITE
                pts.forEach { c.drawCircle(it[0], it[1], 6f, paint) }
                // scan line
                val sy = ((t * 0.12f) % 1f) * h
                paint.color = Color.argb(45, 0, 229, 255); c.drawRect(0f, sy, w, sy + 3f, paint)
                // touch ripple
                if (touchX >= 0) {
                    val age = t - touchT
                    if (age < 1f) {
                        paint.style = Paint.Style.STROKE; paint.strokeWidth = 3f
                        paint.color = Color.argb((200 * (1 - age)).toInt(), 255, 170, 0)
                        c.drawCircle(touchX, touchY, age * 260f, paint)
                    }
                }
                paint.style = Paint.Style.FILL; paint.textAlign = Paint.Align.CENTER
                paint.color = Color.argb(200, 255, 255, 255); paint.textSize = w * 0.045f
                c.drawText("CTH HOLOGRAM", cx, h * 0.82f, paint)
                paint.color = Color.argb(140, 180, 210, 235); paint.textSize = w * 0.03f
                c.drawText("MEHEBUB HASAN SHIMUL · CYBER TEAM HELP", cx, h * 0.86f, paint)
            } catch (_: Exception) {
            } finally { if (c != null) try { holder.unlockCanvasAndPost(c) } catch (_: Exception) {} }
        }
    }
}

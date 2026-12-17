package com.spirittown.pico

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import com.spirittown.core.Cfg
import com.spirittown.core.Note
import com.spirittown.core.Reward
import com.spirittown.core.Rhythm
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * The Rhythm Ride picture, ported from source-web/src/game/rhythm-render.js: the haunted hallway fills the window,
 * four floorboard lanes run along its floor toward the moonlit window, glowing floorboards slide toward the glowing
 * line, and the song ends on a close-up of the window.
 */
object RhythmView {
    private const val HIT_Z = 1.2
    private const val FAR_Z = 60.0
    private const val SPEED = 9.0
    private const val BOARD_LEN = 7.0
    val BUTTONS = listOf("Y", "X", "A", "B")
    private fun clamp01(v: Double) = min(1.0, max(0.0, v))

    private class L(val w: Float, val h: Float, val vx: Float, val vy: Float, val edges: FloatArray, val bg: ImageBitmap?, val s: Float, val dx: Float, val dy: Float)

    private fun layout(ctx: Context, w: Float, h: Float, zoom: Double, swayX: Float): L {
        val bg = Art.get(ctx, "rhythm-ride/hallway-long.png", 1600)
        var vx = w / 2 + swayX; var vy = h * 0.5f
        var s = 1f; var dx = 0f; var dy = 0f
        if (bg != null) {
            val base = max(w / bg.width, h / bg.height)
            s = (base * zoom).toFloat()
            val ax = bg.width * 0.5f; val ay = bg.height * 0.566f
            val cx = (w - bg.width * base) / 2 + ax * base; val cy = (h - bg.height * base) / 2 + ay * base
            dx = cx - ax * s + swayX; dy = cy - ay * s
            vx = dx + ax * s; vy = dy + ay * s
        }
        val hw = min(w * 0.38f, h * 0.8f)
        return L(w, h, vx, vy, FloatArray(5) { vx - hw + it * hw / 2 }, bg, s, dx, dy)
    }

    private fun pt(l: L, e: Int, z: Double): Offset {
        val f = (1 / (1 + max(z, -0.9) * 0.12)).toFloat()
        return Offset(l.vx + (l.edges[e] - l.vx) * f, l.vy + (l.h - l.vy) * f)
    }

    private fun quad(l: L, i: Int, z0: Double, z1: Double) = Path().apply {
        val a = pt(l, i, z0); val b = pt(l, i + 1, z0); val c = pt(l, i + 1, z1); val d = pt(l, i, z1)
        moveTo(a.x, a.y); lineTo(b.x, b.y); lineTo(c.x, c.y); lineTo(d.x, d.y); close()
    }

    private fun DrawScope.tile(ctx: Context, l: L, i: Int, z0: Double, z1: Double, lit: Boolean, alpha: Float) {
        val img = Art.get(ctx, "rhythm-ride/tiles/tile-${Rhythm.COLOURS[i]}-${if (lit) "lit" else "dim"}.png", 512)
        val p = quad(l, i, z0, z1)
        if (img != null) {
            val top = pt(l, i, z1); val bl = pt(l, i, z0); val br = pt(l, i + 1, z0)
            clipPath(p) { pic(img, bl.x, top.y, br.x - bl.x, bl.y - top.y, alpha) }
        } else drawPath(p, Look.lanes[i].copy(alpha = alpha * if (lit) 0.9f else 0.45f))
    }

    /** The song list's backdrop (the long hallway), or the window close-up behind the results. */
    fun DrawScope.idle(ctx: Context, arrived: Boolean) {
        if (arrived) { cover(Art.get(ctx, "rhythm-ride/window-closeup.png", 1600)); return }
        val l = layout(ctx, size.width, size.height, 1.0, 0f)
        backdrop(l); runners(l)
    }

    private fun DrawScope.backdrop(l: L) {
        val bg = l.bg
        if (bg != null) pic(bg, l.dx, l.dy, bg.width * l.s, bg.height * l.s) else drawRect(Color(0xFF2A1458))
        drawRect(Color(0x330A051E))
    }

    private fun DrawScope.runners(l: L) {
        for (i in 0 until 4) drawPath(quad(l, i, -0.9, FAR_Z), Look.lanes[i].copy(alpha = 0.16f))
        for (e in 0..4) drawLine(Color(0x80FFF0DC), pt(l, e, -0.9), pt(l, e, FAR_Z), 1.5f)
    }

    private class Tut(val n: Note, val cue: Boolean, val lit: Boolean)

    private fun tutorialNext(run: RhythmRun, t: Double): Tut? {
        if (!run.chart.tutorial) return null
        val spb = if (run.chart.spb > 0) run.chart.spb else 0.577
        val lightAt = Cfg.tutorial.lightBeats * spb
        val cueAt = lightAt + Cfg.tutorial.cueBeats * spb
        for (i in run.session.next until run.session.notes.size) {
            val n = run.session.notes[i]
            if (n.result != null) continue
            if (n.t - t > cueAt) return Tut(n, false, false)
            return Tut(n, true, n.t - t <= lightAt)
        }
        return null
    }

    private fun rewardArt(rw: Reward?): String? = when {
        rw == null -> null
        rw.type == "lantern" -> lanternArt(rw.id)
        else -> GEM_ART[rw.id]
    }

    fun DrawScope.play(ctx: Context, run: RhythmRun) {
        val t = run.time
        val s = run.session
        val end = run.chart.duration
        val fadeStart = run.windowTime
        val p = clamp01(t / fadeStart)
        val a = clamp01((t - fadeStart) / max(0.5, end - fadeStart))
        val arrive = a * a * (3 - 2 * a)
        val beat = max(0.0, t) * run.bpm / 60
        val zoom = (1 / (1 - 0.6 * p)) * (1 + 1.5 * arrive)
        val l = layout(ctx, size.width, size.height, zoom, (sin(PI * beat / 2) * size.width * 0.0015).toFloat())
        backdrop(l)
        runners(l)
        // plank joints sliding toward the player
        val gap = 3.0
        val off = ((max(0.0, t) * SPEED) % gap + gap) % gap
        var z = gap - off - 1
        while (z < FAR_Z) { drawLine(Color(0x59140828).copy(alpha = (clamp01((FAR_Z - z) / 20) * 0.35).toFloat()), pt(l, 0, z), pt(l, 4, z), 1.5f); z += gap }
        // pads
        val tut = tutorialNext(run, t)
        for (i in 0 until 4) {
            val flash = run.fx.firstOrNull { it.lane == i && it.age < 0.25 }
            val target = tut != null && tut.lit && tut.n.lane == i
            val lit = Controls.held[i] || flash != null || target
            tile(ctx, l, i, HIT_Z - 1.6, HIT_Z + 1.6, lit, if (lit) 1f else 0.55f)
            if (flash != null) drawPath(quad(l, i, HIT_Z - 1.6, HIT_Z + 1.6), Color(0xFFFFF6D8).copy(alpha = (1 - flash.age / 0.25).toFloat()), style = Stroke(4f))
        }
        drawLine(Color(0xE6FFECAA), pt(l, 0, HIT_Z), pt(l, 4, HIT_Z), 5f)
        // floorboards on their way
        val list = ArrayList<Pair<Note, Double>>()
        for (i in s.next until s.notes.size) {
            val n = s.notes[i]
            val zz = HIT_Z + (n.t - t) * SPEED
            if (zz > FAR_Z) break
            if (run.chart.tutorial && !(tut != null && tut.n === n && tut.cue)) continue
            if (n.result == null && zz > -1) list.add(n to zz)
        }
        for (k in list.indices.reversed()) {
            val (n, zz) = list[k]
            val dim = tut != null && tut.n === n && !tut.lit
            val fade = clamp01((FAR_Z - zz) / 12).toFloat()
            if (dim) { tile(ctx, l, n.lane, zz, zz + BOARD_LEN, false, 0.7f); continue }
            val le = pt(l, n.lane, zz); val ri = pt(l, n.lane + 1, zz)
            drawCircle(Look.lanes[n.lane].copy(alpha = fade * 0.35f), (ri.x - le.x) * 0.7f, Offset((le.x + ri.x) / 2, le.y))
            tile(ctx, l, n.lane, zz, zz + BOARD_LEN, true, fade)
        }
        // what each catch gave
        for (f in run.fx) {
            if (f.text.isEmpty()) continue
            val life = if (f.bonus) 1.6 else 0.9
            val le = pt(l, f.lane, HIT_Z); val ri = pt(l, f.lane + 1, HIT_Z)
            val lw = ri.x - le.x
            val x = if (f.bonus) l.w / 2 else (le.x + ri.x) / 2
            val rise = (f.age * if (f.bonus) 90 else 120).toFloat()
            val al = clamp01(1 - f.age / life).toFloat()
            drawCircle(Look.lanes[f.lane].copy(alpha = al), lw * (0.3f + f.age.toFloat()), Offset((le.x + ri.x) / 2, le.y), style = Stroke(3f))
            val sz = lw * if (f.bonus) 0.9f else 0.5f
            val iy = (if (f.bonus) l.h * 0.45f else le.y - lw * 0.4f) - rise
            rewardArt(f.reward)?.let { path -> Art.get(ctx, path, 512)?.let { im -> val ww = sz * im.width / im.height; pic(im, x - ww / 2, iy - sz / 2, ww, sz, al) } }
            label(f.text, x, iy - sz / 2 - 8, if (f.bonus) 34f else 24f, alpha = al)
        }
        // arriving at the window
        if (arrive > 0) cover(Art.get(ctx, "rhythm-ride/window-closeup.png", 1600), arrive.toFloat(), (1.08 - 0.08 * arrive).toFloat())
        if (arrive < 0.5) for (i in 0 until 4) {
            val le = pt(l, i, HIT_Z - 1.3); val ri = pt(l, i + 1, HIT_Z - 1.3)
            label("${BUTTONS[i]} \u00b7 ${Rhythm.CORNER_NAMES[i]}", (le.x + ri.x) / 2, le.y - 8, 18f, alpha = 0.9f)
        }
        // top bar
        drawRect(Color(0xB3141A33), Offset.Zero, androidx.compose.ui.geometry.Size(l.w, 8f))
        drawRect(Look.gold, Offset.Zero, androidx.compose.ui.geometry.Size((l.w * clamp01(t / end)).toFloat(), 8f))
        label(run.song.title, 24f, 44f, 24f, align = android.graphics.Paint.Align.LEFT)
        label(if (run.chart.tutorial) "Caught: ${s.lit}" else "Caught: ${s.lit} / ${s.total}" + if (s.streak >= 2) "  \u00b7  ${s.streak} in a row" else "", l.w - 24f, 44f, 26f, Look.gold, align = android.graphics.Paint.Align.RIGHT)
        if (t < 0) label("Get ready...", l.w / 2, l.h * 0.3f, 48f)
        if (run.chart.tutorial) coach(l, run, t, tut)
        else if (run.song.gentle) {
            val tips = listOf(0.0 to "Glowing floorboards slide toward you. Their colour shows the lane.",
                6.0 to "Press that lane as the board reaches the glowing line: it gives you a gem or a lantern.",
                12.0 to "Y and X on the left controller, A and B on the right, or point and pull the trigger.",
                18.0 to "Catch 10 in a row for a rare star gem. Missed one? Nothing is lost.", 24.0 to "")
            tips.lastOrNull { t >= it.first }?.second?.let { label(it, l.w / 2, l.h * 0.18f, 26f) }
        }
    }

    private fun DrawScope.coach(l: L, run: RhythmRun, t: Double, tut: Tut?) {
        if (t >= 0 && tut == null) return
        val n = tut?.n ?: run.session.notes.firstOrNull() ?: return
        label(n.roundName ?: "", l.w / 2, l.h * 0.14f, 30f, Look.gold)
        label("Press the lit floorboard as it reaches the glowing line. Misses don\u2019t count.", l.w / 2, l.h * 0.14f + 34, 22f, alpha = 0.85f)
        if (t < 0) return
        if (tut != null && tut.cue) label("${n.cue}  (${BUTTONS[n.lane]})", l.w / 2, l.h * 0.3f, 56f, Look.lanes[n.lane])
        else label(if (n.firstOfRound && n.round > 0) "Rest your feet. Next: ${n.roundName}" else "Rest your feet...", l.w / 2, l.h * 0.3f, 32f, alpha = 0.75f)
    }
}

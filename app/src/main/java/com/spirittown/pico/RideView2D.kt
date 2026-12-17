package com.spirittown.pico

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import com.spirittown.core.Cfg
import com.spirittown.core.Ride
import com.spirittown.core.Scenery
import kotlin.math.min
import kotlin.math.sin

/**
 * A flat view of the Cart Ride in the window (the web build's forward view, source-web/src/game/render.js),
 * shown only while the 3D ride is opening or if the player closed it.
 */
object RideView2D {
    private class P(val x: Float, val y: Float, val scale: Float, val spacing: Float)

    private fun DrawScope.proj(lane: Double, z: Double): P {
        val zz = maxOf(z, -0.9)
        val scale = (1 / (1 + zz * 0.16)).toFloat()
        val spacing = min(size.height * 0.42f, size.width / 3.3f)
        val horizon = size.height * 0.36f; val cartY = size.height * 0.74f
        return P(size.width / 2 + (lane - 1).toFloat() * spacing * scale, horizon + (cartY - horizon) * scale, scale, spacing)
    }

    fun DrawScope.draw(ctx: Context, ride: Ride, t: Double) {
        val horizon = size.height * 0.36f
        cover(Art.get(ctx, "backgrounds/sky-night.png"))
        drawRect(Color(0xFF2B2452), Offset(0f, horizon), androidx.compose.ui.geometry.Size(size.width, size.height - horizon))
        Art.get(ctx, "backgrounds/horizon-near.png")?.let { pic(it, 0f, horizon - size.width / it.width * it.height * 0.55f, size.width, size.width / it.width * it.height) }
        // the three lanes, with ties rolling toward the cart
        val path = Path().apply {
            val a = proj(-0.5, -0.9); val b = proj(2.5, -0.9); val c = proj(2.5, 80.0); val d = proj(-0.5, 80.0)
            moveTo(a.x, a.y); lineTo(b.x, b.y); lineTo(c.x, c.y); lineTo(d.x, d.y); close()
        }
        drawPath(path, Color(0xFF3E3270))
        val tie = Cfg.tieZ * 2
        var z = tie - (ride.distance % tie)
        while (z < 60) { val l = proj(-0.5, z); val r = proj(2.5, z); drawLine(Color(0x99C9A36B), Offset(l.x, l.y), Offset(r.x, r.y), 2f * l.scale + 1); z += tie }
        for (e in listOf(-0.5, 0.5, 1.5, 2.5)) drawLine(Color(0xFFB8B0D8), Offset(proj(e, -0.9).x, proj(e, -0.9).y), Offset(proj(e, 80.0).x, proj(e, 80.0).y), 2f)
        drawPath(Path().apply {
            val a = proj(ride.laneVis - 0.5, -0.9); val b = proj(ride.laneVis + 0.5, -0.9); val c = proj(ride.laneVis + 0.5, 80.0); val d = proj(ride.laneVis - 0.5, 80.0)
            moveTo(a.x, a.y); lineTo(b.x, b.y); lineTo(c.x, c.y); lineTo(d.x, d.y); close()
        }, Color(0x1AFFD879))
        // scenery, far to near
        val set = if (ride.altBlend > 0.5) Game.scenery.alt else Game.scenery.main
        set.map { it to Scenery.zOf(it, ride.distance) }.filter { it.second in 0.5..80.0 }.sortedByDescending { it.second }.forEach { (it, zz) ->
            val path2 = SCENERY_PATHS[it.key] ?: return@forEach
            val img = Art.get(ctx, path2, 512) ?: return@forEach
            val p = proj(it.lane, zz)
            val h = (it.h * p.spacing * p.scale).toFloat(); val w = h * img.width / img.height
            pic(img, if (it.flip) p.x else p.x - w, p.y - h, w, h)
        }
        if (ride.caveBlend > 0) drawRect(Color(0xFF120A26).copy(alpha = (ride.caveBlend * 0.6).toFloat()))
        ride.arch?.let { a -> Art.get(ctx, "track-world/tunnel/layers/tunnel-entrance.png", 512)?.let { img -> val p = proj(a.lane.toDouble(), a.z); val w = p.spacing * p.scale * 1.6f; val h = w * img.height / img.width; pic(img, p.x - w / 2, p.y - h, w, h) } }
        val ready = ride.grabbable()
        for (pk in ride.pickups.sortedByDescending { it.z }) {
            if (pk.z > 70) continue
            val art = when (pk.type) { "gem" -> GEM_ART[pk.color]; "key" -> KEY_ART; else -> lanternArt(pk.kind) } ?: continue
            val img = Art.get(ctx, art, 256) ?: continue
            val p = proj(pk.lane.toDouble(), pk.z)
            val h = p.spacing * p.scale * 0.45f; val w = h * img.width / img.height
            val y = p.y - p.spacing * p.scale * 0.55f + (sin(t * 2.2 + pk.id) * 4).toFloat()
            if (pk === ready) drawCircle(Color(0x66FFD879), h * 0.8f, Offset(p.x, y))
            pic(img, p.x - w / 2, y - h / 2, w, h)
        }
        val c = proj(ride.laneVis, 0.0)
        val cw = c.spacing * 0.9f
        Art.get(ctx, "track-world/librarian-v2/cat-rear-sit.png", 512)?.let { img -> val w = cw * 0.5f; val h = w * img.height / img.width; pic(img, c.x - w / 2, c.y - cw * 0.73f * 0.8f - h * 0.75f, w, h) }
        Art.get(ctx, "approved-2026-11-29/cart/cart-rear-empty.png", 512)?.let { img -> val h = cw * img.height / img.width; pic(img, c.x - cw / 2, c.y - h, cw, h) }
        for (fx in ride.effects) if (fx.type == "text") { val p = proj(fx.lane.toDouble(), 2.0); label(fx.text, p.x, p.y - p.spacing * 0.9f - (fx.age * 60).toFloat(), if (fx.soft) 24f else 32f, alpha = (1 - fx.age / fx.life).toFloat()) }
    }

    private val SCENERY_PATHS = mapOf(
        "lamp" to "track-world/lamp-post-curved-v2.png", "fence" to "track-world/fence-stone-rail-v2.png", "tree" to "track-world/tree-blossom-twin.png",
        "treeWisp" to "track-world/tree-blossom-wisp.png", "treeDroop" to "track-world/tree-blossom-drooping.png", "bush" to "track-world/bush-flowers.png",
        "flowers" to "track-world/flower-clump.png", "rocks" to "track-world/rocks-moss.png", "rocksFlowers" to "track-world/rocks-flowers.png",
        "rocksMossyFlowers" to "track-world/rocks-mossy-flowers.png", "crystal" to "track-world/crystal-cluster.png",
        "waterfall" to "track-world/tunnel/pieces/waterfall.png", "splash" to "track-world/tunnel/pieces/waterfall-splash.png",
        "cliffWide" to "track-world/tunnel/pieces/cliff-wide.png", "cliffTall" to "track-world/tunnel/pieces/cliff-tall.png", "treeMoon" to "track-world/tunnel/pieces/tree-moon.png",
    )
}

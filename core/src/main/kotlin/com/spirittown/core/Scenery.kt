package com.spirittown.core

/**
 * Side scenery placement, ported from source-web/src/game/scenery.js. Pure data: no images, no drawing.
 *   key  = art key (lamp, fence, tree, ...)
 *   lane = position of the sprite's INNER edge (nearest the track), in lane units; lanes are 0, 1, 2
 *   z0   = position along a repeating stretch of track `period` units long
 *   h    = height in lane units
 *   flip = mirror the sprite (right-hand items)
 * Each item is drawn at z = (z0 - distance) mod period, so the scenery moves past the cart.
 */
data class SceneryItem(val key: String, val lane: Double, val z0: Double, val h: Double, val flip: Boolean)

class SceneryLayout(val period: Double, val main: List<SceneryItem>, val alt: List<SceneryItem>)

object Scenery {
    const val PERIOD = 120.0

    fun build(seed: Long = 1): SceneryLayout {
        val rng = Rng(seed)
        val main = mutableListOf<SceneryItem>()
        val alt = mutableListOf<SceneryItem>()
        fun both(list: MutableList<SceneryItem>, key: String, z0: Double, h: Double, leftEdge: Double) {
            list.add(SceneryItem(key, leftEdge, z0, h, false))
            list.add(SceneryItem(key, 2 - leftEdge, z0, h, true))
        }
        fun left(list: MutableList<SceneryItem>, key: String, lane: Double, z0: Double, h: Double) = list.add(SceneryItem(key, lane, z0, h, false))
        fun right(list: MutableList<SceneryItem>, key: String, lane: Double, z0: Double, h: Double) = list.add(SceneryItem(key, lane, z0, h, true))

        var z = 0.0
        while (z < PERIOD) { both(main, "lamp", z, 1.15, -0.6); z += 15 }
        z = 7.5
        while (z < PERIOD) { both(main, "fence", z, 0.42, -0.7); z += 15 }
        val trees = listOf("tree", "treeWisp", "treeDroop")
        var ti = 0
        z = 5.0
        while (z < PERIOD) {
            run { val lane = -1.3 - rng() * 0.3; val zz = z + rng() * 6; left(main, trees[ti++ % 3], lane, zz, 1.7) }
            run { val lane = 3.3 + rng() * 0.3; val zz = z + 15 + rng() * 6; right(main, trees[ti++ % 3], lane, zz, 1.7) }
            z += 30
        }
        val small = listOf("bush", "flowers", "rocks", "rocksFlowers", "rocksMossyFlowers", "crystal")
        var si = 0
        z = 2.0
        while (z < PERIOD) {
            val key = small[si++ % small.size]
            if (rng() < 0.5) { val lane = -0.85 - rng() * 0.3; val zz = z + rng() * 2; left(main, key, lane, zz, 0.42) }
            else { val lane = 2.85 + rng() * 0.3; val zz = z + rng() * 2; right(main, key, lane, zz, 0.42) }
            z += 7
        }
        z = 0.0
        while (z < PERIOD) {
            left(alt, "waterfall", -0.9, z, 1.8)
            left(alt, "splash", -0.6, z + 1, 0.55)
            right(alt, "cliffWide", 2.9, z + 8, 1.7)
            right(alt, "cliffTall", 2.8, z + 20, 1.9)
            left(alt, "treeMoon", -1.5, z + 16, 1.6)
            right(alt, "treeMoon", 3.5, z + 26, 1.6)
            z += 30
        }
        z = 5.0
        while (z < PERIOD) { both(alt, "lamp", z, 1.15, -0.6); z += 15 }
        return SceneryLayout(PERIOD, main, alt)
    }

    /** Where an item is now, ahead of the cart (0 .. period). */
    fun zOf(item: SceneryItem, distance: Double, period: Double = PERIOD): Double {
        val v = (item.z0 - distance) % period
        return if (v < 0) v + period else v
    }
}

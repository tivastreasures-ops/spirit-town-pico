package com.spirittown.core

/**
 * Ride settings, copied from source-web/src/game/config.js (the Director's approved starting values).
 * Change values here; the rules read them from Cfg.
 */
object Cfg {
    const val LANES = 3

    // Tunnels (Nov 27): "seconds" are at cruise speed.
    var tunnelEnabled = true
    var tunnelCount: Int? = null
    var firstTunnelSec = 10.0
    var tunnelGapSec = doubleArrayOf(15.0, 25.0)
    var tunnelLane: Int? = null          // null = random, or 0 / 1 / 2
    var routeSec = 12.0
    var fadeSec = 0.6

    // Grabbing
    var grabNear = -1.0
    var grabFar = 7.0

    // Pickups (Nov 28, Dec 1)
    var weights = Weights(0.70, 0.25, 0.05)
    val lanternKinds = listOf("basic", "lit", "spirit", "purpleCrystal", "starGold", "starPink", "starPurple", "moonBlue", "butterflyTeal")
    val gemColors = listOf("blue", "gold", "pink", "purple", "star")
    var routeKey = true
    var routeKeyAt = 0.1
    val minLaneGap get() = maxOf(grabFar - grabNear, 10.0)
    var spawnEverySec = doubleArrayOf(2.2, 3.2)

    // Station unlock (Dec 3): saved totals across both rides.
    val unlock = mapOf("lantern" to 10, "gem" to 10, "key" to 5, "star" to 3)
    var cartRideSec = 90.0
    var firstCartRideSec = 45.0
    var firstCartMaxSec = 75.0
    val firstCartKeysAt = listOf(3.0, 9.0, 15.0, 21.0, 27.0, 33.0)
    val firstCartWeights = Weights(0.55, 0.40, 0.05)
    var firstQuickStarEvery = 5

    // Station picker (Dec 3 evening)
    val lanternColors = mapOf(
        "amber" to listOf("basic", "lit", "starGold"),
        "teal" to listOf("butterflyTeal", "spirit", "moonBlue"),
        "pink" to listOf("starPink"),
        "violet" to listOf("purpleCrystal", "starPurple"),
    )
    var chosenLanternShare = 0.7

    // Rhythm Ride
    var rhythmOffsetSec = 0.0
    var sparseGapSec = 2.0
    val tutorial = TutorialCfg()

    // Scale sheet (layout.sizes): heights in LANE units at the cart (lane = 1.5 m in the web build).
    val sizes = mapOf(
        "lampPost" to 2.0, "fence" to 0.6, "tree" to 3.2, "bush" to 0.5, "flowers" to 0.5, "rocks" to 0.5, "crystal" to 0.8,
        "waterfall" to 5.0, "cliff" to 4.5, "station" to 6.0, "lantern" to 0.45, "gem" to 0.35, "key" to 0.4, "cart" to 0.63,
    )
    /** World units from one tie to the next; the track tile holds 16 ties. */
    var tieZ = 0.7
    var archLanes = 1.3

    var seed = 1L
}

data class Weights(val lantern: Double, val gem: Double, val key: Double) {
    fun normalized(): Weights {
        val s = lantern + gem + key
        return if (s > 0) Weights(lantern / s, gem / s, key / s) else Weights(1.0, 0.0, 0.0)
    }
}

/** Rhythm Ride tutorial (Dec 4): a fixed slow pattern, in beats of the song. */
data class TutorialCfg(
    val counts: List<Int> = listOf(4, 2, 1),
    val randomCount: Int = 8,
    val stepBeats: Int = 2,
    val changeBeats: Int = 2,
    val restBeats: Int = 2,
    val roundRestBeats: Int = 4,
    val leadBeats: Int = 4,
    val cueBeats: Int = 1,
    val lightBeats: Int = 1,
    val seed: Long = 11,
)

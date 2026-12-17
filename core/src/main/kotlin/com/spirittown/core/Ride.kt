package com.spirittown.core

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.random.Random

/**
 * The input contract, the same as source-web/src/input/input-interface.js:
 *   speed -1 (slower) .. +1 (faster), 0 = cruise
 *   lane  0 left, 1 middle, 2 right
 *   grab  true while held (a grab counts once, on the frame it turns on)
 * Every device (PICO controllers, the window's buttons, hand pinches) is turned into this before the ride sees it.
 */
data class RideInput(val speed: Double = 0.0, val lane: Int = 1, val grab: Boolean = false)

class Pickup(val type: String, val color: String?, val kind: String?, val lane: Int, var z: Double, val routeKey: Boolean) {
    /** A stable number for the renderer, so each pickup keeps its own 3D object. */
    val id = nextId++
    companion object { private var nextId = 1L }
}

class Effect(
    val type: String,          // "text" or "spark"
    val lane: Int,
    val life: Double,
    val text: String = "",
    val soft: Boolean = false,
    val color: Long = 0xFFFFE9A0,
    val vx: Double = 0.0,
    val vy: Double = 0.0,
) {
    var age = 0.0
    val id = nextId++
    companion object { private var nextId = 1L }
}

class Counts {
    var lantern = 0
    var key = 0
    val gem = linkedMapOf("blue" to 0, "gold" to 0, "pink" to 0, "purple" to 0, "star" to 0)
    val gemTotal get() = gem.values.sum()
}

data class Arch(val lane: Int, var z: Double)
data class ArchPass(val lane: Int, val route: String, var age: Double)

/**
 * The cart ride, ported line by line from source-web/src/game/ride.js. No drawing, no sound, no devices.
 *
 * World units: z = distance ahead of the cart (0 = at the cart). No fail states: missing a pickup, grabbing at
 * nothing, or missing a tunnel never punishes. A tunnel arch arrives in one lane: in that lane the cart takes the
 * crystal cave, in any other lane the moonlit waterfall route. Both are equal and each offers one guaranteed key.
 */
class Ride {
    companion object {
        const val BASE_SPEED = 8.0      // world units per second at cruise
        const val SPEED_RANGE = 0.75    // speed input of +/-1 changes speed by +/-75%
        const val SPAWN_Z = 70.0        // where new pickups and arches appear
        const val GONE_Z = -4.0         // a pickup is removed once it passes behind the cart
        const val ARCH_PASS_SEC = 0.6
        val TEXT = mapOf("lantern" to "+1 Lantern!", "key" to "+1 Key!", "gem" to "+1 Gem!")
        val BURST = mapOf(
            "lantern" to 0xFFFFE9A0, "key" to 0xFFFFF2B0, "blue" to 0xFF9FD0FF, "gold" to 0xFFFFE08A,
            "pink" to 0xFFFFB3E1, "purple" to 0xFFD9B8FF, "star" to 0xFFE6F0FF,
        )
    }

    private lateinit var rng: Rng
    private lateinit var pickRng: Rng
    var distance = 0.0; private set
    var speedNorm = 0.0; private set
    var laneVis = 1.0; private set
    var lane = 1; private set
    var collected = 0; private set
    var counts = Counts(); private set
    var pickups = mutableListOf<Pickup>(); private set
    private var respawnIn = 1.0
    private var lastSpawnLane = -1
    private var prevGrab = false
    /** Collect automatically in the cart's lane (Balance Board players in the web build; off on PICO by default). */
    var autoGrab = false
    var effects = mutableListOf<Effect>(); private set
    /** One-frame events: collect, collect:lantern|key|gem, collect:gem:<color>, whiff, route:cave|alt|open, spawn:routeKey, spawn:boostKey, side:on|off */
    val events = mutableListOf<String>()

    var arch: Arch? = null; private set
    private var untilArch = 0.0
    var route = "open"; private set
    private var routeLeft = 0.0
    private var routeLen = 1.0
    private var routeKeyPending = false
    var archPass: ArchPass? = null; private set
    var caveBlend = 0.0; private set
    var altBlend = 0.0; private set
    var tunnelsDone = 0; private set
    var time = 0.0; private set
    private var boost: Boost? = null
    var choiceRoute: String? = null; private set
    var choiceLantern: String? = null; private set
    var sideAllowed = false
    var sideView = false; private set
    var sideBlend = 0.0; private set

    private class Boost(val keysAt: MutableList<Double>, val weights: Weights)

    init { reset() }

    fun reset() {
        rng = Rng(Cfg.seed)
        pickRng = Rng((Cfg.seed * 7919 + 13) and 0xffffffffL)
        distance = 0.0; speedNorm = 0.0; laneVis = 1.0; lane = 1
        collected = 0; counts = Counts(); pickups = mutableListOf()
        respawnIn = 1.0; lastSpawnLane = -1; prevGrab = false; autoGrab = false
        effects = mutableListOf(); events.clear()
        arch = null; untilArch = Cfg.firstTunnelSec * BASE_SPEED; route = "open"
        routeLeft = 0.0; routeLen = 1.0; routeKeyPending = false; archPass = null
        caveBlend = 0.0; altBlend = 0.0; tunnelsDone = 0; time = 0.0; boost = null
        choiceRoute = null; choiceLantern = null
        sideAllowed = false; sideView = false; sideBlend = 0.0
    }

    /** Station picker: route "cave" | "alt" | null, lantern colour "amber" | "teal" | "pink" | "violet" | null. Call after reset(). */
    fun setChoice(route: String?, lantern: String?) {
        choiceRoute = if (route == "cave" || route == "alt") route else null
        choiceLantern = lantern
    }

    /** First cart ride only: extra keys at set times and a different spawn mix. Call after reset(). */
    fun setBoost(keysAt: List<Double>?, weights: Weights?) {
        boost = if (keysAt == null) null else Boost(keysAt.sorted().toMutableList(), (weights ?: Cfg.weights).normalized())
    }

    val currentSpeed get() = BASE_SPEED * (1 + SPEED_RANGE * speedNorm)

    /** 0 at the start of a cave or waterfall route, 1 at its end. */
    val routeProgress get() = if (route == "open") 0.0 else clamp(1 - routeLeft / routeLen, 0.0, 1.0)

    fun inWindow(p: Pickup?) = p != null && p.z >= Cfg.grabNear && p.z <= Cfg.grabFar

    /** The pickup a grab would take right now (for the gold "ready" ring). */
    fun grabbable(): Pickup? = nearestInLane(Double.POSITIVE_INFINITY)

    /** `active` is false behind menus, so no tunnels appear there. */
    fun update(dt: Double, input: RideInput, active: Boolean = true) {
        events.clear()
        lane = input.lane
        speedNorm += (input.speed - speedNorm) * min(1.0, dt * 4)
        laneVis += (lane - laneVis) * min(1.0, dt * 10)

        val step = currentSpeed * dt
        distance += step

        archPass?.let { it.age += dt; if (it.age >= ARCH_PASS_SEC) archPass = null }
        if (active) time += dt
        updateTunnel(step, active)
        val wasSide = sideView
        sideView = wantSide()
        if (sideView != wasSide) events.add(if (sideView) "side:on" else "side:off")
        updateBlends(dt)
        updatePickups(dt, step)
        handleGrab(input)
        updateEffects(dt)
        prevGrab = input.grab
    }

    private fun wantSide(): Boolean {
        if (!sideAllowed || route != "alt") return false
        val p = routeProgress
        return p >= 0.15 && p < 0.85
    }

    private fun sideCollect() {
        var target: Pickup? = null
        for (p in pickups) if (p.z >= Cfg.grabNear && p.z <= 1.5 && (target == null || p.z < target.z)) target = p
        target?.let { collect(it) }
    }

    private fun tunnelsAllowed(active: Boolean): Boolean {
        if (!active || !Cfg.tunnelEnabled) return false
        val n = Cfg.tunnelCount
        return n == null || tunnelsDone < n
    }

    private fun pickArchLane(): Int {
        if (choiceRoute == "cave") return lane
        if (choiceRoute == "alt") return (lane + 1 + floor(rng() * 2).toInt()) % Cfg.LANES
        val fixed = Cfg.tunnelLane
        return if (fixed != null && fixed in 0..2) fixed else floor(rng() * Cfg.LANES).toInt()
    }

    private fun updateTunnel(step: Double, active: Boolean) {
        val a = arch
        if (a != null) {
            a.z -= step
            if (a.z <= 0) {
                route = choiceRoute ?: if (a.lane == lane) "cave" else "alt"
                routeLen = Cfg.routeSec * BASE_SPEED
                routeLeft = routeLen
                routeKeyPending = Cfg.routeKey
                archPass = ArchPass(a.lane, route, 0.0)
                arch = null
                events.add("route:$route")
            }
            return
        }
        if (route != "open") {
            routeLeft -= step
            if (routeLeft <= 0) {
                route = "open"
                routeKeyPending = false
                tunnelsDone += 1
                val g = Cfg.tunnelGapSec
                untilArch = (g[0] + rng() * (g[1] - g[0])) * BASE_SPEED
                events.add("route:open")
            }
            return
        }
        if (!tunnelsAllowed(active)) return
        untilArch -= step
        if (untilArch <= SPAWN_Z) arch = Arch(pickArchLane(), max(0.01, untilArch))
    }

    private fun updateBlends(dt: Double) {
        val rate = dt / max(0.5, Cfg.fadeSec)
        fun toward(v: Double, target: Double) = if (v < target) min(target, v + rate) else max(target, v - rate)
        caveBlend = toward(caveBlend, if (route == "cave") 1.0 else 0.0)
        altBlend = toward(altBlend, if (route == "alt") 1.0 else 0.0)
        sideBlend = toward(sideBlend, if (sideView) 1.0 else 0.0)
    }

    private fun updatePickups(dt: Double, step: Double) {
        for (p in pickups) p.z -= step
        pickups.removeAll { it.z < GONE_Z }

        if (routeKeyPending && route != "open" && routeProgress >= Cfg.routeKeyAt) {
            if (spawn("key", true)) { routeKeyPending = false; events.add("spawn:routeKey") }
        }
        val b = boost
        if (b != null && b.keysAt.isNotEmpty() && time >= b.keysAt[0]) {
            if (spawn("key", false)) { b.keysAt.removeAt(0); events.add("spawn:boostKey") }
        }
        respawnIn -= dt
        if (respawnIn <= 0) {
            if (spawn(pickType(), false)) {
                val s = Cfg.spawnEverySec
                respawnIn = s[0] + pickRng() * (s[1] - s[0])
            }
        }
    }

    private fun pickType(): String {
        val w = boost?.weights ?: Cfg.weights.normalized()
        val r = pickRng()
        return if (r < w.lantern) "lantern" else if (r < w.lantern + w.gem) "gem" else "key"
    }

    private fun freeLanes(): List<Int> {
        val gap = Cfg.minLaneGap
        return (0 until Cfg.LANES).filter { lane -> pickups.none { it.lane == lane && SPAWN_Z - it.z < gap } }
    }

    private fun pickLanternKind(): String {
        val kinds = Cfg.lanternKinds
        val own = choiceLantern?.let { Cfg.lanternColors[it] }
        if (own != null && own.isNotEmpty()) {
            val others = kinds.filter { it !in own }
            val list = if (others.isEmpty() || pickRng() < Cfg.chosenLanternShare) own else others
            return list[floor(pickRng() * list.size).toInt()]
        }
        return kinds[floor(pickRng() * kinds.size).toInt()]
    }

    private fun spawn(type: String, routeKey: Boolean): Boolean {
        var lanes = freeLanes()
        if (lanes.isEmpty()) return false
        val notLast = lanes.filter { it != lastSpawnLane }
        if (notLast.isNotEmpty()) lanes = notLast
        val ln = lanes[floor(pickRng() * lanes.size).toInt()]
        val colors = Cfg.gemColors
        val color = if (type == "gem") colors[floor(pickRng() * colors.size).toInt()] else null
        val kind = if (type == "lantern") pickLanternKind() else null
        lastSpawnLane = ln
        pickups.add(Pickup(type, color, kind, ln, SPAWN_Z, routeKey))
        return true
    }

    private fun handleGrab(input: RideInput) {
        if (sideView) { sideCollect(); return }
        val pressed = input.grab && !prevGrab
        if (!pressed) { if (autoGrab) nearestInLane(1.5)?.let { collect(it) }; return }
        val target = nearestInLane(Double.POSITIVE_INFINITY)
        if (target != null) collect(target)
        else {
            events.add("whiff")
            val nearOther = pickups.any { inWindow(it) }
            effects.add(Effect("text", lane, 0.8, text = if (nearOther) "Try the other lane" else "Nothing here yet", soft = true))
        }
    }

    private fun nearestInLane(maxZ: Double): Pickup? {
        var target: Pickup? = null
        for (p in pickups) if (p.lane == lane && inWindow(p) && p.z <= maxZ && (target == null || p.z < target.z)) target = p
        return target
    }

    private fun collect(target: Pickup) {
        collected += 1
        if (target.type == "gem") counts.gem[target.color!!] = (counts.gem[target.color] ?: 0) + 1
        else if (target.type == "lantern") counts.lantern += 1 else counts.key += 1
        pickups.remove(target)
        events.add("collect"); events.add("collect:${target.type}")
        if (target.type == "gem") events.add("collect:gem:${target.color}")
        burst(target.lane, BURST[target.color ?: target.type] ?: 0xFFFFE9A0)
        effects.add(Effect("text", target.lane, 1.2, text = TEXT[target.type] ?: ""))
    }

    private fun burst(lane: Int, color: Long) {
        repeat(18) {
            val a = Random.nextDouble() * PI * 2   // visual only, not the seeded rng
            val sp = 0.4 + Random.nextDouble() * 1.1
            effects.add(Effect("spark", lane, 0.7 + Random.nextDouble() * 0.5, color = color, vx = cos(a) * sp, vy = sin(a) * sp - 0.5))
        }
    }

    private fun updateEffects(dt: Double) {
        for (e in effects) e.age += dt
        effects.removeAll { it.age >= it.life }
    }

    /** Arch distance in seconds at the current speed (for the "Tunnel ahead" cue). */
    val archLane get() = arch?.lane
}

/** Unused helper kept for symmetry with the web build's abs import. */
internal fun near(a: Double, b: Double, eps: Double = 1e-9) = abs(a - b) < eps

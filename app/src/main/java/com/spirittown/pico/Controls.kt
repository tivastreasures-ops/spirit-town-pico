package com.spirittown.pico

import android.util.Log
import com.pico.spatial.tracking.controller.ControllerAction
import com.pico.spatial.tracking.controller.ControllerActionData
import com.pico.spatial.tracking.controller.ControllerTrackingProvider
import com.spirittown.core.RideInput
import kotlin.math.abs

/**
 * PICO controllers and the window's buttons, merged into the ride's one input contract {speed, lane, grab}
 * (source-web/src/input/input-interface.js), plus floorboard presses for the Rhythm Ride.
 *
 * Cart Ride:   thumbstick up / down = faster / slower, thumbstick left / right = change lane (one lane per push),
 *              trigger (or grip, A, X) = grab. Either hand works.
 * Rhythm Ride: Y = left toes, X = left heel, A = right heel, B = right toes (the web build's four floorboards),
 *              or point at a floorboard in the window and pull the trigger.
 * Hands without controllers: every action is also a button in the window (look or point, then pinch).
 */
object Controls {
    private var provider: ControllerTrackingProvider? = null
    @Volatile private var left: ControllerAction? = null
    @Volatile private var right: ControllerAction? = null
    var connected = false; private set

    // Ride state shared by every device, like InputManager: the lane belongs to the ride, devices ask to move it.
    var lane = 1; private set
    private val stickArmed = booleanArrayOf(true, true)
    private var windowSpeed = 0.0
    private var windowSpeedUntil = 0L
    private var windowGrabFrames = 0
    private val prevButtons = BooleanArray(4)
    private val pendingTaps = ArrayList<Int>()
    /** Floorboards held this frame (lit pads in the Rhythm Ride). */
    val held = BooleanArray(4)

    /** Safe to call again: retries if the controllers were not ready when the app started. */
    fun start() {
        if (provider != null) return
        runCatching {
            val p = ControllerTrackingProvider()
            p.addControllerActionListener(object : ControllerTrackingProvider.ControllerActionListener {
                override fun onControllerAction(data: ControllerActionData) { left = data.left; right = data.right; connected = true }
            })
            p.start()
            provider = p
        }.onFailure { Log.w("SpiritTown", "controllers unavailable; window buttons still work", it) }
    }

    fun resetLane(l: Int = 1) { lane = l; windowSpeed = 0.0; windowGrabFrames = 0 }

    // ---- the window's buttons (hand pinch, finger poke or controller ray) ----
    fun windowLane(step: Int) { lane = (lane + step).coerceIn(0, 2) }
    fun windowSpeed(dir: Int) { windowSpeed = dir.toDouble(); windowSpeedUntil = System.currentTimeMillis() + 1500 }
    fun windowGrab() { windowGrabFrames = 3 }
    fun windowTap(lane: Int) { synchronized(pendingTaps) { pendingTaps.add(lane) } }

    private fun stick(a: ControllerAction?): Pair<Float, Float> = runCatching {
        val v = a?.thumbstickValue
        (v?.x ?: 0f) to (v?.y ?: 0f)
    }.getOrDefault(0f to 0f)

    private fun grabbing(a: ControllerAction?) = runCatching {
        a != null && (a.triggerPressed || a.gripPressed || a.aButtonPressed || a.xButtonPressed || a.triggerValue > 0.6f)
    }.getOrDefault(false)

    /** One frame of the Cart Ride's input. */
    fun ride(): RideInput {
        val hands = listOf(left, right)
        var speed = 0.0
        hands.forEachIndexed { i, a ->
            val (x, y) = stick(a)
            if (abs(y) > 0.15f && abs(y) > abs(speed)) speed = y.toDouble()
            // One lane per push: past 0.6 steps, back inside 0.3 re-arms (a held push never skips two lanes).
            if (stickArmed[i] && abs(x) > 0.6f) { lane = (lane + if (x > 0) 1 else -1).coerceIn(0, 2); stickArmed[i] = false }
            else if (abs(x) < 0.3f) stickArmed[i] = true
        }
        if (System.currentTimeMillis() < windowSpeedUntil && abs(windowSpeed) > abs(speed)) speed = windowSpeed
        val grab = hands.any { grabbing(it) } || windowGrabFrames > 0
        if (windowGrabFrames > 0) windowGrabFrames--
        return RideInput(speed.coerceIn(-1.0, 1.0), lane, grab)
    }

    /** Floorboards pressed since the last frame (each press once). */
    fun rhythmTaps(): List<Int> {
        val l = left; val r = right
        val now = runCatching { booleanArrayOf(l?.yButtonPressed == true, l?.xButtonPressed == true, r?.aButtonPressed == true, r?.bButtonPressed == true) }
            .getOrDefault(BooleanArray(4))
        val taps = ArrayList<Int>()
        for (i in 0..3) { if (now[i] && !prevButtons[i]) taps.add(i); prevButtons[i] = now[i]; held[i] = now[i] }
        synchronized(pendingTaps) { taps.addAll(pendingTaps); pendingTaps.clear() }
        return taps
    }
}

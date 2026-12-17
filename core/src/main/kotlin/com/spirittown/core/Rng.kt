package com.spirittown.core

/**
 * Small seeded random number generator (mulberry32), the same sequence as source-web/src/game/rng.js.
 * Same seed, same rides, so a ride can be repeated exactly.
 */
class Rng(seed: Long) {
    private var a: Int = (seed and 0xffffffffL).toInt().let { if (it == 0) 1 else it }

    /** 0 (inclusive) to 1 (exclusive). */
    fun next(): Double {
        a += 0x6D2B79F5
        var t = a
        t = (t xor (t ushr 15)) * (t or 1)
        t = t xor (t + (t xor (t ushr 7)) * (t or 61))
        return ((t xor (t ushr 14)).toLong() and 0xffffffffL) / 4294967296.0
    }

    operator fun invoke() = next()
    fun int(n: Int) = kotlin.math.floor(next() * n).toInt()
    fun range(lo: Double, hi: Double) = lo + next() * (hi - lo)
}

/** FNV-1a string hash, as rhythm-game.js uses for each song's floorboard pattern. */
fun songHash(s: String): Long {
    var h = 2166136261L.toInt()
    for (c in s) { h = h xor c.code; h *= 16777619 }
    return h.toLong() and 0xffffffffL
}

internal fun clamp(v: Double, lo: Double, hi: Double) = if (v < lo) lo else if (v > hi) hi else v
internal fun clampI(v: Int, lo: Int, hi: Int) = if (v < lo) lo else if (v > hi) hi else v

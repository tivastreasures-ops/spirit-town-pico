package com.spirittown.core

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.double
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** One song's beat map (each song folder in assets/music has a beat map; they are collected in spirittown/beatmaps.json). */
class Beatmap(val key: String, val audio: String, val bpm: Double, val duration: Double, val notes: List<Pair<Double, Int>>, val downbeats: List<Double>)

object Beatmaps {
    /** All songs, by key: "main-theme", or "<song>/<style>" such as "maple_leaf_rag/piano". */
    val all: Map<String, Beatmap> by lazy {
        val text = Beatmaps::class.java.getResourceAsStream("/spirittown/beatmaps.json")!!.bufferedReader().use { it.readText() }
        parse(text)
    }

    fun parse(text: String): Map<String, Beatmap> {
        val root = Json.parseToJsonElement(text).jsonObject
        return root.mapValues { (key, v) ->
            val o = v.jsonObject
            Beatmap(
                key = key,
                audio = o["audio"]!!.jsonPrimitive.content,
                bpm = o["bpm"]?.jsonPrimitive?.double ?: 104.0,
                duration = o["duration"]!!.jsonPrimitive.double,
                notes = o["notes"]!!.jsonArray.map { n -> val a = n.jsonArray; a[0].jsonPrimitive.double to a[1].jsonPrimitive.int },
                downbeats = (o["downbeats"] as? JsonArray)?.map { it.jsonPrimitive.double } ?: emptyList(),
            )
        }
    }

    /** Songs and their styles for the song list, in the web build's order. */
    val SONGS = listOf("the_entertainer" to "The Entertainer", "maple_leaf_rag" to "Maple Leaf Rag", "frog_legs_rag" to "Frog Legs Rag")
    val STYLES = listOf("piano" to "Piano", "organ" to "Organ", "swing" to "Swing", "electro_swing" to "Electro swing", "rock" to "Rock", "pop" to "Pop", "country" to "Country", "kpop" to "K-pop")
    val LEVELS = listOf("Easy", "Medium", "Hard")
}

class Note(
    val t: Double,
    val lane: Int,
    val cue: String? = null,
    val round: Int = -1,
    val roundName: String? = null,
    val firstOfRound: Boolean = false,
) { var result: String? = null }

class Chart(val notes: List<Note>, val duration: Double, val level: Int, val source: String, val tutorial: Boolean = false, val spb: Double = 0.0, val repeats: Int = 1)

data class Reward(val type: String, val id: String, val bonus: Boolean = false)
data class RhythmEvent(val type: String, val lane: Int, val reward: Reward? = null, val bonus: Reward? = null)

/**
 * Rhythm Ride rules, ported from source-web/src/game/rhythm.js. A haunted-hallway walk with four coloured
 * floorboards (amber, teal, pink, violet). Press a floorboard as it reaches the glowing line: it gives a gem or a
 * lantern of its colour, and a run of catches gives a rare star gem. No fail state: a miss just passes by.
 */
object Rhythm {
    const val LANES = 4
    val COLOURS = listOf("amber", "teal", "pink", "violet")
    val REWARDS = listOf("gold" to "starGold", "blue" to "butterflyTeal", "pink" to "starPink", "purple" to "starPurple")
    const val BONUS_EVERY = 10
    /** Floorboards match the Balance Board's corners in the web build. */
    val CORNER_NAMES = listOf("left toes", "left heel", "right heel", "right toes")
    private val ROUND_NAMES = listOf("fours", "twos", "ones")

    /** level 0 easy, 1 medium, 2 hard; gentle = easy notes, every other one; every = keep every n-th note. */
    fun buildChart(map: Beatmap, level: Int = 0, gentle: Boolean = false, every: Int = 0, seed: Long = 7, sparseGapSec: Double = Cfg.sparseGapSec): Chart {
        val lv = if (gentle) 0 else max(0, min(2, level))
        var picked = map.notes.filter { it.second <= lv }.map { it.first }
        var source = "notes"
        if (lv == 0 && map.downbeats.size > picked.size && map.duration / max(1, picked.size) > sparseGapSec) {
            picked = map.downbeats
            source = "downbeats"
        }
        val ev = if (every > 0) every else if (gentle) 2 else 1
        if (ev > 1) picked = picked.filterIndexed { i, _ -> i % ev == 0 }
        val times = mutableListOf<Double>()
        for (t in picked) if (times.isEmpty() || t - times.last() >= 0.12) times.add(t)
        val r = Rng(if (seed == 0L) 7 else seed)
        val notes = mutableListOf<Note>()
        for (i in times.indices) {
            var lane = floor(r() * LANES).toInt()
            val p1 = notes.getOrNull(i - 1)
            val p2 = notes.getOrNull(i - 2)
            if (p1 != null && p2 != null && p1.lane == lane && p2.lane == lane) lane = (lane + 1 + floor(r() * 3).toInt()) % LANES
            if (p1 != null && times[i] - p1.t < 0.35 && abs(lane - p1.lane) > 1) lane = p1.lane + if (lane > p1.lane) 1 else -1
            notes.add(Note(times[i], lane))
        }
        return Chart(notes, map.duration, lv, source)
    }

    class Move(val lanes: List<Int>)
    class Round(val name: String, val moves: List<Move>)

    fun tutorialPlan(cfg: TutorialCfg = Cfg.tutorial): List<Round> {
        val rounds = cfg.counts.mapIndexed { r, c ->
            val moves = (0..3).map { lane -> Move(List(c) { lane }) }.toMutableList()
            fun pairs(a: Int, b: Int) = List(c * 2) { if (it % 2 == 0) a else b }
            moves.add(Move(pairs(0, 3)))
            moves.add(Move(pairs(1, 2)))
            Round("Round ${r + 1}: ${ROUND_NAMES.getOrNull(r) ?: c}", moves)
        }.toMutableList()
        val r = Rng(if (cfg.seed == 0L) 11 else cfg.seed)
        val mix = mutableListOf<Int>()
        for (i in 0 until cfg.randomCount) {
            var lane = floor(r() * LANES).toInt()
            if (i >= 2 && mix[i - 1] == lane && mix[i - 2] == lane) lane = (lane + 1) % LANES
            mix.add(lane)
        }
        rounds.add(Round("Round ${rounds.size + 1}: mix", listOf(Move(mix))))
        return rounds
    }

    /** The tutorial chart: the plan placed on the song's beats; the song repeats under it if needed. */
    fun buildTutorialChart(map: Beatmap, cfg: TutorialCfg = Cfg.tutorial): Chart {
        val one = map.notes.filter { it.second == 0 }.map { it.first }
        val spb = 60 / (if (map.bpm > 0) map.bpm else 104.0)
        val beats = mutableListOf<Double>()
        for (k in 0 until 6) for (b in one) beats.add(b + k * map.duration)
        val step = max(1, cfg.stepBeats)
        val change = max(step, cfg.changeBeats)
        val rest = max(2, cfg.restBeats)
        val roundRest = max(4, cfg.roundRestBeats)
        fun steady(i: Int, j: Int): Int {
            var q = i
            while (q < j && q + 1 < beats.size) { if (beats[q + 1] - beats[q] > spb * 1.5) return q + 1; q++ }
            return -1
        }
        val notes = mutableListOf<Note>()
        var bi = cfg.leadBeats
        val plan = tutorialPlan(cfg)
        plan.forEachIndexed { ri, round ->
            round.moves.forEachIndexed { mi, move ->
                var need = 0
                move.lanes.forEachIndexed { k, lane -> if (k > 0) need += if (lane != move.lanes[k - 1]) change else step }
                var g = steady(bi, bi + need)
                while (g >= 0) { bi = g; g = steady(bi, bi + need) }
                move.lanes.forEachIndexed { k, lane ->
                    if (k > 0) bi += if (lane != move.lanes[k - 1]) change else step
                    notes.add(Note(beats[bi], lane, CORNER_NAMES[lane], ri, round.name, mi == 0 && k == 0))
                }
                val lastMove = mi == round.moves.size - 1
                bi += step + if (lastMove && ri < plan.size - 1) roundRest else rest
            }
        }
        val last = notes.last().t
        return Chart(notes, last + 3, 0, "tutorial", tutorial = true, spb = spb, repeats = ceil((last + 3) / map.duration).toInt())
    }
}

/** One play of a chart. Times are song seconds (the music's own clock). */
class RhythmSession(val chart: Chart, val goodSec: Double = 0.18, val perfectSec: Double = 0.08, val starEvery: Int = 0, val forgiving: Boolean = false) {
    val notes get() = chart.notes
    var next = 0; private set
    var perfect = 0; private set
    var good = 0; private set
    var missed = 0; private set
    var streak = 0; private set
    var best = 0; private set
    val events = mutableListOf<RhythmEvent>()
    val rewards = mutableListOf<Reward>()
    var done = false; private set

    val total get() = notes.size
    val lit get() = perfect + good

    fun update(t: Double) {
        events.clear()
        while (next < notes.size) {
            val n = notes[next]
            if (n.result != null) { next++; continue }
            if (t - n.t > goodSec) {
                n.result = "miss"; missed++
                if (!forgiving) streak = 0
                events.add(RhythmEvent("miss", n.lane)); next++
            } else break
        }
        if (t >= chart.duration) done = true
    }

    /** A press on floorboard `lane` at song time t: "perfect", "good", or null (nothing near, no penalty). */
    fun press(lane: Int, t: Double): String? {
        var best: Note? = null
        var bestGap = Double.POSITIVE_INFINITY
        for (i in next until notes.size) {
            val n = notes[i]
            if (n.t - t > goodSec) break
            if (n.result != null || n.lane != lane) continue
            val gap = abs(n.t - t)
            if (gap <= goodSec && gap < bestGap) { best = n; bestGap = gap }
        }
        if (best == null) { events.add(RhythmEvent("tap", lane)); return null }
        val res = if (bestGap <= perfectSec) "perfect" else "good"
        best.result = res
        if (res == "perfect") perfect++ else good++
        streak++; this.best = max(this.best, streak)
        val r = Rhythm.REWARDS[lane]
        val reward = if (lit % 2 == 1) Reward("gem", r.first) else Reward("lantern", r.second)
        rewards.add(reward)
        val starNow = if (starEvery > 0) lit % starEvery == 0 else streak % Rhythm.BONUS_EVERY == 0
        val bonus = if (starNow) Reward("gem", "star", true) else null
        if (bonus != null) rewards.add(bonus)
        events.add(RhythmEvent(res, lane, reward, bonus))
        return res
    }
}

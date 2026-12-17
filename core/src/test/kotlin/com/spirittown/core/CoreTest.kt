package com.spirittown.core

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.double
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.math.abs
import kotlin.math.sin
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * The Kotlin rules must play exactly like the web game. golden.json was recorded by running the original
 * JavaScript (source-web/src/game) with tools/make-golden.js; these tests replay the same inputs here.
 */
class CoreTest {
    private val gold: JsonObject = Json.parseToJsonElement(
        CoreTest::class.java.getResourceAsStream("/golden.json")!!.bufferedReader().readText()
    ).jsonObject

    private fun close(a: Double, b: Double, eps: Double = 1e-9) = abs(a - b) <= eps * maxOf(1.0, abs(b))

    @Test fun rngMatchesWeb() {
        val r = Rng(1)
        gold["rng1"]!!.jsonArray.forEach { assertTrue(close(r(), it.jsonPrimitive.double)) }
        val r2 = Rng(12345)
        gold["rng12345"]!!.jsonArray.forEach { assertTrue(close(r2(), it.jsonPrimitive.double)) }
    }

    @Test fun songHashMatchesWeb() {
        assertEquals(gold["hashMain"]!!.jsonPrimitive.content.toLong(), songHash("main-theme"))
    }

    private fun play(ride: Ride): Pair<Ride, List<String>> {
        val ev = mutableListOf<String>()
        var lane = 1
        for (i in 0 until 5400) {
            if (i % 97 == 0) lane = (lane + 1) % 3
            ride.update(1.0 / 60, RideInput(sin(i / 200.0), lane, (i % 7) < 2), true)
            for (e in ride.events) if (e.startsWith("route") || e == "spawn:routeKey" || e == "spawn:boostKey") ev.add("$i:$e")
        }
        return ride to ev
    }

    private fun checkRide(name: String, ride: Ride) {
        val g = gold[name]!!.jsonObject
        val (r, ev) = play(ride)
        val c = g["counts"]!!.jsonObject
        assertEquals(c["lantern"]!!.jsonPrimitive.int, r.counts.lantern, "$name lanterns")
        assertEquals(c["key"]!!.jsonPrimitive.int, r.counts.key, "$name keys")
        val gems = c["gem"]!!.jsonObject
        for (col in Inventory.COLORS) assertEquals(gems[col]!!.jsonPrimitive.int, r.counts.gem[col], "$name $col gems")
        assertEquals(g["collected"]!!.jsonPrimitive.int, r.collected, "$name collected")
        assertEquals(g["tunnels"]!!.jsonPrimitive.int, r.tunnelsDone, "$name tunnels")
        assertTrue(close(r.distance, g["distance"]!!.jsonPrimitive.double, 1e-6), "$name distance")
        assertEquals(g["route"]!!.jsonPrimitive.content, r.route)
        assertEquals(g["pickups"]!!.jsonPrimitive.int, r.pickups.size, "$name pickups on track")
        assertEquals(g["events"]!!.jsonArray.map { it.jsonPrimitive.content }, ev, "$name route and key events")
    }

    @Test fun rideMatchesWeb() = checkRide("ride", Ride())

    @Test fun firstRideBoostMatchesWeb() = checkRide("rideBoost", Ride().apply { setBoost(Cfg.firstCartKeysAt, Cfg.firstCartWeights) })

    @Test fun stationChoiceMatchesWeb() = checkRide("rideChoice", Ride().apply { setChoice("alt", "pink") })

    @Test fun sceneryMatchesWeb() {
        val g = gold["scenery"]!!.jsonObject
        val s = Scenery.build(1)
        assertEquals(g["main"]!!.jsonPrimitive.int, s.main.size)
        assertEquals(g["alt"]!!.jsonPrimitive.int, s.alt.size)
        g["first"]!!.jsonArray.forEachIndexed { i, e ->
            val o = e.jsonObject; val it = s.main[i]
            assertEquals(o["key"]!!.jsonPrimitive.content, it.key)
            assertTrue(close(o["lane"]!!.jsonPrimitive.double, it.lane)); assertTrue(close(o["z0"]!!.jsonPrimitive.double, it.z0))
            assertEquals(o["flip"]!!.jsonPrimitive.boolean, it.flip)
        }
    }

    private fun checkNotes(g: JsonObject, chart: Chart, list: String = "first") {
        g[list]!!.jsonArray.forEachIndexed { i, e ->
            val a = e.jsonArray
            val n = if (list == "last") chart.notes[chart.notes.size - g[list]!!.jsonArray.size + i] else chart.notes[i]
            assertTrue(close(a[0].jsonPrimitive.double, n.t), "note $i time")
            assertEquals(a[1].jsonPrimitive.int, n.lane, "note $i floorboard")
        }
    }

    @Test fun quickPlayChartMatchesWeb() {
        val g = gold["quick"]!!.jsonObject
        val c = Rhythm.buildChart(Beatmaps.all["main-theme"]!!, level = 0, every = 4, seed = songHash("main-theme"))
        assertEquals(g["n"]!!.jsonPrimitive.int, c.notes.size)
        assertEquals(g["source"]!!.jsonPrimitive.content, c.source)
        checkNotes(g, c)
    }

    @Test fun tutorialChartMatchesWeb() {
        val g = gold["tut"]!!.jsonObject
        val c = Rhythm.buildTutorialChart(Beatmaps.all["main-theme"]!!)
        assertEquals(g["n"]!!.jsonPrimitive.int, c.notes.size)
        assertEquals(g["repeats"]!!.jsonPrimitive.int, c.repeats)
        assertTrue(close(g["duration"]!!.jsonPrimitive.double, c.duration))
        checkNotes(g, c); checkNotes(g, c, "last")
    }

    @Test fun songChartsMatchWeb() {
        val g = gold["rock"]!!.jsonObject
        val key = g["key"]!!.jsonPrimitive.content
        val c = Rhythm.buildChart(Beatmaps.all[key]!!, level = 0, seed = songHash(key))
        assertEquals(g["n"]!!.jsonPrimitive.int, c.notes.size); assertEquals(g["source"]!!.jsonPrimitive.content, c.source)
        checkNotes(g, c)
        val h = gold["hard"]!!.jsonObject
        val c2 = Rhythm.buildChart(Beatmaps.all["the_entertainer/piano"]!!, level = 2, seed = songHash("the_entertainer/piano"))
        assertEquals(h["n"]!!.jsonPrimitive.int, c2.notes.size); checkNotes(h, c2)
    }

    @Test fun rhythmSessionMatchesWeb() {
        val g = gold["session"]!!.jsonObject
        val chart = Rhythm.buildChart(Beatmaps.all["main-theme"]!!, level = 0, every = 4, seed = songHash("main-theme"))
        val s = RhythmSession(chart, goodSec = 0.18, starEvery = 5)
        val res = chart.notes.take(12).map { n -> s.update(n.t - 0.01); s.press(n.lane, n.t + 0.05) }
        assertEquals(g["res"]!!.jsonArray.map { it.jsonPrimitive.content }, res)
        assertEquals(g["lit"]!!.jsonPrimitive.int, s.lit)
        assertEquals(g["rewards"]!!.jsonArray.map { val o = it.jsonObject; o["type"]!!.jsonPrimitive.content + ":" + o["id"]!!.jsonPrimitive.content },
            s.rewards.map { it.type + ":" + it.id })
    }

    @Test fun missesNeverPunish() {
        val chart = Rhythm.buildChart(Beatmaps.all["main-theme"]!!, level = 0, every = 4, seed = 3)
        val s = RhythmSession(chart)
        s.update(chart.duration + 1)
        assertEquals(chart.notes.size, s.missed)
        assertTrue(s.done)
        assertNull(s.press(0, 0.0))
        assertTrue(s.rewards.isEmpty())
    }

    @Test fun grabAtNothingIsAGentleHint() {
        val r = Ride()
        r.update(0.016, RideInput(0.0, 1, true))
        assertTrue("whiff" in r.events)
        assertEquals(0, r.collected)
    }

    @Test fun everyRouteOffersAKey() {
        for (route in listOf("cave", "alt")) {
            val r = Ride().apply { setChoice(route, null) }
            var keys = 0
            repeat(60 * 40) { r.update(1.0 / 60, RideInput(0.0, 1, false)); if ("spawn:routeKey" in r.events) keys++ }
            assertTrue(keys >= 1, "a key on the $route route")
        }
    }

    @Test fun stationUnlockNeedsBothFirstRides() {
        val s = SaveData()
        repeat(10) { s.add("lantern"); s.add("gem", "blue") }
        repeat(5) { s.add("key") }
        repeat(3) { s.add("gem", "star") }
        assertTrue(Unlock.reached(s))
        assertFalse(Unlock.ready(s))
        s.cartDone = true; s.quickDone = true
        assertTrue(Unlock.ready(s))
        s.clearProgress()
        assertFalse(Unlock.reached(s))
    }

    @Test fun saveRoundTripAndBadSaves() {
        val s = SaveData(); s.add("gem", "pink"); s.add("key"); s.storySeen.add("opening"); s.cartDone = true
        val back = Inventory.decode(Inventory.encode(s))
        assertEquals(1, back.gem["pink"]); assertEquals(1, back.key); assertTrue(back.cartDone); assertTrue("opening" in back.storySeen)
        assertEquals(0, Inventory.decode("not json").lantern)
        assertEquals(0, Inventory.decode("""{"v":2,"lantern":9}""").lantern)
    }

    @Test fun everySongLoads() {
        assertTrue(Beatmaps.all.containsKey("main-theme"))
        for ((song, _) in Beatmaps.SONGS) assertTrue(Beatmaps.all.containsKey("$song/piano"), song)
        for (m in Beatmaps.all.values) assertTrue(m.notes.isNotEmpty() && m.audio.startsWith("music/"), m.key)
    }
}

package com.spirittown.pico

import android.media.MediaPlayer
import com.spirittown.core.Beatmaps
import com.spirittown.core.Cfg
import com.spirittown.core.Chart
import com.spirittown.core.Reward
import com.spirittown.core.Rhythm
import com.spirittown.core.RhythmSession
import com.spirittown.core.songHash
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToLong

/**
 * A story chapter (source-web/src/ui/story.js), played as her storybook pages with the Princess narration.
 * The web build's clips fall back to exactly these pages and voices; video is not played here.
 */
class StoryRun(ids: List<String>, val then: () -> Unit) {
    class Page(val img: String, val voice: String)
    companion object {
        val ORDER = listOf("opening", "gathering", "hallway", "home")
        val CHAPTERS = mapOf(
            "opening" to listOf(Page("storybook/page-1.jpg", "voice/princess-1-bedroom.mp3"), Page("storybook/page-2.jpg", "voice/princess-2-street.mp3")),
            "gathering" to listOf(Page("storybook/page-3.jpg", "voice/princess-3-gathering.mp3")),
            "hallway" to listOf(Page("storybook/page-4-hallway.jpg", "voice/princess-4-hallway.mp3")),
            "home" to listOf(Page("storybook/page-5-home.jpg", "voice/princess-5-home.mp3")),
        )
    }
    val pages = ids.flatMap { CHAPTERS[it] ?: emptyList() }
    var index = 0; private set
    private var pageStart = 0L
    private var voiceDoneAt = 0L
    val page get() = pages.getOrNull(index)

    fun begin() { if (pages.isEmpty()) Game.storyFinished(this) else showPage() }

    private fun showPage() {
        pageStart = System.currentTimeMillis(); voiceDoneAt = 0L
        val p = page ?: return
        Sound.voice(p.voice) { voiceDoneAt = System.currentTimeMillis() }
    }

    fun tick() {
        val now = System.currentTimeMillis()
        val done = (voiceDoneAt > 0 && now - voiceDoneAt > 700) || (now - pageStart > 1500 && voiceDoneAt == 0L && !Sound.voicePlaying && now - pageStart > 9000)
        if (done) next()
    }

    fun next() {
        if (index + 1 < pages.size) { index++; showPage() } else Game.storyFinished(this)
    }

    fun skip() = Game.storyFinished(this)
    val canSkip get() = System.currentTimeMillis() - pageStart > 1000 || index > 0
}

/**
 * The station lights up (source-web/src/ui/station.js): lights off, building lit, all lit (a chime on each),
 * the First Visitor arrives, the ending sting, then the "still being built" card. Any press skips ahead.
 */
class StationRun(val done: () -> Unit) {
    private var start = System.currentTimeMillis()
    private var fired = 0
    private var cardAt = 0L
    private val steps = listOf(0L to "station", 2000L to "station", 4000L to "station", 5500L to "", 6200L to "ending", 8000L to "")
    /** 0 off, 1 building, 2 all, 3 visitor, 5 card. */
    var step = 0; private set
    val elapsed get() = System.currentTimeMillis() - start

    fun tick() {
        val t = elapsed
        while (fired < steps.size && t >= steps[fired].first) {
            val s = steps[fired].second
            if (s.isNotEmpty()) Sound.play(s)
            step = fired; fired++
        }
        if (step >= 5 && cardAt == 0L) cardAt = System.currentTimeMillis()
        if (t > 13000 || (cardAt > 0 && System.currentTimeMillis() - cardAt > 5000)) Game.stationFinished(this)
    }

    fun tap() {
        if (step < 5) { fired = steps.size; step = 5; cardAt = System.currentTimeMillis() }
        else Game.stationFinished(this)
    }
}

/** One floating effect in the Rhythm Ride picture. */
class RhythmFx(val lane: Int, val text: String, val reward: Reward?, val bonus: Boolean, val tap: Boolean) { var age = 0.0 }

/**
 * Runs one Rhythm Ride song (source-web/src/game/rhythm-game.js): plays the music, keeps the song clock (following
 * the music, nudged back when it drifts more than 40 ms), feeds floorboard presses to the session and collects rewards.
 */
class RhythmRun private constructor(val song: Song, val chart: Chart, val session: RhythmSession, private val player: MediaPlayer?, val bpm: Double, private val loopLen: Double) {
    companion object {
        const val LEAD_IN = 2.0

        fun start(song: Song): RhythmRun? {
            val map = Beatmaps.all[song.key] ?: return null
            val chart = if (song.tutorial) Rhythm.buildTutorialChart(map)
            else Rhythm.buildChart(map, level = song.level, gentle = song.gentle, every = song.every, seed = songHash(song.key))
            val session = RhythmSession(chart, goodSec = 0.18, starEvery = song.starEvery, forgiving = chart.tutorial)
            val loop = if (chart.duration > map.duration) map.duration else 0.0
            return RhythmRun(song, chart, session, Sound.song(map.audio, loop > 0), map.bpm, loop)
        }
    }

    private var anchor = System.nanoTime() + (LEAD_IN * 1e9).toLong()
    private var started = false
    private var stung = false
    private var stopped = false
    private var lastFrame = System.nanoTime()
    val fx = ArrayList<RhythmFx>()
    var time = -LEAD_IN; private set

    /** Song time when the window close-up starts (just after the last floorboard). */
    val windowTime: Double get() {
        val end = chart.duration
        val last = chart.notes.lastOrNull()?.t ?: end
        return max(1.0, min(last + 0.4, end - 2.5))
    }

    private fun songTime(): Double {
        val now = System.nanoTime()
        var t = (now - anchor) / 1e9
        if (!started && t >= 0) { started = true; runCatching { player?.start() } }
        val p = player
        if (started && p != null) {
            val playing = runCatching { p.isPlaying }.getOrDefault(false)
            if (playing) {
                var at = p.currentPosition / 1000.0
                if (at > 0) {
                    if (loopLen > 0) at += ((t - at) / loopLen).roundToLong() * loopLen
                    if (abs(at - t) > 0.04) { anchor = now - (at * 1e9).toLong(); t = at }
                }
            }
        }
        return t - Cfg.rhythmOffsetSec
    }

    fun frame() {
        if (stopped) return
        val now = System.nanoTime()
        val dt = min(0.05, (now - lastFrame) / 1e9); lastFrame = now
        val t = songTime(); time = t
        for (lane in Controls.rhythmTaps()) {
            fx.add(RhythmFx(lane, "", null, false, true))
            if (session.press(lane, t) == null) continue
            val e = session.events.last()
            Sound.play("rhythmHit")
            e.reward?.let { Game.rhythmReward(it.type, it.id); fx.add(RhythmFx(lane, if (e.type == "perfect") "Lovely!" else "Nice!", it, false, false)) }
            e.bonus?.let { Sound.play("star"); Game.rhythmReward(it.type, it.id); fx.add(RhythmFx(lane, "Rare star gem!", it, true, false)) }
        }
        session.update(t)
        if (!chart.tutorial && session.events.any { it.type == "miss" }) Sound.play("rhythmMiss")
        if (!stung && t >= windowTime) { stung = true; Sound.play("ending") }
        for (f in fx) f.age += dt
        fx.removeAll { it.age > if (it.bonus) 1.6 else 0.9 }
        val pl = player
        val ended = loopLen == 0.0 && started && pl != null && runCatching { !pl.isPlaying && pl.currentPosition >= pl.duration - 200 }.getOrDefault(false)
        if (session.done || ended) {
            val gems = session.rewards.count { it.type == "gem" && !it.bonus }
            val r = RhythmResult(song, session.lit, session.total, session.perfect, session.best, gems, session.rewards.count { it.type == "lantern" }, session.rewards.count { it.bonus })
            stop()
            Game.rhythmDone(r)
        }
    }

    fun stop() {
        if (stopped) return
        stopped = true
        player?.let { runCatching { it.stop() }; it.release() }
    }
}

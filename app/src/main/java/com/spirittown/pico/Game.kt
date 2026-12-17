package com.spirittown.pico

import android.content.Context
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.pico.spatial.ui.platform.containers.OpenStageResult
import com.pico.spatial.ui.platform.containers.StageStyle
import com.pico.spatial.ui.platform.containers.closeStage
import com.pico.spatial.ui.platform.containers.openStage
import com.spirittown.core.Cfg
import com.spirittown.core.Inventory
import com.spirittown.core.Ride
import com.spirittown.core.SaveData
import com.spirittown.core.Scenery
import com.spirittown.core.Unlock
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.max
import kotlin.math.min

enum class Screen { TITLE, STORY, MENU, RIDE, RHYTHM, RHYTHM_PLAY, RHYTHM_DONE, STATION, PICKER, SETTINGS, HOWTO }
enum class StageState { CLOSED, OPENING, OPEN, FAILED }

class Cheer(val text: String, val excited: Boolean, val until: Long)

/** A Rhythm Ride song: key into the beat maps, and how it is played. */
data class Song(val key: String, val title: String, val level: Int = 0, val gentle: Boolean = false, val tutorial: Boolean = false, val every: Int = 0, val quick: Boolean = false, val starEvery: Int = 0)

data class RhythmResult(val song: Song, val lit: Int, val total: Int, val perfect: Int, val best: Int, val gems: Int, val lanterns: Int, val stars: Int)

/**
 * The game's flow, the same as source-web/src/main.js: title, story, the automatic first-time path
 * (story, first cart ride, story, Quick Play, the station lights up), the menu, both rides, the station picker
 * and settings. One loop runs the rides; the window and the 3D Stage only draw what it decides.
 */
object Game {
    lateinit var app: Context; private set
    /** The window's context, used to open the 3D Stage. */
    var windowContext: Context? = null
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    var screen by mutableStateOf(Screen.TITLE); private set
    var save = SaveData(); private set
    var saveVersion by mutableIntStateOf(0); private set
    /** Bumped every frame while something moves, so the window's pictures redraw. */
    var frame by mutableIntStateOf(0); private set

    val ride = Ride()
    val scenery = Scenery.build(Cfg.seed)
    var stage by mutableStateOf(StageState.CLOSED); private set
    var cheer by mutableStateOf<Cheer?>(null); private set
    private var cheerCount = 0
    private var cheerTurn = 0

    private var rideTime = 0.0
    private var rideLen = 0.0
    private var rideOver = false
    var firstRide = false; private set
    private var autoFlow = false
    private var tutorialVoice = false
    var tunnelLane by mutableStateOf<Int?>(null); private set

    var story by mutableStateOf<StoryRun?>(null); private set
    var rhythm by mutableStateOf<RhythmRun?>(null); private set
    var rhythmResult by mutableStateOf<RhythmResult?>(null); private set
    var stationNext = false; private set
    private var stationAt = 0L
    var station by mutableStateOf<StationRun?>(null); private set
    var pickRoute by mutableStateOf("cave")
    var pickLantern by mutableStateOf("none")
    var menuFlash by mutableStateOf(0L); private set
    var howtoIntro = false; private set
    var howtoStart = 0L; private set
    var confirmClear by mutableStateOf(false)

    private val prefs by lazy { app.getSharedPreferences("spirittown", Context.MODE_PRIVATE) }
    private var lastSave = 0L

    fun init(context: Context) {
        app = context.applicationContext
        save = Inventory.decode(prefs.getString("save", null))
        Sound.init(app)
        Controls.start()
        scope.launch { loop() }
        Sound.music(Sound.THEME)
    }

    fun persist(force: Boolean = true) {
        val now = System.currentTimeMillis()
        if (!force && now - lastSave < 2000) return
        lastSave = now
        runCatching { prefs.edit().putString("save", Inventory.encode(save)).apply() }.onFailure { Log.w("SpiritTown", "save failed", it) }
        saveVersion++
    }

    private fun go(next: Screen) {
        val prev = screen
        screen = next
        when (next) {
            Screen.TITLE, Screen.MENU, Screen.SETTINGS, Screen.RHYTHM, Screen.PICKER -> Sound.music(Sound.THEME)
            Screen.RIDE -> Sound.music(if (save.rideMusic) Sound.THEME else null)
            else -> Sound.music(null)
        }
        if (next != Screen.RIDE) Sound.roll(false)
        if (next != Screen.RHYTHM_PLAY) { rhythm?.stop(); if (next != Screen.RHYTHM_DONE) rhythm = null }
        if (next != Screen.STORY && story != null) { story = null; Sound.stopVoice() }
        if (prev == Screen.HOWTO && next != Screen.HOWTO) Sound.stopVoice()
    }

    // ---------------- the loop ----------------
    private suspend fun loop() {
        var last = System.nanoTime()
        while (true) {
            val now = System.nanoTime()
            val dt = min(0.05, (now - last) / 1e9)
            last = now
            runCatching { step(dt) }.onFailure { Log.e("SpiritTown", "frame", it) }
            delay(8)
        }
    }

    private fun step(dt: Double) {
        when (screen) {
            Screen.RIDE -> rideFrame(dt)
            Screen.RHYTHM_PLAY -> rhythm?.frame()
            Screen.STORY -> story?.tick()
            Screen.STATION -> station?.tick()
            Screen.HOWTO -> if (howtoIntro && System.currentTimeMillis() - howtoStart > 1500 && !Sound.voicePlaying) { howtoIntro = false; go(Screen.MENU) }
            Screen.RHYTHM_DONE -> if (stationNext && System.currentTimeMillis() - stationAt > 6000) goStationNow()
            else -> {}
        }
        if (screen == Screen.RIDE || screen == Screen.RHYTHM_PLAY || screen == Screen.STATION || screen == Screen.STORY || screen == Screen.HOWTO) frame++
        else if (frame % 2 == 0) frame++
    }

    // ---------------- start, story ----------------
    fun pressStart() {
        if (!save.unlocked && !save.cartDone && !save.quickDone) {
            autoFlow = true
            save.introSeen = true; persist()
            storyOnce("opening") { startRide() }
            return
        }
        storyOnce("opening") {
            if (save.introSeen) go(Screen.MENU)
            else { save.introSeen = true; persist(); openHowTo(intro = true) }
        }
    }

    fun storyOnce(id: String, then: () -> Unit) {
        if (id in save.storySeen) { then(); return }
        save.storySeen.add(id); persist()
        playStory(listOf(id), then)
    }

    fun playStory(ids: List<String>, then: () -> Unit) {
        val run = StoryRun(ids, then)
        go(Screen.STORY)
        story = run
        run.begin()
    }

    /** Menu > Story: every chapter seen so far (the opening always), in order. */
    fun replayStory() = playStory(StoryRun.ORDER.filterIndexed { i, id -> i == 0 || id in save.storySeen }) { go(Screen.MENU) }

    fun storyFinished(run: StoryRun) {
        if (story !== run) return
        story = null
        Sound.stopVoice()
        run.then()
    }

    fun openHowTo(intro: Boolean = false) {
        howtoIntro = intro
        howtoStart = System.currentTimeMillis()
        go(Screen.HOWTO)
        Sound.voice("voice/ghost_girl_tutorial_20s.mp3")
    }

    fun leaveHowTo() { Sound.stopVoice(); howtoIntro = false; go(Screen.MENU) }

    // ---------------- cart ride ----------------
    fun startRide(route: String? = null, lantern: String? = null) {
        Controls.start()
        ride.reset()
        if (route != null) ride.setChoice(route, lantern)
        Controls.resetLane(1)
        rideTime = 0.0; rideOver = false
        firstRide = !save.cartDone
        rideLen = if (firstRide) Cfg.firstCartRideSec else Cfg.cartRideSec
        if (firstRide) ride.setBoost(Cfg.firstCartKeysAt, Cfg.firstCartWeights)
        cheerCount = 0
        cheer = Cheer("Grab the lanterns as they glide by!", false, System.currentTimeMillis() + 4000)
        go(Screen.RIDE)
        openRideStage()
        tutorialVoice = false
        if (firstRide) {
            tutorialVoice = true
            Sound.voice("voice/ghost_girl_tutorial_full.mp3") { tutorialVoice = false }
        }
    }

    private fun openRideStage() {
        if (stage == StageState.OPEN || stage == StageState.OPENING) return
        stage = StageState.OPENING
        val ctx = windowContext ?: app
        CoroutineScope(Dispatchers.Default).launch {
            var ok = runCatching { ctx.openStage(RIDE_STAGE_ID, StageStyle.Full) is OpenStageResult.Allowed }.getOrDefault(false)
            if (!ok) ok = runCatching { ctx.openStage(RIDE_STAGE_ID, StageStyle.Mixed) is OpenStageResult.Allowed }.getOrDefault(false)
            withContext(Dispatchers.Main) { if (stage == StageState.OPENING) stage = if (ok) StageState.OPEN else StageState.FAILED }
        }
    }

    private fun closeRideStage() {
        if (stage == StageState.CLOSED || stage == StageState.FAILED) { stage = StageState.CLOSED; return }
        CoroutineScope(Dispatchers.Default).launch { runCatching { closeStage() } }
        stage = StageState.CLOSED
    }

    /** Called by the Stage itself when it appears or is closed (also by the system). */
    fun stageShown(on: Boolean) {
        if (on) { if (screen == Screen.RIDE) stage = StageState.OPEN }
        else if (stage == StageState.OPEN) stage = StageState.CLOSED
    }

    /** "Open the 3D ride again" in the window, if the player closed it. */
    fun reopenStage() { if (screen == Screen.RIDE) { stage = StageState.CLOSED; openRideStage() } }

    private fun rideFrame(dt: Double) {
        val input = Controls.ride()
        val routeBefore = ride.route
        ride.update(dt, input, true)
        Sound.roll(true, (ride.currentSpeed / Ride.BASE_SPEED).toFloat())
        var collected = false
        for (ev in ride.events) {
            when {
                ev == "whiff" -> Sound.play("whiff")
                ev == "route:cave" || (ev == "route:open" && routeBefore == "cave") -> Sound.play("whoosh")
                ev == "collect:lantern" -> { Sound.play("lantern"); save.add("lantern"); collected = true; lanternCheer() }
                ev == "collect:key" -> { Sound.play("key"); save.add("key"); collected = true }
                ev == "collect:gem" -> Sound.play("gem")
                ev.startsWith("collect:gem:") -> { save.add("gem", ev.removePrefix("collect:gem:")); collected = true }
            }
        }
        if (collected) persist(force = false)
        rideTime += dt
        val voiceBusy = tutorialVoice && rideTime < Cfg.firstCartMaxSec
        if (!rideOver && rideLen > 0 && rideTime >= rideLen && !voiceBusy) endCartRide()
        tunnelLane = ride.arch?.lane
    }

    private fun lanternCheer() {
        cheerCount++
        val now = System.currentTimeMillis()
        if (cheerCount == 1) cheer = Cheer("First light! Keep rolling.", true, now + 3000)
        else if (cheerCount % 5 == 0) cheer = Cheer(CHEERS[cheerTurn++ % CHEERS.size], true, now + 3000)
    }
    private val CHEERS = listOf("Lovely catch!", "The spirits are pleased!", "Glowing! Keep going!", "What a view tonight!", "Smooth riding!")

    /** The counts board in the 3D ride, and the window's HUD. */
    fun hudLine(): String {
        val c = ride.counts
        val left = max(0, (rideLen - rideTime).toInt())
        val tunnel = ride.arch?.let { "   Tunnel ahead " + listOf("\u25C0", "\u25B2", "\u25B6")[it.lane] } ?: ""
        return "Lanterns ${c.lantern}   Keys ${c.key}   Gems ${c.gemTotal}\nRide ${left / 60}:${"%02d".format(left % 60)}$tunnel"
    }

    val rideSecondsLeft get() = max(0.0, rideLen - rideTime)

    private fun endCartRide() {
        rideOver = true
        Sound.play("station")
        Sound.roll(false)
        Sound.stopVoice(); tutorialVoice = false
        save.cartDone = true; persist()
        closeRideStage()
        if (autoFlow) { storyOnce("gathering") { storyOnce("hallway") { playSong(quickSong()) } }; return }
        storyOnce("gathering") { afterRide { go(Screen.MENU) } }
    }

    /** Menu button during the ride: back to the menu, keeping what was collected. */
    fun leaveRide() {
        if (screen != Screen.RIDE) return
        rideOver = true
        Sound.roll(false); Sound.stopVoice(); tutorialVoice = false
        persist()
        closeRideStage()
        autoFlow = false
        go(Screen.MENU)
    }

    private fun afterRide(otherwise: () -> Unit) {
        if (!save.unlocked && Unlock.ready(save)) { playStation(); return }
        otherwise()
    }

    // ---------------- station ----------------
    fun playStation() {
        save.unlocked = true; persist()
        stationNext = false
        go(Screen.STATION)
        station = StationRun { storyOnce("home") { go(Screen.MENU) } }
    }

    fun stationFinished(run: StationRun) {
        if (station !== run) return
        station = null
        run.done()
    }

    fun openStation() {
        if (save.unlocked) go(Screen.PICKER) else menuFlash = System.currentTimeMillis()
    }

    fun pickerGo() = startRide(pickRoute, if (pickLantern == "none") null else pickLantern)

    // ---------------- Rhythm Ride ----------------
    fun openRhythm() = go(Screen.RHYTHM)

    fun quickSong() = Song("main-theme", "Quick Play: Spirit Town Rag", level = 0, every = 4, quick = true, starEvery = if (save.quickDone) 0 else Cfg.firstQuickStarEvery)
    fun tutorialSong() = Song("main-theme", "Tutorial: Spirit Town Rag", gentle = true, tutorial = true)
    fun quickPlay() = storyOnce("hallway") { playSong(quickSong()) }

    fun playSong(song: Song) {
        Controls.start()
        val run = RhythmRun.start(song)
        if (run == null) { go(Screen.RHYTHM); return }
        rhythm = run
        go(Screen.RHYTHM_PLAY)
    }

    fun rhythmReward(type: String, id: String) {
        if (type == "gem") save.add("gem", id) else save.add("lantern")
        persist(force = false)
    }

    fun rhythmDone(r: RhythmResult) {
        if (r.song.quick) save.quickDone = true
        persist()
        val ready = !save.unlocked && Unlock.ready(save)
        rhythmResult = r
        stationNext = ready
        stationAt = System.currentTimeMillis()
        autoFlow = false
        go(Screen.RHYTHM_DONE)
    }

    /** While the station waits after a song, any results button goes to it (the unlock is never skipped). */
    fun goStationNow(): Boolean {
        if (!stationNext) return false
        stationNext = false
        playStation()
        return true
    }

    fun rhythmAgain() { if (goStationNow()) return; rhythmResult?.song?.let { playSong(it) } }
    fun rhythmBack() { if (goStationNow()) return; go(Screen.RHYTHM) }
    fun leaveRhythm() { rhythm?.stop(); rhythm = null; go(Screen.RHYTHM) }

    // ---------------- menu and settings ----------------
    fun menu() = go(Screen.MENU)
    fun settings() = go(Screen.SETTINGS)
    fun toggle(which: String) {
        when (which) {
            "music" -> save.music = !save.music
            "sounds" -> save.sounds = !save.sounds
            "rideMusic" -> save.rideMusic = !save.rideMusic
            "grabHint" -> save.grabHint = !save.grabHint
        }
        persist()
        if (which == "music") Sound.music(if (save.music) Sound.THEME else null)
    }

    /** Settings > Clear saved items (asked first): the collection, the station and the story chapters. */
    fun clearSaved() { save.clearProgress(); persist(); confirmClear = false }
}

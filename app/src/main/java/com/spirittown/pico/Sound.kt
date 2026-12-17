package com.spirittown.pico

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.SoundPool
import android.util.Log

/**
 * Her music, voices and sound effects (assets/music, assets/voice, assets/sfx), the same files and volumes as
 * source-web/src/game/audio.js. A file that fails to load or play is skipped quietly; the game never stops for it.
 */
object Sound {
    private lateinit var app: Context
    private var pool: SoundPool? = null
    private val ids = HashMap<String, Int>()
    private var rollStream = 0
    private var music: MediaPlayer? = null
    private var musicFile: String? = null
    private var voice: MediaPlayer? = null
    private var ducked = false

    private val SFX = mapOf(
        "lantern" to "sfx/pickup_lantern.mp3", "gem" to "sfx/pickup_gem.mp3", "key" to "sfx/pickup_key.mp3",
        "roll" to "sfx/cart_roll_loop.mp3", "whoosh" to "sfx/ghost_whoosh.mp3", "station" to "sfx/station_chime.mp3",
        "rhythmHit" to "sfx/rhythm_hit.mp3", "rhythmMiss" to "sfx/rhythm_miss.mp3", "ending" to "sfx/ending_sting.mp3",
        "giggle" to "sfx/bunny_giggle.mp3", "whiff" to "sfx/rhythm_miss.mp3", "star" to "sfx/pickup_gem.mp3",
    )
    private val VOL = mapOf("roll" to 0.35f, "whiff" to 0.25f, "rhythmMiss" to 0.3f, "station" to 0.8f, "star" to 1f)
    const val THEME = "music/main-theme/spirit-town-rag-main-theme.mp3"

    fun init(context: Context) {
        app = context.applicationContext
        pool = SoundPool.Builder().setMaxStreams(10)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
            .build()
        SFX.values.toSet().forEach { f ->
            runCatching { app.assets.openFd(f).use { fd -> pool!!.load(fd, 1) } }
                .onSuccess { id -> SFX.filterValues { it == f }.keys.forEach { ids[it] = id } }
                .onFailure { Log.w("SpiritTown", "sound $f did not load", it) }
        }
    }

    fun play(name: String, rate: Float = 1f) {
        if (!Game.save.sounds) return
        val id = ids[name] ?: return
        val v = VOL[name] ?: 0.9f
        pool?.play(id, v, v, 1, 0, if (name == "star") 1.5f else rate)
    }

    /** The quiet rolling loop under the cart ride; its pitch follows the cart's speed. */
    fun roll(on: Boolean, speed: Float = 1f) {
        val p = pool ?: return
        if (on && Game.save.sounds) {
            if (rollStream == 0) ids["roll"]?.let { rollStream = p.play(it, 0.35f, 0.35f, 0, -1, 1f) }
            if (rollStream != 0) p.setRate(rollStream, speed.coerceIn(0.5f, 2f))
        } else if (rollStream != 0) { p.stop(rollStream); rollStream = 0 }
    }

    /** One looping music track at a time (the main theme on the title, menus and, if switched on, the ride). */
    fun music(file: String?) {
        val want = if (Game.save.music) file else null
        if (want == musicFile && music != null) return
        music?.release(); music = null; musicFile = want
        if (want == null) return
        music = player(want, loop = true, volume = if (ducked) 0.15f else 0.5f)?.also { it.start() }
    }

    fun duck(on: Boolean) {
        ducked = on
        music?.setVolume(if (on) 0.15f else 0.5f, if (on) 0.15f else 0.5f)
    }

    /** A spoken line (story narration, Ghost Girl). The music is turned down while she speaks. */
    fun voice(file: String, onDone: () -> Unit = {}) {
        stopVoice()
        val p = player(file, loop = false, volume = 0.95f)
        if (p == null) { onDone(); return }
        voice = p
        duck(true)
        p.setOnCompletionListener { if (voice === p) { stopVoice(); onDone() } }
        p.start()
    }

    val voicePlaying get() = runCatching { voice?.isPlaying == true }.getOrDefault(false)

    fun stopVoice() {
        voice?.let { runCatching { it.stop() }; it.release() }
        voice = null
        duck(false)
    }

    /** A song for the Rhythm Ride; its own player, so the game can read its clock. */
    fun song(file: String, loop: Boolean): MediaPlayer? = player(file, loop, 0.55f)

    private fun player(file: String, loop: Boolean, volume: Float): MediaPlayer? = runCatching {
        app.assets.openFd(file).use { fd ->
            MediaPlayer().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                setDataSource(fd.fileDescriptor, fd.startOffset, fd.length)
                isLooping = loop
                setVolume(volume, volume)
                prepare()
            }
        }
    }.onFailure { Log.w("SpiritTown", "audio $file did not play", it) }.getOrNull()
}

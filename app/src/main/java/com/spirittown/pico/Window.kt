package com.spirittown.pico

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.spirittown.core.Beatmaps
import com.spirittown.core.Unlock
import com.spirittown.pico.RhythmView.idle
import com.spirittown.pico.RhythmView.play
import com.spirittown.pico.RideView2D.draw

/** The game window: title, story, menu, the ride's dashboard, the Rhythm Ride, the station and settings. */
@Composable
fun GameWindow() {
    val ctx = LocalContext.current
    SideEffect { Game.windowContext = ctx }
    @Suppress("UNUSED_VARIABLE") val f = Game.frame
    @Suppress("UNUSED_VARIABLE") val sv = Game.saveVersion
    Box(Modifier.fillMaxSize().background(Look.deep)) {
        when (Game.screen) {
            Screen.TITLE -> Title()
            Screen.STORY -> Story()
            Screen.MENU -> Menu()
            Screen.RIDE -> RideDash()
            Screen.RHYTHM -> RhythmMenu()
            Screen.RHYTHM_PLAY -> RhythmPlay()
            Screen.RHYTHM_DONE -> RhythmDone()
            Screen.STATION -> Station()
            Screen.PICKER -> Picker()
            Screen.SETTINGS -> Settings()
            Screen.HOWTO -> HowTo()
        }
    }
}

@Composable
private fun Backdrop(path: String, alpha: Float = 1f) {
    val ctx = LocalContext.current
    val img = Art.get(ctx, path)
    Box(Modifier.fillMaxSize().drawBehind { cover(img, alpha) })
}

@Composable
private fun Logo(width: Int = 560) {
    val ctx = LocalContext.current
    val img = Art.get(ctx, "ui/spirit-town-logo.png", 1200)
    Box(Modifier.size(width.dp, (width * 0.534f).dp).drawBehind { pic(img, 0f, 0f, size.width, size.height) })
}

@Composable
private fun Title() {
    Backdrop("ui/title-background.jpg")
    Column(Modifier.fillMaxSize().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Logo(640)
        Spacer(Modifier.height(24.dp))
        Plate("Start", "btn_start", 340.dp, glow = true) { Game.pressStart() }
        Spacer(Modifier.height(16.dp))
        Txt("A cozy haunted rail-cart ride. Nothing here punishes you: a missed lantern just floats by.", 20.sp, Look.soft)
    }
}

@Composable
private fun Story() {
    val run = Game.story ?: return
    val ctx = LocalContext.current
    val img = run.page?.let { Art.get(ctx, it.img) }
    Box(Modifier.fillMaxSize().drawBehind { cover(img) })
    if (run.canSkip) Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.TopEnd) {
        Pill("Skip \u203A", "btn_story_skip") { run.skip() }
    }
}

@Composable
private fun SavedPlaque() {
    val ctx = LocalContext.current
    val c = Unlock.counts(Game.save)
    Row(Modifier.background(Look.panel, RoundedCornerShape(20.dp)).padding(horizontal = 18.dp, vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
        for ((art, n) in listOf("props/ui/icon-lanterns.png" to c["lantern"], "props/ui/icon-gems.png" to c["gem"], KEY_ART to c["key"], "gems/gem-pink-heart.png" to c["star"])) {
            val im = Art.get(ctx, art, 256)
            Box(Modifier.size(34.dp).drawBehind { pic(im, 0f, 0f, size.width, size.height) })
            Txt("${n ?: 0}", 22.sp, Look.gold)
        }
    }
}

@Composable
private fun Menu() {
    val s = Game.save
    Backdrop("ui/menu-background.jpg")
    Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.TopEnd) { SavedPlaque() }
    Row(Modifier.fillMaxSize().padding(36.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.width(560.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Logo(520)
            if (!s.unlocked) {
                val left = mutableListOf<String>()
                if (!s.cartDone) left.add("ride the Cart Ride")
                if (!s.quickDone) left.add("play a Quick Play in the Rhythm Ride")
                if (!Unlock.reached(s)) left.add("collect what the Station plate shows")
                val flash = System.currentTimeMillis() - Game.menuFlash < 700
                Txt("Light the station to open: " + left.joinToString(", then ") + ".", if (flash) 22.sp else 19.sp, if (flash) Look.gold else Look.soft, Modifier.padding(top = 10.dp))
            }
        }
        Spacer(Modifier.width(40.dp))
        Column(verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Plate("Cart Ride", "btn_cart", glow = !s.unlocked && !s.cartDone) { Game.startRide() }
            Plate("Rhythm Ride", "btn_rhythm", glow = !s.unlocked && s.cartDone && !s.quickDone) { Game.openRhythm() }
            Plate(if (s.unlocked) "Station" else "Station (locked)", "btn_station", enabled = true) { Game.openStation() }
            if (!s.unlocked) Across(10.dp) {
                for (p in Unlock.progress(s)) Txt("${p.kind}s ${p.have}/${p.need}", 18.sp, if (p.have >= p.need) Look.gold else Look.soft)
            }
            Across(10.dp) {
                Plate("Story", "btn_story", 210.dp, small = true) { Game.replayStory() }
                Plate("How to Play", "btn_howto", 210.dp, small = true) { Game.openHowTo() }
            }
            Plate("Settings", "btn_settings", 210.dp, small = true) { Game.settings() }
        }
    }
}

/** The window during the Cart Ride: the counts, the time and buttons for hands; a flat view if the 3D ride isn't open. */
@Composable
private fun RideDash() {
    val ctx = LocalContext.current
    val ride = Game.ride
    val flat = Game.stage != StageState.OPEN
    if (flat) Box(Modifier.fillMaxSize().drawBehind { draw(ctx, ride, System.nanoTime() / 1e9) })
    else Backdrop("ui/menu-background.jpg", 0.55f)
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.SpaceBetween) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
            Panel {
                val c = ride.counts
                Txt("Lanterns ${c.lantern}    Keys ${c.key}    Gems ${c.gemTotal}", 26.sp, Look.gold)
                val left = Game.rideSecondsLeft.toInt()
                Txt("Ride ${left / 60}:${"%02d".format(left % 60)} left" + if (Game.firstRide) "  \u00b7  first ride" else "", 20.sp)
                Game.tunnelLane?.let { Txt("Tunnel ahead " + listOf("\u25C0 left", "\u25B2 middle", "\u25B6 right")[it] + ": steer in for the crystal cave", 20.sp, Look.teal) }
                Game.cheer?.let { if (System.currentTimeMillis() < it.until) Txt("Ghost Girl: \u201C${it.text}\u201D", 20.sp, Look.soft) }
            }
            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Pill("\u25C0 Menu", "btn_ride_menu") { Game.leaveRide() }
                when (Game.stage) {
                    StageState.OPENING -> Txt("Opening the ride around you...", 18.sp, Look.soft)
                    StageState.OPEN -> Txt("The ride is all around you.", 18.sp, Look.soft)
                    else -> Pill("Open the 3D ride", "btn_ride_3d", color = Look.teal) { Game.reopenStage() }
                }
            }
        }
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (!flat) Txt("Thumbstick: steer and change speed  \u00b7  Trigger: grab  \u00b7  or use these buttons", 20.sp, Look.soft)
            Across(14.dp) {
                Pill("\u25C0 Left", "btn_left") { Controls.windowLane(-1) }
                Pill("\u25BC Slower", "btn_slower") { Controls.windowSpeed(-1) }
                Pill("GRAB", "btn_grab", color = Color(0xFFB0438A)) { Controls.windowGrab() }
                Pill("\u25B2 Faster", "btn_faster") { Controls.windowSpeed(1) }
                Pill("Right \u25B6", "btn_right") { Controls.windowLane(1) }
            }
        }
    }
}

@Composable
private fun RhythmMenu() {
    val ctx = LocalContext.current
    var song by remember { mutableStateOf("the_entertainer") }
    var style by remember { mutableStateOf("piano") }
    var level by remember { mutableStateOf(0) }
    Box(Modifier.fillMaxSize().drawBehind { idle(ctx, false) })
    Column(Modifier.fillMaxSize().padding(36.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Across { Pill("\u25C0 Menu", "btn_rr_back") { Game.menu() }; Txt("Rhythm Ride", 34.sp, Look.gold) }
        Panel(Modifier.width(980.dp)) {
            Txt("Walk the haunted hallway to Honey Bunny. Press each glowing floorboard as it reaches the glowing line: Y and X on the left controller, A and B on the right, or point at a floorboard and pull the trigger.", 20.sp)
            Across {
                Plate("Tutorial", "btn_rr_tutorial", 260.dp, small = true) { Game.playSong(Game.tutorialSong()) }
                Plate("Quick Play", "btn_rr_quick", 260.dp, small = true, glow = !Game.save.quickDone) { Game.quickPlay() }
            }
        }
        Panel(Modifier.width(980.dp)) {
            Txt("Songs", 24.sp, Look.gold)
            Across { for ((k, name) in Beatmaps.SONGS) Pill(name, "song_$k", picked = song == k) { song = k; if (Beatmaps.all["$k/$style"] == null) style = "piano" } }
            Across(8.dp) { for ((k, name) in Beatmaps.STYLES) if (Beatmaps.all["$song/$k"] != null) Pill(name, "style_$k", picked = style == k) { style = k } }
            Across { Beatmaps.LEVELS.forEachIndexed { i, name -> Pill(name, "level_$i", picked = level == i) { level = i } } }
            val map = Beatmaps.all["$song/$style"]
            val sec = map?.duration?.toInt() ?: 0
            Plate("Play" + if (sec > 0) (if (sec < 90) "  ($sec s)" else "  (about ${(sec + 30) / 60} min)") else "", "btn_rr_song", 360.dp, small = true, enabled = map != null) {
                val title = (Beatmaps.SONGS.firstOrNull { it.first == song }?.second ?: song) + " (" + (Beatmaps.STYLES.firstOrNull { it.first == style }?.second ?: style) + ", " + Beatmaps.LEVELS[level] + ")"
                Game.playSong(Song("$song/$style", title, level = level))
            }
        }
    }
}

@Composable
private fun RhythmPlay() {
    val ctx = LocalContext.current
    val run = Game.rhythm ?: return
    Box(Modifier.fillMaxSize().drawBehind { play(ctx, run) })
    Box(Modifier.fillMaxSize().padding(start = 24.dp, top = 64.dp), contentAlignment = Alignment.TopStart) { Pill("\u25C0 Stop", "btn_rr_stop") { Game.leaveRhythm() } }
    // The four floorboards, to point at and press (the trigger), or poke.
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        Row(Modifier.fillMaxWidth(0.66f).height(170.dp)) {
            for (i in 0 until 4) Box(Modifier.weight(1f).fillMaxHeight().semantics { contentDescription = "pad_$i" }.clickable { Controls.windowTap(i) })
        }
    }
}

@Composable
private fun RhythmDone() {
    val ctx = LocalContext.current
    val r = Game.rhythmResult ?: return
    Box(Modifier.fillMaxSize().drawBehind { idle(ctx, true) })
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Panel(Modifier.width(900.dp)) {
            val share = if (r.total > 0) r.lit.toFloat() / r.total else 0f
            val pl = { n: Int, w: String -> "$n $w" + if (n == 1) "" else "s" }
            if (r.song.tutorial) {
                Txt("Tutorial done!", 36.sp, Look.gold)
                Txt("You caught ${pl(r.lit, "floorboard")} and won ${pl(r.gems, "gem")} and ${pl(r.lanterns, "lantern")}" + (if (r.stars > 0) ", plus ${pl(r.stars, "rare star gem")}" else "") + ". They are saved with your collection. Quick Play is next whenever you are ready.", 22.sp)
            } else {
                Txt(if (share >= 0.8f) "Wonderful dancing!" else if (share >= 0.4f) "Lovely dancing!" else "What a nice stroll!", 36.sp, Look.gold)
                Txt("${r.song.title}: you caught ${r.lit} of ${r.total} floorboards" + (if (r.perfect > 0) " (${r.perfect} right on the beat)" else "") + " and won ${pl(r.gems, "gem")}, ${pl(r.lanterns, "lantern")}" + (if (r.stars > 0) " and ${pl(r.stars, "rare star gem")}" else "") + ". Longest run: ${r.best}. They are saved with your collection.", 22.sp)
            }
            if (Game.stationNext) Txt("Listen... the station is waking up!", 24.sp, Look.teal)
            Across {
                Plate("Play again", "btn_rr_again", 280.dp, small = true) { Game.rhythmAgain() }
                Plate("Song list", "btn_rr_list", 280.dp, small = true) { Game.rhythmBack() }
            }
        }
    }
}

@Composable
private fun Station() {
    val ctx = LocalContext.current
    val run = Game.station ?: return
    val t = run.elapsed / 1000f
    val off = Art.get(ctx, "station/station-lights-off.png")
    val building = Art.get(ctx, "station/station-building-lit.png")
    val all = Art.get(ctx, "station/station-all-lit.png")
    val visitor = Art.get(ctx, "characters/first-visitor/first-visitor.png", 1024)
    val card = run.step >= 5
    Box(Modifier.fillMaxSize().clickable { run.tap() }.drawBehind {
        cover(off)
        cover(building, if (card) 1f else ((t - 2f) / 0.8f).coerceIn(0f, 1f))
        cover(all, if (card) 1f else ((t - 4f) / 0.8f).coerceIn(0f, 1f))
        val va = if (card) 1f else ((t - 5.5f) / 0.8f).coerceIn(0f, 1f)
        if (visitor != null) { val h = size.height * 0.42f; val w = h * visitor.width / visitor.height; pic(visitor, size.width * 0.62f - w / 2, size.height * 0.86f - h, w, h, va) }
    })
    if (card) Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Panel(Modifier.width(760.dp)) {
            Txt("The railway lights are back!", 34.sp, Look.gold)
            Txt("Spirit Town's First Visitor has arrived, and every song and menu item is open. Spirit Town is still being built. More is coming.", 22.sp)
            Pill("Continue", "btn_station_continue") { run.tap() }
        }
    }
}

@Composable
private fun Picker() {
    Backdrop("station/station-all-lit.png")
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Panel(Modifier.width(900.dp)) {
            Txt("Where shall we ride tonight?", 32.sp, Look.gold)
            Across { Pill("Crystal cave", "pick_cave", picked = Game.pickRoute == "cave") { Game.pickRoute = "cave" }; Pill("Moonlit waterfall", "pick_alt", picked = Game.pickRoute == "alt") { Game.pickRoute = "alt" } }
            Txt("Lantern colour", 22.sp, Look.soft)
            Across(8.dp) { for ((k, n) in listOf("none" to "Every colour", "amber" to "Amber", "teal" to "Teal", "pink" to "Pink", "violet" to "Violet")) Pill(n, "pick_$k", picked = Game.pickLantern == k) { Game.pickLantern = k } }
            Across {
                Plate("Ride", "btn_pick_go", 260.dp, small = true, glow = true) { Game.pickerGo() }
                Plate("Back", "btn_pick_back", 200.dp, small = true) { Game.menu() }
            }
        }
    }
}

@Composable
private fun Settings() {
    val s = Game.save
    Backdrop("ui/menu-background.jpg", 0.6f)
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Panel(Modifier.width(900.dp)) {
            Txt("Settings", 34.sp, Look.gold)
            Pill("Music: " + if (s.music) "on" else "off", "set_music") { Game.toggle("music") }
            Pill("Sound effects: " + if (s.sounds) "on" else "off", "set_sounds") { Game.toggle("sounds") }
            Pill("Music during the ride: " + if (s.rideMusic) "on" else "off", "set_ride_music") { Game.toggle("rideMusic") }
            Pill("GRAB glow: " + if (s.grabHint) "on" else "off", "set_grab_hint") { Game.toggle("grabHint") }
            if (!Game.confirmClear) Pill("Clear saved items", "set_clear", color = Color(0xFF8A3B5C)) { Game.confirmClear = true }
            else Across {
                Txt("Clear all saved lanterns, keys and gems? The station goes dark again too.", 20.sp)
                Pill("Yes, clear", "set_clear_yes", color = Color(0xFF8A3B5C)) { Game.clearSaved() }
                Pill("Keep them", "set_clear_no") { Game.confirmClear = false }
            }
            Txt("Controls: thumbstick to steer and change speed, trigger to grab, X Y A B for the floorboards. Every action also works by pointing at the window and pinching or pulling the trigger.", 18.sp, Look.soft)
            Pill("\u25C0 Menu", "btn_settings_back") { Game.menu() }
        }
    }
}

@Composable
private fun HowTo() {
    val ctx = LocalContext.current
    val stills = listOf("tutorial/still_intro.jpg", "tutorial/still_lanes.jpg", "tutorial/still_speed.jpg", "tutorial/still_grab-space.jpg", "tutorial/still_tunnel.jpg", "tutorial/still_waterfall.jpg")
    val i = (((System.currentTimeMillis() - Game.howtoStart) / 3400L) % stills.size).toInt()
    val img = Art.get(ctx, stills[i])
    Box(Modifier.fillMaxSize().drawBehind { cover(img) })
    Column(Modifier.fillMaxSize().padding(28.dp), verticalArrangement = Arrangement.SpaceBetween) {
        Across { Pill("\u25C0 Menu", "btn_howto_back") { Game.leaveHowTo() }; Pill("Start the Cart Ride", "btn_howto_ride", color = Look.teal) { Game.startRide() } }
        Panel(Modifier.fillMaxWidth()) {
            Txt("On PICO: push the thumbstick up or down for faster or slower, left or right to change lanes. Pull the trigger to grab a lantern, key or gem in your lane. Steer into the tunnel arch for the crystal cave, or stay out for the moonlit waterfall.", 20.sp)
        }
    }
}

package com.spirittown.pico

import android.content.Context
import android.graphics.Bitmap
import android.util.Log
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import com.pico.spatial.core.ecs.Entity
import com.pico.spatial.core.ecs.TransformComponent
import com.pico.spatial.core.ecs.resource.BlendingMode
import com.pico.spatial.core.ecs.resource.TextureResource
import com.pico.spatial.core.ecs.resource.UnlitMaterial
import com.pico.spatial.core.math.Color4
import com.pico.spatial.core.math.Vector3
import com.pico.spatial.ui.foundation.content.SpatialView
import com.spirittown.core.Cfg
import com.spirittown.core.Effect
import com.spirittown.core.Pickup
import com.spirittown.core.Ride
import com.spirittown.core.Scenery
import com.spirittown.core.SceneryItem
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

const val RIDE_STAGE_ID = "RideStage"

/**
 * The Cart Ride in 3D around the player (a PICO Stage). The player rides just behind the cart with Cat Girl in it;
 * the three-lane track runs ahead to the horizon, and her art stands in the world as cards: lamp posts, fences,
 * blossom trees, lanterns, gems, keys, the tunnel arch, the crystal cave and the moonlit waterfall route.
 *
 * Distances follow the web build's world units (source-web/src/game/ride.js): 1 unit = 0.75 m here, one lane = 1.3 m.
 * Any picture with a 3D model in assets/models/ (cart.glb, lantern.glb, gem.glb, key.glb, ghost-girl.glb) uses the
 * model instead, so Tripo models can be dropped in later without code changes.
 */
object World {
    const val K = 0.75f             // metres per world unit
    const val LANE_W = 1.3f         // metres per lane
    const val CART_Z = -2.2f        // the cart, ahead of the rider
    const val TRACK_Y = -0.3f       // the track, a little below the floor of the room for a seated rider
    const val FLOAT_Y = TRACK_Y + 1.25f
    fun x(lane: Double) = ((lane - 1) * LANE_W).toFloat()
    fun z(u: Double) = (CART_Z - u * K).toFloat()
}

private val SCENERY_ART = mapOf(
    "lamp" to "track-world/lamp-post-curved-v2.png", "fence" to "track-world/fence-stone-rail-v2.png",
    "tree" to "track-world/tree-blossom-twin.png", "treeWisp" to "track-world/tree-blossom-wisp.png",
    "treeDroop" to "track-world/tree-blossom-drooping.png", "bush" to "track-world/bush-flowers.png",
    "flowers" to "track-world/flower-clump.png", "rocks" to "track-world/rocks-moss.png",
    "rocksFlowers" to "track-world/rocks-flowers.png", "rocksMossyFlowers" to "track-world/rocks-mossy-flowers.png",
    "crystal" to "track-world/crystal-cluster.png",
    "waterfall" to "track-world/tunnel/pieces/waterfall.png", "splash" to "track-world/tunnel/pieces/waterfall-splash.png",
    "cliffWide" to "track-world/tunnel/pieces/cliff-wide.png", "cliffTall" to "track-world/tunnel/pieces/cliff-tall.png",
    "treeMoon" to "track-world/tunnel/pieces/tree-moon.png",
)
private val SIZE_GROUP = mapOf(
    "lamp" to "lampPost", "fence" to "fence", "tree" to "tree", "treeWisp" to "tree", "treeDroop" to "tree", "treeMoon" to "tree",
    "bush" to "bush", "flowers" to "flowers", "rocks" to "rocks", "rocksFlowers" to "rocks", "rocksMossyFlowers" to "rocks", "crystal" to "crystal",
    "waterfall" to "waterfall", "cliffWide" to "cliff", "cliffTall" to "cliff",
)
private val LANTERN_ART = mapOf(
    "basic" to "lanterns/lantern-basic.png", "lit" to "lanterns/lantern-lit.png", "spirit" to "lanterns/lantern-spirit.png",
    "purpleCrystal" to "lanterns/lantern-purple-crystal.png", "starGold" to "lanterns/lantern-star-gold.png",
    "starPink" to "lanterns/lantern-star-pink.png", "starPurple" to "lanterns/lantern-star-purple.png",
    "moonBlue" to "lanterns/lantern-moon-blue.png", "butterflyTeal" to "lanterns/lantern-butterfly-teal.png",
)
// gem-rare-star.png holds the PINK HEART and gem-pink-heart.png the STAR (source-web assets.js): mapped by picture.
val GEM_ART = mapOf("blue" to "gems/gem-blue.png", "gold" to "gems/gem-gold.png", "purple" to "gems/gem-purple.png", "pink" to "gems/gem-rare-star.png", "star" to "gems/gem-pink-heart.png")
const val KEY_ART = "props/gems/key.png"
fun lanternArt(kind: String?) = LANTERN_ART[kind ?: "lit"] ?: "lanterns/lantern-lit.png"

private val GLOW = mapOf(
    "basic" to 0x4DE6BE78, "lit" to 0x73FFD879, "spirit" to 0x7378C8FF, "purpleCrystal" to 0x73C882FF, "starGold" to 0x73FFDC6E,
    "starPink" to 0x73FF96D2, "starPurple" to 0x73C896FF, "moonBlue" to 0x738296FF, "butterflyTeal" to 0x736EE6DC,
    "key" to 0x8CFFF0AA, "blue" to 0x7378B4FF, "gold" to 0x73FFD66E, "pink" to 0x73FF8CCD, "purple" to 0x73C48CFF, "star" to 0x8CC8DCFF,
)

private fun color(argb: Long, alphaScale: Float = 1f) = Color4(((argb shr 16) and 255) / 255f, ((argb shr 8) and 255) / 255f, (argb and 255) / 255f, ((argb shr 24) and 255) / 255f * alphaScale)

private class SceneryCard(val item: SceneryItem, val e: Entity, val w: Float, val h: Float)
private class PickupView(val root: Entity, val glow: Entity, val glowReady: Entity, val w: Float, val h: Float, val spin: Boolean)
private class Pool(val path: String, val fitH: Float) { val free = ArrayDeque<Entity>() }

private class RideScene(private val ctx: Context) {
    val root = Entity()
    private var built = false
    private val mainCards = ArrayList<SceneryCard>()
    private val altCards = ArrayList<SceneryCard>()
    private val mainMats = HashSet<UnlitMaterial>()
    private val altMats = HashSet<UnlitMaterial>()
    private val trackTiles = ArrayList<Entity>()
    private val groundTiles = ArrayList<Pair<Entity, Float>>()   // entity, x
    private val caveWalls = ArrayList<Triple<Entity, Float, Int>>() // entity, x, index
    private val caveCeil = ArrayList<Entity>()
    private val caveDeco = ArrayList<Triple<Entity, Float, Int>>()
    private var caveExit: Entity? = null
    private var arch: Entity? = null
    private var archSign: Entity? = null
    private var archW = 3f; private var archH = 2f
    private var cartBody: Entity? = null
    private var cartPassenger: Entity? = null
    private var cartModel: Entity? = null
    private var cartW = 1.05f; private var cartH = 0.77f; private var passW = 0.52f; private var passH = 0.56f
    private var ghost: Entity? = null
    private var ghostExcited: Entity? = null
    private var ghostModel: Entity? = null
    private var ghostW = 1f
    private var ghostExW = 1f
    private var speech: Entity? = null
    private var speechText = ""
    private var speechW = 1f; private var speechH = 0.3f
    private val mist = ArrayList<Entity>()
    private val pickups = HashMap<Long, PickupView>()
    private val effects = HashMap<Long, Pair<Entity, Float>>()  // effect id -> entity, width
    private val sparkMats = HashMap<Long, UnlitMaterial>()
    private val textPics = HashMap<String, Pic>()
    private var glowBmp: Bitmap? = null
    private var hud: Entity? = null
    private var hudMat: UnlitMaterial? = null
    private var hudTex: TextureResource? = null
    private var hudText = ""
    private var hudAspect = 4f
    private val models = HashMap<String, Pool>()
    private val modelFiles = runCatching { ctx.assets.list("models")?.toSet() ?: emptySet() }.getOrDefault(emptySet())
    private val tileU = 16 * Cfg.tieZ                   // track units per tile repeat
    private val tileCount = 11
    private val groundRowM = 6f
    private val groundRows = 18
    private val seg = 6.0                               // cave wall segment length, in units
    private val segCount = 16

    private fun add(e: Entity): Entity { root.addChild(e); return e }

    private fun textPic(text: String, size: Float = 56f, plate: Boolean = true): Pic? = textPics[text] ?: runCatching {
        val b = Gfx.textBitmap(listOf(text), size, plate)
        Pic(Gfx.material(b), b.width.toFloat() / b.height)
    }.getOrNull()?.also { textPics[text] = it }

    private fun solid(argb: Int): Pic? = runCatching {
        val b = Bitmap.createBitmap(4, 4, Bitmap.Config.ARGB_8888); b.eraseColor(argb)
        Pic(Gfx.material(b, BlendingMode.OPAQUE), 1f)
    }.getOrNull()

    suspend fun build() {
        Gfx.init()
        // ---- the night around the ride: sky on four sides, hills, the moon and drifting mist ----
        Gfx.pic(ctx, "backgrounds/sky-night.png", 2048, blend = BlendingMode.OPAQUE)?.let { sky ->
            val w = 240f; val h = w / sky.aspect
            add(Gfx.card(sky)).place(0f, -12f, -110f, w, h)
            add(Gfx.card(sky)).place(-110f, -12f, 0f, w, h, yaw = 90f)
            add(Gfx.card(sky)).place(110f, -12f, 0f, w, h, yaw = -90f)
            add(Gfx.card(sky)).place(0f, -12f, 110f, w, h, yaw = 180f)
        }
        solid(0xFF2B2452.toInt())?.let { add(Gfx.floor(it)).place(0f, World.TRACK_Y - 0.08f, 0f, 260f, 1f, 260f) }
        Gfx.pic(ctx, "backgrounds/horizon-far.png", 2048)?.let { add(Gfx.card(it)).place(0f, World.TRACK_Y - 4f, -100f, 230f, 230f / it.aspect) }
        Gfx.pic(ctx, "backgrounds/horizon-near.png", 2048)?.let { add(Gfx.card(it)).place(0f, World.TRACK_Y - 5f, -92f, 210f, 210f / it.aspect) }
        Gfx.pic(ctx, "track-world/moon-night-sky.png")?.let { add(Gfx.card(it)).place(-24f, 26f, -98f, 12f * it.aspect, 12f) }
        Gfx.pic(ctx, "track-world/cloud-mist.png")?.let { m -> repeat(5) { i -> mist.add(add(Gfx.card(m)).also { it.place(-60f + i * 30f, 2f + (i % 3), -78f + (i % 2) * 8f, 22f, 22f / m.aspect) }) } }

        // ---- the meadow on both sides of the track, in rows that roll toward the rider ----
        Gfx.pic(ctx, "backgrounds/ground-meadow.png", 2048, blend = BlendingMode.OPAQUE)?.let { g ->
            val colW = groundRowM * g.aspect
            for (r in 0 until groundRows) for (cx in listOf(-(1.95f + colW / 2), 1.95f + colW / 2, -(1.95f + colW * 1.5f), 1.95f + colW * 1.5f)) {
                groundTiles.add(add(Gfx.floor(g)) to cx)
            }
        }
        // ---- the three-lane track (assets/track/track-3lane-tile.jpg: 16 ties per repeat, lanes at 16 / 50 / 84 %) ----
        Gfx.pic(ctx, "track/track-3lane-tile.jpg", 1024, blend = BlendingMode.OPAQUE)?.let { t -> repeat(tileCount) { trackTiles.add(add(Gfx.floor(t))) } }

        // ---- side scenery: the main track set and the moonlit waterfall set, each with its own materials so they fade apart ----
        val layout = Game.scenery
        for ((list, cards, mats, set) in listOf(Quad(layout.main, mainCards, mainMats, "main"), Quad(layout.alt, altCards, altMats, "alt"))) {
            for (item in list) {
                val path = SCENERY_ART[item.key] ?: continue
                val p = Gfx.pic(ctx, path, 1024, set) ?: continue
                mats.add(p.material)
                val group = SIZE_GROUP[item.key]
                val h = (if (group != null) Cfg.sizes[group] ?: item.h else item.h).toFloat() * World.LANE_W
                cards.add(SceneryCard(item, add(Gfx.card(p)), h * p.aspect, h))
            }
        }

        // ---- the crystal cave: walls, ceiling, crystals and lantern brackets, shown only on the cave route ----
        val walls = listOf("near", "mid", "far")
        for (i in 0 until segCount) {
            for (side in listOf(-1, 1)) {
                val path = "track-world/tunnel/pieces/cavewall-${if (side < 0) "left" else "right"}-${walls[i % 3]}.png"
                Gfx.pic(ctx, path, 1024, "cave")?.let { caveWalls.add(Triple(add(Gfx.card(it)), side * (World.LANE_W * 1.5f + 0.5f), i)) }
            }
            Gfx.pic(ctx, "track-world/tunnel/pieces/cave-ceiling-strip.png", 1024, "cave")?.let { caveCeil.add(add(Gfx.floor(it))) }
            if (i % 3 == 1) Gfx.pic(ctx, "track-world/tunnel/pieces/cave-crystal.png", 512, "cave")?.let { caveDeco.add(Triple(add(Gfx.card(it)), if (i % 2 == 0) -2.25f else 2.25f, i)) }
            if (i % 4 == 0) Gfx.pic(ctx, "track-world/tunnel/pieces/cave-lantern-bracket.png", 512, "cave")?.let { caveDeco.add(Triple(add(Gfx.card(it)), if (i % 8 == 0) 2.35f else -2.35f, -i - 1)) }
        }
        Gfx.pic(ctx, "track-world/tunnel/layers/tunnel-exit.png", 1024, "cave")?.let { caveExit = add(Gfx.card(it)).also { e -> e.place(0f, World.TRACK_Y, -60f, 14f * it.aspect, 14f) } }

        // ---- the tunnel arch and its sign ----
        Gfx.pic(ctx, "track-world/tunnel/layers/tunnel-entrance.png", 1024)?.let { archW = 3.2f; archH = archW / it.aspect; arch = add(Gfx.card(it)) }
        textPic("Tunnel ahead", 64f)?.let { archSign = add(Gfx.card(it)) }

        // ---- the cart with Cat Girl, seen from behind (the approved rear-view cart) ----
        cartModel = model("cart.glb", 1.0f)?.let { add(it) }
        if (cartModel == null) {
            Gfx.pic(ctx, "track-world/librarian-v2/cat-rear-sit.png", 1024)?.let { passW = cartW * 0.5f; passH = passW / it.aspect; cartPassenger = add(Gfx.card(it)) }
            Gfx.pic(ctx, "approved-2026-11-29/cart/cart-rear-empty.png", 1024)?.let { cartH = cartW / it.aspect; cartBody = add(Gfx.card(it)) }
        }
        // ---- Ghost Girl, the conductor, floats beside the track and cheers ----
        ghostModel = model("ghost-girl.glb", 1.2f)?.let { add(it) }
        if (ghostModel == null) {
            Gfx.pic(ctx, "temp/spirit-town-sprites/ghost-girl-conductor/conductor-welcome.png", 1024)?.let { ghostW = 1.3f * it.aspect; ghost = add(Gfx.card(it)).also { e -> e.place(-2.6f, World.TRACK_Y + 0.6f, World.CART_Z - 2.4f, 1.3f * it.aspect, 1.3f) } }
            Gfx.pic(ctx, "temp/spirit-town-sprites/ghost-girl-conductor/conductor-excited.png", 1024)?.let { ghostExW = 1.3f * it.aspect; ghostExcited = add(Gfx.card(it)).also { e -> e.place(-2.6f, World.TRACK_Y + 0.6f, World.CART_Z - 2.4f, 1.3f * it.aspect, 1.3f); e.show(false) } }
        }
        // ---- the counts board, floating above the track ----
        runCatching {
            val b = Gfx.textBitmap(listOf(" "), 54f)
            hudTex = TextureResource(b)
            hudMat = UnlitMaterial.create(BlendingMode.TRANSPARENT).also { it.setBaseColorTexture(hudTex!!) }
            hud = add(com.pico.spatial.core.ecs.ModelEntity(Gfx.upright, hudMat!!))
        }.onFailure { Log.w("SpiritTown", "counts board", it) }

        glowBmp = Gfx.glowBitmap()
        for (c in Ride.BURST.values) runCatching { sparkMats[c] = Gfx.material(glowBmp!!, BlendingMode.ADD, color(c)) }
        // Pool models for pickups, if any were added.
        for ((file, h) in listOf("lantern.glb" to 0.9f, "gem.glb" to 0.7f, "key.glb" to 0.8f)) if (file in modelFiles) models[file] = Pool(file, h)
        for (pool in models.values) repeat(6) { model(pool.path, pool.fitH)?.let { m -> add(m); m.show(false); pool.free.add(m) } }
        built = true
    }

    private data class Quad(val list: List<SceneryItem>, val cards: ArrayList<SceneryCard>, val mats: HashSet<UnlitMaterial>, val set: String)

    /** A 3D model from assets/models/, fitted to a height in metres, or null when there is none. */
    private suspend fun model(file: String, height: Float): Entity? {
        if (file !in modelFiles) return null
        return runCatching {
            val e = Entity.loadSuspend("asset://models/$file")
            val wrap = Entity()
            val b = runCatching { e.getVisualBounds(e, true, false) }.getOrNull()
            if (b != null && !b.isEmpty() && b.size.y > 1e-4f) {
                val k = height / b.size.y
                e.components.set(TransformComponent(Vector3(-b.center.x * k, -b.min.y * k, -b.center.z * k), com.pico.spatial.core.math.EulerAngles(0f, 0f, 0f), Vector3(k)))
            }
            wrap.addChild(e)
            wrap
        }.onFailure { Log.w("SpiritTown", "model $file did not load", it) }.getOrNull()
    }

    private fun setOpacity(mats: Collection<UnlitMaterial>, a: Float) { for (m in mats) runCatching { if (abs(m.getOpacity() - a) > 0.01f) m.setOpacity(a) } }

    private var lastMainA = -1f
    private var lastAltA = -1f
    private var lastCave = 1f   // so the first frame hides the cave

    /** Moves everything to where the ride is now. */
    fun render(ride: Ride, t: Double) {
        if (!built) return
        val d = ride.distance
        // Track and meadow roll toward the rider.
        val tp = (d % tileU)
        trackTiles.forEachIndexed { i, e ->
            val zc = (i - 1) * tileU + tileU / 2 - tp
            e.place(0f, World.TRACK_Y, World.z(zc), 2.92f * World.LANE_W, 1f, (tileU * World.K).toFloat())
        }
        val gPeriod = groundRows * groundRowM
        val gShift = ((d * World.K) % gPeriod).toFloat()
        groundTiles.forEachIndexed { i, (e, cx) ->
            val row = i / 4
            var z = 8f - row * groundRowM + gShift
            if (z > 8f + groundRowM / 2) z -= gPeriod
            e.place(cx, World.TRACK_Y - 0.03f, z, groundRowM * 2.6667f, 1f, groundRowM)
        }
        mist.forEachIndexed { i, e ->
            val x = ((-80f + ((t * 0.6 + i * 37) % 160)).toFloat())
            e.place(x, 2f + (i % 3), -78f + (i % 2) * 8f, 22f, 6f)
        }

        // Scenery sets fade between the open track, the waterfall route and the cave.
        val mainA = (1 - max(ride.altBlend, ride.caveBlend)).toFloat()
        val altA = (ride.altBlend * (1 - ride.caveBlend)).toFloat()
        if (abs(mainA - lastMainA) > 0.01f) { setOpacity(mainMats, mainA); lastMainA = mainA }
        if (abs(altA - lastAltA) > 0.01f) { setOpacity(altMats, altA); lastAltA = altA }
        placeScenery(mainCards, d, mainA > 0.02f)
        placeScenery(altCards, d, altA > 0.02f)

        val cave = ride.caveBlend.toFloat()
        val inCave = cave > 0.02f
        if (inCave != (lastCave > 0.02f)) {
            caveWalls.forEach { it.first.show(inCave) }; caveCeil.forEach { it.show(inCave) }; caveDeco.forEach { it.first.show(inCave) }; caveExit?.show(inCave)
        }
        lastCave = cave
        if (inCave) {
            val period = seg * segCount
            val wallW = (seg * World.K * 1.06).toFloat()
            for ((e, x, i) in caveWalls) {
                var u = (i * seg - d) % period; if (u < -6) u += period
                e.place(x, World.TRACK_Y, World.z(u + seg / 2), wallW, 4.2f, yaw = if (x < 0) 90f else -90f)
            }
            caveCeil.forEachIndexed { i, e ->
                var u = (i * seg - d) % period; if (u < -6) u += period
                e.place(0f, World.TRACK_Y + 4.0f, World.z(u + seg / 2), 4.4f, 1f, wallW, pitch = 180f)
            }
            for ((e, x, i) in caveDeco) {
                val idx = if (i < 0) -i - 1 else i
                var u = (idx * seg + 2 - d) % period; if (u < -6) u += period
                val h = if (i < 0) 0.9f else 0.8f
                e.place(x, World.TRACK_Y + if (i < 0) 1.6f else 0f, World.z(u), h, h)
            }
        }

        // The tunnel arch: on its lane, then passing over the cart for a moment.
        val a = ride.arch
        val ap = ride.archPass
        val archAt: Pair<Int, Double>? = when { a != null -> a.lane to a.z; ap != null -> ap.lane to -ap.age * ride.currentSpeed; else -> null }
        arch?.let { e ->
            e.show(archAt != null)
            if (archAt != null) e.place(World.x(archAt.first.toDouble()), World.TRACK_Y, World.z(archAt.second), archW, archH)
        }
        archSign?.let { e ->
            val on = a != null && a.z > 8
            e.show(on)
            if (on) { val h = 0.45f; e.place(World.x(a!!.lane.toDouble()), World.TRACK_Y + archH + 0.15f, World.z(a.z) + 0.05f, h * 4.2f, h) }
        }

        renderPickups(ride, t)
        renderEffects(ride)

        // The cart and Cat Girl, a little bob as it rolls.
        val cx = World.x(ride.laneVis)
        val bob = (sin(t * (6 + ride.speedNorm * 3)) * 0.012).toFloat()
        cartModel?.place(cx, World.TRACK_Y + bob, World.CART_Z, 1f, 1f, 1f, yaw = 180f)
        cartBody?.place(cx, World.TRACK_Y + bob, World.CART_Z, cartW, cartH)
        cartPassenger?.place(cx, World.TRACK_Y + bob + cartH * 0.8f - passH * 0.25f, World.CART_Z - 0.04f, passW, passH)

        // Ghost Girl cheering.
        val ch = Game.cheer
        val excited = ch != null && ch.excited && System.currentTimeMillis() < ch.until
        val gy = World.TRACK_Y + 0.6f + (sin(t * 1.7) * 0.08).toFloat()
        ghost?.let { it.show(!excited); if (!excited) it.place(-2.6f, gy, World.CART_Z - 2.4f, ghostW, 1.3f) }
        ghostExcited?.let { it.show(excited); if (excited) it.place(-2.6f, gy, World.CART_Z - 2.4f, ghostExW, 1.3f) }
        ghostModel?.place(-2.6f, gy, World.CART_Z - 2.4f, 1f, 1f, 1f, yaw = 30f)
        val line = if (ch != null && System.currentTimeMillis() < ch.until) ch.text else ""
        if (line != speechText) {
            speechText = line
            speech?.let { root.removeChild(it); it.destroy(true) }
            speech = null
            if (line.isNotEmpty()) textPic(line, 48f)?.let { p -> speechH = 0.32f; speechW = speechH * p.aspect; speech = add(Gfx.card(p)) }
        }
        speech?.place(-2.6f + speechW * 0.15f, gy + 1.4f, World.CART_Z - 2.35f, speechW, speechH, yaw = 12f)

        // The counts board.
        val hudNow = Game.hudLine()
        if (hudNow != hudText) {
            hudText = hudNow
            runCatching {
                val b = Gfx.textBitmap(hudNow.split('\n'), 54f)
                val tex = TextureResource(b)
                hudMat?.setBaseColorTexture(tex)
                hudTex?.close(); hudTex = tex
                hudAspect = b.width.toFloat() / b.height
            }
        }
        hud?.place(-1.9f, World.TRACK_Y + 2.35f, -5.2f, 0.62f * hudAspect, 0.62f, yaw = 18f)
    }

    private fun placeScenery(cards: List<SceneryCard>, d: Double, visible: Boolean) {
        for (c in cards) {
            var u = Scenery.zOf(c.item, d)
            if (u > Scenery.PERIOD - 8) u -= Scenery.PERIOD
            val on = visible && u < 104
            c.e.show(on)
            if (!on) continue
            val inner = World.x(c.item.lane)
            val cx = if (c.item.flip) inner + c.w / 2 else inner - c.w / 2
            c.e.place(cx, World.TRACK_Y, World.z(u), if (c.item.flip) -c.w else c.w, c.h)
        }
    }

    private fun pickupArt(p: Pickup) = when (p.type) { "gem" -> GEM_ART[p.color] ?: GEM_ART["blue"]!!; "key" -> KEY_ART; else -> lanternArt(p.kind) }
    private fun pickupH(p: Pickup) = when (p.type) { "gem" -> if (p.color == "star") 0.78f else 0.72f; "key" -> 0.82f; else -> 0.94f }

    private fun renderPickups(ride: Ride, t: Double) {
        val alive = HashSet<Long>()
        val ready = ride.grabbable()
        for (p in ride.pickups) {
            alive.add(p.id)
            val v = pickups[p.id] ?: makePickup(p)?.also { pickups[p.id] = it } ?: continue
            val x = World.x(p.lane.toDouble())
            val z = World.z(p.z)
            val y = World.FLOAT_Y + (sin(t * 2.2 + p.id) * 0.06).toFloat()
            val far = ((p.z - 50) / 20).coerceIn(0.0, 1.0).toFloat()
            val s = 1f - far * 0.3f
            val isReady = p === ready && Game.save.grabHint
            if (v.spin) v.root.place(x, y, z, s, s, s, yaw = ((t * 60) % 360).toFloat())
            else v.root.place(x, y, z, v.w * s, v.h * s)
            val gs = v.h * (if (isReady) 2.1f else 1.6f) * s
            v.glow.show(!isReady); v.glowReady.show(isReady)
            (if (isReady) v.glowReady else v.glow).place(x, y + v.h / 2 - gs / 2, z - 0.03f, gs, gs)
        }
        val gone = pickups.keys.filter { it !in alive }
        for (id in gone) pickups.remove(id)?.let { v -> releasePickup(v) }
    }

    private fun makePickup(p: Pickup): PickupView? {
        val glowColor = GLOW[if (p.type == "lantern") p.kind ?: "lit" else if (p.type == "gem") p.color ?: "blue" else "key"] ?: 0x73FFD879
        val gb = glowBmp ?: return null
        val glow = runCatching { add(com.pico.spatial.core.ecs.ModelEntity(Gfx.upright, glowMat(glowColor.toLong()))) }.getOrNull() ?: return null
        val glowReady = runCatching { add(com.pico.spatial.core.ecs.ModelEntity(Gfx.upright, glowMat(0xA6FFD879))) }.getOrNull() ?: return null
        val pool = models[when (p.type) { "gem" -> "gem.glb"; "key" -> "key.glb"; else -> "lantern.glb" }]
        val m = pool?.free?.removeFirstOrNull()
        if (m != null) { m.show(true); return PickupView(m, glow, glowReady, 1f, pool.fitH, true) }
        val pic = Gfx.pic(ctx, pickupArt(p), 512) ?: return null
        val h = pickupH(p)
        if (gb.isRecycled) return null
        return PickupView(add(Gfx.card(pic)), glow, glowReady, h * pic.aspect, h, false)
    }

    private val glowMats = HashMap<Long, UnlitMaterial>()
    private fun glowMat(c: Long) = glowMats.getOrPut(c) { Gfx.material(glowBmp!!, BlendingMode.ADD, color(c)) }

    private fun releasePickup(v: PickupView) {
        for (e in listOf(v.glow, v.glowReady)) { root.removeChild(e); e.destroy(true) }
        if (v.spin) { v.root.show(false); models.values.firstOrNull { it.fitH == v.h }?.free?.add(v.root) }
        else { root.removeChild(v.root); v.root.destroy(true) }
    }

    private fun renderEffects(ride: Ride) {
        val alive = HashSet<Long>()
        for (fx in ride.effects) {
            alive.add(fx.id)
            val (e, w) = effects[fx.id] ?: makeEffect(fx)?.also { effects[fx.id] = it } ?: continue
            val k = (1 - fx.age / fx.life).toFloat().coerceIn(0f, 1f)
            val x = World.x(fx.lane.toDouble())
            if (fx.type == "spark") {
                val s = 0.2f * (0.4f + 0.6f * k)
                e.place(x + (fx.vx * fx.age * 0.9).toFloat(), World.FLOAT_Y + 0.3f - (fx.vy * fx.age * 0.9).toFloat(), World.z(1.5) + 0.05f, s, s)
            } else {
                val h = (if (fx.soft) 0.22f else 0.3f) * (0.6f + 0.4f * k)
                e.place(x, World.FLOAT_Y + 0.9f + (fx.age * 0.5).toFloat(), World.z(2.0) + 0.1f, h * w, h)
            }
        }
        val gone = effects.keys.filter { it !in alive }
        for (id in gone) effects.remove(id)?.let { (e, _) -> root.removeChild(e); e.destroy(true) }
    }

    private fun makeEffect(fx: Effect): Pair<Entity, Float>? = runCatching {
        if (fx.type == "spark") {
            val m = sparkMats[fx.color] ?: return null
            add(com.pico.spatial.core.ecs.ModelEntity(Gfx.upright, m)) to 1f
        } else {
            val p = textPic(fx.text, if (fx.soft) 44f else 60f) ?: return null
            add(Gfx.card(p)) to p.aspect
        }
    }.getOrNull()

    fun dispose() { runCatching { hudTex?.close() }; runCatching { root.destroy(true) } }
}

/** The Cart Ride Stage. */
@Composable
fun RideStage() {
    val ctx = LocalContext.current
    val scene = remember { RideScene(ctx) }
    DisposableEffect(Unit) {
        Game.stageShown(true)
        onDispose { scene.dispose(); Game.stageShown(false) }
    }
    LaunchedEffect(Unit) {
        while (isActive) {
            runCatching { scene.render(Game.ride, System.nanoTime() / 1e9) }.onFailure { Log.w("SpiritTown", "ride frame", it) }
            delay(11)
        }
    }
    SpatialView(update = { _, _ -> }) { content, _ ->
        content.addEntity(scene.root)
        // The SpatialView origin is its own centre, not the Stage origin on the floor: convert once (as Letter Town does).
        val o = scene.root.convertPositionFrom(Vector3(0f, 0f, 0f), null)
        scene.root.components.set(TransformComponent(Vector3(o.x, o.y, o.z), com.pico.spatial.core.math.EulerAngles(0f, 0f, 0f), Vector3(1f)))
        runCatching { scene.build() }.onFailure { Log.e("SpiritTown", "the 3D ride could not be built", it) }
    }
}

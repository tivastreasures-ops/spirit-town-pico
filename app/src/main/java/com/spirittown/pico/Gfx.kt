package com.spirittown.pico

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.util.Log
import com.pico.spatial.core.ecs.BoundingBox
import com.pico.spatial.core.ecs.Entity
import com.pico.spatial.core.ecs.ModelEntity
import com.pico.spatial.core.ecs.TransformComponent
import com.pico.spatial.core.ecs.resource.BlendingMode
import com.pico.spatial.core.ecs.resource.MaterialCullingMode
import com.pico.spatial.core.ecs.resource.MeshModel
import com.pico.spatial.core.ecs.resource.MeshResource
import com.pico.spatial.core.ecs.resource.TextureResource
import com.pico.spatial.core.ecs.resource.UnlitMaterial
import com.pico.spatial.core.math.Color4
import com.pico.spatial.core.math.EulerAngles
import com.pico.spatial.core.math.Vector2
import com.pico.spatial.core.math.Vector3
import com.pico.spatial.core.math.Vector4

/** A picture ready for the 3D ride: its material and its shape (width / height). */
class Pic(val material: UnlitMaterial, val aspect: Float)

/**
 * Builds the ride's 3D pieces from her flat art: every picture becomes a card (a textured quad) standing in the
 * world, like the web build's sprites. Two shapes are shared by every card: an upright one standing on its bottom
 * edge, and a flat one lying on the ground.
 */
object Gfx {
    lateinit var upright: MeshResource; private set
    lateinit var flat: MeshResource; private set
    private val pics = HashMap<String, Pic?>()

    fun init() {
        if (::upright.isInitialized) return
        upright = quad(vertical = true)
        flat = quad(vertical = false)
    }

    /** One 1 x 1 m card. Upright: x -0.5..0.5, y 0..1, facing the rider (+z). Flat: x -0.5..0.5, z -0.5..0.5, facing up. */
    private fun quad(vertical: Boolean): MeshResource {
        val pos = if (vertical) listOf(Vector3(-0.5f, 0f, 0f), Vector3(0.5f, 0f, 0f), Vector3(0.5f, 1f, 0f), Vector3(-0.5f, 1f, 0f))
        else listOf(Vector3(-0.5f, 0f, 0.5f), Vector3(0.5f, 0f, 0.5f), Vector3(0.5f, 0f, -0.5f), Vector3(-0.5f, 0f, -0.5f))
        val n = if (vertical) Vector3(0f, 0f, 1f) else Vector3(0f, 1f, 0f)
        val model = MeshModel(
            pos,
            listOf(0, 1, 2, 0, 2, 3),
            List(4) { n },
            List(4) { Vector4(1f, 0f, 0f, 1f) },
            // The top of the picture is v = 0.
            listOf(Vector2(0f, 1f), Vector2(1f, 1f), Vector2(1f, 0f), Vector2(0f, 0f)),
        )
        val box = if (vertical) BoundingBox(Vector3(-0.5f, 0f, -0.01f), Vector3(0.5f, 1f, 0.01f)) else BoundingBox(Vector3(-0.5f, -0.01f, -0.5f), Vector3(0.5f, 0.01f, 0.5f))
        return MeshResource.createWithMeshModel(model, box, if (vertical) "spirit-card" else "spirit-floor")
    }

    /** Decodes a picture no larger than maxSide pixels on its long side. */
    fun bitmap(ctx: Context, path: String, maxSide: Int): Bitmap? = runCatching {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        ctx.assets.open(path).use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val opts = BitmapFactory.Options().apply { inSampleSize = sample; inPreferredConfig = Bitmap.Config.ARGB_8888 }
        ctx.assets.open(path).use { BitmapFactory.decodeStream(it, null, opts) }
    }.onFailure { Log.w("SpiritTown", "picture $path did not load", it) }.getOrNull()

    fun material(bmp: Bitmap, blend: BlendingMode = BlendingMode.TRANSPARENT, tint: Color4? = null): UnlitMaterial {
        val m = UnlitMaterial.create(blend)
        m.setBaseColorTexture(TextureResource(bmp))
        m.setCullingMode(MaterialCullingMode.NONE)
        if (tint != null) m.setBaseColor(tint)
        return m
    }

    /** Her picture as a card material, loaded once per (path, set). */
    fun pic(ctx: Context, path: String, maxSide: Int = 1024, set: String = "", blend: BlendingMode = BlendingMode.TRANSPARENT): Pic? =
        pics.getOrPut("$set|$path") {
            val b = bitmap(ctx, path, maxSide) ?: return@getOrPut null
            runCatching { Pic(material(b, blend), b.width.toFloat() / b.height) }.onFailure { Log.w("SpiritTown", "material $path", it) }.getOrNull()
        }

    /** A soft round glow, white, tinted per use. */
    fun glowBitmap(): Bitmap {
        val s = 128
        val b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(s / 2f, s / 2f, s / 2f, intArrayOf(0xFFFFFFFF.toInt(), 0x88FFFFFF.toInt(), 0x00FFFFFF), floatArrayOf(0f, 0.35f, 1f), Shader.TileMode.CLAMP)
        }
        Canvas(b).drawCircle(s / 2f, s / 2f, s / 2f, p)
        return b
    }

    /** Text on a soft storybook plate, for words floating in the ride ("+1 Lantern!", the counts, Ghost Girl's lines). */
    fun textBitmap(lines: List<String>, size: Float = 56f, plate: Boolean = true, color: Int = 0xFFFFF6D8.toInt()): Bitmap {
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { textSize = size; typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD); this.color = color }
        val pad = size * 0.5f
        val w = (lines.maxOf { p.measureText(it) } + pad * 2).toInt().coerceAtLeast(8)
        val lh = size * 1.25f
        val h = (lh * lines.size + pad * 1.2f).toInt()
        val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(b)
        if (plate) c.drawRoundRect(RectF(0f, 0f, w.toFloat(), h.toFloat()), size * 0.6f, size * 0.6f, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = 0xCC1E1442.toInt() })
        val shadow = Paint(p).apply { this.color = 0xCC0A0520.toInt() }
        lines.forEachIndexed { i, s ->
            val y = pad * 0.6f + lh * (i + 0.8f)
            c.drawText(s, pad + 3, y + 3, shadow)
            c.drawText(s, pad, y, p)
        }
        return b
    }

    /** A card in the world. Its transform is replaced with place(). */
    fun card(pic: Pic): Entity = ModelEntity(upright, pic.material)
    fun floor(pic: Pic): Entity = ModelEntity(flat, pic.material)
}

fun Entity.place(x: Float, y: Float, z: Float, sx: Float, sy: Float, sz: Float = 1f, yaw: Float = 0f, pitch: Float = 0f) {
    hiddenScale.remove(this)
    val t = components[TransformComponent::class.java]
    if (t == null) components.set(TransformComponent(Vector3(x, y, z), EulerAngles(pitch, yaw, 0f), Vector3(sx, sy, sz)))
    else {
        t.setPosition(Vector3(x, y, z))
        t.setScaleVector(Vector3(sx, sy, sz))
        if (yaw != 0f || pitch != 0f) t.setEulerAngles(EulerAngles(pitch, yaw, 0f))
    }
}

private val hiddenScale = java.util.WeakHashMap<Entity, Vector3>()

/** Hides or shows an entity by shrinking it to nothing (its scale comes back when shown, or with the next place()). */
fun Entity.show(on: Boolean) {
    val t = components[TransformComponent::class.java] ?: run { if (!on) components.set(TransformComponent(Vector3(0f, 0f, 0f), EulerAngles(0f, 0f, 0f), Vector3(0f))); return }
    if (!on) { if (!hiddenScale.containsKey(this)) { hiddenScale[this] = t.scaleVector; t.setScaleVector(Vector3(0f)) } }
    else hiddenScale.remove(this)?.let { t.setScaleVector(it) }
}

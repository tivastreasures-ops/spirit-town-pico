package com.spirittown.pico

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pico.spatial.ui.design.Text
import kotlin.math.max
import kotlin.math.roundToInt

/** The web build's night-storybook look: deep violet panels, cream text, gold highlights. */
object Look {
    val ink = Color(0xFFFFF6D8)
    val soft = Color(0xFFE6DCFF)
    val gold = Color(0xFFFFD879)
    val panel = Color(0xCC1E1442)
    val deep = Color(0xFF140C30)
    val violet = Color(0xFF6A4BC4)
    val teal = Color(0xFF3FC6C0)
    val off = Color(0x664A3F6B)
    val lanes = listOf(Color(0xFFF0A640), Color(0xFF3FC6C0), Color(0xFFFF7FC4), Color(0xFFA77BFF))
}

/** Her pictures for the window, decoded once and kept no larger than needed. */
object Art {
    private val cache = HashMap<String, ImageBitmap?>()
    fun get(ctx: Context, path: String, maxSide: Int = 1600): ImageBitmap? = cache.getOrPut("$path@$maxSide") {
        runCatching {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            ctx.assets.open(path).use { BitmapFactory.decodeStream(it, null, bounds) }
            var s = 1
            while (max(bounds.outWidth, bounds.outHeight) / (s * 2) >= maxSide) s *= 2
            ctx.assets.open(path).use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = s; inPreferredConfig = Bitmap.Config.ARGB_8888 }) }?.asImageBitmap()
        }.getOrNull()
    }
}

/** Draws a picture to fill the area, cropped like CSS "cover". */
fun DrawScope.cover(img: ImageBitmap?, alpha: Float = 1f, zoom: Float = 1f) {
    if (img == null || alpha <= 0f) return
    val s = max(size.width / img.width, size.height / img.height) * zoom
    val w = img.width * s; val h = img.height * s
    drawImage(img, IntOffset.Zero, IntSize(img.width, img.height), IntOffset(((size.width - w) / 2).roundToInt(), ((size.height - h) / 2).roundToInt()), IntSize(w.roundToInt(), h.roundToInt()), alpha = alpha)
}

/** Draws a picture into a box (left, top, width, height). */
fun DrawScope.pic(img: ImageBitmap?, x: Float, y: Float, w: Float, h: Float, alpha: Float = 1f) {
    if (img == null || alpha <= 0f || w < 1 || h < 1) return
    drawImage(img, IntOffset.Zero, IntSize(img.width, img.height), IntOffset(x.roundToInt(), y.roundToInt()), IntSize(w.roundToInt(), h.roundToInt()), alpha = alpha.coerceIn(0f, 1f))
}

private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD); textAlign = Paint.Align.CENTER }

/** Text drawn inside a picture (canvas pixels), centred on x. */
fun DrawScope.label(text: String, x: Float, y: Float, px: Float, color: Color = Look.ink, alpha: Float = 1f, align: Paint.Align = Paint.Align.CENTER) {
    if (text.isEmpty() || alpha <= 0f) return
    drawIntoCanvas { c ->
        textPaint.textSize = px; textPaint.textAlign = align
        textPaint.color = android.graphics.Color.argb((alpha.coerceIn(0f, 1f) * 200).roundToInt(), 10, 5, 30)
        c.nativeCanvas.drawText(text, x + px * 0.06f, y + px * 0.06f, textPaint)
        textPaint.color = android.graphics.Color.argb((alpha.coerceIn(0f, 1f) * color.alpha * 255).roundToInt(), (color.red * 255).roundToInt(), (color.green * 255).roundToInt(), (color.blue * 255).roundToInt())
        c.nativeCanvas.drawText(text, x, y, textPaint)
    }
}

@Composable
fun Txt(text: String, size: TextUnit = 22.sp, color: Color = Look.ink, modifier: Modifier = Modifier) =
    Text(text, color = color, fontSize = size, modifier = modifier)

/**
 * A menu button on her gold plate (assets/ui/button-plate.png). Works with a controller ray and trigger, a hand
 * pinch or a finger poke; the id lets the PICO test tools press it by name.
 */
@Composable
fun Plate(label: String, id: String, width: Dp = 360.dp, enabled: Boolean = true, glow: Boolean = false, small: Boolean = false, onClick: () -> Unit) {
    val ctx = LocalContext.current
    val img = Art.get(ctx, "ui/button-plate.png", 900)
    Box(
        Modifier
            .semantics { contentDescription = id }
            .width(width)
            .size(width, if (small) 64.dp else 84.dp)
            .drawBehind {
                if (glow) drawCircle(Look.gold.copy(alpha = 0.28f), radius = size.width * 0.45f, center = Offset(size.width / 2, size.height / 2))
                if (img != null) pic(img, 0f, 0f, size.width, size.height, if (enabled) 1f else 0.45f)
                else drawRect(Look.violet)
            }
            .clickable(enabled = enabled) { onClick() },
        contentAlignment = Alignment.Center,
    ) { Txt(label, if (small) 20.sp else 24.sp, if (enabled) Color(0xFF3A2410) else Color(0x993A2410)) }
}

/** A plain pill button, for rows of choices. */
@Composable
fun Pill(label: String, id: String, picked: Boolean = false, enabled: Boolean = true, color: Color = Look.violet, onClick: () -> Unit) {
    Text(
        label,
        color = if (enabled) Look.ink else Look.soft.copy(alpha = 0.5f),
        fontSize = 20.sp,
        modifier = Modifier
            .semantics { contentDescription = id }
            .background(if (picked) Look.teal else if (enabled) color else Look.off, RoundedCornerShape(18.dp))
            .clickable(enabled = enabled) { onClick() }
            .padding(horizontal = 20.dp, vertical = 10.dp),
    )
}

@Composable
fun Panel(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Column(modifier.background(Look.panel, RoundedCornerShape(24.dp)).padding(22.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) { content() }
}

@Composable
fun Across(gap: Dp = 12.dp, content: @Composable () -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(gap), verticalAlignment = Alignment.CenterVertically) { content() }
}

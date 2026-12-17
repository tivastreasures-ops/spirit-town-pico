package com.spirittown.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/**
 * Everything saved on the headset: the collection (source-web inventory.js), the station unlock and first-run
 * flags (unlock.js), which story chapters were seen (story.js) and the settings.
 */
@Serializable
data class SaveData(
    var v: Int = 1,
    var lantern: Int = 0,
    var key: Int = 0,
    val gem: MutableMap<String, Int> = mutableMapOf("blue" to 0, "gold" to 0, "pink" to 0, "purple" to 0, "star" to 0),
    var unlocked: Boolean = false,
    var cartDone: Boolean = false,
    var quickDone: Boolean = false,
    var introSeen: Boolean = false,
    val storySeen: MutableSet<String> = mutableSetOf(),
    var music: Boolean = true,
    var sounds: Boolean = true,
    var rideMusic: Boolean = false,
    var grabHint: Boolean = true,
) {
    val gemTotal get() = Inventory.COLORS.sumOf { gem[it] ?: 0 }

    fun add(type: String, color: String? = null) {
        when (type) {
            "gem" -> if (color != null && color in Inventory.COLORS) gem[color] = (gem[color] ?: 0) + 1
            "lantern" -> lantern++
            "key" -> key++
        }
    }

    /** Settings > Clear saved items: the collection, the station unlock and the story chapters (settings stay). */
    fun clearProgress() {
        lantern = 0; key = 0
        Inventory.COLORS.forEach { gem[it] = 0 }
        unlocked = false; cartDone = false; quickDone = false
        storySeen.clear()
    }
}

object Inventory {
    val COLORS = listOf("blue", "gold", "pink", "purple", "star")
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    fun encode(s: SaveData): String = json.encodeToString(SaveData.serializer(), s)

    /** Anything that is not a valid save becomes a fresh one, so the game always starts. */
    fun decode(text: String?): SaveData = runCatching {
        val s = json.decodeFromString(SaveData.serializer(), text ?: return SaveData())
        if (s.v != 1) SaveData() else s.apply {
            lantern = lantern.coerceAtLeast(0); key = key.coerceAtLeast(0)
            COLORS.forEach { gem[it] = (gem[it] ?: 0).coerceAtLeast(0) }
            gem.keys.retainAll(COLORS.toSet())
        }
    }.getOrElse { SaveData() }
}

/** Station unlock rules (unlock.js): stars are the rare star gems; "gems" are the other four colours. */
object Unlock {
    data class Progress(val kind: String, val have: Int, val need: Int)

    fun counts(s: SaveData): Map<String, Int> {
        val star = s.gem["star"] ?: 0
        return mapOf("lantern" to s.lantern, "gem" to s.gemTotal - star, "key" to s.key, "star" to star)
    }

    fun reached(s: SaveData, need: Map<String, Int> = Cfg.unlock): Boolean {
        val c = counts(s)
        return listOf("lantern", "gem", "key", "star").all { (c[it] ?: 0) >= (need[it] ?: 0) }
    }

    /** The station lights up once BOTH first rides are played and the totals are reached. */
    fun ready(s: SaveData, need: Map<String, Int> = Cfg.unlock) = s.cartDone && s.quickDone && reached(s, need)

    fun progress(s: SaveData, need: Map<String, Int> = Cfg.unlock): List<Progress> {
        val c = counts(s)
        return listOf("lantern", "gem", "key", "star").map { Progress(it, minOf(c[it] ?: 0, need[it] ?: 0), need[it] ?: 0) }
    }
}

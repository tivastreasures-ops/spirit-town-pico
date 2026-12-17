plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.compose.compiler)
}

// Her art, music, voices and sound effects ship straight from the repo's assets/ folder (no copies in git).
// Only what the PICO app uses is packed, so the APK stays small: no reference sheets, source files, MIDI or videos.
val gameAssets = layout.buildDirectory.dir("game-assets")
val packGameAssets by tasks.registering(Sync::class) {
    from(rootProject.file("assets")) {
        include(
            "track-world/*.png",
            "track-world/librarian-v2/cat-rear-sit.png",
            "track-world/tunnel/layers/tunnel-entrance.png",
            "track-world/tunnel/layers/tunnel-exit.png",
            "track-world/tunnel/pieces/cavewall-*.png",
            "track-world/tunnel/pieces/cave-ceiling-strip.png",
            "track-world/tunnel/pieces/cave-crystal.png",
            "track-world/tunnel/pieces/cave-lantern-bracket.png",
            "track-world/tunnel/pieces/waterfall.png",
            "track-world/tunnel/pieces/waterfall-splash.png",
            "track-world/tunnel/pieces/cliff-*.png",
            "track-world/tunnel/pieces/tree-moon.png",
            "track/*.jpg",
            "backgrounds/*.png",
            "lanterns/*.png",
            "gems/*.png",
            "props/gems/key.png",
            "props/ui/*.png",
            "approved-2026-11-29/cart/cart-rear-empty.png",
            "temp/spirit-town-sprites/ghost-girl-conductor/conductor-welcome.png",
            "temp/spirit-town-sprites/ghost-girl-conductor/conductor-excited.png",
            "music/main-theme/*.mp3",
            "music/the_entertainer/*.mp3",
            "music/maple_leaf_rag/*.mp3",
            "music/frog_legs_rag/*.mp3",
            "sfx/*.mp3",
            "voice/*.mp3",
            "storybook/page-*.jpg",
            "tutorial/still_*.jpg",
            "station/*.png",
            "characters/first-visitor/first-visitor.png",
            "characters/ghost-girl/*.png",
            "ui/*.png",
            "ui/*.jpg",
            "rhythm-ride/*.png",
            "rhythm-ride/tiles/*.png",
            // Tripo (or any) 3D models dropped into assets/models/ replace the matching flat picture in the ride.
            "models/**",
        )
        exclude("ui/logo-original.png", "ui/button-plate-original.png")
    }
    into(gameAssets)
}

android {
    namespace = "com.spirittown.pico"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.spirittown.pico"
        minSdk = 35
        targetSdk = 35
        versionCode = 2
        versionName = "2.0-native"
        ndk { abiFilters.add("arm64-v8a") }
    }

    sourceSets {
        getByName("main") { assets.srcDirs(gameAssets) }
    }

    androidResources {
        // Songs, voices and models play straight from the APK.
        noCompress += listOf("mp3", "glb")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Signed with the debug key so the contest APK installs on the emulator without extra setup.
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    kotlinOptions { jvmTarget = "11" }
    buildFeatures { compose = true }
    lint { checkReleaseBuilds = false; abortOnError = false }
}

// Every task that reads the assets waits for them to be packed.
tasks.configureEach {
    if (name != packGameAssets.name && (name.contains("Assets", ignoreCase = true) || name.contains("lint", ignoreCase = true))) {
        dependsOn(packGameAssets)
    }
}

dependencies {
    implementation("com.spirittown:core:1.0")
    implementation(libs.androidx.core.ktx)
    implementation(platform(libs.spatial.bom))
    implementation(libs.spatial.core)
    implementation(libs.spatial.ui.platform)
    implementation(libs.spatial.ui.foundation)
    implementation(libs.spatial.ui.design)
    implementation(libs.spatial.ui.sense)
    implementation(libs.spatial.ui.tracking)
    implementation(libs.androidx.ui.tooling)
    implementation(libs.androidx.annotation)
    implementation(libs.androidx.appcompat)
}

configurations.all {
    resolutionStrategy {
        // The PICO Spatial UI libraries bring their own Compose UI and foundation.
        exclude("androidx.compose.ui", "ui")
        exclude("androidx.compose.ui", "ui-graphics")
        exclude("androidx.compose.ui", "ui-text")
        exclude("androidx.compose.foundation", "foundation")
    }
}

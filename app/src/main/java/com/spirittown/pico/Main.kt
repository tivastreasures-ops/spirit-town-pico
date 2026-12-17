package com.spirittown.pico

import com.pico.spatial.ui.design.PicoTheme
import com.pico.spatial.ui.foundation.dsl.DefaultWindowContainer
import com.pico.spatial.ui.foundation.dsl.SpatialAppScope
import com.pico.spatial.ui.foundation.dsl.Stage

/** Spirit Town on PICO: the game window, and the Cart Ride as a 3D Stage around the player. */
fun mainApp(scope: SpatialAppScope) =
    with(scope) {
        DefaultWindowContainer {
            PicoTheme { GameWindow() }
        }
        Stage(RIDE_STAGE_ID) { RideStage() }
    }

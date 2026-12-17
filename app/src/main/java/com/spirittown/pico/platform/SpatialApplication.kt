package com.spirittown.pico.platform

import android.app.Application
import com.spirittown.pico.Game
import com.spirittown.pico.mainApp
import com.pico.spatial.ui.foundation.dsl.launch

class SpatialApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        Game.init(this)
        launch(::mainApp)
    }
}

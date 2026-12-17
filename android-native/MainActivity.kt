package com.harriskumar.jarvis.dex

import android.os.Bundle
import com.getcapacitor.BridgeActivity

/**
 * Main Capacitor BridgeActivity for Jarvis DeX Android APK.
 * Registers JarvisMediaRouterPlugin for native TV discovery & screen mirroring.
 */
class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(JarvisMediaRouterPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}

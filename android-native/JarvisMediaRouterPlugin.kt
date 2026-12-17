package com.harriskumar.jarvis.dex

import android.content.Context
import android.content.Intent
import android.hardware.display.DisplayManager
import android.provider.Settings
import android.view.Display
import androidx.mediarouter.media.MediaControlIntent
import androidx.mediarouter.media.MediaRouteSelector
import androidx.mediarouter.media.MediaRouter
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject

/**
 * Native Android MediaRouter + DisplayManager Bridge for Jarvis DeX.
 *
 * Exposes `Capacitor.Plugins.JarvisMediaRouter` to `src/services/tvMirroringBridge.ts`:
 *  - discoverMediaRoutes(): discovers Android MediaRouter routes & Wireless Displays (Miracast / Cast)
 *  - startScreenMirroring(deviceId): selects MediaRouter route or opens Android Cast/Screen Mirroring
 *  - stopScreenMirroring(deviceId): unselects active MediaRouter route cleanly
 */
@CapacitorPlugin(name = "JarvisMediaRouter")
class JarvisMediaRouterPlugin : Plugin() {

    private var mediaRouter: MediaRouter? = null
    private var displayManager: DisplayManager? = null
    private val discoveredRoutes = mutableMapOf<String, MediaRouter.RouteInfo>()

    private val routeSelector: MediaRouteSelector by lazy {
        MediaRouteSelector.Builder()
            .addControlCategory(MediaControlIntent.CATEGORY_LIVE_VIDEO)
            .addControlCategory(MediaControlIntent.CATEGORY_REMOTE_PLAYBACK)
            .build()
    }

    private val routerCallback = object : MediaRouter.Callback() {
        override fun onRouteAdded(router: MediaRouter, route: MediaRouter.RouteInfo) {
            if (!route.isDefault) {
                discoveredRoutes[route.id] = route
            }
        }

        override fun onRouteRemoved(router: MediaRouter, route: MediaRouter.RouteInfo) {
            discoveredRoutes.remove(route.id)
        }
    }

    override fun load() {
        super.load()
        mediaRouter = MediaRouter.getInstance(context)
        displayManager = context.getSystemService(Context.DISPLAY_SERVICE) as? DisplayManager
        mediaRouter?.addCallback(
            routeSelector,
            routerCallback,
            MediaRouter.CALLBACK_FLAG_REQUEST_DISCOVERY
        )
    }

    override fun handleOnDestroy() {
        mediaRouter?.removeCallback(routerCallback)
        discoveredRoutes.clear()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun discoverMediaRoutes(call: PluginCall) {
        val routesJson = JSONArray()

        // 1. Android MediaRouter routes (Chromecast / Android TV / Miracast presentation displays)
        mediaRouter?.routes?.forEach { route ->
            if (!route.isDefault && route.isEnabled) {
                discoveredRoutes[route.id] = route
                routesJson.put(
                    JSONObject().apply {
                        put("id", route.id)
                        put("name", route.name)
                        put("model", route.description ?: "Android MediaRouter Display")
                        put("protocol", "android_mediarouter")
                        put("resolution", "Auto")
                        put("isPreviewFallback", false)
                    }
                )
            }
        }

        // 2. Android DisplayManager external / wireless displays (Samsung Smart View / Miracast)
        displayManager?.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)?.forEach { display: Display ->
            val mode = display.mode
            routesJson.put(
                JSONObject().apply {
                    put("id", "display-${display.displayId}")
                    put("name", display.name ?: "Wireless Display")
                    put("model", "Android Presentation Display")
                    put("protocol", "wireless_display")
                    put("resolution", "${mode.physicalWidth} × ${mode.physicalHeight}")
                    put("isPreviewFallback", false)
                }
            )
        }

        val ret = JSObject()
        ret.put("devices", routesJson.toString())
        call.resolve(ret)
    }

    @PluginMethod
    fun startScreenMirroring(call: PluginCall) {
        val deviceId = call.getString("deviceId")
        val targetRoute = if (deviceId != null) discoveredRoutes[deviceId] else null

        if (targetRoute != null) {
            bridge.executeOnMainThread {
                targetRoute.select()
            }
            call.resolve(JSObject().put("connected", true))
            return
        }

        // Fallback to native Android Cast / Wireless Display picker when selecting external TV
        try {
            val castIntent = Intent(Settings.ACTION_CAST_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(castIntent)
            call.resolve(JSObject().put("connected", true))
        } catch (ex: Exception) {
            call.reject("Unable to launch Android Cast settings: ${ex.message}")
        }
    }

    @PluginMethod
    fun stopScreenMirroring(call: PluginCall) {
        bridge.executeOnMainThread {
            mediaRouter?.unselect(MediaRouter.UNSELECT_REASON_DISCONNECTED)
        }
        call.resolve(JSObject().put("disconnected", true))
    }
}

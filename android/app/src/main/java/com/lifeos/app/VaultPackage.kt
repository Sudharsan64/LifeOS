package com.lifeos.app

import android.view.WindowManager
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

class VaultPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext) = listOf(Vault(context))
    override fun createViewManagers(context: ReactApplicationContext) = emptyList<ViewManager<*, *>>()
}

// Never fall back to a plaintext store if the keystore is unavailable.
class Vault(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "LifeVault"
    private val prefs by lazy {
        val master = MasterKey.Builder(context, "lifeos-v1")
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build()
        EncryptedSharedPreferences.create(context, "lifeos_v1", master,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    }

    @ReactMethod fun getItem(key: String, promise: Promise) {
        try { promise.resolve(prefs.getString(key, null)) }
        catch (e: Exception) { promise.reject("READ", e) }
    }

    @ReactMethod fun setItem(key: String, value: String?, promise: Promise) {
        try {
            check(prefs.edit().putString(key, value).commit())
            promise.resolve(null)
        } catch (e: Exception) { promise.reject("WRITE", e) }
    }

    @ReactMethod fun secureScreen(enabled: Boolean) {
        val activity = currentActivity ?: return
        activity.runOnUiThread {
            val flag = WindowManager.LayoutParams.FLAG_SECURE
            if (enabled) activity.window.addFlags(flag) else activity.window.clearFlags(flag)
        }
    }
}

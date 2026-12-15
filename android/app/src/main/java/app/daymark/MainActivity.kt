package app.daymark

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Build
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebChromeClient
import android.webkit.ValueCallback
import android.net.Uri

@Suppress("DEPRECATION")
class MainActivity : Activity() {
    private lateinit var web: WebView
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val appearance = runCatching { org.json.JSONObject(Workspace.read(this) ?: "{}").optString("appearance", "light") }.getOrDefault("light")
        applyAppearance(appearance)
        web = WebView(this)
        web.isFocusable = true
        web.isFocusableInTouchMode = true
        web.requestFocus(View.FOCUS_DOWN)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        web.settings.allowContentAccess = false
        web.settings.setSupportZoom(false)
        web.settings.builtInZoomControls = false
        web.settings.displayZoomControls = false
        web.settings.useWideViewPort = false
        web.settings.loadWithOverviewMode = false
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView?, callback: ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = callback
                val intent = params?.createIntent() ?: return false
                return try { startActivityForResult(intent, FILE_CHOOSER_REQUEST); true }
                catch (_: Exception) { fileChooserCallback = null; false }
            }
        }
        web.addJavascriptInterface(DaymarkBridge(this), "DaymarkBridge")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 3101)
        }
        web.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) { syncIntoPage() }
        }
        val container = android.widget.FrameLayout(this).apply {
            addView(web, android.widget.FrameLayout.LayoutParams(
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT,
                android.widget.FrameLayout.LayoutParams.MATCH_PARENT
            ))
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            container.setOnApplyWindowInsetsListener { v, insets ->
                val bars = insets.getInsets(WindowInsets.Type.systemBars())
                val ime = insets.getInsets(WindowInsets.Type.ime())
                v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
                WindowInsets.CONSUMED
            }
        } else {
            @Suppress("DEPRECATION")
            run { window.decorView.systemUiVisibility = 0 }
        }
        setContentView(container)
        container.requestApplyInsets()
        web.loadUrl("file:///android_asset/www/index.html")
    }
    private fun syncIntoPage() {
        val saved = Workspace.read(this) ?: "null"
        web.evaluateJavascript("window.applyNativeState && window.applyNativeState(${org.json.JSONObject.quote(saved)})", null)
        if (intent.getBooleanExtra("daymark_new_task", false)) {
            intent.removeExtra("daymark_new_task")
            web.evaluateJavascript("window.openDaymarkNewTask && window.openDaymarkNewTask()", null)
        }
        intent.getStringExtra("daymark_task_id")?.let { id ->
            intent.removeExtra("daymark_task_id")
            web.evaluateJavascript("window.openDaymarkTask && window.openDaymarkTask(${org.json.JSONObject.quote(id)})", null)
        }
        intent.getStringExtra("daymark_page")?.let { page ->
            intent.removeExtra("daymark_page")
            web.evaluateJavascript("window.openDaymarkPage && window.openDaymarkPage(${org.json.JSONObject.quote(page)})", null)
        }
    }
    fun applyAppearance(appearance: String) {
        val dark = appearance == "dark"
        val barColor = if (dark) Color.rgb(13, 15, 20) else Color.rgb(245, 246, 250)
        window.statusBarColor = barColor
        window.navigationBarColor = barColor
        window.setBackgroundDrawable(ColorDrawable(barColor))
        window.decorView.systemUiVisibility = if (dark) 0 else android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
    }
    override fun onResume() { super.onResume(); if (::web.isInitialized) syncIntoPage() }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); if (::web.isInitialized) syncIntoPage() }
    override fun onBackPressed() { if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed() }
    @Deprecated("Deprecated by Android; WebView's chooser callback still uses this activity result path.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == FILE_CHOOSER_REQUEST) {
            fileChooserCallback?.onReceiveValue(if (resultCode == RESULT_OK) WebChromeClient.FileChooserParams.parseResult(resultCode, data) else null)
            fileChooserCallback = null
        }
    }
    companion object { private const val FILE_CHOOSER_REQUEST = 4207 }
}

class DaymarkBridge(private val context: Context) {
    @JavascriptInterface fun saveWorkspace(json: String) { Workspace.write(context, json) }
    @JavascriptInterface fun loadWorkspace(): String = Workspace.read(context) ?: ""
    @JavascriptInterface fun setAppearance(value: String) {
        if (context is MainActivity) context.runOnUiThread { context.applyAppearance(value) }
    }
    @JavascriptInterface fun haptic(kind: String) {
        if (context is MainActivity) context.runOnUiThread {
            val flag = when (kind) {
                "confirm" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) android.view.HapticFeedbackConstants.CONFIRM else android.view.HapticFeedbackConstants.VIRTUAL_KEY
                else -> android.view.HapticFeedbackConstants.CLOCK_TICK
            }
            context.window.decorView.performHapticFeedback(flag)
        }
    }
}

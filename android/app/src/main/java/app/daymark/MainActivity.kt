package app.daymark

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Build
import android.content.pm.PackageManager
import android.graphics.Color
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
        window.statusBarColor = Color.rgb(245, 246, 250)
        window.navigationBarColor = Color.rgb(245, 246, 250)
        window.decorView.systemUiVisibility = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        web.settings.allowContentAccess = false
        web.settings.setSupportZoom(false)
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
        web.setOnApplyWindowInsetsListener { view, insets ->
            view.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop, insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
            insets
        }
        setContentView(web)
        web.requestApplyInsets()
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
}

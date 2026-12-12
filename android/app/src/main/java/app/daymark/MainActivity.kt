package app.daymark

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
    private lateinit var web: WebView
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        web.settings.allowContentAccess = false
        web.addJavascriptInterface(DaymarkBridge(this), "DaymarkBridge")
        web.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) { syncIntoPage() }
        }
        setContentView(web)
        web.loadUrl("file:///android_asset/www/index.html")
    }
    private fun syncIntoPage() {
        val saved = Workspace.read(this) ?: "null"
        web.evaluateJavascript("window.applyNativeState && window.applyNativeState(${org.json.JSONObject.quote(saved)})", null)
        if (intent.getBooleanExtra("daymark_new_task", false)) {
            intent.removeExtra("daymark_new_task")
            web.evaluateJavascript("window.openDaymarkNewTask && window.openDaymarkNewTask()", null)
        }
    }
    override fun onResume() { super.onResume(); if (::web.isInitialized) syncIntoPage() }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); if (::web.isInitialized) syncIntoPage() }
    override fun onBackPressed() { if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed() }
}

class DaymarkBridge(private val context: Context) {
    @JavascriptInterface fun saveWorkspace(json: String) { Workspace.write(context, json) }
    @JavascriptInterface fun loadWorkspace(): String = Workspace.read(context) ?: ""
}

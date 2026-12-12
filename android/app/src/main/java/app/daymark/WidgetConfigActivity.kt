package app.daymark

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup

class WidgetConfigActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)
        widgetId = intent.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val spaces = mutableListOf("Today", "Inbox")
        runCatching { org.json.JSONObject(Workspace.read(this) ?: "{}").optJSONArray("lists")?.let { a -> for (i in 0 until a.length()) a.optJSONObject(i)?.optString("name")?.takeIf(String::isNotBlank)?.let(spaces::add) } }
        val group = RadioGroup(this).apply { orientation = RadioGroup.VERTICAL; setPadding(28, 22, 28, 12) }
        spaces.forEachIndexed { i, name -> group.addView(RadioButton(this).apply { text = name; id = 100 + i; if (i == 0) isChecked = true }) }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(group); addView(Button(this@WidgetConfigActivity).apply { text = "Add widget"; setOnClickListener { val name = spaces.getOrElse(group.checkedRadioButtonId - 100) { "Today" }; Workspace.prefs(this@WidgetConfigActivity).edit().putString("widget_$widgetId", name).apply(); TasksWidgetProvider.updateOne(this@WidgetConfigActivity, widgetId); setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)); finish() } }) }
        setContentView(root)
    }
}

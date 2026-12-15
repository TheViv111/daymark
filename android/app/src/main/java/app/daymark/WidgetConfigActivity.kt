package app.daymark

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView

class WidgetConfigActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)
        widgetId = intent.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val existing = WidgetConfigHelper.load(this, widgetId)
        val currentScope = existing.scope.ifBlank { Workspace.prefs(this).getString("widget_$widgetId", "Today") ?: "Today" }
        val spaces = mutableListOf("Today", "Inbox")
        runCatching { org.json.JSONObject(Workspace.read(this) ?: "{}").optJSONArray("lists")?.let { a -> for (i in 0 until a.length()) a.optJSONObject(i)?.optString("name")?.takeIf(String::isNotBlank)?.let(spaces::add) } }
        val group = RadioGroup(this).apply { orientation = RadioGroup.VERTICAL; setPadding(28, 22, 28, 12) }
        spaces.forEachIndexed { i, name -> group.addView(RadioButton(this).apply { text = name; id = 100 + i; isChecked = name == currentScope || (i == 0 && currentScope !in spaces) }) }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(group) }
        val readAppearance = WidgetConfigHelper.buildAppearanceSection(this, root, existing, includeTaskOptions = true)
        root.addView(Button(this).apply {
            text = "Save widget"
            setOnClickListener {
                val name = spaces.getOrElse(group.checkedRadioButtonId - 100) { "Today" }
                val cfg = readAppearance().copy(scope = name)
                Workspace.prefs(this@WidgetConfigActivity).edit().putString("widget_$widgetId", name).apply()
                WidgetConfigHelper.save(this@WidgetConfigActivity, widgetId, cfg)
                TasksWidgetProvider.updateOne(this@WidgetConfigActivity, widgetId)
                setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
                finish()
            }
        })
        setContentView(ScrollView(this).apply { addView(root) })
    }
}

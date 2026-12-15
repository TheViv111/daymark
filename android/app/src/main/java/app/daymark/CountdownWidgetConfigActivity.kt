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

class CountdownWidgetConfigActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)
        widgetId = intent.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val existing = WidgetConfigHelper.load(this, widgetId)
        val currentName = existing.scope.ifBlank { Workspace.prefs(this).getString("widget_countdown_$widgetId", "") ?: "" }
        val group = RadioGroup(this).apply { orientation = RadioGroup.VERTICAL; setPadding(28, 22, 28, 12) }
        runCatching {
            org.json.JSONObject(Workspace.read(this) ?: "{}").optJSONArray("countdowns")?.let { a ->
                for (i in 0 until a.length()) {
                    a.optJSONObject(i)?.optString("name")?.takeIf(String::isNotBlank)?.let { name ->
                        group.addView(RadioButton(this@CountdownWidgetConfigActivity).apply {
                            text = name
                            id = 200 + i
                            isChecked = name == currentName || (currentName.isBlank() && i == 0)
                        })
                    }
                }
            }
        }
        if (group.childCount == 0) group.addView(RadioButton(this).apply { text = "No countdowns yet"; id = 100; isChecked = true })
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(group) }
        val readAppearance = WidgetConfigHelper.buildAppearanceSection(this, root, existing)
        root.addView(Button(this).apply {
            text = "Save widget"
            setOnClickListener {
                val name = if (group.checkedRadioButtonId >= 200) (group.findViewById<RadioButton>(group.checkedRadioButtonId)?.text?.toString() ?: "") else ""
                val cfg = readAppearance().copy(scope = name)
                Workspace.prefs(this@CountdownWidgetConfigActivity).edit().putString("widget_countdown_$widgetId", name).apply()
                WidgetConfigHelper.save(this@CountdownWidgetConfigActivity, widgetId, cfg)
                PlanningWidgets.CountdownWidgetProvider.updateOne(this@CountdownWidgetConfigActivity, widgetId)
                setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
                finish()
            }
        })
        setContentView(ScrollView(this).apply { addView(root) })
    }
}

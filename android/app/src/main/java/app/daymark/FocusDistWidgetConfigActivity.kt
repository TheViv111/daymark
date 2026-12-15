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

class FocusDistWidgetConfigActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)
        widgetId = intent.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val existing = WidgetConfigHelper.load(this, widgetId)
        val currentScope = existing.scope.ifBlank { Workspace.prefs(this).getString("widget_focus_dist_$widgetId", "week") ?: "week" }
        val scopes = listOf("all" to "All time", "week" to "This week", "month" to "Last 30 days")
        val group = RadioGroup(this).apply { orientation = RadioGroup.VERTICAL; setPadding(28, 22, 28, 12) }
        scopes.forEachIndexed { i, (k, label) ->
            group.addView(RadioButton(this).apply { text = label; id = 100 + i; isChecked = k == currentScope || (i == 0 && scopes.none { it.first == currentScope }) })
        }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(group) }
        val readAppearance = WidgetConfigHelper.buildAppearanceSection(this, root, existing)
        root.addView(Button(this).apply {
            text = "Save widget"
            setOnClickListener {
                val scope = scopes.getOrElse(group.checkedRadioButtonId - 100) { "week" to "This week" }.first
                val cfg = readAppearance().copy(scope = scope)
                Workspace.prefs(this@FocusDistWidgetConfigActivity).edit().putString("widget_focus_dist_$widgetId", scope).apply()
                WidgetConfigHelper.save(this@FocusDistWidgetConfigActivity, widgetId, cfg)
                PlanningWidgets.FocusDistWidgetProvider.updateOne(this@FocusDistWidgetConfigActivity, widgetId)
                setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
                finish()
            }
        })
        setContentView(ScrollView(this).apply { addView(root) })
    }
}

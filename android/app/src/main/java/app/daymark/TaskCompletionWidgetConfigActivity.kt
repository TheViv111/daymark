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

class TaskCompletionWidgetConfigActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)
        widgetId = intent.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val existing = WidgetConfigHelper.load(this, widgetId)
        val currentScope = existing.scope.ifBlank { Workspace.prefs(this).getString("widget_completion_$widgetId", "all") ?: "all" }
        val scopes = listOf("all" to "All lists", "today" to "Today", "inbox" to "Inbox")
        val group = RadioGroup(this).apply { orientation = RadioGroup.VERTICAL; setPadding(28, 22, 28, 12) }
        scopes.forEachIndexed { i, (k, label) ->
            group.addView(RadioButton(this).apply { text = label; id = 100 + i; isChecked = k == currentScope || (i == 0 && scopes.none { it.first == currentScope }) })
        }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(group) }
        val readAppearance = WidgetConfigHelper.buildAppearanceSection(this, root, existing)
        root.addView(Button(this).apply {
            text = "Save widget"
            setOnClickListener {
                val scope = scopes.getOrElse(group.checkedRadioButtonId - 100) { "all" to "All lists" }.first
                val cfg = readAppearance().copy(scope = scope)
                Workspace.prefs(this@TaskCompletionWidgetConfigActivity).edit().putString("widget_completion_$widgetId", scope).apply()
                WidgetConfigHelper.save(this@TaskCompletionWidgetConfigActivity, widgetId, cfg)
                PlanningWidgets.TaskCompletionWidgetProvider.updateOne(this@TaskCompletionWidgetConfigActivity, widgetId)
                setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
                finish()
            }
        })
        setContentView(ScrollView(this).apply { addView(root) })
    }
}

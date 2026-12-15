package app.daymark

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import org.json.JSONObject
import java.time.LocalDate

class TasksWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateOne(context, it) }
    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle) = updateOne(context, id)
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_TOGGLE) Workspace.updateTask(context, intent.getStringExtra("task_id") ?: return)
    }
    companion object {
        const val ACTION_TOGGLE = "app.daymark.TOGGLE_TASK"
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            manager.getAppWidgetIds(ComponentName(context, TasksWidgetProvider::class.java)).forEach { updateOne(context, it) }
        }
        fun updateOne(context: Context, id: Int) {
            val manager = AppWidgetManager.getInstance(context)
            val cfg = WidgetConfigHelper.load(context, id)
            val scope = cfg.scope.ifBlank { Workspace.prefs(context).getString("widget_$id", "Today") ?: "Today" }
            val data = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject())
            val theme = WidgetConfigHelper.resolveTheme(context, data, cfg)
            val bp = WidgetConfigHelper.breakpoint(context, manager, id)
            val views = RemoteViews(context.packageName, R.layout.widget_tasks)
            views.setTextViewText(R.id.widget_title, if (bp == "compact") scope.take(12) else scope)
            views.setInt(R.id.tasks_root, "setBackgroundColor", theme.surfaceColor)
            views.setTextColor(R.id.widget_title, theme.accentColor)
            views.setInt(R.id.widget_add, "setBackgroundResource", PlanningWidgets.actionBackground(theme.accentName))
            val add = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_new_task", true)
            views.setOnClickPendingIntent(R.id.widget_add, PendingIntent.getActivity(context, id + 6000, add, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            val service = Intent(context, TasksRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://tasks/$id"))
            views.setRemoteAdapter(R.id.task_list, service)
            val template = Intent(context, TasksWidgetProvider::class.java).setAction(ACTION_TOGGLE)
            views.setPendingIntentTemplate(R.id.task_list, PendingIntent.getBroadcast(context, id + 7000, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE))
            manager.updateAppWidget(id, views)
            manager.notifyAppWidgetViewDataChanged(id, R.id.task_list)
        }
    }
}

class TasksRemoteViewsService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent) = TaskRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))
}

class TaskRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
    private var rows: List<Triple<String, String, Boolean>> = emptyList()
    override fun onCreate() = Unit
    override fun onDataSetChanged() {
        val cfg = WidgetConfigHelper.load(context, widgetId)
        val scope = cfg.scope.ifBlank { Workspace.prefs(context).getString("widget_$widgetId", "Today") ?: "Today" }
        val tasks = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("tasks") }.getOrNull()
        val found = mutableListOf<Triple<String, String, Boolean>>()
        val td = LocalDate.now().toString()
        if (tasks != null) {
            for (i in 0 until tasks.length()) {
                val t = tasks.optJSONObject(i) ?: continue
                if (t.optString("deletedAt").isNotBlank() || t.optString("type") == "note") continue
                val done = t.optBoolean("done")
                if (done && !cfg.showCompleted) continue
                val due = t.optString("due")
                val matches = when (scope) {
                    "Inbox" -> due.isBlank()
                    "Today" -> due.isNotBlank() && due <= td
                    else -> t.optString("list") == scope
                }
                if (matches) found.add(Triple(t.optString("id"), t.optString("title"), done))
                if (found.size >= cfg.taskLimit) break
            }
        }
        rows = found.ifEmpty { listOf(Triple("", "All clear. Add a task", false)) }
    }
    override fun getCount() = rows.size
    override fun getViewAt(position: Int): RemoteViews? {
        val row = rows.getOrNull(position) ?: return null
        val cfg = WidgetConfigHelper.load(context, widgetId)
        val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject())
        val theme = WidgetConfigHelper.resolveTheme(context, root, cfg)
        return RemoteViews(context.packageName, R.layout.widget_task_row).apply {
            setTextColor(R.id.task_item, theme.bodyColor)
            val mark = if (row.third) "✓" else "○"
            setTextViewText(R.id.task_item, "$mark  ${row.second}")
            if (cfg.density == "compact") setFloat(R.id.task_item, "setTextSize", 12f) else setFloat(R.id.task_item, "setTextSize", 14f)
            if (row.first.isNotEmpty()) setOnClickFillInIntent(R.id.task_item, Intent().putExtra("task_id", row.first))
        }
    }
    override fun getLoadingView(): RemoteViews? = null
    override fun getViewTypeCount() = 1
    override fun getItemId(position: Int) = rows.getOrNull(position)?.first?.hashCode()?.toLong() ?: position.toLong()
    override fun hasStableIds() = true
    override fun onDestroy() = Unit
}

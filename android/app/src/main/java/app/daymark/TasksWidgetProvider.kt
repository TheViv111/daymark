package app.daymark

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject

class TasksWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateOne(context, it) }
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_TOGGLE) Workspace.updateTask(context, intent.getStringExtra("task_id") ?: return)
    }
    companion object {
        const val ACTION_TOGGLE = "app.daymark.TOGGLE_TASK"
        fun updateAll(context: Context) { val manager = AppWidgetManager.getInstance(context); updateOneAll(context, manager) }
        private fun updateOneAll(context: Context, manager: AppWidgetManager) = manager.getAppWidgetIds(ComponentName(context, TasksWidgetProvider::class.java)).forEach { updateOne(context, it) }
        fun updateOne(context: Context, id: Int) {
            val manager = AppWidgetManager.getInstance(context)
            val scope = Workspace.prefs(context).getString("widget_$id", "Today") ?: "Today"
            val views = RemoteViews(context.packageName, R.layout.widget_tasks)
            views.setTextViewText(R.id.widget_title, scope)
            val intent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_new_task", true)
            views.setOnClickPendingIntent(R.id.widget_add, PendingIntent.getActivity(context, id + 6000, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            val tasks = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("tasks") }.getOrNull()
            val visible = mutableListOf<JSONObject>()
            if (tasks != null) for (i in 0 until tasks.length()) {
                val task = tasks.optJSONObject(i) ?: continue
                val due = task.optString("due")
                val matches = when (scope) { "Inbox" -> due.isBlank(); "Today" -> due == java.time.LocalDate.now().toString(); else -> task.optString("list") == scope }
                if (matches && !task.optBoolean("done")) visible.add(task)
            }
            val rowIds = intArrayOf(R.id.task_0, R.id.task_1, R.id.task_2, R.id.task_3)
            for (index in rowIds.indices) {
                val task = visible.getOrNull(index)
                if (task == null) { views.setTextViewText(rowIds[index], if (index == 0) "All clear. Add a task" else ""); views.setOnClickPendingIntent(rowIds[index], null) }
                else {
                    views.setTextViewText(rowIds[index], "○  ${task.optString("title")}")
                    val toggle = Intent(context, TasksWidgetProvider::class.java).setAction(ACTION_TOGGLE).putExtra("task_id", task.optString("id"))
                    views.setOnClickPendingIntent(rowIds[index], PendingIntent.getBroadcast(context, (id * 31 + index), toggle, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
                }
            }
            manager.updateAppWidget(id, views)
        }
    }
}

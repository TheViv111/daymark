package app.daymark

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import android.net.Uri
import org.json.JSONObject
import java.time.LocalDate
import java.time.format.TextStyle
import java.util.Locale
import java.time.temporal.ChronoUnit

object PlanningWidgets {
    private fun today(): LocalDate = LocalDate.now()
    private fun open(context: Context, page: String, request: Int): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_page", page)
        return PendingIntent.getActivity(context, request, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    private fun themed(context: Context, root: JSONObject, layout: Int, rootId: Int, widgetId: Int = AppWidgetManager.INVALID_APPWIDGET_ID): RemoteViews {
        val views = RemoteViews(context.packageName, layout)
        val cfg = if (widgetId != AppWidgetManager.INVALID_APPWIDGET_ID) WidgetConfigHelper.load(context, widgetId) else WidgetConfig()
        val theme = WidgetConfigHelper.resolveTheme(context, root, cfg)
        val accent = theme.accentColor
        val body = theme.bodyColor
        if (widgetId != AppWidgetManager.INVALID_APPWIDGET_ID) {
            views.setInt(rootId, "setBackgroundColor", theme.surfaceColor)
        } else {
            views.setInt(rootId, "setBackgroundResource", if (theme.dark) R.drawable.widget_surface else R.drawable.widget_surface_light)
        }
        val titleId = when(layout) {
            R.layout.widget_calendar -> R.id.calendar_title
            R.layout.widget_habits -> R.id.habits_title
            R.layout.widget_calendar_daily -> R.id.calendar_daily_title
            R.layout.widget_calendar_weekly -> R.id.calendar_weekly_title
            R.layout.widget_calendar_monthly -> R.id.calendar_monthly_title
            R.layout.widget_habits_weekly -> R.id.habits_weekly_title
            R.layout.widget_habits_heat -> R.id.habits_heat_title
            R.layout.widget_focus_dist -> R.id.focus_dist_title
            R.layout.widget_task_completion -> R.id.completion_title
            R.layout.widget_countdown -> R.id.countdown_widget_name
            else -> 0
        }
        if(titleId != 0) views.setTextColor(titleId, accent)
        val rows = when(layout) {
            R.layout.widget_calendar -> intArrayOf(R.id.calendar_0, R.id.calendar_1, R.id.calendar_2, R.id.calendar_3)
            R.layout.widget_habits -> intArrayOf(R.id.habit_0, R.id.habit_1, R.id.habit_2, R.id.habit_3)
            R.layout.widget_matrix -> intArrayOf(R.id.matrix_first, R.id.matrix_plan, R.id.matrix_delegate, R.id.matrix_later)
            R.layout.widget_calendar_daily -> intArrayOf(R.id.calendar_daily_list)
            R.layout.widget_calendar_weekly -> intArrayOf(R.id.calendar_weekly_list)
            R.layout.widget_calendar_monthly -> intArrayOf(R.id.calendar_monthly_grid)
            R.layout.widget_habits_weekly -> intArrayOf(R.id.habits_weekly_list)
            R.layout.widget_habits_heat -> intArrayOf(R.id.habits_heat_grid)
            R.layout.widget_focus_dist -> intArrayOf(R.id.focus_dist_list)
            R.layout.widget_task_completion -> intArrayOf(R.id.completion_list)
            else -> intArrayOf()
        }
        rows.forEach { views.setTextColor(it, body) }
        return views
    }
    private fun root(context: Context) = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject())
    fun actionBackground(accent: String): Int = when(accent) { "plum" -> R.drawable.widget_action_plum; "green" -> R.drawable.widget_action_green; "amber" -> R.drawable.widget_action_amber; else -> R.drawable.widget_action }
    fun streak(log: JSONObject): Int { var day = today(); if(!log.optBoolean(day.toString())) day = day.minusDays(1L); var count = 0; while(log.optBoolean(day.toString())) { count++; day = day.minusDays(1L) }; return count }
    private fun completionRate(log: JSONObject, days: Int): Int {
        var count = 0; var total = 0
        val td = today()
        for (i in 0 until days) {
            val d = td.minusDays((i).toLong()).toString()
            total++
            if (log.optBoolean(d)) count++
        }
        return if (total == 0) 0 else (count * 100 / total)
    }
    fun updateCalendar(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_calendar, R.id.calendar_root)
        views.setTextViewText(R.id.calendar_title, "Upcoming · ${today().month.name.lowercase().replaceFirstChar { it.uppercase() }}")
        val tasks = data.optJSONArray("tasks"); val upcoming = mutableListOf<JSONObject>()
        if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; val due = t.optString("due"); if(!t.optBoolean("done") && due.isNotBlank() && due >= today().toString()) upcoming.add(t) }
        upcoming.sortBy { it.optString("due") + it.optString("time") }
        val rowIds = intArrayOf(R.id.calendar_0, R.id.calendar_1, R.id.calendar_2, R.id.calendar_3)
        rowIds.forEachIndexed { i, row -> val t = upcoming.getOrNull(i); views.setTextViewText(row, if(t == null) if(i == 0) "No upcoming tasks" else "" else "${t.optString("due").takeLast(5)}  ${t.optString("title")}") }
        views.setOnClickPendingIntent(R.id.calendar_root, open(context, "calendar", id + 8100)); manager.updateAppWidget(id, views)
    } }
    fun updateHabits(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_habits, R.id.habits_root); val habits = data.optJSONArray("habits"); val rows = intArrayOf(R.id.habit_0, R.id.habit_1, R.id.habit_2, R.id.habit_3); var shown = 0
        rows.forEachIndexed { i, row -> val h = habits?.optJSONObject(i); if(h == null) views.setTextViewText(row, if(i == 0) "No habits yet" else "") else { val log = h.optJSONObject("log") ?: JSONObject(); val checked = log.optBoolean(today().toString()); val s = streak(log); h.put("streak", s); views.setTextViewText(row, "${if(checked) "✓" else "○"}  ${h.optString("name")}  ·  $s day streak"); val toggle = Intent(context, HabitsWidgetProvider::class.java).setAction(HabitsWidgetProvider.ACTION_TOGGLE).putExtra("habit_id", h.optString("id")); views.setOnClickPendingIntent(row, PendingIntent.getBroadcast(context, id * 17 + i, toggle, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)); shown++ } }
        views.setTextViewText(R.id.habits_title, "Habits · $shown"); views.setOnClickPendingIntent(R.id.habits_root, open(context, "habits", id + 8200)); manager.updateAppWidget(id, views)
    } }
    fun updateMatrix(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val tasks = data.optJSONArray("tasks"); val counts = intArrayOf(0, 0, 0, 0); val td = today().toString()
        if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; if(t.optBoolean("done")) continue; val urgent = t.optString("due").let { it.isNotBlank() && it <= td }; val important = t.optString("priority").let { it == "high" || it == "medium" }; counts[if(important) { if(urgent) 0 else 1 } else { if(urgent) 2 else 3 }]++ }
        val views = themed(context, data, R.layout.widget_matrix, R.id.matrix_root); views.setTextViewText(R.id.matrix_first, "Do first · ${counts[0]}"); views.setTextViewText(R.id.matrix_plan, "Schedule · ${counts[1]}"); views.setTextViewText(R.id.matrix_delegate, "Delegate · ${counts[2]}"); views.setTextViewText(R.id.matrix_later, "Later · ${counts[3]}"); views.setOnClickPendingIntent(R.id.matrix_root, open(context, "matrix", id + 8300)); manager.updateAppWidget(id, views)
    } }
    fun updateQuick(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id -> val views = RemoteViews(context.packageName, R.layout.widget_quick_add); val accent = root(context).optString("accent"); views.setInt(R.id.quick_add, "setBackgroundResource", actionBackground(accent)); val intent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_new_task", true); views.setOnClickPendingIntent(R.id.quick_add, PendingIntent.getActivity(context, id + 8400, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)); manager.updateAppWidget(id, views) } }

    // Task Completion Statistics
    fun updateTaskCompletion(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_task_completion, R.id.widget_completion_root, id)
        val cfg = WidgetConfigHelper.load(context, id)
        val scope = cfg.scope.ifBlank { Workspace.prefs(context).getString("widget_completion_$id", "all") ?: "all" }
        val tasks = data.optJSONArray("tasks")
        var todayCount = 0; var weekCount = 0; var monthCount = 0
        val td = today()
        if(tasks != null) for(i in 0 until tasks.length()) {
            val t = tasks.optJSONObject(i) ?: continue
            if (t.optString("deletedAt").isNotBlank() || t.optString("type") == "note") continue
            val due = t.optString("due")
            val matchesScope = when (scope) {
                "all" -> true
                "today" -> due.isNotBlank() && due <= td.toString()
                "inbox" -> due.isBlank()
                else -> t.optString("list") == scope
            }
            if (!matchesScope) continue
            val completedAt = t.optString("completedAt")
            if (t.optBoolean("done") && completedAt.isNotBlank()) {
                try {
                    val d = LocalDate.parse(completedAt.take(10))
                    if (d == td) todayCount++
                    if (d >= td.minusDays(6L)) weekCount++
                    if (d >= td.minusDays(29L)) monthCount++
                } catch (e: Exception) {}
            }
        }
        views.setTextViewText(R.id.completion_today, "Today\n$todayCount")
        views.setTextViewText(R.id.completion_week, "7 Days\n$weekCount")
        views.setTextViewText(R.id.completion_month, "30 Days\n$monthCount")
        val service = Intent(context, CompletionRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://completion/$id"))
        views.setRemoteAdapter(R.id.completion_list, service)
        val template = Intent(context, TaskCompletionWidgetProvider::class.java).setAction(TaskCompletionWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.completion_list, PendingIntent.getBroadcast(context, id + 7100, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.widget_completion_root, open(context, "tasks", id + 7200))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.completion_list)
    } }
    class TaskCompletionWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateTaskCompletion(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateTaskCompletion(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateTaskCompletion(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_COMPLETION"
            fun updateOne(context: Context, id: Int) { updateTaskCompletion(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class CompletionRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = CompletionRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class CompletionRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val scope = Workspace.prefs(context).getString("widget_completion_$widgetId", "all") ?: "all"; val tasks = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("tasks") }.getOrNull(); val found = mutableListOf<Pair<String, String>>(); val td = today(); if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; val completedAt = t.optString("completedAt"); if(!t.optBoolean("done") || completedAt.isBlank()) continue; val d = try { LocalDate.parse(completedAt.take(10)) } catch(e: Exception) { continue }; val matches = when(scope) { "today" -> d == td; "inbox" -> d == td; "week" -> d >= td.minusDays(6L); "month" -> d >= td.minusDays(29L); else -> true }; if(matches) found.add(t.optString("id") to "${t.optString("title")}  ·  ${completedAt.take(10)}") }; rows = found.ifEmpty { listOf("" to "No completed tasks") } }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, "✓  ${row.second}"); if(row.first.isNotEmpty()) setOnClickFillInIntent(R.id.task_item, Intent().putExtra("task_id", row.first)) } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = rows.getOrNull(position)?.first?.hashCode()?.toLong() ?: position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Calendar Daily View
    fun updateCalendarDaily(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_calendar_daily, R.id.calendar_daily_root, id)
        val scope = Workspace.prefs(context).getString("widget_cal_daily_$id", "all") ?: "all"
        val td = today()
        views.setTextViewText(R.id.calendar_daily_title, "Today's Schedule")
        views.setTextViewText(R.id.calendar_daily_date, td.format(java.time.format.DateTimeFormatter.ofPattern("EEEE, MMM d", Locale.getDefault())))
        val tasks = data.optJSONArray("tasks"); val dayTasks = mutableListOf<JSONObject>()
        if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; if(!t.optBoolean("done") && t.optString("due") == td.toString()) dayTasks.add(t) }
        dayTasks.sortBy { it.optString("time") }
        val service = Intent(context, CalendarDailyRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://cal_daily/$id"))
        views.setRemoteAdapter(R.id.calendar_daily_list, service)
        val template = Intent(context, CalendarDailyWidgetProvider::class.java).setAction(CalendarDailyWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.calendar_daily_list, PendingIntent.getBroadcast(context, id + 7300, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        val addIntent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_new_task", true)
        views.setOnClickPendingIntent(R.id.calendar_daily_add, PendingIntent.getActivity(context, id + 7400L, addIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.calendar_daily_root, open(context, "calendar", id + 7500))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.calendar_daily_list)
    } }
    class CalendarDailyWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateCalendarDaily(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateCalendarDaily(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateCalendarDaily(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_CAL_DAILY"
            fun updateOne(context: Context, id: Int) { updateCalendarDaily(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class CalendarDailyRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = CalendarDailyRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class CalendarDailyRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val scope = Workspace.prefs(context).getString("widget_cal_daily_$widgetId", "all") ?: "all"; val tasks = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("tasks") }.getOrNull(); val td = today(); val found = mutableListOf<Pair<String, String>>(); if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; if(!t.optBoolean("done") && t.optString("due") == td.toString()) found.add(t.optString("id") to "${t.optString("time").take(5)}  ${t.optString("title")}") }; rows = found.ifEmpty { listOf("" to "No events today") } }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, row.second); if(row.first.isNotEmpty()) setOnClickFillInIntent(R.id.task_item, Intent().putExtra("task_id", row.first)) } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = rows.getOrNull(position)?.first?.hashCode()?.toLong() ?: position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Calendar Weekly View
    fun updateCalendarWeekly(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_calendar_weekly, R.id.calendar_weekly_root, id)
        val scope = Workspace.prefs(context).getString("widget_cal_weekly_$id", "all") ?: "all"
        val td = today()
        val startOfWeek = td.minusDays((td.dayOfWeek.value - 1).toLong())
        val endOfWeek = startOfWeek.plusDays(6L)
        views.setTextViewText(R.id.calendar_weekly_title, "This Week")
        views.setTextViewText(R.id.calendar_weekly_range, "${startOfWeek.format(java.time.format.DateTimeFormatter.ofPattern("MMM d", Locale.getDefault()))} – ${endOfWeek.format(java.time.format.DateTimeFormatter.ofPattern("MMM d", Locale.getDefault()))}")
        val service = Intent(context, CalendarWeeklyRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://cal_weekly/$id"))
        views.setRemoteAdapter(R.id.calendar_weekly_list, service)
        val template = Intent(context, CalendarWeeklyWidgetProvider::class.java).setAction(CalendarWeeklyWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.calendar_weekly_list, PendingIntent.getBroadcast(context, id + 7600, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.calendar_weekly_root, open(context, "calendar", id + 7700))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.calendar_weekly_list)
    } }
    class CalendarWeeklyWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateCalendarWeekly(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateCalendarWeekly(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateCalendarWeekly(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_CAL_WEEKLY"
            fun updateOne(context: Context, id: Int) { updateCalendarWeekly(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class CalendarWeeklyRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = CalendarWeeklyRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class CalendarWeeklyRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val td = today(); val startOfWeek = td.minusDays((td.dayOfWeek.value - 1).toLong()); val endOfWeek = startOfWeek.plusDays(6L); val tasks = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("tasks") }.getOrNull(); val found = mutableListOf<Pair<String, String>>(); if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; val due = t.optString("due"); if(!t.optBoolean("done") && due.isNotBlank() && due >= startOfWeek.toString() && due <= endOfWeek.toString()) found.add(t.optString("id") to "${due.takeLast(5)}  ${t.optString("title")}") }; rows = found.sortedBy { it.second }.ifEmpty { listOf("" to "No events this week") } }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, row.second); if(row.first.isNotEmpty()) setOnClickFillInIntent(R.id.task_item, Intent().putExtra("task_id", row.first)) } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = rows.getOrNull(position)?.first?.hashCode()?.toLong() ?: position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Calendar Monthly View
    fun updateCalendarMonthly(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_calendar_monthly, R.id.calendar_monthly_root, id)
        val scope = Workspace.prefs(context).getString("widget_cal_monthly_$id", "all") ?: "all"
        val td = today()
        val firstOfMonth = td.withDayOfMonth(1)
        val startOffset = firstOfMonth.dayOfWeek.value - 1
        val daysInMonth = firstOfMonth.lengthOfMonth()
        views.setTextViewText(R.id.calendar_monthly_title, "Monthly Calendar")
        views.setTextViewText(R.id.calendar_monthly_label, td.month.name.lowercase().replaceFirstChar { it.uppercase() } + " " + td.year)
        val service = Intent(context, CalendarMonthlyRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://cal_monthly/$id"))
        views.setRemoteAdapter(R.id.calendar_monthly_grid, service)
        val template = Intent(context, CalendarMonthlyWidgetProvider::class.java).setAction(CalendarMonthlyWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.calendar_monthly_grid, PendingIntent.getBroadcast(context, id + 7800, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.calendar_monthly_root, open(context, "calendar", id + 7900))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.calendar_monthly_grid)
    } }
    class CalendarMonthlyWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateCalendarMonthly(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateCalendarMonthly(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateCalendarMonthly(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_CAL_MONTHLY"
            fun updateOne(context: Context, id: Int) { updateCalendarMonthly(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class CalendarMonthlyRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = CalendarMonthlyRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class CalendarMonthlyRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val td = today(); val firstOfMonth = td.withDayOfMonth(1); val startOffset = firstOfMonth.dayOfWeek.value - 1; val daysInMonth = firstOfMonth.lengthOfMonth(); val tasks = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("tasks") }.getOrNull(); val taskCounts = mutableMapOf<Int, Int>(); if(tasks != null) for(i in 0 until tasks.length()) { val t = tasks.optJSONObject(i) ?: continue; val due = t.optString("due"); if(!t.optBoolean("done") && due.isNotBlank() && due.startsWith(td.toString().take(7))) { val day = due.substring(8).toIntOrNull() ?: continue; taskCounts[day] = (taskCounts[day] ?: 0) + 1 } }; val found = mutableListOf<Pair<String, String>>(); for (i in 1..startOffset) found.add("" to ""); for (day in 1..daysInMonth) { val count = taskCounts[day] ?: 0; found.add("" to if(count > 0) "$day · $count" else "$day") }; rows = found }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); val isEmpty = row.second.isBlank(); val isToday = row.second.startsWith(td.dayOfMonth.toString() + " "); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, if(isEmpty) "" else if(isToday) "● ${row.second}" else "○ ${row.second}") } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Habits Weekly
    fun updateHabitsWeekly(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_habits_weekly, R.id.habits_weekly_root, id)
        val scope = Workspace.prefs(context).getString("widget_habits_weekly_$id", "all") ?: "all"
        val td = today()
        val startOfWeek = td.minusDays((td.dayOfWeek.value - 1).toLong())
        val endOfWeek = startOfWeek.plusDays(6L)
        views.setTextViewText(R.id.habits_weekly_title, "Weekly Habits")
        views.setTextViewText(R.id.habits_weekly_range, "${startOfWeek.format(java.time.format.DateTimeFormatter.ofPattern("MMM d", Locale.getDefault()))} – ${endOfWeek.format(java.time.format.DateTimeFormatter.ofPattern("MMM d", Locale.getDefault()))}")
        val habits = data.optJSONArray("habits"); val shown = mutableListOf<JSONObject>()
        if(habits != null) for(i in 0 until habits.length()) { val h = habits.optJSONObject(i) ?: continue; if(scope == "active" && h.optBoolean("archived", false)) continue; val log = h.optJSONObject("log") ?: JSONObject(); val anyThisWeek = (0..6).any { d -> log.optBoolean(startOfWeek.plusDays((d).toLong()).toString()) }; if(scope == "week" && !anyThisWeek) continue; shown.add(h) }
        val service = Intent(context, HabitsWeeklyRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://habits_weekly/$id"))
        views.setRemoteAdapter(R.id.habits_weekly_list, service)
        val template = Intent(context, HabitsWeeklyWidgetProvider::class.java).setAction(HabitsWeeklyWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.habits_weekly_list, PendingIntent.getBroadcast(context, id + 8000, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.habits_weekly_root, open(context, "habits", id + 8100))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.habits_weekly_list)
    } }
    class HabitsWeeklyWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateHabitsWeekly(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateHabitsWeekly(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateHabitsWeekly(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_HABITS_WEEKLY"
            fun updateOne(context: Context, id: Int) { updateHabitsWeekly(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class HabitsWeeklyRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = HabitsWeeklyRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class HabitsWeeklyRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val scope = Workspace.prefs(context).getString("widget_habits_weekly_$widgetId", "all") ?: "all"; val habits = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("habits") }.getOrNull(); val td = today(); val startOfWeek = td.minusDays((td.dayOfWeek.value - 1).toLong()); val endOfWeek = startOfWeek.plusDays(6L); val found = mutableListOf<Pair<String, String>>(); if(habits != null) for(i in 0 until habits.length()) { val h = habits.optJSONObject(i) ?: continue; if(scope == "active" && h.optBoolean("archived", false)) continue; val log = h.optJSONObject("log") ?: JSONObject(); val anyThisWeek = (0..6).any { d -> log.optBoolean(startOfWeek.plusDays((d).toLong()).toString()) }; if(scope == "week" && !anyThisWeek) continue; val checked = log.optBoolean(td.toString()); val s = streak(log); found.add(h.optString("id") to "${if(checked) "✓" else "○"}  ${h.optString("name")}  ·  $s day streak") }; rows = found.ifEmpty { listOf("" to "No habits") } }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, row.second); if(row.first.isNotEmpty()) setOnClickFillInIntent(R.id.task_item, Intent().putExtra("habit_id", row.first)) } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = rows.getOrNull(position)?.first?.hashCode()?.toLong() ?: position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Habits Heat Map
    fun updateHabitsHeat(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_habits_heat, R.id.habits_heat_root, id)
        val scope = Workspace.prefs(context).getString("widget_habits_heat_$id", "all") ?: "all"
        val td = today()
        val firstOfMonth = td.withDayOfMonth(1)
        val startOffset = firstOfMonth.dayOfWeek.value - 1
        val daysInMonth = firstOfMonth.lengthOfMonth()
        views.setTextViewText(R.id.habits_heat_title, "Habit Heat Map")
        views.setTextViewText(R.id.habits_heat_month, td.month.name.lowercase().replaceFirstChar { it.uppercase() } + " " + td.year)
        val service = Intent(context, HabitsHeatRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://habits_heat/$id"))
        views.setRemoteAdapter(R.id.habits_heat_grid, service)
        val template = Intent(context, HabitsHeatWidgetProvider::class.java).setAction(HabitsHeatWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.habits_heat_grid, PendingIntent.getBroadcast(context, id + 8200, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.habits_heat_root, open(context, "habits", id + 8300))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.habits_heat_grid)
    } }
    class HabitsHeatWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateHabitsHeat(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateHabitsHeat(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateHabitsHeat(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_HABITS_HEAT"
            fun updateOne(context: Context, id: Int) { updateHabitsHeat(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class HabitsHeatRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = HabitsHeatRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class HabitsHeatRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val td = today(); val scope = Workspace.prefs(context).getString("widget_habits_heat_$widgetId", "all") ?: "all"; val habits = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONArray("habits") }.getOrNull(); val td = today(); val firstOfMonth = td.withDayOfMonth(1); val startOffset = firstOfMonth.dayOfWeek.value - 1; val daysInMonth = firstOfMonth.lengthOfMonth(); val found = mutableListOf<Pair<String, String>>(); for (i in 1..startOffset) found.add("" to ""); if(habits != null) { val activeHabits = mutableListOf<JSONObject>(); for(i in 0 until habits.length()) { val h = habits.optJSONObject(i) ?: continue; if(scope == "active" && h.optBoolean("archived", false)) continue; val log = h.optJSONObject("log") ?: JSONObject(); val anyThisMonth = (1..daysInMonth).any { d -> log.optBoolean(firstOfMonth.withDayOfMonth(d).toString()) }; if(scope == "month" && !anyThisMonth) continue; activeHabits.add(h) }; for (day in 1..daysInMonth) { val count = activeHabits.count { h -> (h.optJSONObject("log") ?: JSONObject()).optBoolean(firstOfMonth.withDayOfMonth(day).toString()) }; found.add("" to if(count > 0) "$day · $count" else "$day") } }; rows = found }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); val isEmpty = row.second.isBlank(); val isToday = row.second.startsWith(td.dayOfMonth.toString() + " "); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, if(isEmpty) "" else if(isToday) "● ${row.second}" else "○ ${row.second}") } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Focus Distribution
    fun updateFocusDist(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_focus_dist, R.id.focus_dist_root, id)
        val scope = Workspace.prefs(context).getString("widget_focus_dist_$id", "week") ?: "week"
        val td = today()
        val startOfWeek = td.minusDays((td.dayOfWeek.value - 1).toLong())
        views.setTextViewText(R.id.focus_dist_title, "Focus Distribution")
        views.setTextViewText(R.id.focus_dist_week, "Week of ${startOfWeek.format(java.time.format.DateTimeFormatter.ofPattern("MMM d", Locale.getDefault()))}")
        val service = Intent(context, FocusDistRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("daymark://focus_dist/$id"))
        views.setRemoteAdapter(R.id.focus_dist_list, service)
        val template = Intent(context, FocusDistWidgetProvider::class.java).setAction(FocusDistWidgetProvider.ACTION_REFRESH)
        views.setPendingIntentTemplate(R.id.focus_dist_list, PendingIntent.getBroadcast(context, id + 8400, template, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        views.setOnClickPendingIntent(R.id.focus_dist_root, open(context, "focus", id + 8500))
        manager.updateAppWidget(id, views); manager.notifyAppWidgetViewDataChanged(id, R.id.focus_dist_list)
    } }
    class FocusDistWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateFocusDist(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateFocusDist(context, manager, intArrayOf(id))
        override fun onReceive(context: Context, intent: Intent) { super.onReceive(context, intent); if (intent.action == ACTION_REFRESH) updateFocusDist(context, AppWidgetManager.getInstance(context), intArrayOf(intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID))) }
        companion object {
            const val ACTION_REFRESH = "app.daymark.REFRESH_FOCUS_DIST"
            fun updateOne(context: Context, id: Int) { updateFocusDist(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }
    class FocusDistRemoteViewsService : RemoteViewsService() { override fun onGetViewFactory(intent: Intent) = FocusDistRowsFactory(applicationContext, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)) }
    class FocusDistRowsFactory(private val context: Context, private val widgetId: Int) : RemoteViewsService.RemoteViewsFactory {
        private var rows: List<Pair<String, String>> = emptyList()
        override fun onCreate() = Unit
        override fun onDataSetChanged() { val scope = Workspace.prefs(context).getString("widget_focus_dist_$widgetId", "week") ?: "week"; val records = runCatching { JSONObject(Workspace.read(context) ?: "{}").optJSONObject("focus")?.optJSONArray("records") }.getOrNull(); val td = today(); val startOfWeek = td.minusDays((td.dayOfWeek.value - 1).toLong()); val endOfWeek = startOfWeek.plusDays(6L); val found = mutableListOf<Pair<String, String>>(); if(records != null) { val dayMins = mutableMapOf<LocalDate, Int>(); for(i in 0 until records.length()) { val r = records.optJSONObject(i) ?: continue; val at = r.optString("at"); if(at.isBlank()) continue; val d = try { LocalDate.parse(at.take(10)) } catch(e: Exception) { continue }; val matches = when(scope) { "week" -> d >= startOfWeek && d <= endOfWeek; "month" -> d >= td.minusDays(29L); else -> true }; if(matches) dayMins[d] = (dayMins[d] ?: 0) + (r.optInt("minutes") ?: 0) }; val sortedDays = dayMins.keys.toMutableList().sortedDescending(); for (d in sortedDays) { val mins = dayMins[d] ?: 0; val h = mins / 60; val m = mins % 60; found.add("" to "${d.format(java.time.format.DateTimeFormatter.ofPattern("EEE MMM d", Locale.getDefault()))}  ·  ${if(h > 0) "$h h " else ""}${m}m") } }; rows = found.ifEmpty { listOf("" to "No focus sessions") } }
        override fun getCount() = rows.size
        override fun getViewAt(position: Int): RemoteViews? { val row = rows.getOrNull(position) ?: return null; val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject()); return RemoteViews(context.packageName, R.layout.widget_task_row).apply { setTextColor(R.id.task_item, if(root.optString("appearance") == "dark") 0xffe6e5ed.toInt() else 0xff303448.toInt()); setTextViewText(R.id.task_item, row.second) } }
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(position: Int) = position.toLong()
        override fun hasStableIds() = true
        override fun onDestroy() = Unit
    }

    // Countdown
    fun updateCountdown(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data = root(context); val views = themed(context, data, R.layout.widget_countdown, R.id.countdown_widget_root, id)
        val name = Workspace.prefs(context).getString("widget_countdown_$id", "") ?: ""
        val countdowns = data.optJSONArray("countdowns"); val target = countdowns?.let { a -> for(i in 0 until a.length()) { val c = a.optJSONObject(i) ?: continue; if(c.optString("name") == name) return@let c }; null } ?: countdowns?.optJSONObject(0) ?: JSONObject()
        val cdName = target.optString("name", "Countdown")
        val cdDate = target.optString("date", today().toString())
        val days = daysUntil(cdDate)
        views.setTextViewText(R.id.countdown_widget_name, cdName)
        views.setTextViewText(R.id.countdown_widget_date, cdDate)
        val (valStr, unitStr) = when {
            days < 0 -> "${(-days)}" to "days ago"
            days == 0 -> "Today" to "!"
            days == 1 -> "1" to "day left"
            else -> days.toString() to "days left"
        }
        views.setTextViewText(R.id.countdown_widget_value, valStr)
        views.setTextViewText(R.id.countdown_widget_unit, unitStr)
        views.setOnClickPendingIntent(R.id.countdown_widget_root, open(context, "countdowns", id + 8600))
        manager.updateAppWidget(id, views)
    } }
    private fun daysUntil(iso: String): Int { try { return (LocalDate.parse(iso).toEpochDay() - today().toEpochDay()).toInt() } catch(e: Exception) { return 0 } }
    class CountdownWidgetProvider : AppWidgetProvider() {
        override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateCountdown(context, manager, intArrayOf(it)) }
        override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: android.os.Bundle) = updateCountdown(context, manager, intArrayOf(id))
        companion object {
            fun updateOne(context: Context, id: Int) { updateCountdown(context, AppWidgetManager.getInstance(context), intArrayOf(id)) }
        }
    }

    fun updateAll(context: Context) {
        val manager = AppWidgetManager.getInstance(context)
        manager.getAppWidgetIds(ComponentName(context, CalendarWidgetProvider::class.java)).let { updateCalendar(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, HabitsWidgetProvider::class.java)).let { updateHabits(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, MatrixWidgetProvider::class.java)).let { updateMatrix(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, QuickAddWidgetProvider::class.java)).let { updateQuick(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, TaskCompletionWidgetProvider::class.java)).let { updateTaskCompletion(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, CalendarDailyWidgetProvider::class.java)).let { updateCalendarDaily(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, CalendarWeeklyWidgetProvider::class.java)).let { updateCalendarWeekly(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, CalendarMonthlyWidgetProvider::class.java)).let { updateCalendarMonthly(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, HabitsWeeklyWidgetProvider::class.java)).let { updateHabitsWeekly(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, HabitsHeatWidgetProvider::class.java)).let { updateHabitsHeat(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, FocusDistWidgetProvider::class.java)).let { updateFocusDist(context, manager, it) }
        manager.getAppWidgetIds(ComponentName(context, CountdownWidgetProvider::class.java)).let { updateCountdown(context, manager, it) }
    }
}

// Existing providers
class CalendarWidgetProvider : AppWidgetProvider() { override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = PlanningWidgets.updateCalendar(c, m, ids) }
class HabitsWidgetProvider : AppWidgetProvider() { override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = PlanningWidgets.updateHabits(c, m, ids); override fun onReceive(c: Context, i: Intent) { super.onReceive(c, i); if (i.action == ACTION_TOGGLE) { val root = runCatching { JSONObject(Workspace.read(c) ?: "{}") }.getOrNull() ?: return; val habits = root.optJSONArray("habits") ?: return; for (n in 0 until habits.length()) { val h = habits.optJSONObject(n) ?: continue; if (h.optString("id") == i.getStringExtra("habit_id")) { val log = h.optJSONObject("log") ?: JSONObject().also { h.put("log", it) }; val day = today().toString(); log.put(day, !log.optBoolean(day)); h.put("streak", PlanningWidgets.streak(log)); Workspace.write(c, root.toString()); break } } } }; companion object { const val ACTION_TOGGLE = "app.daymark.TOGGLE_HABIT" } }
class MatrixWidgetProvider : AppWidgetProvider() { override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = PlanningWidgets.updateMatrix(c, m, ids) }
class QuickAddWidgetProvider : AppWidgetProvider() { override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = PlanningWidgets.updateQuick(c, m, ids) }
class DailyWidgetRefreshReceiver : android.content.BroadcastReceiver() { override fun onReceive(context: Context, intent: Intent) { Workspace.refresh(context) }; companion object { const val ACTION = "app.daymark.REFRESH_DAILY_WIDGETS" } }

package app.daymark

import android.content.Context
import java.time.LocalDate
import java.time.Instant
import java.util.UUID
import java.time.LocalDateTime
import java.time.ZoneId
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject

object Workspace {
    private const val PREFS = "daymark"
    private const val DATA = "workspace"
    fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    fun read(context: Context): String? = prefs(context).getString(DATA, null)
    fun write(context: Context, json: String) { prefs(context).edit().putString(DATA, json).apply(); scheduleReminders(context, json); refresh(context) }
    fun refresh(context: Context) { TasksWidgetProvider.updateAll(context); FocusWidgetProvider.updateAll(context); PlanningWidgets.updateAll(context); scheduleMidnightRefresh(context) }
    private fun scheduleMidnightRefresh(context: Context) {
        val next = LocalDate.now().plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli() + 1000
        val intent = Intent(context, DailyWidgetRefreshReceiver::class.java).setAction(DailyWidgetRefreshReceiver.ACTION)
        val pending = PendingIntent.getBroadcast(context, 9002, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).setAndAllowWhileIdle(AlarmManager.RTC, next, pending)
    }
    fun updateTask(context: Context, id: String) {
        val root = runCatching { JSONObject(read(context) ?: return) }.getOrNull() ?: return
        val tasks = root.optJSONArray("tasks") ?: return
        for (i in 0 until tasks.length()) {
            val task = tasks.optJSONObject(i) ?: continue
            if (task.optString("id") != id) continue
            val completing = !task.optBoolean("done")
            task.put("done", completing)
            task.put("completedAt", if (completing) Instant.now().toString() else JSONObject.NULL)
            val recurrence = task.optString("recurrence")
            if (completing && recurrence.isNotBlank()) {
                val date = runCatching { LocalDate.parse(task.optString("due")) }.getOrDefault(LocalDate.now())
                val next = date.let { current -> when (recurrence) {
                    "Daily" -> current.plusDays(1)
                    "Weekdays" -> { var d = current.plusDays(1); while (d.dayOfWeek.value > 5) d = d.plusDays(1); d }
                    "Weekly" -> current.plusWeeks(1)
                    "Monthly" -> current.plusMonths(1)
                    "Yearly" -> current.plusYears(1)
                    else -> current.plusDays(1)
                } }
                val copy = JSONObject(task.toString())
                copy.put("id", UUID.randomUUID().toString())
                copy.put("done", false)
                copy.put("completedAt", JSONObject.NULL)
                copy.put("due", next.toString())
                tasks.put(copy)
            }
            break
        }
        write(context, root.toString())
    }

    private fun scheduleReminders(context: Context, json: String) {
        val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val prefs = prefs(context)
        val previous = prefs.getStringSet("reminder_ids", emptySet())?.toList().orEmpty()
        previous.forEach { key ->
            val (action, uri) = key.split("|", limit = 2).let { it[0] to it.getOrElse(1) { "" } }
            val intent = Intent(context, ReminderReceiver::class.java).setAction(action).setData(Uri.parse(uri))
            PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE)?.let { alarms.cancel(it); it.cancel() }
        }
        val current = linkedSetOf<String>()
        val root = runCatching { JSONObject(json) }.getOrNull() ?: return
        val tasks = root.optJSONArray("tasks") ?: JSONArray()
        for (i in 0 until tasks.length()) {
            val task = tasks.optJSONObject(i) ?: continue
            if (task.optBoolean("done") || task.optString("reminder").isBlank()) continue
            val due = task.optString("due"); if (due.isBlank()) continue
            val time = task.optString("time").ifBlank { "09:00" }
            val minutesBefore = when (task.optString("reminder")) { "5 minutes before" -> 5L; "30 minutes before" -> 30L; else -> 0L }
            val alarmAt = runCatching { LocalDateTime.parse("$due\u0054$time").atZone(ZoneId.systemDefault()).toInstant().toEpochMilli() - minutesBefore * 60_000 }.getOrNull() ?: continue
            if (alarmAt <= System.currentTimeMillis()) continue
            val id = task.optString("id")
            val uri = "daymark://task-reminder/$id"
            val intent = Intent(context, ReminderReceiver::class.java).setAction(ReminderReceiver.ACTION_TASK).setData(Uri.parse(uri))
                .putExtra("title", task.optString("title", "Daymark task")).putExtra("task_id", id)
            val pending = PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, alarmAt, pending)
            current.add("${ReminderReceiver.ACTION_TASK}|$uri")
        }
        val focus = root.optJSONObject("focus")
        val endsAt = focus?.optLong("endsAt", 0L) ?: 0L
        if (focus?.optBoolean("running") == true && endsAt > System.currentTimeMillis()) {
            val uri = "daymark://focus-complete"
            val intent = Intent(context, ReminderReceiver::class.java).setAction(ReminderReceiver.ACTION_FOCUS).setData(Uri.parse(uri))
            val pending = PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, pending)
            current.add("${ReminderReceiver.ACTION_FOCUS}|$uri")
        }
        prefs.edit().putStringSet("reminder_ids", current).apply()
    }
}

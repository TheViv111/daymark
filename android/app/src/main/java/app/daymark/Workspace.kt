package app.daymark

import android.content.Context
import java.time.LocalDate
import java.time.Instant
import java.util.UUID
import org.json.JSONObject

object Workspace {
    private const val PREFS = "daymark"
    private const val DATA = "workspace"
    fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    fun read(context: Context): String? = prefs(context).getString(DATA, null)
    fun write(context: Context, json: String) { prefs(context).edit().putString(DATA, json).apply(); refresh(context) }
    fun refresh(context: Context) { TasksWidgetProvider.updateAll(context); FocusWidgetProvider.updateAll(context) }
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
                val next = LocalDate.now().let { date -> when (recurrence) {
                    "Daily" -> date.plusDays(1)
                    "Weekdays" -> { var d = date.plusDays(1); while (d.dayOfWeek.value > 5) d = d.plusDays(1); d }
                    "Weekly" -> date.plusWeeks(1)
                    "Monthly" -> date.plusMonths(1)
                    "Yearly" -> date.plusYears(1)
                    else -> date.plusDays(1)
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
        prefs(context).edit().putString(DATA, root.toString()).apply()
        refresh(context)
    }
}

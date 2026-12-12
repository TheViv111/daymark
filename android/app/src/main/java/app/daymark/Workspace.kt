package app.daymark

import android.content.Context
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
            if (task.optString("id") == id) { task.put("done", !task.optBoolean("done")); break }
        }
        prefs(context).edit().putString(DATA, root.toString()).apply()
        refresh(context)
    }
}

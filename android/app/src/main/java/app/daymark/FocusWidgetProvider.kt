package app.daymark

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.widget.RemoteViews
import org.json.JSONObject

class FocusWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateOne(context, it) }
    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle) = updateOne(context, id)
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_TOGGLE) {
            val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrNull() ?: return
            val focus = root.optJSONObject("focus") ?: return
            val running = focus.optBoolean("running")
            var seconds = focus.optInt("seconds", focus.optInt("minutes", 25) * 60)
            val now = System.currentTimeMillis()
            if (running) seconds = (((focus.optLong("endsAt", now) - now) / 1000).toInt()).coerceAtLeast(0)
            if (running && seconds == 0) { focus.put("running", false); focus.remove("endsAt") }
            else if (running) { focus.put("running", false); focus.put("seconds", seconds); focus.remove("endsAt") }
            else { focus.put("running", true); focus.put("endsAt", now + seconds * 1000L) }
            Workspace.write(context, root.toString())
        }
    }
    companion object {
        const val ACTION_TOGGLE = "app.daymark.TOGGLE_FOCUS"
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            manager.getAppWidgetIds(ComponentName(context, FocusWidgetProvider::class.java)).forEach { updateOne(context, it) }
        }
        private fun updateOne(context: Context, id: Int) {
            val manager = AppWidgetManager.getInstance(context)
            val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject())
            val cfg = WidgetConfigHelper.load(context, id)
            val theme = WidgetConfigHelper.resolveTheme(context, root, cfg)
            val focus = root.optJSONObject("focus") ?: JSONObject()
            val running = focus.optBoolean("running")
            val now = System.currentTimeMillis()
            val seconds = if (running) ((focus.optLong("endsAt", now) - now) / 1000).toInt().coerceAtLeast(0) else focus.optInt("seconds", focus.optInt("minutes", 25) * 60)
            val views = RemoteViews(context.packageName, R.layout.widget_focus)
            views.setInt(R.id.focus_root, "setBackgroundColor", theme.surfaceColor)
            views.setTextColor(R.id.focus_title, theme.accentColor)
            views.setInt(R.id.focus_toggle, "setBackgroundResource", PlanningWidgets.actionBackground(theme.accentName))
            views.setTextViewText(R.id.focus_title, focus.optString("mode", "Focus"))
            if (running && seconds > 0) {
                views.setChronometer(R.id.focus_time, SystemClock.elapsedRealtime() + seconds * 1000L, null, true)
                views.setChronometerCountDown(R.id.focus_time, true)
            } else {
                views.setChronometer(R.id.focus_time, SystemClock.elapsedRealtime() + seconds * 1000L, null, false)
                views.setTextViewText(R.id.focus_time, "%02d:%02d".format(seconds / 60, seconds % 60))
            }
            views.setTextViewText(R.id.focus_toggle, if (running) "Pause" else "Start")
            val action = PendingIntent.getBroadcast(context, 17001, Intent(context, FocusWidgetProvider::class.java).setAction(ACTION_TOGGLE), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            views.setOnClickPendingIntent(R.id.focus_toggle, action)
            manager.updateAppWidget(id, views)
        }
    }
}

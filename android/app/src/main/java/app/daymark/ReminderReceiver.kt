package app.daymark

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONObject

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_FOCUS) {
            val root = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject())
            val focus = root.optJSONObject("focus") ?: JSONObject()
            if (focus.optBoolean("running")) {
                val endsAt = focus.optLong("endsAt", 0L)
                if (endsAt > System.currentTimeMillis()) { Workspace.write(context, root.toString()); return }
                focus.put("running", false)
                focus.put("seconds", 0)
                focus.remove("endsAt")
                focus.put("sessions", focus.optInt("sessions") + 1)
                focus.put("minutesToday", focus.optInt("minutesToday") + focus.optInt("minutes", 25))
                root.put("focus", focus)
                Workspace.write(context, root.toString())
            }
        }
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            manager.createNotificationChannel(NotificationChannel(CHANNEL, "Daymark reminders", NotificationManager.IMPORTANCE_DEFAULT))
        }
        val title = if (intent.action == ACTION_FOCUS) "Focus session complete" else intent.getStringExtra("title") ?: "Daymark task"
        val message = if (intent.action == ACTION_FOCUS) "Your focus block is finished. Take a short break." else "This task is ready when you are."
        val open = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val taskId = intent.getStringExtra("task_id")
        taskId?.let { open.putExtra("daymark_task_id", it) }
        val notificationId = taskId?.hashCode() ?: FOCUS_NOTIFICATION_ID
        val pending = PendingIntent.getActivity(context, notificationId, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = android.app.Notification.Builder(context, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_menu_my_calendar)
            .setContentTitle(title)
            .setContentText(message)
            .setAutoCancel(true)
            .setContentIntent(pending)
            .build()
        if (Build.VERSION.SDK_INT < 33 || context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            manager.notify(notificationId, notification)
        }
    }

    companion object {
        const val ACTION_TASK = "app.daymark.REMIND_TASK"
        const val ACTION_FOCUS = "app.daymark.REMIND_FOCUS"
        private const val FOCUS_NOTIFICATION_ID = -1
        private const val CHANNEL = "daymark-reminders"
    }
}

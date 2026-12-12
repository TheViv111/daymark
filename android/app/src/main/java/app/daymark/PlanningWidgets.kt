package app.daymark

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import org.json.JSONObject
import java.time.LocalDate
import java.time.temporal.ChronoUnit

object PlanningWidgets {
    private fun open(context: Context, page: String, request: Int): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_page", page)
        return PendingIntent.getActivity(context, request, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    private fun themed(context: Context, root: JSONObject, layout: Int, rootId: Int): RemoteViews {
        val views = RemoteViews(context.packageName, layout)
        val dark = root.optString("appearance") == "dark"
        val accent = when(root.optString("accent")) { "plum" -> 0xff8653a8.toInt(); "green" -> 0xff39745f.toInt(); "amber" -> 0xff975923.toInt(); else -> 0xff465bb8.toInt() }
        val body=if(dark)0xffe6e5ed.toInt() else 0xff303448.toInt()
        views.setInt(rootId, "setBackgroundResource", if(dark) R.drawable.widget_surface else R.drawable.widget_surface_light)
        val titleId=when(layout){R.layout.widget_calendar->R.id.calendar_title;R.layout.widget_habits->R.id.habits_title;else->0}
        if(titleId!=0)views.setTextColor(titleId,accent)
        val rows=when(layout){R.layout.widget_calendar->intArrayOf(R.id.calendar_0,R.id.calendar_1,R.id.calendar_2,R.id.calendar_3);R.layout.widget_habits->intArrayOf(R.id.habit_0,R.id.habit_1,R.id.habit_2,R.id.habit_3);R.layout.widget_matrix->intArrayOf(R.id.matrix_first,R.id.matrix_plan,R.id.matrix_delegate,R.id.matrix_later);else->intArrayOf()}
        rows.forEach{views.setTextColor(it,body)}
        return views
    }
    private fun root(context: Context) = runCatching { JSONObject(Workspace.read(context) ?: "{}") }.getOrDefault(JSONObject())
    fun actionBackground(accent:String):Int=when(accent){"plum"->R.drawable.widget_action_plum;"green"->R.drawable.widget_action_green;"amber"->R.drawable.widget_action_amber;else->R.drawable.widget_action}
    fun streak(log:JSONObject):Int{var day=LocalDate.now();if(!log.optBoolean(day.toString()))day=day.minusDays(1);var count=0;while(log.optBoolean(day.toString())){count++;day=day.minusDays(1)};return count}
    fun updateCalendar(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data=root(context); val views=themed(context,data,R.layout.widget_calendar,R.id.calendar_root)
        views.setTextViewText(R.id.calendar_title, "Upcoming · ${LocalDate.now().month.name.lowercase().replaceFirstChar { it.uppercase() }}")
        val tasks=data.optJSONArray("tasks"); val upcoming=mutableListOf<JSONObject>()
        if(tasks!=null) for(i in 0 until tasks.length()) { val t=tasks.optJSONObject(i)?:continue; val due=t.optString("due"); if(!t.optBoolean("done")&&due.isNotBlank()&&due>=LocalDate.now().toString()) upcoming.add(t) }
        upcoming.sortBy { it.optString("due")+it.optString("time") }
        val rowIds=intArrayOf(R.id.calendar_0,R.id.calendar_1,R.id.calendar_2,R.id.calendar_3)
        rowIds.forEachIndexed { i,row -> val t=upcoming.getOrNull(i); views.setTextViewText(row, if(t==null) if(i==0) "No upcoming tasks" else "" else "${t.optString("due").takeLast(5)}  ${t.optString("title")}") }
        views.setOnClickPendingIntent(R.id.calendar_root,open(context,"calendar",id+8100)); manager.updateAppWidget(id,views)
    } }
    fun updateHabits(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data=root(context); val views=themed(context,data,R.layout.widget_habits,R.id.habits_root); val habits=data.optJSONArray("habits"); val rows=intArrayOf(R.id.habit_0,R.id.habit_1,R.id.habit_2,R.id.habit_3); var shown=0
        rows.forEachIndexed { i,row -> val h=habits?.optJSONObject(i); if(h==null) views.setTextViewText(row,if(i==0) "No habits yet" else "") else { val log=h.optJSONObject("log")?:JSONObject();val checked=log.optBoolean(LocalDate.now().toString());val streak=streak(log);h.put("streak",streak); views.setTextViewText(row,"${if(checked) "✓" else "○"}  ${h.optString("name")}  ·  $streak day streak");val toggle=Intent(context,HabitsWidgetProvider::class.java).setAction(HabitsWidgetProvider.ACTION_TOGGLE).putExtra("habit_id",h.optString("id"));views.setOnClickPendingIntent(row,PendingIntent.getBroadcast(context,id*17+i,toggle,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)); shown++ } }
        views.setTextViewText(R.id.habits_title,"Habits · $shown"); views.setOnClickPendingIntent(R.id.habits_root,open(context,"habits",id+8200)); manager.updateAppWidget(id,views)
    } }
    fun updateMatrix(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id ->
        val data=root(context); val tasks=data.optJSONArray("tasks"); val counts=intArrayOf(0,0,0,0); val today=LocalDate.now().toString()
        if(tasks!=null) for(i in 0 until tasks.length()){val t=tasks.optJSONObject(i)?:continue;if(t.optBoolean("done"))continue;val urgent=t.optString("due").let{it.isNotBlank()&&it<=today};val important=t.optString("priority").let{it=="high"||it=="medium"};counts[if(important){if(urgent)0 else 1}else{if(urgent)2 else 3}]++}
        val views=themed(context,data,R.layout.widget_matrix,R.id.matrix_root); views.setTextViewText(R.id.matrix_first,"Do first · ${counts[0]}");views.setTextViewText(R.id.matrix_plan,"Schedule · ${counts[1]}");views.setTextViewText(R.id.matrix_delegate,"Delegate · ${counts[2]}");views.setTextViewText(R.id.matrix_later,"Later · ${counts[3]}");views.setOnClickPendingIntent(R.id.matrix_root,open(context,"matrix",id+8300));manager.updateAppWidget(id,views)
    } }
    fun updateQuick(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { id -> val views=RemoteViews(context.packageName,R.layout.widget_quick_add);val accent=root(context).optString("accent");views.setInt(R.id.quick_add,"setBackgroundResource",actionBackground(accent));val intent=Intent(context,MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_new_task",true);views.setOnClickPendingIntent(R.id.quick_add,PendingIntent.getActivity(context,id+8400,intent,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE));manager.updateAppWidget(id,views) } }
    fun updateAll(context: Context) { val manager=AppWidgetManager.getInstance(context); manager.getAppWidgetIds(ComponentName(context,CalendarWidgetProvider::class.java)).let{updateCalendar(context,manager,it)};manager.getAppWidgetIds(ComponentName(context,HabitsWidgetProvider::class.java)).let{updateHabits(context,manager,it)};manager.getAppWidgetIds(ComponentName(context,MatrixWidgetProvider::class.java)).let{updateMatrix(context,manager,it)};manager.getAppWidgetIds(ComponentName(context,QuickAddWidgetProvider::class.java)).let{updateQuick(context,manager,it)} }
}
class CalendarWidgetProvider:AppWidgetProvider(){override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray)=PlanningWidgets.updateCalendar(c,m,ids)}
class HabitsWidgetProvider:AppWidgetProvider(){override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray)=PlanningWidgets.updateHabits(c,m,ids);override fun onReceive(c:Context,i:Intent){super.onReceive(c,i);if(i.action==ACTION_TOGGLE){val root=runCatching{JSONObject(Workspace.read(c)?:"{}")}.getOrNull()?:return;val habits=root.optJSONArray("habits")?:return;for(n in 0 until habits.length()){val h=habits.optJSONObject(n)?:continue;if(h.optString("id")==i.getStringExtra("habit_id")){val log=h.optJSONObject("log")?:JSONObject().also{h.put("log",it)};val day=LocalDate.now().toString();log.put(day,!log.optBoolean(day));h.put("streak",PlanningWidgets.streak(log));Workspace.write(c,root.toString());break}}}};companion object{const val ACTION_TOGGLE="app.daymark.TOGGLE_HABIT"}}
class MatrixWidgetProvider:AppWidgetProvider(){override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray)=PlanningWidgets.updateMatrix(c,m,ids)}
class QuickAddWidgetProvider:AppWidgetProvider(){override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray)=PlanningWidgets.updateQuick(c,m,ids)}
class DailyWidgetRefreshReceiver:android.content.BroadcastReceiver(){override fun onReceive(context:Context,intent:Intent){Workspace.refresh(context)};companion object{const val ACTION="app.daymark.REFRESH_DAILY_WIDGETS"}}

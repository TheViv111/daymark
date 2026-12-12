package app.daymark

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import org.json.JSONObject
import java.time.LocalDate

class TasksWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { updateOne(context, it) }
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_TOGGLE) Workspace.updateTask(context, intent.getStringExtra("task_id") ?: return)
    }
    companion object {
        const val ACTION_TOGGLE = "app.daymark.TOGGLE_TASK"
        fun updateAll(context: Context) { val manager = AppWidgetManager.getInstance(context); manager.getAppWidgetIds(ComponentName(context, TasksWidgetProvider::class.java)).forEach { updateOne(context, it) } }
        fun updateOne(context: Context, id: Int) {
            val manager=AppWidgetManager.getInstance(context);val scope=Workspace.prefs(context).getString("widget_$id","Today")?:"Today"
            val data=runCatching{JSONObject(Workspace.read(context)?:"{}")}.getOrDefault(JSONObject());val dark=data.optString("appearance")=="dark";val accent=when(data.optString("accent")){"plum"->0xff8653a8.toInt();"green"->0xff39745f.toInt();"amber"->0xff975923.toInt();else->0xff465bb8.toInt()}
            val views=RemoteViews(context.packageName,R.layout.widget_tasks);views.setTextViewText(R.id.widget_title,scope);views.setInt(R.id.tasks_root,"setBackgroundResource",if(dark)R.drawable.widget_surface else R.drawable.widget_surface_light);views.setTextColor(R.id.widget_title,accent);views.setInt(R.id.widget_add,"setBackgroundResource",PlanningWidgets.actionBackground(data.optString("accent")))
            val add=Intent(context,MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daymark_new_task",true)
            views.setOnClickPendingIntent(R.id.widget_add,PendingIntent.getActivity(context,id+6000,add,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            val service=Intent(context,TasksRemoteViewsService::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id).setData(Uri.parse("daymark://tasks/$id"))
            views.setRemoteAdapter(R.id.task_list,service)
            val template=Intent(context,TasksWidgetProvider::class.java).setAction(ACTION_TOGGLE)
            views.setPendingIntentTemplate(R.id.task_list,PendingIntent.getBroadcast(context,id+7000,template,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE))
            manager.updateAppWidget(id,views);manager.notifyAppWidgetViewDataChanged(id,R.id.task_list)
        }
    }
}

class TasksRemoteViewsService:RemoteViewsService(){override fun onGetViewFactory(intent:Intent)=TaskRowsFactory(applicationContext,intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID))}
class TaskRowsFactory(private val context:Context,private val widgetId:Int):RemoteViewsService.RemoteViewsFactory {
    private var rows:List<Pair<String,String>> = emptyList()
    override fun onCreate()=Unit
    override fun onDataSetChanged(){val scope=Workspace.prefs(context).getString("widget_$widgetId","Today")?:"Today";val tasks=runCatching{JSONObject(Workspace.read(context)?:"{}").optJSONArray("tasks")}.getOrNull();val found=mutableListOf<Pair<String,String>>();if(tasks!=null)for(i in 0 until tasks.length()){val t=tasks.optJSONObject(i)?:continue;val due=t.optString("due");val matches=when(scope){"Inbox"->due.isBlank();"Today"->due.isNotBlank()&&due<=LocalDate.now().toString();else->t.optString("list")==scope};if(matches&&!t.optBoolean("done"))found.add(t.optString("id") to t.optString("title"))};rows=found.ifEmpty{listOf("" to "All clear. Add a task")}}
    override fun getCount()=rows.size
    override fun getViewAt(position:Int):RemoteViews?{val row=rows.getOrNull(position)?:return null;val root=runCatching{JSONObject(Workspace.read(context)?:"{}")}.getOrDefault(JSONObject());return RemoteViews(context.packageName,R.layout.widget_task_row).apply{setTextColor(R.id.task_item,if(root.optString("appearance")=="dark")0xffe6e5ed.toInt() else 0xff303448.toInt());setTextViewText(R.id.task_item,"○  ${row.second}");if(row.first.isNotEmpty())setOnClickFillInIntent(R.id.task_item,Intent().putExtra("task_id",row.first))}}
    override fun getLoadingView():RemoteViews?=null
    override fun getViewTypeCount()=1
    override fun getItemId(position:Int)=rows.getOrNull(position)?.first?.hashCode()?.toLong()?:position.toLong()
    override fun hasStableIds()=true
    override fun onDestroy()=Unit
}

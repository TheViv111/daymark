package app.daymark

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.SeekBar
import android.widget.TextView
import org.json.JSONObject

data class WidgetConfig(
    val theme: String = "auto",        // auto | light | dark
    val opacity: Int = 92,             // 40..100
    val accent: String = "inherit",    // inherit | blue | plum | green | amber
    val density: String = "standard",  // compact | standard
    val showCompleted: Boolean = false,
    val taskLimit: Int = 8,
    val habitLimit: Int = 5,
    val scope: String = ""
)

data class ResolvedTheme(
    val dark: Boolean,
    val accentName: String,
    val accentColor: Int,
    val bodyColor: Int,
    val surfaceColor: Int
)

object WidgetConfigHelper {
    private const val KEY_PREFIX = "widget_cfg_"

    fun load(context: Context, widgetId: Int): WidgetConfig {
        val raw = Workspace.prefs(context).getString("$KEY_PREFIX$widgetId", null) ?: return WidgetConfig()
        return runCatching {
            val o = JSONObject(raw)
            WidgetConfig(
                theme = o.optString("theme", "auto"),
                opacity = o.optInt("opacity", 92).coerceIn(40, 100),
                accent = o.optString("accent", "inherit"),
                density = o.optString("density", "standard"),
                showCompleted = o.optBoolean("showCompleted", false),
                taskLimit = o.optInt("taskLimit", 8).coerceIn(3, 20),
                habitLimit = o.optInt("habitLimit", 5).coerceIn(2, 12),
                scope = o.optString("scope", "")
            )
        }.getOrDefault(WidgetConfig())
    }

    fun save(context: Context, widgetId: Int, cfg: WidgetConfig) {
        val o = JSONObject()
            .put("theme", cfg.theme)
            .put("opacity", cfg.opacity.coerceIn(40, 100))
            .put("accent", cfg.accent)
            .put("density", cfg.density)
            .put("showCompleted", cfg.showCompleted)
            .put("taskLimit", cfg.taskLimit.coerceIn(3, 20))
            .put("habitLimit", cfg.habitLimit.coerceIn(2, 12))
            .put("scope", cfg.scope)
        Workspace.prefs(context).edit().putString("$KEY_PREFIX$widgetId", o.toString()).apply()
    }

    fun resolveTheme(context: Context, data: JSONObject, cfg: WidgetConfig): ResolvedTheme {
        val sysDark = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        val dark = when (cfg.theme) {
            "dark" -> true
            "light" -> false
            else -> if (data.has("appearance")) data.optString("appearance") == "dark" else sysDark
        }
        val accentName = if (cfg.accent == "inherit") data.optString("accent", "blue") else cfg.accent
        val accentColor = when (accentName) {
            "plum" -> 0xff8653a8.toInt()
            "green" -> 0xff39745f.toInt()
            "amber" -> 0xff975923.toInt()
            else -> 0xff465bb8.toInt()
        }
        val bodyColor = if (dark) 0xffe6e5ed.toInt() else 0xff303448.toInt()
        val alpha = (cfg.opacity.coerceIn(40, 100) * 255) / 100
        val baseRgb = if (dark) Color.rgb(24, 27, 36) else Color.rgb(255, 255, 255)
        val surfaceColor = Color.argb(alpha, Color.red(baseRgb), Color.green(baseRgb), Color.blue(baseRgb))
        return ResolvedTheme(dark, accentName, accentColor, bodyColor, surfaceColor)
    }

    fun breakpoint(context: Context, manager: AppWidgetManager, widgetId: Int): String {
        val opts = manager.getAppWidgetOptions(widgetId)
        val minW = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 220)
        val minH = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 150)
        return when {
            minW < 180 || minH < 110 -> "compact"
            minW >= 280 && minH >= 200 -> "expanded"
            else -> "standard"
        }
    }

    fun buildAppearanceSection(
        context: Context,
        container: LinearLayout,
        initial: WidgetConfig,
        includeTaskOptions: Boolean = false
    ): () -> WidgetConfig {
        fun heading(text: String) {
            container.addView(TextView(context).apply {
                this.text = text
                textSize = 13f
                setPadding(28, 18, 28, 4)
            })
        }

        heading("Theme")
        val themes = listOf("auto" to "Auto", "light" to "Light", "dark" to "Dark")
        val themeGroup = RadioGroup(context).apply { orientation = RadioGroup.HORIZONTAL; setPadding(24, 0, 24, 8) }
        themes.forEachIndexed { i, (k, label) ->
            themeGroup.addView(RadioButton(context).apply { text = label; id = 1000 + i; isChecked = initial.theme == k })
        }
        container.addView(themeGroup)

        heading("Accent")
        val accents = listOf("inherit" to "App", "blue" to "Blue", "plum" to "Plum", "green" to "Green", "amber" to "Amber")
        val accentGroup = RadioGroup(context).apply { orientation = RadioGroup.HORIZONTAL; setPadding(24, 0, 24, 8) }
        accents.forEachIndexed { i, (k, label) ->
            accentGroup.addView(RadioButton(context).apply { text = label; id = 1100 + i; isChecked = initial.accent == k })
        }
        container.addView(accentGroup)

        val opLabel = TextView(context).apply { text = "Opacity: ${initial.opacity}%"; textSize = 13f; setPadding(28, 12, 28, 4) }
        container.addView(opLabel)
        val opBar = SeekBar(context).apply {
            max = 60
            progress = (initial.opacity - 40).coerceIn(0, 60)
            setPadding(28, 4, 28, 12)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, p: Int, fromUser: Boolean) { opLabel.text = "Opacity: ${p + 40}%" }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        container.addView(opBar)

        heading("Density")
        val densities = listOf("standard" to "Standard", "compact" to "Compact")
        val densityGroup = RadioGroup(context).apply { orientation = RadioGroup.HORIZONTAL; setPadding(24, 0, 24, 8) }
        densities.forEachIndexed { i, (k, label) ->
            densityGroup.addView(RadioButton(context).apply { text = label; id = 1200 + i; isChecked = initial.density == k })
        }
        container.addView(densityGroup)

        var doneBox: CheckBox? = null
        if (includeTaskOptions) {
            doneBox = CheckBox(context).apply {
                text = "Show completed tasks"
                isChecked = initial.showCompleted
                setPadding(24, 8, 24, 8)
            }
            container.addView(doneBox)
        }

        return {
            val tIdx = (themeGroup.checkedRadioButtonId - 1000).coerceIn(0, themes.lastIndex)
            val aIdx = (accentGroup.checkedRadioButtonId - 1100).coerceIn(0, accents.lastIndex)
            val dIdx = (densityGroup.checkedRadioButtonId - 1200).coerceIn(0, densities.lastIndex)
            initial.copy(
                theme = themes[tIdx].first,
                accent = accents[aIdx].first,
                opacity = 40 + opBar.progress,
                density = densities[dIdx].first,
                showCompleted = doneBox?.isChecked ?: initial.showCompleted
            )
        }
    }
}

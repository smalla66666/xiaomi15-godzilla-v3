const fs = require("fs");
const path = require("path");
const NL = String.fromCharCode(10);

function wf(p, c) {
  const d = path.dirname(p);
  if (d && d !== ".") fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(p, c.trim() + NL, "utf8");
}

wf("app/src/main/java/com/xiaomi15/godzillawidget/GodzillaWidgetProvider.kt", `
package com.xiaomi15.godzillawidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.widget.RemoteViews
import org.json.JSONArray
import java.util.Calendar

class GodzillaWidgetProvider : AppWidgetProvider() {
  companion object {
    const val ACTION_NEXT_QUOTE = "com.xiaomi15.godzillawidget.ACTION_NEXT_QUOTE"
    const val ACTION_NEXT_GLOW = "com.xiaomi15.godzillawidget.ACTION_NEXT_GLOW"
    const val PREFS = "godzilla_widget_prefs"
    const val K_DAY = "saved_day"
    const val K_OFF = "manual_offset"
    const val K_GLOW = "glow_index"
    const val K_SIZE = "font_size"
    private var cache: List<String>? = null

    fun loadQuotes(ctx: Context): List<String> {
      cache?.let { return it }
      return try {
        val txt = ctx.assets.open("quotes_365.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        val arr = JSONArray(txt)
        val list = ArrayList<String>(arr.length())
        for (i in 0 until arr.length()) list.add(arr.getString(i))
        cache = list
        list
      } catch (e: Exception) {
        listOf("上班是為了下班，薪水只是精神賠償。")
      }
    }

    fun getCurrentQuote(ctx: Context): String {
      val qs = loadQuotes(ctx)
      if (qs.isEmpty()) return "今天也要開心講幹話。"
      val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val today = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
      val saved = p.getInt(K_DAY, -1)
      var off = p.getInt(K_OFF, 0)
      if (saved != today) {
        off = 0
        p.edit().putInt(K_DAY, today).putInt(K_OFF, 0).apply()
      }
      val idx = ((today - 1 + off) % qs.size + qs.size) % qs.size
      return qs[idx]
    }

    fun nextQuote(ctx: Context) {
      val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val today = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
      val cur = if (p.getInt(K_DAY, -1) == today) p.getInt(K_OFF, 0) else 0
      p.edit().putInt(K_DAY, today).putInt(K_OFF, cur + 1).apply()
      updateAll(ctx)
    }

    fun resetToday(ctx: Context) {
      val today = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
      ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit().putInt(K_DAY, today).putInt(K_OFF, 0).apply()
      updateAll(ctx)
    }

    fun setGlow(ctx: Context, i: Int) {
      ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit().putInt(K_GLOW, ((i % 4) + 4) % 4).apply()
      updateAll(ctx)
    }

    fun nextGlow(ctx: Context) {
      val cur = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(K_GLOW, 0)
      setGlow(ctx, cur + 1)
    }

    fun setFontSize(ctx: Context, sp: Float) {
      ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit().putFloat(K_SIZE, sp.coerceIn(12f, 20f)).apply()
      updateAll(ctx)
    }

    fun updateAll(ctx: Context) {
      val mgr = AppWidgetManager.getInstance(ctx)
      val ids = mgr.getAppWidgetIds(ComponentName(ctx, GodzillaWidgetProvider::class.java))
      for (id in ids) updateOne(ctx, mgr, id)
    }

    fun updateOne(ctx: Context, mgr: AppWidgetManager, id: Int) {
      val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val g = p.getInt(K_GLOW, 0).coerceIn(0, 3)
      val sz = p.getFloat(K_SIZE, 15f).coerceIn(12f, 20f)
      val bg = intArrayOf(R.drawable.bg_widget_cyan, R.drawable.bg_widget_crimson, R.drawable.bg_widget_emerald, R.drawable.bg_widget_violet)[g]
      val ln = intArrayOf(R.drawable.line_cyan, R.drawable.line_crimson, R.drawable.line_emerald, R.drawable.line_violet)[g]
      val gz = intArrayOf(R.drawable.ic_godzilla_cyan, R.drawable.ic_godzilla_crimson, R.drawable.ic_godzilla_emerald, R.drawable.ic_godzilla_violet)[g]
      val v = RemoteViews(ctx.packageName, R.layout.widget_godzilla_4x2)
      v.setInt(R.id.widget_root, "setBackgroundResource", bg)
      v.setImageViewResource(R.id.divider_line, ln)
      v.setImageViewResource(R.id.img_godzilla, gz)
      v.setTextViewText(R.id.tv_quote, "「" + getCurrentQuote(ctx) + "」")
      v.setTextViewTextSize(R.id.tv_quote, TypedValue.COMPLEX_UNIT_SP, sz)
      val fl = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      val piQ = PendingIntent.getBroadcast(ctx, 101, Intent(ctx, GodzillaWidgetProvider::class.java).apply { action = ACTION_NEXT_QUOTE }, fl)
      val piG = PendingIntent.getBroadcast(ctx, 102, Intent(ctx, GodzillaWidgetProvider::class.java).apply { action = ACTION_NEXT_GLOW }, fl)
      val piA = PendingIntent.getActivity(ctx, 103, Intent(ctx, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP }, fl)
      v.setOnClickPendingIntent(R.id.tv_quote, piQ)
      v.setOnClickPendingIntent(R.id.img_godzilla, piG)
      v.setOnClickPendingIntent(R.id.top_bar, piA)
      mgr.updateAppWidget(id, v)
    }
  }

  override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
    for (id in ids) updateOne(ctx, mgr, id)
  }

  override fun onReceive(ctx: Context, intent: Intent) {
    super.onReceive(ctx, intent)
    when (intent.action) {
      ACTION_NEXT_QUOTE -> nextQuote(ctx)
      ACTION_NEXT_GLOW -> nextGlow(ctx)
      Intent.ACTION_DATE_CHANGED, Intent.ACTION_TIME_SET, Intent.ACTION_TIMEZONE_CHANGED -> updateAll(ctx)
    }
  }
}
`);

wf("app/src/main/java/com/xiaomi15/godzillawidget/MainActivity.kt", `
package com.xiaomi15.godzillawidget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
  private lateinit var tvPreview: TextView
  private lateinit var tvFont: TextView

  private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
  private fun lp(endDp: Int = 0) = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(endDp) }

  private fun card(fill: String, stroke: String, r: Int = 18) = GradientDrawable().apply {
    shape = GradientDrawable.RECTANGLE
    cornerRadius = dp(r).toFloat()
    setColor(Color.parseColor(fill))
    setStroke(dp(1), Color.parseColor(stroke))
  }

  private fun btn(t: String, fill: String, tc: String, fn: () -> Unit) = Button(this).apply {
    text = t
    setTextColor(Color.parseColor(tc))
    textSize = 13f
    typeface = Typeface.DEFAULT_BOLD
    isAllCaps = false
    background = card(fill, "#3322D3EE", 14)
    setPadding(dp(12), dp(12), dp(12), dp(12))
    setOnClickListener { fn() }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val scroll = ScrollView(this).apply { setBackgroundColor(Color.parseColor("#040914")) }
    val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(48), dp(20), dp(32)) }
    scroll.addView(root)

    root.addView(TextView(this).apply { text = "⚡ 小米 15 科技哥吉拉 4×2 小工具"; setTextColor(Color.parseColor("#22D3EE")); textSize = 20f; typeface = Typeface.DEFAULT_BOLD })
    root.addView(TextView(this).apply { text = "原生 TextClock 永不卡頓・內建 365 天不重複幹話"; setTextColor(Color.parseColor("#94A3B8")); textSize = 12f; setPadding(0, dp(4), 0, dp(16)) })

    val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; background = card("#0B162C", "#22D3EE", 20); setPadding(dp(16), dp(16), dp(16), dp(16)) }
    box.addView(TextView(this).apply { text = "目前顯示幹話預覽"; setTextColor(Color.parseColor("#38BDF8")); textSize = 11f })
    tvPreview = TextView(this).apply { setTextColor(Color.WHITE); textSize = 16f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, dp(8), 0, 0) }
    box.addView(tvPreview)
    root.addView(box)

    root.addView(TextView(this).apply { height = dp(12) })
    root.addView(btn("📌 一鍵加入 4×2 小工具到小米桌面", "#22D3EE", "#020617") { pinWidget() })

    val rowQ = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, dp(12), 0, 0) }
    rowQ.addView(btn("🎲 換下一句", "#1E293B", "#E2E8F0") { GodzillaWidgetProvider.nextQuote(this); refresh() }, lp(8))
    rowQ.addView(btn("📅 今日幹話", "#1E293B", "#38BDF8") { GodzillaWidgetProvider.resetToday(this); refresh() }, lp(0))
    root.addView(rowQ)

    root.addView(TextView(this).apply { text = "🦖 哥吉拉背鰭配色"; setTextColor(Color.parseColor("#CBD5E1")); textSize = 13f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, dp(18), 0, dp(8)) })
    val rowC = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
    listOf(Triple("⚡藍", "#0891B2", 0), Triple("🔥紅", "#BE123C", 1), Triple("☢️綠", "#047857", 2), Triple("🌌紫", "#6D28D9", 3)).forEachIndexed { i, (l, c, idx) ->
      rowC.addView(btn(l, c, "#FFFFFF") { GodzillaWidgetProvider.setGlow(this, idx) }, lp(if (i < 3) 6 else 0))
    }
    root.addView(rowC)

    root.addView(TextView(this).apply { text = "🔤 幹話字體大小"; setTextColor(Color.parseColor("#CBD5E1")); textSize = 13f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, dp(18), 0, dp(8)) })
    val rowF = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
    tvFont = TextView(this).apply { setTextColor(Color.parseColor("#22D3EE")); textSize = 15f; gravity = Gravity.CENTER }
    rowF.addView(btn("A -", "#1E293B", "#E2E8F0") { adjFont(-1f) }, lp(0))
    rowF.addView(tvFont, lp(0))
    rowF.addView(btn("A +", "#1E293B", "#E2E8F0") { adjFont(1f) }, lp(0))
    root.addView(rowF)

    val tip = listOf(
      "",
      "💡 桌面快捷操作：",
      "• 點幹話文字 → 換下一句",
      "• 點哥吉拉 → 切換 4 色能量",
      "• 點日期/時間 → 開啟設定頁",
      "",
      "若一鍵加入未彈出，請在小米桌面兩指捏合 → 新增小工具 → 最下方「Android 小工具」→ 拖出「4×2 科技哥吉拉每日幹話」。"
    ).joinToString(System.lineSeparator())
    root.addView(TextView(this).apply { text = tip; setTextColor(Color.parseColor("#94A3B8")); textSize = 12f; setPadding(0, dp(14), 0, 0) })
    setContentView(scroll)
    refresh()
  }

  private fun adjFont(d: Float) {
    val cur = getSharedPreferences(GodzillaWidgetProvider.PREFS, MODE_PRIVATE).getFloat(GodzillaWidgetProvider.K_SIZE, 15f)
    GodzillaWidgetProvider.setFontSize(this, cur + d)
    refresh()
  }

  private fun refresh() {
    val sz = getSharedPreferences(GodzillaWidgetProvider.PREFS, MODE_PRIVATE).getFloat(GodzillaWidgetProvider.K_SIZE, 15f)
    tvPreview.text = "「" + GodzillaWidgetProvider.getCurrentQuote(this) + "」"
    tvFont.text = sz.toInt().toString() + " sp"
  }

  private fun pinWidget() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val mgr = AppWidgetManager.getInstance(this)
      if (mgr.isRequestPinAppWidgetSupported) {
        mgr.requestPinAppWidget(ComponentName(this, GodzillaWidgetProvider::class.java), null, null)
        return
      }
    }
    Toast.makeText(this, "請在小米桌面兩指捏合 → 新增小工具 → Android 小工具中拖出", Toast.LENGTH_LONG).show()
  }
}
`);

console.log("G2_OK");

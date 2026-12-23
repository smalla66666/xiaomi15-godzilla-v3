const fs = require("fs");
const path = require("path");
const NL = String.fromCharCode(10);
const CR = String.fromCharCode(13);

function wf(p, c) {
  const d = path.dirname(p);
  if (d && d !== ".") fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(p, c.trim() + NL, "utf8");
}

function readQuotes(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8")
    .split(NL)
    .map(s => s.split(CR).join("").trim())
    .filter(Boolean);
}

function el(cx, cy, rx, ry) {
  const kx = rx * 0.5523;
  const ky = ry * 0.5523;
  const f = n => n.toFixed(1);
  return `M ${f(cx-rx)},${f(cy)} C ${f(cx-rx)},${f(cy-ky)} ${f(cx-kx)},${f(cy-ry)} ${f(cx)},${f(cy-ry)} C ${f(cx+kx)},${f(cy-ry)} ${f(cx+rx)},${f(cy-ky)} ${f(cx+rx)},${f(cy)} C ${f(cx+rx)},${f(cy+ky)} ${f(cx+kx)},${f(cy+ry)} ${f(cx)},${f(cy+ry)} C ${f(cx-kx)},${f(cy+ry)} ${f(cx-rx)},${f(cy+ky)} ${f(cx-rx)},${f(cy)} Z`;
}

const quotes = [...readQuotes("q1.txt"), ...readQuotes("q2.txt")];
if (quotes.length === 0) quotes.push("上班是為了下班，薪水只是精神賠償。");
wf("app/src/main/assets/quotes_365.json", JSON.stringify(quotes));
console.log("Loaded quotes:", quotes.length);

wf("gradle.properties", `
org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`);

wf("settings.gradle", `
pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement {
  repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
  repositories { google(); mavenCentral() }
}
rootProject.name = "Xiaomi15GodzillaWidget"
include(":app")
`);

wf("build.gradle", `
plugins {
  id 'com.android.application' version '8.5.2' apply false
  id 'org.jetbrains.kotlin.android' version '1.9.24' apply false
}
`);

wf("app/build.gradle", `
plugins {
  id 'com.android.application'
  id 'org.jetbrains.kotlin.android'
}
android {
  namespace 'com.xiaomi15.godzillawidget'
  compileSdk 34
  defaultConfig {
    applicationId "com.xiaomi15.godzillawidget"
    minSdk 26
    targetSdk 34
    versionCode 1
    versionName "1.0"
  }
  compileOptions {
    sourceCompatibility JavaVersion.VERSION_17
    targetCompatibility JavaVersion.VERSION_17
  }
  kotlinOptions { jvmTarget = '17' }
}
dependencies { implementation 'androidx.core:core-ktx:1.13.1' }
`);

wf("app/src/main/AndroidManifest.xml", `
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application android:allowBackup="true" android:icon="@drawable/ic_app_icon" android:label="@string/app_name" android:roundIcon="@drawable/ic_app_icon" android:supportsRtl="true" android:theme="@android:style/Theme.DeviceDefault.NoActionBar">
    <activity android:name=".MainActivity" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
    <receiver android:name=".GodzillaWidgetProvider" android:exported="true" android:label="@string/widget_name">
      <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
        <action android:name="android.intent.action.DATE_CHANGED" />
        <action android:name="android.intent.action.TIME_SET" />
        <action android:name="android.intent.action.TIMEZONE_CHANGED" />
        <action android:name="com.xiaomi15.godzillawidget.ACTION_NEXT_QUOTE" />
        <action android:name="com.xiaomi15.godzillawidget.ACTION_NEXT_GLOW" />
      </intent-filter>
      <meta-data android:name="android.appwidget.provider" android:resource="@xml/widget_godzilla_info" />
    </receiver>
  </application>
</manifest>
`);

wf("app/src/main/res/values/strings.xml", `
<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="app_name">哥吉拉幹話小工具</string>
  <string name="widget_name">4×2 科技哥吉拉每日幹話</string>
  <string name="widget_desc">小米 15 4×2 科技風極簡終端：最上列日期星期、原生不卡頓時鐘、365 天自動換幹話與 4 色哥吉拉。</string>
</resources>
`);

wf("app/src/main/res/xml/widget_godzilla_info.xml", `
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:description="@string/widget_desc"
  android:initialLayout="@layout/widget_godzilla_4x2"
  android:minWidth="250dp"
  android:minHeight="110dp"
  android:previewLayout="@layout/widget_godzilla_4x2"
  android:resizeMode="horizontal|vertical"
  android:targetCellWidth="4"
  android:targetCellHeight="2"
  android:updatePeriodMillis="1800000"
  android:widgetCategory="home_screen" />
`);

const themes = [
  ["cyan", "#030917", "#0A1B33", "#0E3452", "#22D3EE", "#A5F3FC", "#0891B2"],
  ["crimson", "#120408", "#3B0819", "#6B1220", "#FB7185", "#FECDD3", "#E11D48"],
  ["emerald", "#020D0A", "#06281F", "#0A4535", "#34D399", "#A7F3D0", "#059669"],
  ["violet", "#050716", "#1B103F", "#3B1872", "#C084FC", "#F3E8FF", "#7E22CE"]
];

for (const [n, b1, b2, b3, mc, bc, dc] of themes) {
  wf(`app/src/main/res/drawable/bg_widget_${n}.xml`, `
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient android:angle="315" android:startColor="${b1}" android:centerColor="${b2}" android:endColor="${b3}" />
  <corners android:radius="22dp" />
  <stroke android:width="1.5dp" android:color="${mc}" />
</shape>
`);

  wf(`app/src/main/res/drawable/line_${n}.xml`, `
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="${mc}" />
</shape>
`);

  wf(`app/src/main/res/drawable/ic_godzilla_${n}.xml`, `
<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="180dp" android:height="140dp" android:viewportWidth="180" android:viewportHeight="140">
  <path android:fillColor="${mc}" android:fillAlpha="0.22" android:pathData="${el(98,126,54,8)}" />
  <path android:strokeColor="${mc}" android:strokeAlpha="0.65" android:strokeWidth="1.4" android:pathData="${el(98,126,38,4.5)}" />
  <path android:fillColor="${mc}" android:fillAlpha="0.35" android:pathData="M 48,41 L 0,24 L 0,64 L 48,49 Z" />
  <path android:fillColor="${bc}" android:fillAlpha="0.55" android:pathData="M 48,43 L 4,33 L 4,55 L 48,47 Z" />
  <path android:strokeColor="#FFFFFF" android:strokeAlpha="0.95" android:strokeWidth="2.6" android:strokeLineCap="round" android:pathData="M 48,45 L 4,43.5" />
  <path android:strokeColor="${bc}" android:strokeAlpha="0.85" android:strokeWidth="1.5" android:pathData="${el(30,44.5,3.2,10.5)}" />
  <path android:strokeColor="#FFFFFF" android:strokeAlpha="0.7" android:strokeWidth="1.2" android:pathData="${el(14,44.5,2.5,8)}" />
  <path android:fillColor="${mc}" android:fillAlpha="0.55" android:pathData="${el(48,45,9.5,9.5)}" />
  <path android:fillColor="#FFFFFF" android:fillAlpha="0.95" android:pathData="${el(48,45,4.5,4.5)}" />
  <path android:fillColor="${bc}" android:pathData="${el(24,34,2.2,2.2)}" />
  <path android:fillColor="#FFFFFF" android:pathData="${el(14,52,1.8,1.8)}" />
  <path android:fillColor="${mc}" android:pathData="${el(6,39,1.9,1.9)}" />
  <path android:fillColor="${mc}" android:strokeColor="${bc}" android:strokeWidth="1" android:pathData="M 86,25 L 97,12 L 99,31 Z" />
  <path android:fillColor="${bc}" android:strokeColor="#FFFFFF" android:strokeWidth="1" android:pathData="M 94,35 L 113,18 L 110,45 Z" />
  <path android:fillColor="${mc}" android:strokeColor="${bc}" android:strokeWidth="1" android:pathData="M 103,48 L 126,34 L 117,61 Z" />
  <path android:fillColor="${bc}" android:strokeColor="#FFFFFF" android:strokeWidth="1" android:pathData="M 110,65 L 132,57 L 121,79 Z" />
  <path android:fillColor="${mc}" android:strokeColor="${bc}" android:strokeWidth="1" android:pathData="M 118,84 L 139,81 L 128,96 Z" />
  <path android:fillColor="${dc}" android:strokeColor="${bc}" android:strokeWidth="0.9" android:pathData="M 134,95 L 151,90 L 144,104 Z" />
  <path android:fillColor="#1E293B" android:strokeColor="${mc}" android:strokeAlpha="0.85" android:strokeWidth="1.6" android:strokeLineJoin="round" android:pathData="M 48,39 L 60,28 Q 74,22 86,27 Q 96,34 102,48 Q 113,66 116,86 Q 136,96 164,80 Q 152,108 118,112 L 106,112 L 109,124 L 89,124 L 90,112 L 78,112 L 76,124 L 58,124 L 63,108 Q 60,92 67,74 Q 64,62 70,52 L 54,51 L 50,47 L 62,45 L 48,43 Z" />
  <path android:strokeColor="${mc}" android:strokeAlpha="0.45" android:strokeWidth="1.3" android:strokeLineCap="round" android:pathData="M 74,58 Q 86,64 95,78 M 70,84 Q 84,88 98,96 M 114,97 Q 134,99 150,90" />
  <path android:strokeColor="${bc}" android:strokeAlpha="0.6" android:strokeWidth="1.4" android:strokeLineCap="round" android:pathData="M 67,66 L 78,68 M 65,76 L 78,78 M 65,86 L 79,88" />
  <path android:strokeColor="#94A3B8" android:strokeWidth="3.2" android:strokeLineCap="round" android:strokeLineJoin="round" android:pathData="M 68,62 L 54,66 L 51,71 M 54,66 L 56,72" />
  <path android:fillColor="${bc}" android:pathData="M 65,35 L 72,33 L 70,38 Z" />
  <path android:fillColor="#FFFFFF" android:pathData="${el(68.5,35.5,1.3,1.3)}" />
  <path android:fillColor="#E2E8F0" android:pathData="M 52,43 L 54,46 L 56,43 Z M 57,43 L 59,46 L 61,43 Z" />
</vector>
`);
}

wf("app/src/main/res/drawable/ic_app_icon.xml", `
<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
  <path android:fillColor="#061224" android:pathData="M 0,0 L 108,0 L 108,108 L 0,108 Z" />
  <path android:strokeColor="#22D3EE" android:strokeWidth="3" android:pathData="M 14,14 L 94,14 L 94,94 L 14,94 Z" />
  <path android:fillColor="#22D3EE" android:pathData="M 52,24 L 62,16 L 62,32 Z M 58,36 L 74,26 L 68,46 Z M 64,52 L 80,44 L 72,62 Z" />
  <path android:fillColor="#1E293B" android:strokeColor="#A5F3FC" android:strokeWidth="2" android:pathData="M 28,42 L 42,30 L 58,32 L 66,54 L 78,76 L 56,84 L 40,84 L 44,58 L 28,52 Z" />
  <path android:fillColor="#A5F3FC" android:pathData="M 28,44 L 10,38 L 10,52 L 28,48 Z" />
</vector>
`);

wf("app/src/main/res/layout/widget_godzilla_4x2.xml", `
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/widget_root" android:layout_width="match_parent" android:layout_height="match_parent" android:background="@drawable/bg_widget_cyan" android:orientation="vertical" android:paddingStart="14dp" android:paddingTop="10dp" android:paddingEnd="14dp" android:paddingBottom="10dp">
  <LinearLayout android:id="@+id/top_bar" android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center_vertical" android:orientation="horizontal">
    <TextClock android:id="@+id/clock_date" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:ellipsize="end" android:format12Hour="yyyy/MM/dd EEEE" android:format24Hour="yyyy/MM/dd EEEE" android:shadowColor="#CC000000" android:shadowDy="1" android:shadowRadius="4" android:singleLine="true" android:textColor="#E2F8FF" android:textSize="12sp" android:textStyle="bold" android:typeface="monospace" />
    <TextClock android:id="@+id/clock_time" android:layout_width="wrap_content" android:layout_height="wrap_content" android:format12Hour="HH:mm" android:format24Hour="HH:mm" android:shadowColor="#AA22D3EE" android:shadowRadius="8" android:textColor="#FFFFFF" android:textSize="18sp" android:textStyle="bold" android:typeface="monospace" />
  </LinearLayout>
  <ImageView android:id="@+id/divider_line" android:layout_width="match_parent" android:layout_height="1dp" android:layout_marginTop="6dp" android:layout_marginBottom="6dp" android:alpha="0.45" android:contentDescription="line" android:scaleType="fitXY" android:src="@drawable/line_cyan" />
  <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:gravity="center_vertical" android:orientation="horizontal">
    <TextView android:id="@+id/tv_quote" android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="1" android:ellipsize="end" android:gravity="center_vertical" android:lineSpacingMultiplier="1.22" android:maxLines="4" android:paddingEnd="8dp" android:shadowColor="#CC000000" android:shadowDy="2" android:shadowRadius="6" android:text="「上班是為了下班，薪水只是精神賠償。」" android:textColor="#FFFFFF" android:textSize="15sp" android:textStyle="bold" />
    <ImageView android:id="@+id/img_godzilla" android:layout_width="96dp" android:layout_height="76dp" android:contentDescription="Godzilla" android:scaleType="fitCenter" android:src="@drawable/ic_godzilla_cyan" />
  </LinearLayout>
</LinearLayout>
`);

console.log("G1_OK");

package io.github.aboalhussn.qaquo;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.drawable.ColorDrawable;
import android.media.AudioManager;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.DisplayCutout;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@SuppressWarnings("deprecation") // the old full screen calls are for Android 8 to 10
public class MainActivity extends Activity {
    private static final int PORT = 5173, NAVY = 0xFF2A3160, YELLOW = 0xFFFFC531, MIN_WEBVIEW = 111, ASK_CAMERA = 1;
    private static final Pattern NOT_WIFI = Pattern.compile("rmnet|ccmni|pdp|tun|ppp|dummy|wwan|clat");
    // One thread for the whole process: the old server is gone before a new one asks for its port. The port is part of
    // the page's origin, so another one would lose the saved settings.
    private static final ScheduledExecutorService WORK = Executors.newSingleThreadScheduledExecutor();

    private FrameLayout root;
    private WebView web;
    private PermissionRequest camera; // the page's question, while Android asks the player
    private View cover;
    private boolean loaded, resumed, playing, oldShown, dead;
    private int top, right, bottom, left, ime, crashes;
    private long lastCrash;

    private String key;
    private volatile GameServer server;
    private volatile String origin;
    private final Object hostLock = new Object();
    private volatile boolean hosting;
    private ScheduledFuture<?> lanTimer;
    private WifiManager.WifiLock wifi;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        root = new FrameLayout(this);
        root.setOnApplyWindowInsetsListener((v, in) -> insets(in));
        setContentView(root);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 30) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        else if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(p);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        immersive();
        begin();
    }

    private void begin() {
        root.removeAllViews();
        oldShown = !webViewOk();
        if (oldShown) { showOld(); return; }
        cover = new View(this);
        cover.setBackgroundResource(R.drawable.splash);
        root.addView(cover, fill());
        if (server != null) { openPage(); return; }
        byte[] b = new byte[16];
        new SecureRandom().nextBytes(b);
        StringBuilder k = new StringBuilder();
        for (byte x : b) k.append(String.format(Locale.ROOT, "%02x", x));
        key = k.toString();
        final GameServer s = new GameServer(path -> {
            if (path.contains("..")) throw new FileNotFoundException(path);
            return getAssets().open("www/" + path);
        }, key);
        WORK.execute(() -> {
            try {
                int port = s.start(PORT);
                runOnUiThread(() -> {
                    if (dead) { WORK.execute(s::stop); return; }
                    origin = "http://127.0.0.1:" + port;
                    server = s;
                    openPage();
                });
            } catch (IOException | RuntimeException e) {
                runOnUiThread(this::showFail);
            }
        });
    }

    // ---- the page

    private void openPage() {
        if (dead) return;
        loaded = false;
        try { web = new WebView(this); } catch (RuntimeException e) { showFail(); return; } // e.g. WebView is being updated right now
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setBackgroundColor(NAVY);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        web.addJavascriptInterface(new Bridge(), "QaquoApp");
        web.setWebChromeClient(new Chrome());
        web.setWebViewClient(new Client());
        root.addView(web, 0, fill());
        web.requestFocus();
        if (!resumed) web.onPause();
        web.loadUrl(origin + "/");
    }

    private void dropPage() {
        WebView w = web;
        web = null;
        camera = null;
        loaded = false;
        if (w == null) return;
        root.removeView(w);
        w.destroy();
    }

    private class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !r.getUrl().toString().startsWith(origin + "/");
        }
        @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) {
            if (v != web) return;
            loaded = false;
            // A reload ends the page's worker, and with it the room and the match.
            setPlaying(url != null && url.startsWith(origin + "/pad.html")); // the joystick keeps the screen on, also before its page asks
            if (hosting) WORK.execute(() -> setHosting(false));
        }
        @Override public void onPageFinished(WebView v, String url) {
            if (v != web) return;
            loaded = true;
            pushInsets();
            if (cover != null) { root.removeView(cover); cover = null; getWindow().setBackgroundDrawable(new ColorDrawable(NAVY)); }
        }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (v == web && r.isForMainFrame()) root.post(MainActivity.this::showFail);
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web) { v.destroy(); return true; }
            long now = SystemClock.elapsedRealtime();
            crashes = now - lastCrash < 60000 ? crashes + 1 : 1;
            lastCrash = now;
            dropPage();
            setPlaying(false);
            WORK.execute(() -> setHosting(false));
            if (crashes > 2) showFail(); else openPage();
            return true;
        }
    }

    // The camera, for reading the computer's QR (src/app/scan.js): only our own page, only the picture, and only after Android's own question.
    private class Chrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest r) {
            String[] want = r.getResources();
            String from = String.valueOf(r.getOrigin());
            if (dead || want.length != 1 || !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(want[0]) || !from.equals(origin) && !from.equals(origin + "/")) { r.deny(); return; }
            if (cameraAllowed()) { r.grant(want); return; }
            if (camera != null) camera.deny();
            camera = r;
            requestPermissions(new String[] { Manifest.permission.CAMERA }, ASK_CAMERA);
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (r == camera) camera = null; }
    }

    private boolean cameraAllowed() { return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED; }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        PermissionRequest r = camera;
        if (code != ASK_CAMERA || r == null) return;
        camera = null;
        if (cameraAllowed()) r.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); else r.deny();
    }

    private void js(String code) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); }); }

    // ---- window.QaquoApp: called on the WebView's own thread, never on the UI thread

    private class Bridge {
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public String hubUrl() { return origin.replace("http:", "ws:") + "/hub?k=" + key; }
        // Done before it returns, so lan() right after it already knows the address.
        @JavascriptInterface public void host(boolean on) { setHosting(on); }
        @JavascriptInterface public String lan() {
            GameServer s = server;
            List<String> open = s == null || !hosting ? Collections.<String>emptyList() : s.lan();
            return open.isEmpty() ? "{\"url\":null}" : "{\"url\":" + JSONObject.quote("http://" + open.get(0) + ":" + s.port()) + "}";
        }
        @JavascriptInterface public void find() {
            new Thread(() -> {
                List<String> got = Collections.emptyList();
                try { got = Finder.find(wifiAddresses(), PORT, 5000); } catch (RuntimeException e) { /* no network: nothing found */ }
                js("window.qaquoFound&&window.qaquoFound(" + new JSONArray(got) + ")");
            }, "find").start();
        }
        @JavascriptInterface public void check(String text) {
            new Thread(() -> {
                String url = null;
                try { url = text == null ? null : Finder.check(text, PORT, 3000); } catch (RuntimeException e) { /* not an address */ }
                js("window.qaquoChecked&&window.qaquoChecked(" + (url == null ? "null" : JSONObject.quote(url)) + ")");
            }, "check").start();
        }
        @JavascriptInterface public void share(String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                try { startActivity(Intent.createChooser(i, words().getString(R.string.share_title))); } catch (ActivityNotFoundException e) { /* nothing to share with */ }
            });
        }
        @JavascriptInterface public void play(boolean on) { runOnUiThread(() -> setPlaying(on)); }
        // Android asks for the camera only once or twice; after that it can only be allowed there.
        @JavascriptInterface public void settings() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); } catch (ActivityNotFoundException e) { /* no such screen */ }
            });
        }
        // The game's own language, so that the app's few messages speak it too.
        @JavascriptInterface public void lang(String l) { getPreferences(MODE_PRIVATE).edit().putString("lang", "en".equals(l) ? "en" : "ar").apply(); }
        // What the player owns (src/app/wallet.js), a second time outside the page's storage
        @JavascriptInterface public String kept() { return getPreferences(MODE_PRIVATE).getString("wallet", ""); }
        @JavascriptInterface public void keep(String s) { if (s != null && s.length() < 20000) getPreferences(MODE_PRIVATE).edit().putString("wallet", s).apply(); }
        @JavascriptInterface public void exit() { runOnUiThread(MainActivity.this::finishAndRemoveTask); }
    }

    private void setPlaying(boolean on) {
        playing = on;
        keepOn();
    }

    private void keepOn() {
        if (playing || hosting) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    // ---- hosting on the wifi. Not on the UI thread: it opens and closes sockets.

    private void setHosting(boolean on) {
        synchronized (hostLock) {
            GameServer s = server;
            if (s == null || dead && on) return;
            if (on != hosting) {
                hosting = on;
                if (on) {
                    if (wifi == null) {
                        WifiManager m = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                        if (m != null) {
                            wifi = m.createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "qaquo:host");
                            wifi.setReferenceCounted(false);
                        }
                    }
                    if (wifi != null) wifi.acquire();
                    // The address changes when the phone moves to another wifi or turns its hotspot on.
                    lanTimer = WORK.scheduleWithFixedDelay(this::refreshLan, 4, 4, TimeUnit.SECONDS);
                } else {
                    if (lanTimer != null) { lanTimer.cancel(false); lanTimer = null; }
                    if (wifi != null && wifi.isHeld()) wifi.release();
                }
                runOnUiThread(this::keepOn);
            }
            if (on) refreshLan(); else s.setLan(Collections.<InetAddress>emptyList());
        }
    }

    private void refreshLan() {
        synchronized (hostLock) {
            GameServer s = server;
            if (!hosting || s == null) return;
            try { s.setLan(wifiAddresses()); } catch (RuntimeException e) { /* tried again in 4 s; a throw would end the timer */ }
        }
    }

    private static int rank(String name) {
        if (name.startsWith("wlan")) return 0;
        if (name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("softap") || name.startsWith("rndis")) return 1;
        return name.startsWith("eth") ? 2 : 3;
    }

    private static List<InetAddress> wifiAddresses() {
        List<NetworkInterface> all = new ArrayList<>();
        try {
            java.util.Enumeration<NetworkInterface> e = NetworkInterface.getNetworkInterfaces();
            if (e != null) all.addAll(Collections.list(e));
        } catch (SocketException e) { /* no network */ }
        Collections.sort(all, (a, b) -> {
            int d = rank(a.getName()) - rank(b.getName());
            return d != 0 ? d : a.getName().compareTo(b.getName());
        });
        List<InetAddress> out = new ArrayList<>();
        for (NetworkInterface n : all) {
            try {
                if (!n.isUp() || n.isLoopback() || NOT_WIFI.matcher(n.getName()).find()) continue;
            } catch (SocketException e) { continue; }
            for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress()) out.add(a);
        }
        return out;
    }

    // ---- full screen, camera hole, keyboard

    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private WindowInsets insets(WindowInsets in) {
        int keyboard;
        WindowInsets rest; // for the WebView: without the keyboard, or it would make room for it a second time
        top = right = bottom = left = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets c = in.getInsets(WindowInsets.Type.displayCutout());
            top = c.top; right = c.right; bottom = c.bottom; left = c.left;
            keyboard = in.getInsets(WindowInsets.Type.ime()).bottom;
            rest = new WindowInsets.Builder(in).setInsets(WindowInsets.Type.ime() | WindowInsets.Type.systemBars(), Insets.NONE).build();
        } else {
            if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout c = in.getDisplayCutout();
                if (c != null) { top = c.getSafeInsetTop(); right = c.getSafeInsetRight(); bottom = c.getSafeInsetBottom(); left = c.getSafeInsetLeft(); }
            }
            int b = in.getSystemWindowInsetBottom();
            keyboard = b > in.getStableInsetBottom() ? b : 0;
            rest = in.replaceSystemWindowInsets(0, 0, 0, 0);
        }
        if (keyboard > 0) bottom = 0;
        boolean closed = ime > 0 && keyboard == 0;
        ime = keyboard;
        if (root.getPaddingBottom() != ime) root.setPadding(0, 0, 0, ime);
        if (closed) root.post(this::immersive);
        pushInsets();
        return rest;
    }

    private void pushInsets() {
        if (web == null || !loaded) return;
        float d = getResources().getDisplayMetrics().density;
        web.evaluateJavascript(String.format(Locale.ROOT,
            "(function(s){s.setProperty('--app-top','%.1fpx');s.setProperty('--app-right','%.1fpx');s.setProperty('--app-bottom','%.1fpx');s.setProperty('--app-left','%.1fpx')})(document.documentElement.style)",
            top / d, right / d, bottom / d, left / d), null);
    }

    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) immersive(); }

    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); root.requestApplyInsets(); }

    // ---- back, pause, end

    @Override public void onBackPressed() {
        if (web == null || !loaded) { moveTaskToBack(true); return; }
        web.evaluateJavascript("(function(){try{return !!(window.qaquoBack&&window.qaquoBack())}catch(e){return false}})()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    // WebView.onPause only stops drawing. pauseTimers() would stop the room's worker too, so it is never called.
    @Override protected void onPause() { resumed = false; if (web != null) web.onPause(); super.onPause(); }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (web != null) web.onResume();
        immersive();
        if (oldShown && webViewOk()) begin(); // back from the store
    }

    @Override protected void onDestroy() {
        dead = true;
        dropPage();
        GameServer s = server;
        WORK.execute(() -> { setHosting(false); if (s != null) s.stop(); });
        super.onDestroy();
    }

    // ---- the two plain screens

    private static int major(String text, String pattern) {
        Matcher m = Pattern.compile(pattern).matcher(text == null ? "" : text);
        try { return m.find() ? Integer.parseInt(m.group(1)) : 0; } catch (NumberFormatException e) { return 0; }
    }

    private boolean webViewOk() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null) return false;
        if (major(p.versionName, "^(\\d+)") >= MIN_WEBVIEW) return true;
        // Some makers number their own WebView differently (Huawei): the browser name it sends has the real version.
        try { return major(WebSettings.getDefaultUserAgent(this), "Chrome/(\\d+)") >= MIN_WEBVIEW; } catch (RuntimeException e) { return false; }
    }

    private void showOld() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        boolean chrome = p != null && "com.android.chrome".equals(p.packageName); // Android 8 and 9 use Chrome itself
        String id = chrome ? "com.android.chrome" : "com.google.android.webview";
        message(words().getString(R.string.old_title), words().getString(R.string.old_text, chrome ? "Google Chrome" : "Android System WebView"), words().getString(R.string.old_button), () -> {
            if (!view("market://details?id=" + id)) view("https://play.google.com/store/apps/details?id=" + id);
        });
    }

    private boolean view(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); return true; } catch (ActivityNotFoundException e) { return false; }
    }

    private void showFail() {
        if (dead) return;
        dropPage();
        setPlaying(false);
        message(words().getString(R.string.fail_title), words().getString(R.string.fail_text), words().getString(R.string.fail_button), () -> { crashes = 0; begin(); });
    }

    // The texts in the game's language, whatever the phone speaks. Arabic until the game says otherwise.
    private boolean english() { return "en".equals(getPreferences(MODE_PRIVATE).getString("lang", "ar")); }

    private Context words() {
        Configuration c = new Configuration(getResources().getConfiguration());
        c.setLocale(new Locale(english() ? "en" : "ar"));
        return createConfigurationContext(c);
    }

    private void message(String title, String text, String button, Runnable tap) {
        root.removeAllViews();
        cover = null;
        int u = Math.round(getResources().getDisplayMetrics().density * 8);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(NAVY);
        box.setPadding(u * 4, u * 3, u * 4, u * 3);
        TextView t = label(title, 24), m = label(text, 17);
        t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
        m.setPadding(0, u, 0, u * 3);
        Button b = new Button(this);
        b.setText(button);
        b.setTextSize(18);
        b.setTextColor(NAVY);
        b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(YELLOW));
        b.setOnClickListener(v -> tap.run());
        int wrap = ViewGroup.LayoutParams.WRAP_CONTENT;
        box.addView(t, new LinearLayout.LayoutParams(wrap, wrap));
        box.addView(m, new LinearLayout.LayoutParams(wrap, wrap));
        box.addView(b, new LinearLayout.LayoutParams(wrap, wrap));
        root.addView(box, fill());
    }

    private TextView label(String s, int size) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(Color.WHITE);
        t.setGravity(Gravity.CENTER);
        t.setTextDirection(english() ? View.TEXT_DIRECTION_LTR : View.TEXT_DIRECTION_RTL);
        return t;
    }

    private static FrameLayout.LayoutParams fill() { return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT); }
}

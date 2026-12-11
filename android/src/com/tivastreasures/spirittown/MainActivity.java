package com.tivastreasures.spirittown;

import android.app.Activity;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Spirit Town for PICO.
 *
 * One full-screen WebView plays the web game that is packed inside the APK (assets/www/).
 * Files are served from https://appassets.androidplatform.net/ (the address Android reserves for this),
 * with byte-range support so music and video can seek.
 *
 * Controllers: PICO OS gives a 2D app a laser pointer; the trigger clicks like a finger, which the game
 * already understands. The controllers' buttons, d-pad and thumbstick are also forwarded to the game
 * (src/input/pico-controller.js) through window.SpiritTownPico.nativeKey / nativeStick, because a WebView
 * does not always show headset controllers to the browser Gamepad API.
 */
public class MainActivity extends Activity {
    private static final String TAG = "SpiritTown";
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";

    private WebView web;
    private float stickX = 0f, stickY = 0f;
    private int hatX = 0, hatY = 0;

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html");
        MIME.put("js", "application/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("webp", "image/webp");
        MIME.put("svg", "image/svg+xml");
        MIME.put("gif", "image/gif");
        MIME.put("mp3", "audio/mpeg");
        MIME.put("wav", "audio/wav");
        MIME.put("ogg", "audio/ogg");
        MIME.put("mp4", "video/mp4");
        MIME.put("webm", "video/webm");
        MIME.put("txt", "text/plain");
        MIME.put("woff2", "font/woff2");
        MIME.put("ttf", "font/ttf");
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // saved lanterns, gems, story progress
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i(TAG, "js: " + m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                return serve(u.getPath(), req.getRequestHeaders());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                // Stay inside the game; never open other sites.
                return !HOST.equals(Uri.parse(url).getHost());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                js("window.SpiritTownPico=window.SpiritTownPico||{};window.SpiritTownPico.isAndroidApp=true;");
            }
        });

        setContentView(web);
        hideSystemBars();
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START);
    }

    // ---- Files from inside the APK, with Range support ----
    private WebResourceResponse serve(String path, Map<String, String> headers) {
        if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
        String rel = Uri.decode(path).replaceFirst("^/+", "");
        if (rel.contains("..")) return notFound();
        String asset = "www/" + rel;
        String ext = rel.contains(".") ? rel.substring(rel.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT) : "";
        String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
        String enc = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json") ? "utf-8" : null;
        AssetManager am = getAssets();
        try {
            long length = -1;
            try {
                AssetFileDescriptor fd = am.openFd(asset); // works for files stored uncompressed (pictures, sound, video)
                length = fd.getLength();
                fd.close();
            } catch (IOException compressed) {
                length = -1;
            }
            InputStream in;
            if (length < 0) { // compressed text files are small: read them whole
                byte[] all = readAll(am.open(asset));
                length = all.length;
                in = new ByteArrayInputStream(all);
            } else {
                in = am.open(asset, AssetManager.ACCESS_STREAMING);
            }

            Map<String, String> out = new HashMap<>();
            out.put("Accept-Ranges", "bytes");
            out.put("Cache-Control", "no-cache");
            out.put("Access-Control-Allow-Origin", "*");

            String range = null;
            if (headers != null) for (Map.Entry<String, String> h : headers.entrySet())
                if ("range".equalsIgnoreCase(h.getKey())) range = h.getValue();

            if (range != null && range.startsWith("bytes=") && length > 0) {
                String[] p = range.substring(6).split(",")[0].trim().split("-", -1);
                long start, end;
                if (p[0].isEmpty()) { start = Math.max(0, length - Long.parseLong(p[1])); end = length - 1; }
                else { start = Long.parseLong(p[0]); end = p.length > 1 && !p[1].isEmpty() ? Long.parseLong(p[1]) : length - 1; }
                end = Math.min(end, length - 1);
                if (start > end || start >= length) {
                    in.close();
                    out.put("Content-Range", "bytes */" + length);
                    return new WebResourceResponse(mime, enc, 416, "Range Not Satisfiable", out, new ByteArrayInputStream(new byte[0]));
                }
                skipFully(in, start);
                long count = end - start + 1;
                out.put("Content-Range", "bytes " + start + "-" + end + "/" + length);
                out.put("Content-Length", String.valueOf(count));
                return new WebResourceResponse(mime, enc, 206, "Partial Content", out, new Limited(in, count));
            }
            out.put("Content-Length", String.valueOf(length));
            return new WebResourceResponse(mime, enc, 200, "OK", out, in);
        } catch (IOException e) {
            Log.w(TAG, "missing file: " + asset);
            return notFound();
        } catch (NumberFormatException e) {
            return notFound();
        }
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(),
                new ByteArrayInputStream(new byte[0]));
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        return bo.toByteArray();
    }

    private static void skipFully(InputStream in, long n) throws IOException {
        while (n > 0) {
            long k = in.skip(n);
            if (k <= 0) { if (in.read() < 0) return; k = 1; }
            n -= k;
        }
    }

    /** Stops after `left` bytes (for range answers). */
    private static final class Limited extends FilterInputStream {
        private long left;
        Limited(InputStream in, long left) { super(in); this.left = left; }
        @Override public int read() throws IOException {
            if (left <= 0) return -1;
            int b = super.read();
            if (b >= 0) left--;
            return b;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (left <= 0) return -1;
            int n = super.read(b, off, (int) Math.min(len, left));
            if (n > 0) left -= n;
            return n;
        }
    }

    // ---- Controller buttons and stick -> the game ----
    private static String keyName(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_BUTTON_A: return "A";
            case KeyEvent.KEYCODE_BUTTON_B: return "B";
            case KeyEvent.KEYCODE_BUTTON_X: return "X";
            case KeyEvent.KEYCODE_BUTTON_Y: return "Y";
            case KeyEvent.KEYCODE_BUTTON_L1: return "LG";
            case KeyEvent.KEYCODE_BUTTON_R1: return "RG";
            case KeyEvent.KEYCODE_BUTTON_L2: return "LT";
            case KeyEvent.KEYCODE_BUTTON_R2: return "RT";
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return "LS";
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return "RS";
            case KeyEvent.KEYCODE_BUTTON_START:
            case KeyEvent.KEYCODE_BUTTON_SELECT:
            case KeyEvent.KEYCODE_MENU: return "MENU";
            case KeyEvent.KEYCODE_BACK: return "BACK";
            case KeyEvent.KEYCODE_DPAD_UP: return "DU";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "DD";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "DL";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "DR";
            default: return null;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        String name = keyName(e.getKeyCode());
        if (name == null) return super.dispatchKeyEvent(e);
        if (e.getRepeatCount() == 0 && (e.getAction() == KeyEvent.ACTION_DOWN || e.getAction() == KeyEvent.ACTION_UP)) {
            key(name, e.getAction() == KeyEvent.ACTION_DOWN);
        }
        return true; // the game handles it (BACK goes to the game's menu instead of closing the app)
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        boolean stick = (e.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
                || (e.getSource() & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD;
        if (stick && e.getAction() == MotionEvent.ACTION_MOVE) {
            float lx = e.getAxisValue(MotionEvent.AXIS_X), ly = e.getAxisValue(MotionEvent.AXIS_Y);
            float rx = e.getAxisValue(MotionEvent.AXIS_Z), ry = e.getAxisValue(MotionEvent.AXIS_RZ);
            float x = lx, y = ly;
            if (Math.hypot(rx, ry) > Math.hypot(lx, ly)) { x = rx; y = ry; }
            if (Math.abs(x - stickX) > 0.02f || Math.abs(y - stickY) > 0.02f) {
                stickX = x; stickY = y;
                js(String.format(Locale.US, "window.SpiritTownPico&&SpiritTownPico.nativeStick(%.3f,%.3f)", x, y));
            }
            // Some controllers report the d-pad as a hat axis.
            int hx = Math.round(e.getAxisValue(MotionEvent.AXIS_HAT_X)), hy = Math.round(e.getAxisValue(MotionEvent.AXIS_HAT_Y));
            if (hx != hatX) { if (hatX != 0) key(hatX < 0 ? "DL" : "DR", false); if (hx != 0) key(hx < 0 ? "DL" : "DR", true); hatX = hx; }
            if (hy != hatY) { if (hatY != 0) key(hatY < 0 ? "DU" : "DD", false); if (hy != 0) key(hy < 0 ? "DU" : "DD", true); hatY = hy; }
            return true;
        }
        return super.dispatchGenericMotionEvent(e);
    }

    private void key(String name, boolean down) {
        js("window.SpiritTownPico&&SpiritTownPico.nativeKey('" + name + "'," + down + ")");
    }

    private void js(String code) {
        if (web != null) web.evaluateJavascript(code, null);
    }

    // ---- Life cycle ----
    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) {
            js("document.querySelectorAll('audio,video').forEach(function(m){m.pause()})");
            web.onPause();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}

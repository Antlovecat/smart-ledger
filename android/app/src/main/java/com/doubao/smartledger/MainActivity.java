package com.doubao.smartledger;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.biometrics.BiometricManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.ConsoleMessage;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    public static final String APP_HOST = "appassets.androidplatform.net";
    public static final String START_URL = "https://" + APP_HOST + "/";

    private WebView web;
    private View cover;
    private AppBridge bridge;
    private ValueCallback<Uri[]> fileCallback;
    private PermissionRequest pendingPerm;
    private static final int REQ_FILE = 1001;
    private static final int REQ_MIC = 1002;
    private static final int REQ_MIC_NATIVE = 1003;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        // 同步后会整页重载，WebView 默认白底会闪一下；铺成和应用一致的暖白底色
        web.setBackgroundColor(Color.parseColor("#F9F8F6"));

        // 再盖一层同色遮罩：重载的瞬间 WebView 会清成白底，靠这层遮住，加载完再撤
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#F9F8F6"));
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        cover = buildCover();
        root.addView(cover, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setUserAgentString(s.getUserAgentString() + " SmartLedgerAndroid/1.1.9");
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(false);

        WebView.setWebContentsDebuggingEnabled(true);

        bridge = new AppBridge(this);
        web.addJavascriptInterface(bridge, "AndroidNative");

        web.setWebViewClient(new WebClient());
        web.setWebChromeClient(new Chrome());

        web.loadUrl(START_URL);
    }

    public void hideCover() {
        runOnUiThread(() -> {
            if (cover == null || cover.getVisibility() != View.VISIBLE) return;
            cover.animate().alpha(0f).setDuration(180).withEndAction(() -> {
                if (cover != null) {
                    cover.setVisibility(View.GONE);
                    cover.setAlpha(1f);
                }
            }).start();
        });
    }

    /** 启动/重载期间的过渡页：应用图标 + 每日金句 + 细进度，加载完淡出，避免白屏空等 */
    private View buildCover() {
        FrameLayout wrap = new FrameLayout(this);
        wrap.setBackgroundColor(Color.parseColor("#F9F8F6"));

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        FrameLayout.LayoutParams boxLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        boxLp.gravity = Gravity.CENTER;
        wrap.addView(box, boxLp);

        android.widget.ImageView icon = new android.widget.ImageView(this);
        icon.setImageResource(getApplicationInfo().icon);
        LinearLayout.LayoutParams iconLp = new LinearLayout.LayoutParams(dp(68), dp(68));
        box.addView(icon, iconLp);
        // 图标轻微呼吸，说明没卡死
        android.animation.ObjectAnimator breathe = android.animation.ObjectAnimator.ofPropertyValuesHolder(
                icon,
                android.animation.PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.06f, 1f),
                android.animation.PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.06f, 1f));
        breathe.setDuration(1600);
        breathe.setRepeatCount(android.animation.ValueAnimator.INFINITE);
        breathe.start();

        TextView name = new TextView(this);
        name.setText("智能记账本");
        name.setTextColor(Color.parseColor("#0F172A"));
        name.setTextSize(19);
        name.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams nameLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        nameLp.topMargin = dp(14);
        box.addView(name, nameLp);

        TextView quote = new TextView(this);
        quote.setText(dailyQuote());
        quote.setTextColor(Color.parseColor("#64748B"));
        quote.setTextSize(13);
        quote.setGravity(Gravity.CENTER);
        quote.setPadding(dp(34), 0, dp(34), 0);
        LinearLayout.LayoutParams quoteLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        quoteLp.topMargin = dp(10);
        box.addView(quote, quoteLp);

        ProgressBar pb = new ProgressBar(this);
        pb.setIndeterminate(true);
        LinearLayout.LayoutParams pbLp = new LinearLayout.LayoutParams(dp(26), dp(26));
        pbLp.topMargin = dp(26);
        box.addView(pb, pbLp);

        TextView hint = new TextView(this);
        hint.setText("正在准备账本…");
        hint.setTextColor(Color.parseColor("#94A3B8"));
        hint.setTextSize(11);
        LinearLayout.LayoutParams hintLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hintLp.topMargin = dp(10);
        box.addView(hint, hintLp);

        wrap.setVisibility(View.VISIBLE);
        return wrap;
    }

    private int dp(int v) {
        return Math.round(getResources().getDisplayMetrics().density * v);
    }

    /** 按日期轮换一句与记账相关的话，纯装饰，不联网 */
    private String dailyQuote() {
        String[] quotes = {
                "记清楚每一笔，心里才有底。",
                "今天的账记完，明天才轻松。",
                "钱花在哪儿，日子就长什么样。",
                "不嫌一笔小，怕的是漏了一笔。",
                "账本是过去的记录，也是下一刻的底气。",
                "存下的不只是钱，还有选择权。",
                "该花的花，该记的记。",
                "月末对得上账，是一种踏实的快乐。"
        };
        int day = (int) ((System.currentTimeMillis() / 86400000L) % quotes.length);
        return quotes[Math.abs(day) % quotes.length];
    }

    public void evalJs(String code) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    /** 原生录音前申请麦克风权限；已有权限或已拒绝时直接返回。 */
    public void requestMicPermission() {
        runOnUiThread(() -> {
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) return;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC_NATIVE);
        });
    }

    /** 把导出的 Excel / JSON 等文件写入系统下载目录 */
    public void saveToDownloads(String name, String base64) {
        try {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            String mime = mimeOf(name);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new IOException("无法创建下载文件");
                try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                    if (os == null) throw new IOException("无法写入下载文件");
                    os.write(data);
                }
                toast("已保存到「下载」：" + name);
            } else {
                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) throw new IOException("存储不可用");
                File f = new File(dir, name);
                try (OutputStream os = new FileOutputStream(f)) {
                    os.write(data);
                }
                toast("已保存：" + f.getAbsolutePath());
            }
        } catch (Exception e) {
            toast("保存失败：" + e.getMessage());
            Log.e("SmartLedger", "saveToDownloads failed", e);
        }
    }

    private String mimeOf(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        if (n.endsWith(".csv")) return "text/csv";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        return "application/octet-stream";
    }

    public void toast(final String msg) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show());
    }

    private class WebClient extends WebViewClient {
        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            super.onPageStarted(view, url, favicon);
            // 新页开始的瞬间先盖住，避免白底一闪；页面自己会尽早回报 coverDone
            if (cover != null) { cover.setAlpha(1f); cover.setVisibility(View.VISIBLE); }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            // 页面通常会在渲染出登录卡片/主界面时主动 coverDone；这里只做很短时间的兜底
            if (cover != null) cover.postDelayed(() -> hideCover(), 700);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (APP_HOST.equals(uri.getHost())) return false;
            // 外部链接交给系统浏览器
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!APP_HOST.equals(uri.getHost()) || !"GET".equals(request.getMethod())) return null;
            String path = uri.getPath();
            if (path == null) path = "/";
            // 离线环境下平台接口没有后端，直接返回空 JSON，避免被回退成 index.html 导致 JSON 解析报错
            if (path.contains("__runtime__") || path.contains("/spark/")) {
                String body = "{\"code\":0,\"status_code\":\"0\",\"data\":{}}";
                if (path.contains("current_server_timestamp") || path.contains("server_time")) {
                    long ns = System.currentTimeMillis() * 1000000L;
                    body = "{\"code\":0,\"status_code\":\"0\",\"data\":{\"timestampNs\":" + ns + "}}";
                }
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                return new WebResourceResponse("application/json", "utf-8", new ByteArrayInputStream(bytes));
            }
            String rel = path.startsWith("/") ? path.substring(1) : path;
            if (rel.isEmpty()) {
                rel = "www/index.html";
            } else {
                rel = "www/" + rel;
                if (!rel.contains(".")) rel = "www/index.html";
            }
            try {
                InputStream is = getAssets().open(rel);
                String mime = mimeOfAsset(rel);
                return new WebResourceResponse(mime, mime.startsWith("text/") ? "utf-8" : null, is);
            } catch (Exception e) {
                try {
                    InputStream is = getAssets().open("www/index.html");
                    return new WebResourceResponse("text/html", "utf-8", is);
                } catch (Exception ignored) {
                    return new WebResourceResponse("text/plain", "utf-8", null);
                }
            }
        }
    }

    private String mimeOfAsset(String rel) {
        String n = rel.toLowerCase(Locale.ROOT);
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "text/javascript";
        if (n.endsWith(".mjs")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json") || n.endsWith(".webmanifest")) return "application/json";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".gif")) return "image/gif";
        if (n.endsWith(".woff2")) return "font/woff2";
        if (n.endsWith(".woff")) return "font/woff";
        if (n.endsWith(".ttf")) return "font/ttf";
        if (n.endsWith(".ico")) return "image/x-icon";
        if (n.endsWith(".map")) return "application/json";
        if (n.endsWith(".xml") || n.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    private class Chrome extends WebChromeClient {
        @Override
        public void onPermissionRequest(final PermissionRequest request) {
            runOnUiThread(() -> {
                boolean wantsAudio = false;
                for (String r : request.getResources()) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsAudio = true;
                }
                if (wantsAudio) {
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(request.getResources());
                    } else {
                        pendingPerm = request;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                    }
                } else {
                    request.deny();
                }
            });
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = cb;
            try {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                String[] accept = params.getAcceptTypes();
                if (accept != null && accept.length > 0) {
                    i.putExtra(Intent.EXTRA_MIME_TYPES, accept);
                }
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                startActivityForResult(Intent.createChooser(i, "选择文件"), REQ_FILE);
                return true;
            } catch (Exception e) {
                fileCallback = null;
                return false;
            }
        }

        @Override
        public boolean onConsoleMessage(ConsoleMessage cm) {
            Log.i("SmartLedgerWeb", cm.message() + " @" + cm.sourceId() + ":" + cm.lineNumber());
            return true;
        }

        @Override
        public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("知道了", (d, w) -> result.confirm())
                    .setOnCancelListener(d -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("确定", (d, w) -> result.confirm())
                    .setNegativeButton("取消", (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, final JsPromptResult result) {
            final EditText input = new EditText(MainActivity.this);
            input.setText(defaultValue == null ? "" : defaultValue);
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setView(input)
                    .setPositiveButton("确定", (d, w) -> result.confirm(input.getText().toString()))
                    .setNegativeButton("取消", (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel())
                    .show();
            return true;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_MIC && pendingPerm != null) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (granted) pendingPerm.grant(pendingPerm.getResources());
            else pendingPerm.deny();
            pendingPerm = null;
        } else if (requestCode == REQ_MIC_NATIVE && grantResults.length > 0) {
            if (grantResults[0] == PackageManager.PERMISSION_GRANTED) toast("麦克风已授权，可以点语音记账了");
            else toast("麦克风权限未开启，请到系统设置里允许");
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            if (fileCallback == null) return;
            Uri[] uris = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    uris = new Uri[n];
                    for (int i = 0; i < n; i++) uris[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    uris = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(uris);
            fileCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if (web != null && web.canGoBack()) {
                web.goBack();
                return true;
            }
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (bridge != null) bridge.shutdown();
        if (web != null) {
            web.removeJavascriptInterface("AndroidNative");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    // 供 Bridge 使用
    public WebView webView() {
        return web;
    }

    // ===== 指纹 / 生物识别解锁 =====
    /** 设备是否有可用的指纹（或已录入的生物识别）；Android 8.0 以下直接返回不可用 */
    public boolean biometricAvailable() {
        if (Build.VERSION.SDK_INT < 28) return false;
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                android.hardware.biometrics.BiometricManager bm =
                        (android.hardware.biometrics.BiometricManager) getSystemService(BiometricManager.class);
                if (bm == null) return false;
                int r = bm.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK);
                return r == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
            }
            android.hardware.fingerprint.FingerprintManager fm =
                    (android.hardware.fingerprint.FingerprintManager) getSystemService(FINGERPRINT_SERVICE);
            return fm != null && fm.isHardwareDetected() && fm.hasEnrolledFingerprints();
        } catch (Throwable t) {
            Log.e("SmartLedger", "biometricAvailable failed", t);
            return false;
        }
    }

    /** 弹出系统指纹框；结果通过回调返回（ok=true 表示验证通过） */
    public void authBiometric(final java.util.function.BiConsumer<Boolean, String> cb) {
        runOnUiThread(() -> {
            if (!biometricAvailable()) {
                cb.accept(false, "未录入指纹，或此设备不支持指纹解锁");
                return;
            }
            try {
                android.hardware.biometrics.BiometricPrompt.Builder builder =
                        new android.hardware.biometrics.BiometricPrompt.Builder(this)
                                .setTitle("解锁记账本")
                                .setSubtitle("验证指纹后直接进入，不必输入登录密码")
                                .setNegativeButton("用密码登录", getMainExecutor(),
                                        (dialog, which) -> cb.accept(false, "已取消"));
                if (Build.VERSION.SDK_INT >= 29) {
                    builder.setAllowedAuthenticators(
                            android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_WEAK);
                }
                builder.build().authenticate(
                        new android.os.CancellationSignal(),
                        getMainExecutor(),
                        new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                            @Override
                            public void onAuthenticationSucceeded(
                                    android.hardware.biometrics.BiometricPrompt.AuthenticationResult result) {
                                cb.accept(true, "");
                            }

                            @Override
                            public void onAuthenticationError(int errorCode, CharSequence errString) {
                                cb.accept(false, String.valueOf(errString));
                            }
                        });
            } catch (Throwable t) {
                Log.e("SmartLedger", "authBiometric failed", t);
                cb.accept(false, "无法调起指纹验证：" + t.getMessage());
            }
        });
    }
}



package com.doubao.smartledger;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * WebView 与原生能力之间的桥。所有异步方法统一走 invoke(id, method, args)，
 * 完成后回调页面里的 window.__androidResolve(id, jsonString)。
 */
public class AppBridge {
    private static final String TAG = "SmartLedgerBridge";

    private final MainActivity activity;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService pool = Executors.newFixedThreadPool(4);
    private final VoiceVosk voice;
    private final OcrMlKit ocr;
    private final VoiceRecorder recorder;
    private final VoiceAsr asr;

    public AppBridge(MainActivity activity) {
        this.activity = activity;
        this.voice = new VoiceVosk(activity.getApplicationContext());
        this.ocr = new OcrMlKit();
        this.recorder = new VoiceRecorder();
        this.asr = new VoiceAsr(activity);
    }

    @JavascriptInterface
    public String getAppVersion() {
        try {
            return activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void coverDone() {
        // 新界面已经渲染出来了，可以撤掉重载期间的遮罩
        try {
            activity.hideCover();
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public void invoke(final int id, final String method, final String argsJson) {
        pool.execute(() -> {
            String payload;
            try {
                JSONArray args = new JSONArray(argsJson == null || argsJson.isEmpty() ? "[]" : argsJson);
                if ("bioPrompt".equals(method)) {
                    // 指纹框需要等用户操作，异步回调
                    JSONObject pre = new JSONObject();
                    activity.authBiometric((ok, msg) -> {
                        JSONObject o = new JSONObject();
                        try {
                            o.put("ok", ok);
                            if (!ok) o.put("error", msg == null || msg.isEmpty() ? "未通过验证" : msg);
                        } catch (Exception ignored) { }
                        ui.post(() -> activity.evalJs("window.__androidResolve&&window.__androidResolve("
                                + id + "," + JSONObject.quote(o.toString()) + ")"));
                    });
                    return;
                }
                JSONObject out = dispatch(method, args);
                payload = out.toString();
            } catch (Throwable t) {
                Log.e(TAG, "invoke " + method + " failed", t);
                JSONObject err = new JSONObject();
                try {
                    err.put("ok", false);
                    err.put("error", t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage());
                } catch (Exception ignored) { }
                payload = err.toString();
            }
            final String finalPayload = payload;
            ui.post(() -> activity.evalJs("window.__androidResolve&&window.__androidResolve(" + id + "," + JSONObject.quote(finalPayload) + ")"));
        });
    }

    private JSONObject dispatch(String method, JSONArray args) throws Exception {
        switch (method == null ? "" : method) {
            case "bioStatus": {
                JSONObject o = new JSONObject();
                o.put("ok", true);
                o.put("available", activity.biometricAvailable());
                return o;
            }
            case "httpRequest":
                return Remote.httpRequest(args.optString(0, "GET"), args.optString(1, ""),
                        args.optString(2, ""), args.optString(3, ""));
            case "notifStatus":
                return notifStatus();
            case "notifOpenSettings": {
                android.content.Intent i = new android.content.Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
                if (android.os.Build.VERSION.SDK_INT >= 22) i.setAction(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(i);
                return ok();
            }
            case "overlayOpenSettings": {
                android.content.Intent i = new android.content.Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        android.net.Uri.parse("package:" + activity.getPackageName()));
                i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(i);
                return ok();
            }
            case "overlayStart":
                return overlayStart();
            case "overlayStop": {
                activity.stopService(new android.content.Intent(activity, OverlayService.class));
                return ok();
            }
            case "notifPeek": {
                JSONObject o = new JSONObject();
                o.put("ok", true);
                o.put("items", NotifListener.drain(activity));
                return o;
            }
            case "notifClear": {
                activity.getSharedPreferences("lp_notif_queue", android.content.Context.MODE_PRIVATE).edit().putString("items", "[]").apply();
                return ok();
            }
            case "stt":
                return voice.recognize(args.optString(0, ""));
            case "recStart":
                if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    activity.requestMicPermission();
                    return fail("需要麦克风权限：请在系统弹窗里点「允许」，然后重新点语音记账");
                }
                return recorder.start(activity);
            case "recStop":
                return recorder.stop();
            case "recCancel":
                return recorder.cancel();
            case "asrStart":
                if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    activity.requestMicPermission();
                    return fail("需要麦克风权限：请在系统弹窗里点「允许」，然后重新点语音记账");
                }
                return asr.start();
            case "asrStop":
                return asr.stop();
            case "asrCancel":
                return asr.cancel();
            case "micStatus": {
                JSONObject o = new JSONObject();
                try {
                    o.put("ok", true);
                    o.put("granted", activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED);
                } catch (Exception ignored) { }
                return o;
            }
            case "ocr":
                return ocr.recognize(args.optJSONArray(0));
            case "indexHistory":
                return Remote.indexHistory(args.optString(0, "sse"));
            case "fundNav":
                return Remote.fundNav(args.optString(0, ""));
            case "assetHistory":
                return Remote.assetHistory(args.optString(0, "stock"), args.optString(1, ""));
            case "metals":
                return Remote.metals();
            case "futures":
                return Remote.futures();
            case "lanTest":
                return Remote.lanTest(args.optString(0, ""), args.optString(1, ""));
            case "lanPull":
                return Remote.lanPull(args.optString(0, ""), args.optString(1, ""));
            case "lanPush":
                return Remote.lanPush(args.optString(0, ""), args.optString(1, ""), args.optString(2, "[]"));
            case "lanUpload":
                return Remote.lanUpload(args.optString(0, ""), args.optString(1, ""), args.optString(2, ""));
            case "ping":
                return ok();
            case "apkDownload":
                return apkDownload(args.optString(0, ""), args.optString(1, "SmartLedger-latest.apk"));
            case "apkProgress":
                return apkProgress();
            case "apkInstall":
                return apkInstall(args.optString(0, ""));
            case "apkPerm": {
                JSONObject o = new JSONObject();
                o.put("ok", true);
                o.put("allowed", canInstallPackages());
                return o;
            }
            case "apkPermOpen": {
                openUnknownSourcesSetting();
                return ok();
            }
            default:
                return fail("未知方法：" + method);
        }
    }

    private JSONObject notifStatus() throws Exception {
        JSONObject o = new JSONObject();
        boolean listener = false;
        try {
            String flat = android.provider.Settings.Secure.getString(activity.getContentResolver(),
                    "enabled_notification_listeners");
            if (flat != null) listener = flat.contains(activity.getPackageName());
            if (!listener) {
                android.content.ComponentName cn = new android.content.ComponentName(activity, NotifListener.class);
                android.service.notification.NotificationListenerService.requestRebind(cn);
            }
        } catch (Throwable ignored) { }
        o.put("ok", true);
        o.put("listener", listener);
        o.put("overlay", OverlayService.canDraw(activity));
        o.put("overlayRunning", OverlayService.isRunning());
        o.put("queued", NotifListener.peekArray(activity.getSharedPreferences("lp_notif_queue", android.content.Context.MODE_PRIVATE)).length());
        return o;
    }

    private JSONObject overlayStart() throws Exception {
        if (!OverlayService.canDraw(activity)) return fail("请先授予悬浮窗权限");
        activity.startService(new android.content.Intent(activity, OverlayService.class));
        return ok();
    }

    private JSONObject ok() {        JSONObject o = new JSONObject();
        try { o.put("ok", true); } catch (Exception ignored) { }
        return o;
    }

    // ---------------- 应用内更新 ----------------

    private static volatile String dlState = "idle";
    private static volatile long dlRead = 0;
    private static volatile long dlTotal = 0;
    private static volatile String dlErr = "";
    private static volatile String dlPath = "";
    private static volatile Thread dlThread = null;

    private boolean canInstallPackages() {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                return activity.getPackageManager().canRequestPackageInstalls();
            }
            return true;
        } catch (Throwable t) {
            return true;
        }
    }

    private void openUnknownSourcesSetting() {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                android.content.Intent i = new android.content.Intent(
                        android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        android.net.Uri.parse("package:" + activity.getPackageName()));
                i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(i);
            }
        } catch (Throwable t) {
            Log.w(TAG, "打开安装未知应用设置失败", t);
        }
    }

    private JSONObject apkProgress() throws Exception {
        JSONObject o = new JSONObject();
        o.put("ok", true);
        o.put("state", dlState);
        o.put("bytes", dlRead);
        o.put("total", dlTotal);
        if (dlErr != null && !dlErr.isEmpty()) o.put("error", dlErr);
        if (dlPath != null && !dlPath.isEmpty()) o.put("path", dlPath);
        return o;
    }

    private JSONObject apkDownload(final String url, final String fileName) throws Exception {
        if (url == null || !(url.startsWith("http://") || url.startsWith("https://"))) {
            return fail("下载地址无效");
        }
        if ("downloading".equals(dlState) && dlThread != null && dlThread.isAlive()) {
            return fail("已有下载任务在进行，请稍候");
        }
        final String safe = (fileName == null || fileName.isEmpty() ? "SmartLedger-latest.apk" : fileName)
                .replaceAll("[^A-Za-z0-9._-]", "_");
        dlState = "downloading";
        dlRead = 0;
        dlTotal = 0;
        dlErr = "";
        dlPath = "";
        dlThread = new Thread(() -> runDownload(url, safe), "apk-download");
        dlThread.setDaemon(true);
        dlThread.start();
        JSONObject o = new JSONObject();
        o.put("ok", true);
        o.put("started", true);
        return o;
    }

    private void runDownload(String url, String safeName) {
        java.net.HttpURLConnection conn = null;
        try {
            java.io.File dir = new java.io.File(activity.getCacheDir(), "updates");
            if (!dir.exists() && !dir.mkdirs()) throw new java.io.IOException("无法创建下载目录");
            java.io.File out = new java.io.File(dir, safeName);
            String current = url;
            for (int hop = 0; hop < 6; hop++) {
                java.net.URL u = new java.net.URL(current);
                conn = (java.net.HttpURLConnection) u.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(40000);
                conn.setRequestProperty("User-Agent", "SmartLedger-Android");
                int code = conn.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    conn = null;
                    if (loc == null) throw new java.io.IOException("服务器跳转缺少地址");
                    current = new java.net.URL(u, loc).toString();
                    continue;
                }
                if (code != 200) throw new java.io.IOException("下载失败（HTTP " + code + "）");
                dlTotal = conn.getContentLength();
                try (java.io.InputStream in = conn.getInputStream();
                     java.io.FileOutputStream fos = new java.io.FileOutputStream(out)) {
                    byte[] buf = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        fos.write(buf, 0, n);
                        dlRead += n;
                    }
                }
                dlState = "done";
                dlPath = out.getAbsolutePath();
                return;
            }
            throw new java.io.IOException("跳转次数过多，请换一个下载源");
        } catch (Throwable t) {
            dlState = "error";
            dlErr = t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage();
            Log.e(TAG, "下载更新包失败", t);
        } finally {
            if (conn != null) {
                try { conn.disconnect(); } catch (Throwable ignored) { }
            }
        }
    }

    private JSONObject apkInstall(String path) throws Exception {
        java.io.File file = (path == null || path.isEmpty())
                ? new java.io.File(new java.io.File(activity.getCacheDir(), "updates"), "SmartLedger-latest.apk")
                : new java.io.File(path);
        if (!file.isFile()) return fail("安装包不存在，请重新下载");
        if (!canInstallPackages()) {
            openUnknownSourcesSetting();
            return fail("请先允许「安装未知应用」，返回后再次点安装");
        }
        android.net.Uri uri = new android.net.Uri.Builder()
                .scheme("content")
                .authority(ApkProvider.AUTHORITY)
                .appendPath(file.getName())
                .build();
        android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION
                | android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
        activity.startActivity(i);
        return ok();
    }

    private JSONObject fail(String msg) {
        JSONObject o = new JSONObject();
        try { o.put("ok", false); o.put("error", msg); } catch (Exception ignored) { }
        return o;
    }

    @JavascriptInterface
    public void saveFile(final String name, final String base64) {
        activity.saveToDownloads(name, base64);
    }

    @JavascriptInterface
    public void toast(final String msg) {
        activity.toast(msg);
    }

    @JavascriptInterface
    public String platform() {
        return "android";
    }

    public void shutdown() {
        pool.shutdownNow();
    }
}

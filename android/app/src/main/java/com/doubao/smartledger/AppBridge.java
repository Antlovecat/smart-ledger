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

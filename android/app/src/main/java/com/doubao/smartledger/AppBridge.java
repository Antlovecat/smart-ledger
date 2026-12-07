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
            case "ping":
                return ok();
            default:
                return fail("未知方法：" + method);
        }
    }

    private JSONObject ok() {
        JSONObject o = new JSONObject();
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

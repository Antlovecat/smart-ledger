package com.doubao.smartledger;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * 调用手机系统语音识别（华为/安卓语音服务），比内置 Vosk 小模型更适合长句。
 * 不可用时返回错误，由 JS 回落到原生录音 + 离线识别。
 */
public class VoiceAsr {
    private static final String TAG = "SmartLedgerAsr";
    private final Activity activity;
    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private CountDownLatch started;
    private CountDownLatch done;
    private volatile String text = "";
    private volatile String error = "";
    private boolean active;

    public VoiceAsr(Activity activity) {
        this.activity = activity;
    }

    public JSONObject start() {
        text = "";
        error = "";
        started = new CountDownLatch(1);
        done = new CountDownLatch(1);
        main.post(() -> {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(activity)) {
                    error = "手机没有可用的系统语音识别服务";
                    started.countDown();
                    done.countDown();
                    return;
                }
                recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
                recognizer.setRecognitionListener(new Listener());
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN");
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "zh-CN");
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
                intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1800);
                recognizer.startListening(intent);
                active = true;
                started.countDown();
            } catch (Throwable t) {
                error = "系统语音识别启动失败：" + msg(t);
                started.countDown();
                done.countDown();
            }
        });
        try {
            started.await(5, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        if (!error.isEmpty()) return fail(error);
        JSONObject out = ok("正在听");
        return out;
    }

    public JSONObject stop() {
        if (done == null) return fail("没有正在进行的语音识别");
        main.post(() -> {
            try {
                if (recognizer != null) recognizer.stopListening();
            } catch (Throwable ignored) { }
        });
        try {
            done.await(12, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        String result = text == null ? "" : text.trim();
        String err = error;
        cleanup();
        if (!err.isEmpty()) return fail(err);
        if (result.isEmpty()) return fail("没有听清，请再说一遍");
        JSONObject out = ok("识别完成");
        try {
            out.put("text", result);
            out.put("source", "system");
        } catch (Exception ignored) { }
        return out;
    }

    public JSONObject cancel() {
        main.post(() -> {
            try {
                if (recognizer != null) recognizer.cancel();
            } catch (Throwable ignored) { }
            cleanup();
        });
        return ok("已取消");
    }

    private void cleanup() {
        active = false;
        try {
            if (recognizer != null) recognizer.destroy();
        } catch (Throwable ignored) { }
        recognizer = null;
    }

    private class Listener implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle params) { }
        @Override public void onBeginningOfSpeech() { }
        @Override public void onRmsChanged(float rmsdB) { }
        @Override public void onBufferReceived(byte[] buffer) { }
        @Override public void onEndOfSpeech() { }
        @Override public void onPartialResults(Bundle partialResults) {
            ArrayList<String> list = partialResults == null ? null : partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (list != null && !list.isEmpty()) text = list.get(0);
        }
        @Override public void onResults(Bundle results) {
            ArrayList<String> list = results == null ? null : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (list != null && !list.isEmpty()) text = list.get(0);
            if (done != null) done.countDown();
        }
        @Override public void onError(int errorCode) {
            error = errorText(errorCode);
            if (done != null) done.countDown();
        }
        @Override public void onEvent(int eventType, Bundle params) { }
    }

    private String errorText(int code) {
        switch (code) {
            case SpeechRecognizer.ERROR_AUDIO: return "系统语音识别录音出错";
            case SpeechRecognizer.ERROR_CLIENT: return "系统语音识别客户端出错";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: return "麦克风权限未开启";
            case SpeechRecognizer.ERROR_NETWORK: return "系统语音服务网络错误";
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: return "系统语音服务网络超时";
            case SpeechRecognizer.ERROR_NO_MATCH: return "没有听清，请再说一遍";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: return "系统语音识别正忙，请稍后再试";
            case SpeechRecognizer.ERROR_SERVER: return "系统语音服务返回错误";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: return "没有检测到说话，请再说一遍";
            default: return "系统语音识别失败（" + code + "）";
        }
    }

    private static JSONObject ok(String message) {
        JSONObject o = new JSONObject();
        try { o.put("ok", true); o.put("message", message); } catch (Exception ignored) { }
        return o;
    }

    private static JSONObject fail(String message) {
        Log.w(TAG, message);
        JSONObject o = new JSONObject();
        try { o.put("ok", false); o.put("error", message); } catch (Exception ignored) { }
        return o;
    }

    private static String msg(Throwable t) {
        String s = t.getMessage();
        return s == null || s.isEmpty() ? t.getClass().getSimpleName() : s;
    }
}

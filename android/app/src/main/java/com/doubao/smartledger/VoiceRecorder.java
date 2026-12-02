package com.doubao.smartledger;

import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.util.Base64;
import android.util.Log;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.Locale;

/**
 * 安卓原生录音：16kHz、单声道、16bit PCM，直接输出 WAV 的 base64。
 * 用于绕开部分系统 WebView 的 getUserMedia 麦克风通道异常。
 */
public class VoiceRecorder {
    private static final String TAG = "SmartLedgerRecorder";
    private static final int SAMPLE_RATE = 16000;

    private final Object lock = new Object();
    private AudioRecord record;
    private Thread worker;
    private volatile boolean active;
    private ByteArrayOutputStream pcm;
    private volatile String readError;
    private long startedAt;

    public JSONObject start(Context ctx) {
        synchronized (lock) {
            if (active) return ok("录音已在进行");
            try {
                int minBuf = AudioRecord.getMinBufferSize(
                        SAMPLE_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                if (minBuf <= 0) return fail("麦克风不可用（无法获取录音缓冲区）");
                int bufBytes = Math.max(minBuf * 2, SAMPLE_RATE * 2 / 5);
                AudioRecord r = new AudioRecord(
                        MediaRecorder.AudioSource.MIC, SAMPLE_RATE,
                        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, bufBytes);
                if (r.getState() != AudioRecord.STATE_INITIALIZED) {
                    r.release();
                    return fail("麦克风初始化失败，可能被其他应用占用");
                }
                pcm = new ByteArrayOutputStream(SAMPLE_RATE * 2 * 20);
                readError = null;
                active = true;
                startedAt = System.currentTimeMillis();
                try {
                    r.startRecording();
                } catch (Throwable t) {
                    active = false;
                    r.release();
                    return fail("麦克风启动失败：" + msg(t));
                }
                if (r.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
                    active = false;
                    r.release();
                    return fail("麦克风没有进入录音状态");
                }
                record = r;
                worker = new Thread(() -> {
                    short[] buf = new short[Math.max(1024, bufBytes / 2)];
                    while (active) {
                        int n;
                        try {
                            n = r.read(buf, 0, buf.length);
                        } catch (Throwable t) {
                            readError = msg(t);
                            break;
                        }
                        if (n > 0) {
                            synchronized (pcm) {
                                for (int i = 0; i < n; i++) {
                                    short v = buf[i];
                                    pcm.write(v & 0xff);
                                    pcm.write((v >> 8) & 0xff);
                                }
                            }
                        } else if (n < 0) {
                            readError = "麦克风读取失败（" + n + "）";
                            break;
                        }
                    }
                }, "SmartLedgerRecorder");
                worker.start();
                JSONObject out = ok("录音中");
                out.put("sampleRate", SAMPLE_RATE);
                return out;
            } catch (Throwable t) {
                active = false;
                release();
                return fail("无法启动录音：" + msg(t));
            }
        }
    }

    public JSONObject stop() {
        synchronized (lock) {
            if (!active && record == null) return fail("没有正在进行的录音");
            active = false;
            long elapsed = startedAt > 0 ? System.currentTimeMillis() - startedAt : 0;
            try {
                if (record != null) record.stop();
            } catch (Throwable ignored) { }
            if (worker != null) {
                try { worker.join(1200); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            }
            release();
            if (readError != null) return fail(readError);
            byte[] data;
            synchronized (pcm) {
                data = pcm == null ? new byte[0] : pcm.toByteArray();
            }
            if (data.length < 16000) {
                return fail("录音太短，再说久一点");
            }
            byte[] wav = toWav(data);
            JSONObject out = ok("录音完成");
            try {
                out.put("wav", Base64.encodeToString(wav, Base64.NO_WRAP));
                out.put("seconds", Math.round(elapsed / 100) / 10.0);
                out.put("bytes", data.length);
            } catch (Exception ignored) { }
            return out;
        }
    }

    public JSONObject cancel() {
        synchronized (lock) {
            active = false;
            try { if (record != null) record.stop(); } catch (Throwable ignored) { }
            if (worker != null) {
                try { worker.join(800); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            }
            release();
            pcm = null;
            return ok("已取消");
        }
    }

    public boolean isRecording() {
        return active;
    }

    private void release() {
        try { if (record != null) record.release(); } catch (Throwable ignored) { }
        record = null;
        worker = null;
    }

    private static byte[] toWav(byte[] pcm) {
        byte[] out = new byte[44 + pcm.length];
        int dataLen = pcm.length;
        int byteRate = SAMPLE_RATE * 2;
        out[0] = 'R'; out[1] = 'I'; out[2] = 'F'; out[3] = 'F';
        writeInt(out, 4, 36 + dataLen);
        out[8] = 'W'; out[9] = 'A'; out[10] = 'V'; out[11] = 'E';
        out[12] = 'f'; out[13] = 'm'; out[14] = 't'; out[15] = ' ';
        writeInt(out, 16, 16);
        writeShort(out, 20, 1);
        writeShort(out, 22, 1);
        writeInt(out, 24, SAMPLE_RATE);
        writeInt(out, 28, byteRate);
        writeShort(out, 32, 2);
        writeShort(out, 34, 16);
        out[36] = 'd'; out[37] = 'a'; out[38] = 't'; out[39] = 'a';
        writeInt(out, 40, dataLen);
        System.arraycopy(pcm, 0, out, 44, dataLen);
        return out;
    }

    private static void writeInt(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xff);
        b[off + 1] = (byte) ((v >> 8) & 0xff);
        b[off + 2] = (byte) ((v >> 16) & 0xff);
        b[off + 3] = (byte) ((v >> 24) & 0xff);
    }

    private static void writeShort(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xff);
        b[off + 1] = (byte) ((v >> 8) & 0xff);
    }

    private static JSONObject ok(String message) {
        JSONObject o = new JSONObject();
        try { o.put("ok", true); o.put("message", message); } catch (Exception ignored) { }
        return o;
    }

    private static JSONObject fail(String message) {
        JSONObject o = new JSONObject();
        try { o.put("ok", false); o.put("error", message); } catch (Exception ignored) { }
        return o;
    }

    private static String msg(Throwable t) {
        String s = t.getMessage();
        return s == null || s.isEmpty() ? t.getClass().getSimpleName() : s;
    }
}

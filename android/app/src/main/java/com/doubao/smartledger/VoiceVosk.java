package com.doubao.smartledger;

import android.content.Context;
import android.content.res.AssetManager;
import android.util.Base64;
import android.util.Log;

import org.json.JSONObject;
import org.vosk.LibVosk;
import org.vosk.LogLevel;
import org.vosk.Model;
import org.vosk.Recognizer;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** 离线中文语音识别（Vosk + 内置小模型） */
public class VoiceVosk {
    private static final String TAG = "SmartLedgerVoice";
    private static final String ASSET_DIR = "model-cn";
    private static Model model;

    private final Context ctx;

    public VoiceVosk(Context ctx) {
        this.ctx = ctx;
    }

    private synchronized Model ensureModel() throws Exception {
        if (model != null) return model;
        File dir = new File(ctx.getFilesDir(), "vosk-model-cn");
        File marker = new File(dir, ".ready");
        if (!marker.exists()) {
            copyDir(ASSET_DIR, dir);
            marker.createNewFile();
        }
        LibVosk.setLogLevel(LogLevel.WARNINGS);
        model = new Model(dir.getAbsolutePath());
        return model;
    }

    private void copyDir(String assetPath, File dest) throws Exception {
        AssetManager am = ctx.getAssets();
        String[] list = am.list(assetPath);
        if (list == null || list.length == 0) {
            copyFile(assetPath, new File(dest, new File(assetPath).getName()));
            return;
        }
        if (!dest.exists() && !dest.mkdirs()) throw new Exception("无法创建模型目录");
        for (String name : list) {
            String child = assetPath + "/" + name;
            File out = new File(dest, name);
            String[] sub = am.list(child);
            if (sub != null && sub.length > 0) {
                copyDir(child, out);
            } else {
                if (!out.getParentFile().exists()) out.getParentFile().mkdirs();
                copyFile(child, out);
            }
        }
    }

    private void copyFile(String assetPath, File outFile) throws Exception {
        try (InputStream is = ctx.getAssets().open(assetPath);
             OutputStream os = new FileOutputStream(outFile)) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
        }
    }

    public synchronized JSONObject recognize(String base64Wav) {
        JSONObject out = new JSONObject();
        try {
            if (base64Wav == null || base64Wav.isEmpty()) return err("没有收到录音数据");
            byte[] wav = Base64.decode(base64Wav, Base64.DEFAULT);
            byte[] pcm = Wav.toPcm16Mono16k(wav);
            if (pcm.length < 1600) return err("录音太短，再说久一点");

            Model m = ensureModel();
            Recognizer rec = new Recognizer(m, 16000.0f);
            try {
                rec.setWords(false);
                rec.acceptWaveForm(pcm, pcm.length);
                String result = rec.getFinalResult();
                String text = new JSONObject(result).optString("text", "").trim();
                text = text.replaceAll("(?<=[\\u4e00-\\u9fa5])\\s+(?=[\\u4e00-\\u9fa5])", "");
                if (text.isEmpty()) return err("没有听清，请再说一遍");
                out.put("ok", true);
                out.put("text", text);
                return out;
            } finally {
                rec.close();
            }
        } catch (Throwable t) {
            Log.e(TAG, "recognize failed", t);
            return err("离线语音识别失败：" + (t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage()));
        }
    }

    private JSONObject err(String message) {
        JSONObject o = new JSONObject();
        try {
            o.put("ok", false);
            o.put("error", message);
        } catch (Exception ignored) { }
        return o;
    }

    /** 16kHz 单声道 16bit PCM 解析 */
    static class Wav {
        static byte[] toPcm16Mono16k(byte[] wav) throws Exception {
            if (wav.length < 44) throw new Exception("音频数据不完整");
            int sampleRate = 16000;
            int channels = 1;
            int bits = 16;
            int dataOff = -1;
            int dataLen = -1;
            int pos = 12;
            while (pos + 8 <= wav.length) {
                String id = new String(wav, pos, 4, "US-ASCII");
                int size = littleInt(wav, pos + 4);
                int body = pos + 8;
                if ("fmt ".equals(id)) {
                    channels = littleShort(wav, body + 2);
                    sampleRate = littleInt(wav, body + 4);
                    bits = littleShort(wav, body + 14);
                } else if ("data".equals(id)) {
                    dataOff = body;
                    dataLen = Math.min(size, wav.length - body);
                    break;
                }
                pos = body + size + (size % 2);
            }
            if (dataOff < 0 || dataLen <= 0) throw new Exception("找不到音频数据");
            if (bits != 16) throw new Exception("暂不支持该录音格式");

            int frames = dataLen / (2 * Math.max(1, channels));
            short[] mono = new short[frames];
            for (int i = 0; i < frames; i++) {
                int sum = 0;
                for (int ch = 0; ch < channels; ch++) {
                    int idx = dataOff + (i * channels + ch) * 2;
                    sum += (short) ((wav[idx] & 0xff) | (wav[idx + 1] << 8));
                }
                mono[i] = (short) (sum / channels);
            }

            short[] target;
            if (sampleRate == 16000) {
                target = mono;
            } else {
                int n = (int) Math.round(frames * 16000.0 / sampleRate);
                target = new short[n];
                for (int i = 0; i < n; i++) {
                    int src = (int) (i * (double) sampleRate / 16000.0);
                    if (src >= frames) src = frames - 1;
                    target[i] = mono[src];
                }
            }

            ByteArrayOutputStream bos = new ByteArrayOutputStream(target.length * 2);
            for (short v : target) {
                bos.write(v & 0xff);
                bos.write((v >> 8) & 0xff);
            }
            return bos.toByteArray();
        }

        static int littleInt(byte[] b, int off) {
            return (b[off] & 0xff) | ((b[off + 1] & 0xff) << 8) | ((b[off + 2] & 0xff) << 16) | ((b[off + 3] & 0xff) << 24);
        }

        static int littleShort(byte[] b, int off) {
            return (b[off] & 0xff) | ((b[off + 1] & 0xff) << 8);
        }
    }
}

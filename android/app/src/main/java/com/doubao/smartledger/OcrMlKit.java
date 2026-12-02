package com.doubao.smartledger;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.util.Log;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.concurrent.TimeUnit;

/** 离线中文 OCR（ML Kit 内置模型） */
public class OcrMlKit {
    private static final String TAG = "SmartLedgerOcr";

    public JSONObject recognize(JSONArray payloads) {
        JSONObject out = new JSONObject();
        TextRecognizer recognizer = null;
        try {
            if (payloads == null || payloads.length() == 0) return err("没有收到图片");
            recognizer = TextRecognition.getClient(new ChineseTextRecognizerOptions.Builder().build());
            StringBuilder all = new StringBuilder();
            int total = Math.min(payloads.length(), 6);
            for (int i = 0; i < total; i++) {
                JSONObject p = payloads.optJSONObject(i);
                if (p == null) continue;
                String b64 = p.optString("base64", "");
                if (b64.isEmpty()) continue;
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bmp == null) continue;
                InputImage image = InputImage.fromBitmap(bmp, 0);
                Text text = Tasks.await(recognizer.process(image), 60, TimeUnit.SECONDS);
                String t = text.getText();
                if (t != null && !t.trim().isEmpty()) {
                    all.append(t.trim()).append("\n");
                }
                bmp.recycle();
            }
            String joined = all.toString().trim();
            out.put("ok", true);
            out.put("text", joined);
            out.put("transactions", new JSONArray());
            if (joined.isEmpty()) {
                out.put("ok", false);
                out.put("error", "没有识别出文字，换一张清晰一点的截图试试");
            }
            return out;
        } catch (Throwable t) {
            Log.e(TAG, "ocr failed", t);
            return err("识别失败：" + (t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage()));
        } finally {
            if (recognizer != null) {
                try { recognizer.close(); } catch (Exception ignored) { }
            }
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
}

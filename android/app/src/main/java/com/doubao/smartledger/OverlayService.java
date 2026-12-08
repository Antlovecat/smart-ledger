package com.doubao.smartledger;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * 悬浮窗服务：常驻一个可拖动的圆形小气泡，识别到支付通知时在气泡旁弹出结算提示卡片。
 * 需要 SYSTEM_ALERT_WINDOW 权限，并以前台服务方式运行以免被系统回收。
 */
public class OverlayService extends Service {
    private static OverlayService instance;
    private WindowManager wm;
    private View bubble;
    private View card;
    private Handler ui = new Handler(Looper.getMainLooper());

    public static boolean isRunning() { return instance != null; }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        startForegroundSafe();
        ui.post(this::addBubble);
    }

    private void startForegroundSafe() {
        try {
            String ch = "lp_overlay";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null && nm.getNotificationChannel(ch) == null) {
                    NotificationChannel c = new NotificationChannel(ch, "自动记账悬浮窗", NotificationManager.IMPORTANCE_MIN);
                    c.setShowBadge(false);
                    nm.createNotificationChannel(c);
                }
            }
            Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? new Notification.Builder(this, ch)
                    : new Notification.Builder(this);
            b.setContentTitle("智能记账本")
                    .setContentText("通知监听悬浮窗运行中")
                    .setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setOngoing(true);
            startForeground(20117, b.build());
        } catch (Throwable ignored) { }
    }

    private void addBubble() {
        try {
            wm = (WindowManager) getSystemService(WINDOW_SERVICE);
            int size = dp(48);
            TextView tv = new TextView(this);
            tv.setText("记");
            tv.setTextColor(Color.WHITE);
            tv.setTextSize(16);
            tv.setGravity(Gravity.CENTER);
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor("#0d9488"));
            bg.setCornerRadius(size / 2f);
            bg.setStroke(dp(2), Color.parseColor("#33FFFFFF"));
            tv.setBackground(bg);
            tv.setElevation(dp(6));

            final WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    size, size,
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                            : WindowManager.LayoutParams.TYPE_PHONE,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    android.graphics.PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START;
            lp.x = dp(8);
            lp.y = dp(240);

            tv.setOnTouchListener(new View.OnTouchListener() {
                int startX, startY;
                float downX, downY;
                boolean moved;
                @Override
                public boolean onTouch(View v, MotionEvent e) {
                    switch (e.getAction()) {
                        case MotionEvent.ACTION_DOWN:
                            startX = lp.x; startY = lp.y; downX = e.getRawX(); downY = e.getRawY(); moved = false;
                            return true;
                        case MotionEvent.ACTION_MOVE:
                            int dx = (int) (e.getRawX() - downX), dy = (int) (e.getRawY() - downY);
                            if (Math.abs(dx) > dp(4) || Math.abs(dy) > dp(4)) moved = true;
                            lp.x = startX + dx; lp.y = startY + dy;
                            try { wm.updateViewLayout(v, lp); } catch (Throwable ignored) { }
                            return true;
                        case MotionEvent.ACTION_UP:
                            if (!moved) openApp();
                            return true;
                    }
                    return false;
                }
            });
            bubble = tv;
            wm.addView(tv, lp);
        } catch (Throwable ignored) { }
    }

    private void openApp() {
        try {
            Intent i = new Intent(this, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(i);
        } catch (Throwable ignored) { }
    }

    /** 识别成功后的浮层提示（3 秒自动消失） */
    public static void showTip(Context ctx, String label, double amount, String type) {
        OverlayService s = instance;
        if (s == null) return;
        s.ui.post(() -> s.renderTip(label, amount, type));
    }

    private void renderTip(String label, double amount, String type) {
        try {
            if (wm == null) return;
            removeTip();
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setPadding(dp(14), dp(10), dp(14), dp(10));
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor("#F21F2937"));
            bg.setCornerRadius(dp(12));
            box.setBackground(bg);

            TextView t1 = new TextView(this);
            t1.setText("已自动记账 · " + label);
            t1.setTextColor(Color.WHITE);
            t1.setTextSize(12);

            TextView t2 = new TextView(this);
            t2.setText((type.equals("收入") ? "+" : "-") + "￥" + String.format(java.util.Locale.CHINA, "%.2f", amount));
            t2.setTextColor(type.equals("收入") ? Color.parseColor("#34D399") : Color.parseColor("#FBBF24"));
            t2.setTextSize(18);
            box.addView(t1);
            box.addView(t2);

            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                            : WindowManager.LayoutParams.TYPE_PHONE,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                    android.graphics.PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START;
            lp.x = dp(64);
            lp.y = dp(236);
            card = box;
            wm.addView(box, lp);
            ui.postDelayed(this::removeTip, 3200);
        } catch (Throwable ignored) { }
    }

    private void removeTip() {
        try {
            if (card != null && wm != null) wm.removeView(card);
        } catch (Throwable ignored) { }
        card = null;
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onDestroy() {
        removeTip();
        try { if (bubble != null && wm != null) wm.removeView(bubble); } catch (Throwable ignored) { }
        bubble = null;
        instance = null;
        super.onDestroy();
    }

    public static boolean canDraw(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) return Settings.canDrawOverlays(ctx);
        return true;
    }
}

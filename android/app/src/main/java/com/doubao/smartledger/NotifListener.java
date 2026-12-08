package com.doubao.smartledger;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 通知栏监听：识别微信 / 支付宝的支付通知与银行扣款短信，解析成流水候选，写入本地队列。
 * 队列由前端通过 notifPeek 取走，取走后立即删除（最多保留 100 条）。
 */
public class NotifListener extends NotificationListenerService {
    private static final String TAG = "SmartLedgerNotif";
    private static final String SP = "lp_notif_queue";
    private static final String KEY = "items";

    private static final Pattern AMOUNT_META = Pattern.compile(
            "(?:人民币|RMB|CNY|￥|¥)\\s*([0-9]{1,9}(?:,[0-9]{3})*(?:\\.[0-9]{1,2})?)");
    private static final Pattern AMOUNT_YUAN = Pattern.compile(
            "([0-9]{1,9}(?:,[0-9]{3})*(?:\\.[0-9]{1,2})?)\\s*元");

    private static final String[] WALLET_PKGS = {
            "com.tencent.mm",                 // 微信
            "com.eg.android.AlipayGphone",    // 支付宝
            "com.unionpay"                    // 云闪付
    };

    private static final String[] SMS_HINTS = {"银行", "信用卡", "储蓄卡", "尾号", "余额", "快捷支付", "银联"};

    private static long lastTs = 0;
    private static String lastSig = "";

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null || sbn.getNotification() == null) return;
            String pkg = sbn.getPackageName();
            Notification n = sbn.getNotification();
            Bundle ex = n.extras;
            if (ex == null) return;
            CharSequence t = ex.getCharSequence(Notification.EXTRA_TITLE);
            CharSequence c = ex.getCharSequence(Notification.EXTRA_TEXT);
            CharSequence big = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
            String title = t == null ? "" : t.toString().trim();
            String text = (big == null ? "" : big.toString().trim());
            if (text.isEmpty() && c != null) text = c.toString().trim();
            if (title.isEmpty() && text.isEmpty()) return;

            boolean wallet = inList(pkg, WALLET_PKGS);
            boolean sms = android.text.TextUtils.equals("sms", sbn.getNotification().category) || looksLikeSms(title, text, pkg);
            if (!wallet && !sms) return;
            if (pkg.equals("com.doubao.smartledger")) return;

            JSONObject rec = parse(pkg, title, text, wallet);
            if (rec == null) return;
            rec.put("ts", System.currentTimeMillis());
            String sig = pkg + "|" + title + "|" + text;
            long now = System.currentTimeMillis();
            if (sig.equals(lastSig) && now - lastTs < 60000) return;   // 同一条通知频繁刷新的去重
            lastSig = sig;
            lastTs = now;

            push(this, rec);
            try {
                if (OverlayService.isRunning()) OverlayService.showTip(this, rec.optString("label", "已识别一笔"), rec.optDouble("amount", 0), rec.optString("type", "支出"));
            } catch (Throwable ignored) { }
        } catch (Throwable e) {
            Log.e(TAG, "onNotificationPosted", e);
        }
    }

    private boolean inList(String pkg, String[] list) {
        for (String p : list) if (p.equals(pkg)) return true;
        return false;
    }

    private boolean looksLikeSms(String title, String text, String pkg) {
        if (pkg != null && (pkg.contains("messaging") || pkg.contains(".mms") || pkg.contains("sms"))) return true;
        String all = title + " " + text;
        boolean hint = false;
        for (String h : SMS_HINTS) if (all.contains(h)) { hint = true; break; }
        boolean money = all.contains("元") || all.contains("¥") || all.contains("￥");
        return hint && money;
    }

    /** 解析出 {type, amount, label, merchant, category, raw}；识别失败返回 null */
    private JSONObject parse(String pkg, String title, String text, boolean wallet) throws Exception {
        String all = (title + " " + text).replace("\u00a0", " ");
        String type = null;
        String[] incomeKeys = {"收入", "到账", "收款", "退款", "入账", "转入", "红包收", "已收"};
        String[] expenseKeys = {"支出", "支付", "付款", "消费", "扣款", "转出", "付出", "已付", "缴费", "还款"};
        for (String k : incomeKeys) if (all.contains(k)) { type = "收入"; break; }
        if (type == null) for (String k : expenseKeys) if (all.contains(k)) { type = "支出"; break; }
        if (type == null) {
            if (all.contains("账单") || all.contains("余额") || all.contains("验证码")) return null;
            type = "支出";
        }
        double amount = 0;
        Matcher m = AMOUNT_META.matcher(all);
        if (m.find()) amount = num(m.group(1));
        if (amount <= 0) {
            Matcher m2 = AMOUNT_YUAN.matcher(all);
            if (m2.find()) amount = num(m2.group(1));
        }
        if (amount <= 0) return null;
        if (amount > 1000000) return null;

        String merchant = "";
        String label;
        String category = "其他";
        if (pkg.equals("com.tencent.mm")) {
            merchant = all.contains("微信支付") ? "微信支付" : "微信";
            label = wallet ? "微信支付通知" : "微信通知";
        } else if (pkg.equals("com.eg.android.AlipayGphone")) {
            merchant = all.contains("支付宝") ? "支付宝" : "支付宝通知";
            label = "支付宝通知";
        } else if (pkg.equals("com.unionpay")) {
            merchant = "云闪付";
            label = "云闪付通知";
        } else {
            merchant = bankName(all);
            label = "短信记账";
        }
        if (all.contains("餐饮") || all.contains("外卖") || all.contains("美团") || all.contains("饿了么")) category = "餐饮";
        else if (all.contains("超市") || all.contains("便利店") || all.contains("购物")) category = "购物";
        else if (all.contains("地铁") || all.contains("公交") || all.contains("打车") || all.contains("加油")) category = "交通";
        else if (all.contains("话费") || all.contains("流量")) category = "通讯";

        String item = text.length() > 60 ? text.substring(0, 60) : text;
        JSONObject o = new JSONObject();
        o.put("type", type);
        o.put("amount", amount);
        o.put("label", label);
        o.put("merchant", merchant);
        o.put("category", category);
        o.put("item", item);
        o.put("pkg", pkg);
        o.put("raw", all);
        o.put("date", new SimpleDateFormat("yyyy-MM-dd", Locale.CHINA).format(new Date()));
        o.put("time", new SimpleDateFormat("HH:mm", Locale.CHINA).format(new Date()));
        return o;
    }

    private String bankName(String all) {
        String[] banks = {"工商银行", "建设银行", "农业银行", "中国银行", "交通银行", "招商银行", "邮政储蓄", "中信银行", "民生银行", "兴业银行", "浦发银行", "光大银行", "平安银行", "华夏银行", "广发银行", "青岛银行", "潍坊银行", "农商银行", "农村信用社"};
        for (String b : banks) if (all.contains(b)) return b;
        return "银行短信";
    }

    private double num(String s) {
        try { return Double.parseDouble(s.replace(",", "")); } catch (Exception e) { return 0; }
    }

    /* ------------ 队列 ------------ */

    public static synchronized void push(Context ctx, JSONObject rec) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(SP, Context.MODE_PRIVATE);
            JSONArray arr = peekArray(sp);
            arr.put(rec);
            while (arr.length() > 100) arr.remove(0);
            sp.edit().putString(KEY, arr.toString()).apply();
        } catch (Exception e) {
            Log.e(TAG, "push", e);
        }
    }

    public static synchronized JSONArray peekArray(SharedPreferences sp) {
        try {
            return new JSONArray(sp.getString(KEY, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    /** 取走队列（读后清空） */
    public static synchronized JSONArray drain(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(SP, Context.MODE_PRIVATE);
        JSONArray arr = peekArray(sp);
        sp.edit().putString(KEY, "[]").apply();
        return arr;
    }
}

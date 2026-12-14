package com.doubao.smartledger;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** 行情接口 + 局域网同步客户端 */
public class Remote {

    private static final String UA =
            "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";

    private static String httpGet(String url, String referer, int timeoutMs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(timeoutMs);
        c.setRequestProperty("User-Agent", UA);
        if (referer != null) c.setRequestProperty("Referer", referer);
        c.setRequestProperty("Accept", "*/*");
        try (InputStream is = c.getInputStream()) {
            BufferedReader r = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
            return sb.toString();
        } finally {
            c.disconnect();
        }
    }

    private static String httpPostJson(String url, String body, int timeoutMs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(timeoutMs);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setRequestProperty("User-Agent", UA);
        c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        byte[] data = body.getBytes(StandardCharsets.UTF_8);
        c.setFixedLengthStreamingMode(data.length);
        try (OutputStream os = c.getOutputStream()) {
            os.write(data);
        }
        try (InputStream is = c.getInputStream()) {
            BufferedReader r = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
            return sb.toString();
        } finally {
            c.disconnect();
        }
    }

    // ===== 指数历史 =====
    public static JSONObject indexHistory(String key) {
        String secid;
        String name;
        switch (key == null ? "sse" : key) {
            case "spx": secid = "100.SPX"; name = "标普500"; break;
            case "ndx": secid = "100.NDX"; name = "纳斯达克100"; break;
            default: secid = "1.000001"; name = "上证指数";
        }
        try {
            String url = "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" + secid
                    + "&fields1=f1,f2,f3&fields2=f51,f52,f53&klt=101&fqt=1&beg=20240101&end=20500101&lmt=800";
            String body = httpGet(url, "https://quote.eastmoney.com/", 15000);
            JSONObject j = new JSONObject(body);
            JSONObject data = j.optJSONObject("data");
            JSONArray klines = data == null ? null : data.optJSONArray("klines");
            JSONArray points = new JSONArray();
            if (klines != null) {
                for (int i = 0; i < klines.length(); i++) {
                    String[] parts = String.valueOf(klines.optString(i, "")).split(",");
                    if (parts.length < 3) continue;
                    double close;
                    try { close = Double.parseDouble(parts[2]); } catch (Exception e) { continue; }
                    JSONObject p = new JSONObject();
                    p.put("date", parts[0]);
                    p.put("close", close);
                    points.put(p);
                }
            }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("key", key);
            out.put("name", data == null ? name : data.optString("name", name));
            out.put("points", points);
            return out;
        } catch (Exception e) {
            return error("行情获取失败：" + msg(e));
        }
    }

    // ===== 贵金属行情（新浪财经：伦敦金/银、纽约铂金 + 国内 T+D）=====
    private static String[] sinaFields(String body, String key) {
        String marker = "hq_str_" + key + "=";
        int at = body.indexOf(marker);
        if (at < 0) return null;
        int s = body.indexOf('"', at);
        int e = s < 0 ? -1 : body.indexOf('"', s + 1);
        if (s < 0 || e < 0) return null;
        String raw = body.substring(s + 1, e);
        if (raw.isEmpty()) return null;
        return raw.split(",");
    }

    private static double numAt(String[] f, int idx) {
        if (f == null || idx >= f.length || f[idx] == null) return 0;
        try {
            double v = Double.parseDouble(f[idx].trim());
            return v > 0 ? v : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    private static JSONObject quoteObj(String[] f, int prevIdx) {
        if (f == null || f.length < 3) return null;
        try {
            double price = numAt(f, 0);
            double prev = numAt(f, prevIdx);
            if (!(prev > 0)) prev = numAt(f, 7);
            if (!(prev > 0)) prev = numAt(f, 1);
            if (price <= 0) return null;
            JSONObject o = new JSONObject();
            o.put("price", Math.round(price * 100) / 100.0);
            o.put("prev", Math.round(prev * 100) / 100.0);
            o.put("changePct", prev > 0 ? Math.round((price - prev) / prev * 10000) / 100.0 : 0);
            return o;
        } catch (Exception e) {
            return null;
        }
    }

    public static JSONObject metals() {
        try {
            String body = httpGet("https://hq.sinajs.cn/list=hf_XAU,hf_XAG,hf_XPT,gds_AUTD,gds_AGTD,fx_susdcny",
                    "https://finance.sina.com.cn", 15000);
            JSONObject iGold = quoteObj(sinaFields(body, "hf_XAU"), 1);
            JSONObject iSilver = quoteObj(sinaFields(body, "hf_XAG"), 1);
            JSONObject iPlatinum = quoteObj(sinaFields(body, "hf_XPT"), 1);
            JSONObject cGold = quoteObj(sinaFields(body, "gds_AUTD"), 8);
            JSONObject cSilver = quoteObj(sinaFields(body, "gds_AGTD"), 8);

            JSONArray items = new JSONArray();
            items.put(metalItem("gold", "黄金", "伦敦金（现货）", "美元/盎司", iGold,
                    cGold == null ? null : "黄金 T+D", "元/克", cGold));
            items.put(metalItem("silver", "白银", "伦敦银（现货）", "美元/盎司", iSilver,
                    cSilver == null ? null : "白银 T+D", "元/千克", cSilver));
            items.put(metalItem("platinum", "铂金", "纽约铂金", "美元/盎司", iPlatinum, null, null, null));

            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("at", System.currentTimeMillis());
            out.put("source", "新浪财经");
            String[] fx = sinaFields(body, "fx_susdcny");
            double usdCny = numAt(fx, 1);
            if (usdCny > 0) out.put("usdCny", usdCny);
            out.put("items", items);
            return out;
        } catch (Exception e) {
            return error("贵金属行情获取失败：" + msg(e));
        }
    }

    private static final String[][] FUTURES = {
            {"AU", "沪金主连", "nf_AU0", "元/克", "1000"},
            {"AG", "沪银主连", "nf_AG0", "元/千克", "15"},
            {"RB", "螺纹钢主连", "nf_RB0", "元/吨", "10"},
            {"SC", "原油主连", "nf_SC0", "元/桶", "1000"},
            {"CU", "沪铜主连", "nf_CU0", "元/吨", "5"},
            {"M", "豆粕主连", "nf_M0", "元/吨", "10"},
            {"IF", "沪深300主连", "nf_IF0", "点", "300"}
    };

    public static JSONObject futures() {
        try {
            StringBuilder codes = new StringBuilder();
            for (String[] f : FUTURES) {
                if (codes.length() > 0) codes.append(',');
                codes.append(f[2]);
            }
            String body = httpGet("https://hq.sinajs.cn/list=" + codes,
                    "https://finance.sina.com.cn", 15000);
            JSONArray items = new JSONArray();
            for (String[] f : FUTURES) {
                String[] a = sinaFields(body, f[2]);
                double price = numAt(a, 8);
                if (price <= 0) continue;
                double prev = numAt(a, 10);
                JSONObject o = new JSONObject();
                o.put("key", f[0]);
                o.put("name", f[1]);
                o.put("unit", f[3]);
                o.put("mult", Integer.parseInt(f[4]));
                o.put("price", Math.round(price * 100) / 100.0);
                if (prev > 0) {
                    o.put("prev", Math.round(prev * 100) / 100.0);
                    o.put("changePct", Math.round((price - prev) / prev * 10000) / 100.0);
                }
                items.put(o);
            }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("at", System.currentTimeMillis());
            out.put("source", "新浪财经");
            out.put("items", items);
            return out;
        } catch (Exception e) {
            return error("期货行情获取失败：" + msg(e));
        }
    }

    private static JSONObject metalItem(String key, String name, String intlName, String intlUnit,
                                        JSONObject intl, String cnyName, String cnyUnit, JSONObject cny) {
        JSONObject o = new JSONObject();
        try {
            o.put("key", key);
            o.put("name", name);
            if (intl != null) {
                JSONObject x = new JSONObject(intl.toString());
                x.put("name", intlName);
                x.put("unit", intlUnit);
                o.put("intl", x);
            }
            if (cny != null) {
                JSONObject y = new JSONObject(cny.toString());
                y.put("name", cnyName);
                y.put("unit", cnyUnit);
                o.put("cny", y);
            }
        } catch (Exception ignored) {
        }
        return o;
    }

    // ===== 基金净值 =====
    public static JSONObject fundNav(String code) {
        String c = code == null ? "" : code.trim();
        if (!c.matches("\\d{6}")) return error("基金代码无效");
        try {
            String body = httpGet("https://fund.eastmoney.com/pingzhongdata/" + c + ".js",
                    "https://fund.eastmoney.com/", 18000);
            int at = body.indexOf("Data_netWorthTrend");
            if (at < 0) return error("未获取到净值数据");
            int start = body.indexOf('[', at);
            if (start < 0) return error("未获取到净值数据");
            int depth = 0;
            int end = -1;
            for (int i = start; i < body.length(); i++) {
                char ch = body.charAt(i);
                if (ch == '[') depth++;
                else if (ch == ']') {
                    depth--;
                    if (depth == 0) { end = i + 1; break; }
                }
            }
            if (end < 0) return error("净值数据解析失败");
            JSONArray arr = new JSONArray(body.substring(start, end));
            JSONArray points = new JSONArray();
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                double nav = o.optDouble("y", Double.NaN);
                if (Double.isNaN(nav)) continue;
                JSONObject p = new JSONObject();
                p.put("date", f.format(new Date((long) o.optDouble("x", 0))));
                p.put("nav", nav);
                points.put(p);
            }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("code", c);
            out.put("points", points);
            return out;
        } catch (Exception e) {
            return error("基金净值获取失败：" + msg(e));
        }
    }

    // ===== 局域网同步 =====
    private static String baseOf(String host) {
        String h = host == null ? "" : host.trim();
        if (h.isEmpty()) return "";
        if (!h.startsWith("http://") && !h.startsWith("https://")) h = "http://" + h;
        try {
            URL u = new URL(h);
            String port = u.getPort() > 0 ? ":" + u.getPort() : "";
            return u.getProtocol() + "://" + u.getHost() + port;
        } catch (Exception e) {
            return "";
        }
    }

    private static String tokenOf(String hostOrUrl) {
        if (hostOrUrl == null) return "";
        int q = hostOrUrl.indexOf("t=");
        if (q < 0) return "";
        String t = hostOrUrl.substring(q + 2);
        int amp = t.indexOf('&');
        if (amp >= 0) t = t.substring(0, amp);
        return t;
    }

    private static String api(String host, String token, String path) {
        return baseOf(host) + path + "?t=" + URLEncoder.encode(token == null ? "" : token);
    }

    public static JSONObject lanTest(String host, String token) {
        String base = baseOf(host);
        if (base.isEmpty()) return error("请填写电脑地址，例如 192.168.1.10:8899");
        String tk = token == null || token.isEmpty() ? tokenOf(host) : token;
        if (tk.isEmpty()) return error("请填写同步码（电脑上显示的数字）");
        try {
            String body = httpGet(api(host, tk, "/api/state"), null, 12000);
            JSONObject j = new JSONObject(body);
            if (!j.optBoolean("ok")) return error(j.optString("error", "同步码无效"));
            int tx = 0;
            try {
                JSONObject data = new JSONObject(j.optString("data", "{}"));
                JSONArray arr = data.optJSONArray("transactions");
                tx = arr == null ? 0 : arr.length();
            } catch (Exception ignored) { }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("base", base);
            out.put("token", tk);
            out.put("updatedAt", j.optLong("updatedAt", 0));
            out.put("transactions", tx);
            out.put("pendingCount", j.optInt("pendingCount", 0));
            return out;
        } catch (Exception e) {
            return error("连接失败：" + msg(e) + "（确认手机和电脑在同一 WiFi、电脑软件已打开）");
        }
    }

    public static JSONObject lanPull(String host, String token) {
        try {
            String body = httpGet(api(host, token, "/api/state"), null, 20000);
            JSONObject j = new JSONObject(body);
            if (!j.optBoolean("ok")) return error(j.optString("error", "同步码无效"));
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("data", j.optString("data", "{}"));
            out.put("updatedAt", j.optLong("updatedAt", 0));
            return out;
        } catch (Exception e) {
            return error("拉取失败：" + msg(e));
        }
    }

    public static JSONObject lanPush(String host, String token, String recordsJson) {
        try {
            JSONObject body = new JSONObject();
            body.put("records", new JSONArray(recordsJson));
            String resp = httpPostJson(api(host, token, "/api/records"), body.toString(), 20000);
            JSONObject j = new JSONObject(resp);
            if (!j.optBoolean("ok")) return error(j.optString("error", "上传失败"));
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("added", j.optInt("added", 0));
            out.put("pendingCount", j.optInt("pendingCount", 0));
            return out;
        } catch (Exception e) {
            return error("上传失败：" + msg(e));
        }
    }

    // 把手机整本账本传给电脑，电脑误删时可以「以手机为准」整本恢复
    public static JSONObject lanUpload(String host, String token, String dataJson) {
        try {
            if (dataJson == null || dataJson.length() < 2) return error("账本为空，无法上传");
            JSONObject body = new JSONObject();
            body.put("data", dataJson);
            String resp = httpPostJson(api(host, token, "/api/phone-data"), body.toString(), 30000);
            JSONObject j = new JSONObject(resp);
            if (!j.optBoolean("ok")) return error(j.optString("error", "上传失败"));
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("at", j.optLong("at", 0));
            return out;
        } catch (Exception e) {
            return error("上传整本失败：" + msg(e));
        }
    }

    // ===== 通用 HTTP（坚果云 WebDAV 备份）=====
    // 只放行 GET / PUT / DELETE，够备份与恢复用；返回状态码与响应文本，便于前端区分
    // 401（账号或应用密码不对）、404（还没有备份）、409（目录不存在）等情况。
    public static JSONObject httpRequest(String method, String url, String headersJson, String bodyText) {
        String m = method == null || method.isEmpty() ? "GET" : method.toUpperCase();
        if (!m.equals("GET") && !m.equals("PUT") && !m.equals("DELETE")) {
            return error("不支持的方法：" + m);
        }
        if (url == null || !url.startsWith("http")) return error("地址格式不正确");
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(30000);
            c.setRequestMethod(m);
            c.setRequestProperty("User-Agent", "SmartLedger/WebDAV");
            if (headersJson != null && !headersJson.isEmpty()) {
                JSONObject hs = new JSONObject(headersJson);
                java.util.Iterator<String> it = hs.keys();
                while (it.hasNext()) {
                    String k = it.next();
                    c.setRequestProperty(k, hs.optString(k, ""));
                }
            }
            if (bodyText != null && (m.equals("PUT") || m.equals("POST"))) {
                byte[] data = bodyText.getBytes(StandardCharsets.UTF_8);
                c.setDoOutput(true);
                c.setFixedLengthStreamingMode(data.length);
                try (OutputStream os = c.getOutputStream()) {
                    os.write(data);
                }
            }
            int code = c.getResponseCode();
            InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
            StringBuilder sb = new StringBuilder();
            if (is != null) {
                try (BufferedReader r = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = r.readLine()) != null) sb.append(line).append('\n');
                }
            }
            JSONObject out = new JSONObject();
            out.put("ok", true);
            out.put("status", code);
            out.put("body", sb.toString());
            return out;
        } catch (Exception e) {
            return error("网络请求失败：" + msg(e));
        } finally {
            if (c != null) c.disconnect();
        }
    }

    // ===== 个股 / 期货 / 贵金属 历史日线（投资页多标的收益曲线）=====
    public static JSONObject assetHistory(String kind, String symbol) {
        String k = kind == null ? "stock" : kind;
        try {
            JSONArray points = new JSONArray();
            String used;
            if ("stock".equals(k)) {
                String sym = symbol == null ? "" : symbol.trim().toLowerCase(Locale.US);
                if (!sym.matches("^(sh|sz|bj)\\d{6}$")) return error("股票代码无效");
                used = sym;
                String url = "https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol="
                        + sym + "&scale=240&ma=no&datalen=300";
                String body = httpGet(url, "https://finance.sina.com.cn", 15000);
                JSONArray arr = new JSONArray(body);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject x = arr.optJSONObject(i);
                    if (x == null) continue;
                    String day = x.optString("day", "");
                    double close;
                    try { close = Double.parseDouble(x.optString("close", "0")); } catch (Exception e) { continue; }
                    if (day.isEmpty() || close <= 0) continue;
                    JSONObject p = new JSONObject();
                    p.put("date", day);
                    p.put("close", close);
                    points.put(p);
                }
            } else if ("index".equals(k)) {
                String sym = symbol == null ? "sse" : symbol.trim().toLowerCase(Locale.US);
                used = sym;
                if ("spx".equals(sym)) {
                    String body = httpGet("https://stock.finance.sina.com.cn/usstock/api/jsonp_v2.php/var%20_SPX=/US_MinKService.getDailyK?symbol=.INX", "https://finance.sina.com.cn", 15000);
                    int s = body.indexOf('['), e = body.lastIndexOf(']');
                    if (s >= 0 && e > s) {
                        JSONArray arr = new JSONArray(body.substring(s, e + 1));
                        for (int i = 0; i < arr.length(); i++) {
                            JSONObject x = arr.optJSONObject(i);
                            if (x == null) continue;
                            String day = x.optString("d", "");
                            double close;
                            try { close = Double.parseDouble(x.optString("c", x.optString("close", "0"))); } catch (Exception ex) { continue; }
                            if (day.isEmpty() || close <= 0) continue;
                            JSONObject p = new JSONObject();
                            p.put("date", day);
                            p.put("close", close);
                            points.put(p);
                        }
                    }
                } else {
                    String body = httpGet("https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=sh000001&scale=240&ma=no&datalen=500", "https://finance.sina.com.cn", 15000);
                    JSONArray arr = new JSONArray(body);
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject x = arr.optJSONObject(i);
                        if (x == null) continue;
                        String day = x.optString("day", "");
                        double close;
                        try { close = Double.parseDouble(x.optString("close", "0")); } catch (Exception ex) { continue; }
                        if (day.isEmpty() || close <= 0) continue;
                        JSONObject p = new JSONObject();
                        p.put("date", day);
                        p.put("close", close);
                        points.put(p);
                    }
                }
            } else if ("futures".equals(k) || "metal".equals(k)) {
                String sym = symbol == null ? "" : symbol.trim().toUpperCase(Locale.US);
                if (!sym.matches("^[A-Z]{1,3}\\d{0,4}$")) return error("合约代码无效");
                used = sym;
                boolean global = "metal".equals(k);
                String url = "https://stock.finance.sina.com.cn/futures/api/jsonp.php/var%20_" + sym + "=/"
                        + (global ? "GlobalFuturesService.getGlobalFuturesDailyKLine" : "InnerFuturesNewService.getDailyKLine")
                        + "?symbol=" + sym;
                String body = httpGet(url, "https://finance.sina.com.cn", 15000);
                int s = body.indexOf('['), e = body.lastIndexOf(']');
                if (s >= 0 && e > s) {
                    JSONArray arr = new JSONArray(body.substring(s, e + 1));
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject x = arr.optJSONObject(i);
                        if (x == null) continue;
                        String day = x.optString("d", x.optString("date", ""));
                        double close;
                        try { close = Double.parseDouble(x.optString("c", x.optString("close", "0"))); } catch (Exception ex) { continue; }
                        if (day.isEmpty() || close <= 0) continue;
                        JSONObject p = new JSONObject();
                        p.put("date", day);
                        p.put("close", close);
                        points.put(p);
                    }
                }
            } else {
                return error("不支持的行情类型");
            }
            JSONObject out = new JSONObject();
            out.put("ok", points.length() > 0);
            out.put("kind", k);
            out.put("symbol", used);
            out.put("points", points);
            if (points.length() == 0) out.put("error", "未获取到日线数据");
            return out;
        } catch (Exception e) {
            return error("历史行情获取失败：" + msg(e));
        }
    }

    private static JSONObject error(String message) {
        JSONObject o = new JSONObject();
        try {
            o.put("ok", false);
            o.put("error", message);
        } catch (Exception ignored) { }
        return o;
    }

    private static String msg(Exception e) {
        return e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
    }
}

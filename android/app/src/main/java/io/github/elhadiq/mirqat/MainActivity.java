package io.github.elhadiq.mirqat;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** شاشة واحدة: صفحة اللعبة المرفقة (assets/www/index.html) في WebView، دون أنترنيت. */
public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/www/";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(0x0f, 0x1a, 0x2b));
        getWindow().setNavigationBarColor(Color.rgb(0x0f, 0x1a, 0x2b));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x0f, 0x1a, 0x2b));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // حفظ أفضل رصيد والإعدادات
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setGeolocationEnabled(false);
        s.setSupportMultipleWindows(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return url == null || !url.startsWith(HOME);   // لا خروج من صفحة اللعبة
            }
            // أندرويد 7+ (لا نضع @Override لأن الترجمة تتم على API 23)
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return shouldOverrideUrlLoading(v, r.getUrl().toString());
            }
        });
        setContentView(web);
        if (state != null) web.restoreState(state);
        else web.loadUrl(HOME + "index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        // الصفحة تغلق نوافذها أولا؛ إن لم يبق شيء نخرج
        web.evaluateJavascript("window.Mirqat ? window.Mirqat.back() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) finish();
            }
        });
    }

    @Override
    protected void onPause() { super.onPause(); if (web != null) web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
}

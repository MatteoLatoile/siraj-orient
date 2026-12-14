package com.sirajorient.admin;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import com.google.zxing.integration.android.IntentIntegrator;
import com.google.zxing.integration.android.IntentResult;
import org.json.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.*;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://www.siraj-orient.com";
    private static final String API = ORIGIN + "/api/admin/mobile-summary";
    private static final String HOME = "/dashboard";
    private static final String LOGIN = "/admin-app";
    private static final int NAVY = Color.rgb(15,35,66), BLUE = Color.rgb(25,72,198),
            INK = Color.rgb(16,36,62), MUTED = Color.rgb(100,116,139), BG = Color.rgb(243,246,252),
            WHITE = Color.WHITE, PALE = Color.rgb(232,239,255), BORDER = Color.rgb(225,231,239);
    private static final String[] ROUTES = { HOME, HOME+"/vols", HOME+"/commandes", HOME+"/retrait",
            HOME+"/planning", HOME+"/suivi", HOME+"/finances", HOME+"/clients", HOME+"/propositions",
            HOME+"/supervision", HOME+"/parametres" };
    private static final String[] TITLES = { "Vue dâ€™ensemble", "Vols", "Commandes", "Remise des colis",
            "Planning", "Suivi des envois", "Finances", "Clients", "Propositions", "Supervision", "ParamÃ¨tres" };
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private LinearLayout root, header, nav, homeContent;
    private FrameLayout content, splash;
    private ScrollView home;
    private WebView web;
    private TextView title, subtitle;
    private LinearLayout action;
    private final LinearLayout[] tabs = new LinearLayout[5];
    private final NavIcon[] icons = new NavIcon[5];
    private final TextView[] labels = new TextView[5];
    private String currentRoute = HOME, currentUrl = ORIGIN+HOME;
    private int generation = 0;
    private boolean webMode = false, authorized = false, navigatingLogin = false, destroyed = false;
    private boolean resumeStarted = false, loadingHome = false, loggingOut = false;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(NAVY);
        getWindow().setNavigationBarColor(NAVY);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(NAVY);
        if (Build.VERSION.SDK_INT >= 30) {
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
                nav.setVisibility(authorized && keyboard.bottom == 0 ? View.VISIBLE : View.GONE);
                return insets;
            });
        }
        root = vertical(WHITE);
        frame.addView(root, new FrameLayout.LayoutParams(-1,-1));
        header = horizontal(NAVY);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(17),dp(10),dp(13),dp(10));
        ImageView mark = logo(42);
        header.addView(mark, new LinearLayout.LayoutParams(dp(42),dp(42)));
        LinearLayout brand = vertical(Color.TRANSPARENT);
        brand.setPadding(dp(11),0,0,0);
        title = text("SIRAJ ORIENT",17,WHITE,true);
        subtitle = text("Administration",12,0xffbfcff1,false);
        brand.addView(title); brand.addView(subtitle);
        header.addView(brand,new LinearLayout.LayoutParams(0,-2,1));
        action = horizontal(0xff244776);
        action.setGravity(Gravity.CENTER);
        action.setBackground(shape(0xff244776,12,0));
        header.addView(action,new LinearLayout.LayoutParams(dp(46),dp(46)));
        action.setOnClickListener(v -> { if (currentRoute.equals(HOME+"/retrait")) scan(); else if (currentRoute.equals(HOME)) showHome(); else web.reload(); });
        root.addView(header,new LinearLayout.LayoutParams(-1,dp(70)));

        content = new FrameLayout(this);
        content.setBackgroundColor(BG);
        root.addView(content,new LinearLayout.LayoutParams(-1,0,1));
        home = new ScrollView(this); home.setFillViewport(true); home.setClipToPadding(false);
        homeContent = vertical(BG); homeContent.setPadding(dp(17),dp(19),dp(17),dp(24));
        home.addView(homeContent,new ScrollView.LayoutParams(-1,-2));
        content.addView(home,new FrameLayout.LayoutParams(-1,-1));

        web = new WebView(this);
        web.setBackgroundColor(BG);
        configureWeb();
        content.addView(web,new FrameLayout.LayoutParams(-1,-1));
        web.setVisibility(View.GONE);

        nav = horizontal(WHITE); nav.setElevation(dp(8)); nav.setPadding(dp(5),dp(6),dp(5),dp(6));
        String[] names = {"Accueil","Vols","Commandes","Retrait","Plus"};
        String[] glyphs = {"home","plane","box","scan","menu"};
        for (int i=0; i<names.length; i++) {
            final int index=i;
            LinearLayout tab = vertical(Color.TRANSPARENT); tab.setGravity(Gravity.CENTER); tab.setPadding(dp(1),dp(3),dp(1),dp(3));
            NavIcon icon = new NavIcon(glyphs[i],MUTED);
            tab.addView(icon,new LinearLayout.LayoutParams(dp(24),dp(24)));
            TextView label=text(names[i],11,MUTED,true); label.setGravity(Gravity.CENTER); label.setSingleLine(true);
            LinearLayout.LayoutParams l=new LinearLayout.LayoutParams(-1,-2); l.topMargin=dp(4);tab.addView(label,l);
            tab.setContentDescription(names[i]); tab.setOnClickListener(v -> { if(index==4) more(); else go(ROUTES[index]); });
            tabs[i]=tab;icons[i]=icon;labels[i]=label;
            nav.addView(tab,new LinearLayout.LayoutParams(0,dp(58),1));
        }
        root.addView(nav,new LinearLayout.LayoutParams(-1,dp(70)));
        chrome(false);
        splash = new FrameLayout(this);
        splash.setBackgroundColor(NAVY);
        LinearLayout intro=vertical(Color.TRANSPARENT);intro.setGravity(Gravity.CENTER);intro.setPadding(dp(32),dp(26),dp(32),dp(26));
        ImageView icon=logo(94);intro.addView(icon,new LinearLayout.LayoutParams(dp(94),dp(94)));
        TextView introTitle=text("SIRAJ ORIENT",26,WHITE,true);introTitle.setLetterSpacing(.08f);introTitle.setGravity(Gravity.CENTER);
        add(intro,introTitle,24);
        TextView introText=text("Espace administration",15,0xffbfcff1,false);introText.setGravity(Gravity.CENTER);add(intro,introText,7);
        ProgressBar introProgress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        introProgress.setIndeterminate(true);introProgress.setIndeterminateTintList(ColorStateList.valueOf(0xff71b7ff));
        LinearLayout.LayoutParams progressParams=new LinearLayout.LayoutParams(dp(110),dp(4));progressParams.topMargin=dp(28);intro.addView(introProgress,progressParams);
        splash.addView(intro,new FrameLayout.LayoutParams(-1,-1,Gravity.CENTER));
        frame.addView(splash,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        handler.postDelayed(() -> { if (!destroyed) { splash.animate().alpha(0f).setDuration(220).withEndAction(() -> splash.setVisibility(View.GONE)).start(); showHome(); } }, 900);
    }

    private void configureWeb() {
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE); s.setSaveFormData(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false); s.setSupportMultipleWindows(false);
        s.setUserAgentString(s.getUserAgentString()+" SirajOrientAdmin/1.0");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebChromeClient(new WebChromeClient());
        web.setDownloadListener((url,userAgent,disposition,mime,length) ->
            new AlertDialog.Builder(this).setTitle("Export de document")
                .setMessage("Pour tÃ©lÃ©charger ou imprimer ce document, ouvre la gestion sur le site sÃ©curisÃ©.")
                .setPositiveButton("Ouvrir", (d,w) -> external(ORIGIN+currentRoute))
                .setNegativeButton("Annuler",null).show());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                return handleNavigation(request.getUrl());
            }
            @Override public void doUpdateVisitedHistory(WebView view,String url,boolean reload) {
                super.doUpdateVisitedHistory(view,url,reload);
                if (!webMode || destroyed || url==null) return;
                Uri uri=Uri.parse(url);
                if (!trusted(uri)) { view.stopLoading(); showLogin(); return; }
                String path=path(uri);
                if (path.equals(HOME)) { view.stopLoading(); showHome(); }
                else if (isDashboard(path)) { currentRoute=path;currentUrl=url;updateChrome(); }
                else if (path.equals("/connexion") || path.equals("/mon-compte")) { view.stopLoading();showLogin(); }
                else if (!path.equals(LOGIN)) { view.stopLoading(); showHome(); }
            }
            @Override public void onPageFinished(WebView view,String url) {
                super.onPageFinished(view,url);
                CookieManager.getInstance().flush();
                if (webMode && url!=null && trusted(Uri.parse(url)) && path(Uri.parse(url)).equals(LOGIN)) {
                    navigatingLogin=false; chrome(false);
                }
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error) {
                if (request.isForMainFrame() && webMode) {
                    String retry=currentUrl;
                    view.stopLoading();
                    showWebError("Impossible de charger cet Ã©cran.",retry);
                }
            }
            @Override public void onReceivedSslError(WebView view,SslErrorHandler handler,SslError error) {
                handler.cancel();
                if(webMode) showWebError("La connexion sÃ©curisÃ©e nâ€™a pas pu Ãªtre Ã©tablie.",currentUrl);
            }
        });
    }
    private boolean trusted(Uri u) {
        return "https".equalsIgnoreCase(u.getScheme()) && u.getUserInfo()==null &&
            (u.getPort()==-1 || u.getPort()==443) && "www.siraj-orient.com".equalsIgnoreCase(u.getHost());
    }
    private String path(Uri u){String p=u.getPath();return p==null?"/":p;}
    private boolean isDashboard(String p){for(String route:ROUTES) if(route.equals(p)) return true;return false;}
    private boolean handleNavigation(Uri uri) {
        if(!trusted(uri)) { Toast.makeText(this,"Lien externe bloquÃ©",Toast.LENGTH_SHORT).show();return true; }
        String p=path(uri);
        if(p.equals(HOME)){showHome();return true;}
        if(p.equals(LOGIN)||isDashboard(p)) return false;
        if(p.equals("/connexion")||p.equals("/mon-compte")){showLogin();return true;}
        if(p.equals("/mot-de-passe-oublie")){external(ORIGIN+p);return true;}
        Toast.makeText(this,"Lien hors de lâ€™administration",Toast.LENGTH_SHORT).show();return true;
    }
    private void external(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url))); }
        catch(Exception e){Toast.makeText(this,"Navigateur indisponible",Toast.LENGTH_SHORT).show();}
    }
    private void chrome(boolean visible) {
        authorized=visible;
        header.setVisibility(visible?View.VISIBLE:View.GONE);
        nav.setVisibility(visible?View.VISIBLE:View.GONE);
    }
    private void updateChrome() {
        int index=0;for(int i=0;i<ROUTES.length;i++)if(ROUTES[i].equals(currentRoute))index=i;
        title.setText(currentRoute.equals(HOME)?"SIRAJ ORIENT":TITLES[index]);
        subtitle.setText(currentRoute.equals(HOME)?"Administration":"Siraj Orient Â· Administration");
        action.removeAllViews();action.addView(new NavIcon(currentRoute.equals(HOME+"/retrait")?"scan":"refresh",WHITE),new LinearLayout.LayoutParams(dp(23),dp(23)));
        action.setContentDescription(currentRoute.equals(HOME+"/retrait")?"Scanner un QR code":"Actualiser");
        int tabIndex=index<4?index:4;
        for(int i=0;i<5;i++){
            boolean active=i==tabIndex;
            tabs[i].setBackground(shape(active?PALE:WHITE,13,0));
            tabs[i].setSelected(active);
            icons[i].color=active?BLUE:MUTED;icons[i].invalidate();labels[i].setTextColor(active?BLUE:MUTED);
        }
    }
    private void go(String route) {
        if(loggingOut)return;
        if(route.equals(HOME)){showHome();return;}
        if(!authorized){showLogin();return;}
        loadWeb(ORIGIN+route,route);
    }
    private void loadWeb(String url,String route) {
        generation++; loadingHome=false;webMode=true;currentRoute=route;currentUrl=url;
        home.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);
        updateChrome();web.loadUrl(url);
    }
    private void showLogin() {
        if(destroyed || navigatingLogin)return;
        generation++;loadingHome=false;navigatingLogin=true;webMode=true;currentRoute=LOGIN;currentUrl=ORIGIN+LOGIN;
        chrome(false);home.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.stopLoading();web.loadUrl(currentUrl);web.clearHistory();
    }
    private void showWebError(String message,String retry) {
        if(destroyed)return;
        generation++; webMode=false; navigatingLogin=false; loadingHome=false;
        web.setVisibility(View.GONE);home.setVisibility(View.VISIBLE);
        homeContent.removeAllViews();add(homeContent,text(message,18,INK,true),10);
        add(homeContent,button("RÃ©essayer",() -> { if(retry.equals(ORIGIN+LOGIN))showLogin();else loadWeb(retry,currentRoute); }),15);
        add(homeContent,button("Accueil",this::showHome),10);
    }
    private void showHome() {
        if(destroyed || loggingOut)return;
        final int run=++generation;
        webMode=false;navigatingLogin=false;loadingHome=true;currentRoute=HOME;currentUrl=ORIGIN+HOME;
        web.stopLoading();web.setVisibility(View.GONE);home.setVisibility(View.VISIBLE);
        if(authorized)updateChrome();
        homeContent.removeAllViews();home.scrollTo(0,0);
        ProgressBar p=new ProgressBar(this);p.setIndeterminateTintList(ColorStateList.valueOf(BLUE));
        LinearLayout.LayoutParams progress=new LinearLayout.LayoutParams(dp(32),dp(32));progress.gravity=Gravity.CENTER_HORIZONTAL;progress.topMargin=dp(84);
        homeContent.addView(p,progress);
        TextView loading=text("Connexion Ã  Siraj Orientâ€¦",14,MUTED,false);loading.setGravity(Gravity.CENTER);add(homeContent,loading,15);
        String cookie=CookieManager.getInstance().getCookie(ORIGIN);
        executor.execute(() -> {
            try {
                Response response=request("GET",cookie);
                handler.post(() -> {
                    if(destroyed||run!=generation)return;
                    loadingHome=false;applyCookies(response);
                    if(response.code==401||response.code==403){showLogin();return;}
                    if(response.code!=200){homeError("Impossible de charger vos donnÃ©es.");return;}
                    try{renderHome(new JSONObject(response.body));}
                    catch(Exception e){homeError("DonnÃ©es indisponibles. Actualisez la page.");}
                });
            }catch(Exception ex){handler.post(() -> {if(!destroyed&&run==generation){loadingHome=false;homeError("Connexion indisponible. VÃ©rifiez votre accÃ¨s Internet.");}});}
        });
    }
    private void homeError(String message) {
        homeContent.removeAllViews();add(homeContent,text(message,18,INK,true),25);
        add(homeContent,button("RÃ©essayer",this::showHome),15);
        add(homeContent,button("Se connecter",this::showLogin),10);
    }
    private static class Response {
        int code;String body;List<String> cookies=new ArrayList<>();
    }
    private Response request(String method,String cookie) throws Exception {
        HttpURLConnection conn=(HttpURLConnection)new URL(API).openConnection();
        try {
            conn.setInstanceFollowRedirects(false);conn.setUseCaches(false);
            conn.setConnectTimeout(12000);conn.setReadTimeout(12000);
            conn.setRequestMethod(method);conn.setRequestProperty("Accept","application/json");
            if(cookie!=null&&!cookie.isEmpty())conn.setRequestProperty("Cookie",cookie);
            if(method.equals("POST"))conn.setRequestProperty("Origin",ORIGIN);
            Response r=new Response();r.code=conn.getResponseCode();
            for(Map.Entry<String,List<String>> h:conn.getHeaderFields().entrySet())
                if("Set-Cookie".equalsIgnoreCase(h.getKey()))r.cookies.addAll(h.getValue());
            if(r.code==200&&method.equals("GET")){
                try(InputStream in=conn.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
                    byte[] buf=new byte[4096];int n,total=0;
                    while((n=in.read(buf))!=-1){total+=n;if(total>512*1024)throw new IOException("Response too large");out.write(buf,0,n);}
                    r.body=out.toString(StandardCharsets.UTF_8.name());
                }
            }
            return r;
        }finally{conn.disconnect();}
    }
    private void applyCookies(Response response) {
        for(String c:response.cookies)CookieManager.getInstance().setCookie(ORIGIN,c);
        CookieManager.getInstance().flush();
    }
    private void renderHome(JSONObject data) throws JSONException {
        chrome(true);updateChrome();homeContent.removeAllViews();
        String name=data.optString("name","Administrateur");
        add(homeContent,text("Bonjour, "+name,24,INK,true),0);
        SimpleDateFormat dateFormat=new SimpleDateFormat("EEEE d MMMM",Locale.FRANCE);dateFormat.setTimeZone(TimeZone.getTimeZone("Asia/Riyadh"));
        add(homeContent,text(dateFormat.format(new Date()),13,MUTED,false),5);

        LinearLayout hero=vertical(NAVY);hero.setBackground(shape(NAVY,20,0));hero.setPadding(dp(19),dp(18),dp(19),dp(18));
        add(hero,text("CapacitÃ© disponible",14,0xffc1d1f0,false),0);
        TextView available=text(data.getInt("available_kg")+" kg",34,WHITE,true);add(hero,available,7);
        int percent=data.getInt("fill_percent");
        LinearLayout capacity=horizontal(Color.TRANSPARENT);capacity.setGravity(Gravity.CENTER_VERTICAL);
        capacity.addView(text("Remplissage global",12,0xffc1d1f0,false),new LinearLayout.LayoutParams(0,-2,1));
        capacity.addView(text(percent+" %",13,WHITE,true));add(hero,capacity,16);
        ProgressBar bar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);bar.setProgress(percent);bar.setMax(100);
        bar.setProgressTintList(ColorStateList.valueOf(0xff75b5ff));bar.setProgressBackgroundTintList(ColorStateList.valueOf(0xff385578));
        LinearLayout.LayoutParams barParams=new LinearLayout.LayoutParams(-1,dp(7));barParams.topMargin=dp(10);hero.addView(bar,barParams);
        add(hero,text("CapacitÃ© des prochains dÃ©parts : "+data.getInt("capacity_kg")+" kg",12,0xffc1d1f0,false),12);
        hero.setOnClickListener(v -> go(HOME+"/vols"));
        add(homeContent,hero,18);

        LinearLayout row1=horizontal(Color.TRANSPARENT);
        tile(row1,"Commandes",String.valueOf(data.getInt("orders_count")),"box",HOME+"/commandes");
        tile(row1,"Vols actifs",String.valueOf(data.getInt("active_flights")),"plane",HOME+"/vols");
        add(homeContent,row1,12);
        LinearLayout row2=horizontal(Color.TRANSPARENT);
        tile(row2,"Kilos rÃ©servÃ©s",data.getInt("reserved_kg")+" kg","weight",HOME+"/vols");
        tile(row2,"Clients",String.valueOf(data.getInt("customers_count")),"person",HOME+"/clients");
        add(homeContent,row2,10);

        sectionTitle("Actions rapides",null,null);
        LinearLayout shortcuts=horizontal(Color.TRANSPARENT);
        shortcut(shortcuts,"Scanner","scan",this::scan);
        shortcut(shortcuts,"Suivi","pin",()->go(HOME+"/suivi"));
        shortcut(shortcuts,"Finances","wallet",()->go(HOME+"/finances"));
        add(homeContent,shortcuts,11);
        sectionTitle("Prochains dÃ©parts","Voir tout",()->go(HOME+"/vols"));
        JSONArray flights=data.optJSONArray("upcoming");
        if(flights==null||flights.length()==0) add(homeContent,empty("Aucun dÃ©part programmÃ©"),10);
        else for(int i=0;i<flights.length();i++){
            JSONObject f=flights.optJSONObject(i);if(f==null)continue;
            LinearLayout card=card();
            LinearLayout top=horizontal(Color.TRANSPARENT);top.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout words=vertical(Color.TRANSPARENT);
            words.addView(text(f.optString("departure_airport")+"  â†’  "+f.optString("arrival_airport"),18,INK,true));
            add(words,text(f.optString("airline")+" Â· "+f.optString("flight_number"),12,MUTED,false),5);
            top.addView(words,new LinearLayout.LayoutParams(0,-2,1));
            TextView availableLabel=text(f.optInt("available_kg")+" kg",14,BLUE,true);top.addView(availableLabel);
            card.addView(top);
            add(card,text(formatDate(f.optString("departure_at")),12,MUTED,false),10);
            card.setOnClickListener(v->go(HOME+"/vols"));add(homeContent,card,8);
        }
        sectionTitle("DerniÃ¨res commandes","Voir tout",()->go(HOME+"/commandes"));
        JSONArray orders=data.optJSONArray("recent_orders");
        if(orders==null||orders.length()==0)add(homeContent,empty("Aucune commande enregistrÃ©e"),10);
        else for(int i=0;i<orders.length();i++){
            JSONObject o=orders.optJSONObject(i);if(o==null)continue;
            LinearLayout card=card();LinearLayout top=horizontal(Color.TRANSPARENT);top.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout words=vertical(Color.TRANSPARENT);
            words.addView(text(o.optString("order_number"),15,INK,true));add(words,text(o.optString("sender_name"),13,MUTED,false),5);
            top.addView(words,new LinearLayout.LayoutParams(0,-2,1));top.addView(text(money(o.optLong("total_cents"),o.optString("currency")),16,INK,true));card.addView(top);
            String status=o.optString("status");TextView badge=text(orderStatus(status),12,BLUE,true);badge.setPadding(dp(10),dp(6),dp(10),dp(6));badge.setBackground(shape(PALE,9,0));
            LinearLayout.LayoutParams b=new LinearLayout.LayoutParams(-2,-2);b.topMargin=dp(10);card.addView(badge,b);
            card.setOnClickListener(v->go(HOME+"/commandes"));add(homeContent,card,8);
        }
    }
    private String formatDate(String value){
        try{
            java.time.Instant instant=java.time.Instant.parse(value);
            return instant.atZone(java.time.ZoneId.of("Asia/Riyadh")).format(java.time.format.DateTimeFormatter.ofPattern("d MMM Â· HH:mm 'MÃ©dine'",Locale.FRANCE));
        }catch(Exception ignored){return value;}
    }
    private String money(long cents,String currency){
        try{NumberFormat nf=NumberFormat.getCurrencyInstance(Locale.FRANCE);nf.setCurrency(Currency.getInstance(currency.toUpperCase(Locale.ROOT)));return nf.format(cents/100.0);}
        catch(Exception e){return String.format(Locale.FRANCE,"%.2f",cents/100.0);}
    }
    private String orderStatus(String status){
        switch(status){case "paid":return "PayÃ©e";case "confirmed":return "RÃ©ceptionnÃ©e";case "in_transit":return "En transport";case "completed":return "TerminÃ©e";case "pending":return "En attente";case "cancelled":return "AnnulÃ©e";case "refunded":return "RemboursÃ©e";case "expired":return "ExpirÃ©e";case "failed":return "Ã‰chouÃ©e";default:return status;}
    }
    private void sectionTitle(String label,String link,Runnable run) {
        LinearLayout row=horizontal(Color.TRANSPARENT);row.setGravity(Gravity.CENTER_VERTICAL);
        row.addView(text(label,18,INK,true),new LinearLayout.LayoutParams(0,-2,1));
        if(link!=null){TextView more=text(link+"  â€º",13,BLUE,true);more.setPadding(dp(8),dp(8),0,dp(8));more.setOnClickListener(v->run.run());row.addView(more);}
        add(homeContent,row,23);
    }
    private void tile(LinearLayout row,String label,String value,String kind,String route){
        LinearLayout box=card();NavIcon icon=new NavIcon(kind,BLUE);box.addView(icon,new LinearLayout.LayoutParams(dp(23),dp(23)));
        add(box,text(value,23,INK,true),9);add(box,text(label,12,MUTED,false),5);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-1,1);
        if(row.getChildCount()>0)lp.leftMargin=dp(10);row.addView(box,lp);box.setOnClickListener(v->go(route));
    }
    private void shortcut(LinearLayout row,String label,String kind,Runnable run){
        LinearLayout box=card();box.setGravity(Gravity.CENTER);box.setPadding(dp(7),dp(15),dp(7),dp(15));
        NavIcon icon=new NavIcon(kind,BLUE);box.addView(icon,new LinearLayout.LayoutParams(dp(26),dp(26)));
        TextView txt=text(label,12,INK,true);txt.setGravity(Gravity.CENTER);add(box,txt,8);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-1,1);if(row.getChildCount()>0)lp.leftMargin=dp(9);row.addView(box,lp);box.setOnClickListener(v->run.run());
    }
    private void more(){
        if(!authorized)return;
        final String[] options={"Planning","Suivi des envois","Finances","Clients","Propositions","Supervision","ParamÃ¨tres","DÃ©connexion"};
        new AlertDialog.Builder(this).setTitle("Gestion").setItems(options,(d,i)->{
            if(i==options.length-1)logout();else go(ROUTES[i+4]);
        }).setNegativeButton("Fermer",null).show();
    }
    private void logout() {
        new AlertDialog.Builder(this).setTitle("DÃ©connexion").setMessage("Fermer la session administrateur sur ce tÃ©lÃ©phone ?")
            .setNegativeButton("Annuler",null).setPositiveButton("DÃ©connexion",(d,w)->{
                loggingOut=true;generation++;web.stopLoading();webMode=false;chrome(false);web.setVisibility(View.GONE);home.setVisibility(View.VISIBLE);
                homeContent.removeAllViews();add(homeContent,text("DÃ©connexionâ€¦",17,INK,true),15);
                String cookie=CookieManager.getInstance().getCookie(ORIGIN);
                executor.execute(()->{try{request("POST",cookie);}catch(Exception ignored){}
                    handler.post(()->{
                        if(destroyed)return;
                        CookieManager.getInstance().removeAllCookies(ok->{
                            CookieManager.getInstance().flush();WebStorage.getInstance().deleteAllData();web.clearCache(true);web.clearHistory();
                            loggingOut=false;navigatingLogin=false;showLogin();
                        });
                    });
                });
            }).show();
    }
    private void scan(){
        if(!authorized)return;
        new IntentIntegrator(this).setDesiredBarcodeFormats(Collections.singletonList(IntentIntegrator.QR_CODE))
            .setPrompt("Scannez le bon de retrait Siraj Orient").setBeepEnabled(false).setOrientationLocked(false).initiateScan();
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        IntentResult result=IntentIntegrator.parseActivityResult(requestCode,resultCode,data);
        if(result==null){super.onActivityResult(requestCode,resultCode,data);return;}
        if(result.getContents()==null)return;
        String token=result.getContents().trim();
        if(!validToken(token)){
            Uri u=Uri.parse(token);
            String host=u.getHost();
            if("https".equalsIgnoreCase(u.getScheme())&&(u.getPort()==-1||u.getPort()==443)&&u.getUserInfo()==null
                &&("siraj-orient.com".equalsIgnoreCase(host)||"www.siraj-orient.com".equalsIgnoreCase(host)||"siraj-orient.vercel.app".equalsIgnoreCase(host))
                &&"/retrait".equals(u.getPath())&&u.getFragment()!=null&&u.getFragment().startsWith("token="))
                token=u.getFragment().substring(6);
            else token="";
        }
        if(!validToken(token)||!authorized){Toast.makeText(this,"Bon de retrait non reconnu",Toast.LENGTH_LONG).show();return;}
        // Le scan ouvre uniquement le contrÃ´le administrateur : aucune remise automatique.
        loadWeb(ORIGIN+HOME+"/retrait?scan="+System.currentTimeMillis()+"#token="+token,HOME+"/retrait");
    }
    private boolean validToken(String value){return value.matches("(?i)[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}");}
    @Override public void onBackPressed(){
        if(loggingOut)return;
        if(webMode&&authorized){showHome();return;}
        if(webMode){super.onBackPressed();return;}
        new AlertDialog.Builder(this).setMessage("Fermer Siraj Orient Admin ?").setPositiveButton("Fermer",(d,w)->finish()).setNegativeButton("Annuler",null).show();
    }
    @Override protected void onResume(){super.onResume();if(resumeStarted&&authorized&&!webMode&&!loadingHome&&!loggingOut&&HOME.equals(currentRoute))showHome();resumeStarted=true;}
    @Override protected void onPause(){super.onPause();CookieManager.getInstance().flush();}
    @Override protected void onDestroy(){destroyed=true;generation++;handler.removeCallbacksAndMessages(null);executor.shutdownNow();if(web!=null)web.destroy();super.onDestroy();}
    private int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
    private LinearLayout vertical(int color){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);l.setBackgroundColor(color);return l;}
    private LinearLayout horizontal(int color){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.HORIZONTAL);l.setBackgroundColor(color);return l;}
    private TextView text(String value,float size,int color,boolean bold){TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);t.setTypeface(Typeface.create("sans-serif",bold?Typeface.BOLD:Typeface.NORMAL));t.setIncludeFontPadding(false);return t;}
    private GradientDrawable shape(int color,int radius,int stroke){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));if(stroke!=0)d.setStroke(dp(1),stroke);return d;}
    private LinearLayout card(){LinearLayout c=vertical(WHITE);c.setPadding(dp(14),dp(15),dp(14),dp(15));c.setBackground(shape(WHITE,15,BORDER));return c;}
    private TextView empty(String msg){TextView t=text(msg,13,MUTED,false);t.setPadding(dp(15),dp(20),dp(15),dp(20));t.setGravity(Gravity.CENTER);t.setBackground(shape(WHITE,15,BORDER));return t;}
    private TextView button(String label,Runnable run){TextView t=text(label,15,WHITE,true);t.setBackground(shape(BLUE,12,0));t.setGravity(Gravity.CENTER);t.setPadding(dp(12),dp(15),dp(12),dp(15));t.setOnClickListener(v->run.run());return t;}
    private void add(LinearLayout parent,View v,int top){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=dp(top);parent.addView(v,p);}
    private ImageView logo(int size){ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.brand_logo);icon.setScaleType(ImageView.ScaleType.FIT_CENTER);icon.setBackground(shape(BLUE,Math.max(10,size/4),0));int pad=dp(size/8);icon.setPadding(pad,pad,pad,pad);return icon;}

    private class NavIcon extends View {
        final String kind;int color;final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        NavIcon(String kind,int color){super(MainActivity.this);this.kind=kind;this.color=color;setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);}
        @Override protected void onDraw(Canvas c){
            super.onDraw(c);float scale=Math.min(getWidth(),getHeight())/24f;c.save();c.translate((getWidth()-24*scale)/2,(getHeight()-24*scale)/2);c.scale(scale,scale);
            p.setColor(color);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1.8f);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);
            switch(kind){
                case "home":line(c,3,10,12,3,21,10,21,21,3,21,3,10);line(c,9,21,9,14,15,14,15,21);break;
                case "plane":line(c,3,12,10,12,16,4,19,5,15,12,21,13,21,15,14,15,10,21,8,21,9,15,3,14,3,12);break;
                case "box":line(c,3,7,12,3,21,7,21,17,12,21,3,17,3,7,12,11,21,7);line(c,12,11,12,21);line(c,7,5,16,9);break;
                case "scan":line(c,3,9,3,3,9,3);line(c,15,3,21,3,21,9);line(c,3,15,3,21,9,21);line(c,15,21,21,21,21,15);line(c,6,12,18,12);break;
                case "menu":line(c,4,6,20,6);line(c,4,12,20,12);line(c,4,18,20,18);break;
                case "refresh":c.drawArc(4,4,20,20,40,290,false,p);line(c,20,3,20,9,14,9);break;
                case "person":c.drawCircle(12,7,4,p);c.drawArc(4,13,20,26,180,180,false,p);break;
                case "pin":c.drawCircle(12,9,3,p);c.drawArc(5,2,19,16,180,180,false,p);line(c,5,9,6,14,12,22,18,14,19,9);break;
                case "wallet":c.drawRoundRect(3,5,21,20,3,3,p);line(c,21,10,14,10,14,15,21,15);break;
                case "weight":c.drawCircle(12,5,3,p);line(c,6,9,18,9,21,21,3,21,6,9);break;
            }
            c.restore();
        }
        void line(Canvas c,float... pts){Path path=new Path();path.moveTo(pts[0],pts[1]);for(int i=2;i<pts.length;i+=2)path.lineTo(pts[i],pts[i+1]);c.drawPath(path,p);}
    }
}

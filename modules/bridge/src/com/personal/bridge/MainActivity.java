package com.personal.bridge;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

public final class MainActivity extends Activity {
    private static final int CAMERA=12, GALLERY=13, VOICE=14;
    private static final ExecutorService QUEUE=Executors.newSingleThreadExecutor();
    private WebView browser;
    private boolean ready=false, busy=false, returning=false;
    private String caption="";
    private Intent incoming;
    private HealthCore core;
    private AccessDialog access;

    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(247,247,242));
        getWindow().setNavigationBarColor(Color.rgb(247,247,242));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        core=HealthCore.get(this);
        incoming=getIntent();
        if(saved!=null) caption=saved.getString("caption","");
        browser=new WebView(this);WebSettings settings=browser.getSettings();
        settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(false);settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);settings.setSaveFormData(false);
        browser.addJavascriptInterface(new Commands(),"Health");
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public void onPageFinished(WebView v,String u){ready=true;}
        });
        setContentView(browser);
        browser.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);state.putString("caption",caption);}
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);incoming=i;refresh();}
    @Override protected void onResume(){
        super.onResume();
        if(ready&&returning&&!busy)refresh();
        returning=false;
    }
    @Override protected void onPause(){returning=true;if(access!=null)access.close();super.onPause();}
    @Override protected void onDestroy(){
        if(access!=null)access.close();
        if(browser!=null){browser.removeJavascriptInterface("Health");browser.destroy();}
        super.onDestroy();
    }
    private void js(String s){
        if(!isFinishing()&&!isDestroyed())browser.evaluateJavascript(s,null);
    }
    private void refresh(){if(!busy&&ready)request("today",new JSONObject());}
    private void dispatchIntent(){
        Intent intent=incoming; incoming=null;if(intent==null)return;
        String mode=intent.getStringExtra("mode");
        if("trends".equals(mode))mode="week";
        if("settings".equals(mode)){settings();return;}
        if(Intent.ACTION_SEND.equals(intent.getAction())){
            if("text/plain".equals(intent.getType())){
                String text=intent.getStringExtra(Intent.EXTRA_TEXT);
                if(text!=null)js("window.voiceText("+JSONObject.quote(text)+")");
            } else if(intent.getType()!=null&&intent.getType().startsWith("image/")){
                Uri u=intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if(u!=null&&"content".equals(u.getScheme())&&!"com.personal.bridge.camera".equals(u.getAuthority())){
                    new AlertDialog.Builder(this).setTitle("识别分享的食物照片")
                        .setMessage("图片会缩小并发送至你配置的模型服务，核对后再记账。")
                        .setPositiveButton("识别",(d,b)->analyze(u)).setNegativeButton("取消",null).show();
                }
            }
        } else if("camera".equals(mode)||"gallery".equals(mode)){
            js("document.getElementById('"+mode+"Btn').click()");
        } else if("week".equals(mode)||"today".equals(mode)||"chat".equals(mode)){
            js("window.openView("+JSONObject.quote(mode)+")");
        }
    }
    private void deliver(JSONObject response){
        busy=false;
        js("window.receive("+response.toString()+")");
        if(incoming!=null)dispatchIntent();
    }
    private void cancel(String action,String why){
        deliver(HealthCore.error(action,new IllegalArgumentException(why)));
    }
    private void request(String a,JSONObject p){
        if(busy)return;
        busy=true;QUEUE.submit(()->{
            try{
                JSONObject response=a.equals("chat")?core.chat(p.getString("text")):core.perform(a,p,true);
                runOnUiThread(()->deliver(response));
            }catch(Exception e){JSONObject error=HealthCore.error(a,e);runOnUiThread(()->deliver(error));}
        });
    }
    private void settings(){
        if(access!=null)access.close();
        access=new AccessDialog(this,core.vault,this::refresh);
        access.show();
    }
    private final class Commands {
        @JavascriptInterface public void send(String value){
            try{
                JSONObject req=new JSONObject(value);String a=req.getString("action");JSONObject p=req.getJSONObject("params");
                runOnUiThread(()->{
                    if(busy)return;
                    switch(a){
                        case "settings": settings();break;
                        case "camera":case "gallery":case "voice": launch(a,p.optString("text",""));break;
                        default:request(a,p);
                    }
                });
            }catch(Exception e){runOnUiThread(()->cancel("request","请求格式无效。"));}
        }
    }
    private void launch(String action,String info){
        caption=info;busy=true;
        try{
            if(action.equals("camera")){
                CameraProvider.photo(this).delete();
                Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                i.putExtra(MediaStore.EXTRA_OUTPUT,CameraProvider.CAPTURE);
                i.setClipData(ClipData.newRawUri("meal",CameraProvider.CAPTURE));
                i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(i,CAMERA);
            } else if(action.equals("gallery")){
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                startActivityForResult(i,GALLERY);
            } else {
                Intent voice=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                voice.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                voice.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-CN");
                voice.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,false);
                voice.putExtra(RecognizerIntent.EXTRA_PROMPT,"说出今天吃了什么或身体数据");
                startActivityForResult(voice,VOICE);
            }
        }catch(ActivityNotFoundException e){
            if(action.equals("voice")){
                js("document.getElementById('messageInput').focus()");
                ((android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(browser,0);
            }
            cancel(action,action.equals("voice")?"系统未提供语音识别，请用输入法语音。":"系统未提供相机或图片选择器。");
        }catch(Exception e){cancel(action,"无法调起系统应用，请检查权限。");}
    }
    @Override protected void onActivityResult(int kind,int result,Intent data){
        super.onActivityResult(kind,result,data);
        if(kind==CAMERA)revokeUriPermission(CameraProvider.CAPTURE,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        if(result!=RESULT_OK){cancel("photo","已取消，账本未变。");return;}
        if(kind==VOICE){
            ArrayList<String> words=data==null?null:data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            busy=false;refresh();
            if(words!=null&&!words.isEmpty())js("window.voiceText("+JSONObject.quote(words.get(0))+")");
            return;
        }
        Uri u=kind==CAMERA?CameraProvider.CAPTURE:data==null?null:data.getData();
        if(u==null||!"content".equals(u.getScheme())){cancel("photo","未收到照片。");return;}
        analyze(u);
    }
    private void analyze(Uri u){
        busy=true;final String info=caption;caption="";
        js("document.getElementById('loadingState').hidden=false;document.getElementById('loadingText').textContent='正在识别照片…'");
        QUEUE.submit(()->{
            try{
                JSONObject answer=core.photo(u,info);
                runOnUiThread(()->{js("window.openView('chat')");deliver(answer);});
            }catch(Exception e){JSONObject err=HealthCore.error("photo",e);runOnUiThread(()->deliver(err));}
            finally {if(CameraProvider.CAPTURE.equals(u))CameraProvider.photo(this).delete();}
        });
    }
}
